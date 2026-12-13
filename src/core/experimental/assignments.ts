import {
  usesCapturedInventory,
  type PlanDigest,
  type PlanningOutcome,
  type ValidationPlan,
} from "../planning/index.ts";
import {
  scannerWorkExpectation,
  taskExpectation,
} from "../results/evidence.ts";
import {
  isPendingInvocation,
  verifyPlanningOutcome,
  type EstablishedInvocation,
} from "../results/planning.ts";
import type { InventoryEntry } from "../snapshot.ts";
import type { Revision } from "../revision.ts";
import type {
  Assignment,
  ExecutionSpec,
  Input,
  Runtime,
} from "./specification.ts";

export type SelectedWork = Omit<Assignment, "spec"> &
  Pick<ExecutionSpec, "inputs" | "intent">;

// The trusted projection uses the very inventory retained by discovery. The
// model carries commitments only. A live adapter must recheck the bytes.
function project(
  plan: ValidationPlan,
  ordinal: number,
  entries: readonly InventoryEntry[],
  runtime: Runtime,
  digest: PlanDigest,
) {
  const task = plan.tasks[ordinal];
  if (!task || !usesCapturedInventory(plan, entries))
    throw new Error("identity");
  const partition = plan.partitions[task.partition];
  const review = plan.invocations.contracts.find(
    (c) => c.id === task.invocation.contract,
  );
  if (
    partition?.disposition !== "selected" ||
    !review ||
    review.operations.length ||
    task.invocation.authority !== "authorised" ||
    review.toolDigest !== runtime.toolDigest ||
    review.runtimeDigest !== digest(runtime)
  )
    throw new Error("selection");
  function file(path: string, role: "source" | "context"): Input {
    const entry = entries.find((e) => e.path === path);
    if (entry?.type !== "file") throw new Error("identity");
    return {
      role,
      path,
      mode: entry.mode,
      sha256: entry.digest,
      bytes: entry.size,
      contribution: null,
    };
  }
  const inputs = [
    ...partition.sources.map((path) => file(path, "source")),
    ...review.contextInputs.map((path) => file(path, "context")),
  ];
  const intent = digest([
    "synthetic-intent-v1",
    plan.binding,
    plan.impact,
    plan.configuration,
    plan.policy,
    task.partition,
    partition,
    review,
    task.invocation.grants,
    entries,
    inputs,
  ]);
  return { intent, inputs };
}

// Commit to exactly the same partition at preparation and final selection.
// Control assurances and hence plan and task IDs can change. Only a verified
// selected return can supply ready tasks through the existing expectation.
export function bindStatic(
  invocation: EstablishedInvocation,
  outcome: PlanningOutcome,
  provisional: ValidationPlan,
  entries: readonly InventoryEntry[],
  runtime: Runtime,
  digest: PlanDigest,
): SelectedWork[] {
  const final = verifyPlanningOutcome(invocation, outcome, digest);
  if (
    final.status !== "planned" ||
    final.plan.tasks.length !== provisional.tasks.length
  )
    throw new Error("selection");
  return final.plan.tasks.map((task, i) => {
    const prepared = project(provisional, i, entries, runtime, digest);
    if (
      project(final.plan, i, entries, runtime, digest).intent !==
      prepared.intent
    )
      throw new Error("drift");
    return {
      ...prepared,
      plan: final.plan.id,
      work: taskExpectation(final.plan, task, digest),
    };
  });
}

export interface SyntheticHistory {
  readonly refs: readonly (readonly [string, Revision])[];
  readonly tested: Revision;
  readonly edges: readonly (readonly [Revision | null, Revision])[];
  readonly inputs: readonly Input[];
}

export function historyIdentity(history: SyntheticHistory, digest: PlanDigest) {
  return digest(["synthetic-history-v1", history]);
}

export function scannerPolicy(runtime: Runtime, digest: PlanDigest) {
  return digest(["synthetic-scan-policy-v1", runtime]);
}

// Independent of all ordinary policy, comparisons, discovery decisions and
// planner receipts. The synthetic scanner has one full-history assignment.
export function bindScanner(
  invocation: EstablishedInvocation,
  history: SyntheticHistory,
  runtime: Runtime,
  digest: PlanDigest,
): SelectedWork {
  if (!isPendingInvocation(invocation)) throw new Error("selection");
  return scannerProjection(invocation, history, runtime, digest);
}

// Recheck the same projection after the planner receipt has been selected.
export function scannerProjection(
  invocation: EstablishedInvocation,
  history: SyntheticHistory,
  runtime: Runtime,
  digest: PlanDigest,
): SelectedWork {
  const { inputs } = history;
  const { candidate } = invocation.binding.run;
  if (
    invocation.scannerMode !== "full-history" ||
    candidate.kind !== "committed" ||
    digest(candidate.revision) !== digest(history.tested) ||
    invocation.historyManifest !== historyIdentity(history, digest) ||
    invocation.scannerPolicyDigest !== scannerPolicy(runtime, digest) ||
    !history.edges.length ||
    !history.refs.length ||
    !history.edges.every((_, edge) =>
      inputs.some((i) => i.contribution?.edge === edge),
    ) ||
    !inputs.length
  )
    throw new Error("selection");
  return {
    inputs,
    plan: null,
    work: scannerWorkExpectation(
      invocation.scanner.id,
      invocation.scannerMode,
      invocation.scannerPolicyDigest,
      digest,
      invocation.historyManifest,
    ),
    intent: digest(["synthetic-scan-v1", invocation, inputs, runtime]),
  };
}

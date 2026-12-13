import type {
  PlanDigest,
  PlanningBinding,
  PlanningOutcome,
} from "../planning/index.ts";
import {
  isEstablishedInvocation,
  isPendingInvocation,
  verifyPlanningOutcome,
  type EstablishedInvocation,
} from "../results/planning.ts";
import type { InventoryEntry } from "../snapshot.ts";
import {
  bindStatic,
  scannerProjection,
  type SyntheticHistory,
} from "./assignments.ts";
import {
  leafBytes,
  runtimeBytes,
  type ExecutionSpec,
  type Input,
  type ModelSession,
  type Runtime,
  type SessionSpec,
} from "./specification.ts";

// Protected coordinator inputs, independent of the delivered planner record
// and of the sessions constructed from them.
export interface ModelAttempt {
  readonly invocation: EstablishedInvocation;
  readonly outcome: PlanningOutcome | null;
  readonly provisional: PlanningOutcome | null;
  readonly entries: readonly InventoryEntry[];
  readonly runtime: Runtime;
  readonly history: SyntheticHistory;
  readonly seed: string;
  readonly planner: {
    readonly job: string;
    readonly attempt: number;
    readonly source: object;
    readonly host: object;
  };
  readonly ordinary: readonly ModelSession[];
  readonly scanner: ModelSession;
}

// These names, components and command templates are specific to this
// synthetic review. They neither authenticate a peer nor resolve a runtime.
export function reviewedComponents(
  digest: PlanDigest,
): SessionSpec["components"] {
  return {
    coordinator: digest("coordinator"),
    backend: digest("backend"),
    recovery: digest("recovery"),
    guest: digest("guest"),
    profile: digest("exact-fixture-profile"),
  };
}

export function sessionRoute(
  seed: string,
  binding: PlanningBinding,
  domain: SessionSpec["domain"],
  ordinal: number,
  intents: readonly string[],
  digest: PlanDigest,
) {
  const id = digest([
    "fixture-session",
    seed,
    binding,
    intents,
    domain,
    ordinal,
  ]);
  const identity = (label: string) => digest([id, label]);
  return {
    id,
    job: `${binding.run.invocation}/${domain}/${ordinal}`,
    host: identity("worker"),
    supervisor: identity("supervisor"),
    recovery: identity("holder"),
    original: identity("domain"),
    material: identity("sealed"),
  };
}

export function leafRoute(id: string, ordinal: number, digest: PlanDigest) {
  return {
    workload: digest([id, `work/${ordinal}`]),
    reservation: digest([id, `lease/${ordinal}`]),
  };
}

export function reviewedBoundary(
  domain: SessionSpec["domain"],
  inputs: readonly Input[],
): Pick<ExecutionSpec, "command" | "restrictions" | "observations"> {
  const args =
    domain === "static"
      ? ["/tool/program", "--", ...inputs.map((input) => input.path)]
      : ["--", "."];
  return {
    command: {
      executable: 0,
      programArgument: domain === "static" ? 1 : null,
      argv: ["/tool/main", ...args],
      environment: [["LANG", "C"]],
      cwd: "/inputs",
      descriptors: ["closed-input", "private-stdout", "private-stderr"],
    },
    restrictions: {
      filesystem: "sealed-runtime-read-only-data-private-scratch",
      credentials: "none",
      network: "none",
      execution: "reviewed-runtime-only",
      projectCode: false,
    },
    observations: [
      "held-boundary",
      "release-recheck",
      "native-exec",
      "native-wait",
      "first-stop",
      "stream-eofs",
      "resource-use",
      "input-consumption",
      "original-retirement",
    ],
  };
}

function positive(n: number) {
  return Number.isSafeInteger(n) && n > 0;
}

function fits({ spec, assignments }: ModelSession) {
  const { capacity, deadline, recoveryDeadline } = spec;
  if (
    !positive(deadline) ||
    !positive(recoveryDeadline) ||
    deadline >= recoveryDeadline ||
    !Object.values(capacity).every(positive) ||
    !positive(capacity.workingBytes + capacity.recoveryBytes) ||
    !assignments.length ||
    assignments.length > capacity.workloads ||
    !spec.runtime.files.every((file) => positive(file.bytes))
  )
    return false;
  let cpu = 0;
  for (const { spec: leaf } of assignments) {
    const { limits, expires } = leaf;
    const { swapBytes, ...budgets } = limits;
    cpu += limits.cpuMs;
    if (
      !positive(expires) ||
      !positive(leaf.deadline) ||
      expires >= leaf.deadline ||
      leaf.deadline > deadline ||
      swapBytes !== 0 ||
      !Object.values(budgets).every(positive) ||
      limits.scratchBytes > limits.memoryBytes ||
      limits.combinedBytes > limits.stdoutBytes + limits.stderrBytes ||
      cpu > capacity.totalCpuMs ||
      !leaf.inputs.every(
        (i) => Number.isSafeInteger(i.bytes) && i.bytes >= 0,
      ) ||
      runtimeBytes(spec) + leafBytes(leaf) > capacity.workingBytes
    )
      return false;
  }
  return true;
}

function selectedTasks(attempt: ModelAttempt, digest: PlanDigest) {
  const { invocation, outcome, provisional, entries, runtime } = attempt;
  if (provisional?.status === "planned" && outcome)
    return bindStatic(
      invocation,
      outcome,
      provisional.plan,
      entries,
      runtime,
      digest,
    );
  // No ordinary work on an absent/failed plan or a comparison without tasks.
  const result = verifyPlanningOutcome(invocation, outcome, digest);
  if (
    (result.status === "missing" && isPendingInvocation(invocation)) ||
    result.status === "planning-failed" ||
    (result.status === "planned" && !result.plan.tasks.length)
  )
    return [];
  throw new Error("selection");
}

// Reconstruct the expected projection from the retained planner receipts or
// independent scanner inputs. No observed event or delivery participates.
export function checkAssignments(attempt: ModelAttempt, digest: PlanDigest) {
  const { invocation, planner, scanner, ordinary, seed } = attempt;
  // The synthetic caller includes the decimal attempt in its invocation.
  // A planner routing mistake cannot change the independent scan's attempt.
  const established = isEstablishedInvocation(invocation);
  const matchesAttempt = (n: number) =>
    positive(n) && invocation.binding.run.invocation.endsWith(`/${n}`);
  const plannerRoute =
    established &&
    matchesAttempt(planner.attempt) &&
    planner.job === `${invocation.binding.run.invocation}/planner` &&
    planner.source !== planner.host;
  const identities = new Set<string>();
  const peers = new Set([planner.source, planner.host]);

  function unique<T>(seen: Set<T>, values: T[]) {
    for (const value of values) {
      if (seen.has(value)) return false;
      seen.add(value);
    }
    return true;
  }

  function check(
    domain: SessionSpec["domain"],
    sessions: readonly ModelSession[],
  ) {
    if (!established) return false;
    try {
      const runtime =
        domain === "scanner" ? scanner.spec.runtime : attempt.runtime;
      const work =
        domain === "scanner"
          ? [scannerProjection(invocation, attempt.history, runtime, digest)]
          : selectedTasks(attempt, digest);
      const remaining = new Map(
        work.map((selected) => [selected.work.id, selected]),
      );
      for (const [ordinal, session] of sessions.entries()) {
        const { spec, assignments } = session;
        const route = sessionRoute(
          seed,
          invocation.binding,
          domain,
          ordinal,
          assignments.map((a) => a.spec.intent),
          digest,
        );
        const { coordinator, supervisor, recovery, host } = session.peers;
        if (
          spec.version !== "synthetic-session-v1" ||
          spec.binding !== invocation.binding ||
          !matchesAttempt(spec.attempt) ||
          spec.domain !== domain ||
          digest(spec.components) !== digest(reviewedComponents(digest)) ||
          digest(spec.runtime) !== digest(runtime) ||
          !Object.entries(route).every(
            ([key, value]) => spec[key as keyof typeof route] === value,
          ) ||
          coordinator.job !== spec.job ||
          host.job !== spec.job ||
          host.attempt !== spec.attempt ||
          supervisor.activation !== spec.supervisor ||
          recovery.activation !== spec.recovery ||
          !fits(session) ||
          !unique(identities, Object.values(route)) ||
          !unique(peers, Object.values(session.peers))
        )
          return false;
        for (const [i, { spec: leaf, work, plan }] of assignments.entries()) {
          const expected = remaining.get(work.id);
          const { workload, reservation, command, restrictions, observations } =
            leaf;
          if (
            !expected ||
            leaf.session !== spec ||
            leaf.version !== "synthetic-workload-v1" ||
            digest({ work, plan, intent: leaf.intent, inputs: leaf.inputs }) !==
              digest(expected) ||
            digest({
              workload,
              reservation,
              command,
              restrictions,
              observations,
            }) !==
              digest({
                ...leafRoute(spec.id, i, digest),
                ...reviewedBoundary(domain, expected.inputs),
              }) ||
            !unique(identities, [workload, reservation])
          )
            return false;
          remaining.delete(work.id);
        }
      }
      return remaining.size === 0;
    } catch {
      return false;
    }
  }
  // Establish the independent scan even if ordinary construction fails.
  return {
    planner: plannerRoute,
    scanner: check("scanner", [scanner]),
    ordinary: check("static", ordinary),
  };
}

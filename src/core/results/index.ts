import { freezeEvidence } from "../immutable.ts";
import type {
  PlanDigest,
  PlannedTask,
  ValidationPlan,
} from "../planning/index.ts";
import { type CoverageOutcome, reconcileCoverage } from "./coverage.ts";
import {
  type EvidenceError,
  type ScannerMode,
  type WorkOutcome,
  reconcileEvidence,
  scannerWorkExpectation,
  taskExpectation,
} from "./evidence.ts";
import { isEstablishedInvocation, verifyPlanningOutcome } from "./planning.ts";

const evaluated = new WeakSet<object>();
export function isEvaluatedAggregate(value: unknown): value is AggregateResult {
  return typeof value === "object" && value !== null && evaluated.has(value);
}

// These four collections arrive through separate coordinator inputs. The
// transport must establish delivery metadata and host observations independently
// of every worker payload before calling the core.
export interface AggregateEvidence {
  readonly taskDeliveries: unknown;
  readonly taskHosts: unknown;
  readonly scannerDeliveries: unknown;
  readonly scannerHosts: unknown;
}

export interface TaskOutcome {
  readonly id: string;
  readonly partition: number;
  readonly capability: string;
  readonly requirement: PlannedTask["requirement"];
  readonly readinessReasons: PlannedTask["invocation"]["reasons"];
  readonly outcome: WorkOutcome["outcome"] | "not-authorised" | "unavailable";
  readonly blocking: boolean;
  readonly evidence: WorkOutcome | null;
}

export type GateBlocker =
  | "planning"
  | "evidence-input"
  | "task-evidence"
  | "required-task"
  | "coverage"
  | "scanner-evidence"
  | "scanner";

type PlanningCheck = ReturnType<typeof verifyPlanningOutcome>;
type PlanningSummary =
  | {
      readonly status: "planned";
      readonly reason: null;
      readonly planId: string;
    }
  | (Exclude<PlanningCheck, { status: "planned" }> & { readonly planId: null });

export interface AggregateResult {
  readonly version: 1;
  readonly decision: "passed" | "blocked";
  readonly blockers: readonly GateBlocker[];
  readonly planning: PlanningSummary;
  readonly scanner: {
    readonly id: string | null;
    readonly mode: ScannerMode | null;
    readonly policyDigest: string | null;
    readonly requirement: "required";
    readonly outcome: WorkOutcome["outcome"];
    readonly reason:
      | WorkOutcome["reason"]
      | "missing-scanner-expectation"
      | "scanner-evidence";
    readonly evidence: WorkOutcome | null;
  };
  readonly tasks: readonly TaskOutcome[];
  readonly coverage: readonly CoverageOutcome[];
  readonly evidenceErrors: {
    readonly tasks: readonly EvidenceError[];
    readonly scanner: readonly EvidenceError[];
  };
}

// The coordinator creates the four-channel container. Read own data fields
// independently so a damaged ordinary channel cannot erase a valid scan.
function readChannels(input: unknown) {
  const channels: { -readonly [K in keyof AggregateEvidence]: unknown } = {
    taskDeliveries: undefined,
    taskHosts: undefined,
    scannerDeliveries: undefined,
    scannerHosts: undefined,
  };
  let valid = false;
  try {
    if (
      input &&
      typeof input === "object" &&
      (Object.getPrototypeOf(input) === Object.prototype ||
        Object.getPrototypeOf(input) === null)
    ) {
      valid = Reflect.ownKeys(input).length === 4;
      for (const name of Object.keys(channels) as (keyof AggregateEvidence)[]) {
        const field = Object.getOwnPropertyDescriptor(input, name);
        if (field?.enumerable && Object.hasOwn(field, "value"))
          channels[name] = field.value;
        else valid = false;
      }
    }
  } catch {
    valid = false;
  }
  return { valid, channels };
}

function reconcileTasks(
  plan: ValidationPlan | null,
  inputs: AggregateEvidence,
  digest: PlanDigest,
) {
  const expected =
    plan?.tasks
      .filter((task) => task.invocation.readiness === "ready")
      .map((task) => taskExpectation(plan, task, digest)) ?? [];
  const { outcomes, errors } = reconcileEvidence(
    expected,
    inputs.taskDeliveries,
    inputs.taskHosts,
  );
  const byId = new Map(outcomes.map((outcome) => [outcome.id, outcome]));
  const tasks: TaskOutcome[] = [];
  for (const task of plan?.tasks ?? []) {
    const scope = plan?.partitions[task.partition];
    if (!scope) throw new Error("Invalid task partition");
    const evidence = byId.get(task.id) ?? null;
    const outcome = evidence?.outcome ?? task.invocation.readiness;
    if (outcome === "ready") throw new Error("Missing reconciliation");
    tasks.push({
      id: task.id,
      partition: task.partition,
      capability: scope.capability,
      requirement: task.requirement,
      readinessReasons: task.invocation.reasons,
      outcome,
      blocking: evidence?.blocking ?? task.requirement === "required",
      evidence,
    });
  }
  return { tasks, errors };
}

export function evaluateAggregate(
  invocation: unknown,
  envelope: unknown,
  evidence: unknown,
  digest: PlanDigest,
): AggregateResult {
  const { valid, channels: inputs } = readChannels(evidence);
  const established = isEstablishedInvocation(invocation) ? invocation : null;
  const expected = established
    ? scannerWorkExpectation(
        established.scanner.id,
        established.scannerMode,
        established.scannerPolicyDigest,
        digest,
        established.historyManifest,
      )
    : null;
  const scan = reconcileEvidence(
    expected ? [expected] : [],
    inputs.scannerDeliveries,
    inputs.scannerHosts,
  );
  const scanEvidence = scan.outcomes[0] ?? null;
  const conflictingScan =
    scanEvidence?.outcome === "passed" && scan.errors.length > 0;
  const scanner: AggregateResult["scanner"] = {
    id: expected?.id ?? null,
    mode: expected?.coverageMode ?? null,
    policyDigest: expected?.policyDigest ?? null,
    requirement: "required",
    outcome: !conflictingScan && scanEvidence ? scanEvidence.outcome : "error",
    reason: conflictingScan
      ? "scanner-evidence"
      : (scanEvidence?.reason ?? "missing-scanner-expectation"),
    evidence: scanEvidence,
  };

  const verified = verifyPlanningOutcome(invocation, envelope, digest);
  const plan = verified.status === "planned" ? verified.plan : null;
  const ordinary = reconcileTasks(plan, inputs, digest);
  const coverage: readonly CoverageOutcome[] = plan
    ? reconcileCoverage(plan)
    : [];
  const blockers: GateBlocker[] = [];
  if (!plan) blockers.push("planning");
  if (!valid) blockers.push("evidence-input");
  if (ordinary.errors.length) blockers.push("task-evidence");
  if (
    ordinary.tasks.some(
      (task) => task.requirement === "required" && task.blocking,
    )
  )
    blockers.push("required-task");
  if (coverage.some((row) => row.blocking)) blockers.push("coverage");
  if (scan.errors.length) blockers.push("scanner-evidence");
  if (scanner.outcome !== "passed") blockers.push("scanner");

  const result: AggregateResult = {
    version: 1,
    decision: blockers.length ? "blocked" : "passed",
    blockers,
    planning:
      verified.status === "planned"
        ? { status: "planned", reason: null, planId: verified.plan.id }
        : { ...verified, planId: null },
    scanner,
    tasks: ordinary.tasks,
    coverage,
    evidenceErrors: { tasks: ordinary.errors, scanner: scan.errors },
  };
  freezeEvidence(result);
  evaluated.add(result);
  return result;
}

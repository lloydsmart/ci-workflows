import {
  identifyPlanningRequest,
  isIssuedPlanningOutcome,
  matchesResolvedWork,
  type PlanDigest,
  planIdentity,
  type PlanningBinding,
  type PlanningOutcome,
  scannerExpectation,
  taskIdentity,
  type ValidationPlan,
} from "../planning/index.ts";
import { assertResolvedPolicy } from "../policy/resolve.ts";
import { samePolicyRun, sameSnapshot } from "../policy/trust.ts";
import { evidenceRecord } from "./evidence-schema.ts";

function sha256(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 64 &&
    !/[^0-9a-f]/u.test(value)
  );
}

// Only the trusted coordinator calls these constructors. Its run.invocation
// identifies this attempt, including the attempt number on a retry. The
// scanner policy digest comes from the independently selected scanner policy.
export function establishInvocation(
  run: unknown,
  platform: string,
  scannerPolicyDigest: string,
  digest: PlanDigest,
  historyManifest: string | null = null,
) {
  if (!sha256(scannerPolicyDigest))
    throw new Error("Invalid scanner policy identity");
  const fields = evidenceRecord(run, [
    "repository",
    "event",
    "invocation",
    "candidate",
  ]);
  const local = fields.event === "working-tree" || fields.event === "staged";
  const candidate = evidenceRecord(
    fields.candidate,
    local ? ["kind", "digest"] : ["kind", "revision"],
  );
  if (!local)
    candidate.revision = evidenceRecord(candidate.revision, [
      "repository",
      "commit",
      "tree",
    ]);
  const binding = identifyPlanningRequest({ ...fields, candidate }, platform);
  const scanner = scannerExpectation(binding, digest);
  if (!sha256(scanner.id)) throw new Error("Invalid scanner identity");
  const kind = binding.run.candidate.kind;
  if (
    (historyManifest !== null &&
      (kind !== "committed" || !sha256(historyManifest))) ||
    (binding.run.event === "pre-push" && !historyManifest)
  )
    throw new Error("Invalid history manifest identity");
  const invocation = Object.freeze({
    historyManifest,
    version: 1,
    binding,
    scanner: Object.freeze({ ...scanner, binding, id: scanner.id }),
    scannerMode: kind === "committed" ? "full-history" : kind,
    scannerPolicyDigest,
  } as const);
  selections.set(invocation, null);
  return invocation;
}

export type EstablishedInvocation = ReturnType<typeof establishInvocation>;
const selections = new WeakMap<object, PlanningOutcome | null | "consumed">();

export function isEstablishedInvocation(
  value: unknown,
): value is EstablishedInvocation {
  return typeof value === "object" && value !== null && selections.has(value);
}

export function isPendingInvocation(value: EstablishedInvocation): boolean {
  return selections.get(value) === null;
}

// Record the direct return of the planner invoked by this coordinator. Two
// genuine planner returns for the same run can cover different policy inputs,
// comparisons or grants. A callback from a worker cannot select between them.
export function expectPlanningOutcome(
  invocation: EstablishedInvocation,
  outcome: PlanningOutcome,
): EstablishedInvocation {
  if (selections.get(invocation) !== null || !isIssuedPlanningOutcome(outcome))
    throw new Error("Invalid planner selection");
  const selected = Object.freeze({ ...invocation });
  selections.set(invocation, "consumed");
  selections.set(selected, outcome);
  return selected;
}

function sameBinding(a: PlanningBinding | null, b: PlanningBinding) {
  return (
    a !== null &&
    a.registryVersion === b.registryVersion &&
    a.implementation.repository === b.implementation.repository &&
    a.implementation.commit === b.implementation.commit &&
    samePolicyRun(a.run, b.run)
  );
}

// The issued plan retains the original resolver and scope assessments. Check
// that their projections cover every target source and that required support
// and execution rows identify distinct eligible partitions.
function validReferences(plan: ValidationPlan) {
  assertResolvedPolicy(plan.policy);
  const targets = new Map(
    plan.impact.targets.map(({ target }) => [
      target.id,
      { target, remaining: new Set(target.sources.map((s) => s.path)) },
    ]),
  );
  if (targets.size !== plan.impact.targets.length) return false;
  const selected = new Set<number>();
  const support = new Set<number>();
  for (const [ordinal, p] of plan.partitions.entries()) {
    const entry = targets.get(p.targetId);
    if (
      !entry ||
      entry.target.unconditional ||
      entry.target.module !== p.capability ||
      entry.target.scope.kind !== p.scope.kind ||
      entry.target.scope.path !== p.scope.path ||
      !p.sources.length ||
      p.wholeTarget !== (p.sources.length === entry.target.sources.length) ||
      !p.sources.every((path) => entry.remaining.delete(path))
    )
      return false;
    if (p.disposition === "selected") selected.add(ordinal);
    if (p.requiresSupport) {
      if (
        p.settings.requirement !== "required" ||
        (p.disposition !== "unaffected" &&
          p.disposition !== "adoption-unchanged")
      )
        return false;
      support.add(ordinal);
    }
  }
  for (const { remaining } of targets.values())
    if (remaining.size) return false;
  for (const [ordinal, task] of plan.tasks.entries()) {
    if (
      !selected.delete(task.partition) ||
      task.id !== taskIdentity(plan.id, ordinal) ||
      task.requirement !== plan.partitions[task.partition]?.settings.requirement
    )
      return false;
  }
  for (const row of plan.coverage.unavailableSupport) {
    if (
      !support.delete(row.partition) ||
      row.invocation.readiness === "ready" ||
      row.requirement !== "required"
    )
      return false;
  }
  if (selected.size) return false;

  const { requirements, hints, gaps } = plan.coverage;
  return (
    requirements.length === plan.policy.requirements.length &&
    requirements.every((row, i) => {
      const declaration = plan.policy.requirements[i];
      return (
        declaration?.capability === row.capability &&
        declaration.source.kind === row.source.kind &&
        declaration.source.root === row.source.root &&
        row.blocking === !row.included
      );
    }) &&
    hints.length === plan.policy.hints.length &&
    hints.every((row, i) => {
      const hint = plan.policy.hints[i];
      return (
        hint?.value.capability === row.value.capability &&
        hint.value.path === row.value.path &&
        hint.source.kind === row.source.kind &&
        hint.source.root === row.source.root
      );
    }) &&
    gaps.every(
      (group) =>
        sameSnapshot(group.identity, plan.binding.run.candidate) ||
        group.observations.every((o) => o.blockingFor.length === 0),
    )
  );
}

type InvalidReason =
  | "invocation-unverified"
  | "planner-unverified"
  | "planner-not-selected"
  | "version-unsupported"
  | "scanner-mismatch"
  | "binding-mismatch"
  | "plan-identity"
  | "plan-references";

function invalid(reason: InvalidReason) {
  return { status: "invalid", reason } as const;
}

// A wire object, including a byte-identical deserialisation, is ineligible.
// Check receipt membership before reading any untrusted envelope properties.
export function verifyPlanningOutcome(
  expected: unknown,
  envelope: unknown,
  digest: PlanDigest,
) {
  if (!isEstablishedInvocation(expected))
    return invalid("invocation-unverified");
  if (envelope === null || envelope === undefined)
    return { status: "missing", reason: "plan-missing" } as const;
  if (!isIssuedPlanningOutcome(envelope)) return invalid("planner-unverified");
  if (selections.get(expected) !== envelope)
    return invalid("planner-not-selected");
  try {
    if (envelope.version !== 1) return invalid("version-unsupported");
    const scanner = scannerExpectation(expected.binding, digest);
    if (
      scanner.id !== expected.scanner.id ||
      !sameBinding(envelope.scanner.binding, expected.binding) ||
      digest(envelope.scanner) !== digest(scanner)
    )
      return invalid("scanner-mismatch");
    if (envelope.status === "planning-failed")
      return { status: envelope.status, reason: envelope.reason } as const;
    const { plan } = envelope;
    if (plan.version !== 1) return invalid("version-unsupported");
    if (
      !sameBinding(plan.binding, expected.binding) ||
      plan.scanner !== envelope.scanner ||
      !samePolicyRun(plan.policy.run, expected.binding.run) ||
      !samePolicyRun(plan.invocations.run, expected.binding.run) ||
      plan.invocations.platform !== expected.binding.implementation.commit ||
      plan.invocations.registryVersion !== expected.binding.registryVersion ||
      plan.policy.registryVersion !== expected.binding.registryVersion
    )
      return invalid("binding-mismatch");
    const { id, tasks, ...body } = plan;
    const work = tasks.map(({ id: _id, ...task }) => task);
    if (!sha256(id) || id !== planIdentity({ ...body, tasks: work }, digest))
      return invalid("plan-identity");
    if (!matchesResolvedWork(plan, work, digest) || !validReferences(plan))
      return invalid("plan-references");
    return { status: "planned", plan } as const;
  } catch {
    return invalid("plan-references");
  }
}

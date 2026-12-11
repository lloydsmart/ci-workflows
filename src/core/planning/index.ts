import { discoveryInventory } from "../discovery/index.ts";
import { moduleRegistry } from "../modules/registry.ts";
import {
  configurationDigest,
  configurationPath,
  type ConfigurationInput,
} from "../policy/load.ts";
import { type LocalOperatorOptIn, resolvePolicy } from "../policy/resolve.ts";
import {
  identifyPolicyRun,
  type PolicyRun,
  sameSnapshot,
  verifyPolicyInputs,
} from "../policy/trust.ts";
import { objectId } from "../revision.ts";
import { type InvocationEvidence, prepareInvocations } from "./authority.ts";
import {
  planningContext,
  planningImpact,
  type PlanningImpactInput,
} from "./impact.ts";
import { resolveScopes } from "./scope.ts";

const version = 1 as const;
export type PlanDigest = (data: unknown) => string;

// Private acquisition identity for the internal host. The inventory remains
// outside the serialised plan and retains no mutable checkout or byte reader.
const planInventories = new WeakMap<
  object,
  ReturnType<typeof discoveryInventory>
>();
export function usesCapturedInventory(
  plan: ValidationPlan,
  entries: ReturnType<typeof discoveryInventory>,
) {
  const captured = planInventories.get(plan);
  return (
    captured !== undefined &&
    captured.length === entries.length &&
    captured.every((entry, i) => entry === entries[i])
  );
}

const issuedOutcomes = new WeakSet<object>();
const identifiedBindings = new WeakSet<object>();
const scannerExpectations = new WeakSet<object>();
// Retain the identity of the scope resolver's projections and invocation
// assessments before assembling the envelope. This also commits to positive
// support decisions represented by an omission with no unavailableSupport row.
const resolvedWork = new WeakMap<object, string>();

export function isIssuedPlanningOutcome(
  value: unknown,
): value is PlanningOutcome {
  return (
    typeof value === "object" && value !== null && issuedOutcomes.has(value)
  );
}

function workIdentity(
  partitions: unknown,
  coverage: unknown,
  work: unknown,
  digest: PlanDigest,
) {
  return digest(["resolved-planning-work-v1", partitions, coverage, work]);
}

export function matchesResolvedWork(
  plan: ValidationPlan,
  work: readonly Omit<PlannedTask, "id">[],
  digest: PlanDigest,
) {
  return (
    resolvedWork.get(plan) ===
    workIdentity(plan.partitions, plan.coverage, work, digest)
  );
}

export function planIdentity(body: unknown, digest: PlanDigest) {
  return digest(["validation-plan-v1", body]);
}

export function taskIdentity(planId: string, ordinal: number) {
  return `task-v1/${planId}/${ordinal}`;
}

// The digest bounds the plain-data graph before copying. Preserve only
// resolver-owned immutable policy/context receipts. All other evidence can
// outlive the caller's mutable capture and the plan it identifies.
function freezeCopy<T>(value: T, copies: Map<object, unknown>): T {
  if (value === null || typeof value !== "object") return value;
  if (copies.has(value)) return copies.get(value) as T;
  const result = Array.isArray(value)
    ? value.map((item) => freezeCopy(item, copies))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          freezeCopy(item, copies),
        ]),
      );
  Object.freeze(result);
  copies.set(value, result);
  return result as T;
}

export interface PlanningInputs {
  readonly provenance: unknown;
  readonly candidate: ConfigurationInput;
  readonly trusted: ConfigurationInput;
  readonly impact: PlanningImpactInput;
  readonly operator?: LocalOperatorOptIn;
  // Reserved for internally reviewed platform contracts and bound host evidence.
  readonly invocations?: InvocationEvidence;
}

export function identifyPlanningRequest(run: unknown, platform: string) {
  const commit = objectId(platform);
  if (!commit) throw new Error("Invalid platform implementation");
  const binding = Object.freeze({
    run: identifyPolicyRun(run),
    implementation: Object.freeze({
      repository: "lloydsmart/ci-workflows",
      commit,
    } as const),
    registryVersion: moduleRegistry.version,
  });
  identifiedBindings.add(binding);
  return binding;
}
export type PlanningBinding = ReturnType<typeof identifyPlanningRequest>;

export function scannerExpectation(
  binding: PlanningBinding | null,
  digest: PlanDigest,
) {
  if (binding !== null && !identifiedBindings.has(binding))
    throw new Error("Unverified planning binding");
  const expectation = {
    capability: "secrets.scan",
    scope: "repository",
    requirement: "required",
    findings: "warning",
    delivery: "independent",
    binding,
  } as const;
  const scanner = Object.freeze({
    ...expectation,
    id: binding ? digest(["independent-scan-v1", expectation]) : null,
  });
  scannerExpectations.add(scanner);
  return scanner;
}

const failureReasons = [
  "invalid-identity",
  "policy-provenance",
  "input-acquisition",
  "invalid-policy-inputs",
  "invalid-invocation-evidence",
  "invalid-impact-inputs",
  "scope-resolution",
  "plan-encoding",
] as const;
type Failure = (typeof failureReasons)[number];

export function planningFailure(
  scanner: ReturnType<typeof scannerExpectation>,
  reason: Failure,
) {
  if (!scannerExpectations.has(scanner) || !failureReasons.includes(reason))
    throw new Error("Invalid planning failure");
  const outcome = Object.freeze({
    version,
    status: "planning-failed",
    reason,
    scanner,
  } as const);
  issuedOutcomes.add(outcome);
  return outcome;
}

// This join consumes only bounded in-process acquisition products. No file
// reads, process execution, clock, result cache or host environment access.
export function buildValidationPlan(
  run: PolicyRun,
  platform: string,
  inputs: PlanningInputs,
  digest: PlanDigest,
) {
  let scanner = scannerExpectation(null, digest);
  let phase: Failure = "invalid-identity";
  try {
    const binding = identifyPlanningRequest(run, platform);
    scanner = scannerExpectation(binding, digest);
    phase = "invalid-policy-inputs";
    const verified = verifyPolicyInputs(binding.run, inputs.provenance, inputs);
    const configuration = {
      candidate: configurationDigest(inputs.candidate),
      trusted: configurationDigest(inputs.trusted),
    };
    const inventory = discoveryInventory(inputs.impact.discovery);
    const file = inventory.find((entry) => entry.path === configurationPath);
    const parent = inventory.find((entry) => entry.path === ".github");
    if (
      (parent && parent.type !== "directory") ||
      (file && file.type !== "file") ||
      (file?.digest ?? null) !== configuration.candidate ||
      (sameSnapshot(inputs.trusted.identity, inputs.candidate.identity) &&
        configuration.trusted !== configuration.candidate)
    )
      throw new Error("Inconsistent configuration captures");
    const policy = resolvePolicy(verified, inputs.operator);
    phase = "invalid-invocation-evidence";
    const invocations = prepareInvocations(
      policy,
      platform,
      inputs.invocations,
    );
    phase = "invalid-impact-inputs";
    const context = planningContext(
      policy,
      platform,
      invocations.contracts,
      digest,
    );
    const impact = planningImpact(policy, inputs.impact, context);
    phase = "scope-resolution";
    const assess = invocations.bindContext(
      inputs.impact.discovery,
      impact.dependencies,
    );
    const targets = new Map(
      impact.targets.map(({ target }) => [target.id, target]),
    );
    const independent = impact.targets.filter(
      ({ target }) => target.unconditional,
    );
    if (
      independent.length !== 1 ||
      independent[0]?.target.module !== scanner.capability ||
      independent[0].target.scope.kind !== "repository" ||
      independent[0].status !== "affected" ||
      targets.size !== impact.targets.length
    )
      throw new Error("Invalid target inventory");
    const { partitions, ...coverage } = resolveScopes(
      policy,
      impact,
      invocations.authorityKey,
    );
    type Work = {
      readonly partition: number;
      readonly requirement: "required" | "advisory";
      readonly invocation: ReturnType<typeof assess>;
    };
    const work: Work[] = [];
    const unavailableSupport: Work[] = [];
    for (const [ordinal, partition] of partitions.entries()) {
      if (partition.disposition !== "selected" && !partition.requiresSupport)
        continue;
      const target = targets.get(partition.targetId);
      if (!target) throw new Error("Invalid partition target");
      const evidence = {
        partition: ordinal,
        requirement: partition.settings.requirement,
        invocation: assess(
          target,
          partition.sources,
          partition.authorityKey,
          partition.settings,
          partition.unresolved,
        ),
      };
      if (partition.disposition === "selected") work.push(evidence);
      else if (evidence.invocation.readiness !== "ready")
        unavailableSupport.push(evidence);
    }
    const { projects, workspaces } = inputs.impact.discovery;
    const { unresolved, ...impactEvidence } = impact;
    if (
      coverage.gaps.length !== unresolved.length ||
      !coverage.gaps.every((group, i) => {
        const raw = unresolved[i];
        return (
          raw &&
          group.identity === raw.identity &&
          group.observations.length === raw.gaps.length &&
          group.observations.every(
            (row, index) => row.evidence === raw.gaps[index],
          )
        );
      })
    )
      throw new Error("Incomplete discovery gap classification");
    const obligations = { ...coverage, unavailableSupport };
    phase = "plan-encoding";
    const resolved = workIdentity(partitions, obligations, work, digest);
    const body = {
      version,
      binding,
      scanner,
      policy,
      configuration,
      impact: impactEvidence,
      projects,
      workspaces,
      invocations: invocations.evidence,
      partitions,
      coverage: obligations,
      tasks: work,
    } as const;
    const id = planIdentity(body, digest);
    const tasks = work.map((task, ordinal) => ({
      ...task,
      id: taskIdentity(id, ordinal),
    }));
    const receipts: Map<object, unknown> = new Map();
    for (const immutable of [policy, context, ...impact.baselines])
      receipts.set(immutable, immutable);
    const outcome = freezeCopy(
      {
        version,
        status: "planned",
        plan: { ...body, id, tasks },
        scanner,
      } as const,
      receipts,
    );
    issuedOutcomes.add(outcome);
    resolvedWork.set(outcome.plan, resolved);
    planInventories.set(outcome.plan, inventory);
    return outcome;
  } catch {
    return planningFailure(scanner, phase);
  }
}

export type PlanningOutcome = ReturnType<typeof buildValidationPlan>;
export type ValidationPlan = Extract<
  PlanningOutcome,
  { status: "planned" }
>["plan"];
export type PlannedTask = ValidationPlan["tasks"][number];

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
type Digest = (data: unknown) => string;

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

export function identifyPlanningRequest(run: PolicyRun, platform: string) {
  const commit = objectId(platform);
  if (!commit) throw new Error("Invalid platform implementation");
  return Object.freeze({
    run: identifyPolicyRun(run),
    implementation: Object.freeze({
      repository: "lloydsmart/ci-workflows",
      commit,
    } as const),
    registryVersion: moduleRegistry.version,
  });
}
type Binding = ReturnType<typeof identifyPlanningRequest>;

export function scannerExpectation(binding: Binding | null, digest: Digest) {
  const expectation = {
    capability: "secrets.scan",
    scope: "repository",
    requirement: "required",
    findings: "warning",
    delivery: "independent",
    binding,
  } as const;
  return Object.freeze({
    ...expectation,
    id: binding ? digest(["independent-scan-v1", expectation]) : null,
  });
}

type Failure =
  | "invalid-identity"
  | "policy-provenance"
  | "input-acquisition"
  | "invalid-policy-inputs"
  | "invalid-invocation-evidence"
  | "invalid-impact-inputs"
  | "scope-resolution"
  | "plan-encoding";

export function planningFailure(
  scanner: ReturnType<typeof scannerExpectation>,
  reason: Failure,
) {
  return Object.freeze({
    version,
    status: "planning-failed",
    reason,
    scanner,
  } as const);
}

// This join consumes only bounded in-process acquisition products. No file
// reads, process execution, clock, result cache or host environment access.
export function buildValidationPlan(
  run: PolicyRun,
  platform: string,
  inputs: PlanningInputs,
  digest: Digest,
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
    const { unresolved: _classifiedGaps, ...impactEvidence } = impact;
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
      coverage: { ...coverage, unavailableSupport },
      tasks: work,
    } as const;
    phase = "plan-encoding";
    const id = digest(["validation-plan-v1", body]);
    const tasks = work.map((task, ordinal) => ({
      ...task,
      id: `task-v1/${id}/${ordinal}`,
    }));
    const receipts: Map<object, unknown> = new Map();
    for (const immutable of [policy, context, ...impact.baselines])
      receipts.set(immutable, immutable);
    return freezeCopy(
      {
        version,
        status: "planned",
        plan: { ...body, id, tasks },
        scanner,
      } as const,
      receipts,
    );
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

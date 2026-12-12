import { freezeEvidence } from "../immutable.ts";
import { moduleRegistry } from "../modules/registry.ts";
import {
  type CapabilitySettings,
  type Configuration,
  type DiscoveryHint,
  type Grant,
  maximumCollectionEntries,
  type ProjectConfiguration,
  validateGrant,
  withinProject,
} from "./schema.ts";
import {
  assertVerifiedInputs,
  type PolicyProvenance,
  type PolicyRun,
  samePolicyRun,
  type VerifiedPolicyInputs,
} from "./trust.ts";

interface PolicySource {
  readonly kind: "platform" | "trusted" | "candidate";
  // null denotes repository defaults. The empty string is a declared project.
  readonly root: string | null;
}

export interface PolicyValue<T> {
  readonly value: T;
  readonly source: PolicySource;
}

type Setting<K extends keyof CapabilitySettings> = NonNullable<
  CapabilitySettings[K]
>;

export interface EffectiveCapability {
  readonly capability: string;
  readonly requirement: PolicyValue<Setting<"requirement">>;
  readonly findings: PolicyValue<Setting<"findings">>;
  readonly adoption: PolicyValue<Setting<"adoption">>;
  readonly exclusions: PolicyValue<readonly string[]>;
  readonly lineLength: PolicyValue<number | null>;
}

export interface EffectiveScope {
  readonly root: string | null;
  readonly capabilities: readonly EffectiveCapability[];
}

export interface PolicyOverride {
  readonly scope: string | null;
  readonly capability: string;
  readonly field: keyof CapabilitySettings | "grants";
  readonly source: PolicySource;
  readonly proposed: string | number | readonly string[] | Grant;
  readonly decision: "rejected" | "deferred";
  readonly reason:
    | "platform-invariant"
    | "trusted-repository-floor"
    | "trusted-policy-required"
    | "outside-trusted-exclusions"
    | "trusted-style-setting";
}

export interface LocalOperatorOptIn {
  readonly run: PolicyRun;
  readonly projectCode: readonly Grant[];
}

const platform = Object.freeze({ kind: "platform", root: null } as const);
const trustedDefaults = Object.freeze({ kind: "trusted", root: null } as const);
const candidateDefaults = Object.freeze({
  kind: "candidate",
  root: null,
} as const);

export interface EffectivePolicy {
  readonly run: PolicyRun;
  readonly provenance: PolicyProvenance;
  readonly candidateStatus: VerifiedPolicyInputs["candidateStatus"];
  readonly trustedStatus: VerifiedPolicyInputs["trustedStatus"];
  readonly registryVersion: number;
  readonly scopes: readonly EffectiveScope[];
  readonly requirements: readonly {
    readonly capability: string;
    readonly source: PolicySource;
  }[];
  readonly grants: readonly PolicyValue<Grant>[];
  readonly hints: readonly PolicyValue<DiscoveryHint>[];
  readonly overrides: readonly PolicyOverride[];
  readonly localProjectCode: readonly Grant[];
  readonly enforcement: "reviewed-validator-contract-unavailable";
}

const resolvedPolicies = new WeakSet<EffectivePolicy>();

// Only the resolver's immutable products can establish policy equivalence.
// A receipt from another process needs independent verification.
export function assertResolvedPolicy(policy: EffectivePolicy) {
  if (!resolvedPolicies.has(policy))
    throw new Error("Unchecked effective policy");
}

function projectAt(
  projects: readonly ProjectConfiguration[],
  scope: string | null,
): ProjectConfiguration | undefined {
  return scope === null
    ? undefined
    : projects.find((p) => withinProject(scope, p.root));
}

function field<K extends keyof CapabilitySettings>(
  settings: CapabilitySettings | undefined,
  key: K,
  source: PolicySource,
): PolicyValue<Setting<K>> | undefined {
  const value = settings?.[key];
  return value == null ? undefined : { value, source };
}

// Evaluate each document's fields independently so moving a project boundary
// in the candidate cannot move or erase an existing trusted boundary.
function resolveCapability(
  inputs: VerifiedPolicyInputs,
  scope: string | null,
  capability: string,
  trustedProject: ProjectConfiguration | undefined,
  candidateProject: ProjectConfiguration | undefined,
  overrides: PolicyOverride[],
): EffectiveCapability {
  const scanner = capability === "secrets.scan";
  const trustedRepo = inputs.trusted.defaults[capability];
  const trustedLocal = trustedProject?.capabilities[capability];
  const candidateRepo = inputs.candidate.defaults[capability];
  const candidateLocal = candidateProject?.capabilities[capability];
  const trustedSource: PolicySource = {
    kind: "trusted",
    root: trustedProject?.root ?? null,
  };
  const candidateSource: PolicySource = {
    kind: "candidate",
    root: candidateProject?.root ?? null,
  };

  function audit<K extends keyof CapabilitySettings>(
    field: K,
    proposal: PolicyValue<Setting<K>>,
    reason: PolicyOverride["reason"],
    decision: PolicyOverride["decision"] = "deferred",
  ) {
    overrides.push({
      scope,
      capability,
      field,
      proposed: proposal.value,
      source: proposal.source,
      decision,
      reason,
    });
  }

  function trustedField<K extends keyof CapabilitySettings>(key: K) {
    return (
      field(trustedLocal, key, trustedSource) ??
      field(trustedRepo, key, trustedDefaults)
    );
  }

  function candidateField<K extends keyof CapabilitySettings>(key: K) {
    return (
      field(candidateLocal, key, candidateSource) ??
      field(candidateRepo, key, candidateDefaults)
    );
  }

  // Each field has two ordered values. Trusted repository minima bind project
  // declarations. Otherwise trusted policy can replace a platform default.
  function bounded<K extends "requirement" | "findings" | "adoption">(
    key: K,
    strictest: Setting<K>,
    defaultValue: Setting<K>,
  ): PolicyValue<Setting<K>> {
    const repo = field(trustedRepo, key, trustedDefaults);
    const local = field(trustedLocal, key, trustedSource);
    const candidate = candidateField(key);
    if (scanner) {
      for (const proposal of [repo, candidate]) {
        if (proposal && proposal.value !== strictest)
          audit(key, proposal, "platform-invariant", "rejected");
      }
      return { value: strictest, source: platform };
    }
    let bound: PolicyValue<Setting<K>> = repo ?? {
      value: defaultValue,
      source: platform,
    };
    if (local) {
      if (repo?.value === strictest && local.value !== strictest) {
        audit(key, local, "trusted-repository-floor", "rejected");
      } else {
        bound = local;
      }
    }
    if (candidate) {
      if (candidate.value !== strictest && bound.value === strictest) {
        audit(key, candidate, "trusted-policy-required");
      } else if (
        candidate.value !== bound.value ||
        bound.source.kind === "platform"
      ) {
        return candidate;
      }
    }
    return bound;
  }

  const allowed = trustedField("exclusions");
  let exclusions: PolicyValue<readonly string[]> = allowed ?? {
    value: [],
    source: platform,
  };
  const proposed = candidateField("exclusions");
  if (proposed) {
    const permitted = new Set(exclusions.value);
    const accepted = proposed.value.filter((path) => permitted.has(path));
    const outside = proposed.value.filter((path) => !permitted.has(path));
    if (outside.length)
      audit(
        "exclusions",
        { ...proposed, value: outside },
        "outside-trusted-exclusions",
      );
    if (accepted.length < permitted.size)
      exclusions = { ...proposed, value: accepted };
  }

  const trustedLength = trustedField("lineLength");
  const length = candidateField("lineLength");
  if (trustedLength && length && trustedLength.value !== length.value) {
    audit("lineLength", length, "trusted-style-setting");
  }
  return {
    capability,
    requirement: bounded("requirement", "required", "required"),
    findings: bounded("findings", "warning", "error"),
    adoption: bounded("adoption", "all", "all"),
    exclusions,
    lineLength: trustedLength ?? length ?? { value: null, source: platform },
  };
}

function grantKey(grant: Grant): string {
  return JSON.stringify([
    grant.capability,
    grant.project,
    grant.operation,
    grant.target,
  ]);
}

function hintKey(hint: DiscoveryHint): string {
  return JSON.stringify([hint.path, hint.capability]);
}

function explicitRequirements(
  config: Configuration,
  kind: "trusted" | "candidate",
) {
  const requirements = [];
  for (const { root, capabilities } of [
    { root: null, capabilities: config.defaults },
    ...config.projects,
  ]) {
    for (const [capability, settings] of Object.entries(capabilities)) {
      if (settings.requirement === "required")
        requirements.push({ capability, source: { kind, root } });
    }
  }
  return requirements;
}

function operatorGrants(
  run: PolicyRun,
  operator?: LocalOperatorOptIn,
): Set<string> {
  const keys = new Set<string>();
  if (operator === undefined) return keys;
  if (
    (run.event !== "staged" && run.event !== "working-tree") ||
    !operator ||
    typeof operator !== "object" ||
    !Object.hasOwn(operator, "run") ||
    !Object.hasOwn(operator, "projectCode") ||
    Object.keys(operator).length !== 2 ||
    !samePolicyRun(operator.run, run) ||
    !Array.isArray(operator.projectCode) ||
    operator.projectCode.length > maximumCollectionEntries
  )
    throw new Error("Invalid local operator opt-in");
  for (const request of operator.projectCode) {
    const grant = validateGrant(request);
    const key = grantKey(grant);
    if (grant.operation !== "project-code" || keys.has(key))
      throw new Error("Invalid local operator opt-in");
    keys.add(key);
  }
  return keys;
}

export function resolvePolicy(
  inputs: VerifiedPolicyInputs,
  operator?: LocalOperatorOptIn,
): EffectivePolicy {
  assertVerifiedInputs(inputs);
  const optedIn = operatorGrants(inputs.run, operator);
  const roots = new Set(
    [...inputs.trusted.projects, ...inputs.candidate.projects].map(
      (p) => p.root,
    ),
  );
  const overrides: PolicyOverride[] = [];
  const scopes = [null, ...[...roots].sort()].map((root) => {
    const trusted = projectAt(inputs.trusted.projects, root);
    const candidate = projectAt(inputs.candidate.projects, root);
    return {
      root,
      capabilities: moduleRegistry.modules.map((module) =>
        resolveCapability(
          inputs,
          root,
          module.id,
          trusted,
          candidate,
          overrides,
        ),
      ),
    };
  });

  const grants = inputs.trusted.grants.map((value) => ({
    value,
    source: trustedDefaults,
  }));
  const standing = new Set(grants.map((item) => grantKey(item.value)));
  for (const grant of inputs.candidate.grants) {
    if (!standing.has(grantKey(grant)))
      overrides.push({
        scope: grant.project,
        capability: grant.capability,
        field: "grants",
        source: candidateDefaults,
        proposed: grant,
        decision: "deferred",
        reason: "trusted-policy-required",
      });
  }
  const hints = new Map<string, PolicyValue<DiscoveryHint>>();
  for (const hint of inputs.trusted.hints)
    hints.set(hintKey(hint), { value: hint, source: trustedDefaults });
  for (const hint of inputs.candidate.hints) {
    const key = hintKey(hint);
    if (!hints.has(key))
      hints.set(key, { value: hint, source: candidateDefaults });
  }
  // Intersect in canonical trusted order. A local opt-in alone adds no grant.
  const localProjectCode = inputs.trusted.grants.filter((grant) =>
    optedIn.has(grantKey(grant)),
  );
  const policy: EffectivePolicy = {
    run: inputs.run,
    provenance: inputs.provenance,
    trustedStatus: inputs.trustedStatus,
    candidateStatus: inputs.candidateStatus,
    registryVersion: moduleRegistry.version,
    scopes,
    requirements: [
      ...explicitRequirements(inputs.trusted, "trusted"),
      ...explicitRequirements(inputs.candidate, "candidate"),
    ],
    grants,
    overrides,
    hints: [...hints.values()],
    localProjectCode,
    enforcement: "reviewed-validator-contract-unavailable",
  };
  freezeEvidence(policy);
  resolvedPolicies.add(policy);
  return policy;
}

// Select a directory region. File callers pass the source's parent so a
// file with the same spelling as a project root cannot enter that project.
export function policyScopeForDirectory(
  policy: EffectivePolicy,
  directory: string,
): EffectiveScope {
  const [defaults] = policy.scopes;
  if (!defaults || defaults.root !== null)
    throw new Error("Missing repository policy");
  let scope = defaults;
  for (const row of policy.scopes) {
    if (
      row.root !== null &&
      withinProject(directory, row.root) &&
      (scope.root === null || row.root.length > scope.root.length)
    ) {
      scope = row;
    }
  }
  return scope;
}

export function assessGrant(policy: EffectivePolicy, request: Grant) {
  const key = grantKey(validateGrant(request));
  const standing = policy.grants.find((grant) => grantKey(grant.value) === key);
  const local =
    policy.run.event === "pre-push" ||
    policy.run.event === "staged" ||
    policy.run.event === "working-tree";
  const operator =
    request.operation === "project-code" && local
      ? policy.localProjectCode.some((grant) => grantKey(grant) === key)
        ? "opted-in"
        : "missing"
      : "not-required";
  return {
    standing: standing ?? null,
    operator,
    enforcement: policy.enforcement,
  } as const;
}

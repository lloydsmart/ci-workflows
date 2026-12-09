import { discoveryInventory } from "../discovery/index.ts";
import type { Discovery } from "../discovery/model.ts";
import {
  assessImpact,
  type ImpactAssessment,
  type ImpactReason,
  requireTestedRevision,
} from "../impact.ts";
import { type Gap, moduleRegistry, projectTargets } from "../modules/index.ts";
import { compatibleComparison } from "../policy/coverage.ts";
import { configurationPath } from "../policy/load.ts";
import {
  assertResolvedPolicy,
  type EffectivePolicy,
} from "../policy/resolve.ts";
import {
  type PolicyProvenance,
  type PolicyRun,
  sameSnapshot,
} from "../policy/trust.ts";
import {
  objectId,
  type RepositoryRevision,
  type Revision,
  type RevisionSelection,
} from "../revision.ts";
import type { SnapshotIdentity } from "../snapshot.ts";
import { changesDigest, verifiedChangedPaths } from "./changes.ts";

// Only identified in-process contexts can serve as baselines. An arbitrary
// serialised digest, candidate file or previous worker report supplies no proof.
export interface PlanningContext {
  readonly run: PolicyRun;
  readonly trusted: Omit<PolicyProvenance, "run">;
  readonly registryVersion: number;
  readonly platform: string;
  readonly policyDigest: string;
  readonly contractsDigest: string;
  readonly reviewedCapabilities: readonly string[];
}

type Digest = (value: unknown) => string;
const contexts = new WeakMap<
  PlanningContext,
  { policy: EffectivePolicy; digest: Digest }
>();

export function planningContext(
  policy: EffectivePolicy,
  platform: string,
  contracts: readonly { readonly capability: string }[],
  digest: Digest,
): PlanningContext {
  assertResolvedPolicy(policy);
  if (!objectId(platform)) throw new Error("Invalid platform revision");
  const { source, authority, revision } = policy.provenance;
  // Exclude per-run identifiers and the candidate commit from the semantic
  // comparison. Retain field origins, proposals, grants and explicit obligations.
  const { run, provenance: _provenance, ...policyFields } = policy;
  const policyDigest = digest(["effective-policy-v1", policyFields]);
  const contractsDigest = digest(["reviewed-invocations-v1", contracts]);
  if (
    ![policyDigest, contractsDigest].every(
      (d) => d.length === 64 && !/[^a-f0-9]/u.test(d),
    )
  )
    throw new Error("Invalid planning context digest");
  const context = Object.freeze({
    run,
    trusted: Object.freeze({ source, authority, revision }),
    registryVersion: policy.registryVersion,
    platform,
    policyDigest,
    contractsDigest,
    reviewedCapabilities: Object.freeze(
      [...new Set(contracts.map((c) => c.capability))].sort(),
    ),
  });
  contexts.set(context, { policy, digest });
  return context;
}

export type PlanningImpactInput =
  | {
      readonly kind: "hosted";
      readonly discovery: Discovery;
      readonly selection: RevisionSelection;
      readonly history?: readonly Discovery[];
      readonly baselines?: readonly PlanningContext[];
    }
  | { readonly kind: "local"; readonly discovery: Discovery };

type Widening = {
  readonly code:
    | "planning-context-unavailable"
    | "planning-context-changed"
    | "candidate-configuration-changed"
    | "reviewed-inputs-unbounded";
};
type SourceImpact = Pick<
  ImpactAssessment["targets"][number],
  "status" | "reason"
>;
export interface PlanningImpact {
  readonly comparisonMode: ImpactAssessment["comparisonMode"];
  readonly comparisons: readonly (ImpactAssessment["comparisons"][number] & {
    readonly changesDigest: string;
  })[];
  readonly pullRequestParents: {
    readonly base: string;
    readonly head: string;
  } | null;
  readonly dependencies: ImpactAssessment["dependencies"];
  readonly unresolved: readonly {
    readonly identity: SnapshotIdentity;
    readonly gaps: readonly Gap[];
  }[];
  readonly fallbacks: readonly (ImpactReason | Widening)[];
  readonly context: PlanningContext;
  readonly baselines: readonly PlanningContext[];
  readonly changedPaths: readonly string[] | null;
  readonly targets: readonly {
    readonly target: ImpactAssessment["targets"][number]["target"];
    readonly status: SourceImpact["status"];
    readonly reason: ImpactReason | Widening;
    readonly sourceImpact: SourceImpact;
  }[];
}

function sameRevision(a: Revision, b: Revision) {
  return a.commit === b.commit && a.tree === b.tree;
}

function equivalent(a: PlanningContext, b: PlanningContext) {
  return (
    a.run.event === b.run.event &&
    a.platform === b.platform &&
    a.registryVersion === b.registryVersion &&
    a.policyDigest === b.policyDigest &&
    a.contractsDigest === b.contractsDigest &&
    a.trusted.source === b.trusted.source &&
    a.trusted.authority === b.trusted.authority &&
    a.trusted.revision.repository === b.trusted.revision.repository &&
    sameRevision(a.trusted.revision, b.trusted.revision)
  );
}

function baselineEvidence(
  current: PlanningContext,
  tested: RepositoryRevision,
  comparisons: ImpactAssessment["comparisons"],
  supplied: readonly PlanningContext[],
) {
  // The three PR range origins are fork, base and head. Even when 'before'
  // is the very same commit as tested, require its own historical context.
  const origins = new Map(comparisons.map((c) => [c.before.commit, c.before]));
  const evidence = new Map<string, PlanningContext>();
  const invocations = new Set([current.run.invocation]);
  for (const baseline of supplied) {
    if (!contexts.has(baseline) || invocations.has(baseline.run.invocation))
      throw new Error("Unchecked historical planning context");
    invocations.add(baseline.run.invocation);
    const { candidate, repository } = baseline.run;
    const expected =
      candidate.kind === "committed" && origins.get(candidate.revision.commit);
    if (
      !expected ||
      candidate.kind !== "committed" ||
      !sameRevision(expected, candidate.revision) ||
      repository !== tested.repository ||
      evidence.has(expected.commit)
    )
      throw new Error(
        "Historical planning context does not identify a unique comparison endpoint",
      );
    evidence.set(expected.commit, baseline);
  }
  const baselines = [...evidence]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, context]) => context);
  const changed = baselines.some((baseline) => !equivalent(current, baseline));
  const reason = changed
    ? ({ code: "planning-context-changed" } as const)
    : origins.size !== baselines.length
      ? ({ code: "planning-context-unavailable" } as const)
      : null;
  return { baselines, reason };
}

function checkHistory(
  selection: Exclude<RevisionSelection, { kind: "invalid-revision" }>,
  history: readonly Discovery[],
) {
  const endpoints = new Map<string, Revision>();
  if (selection.kind === "compared") {
    if (
      selection.comparisons.length > 3 ||
      selection.comparisons.some((range) => range.changes.length > 20_000)
    )
      throw new Error("Planning comparison exceeds endpoint or change limits");
    for (const range of selection.comparisons)
      for (const revision of [range.before, range.after])
        if (revision.commit !== selection.tested.commit)
          endpoints.set(revision.commit, revision);
  }
  const seen = new Set<string>();
  for (const { identity } of history) {
    const expected =
      identity.kind === "committed" && endpoints.get(identity.revision.commit);
    if (
      !expected ||
      identity.kind !== "committed" ||
      identity.revision.repository !== selection.tested.repository ||
      !sameRevision(expected, identity.revision) ||
      seen.has(expected.commit)
    )
      throw new Error(
        "Historical discovery does not identify a unique comparison endpoint",
      );
    seen.add(expected.commit);
  }
}

const fallbackReasons = {
  push: [
    "invalid-comparison-input",
    "new-branch",
    "new-ref",
    "history-unavailable",
  ],
  pull_request: [
    "invalid-comparison-input",
    "no-merge-base",
    "ambiguous-merge-base",
    "history-unavailable",
  ],
  merge_group: [
    "invalid-comparison-input",
    "group-base-not-ancestor",
    "history-unavailable",
  ],
} as const;

function mergeParents(
  policy: EffectivePolicy,
  selection: Exclude<RevisionSelection, { kind: "invalid-revision" }>,
  comparisons: ImpactAssessment["comparisons"],
) {
  const supplied = selection.pullRequestParents;
  if (
    "pullRequestParents" in selection &&
    (!supplied ||
      Object.keys(supplied).length !== 2 ||
      !Object.hasOwn(supplied, "base") ||
      !Object.hasOwn(supplied, "head"))
  )
    throw new Error("Invalid merge parent evidence");
  if (policy.run.event !== "pull_request") {
    if (supplied) throw new Error("Unexpected merge parent evidence");
    return null;
  }
  const comparedBase = comparisons.find((c) => c.purpose === "from-base")
    ?.before.commit;
  const comparedHead = comparisons.find((c) => c.purpose === "from-head")
    ?.before.commit;
  const base = objectId(supplied ? supplied.base : comparedBase);
  const head = objectId(supplied ? supplied.head : comparedHead);
  if (
    !base ||
    !head ||
    base.length !== selection.tested.commit.length ||
    head.length !== selection.tested.commit.length ||
    base === selection.tested.commit ||
    head === selection.tested.commit ||
    (comparedBase && comparedBase !== base) ||
    (comparedHead && comparedHead !== head)
  )
    throw new Error("Invalid merge parents for planning");
  if (head === policy.provenance.revision.commit)
    throw new Error("Proposed head cannot identify trusted policy");
  return { base, head };
}

// Input records come directly from bounded discovery and revision selection.
// There is no executable or deserialised plan input at this boundary.
export function planningImpact(
  policy: EffectivePolicy,
  input: PlanningImpactInput,
  context: PlanningContext,
): PlanningImpact {
  const receipt = contexts.get(context);
  if (
    receipt?.policy !== policy ||
    !sameSnapshot(input.discovery.identity, policy.run.candidate) ||
    policy.registryVersion !== moduleRegistry.version
  )
    throw new Error("Planning inputs identify different snapshots or policies");
  if (input.kind === "local") {
    if (
      input.discovery.identity.kind === "committed" ||
      Object.keys(input).length !== 2 ||
      !Object.hasOwn(input, "discovery")
    )
      throw new Error("Invalid local full-validation inputs");
    discoveryInventory(input.discovery);
    const { targets, dependencies, gaps } = projectTargets(input.discovery);
    return {
      comparisonMode: "full",
      comparisons: [],
      pullRequestParents: null,
      dependencies,
      context,
      baselines: [],
      changedPaths: null,
      fallbacks: [],
      unresolved: gaps.length
        ? [{ identity: input.discovery.identity, gaps }]
        : [],
      targets: targets.map((target) => {
        const sourceImpact = {
          status: "affected",
          reason: {
            code: target.unconditional ? "unconditional" : "full-validation",
          },
        } as const;
        return { target, ...sourceImpact, sourceImpact };
      }),
    };
  }
  if (
    input.kind !== "hosted" ||
    Object.keys(input).some(
      (key) =>
        !["kind", "discovery", "selection", "history", "baselines"].includes(
          key,
        ),
    )
  )
    throw new Error("Invalid hosted planning inputs");
  const {
    selection,
    discovery,
    history = [],
    baselines: supplied = [],
  } = input;
  requireTestedRevision(selection);
  const event = policy.run.event;
  const shape = ["kind", "tested", "pullRequestParents"];
  if (selection.kind === "compared") shape.push("comparisons");
  else if (selection.kind === "fallback") shape.push("reason");
  else if (selection.kind !== "full")
    throw new Error("Unknown planning comparison mode");
  if (
    shape.some(
      (key) => key !== "pullRequestParents" && !Object.hasOwn(selection, key),
    ) ||
    Object.keys(selection).some((key) => !shape.includes(key))
  )
    throw new Error("Conflicting planning comparison modes");
  if (selection.kind === "fallback") {
    const reasons: readonly string[] =
      event === "push" || event === "pull_request" || event === "merge_group"
        ? fallbackReasons[event]
        : [];
    if (!reasons.includes(selection.reason))
      throw new Error("Invalid planning fallback reason");
  }
  if (history.length > 3 || supplied.length > 3)
    throw new Error("Too many historical planning inputs");
  checkHistory(selection, history);
  discoveryInventory(discovery);
  function endpoint(revision: Revision) {
    if (
      ("repository" in revision &&
        revision.repository !== policy.run.repository) ||
      (revision.commit === policy.provenance.revision.commit &&
        revision.tree !== policy.provenance.revision.tree)
    )
      throw new Error("Comparison revision conflicts with planning identity");
    return { commit: revision.commit, tree: revision.tree };
  }
  const { commit, tree, repository } = selection.tested;
  const tested = { commit, tree, repository };
  const selected =
    selection.kind === "compared"
      ? {
          ...selection,
          tested,
          comparisons: selection.comparisons.map((range) => ({
            purpose: range.purpose,
            before: endpoint(range.before),
            after: endpoint(range.after),
            changes: range.changes,
          })),
        }
      : { ...selection, tested };
  const changedPaths =
    selection.kind === "compared"
      ? verifiedChangedPaths(selection.comparisons, [discovery, ...history])
      : null;
  const raw = assessImpact(selected, discovery, history);
  if (
    !compatibleComparison(policy.run.event, raw) ||
    raw.fallbacks.some((reason) => reason.code === "invalid-comparison")
  )
    throw new Error("Invalid planning comparison for this invocation");
  const parents = mergeParents(policy, selection, raw.comparisons);
  const delta = new Map(
    selected.kind === "compared"
      ? selected.comparisons.map(
          (range) =>
            [
              range.purpose,
              changesDigest(range.changes, receipt.digest),
            ] as const,
        )
      : [],
  );
  const comparisons = raw.comparisons.map((range) => {
    const changesDigest = delta.get(range.purpose);
    if (!changesDigest) throw new Error("Missing comparison evidence");
    return { ...range, changesDigest };
  });
  const { baselines, reason } = baselineEvidence(
    context,
    selection.tested,
    raw.comparisons,
    supplied,
  );
  const widening = changedPaths?.includes(configurationPath)
    ? ({ code: "candidate-configuration-changed" } as const)
    : reason;
  const reviewed = new Set(context.reviewedCapabilities);
  const fallbacks: (ImpactReason | Widening)[] = [...raw.fallbacks];
  if (widening) fallbacks.push(widening);
  const targets = raw.targets.map(
    ({ target, status, reason: sourceReason }) => {
      const sourceImpact = { status, reason: sourceReason };
      // Reviewed operations may depend on project code or external resources
      // beyond the declaration's source and dependency graph.
      const invocationReason = reviewed.has(target.module)
        ? ({ code: "reviewed-inputs-unbounded" } as const)
        : null;
      const broaden = status === "unaffected" && (widening ?? invocationReason);
      return {
        target,
        sourceImpact,
        status: broaden ? ("affected" as const) : status,
        reason: broaden || sourceReason,
      };
    },
  );
  return {
    comparisonMode: raw.comparisonMode,
    comparisons,
    pullRequestParents: parents,
    dependencies: raw.dependencies,
    context,
    baselines,
    changedPaths,
    fallbacks,
    targets,
    unresolved: raw.unresolved.map(({ revision, gaps }) => ({
      identity: {
        kind: "committed",
        revision: { ...revision, repository: selection.tested.repository },
      },
      gaps,
    })),
  };
}

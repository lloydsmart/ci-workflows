import { ancestors, type Discovery } from "./discovery/model.ts";
import {
  type Dependency,
  type Gap,
  moduleRegistry,
  type Projection,
  projectTargets,
  type Scope,
  type Target,
} from "./modules/index.ts";
import {
  type Change,
  type ComparisonEvidence,
  type RepositoryRevision,
  type Revision,
  type RevisionSelection,
  type TreeEntry,
  objectId,
} from "./revision.ts";

type Purpose = ComparisonEvidence["purpose"];
const purposeOrder: Record<Purpose, number> = {
  previous: 0,
  group: 0,
  proposal: 0,
  "from-base": 1,
  "from-head": 2,
};

interface ChangeWitness {
  readonly purpose: Purpose;
  readonly side: "before" | "after";
  readonly path: string;
  readonly change: Change["kind"];
  readonly transition: "presence" | "path" | "content" | "type" | "mode";
}
type Fallback = Extract<RevisionSelection, { kind: "fallback" }>["reason"];
export type ImpactReason =
  | {
      readonly code:
        | Fallback
        | "invalid-comparison"
        | "full-validation"
        | "unconditional"
        | "disjoint-inputs";
    }
  | {
      readonly code: "incomplete-history" | "ambiguous-history";
      readonly revision: Revision;
    }
  | (ChangeWitness &
      (
        | {
            readonly code:
              | "source"
              | "structural-directory"
              | "missing-path-evidence";
          }
        | {
            readonly code: "historical-scope";
            readonly previousScope: Scope;
            readonly root: string;
          }
        | {
            readonly code: "dependency";
            readonly relationship: Dependency["kind"];
            readonly root: string;
          }
        | {
            readonly code: "uncertain-input";
            readonly issue: Gap["code"];
            readonly evidencePath: string;
            readonly evidenceRevision: Revision;
            readonly module: string | null;
            readonly root: string;
          }
      ));

export interface ImpactAssessment {
  readonly tested: RepositoryRevision;
  readonly registryVersion: number;
  readonly comparisonMode: "full" | "fallback" | "compared";
  readonly comparisons: readonly Pick<
    ComparisonEvidence,
    "purpose" | "before" | "after"
  >[];
  readonly targets: readonly {
    target: Target;
    status: "affected" | "unaffected";
    reason: ImpactReason;
  }[];
  readonly dependencies: readonly Dependency[];
  readonly unresolved: readonly { revision: Revision; gaps: readonly Gap[] }[];
  readonly fallbacks: readonly ImpactReason[];
}

function same(a: Revision, b: Revision) {
  return a.commit === b.commit && a.tree === b.tree;
}
function valid(revision: Revision, width?: number) {
  return (
    !!objectId(revision.commit) &&
    !!objectId(revision.tree) &&
    revision.commit.length === revision.tree.length &&
    (width === undefined || revision.commit.length === width)
  );
}

export function requireTestedRevision(
  selection: RevisionSelection,
): asserts selection is Exclude<
  RevisionSelection,
  { kind: "invalid-revision" }
> {
  if (
    selection.kind === "invalid-revision" ||
    !selection.tested ||
    !valid(selection.tested) ||
    typeof selection.tested.repository !== "string" ||
    !selection.tested.repository.length
  )
    throw new Error("Invalid tested revision");
}

// Accept only complete shapes produced by Phase 2A. In particular, the proposal
// endpoint is the head parent, which need not have the tested tree.
function completeRanges(
  ranges: readonly ComparisonEvidence[],
  tested: Revision,
) {
  if (ranges.length !== 1 && ranges.length !== 3) return false;
  const [single] = ranges;
  const trees = new Map([[tested.commit, tested.tree]]);
  for (const range of ranges) {
    if (
      (range.before.tree === range.after.tree) !==
      (range.changes.length === 0)
    )
      return false;
    for (const revision of [range.before, range.after]) {
      const tree = trees.get(revision.commit);
      if (
        !valid(revision, tested.commit.length) ||
        (tree && tree !== revision.tree)
      )
        return false;
      trees.set(revision.commit, revision.tree);
    }
  }
  if (
    ranges.length === 1 &&
    single &&
    ["previous", "group"].includes(single.purpose)
  )
    return same(single.after, tested);
  if (ranges.length !== 3) return false;
  const proposal = ranges.find((r) => r.purpose === "proposal");
  const base = ranges.find((r) => r.purpose === "from-base");
  const head = ranges.find((r) => r.purpose === "from-head");
  return (
    proposal &&
    base &&
    head &&
    same(proposal.after, head.before) &&
    same(base.after, tested) &&
    same(head.after, tested)
  );
}

function indexDiscovery(discovery: Discovery, revision: Revision) {
  const projection = projectTargets(discovery);
  const sources = new Map<string, Target[]>();
  for (const target of projection.targets) {
    for (const { path } of target.sources) {
      const list = sources.get(path) ?? [];
      list.push(target);
      sources.set(path, list);
    }
  }
  return {
    projection,
    revision,
    sources,
    files: new Map(discovery.files.map((file) => [file.path, file])),
    dependencies: Map.groupBy(projection.dependencies, (d) => d.path),
    gaps: Map.groupBy(projection.gaps, (g) => g.path),
  };
}
type Index = ReturnType<typeof indexDiscovery>;

// A scope shared by thousands of changes/targets needs only one decisive
// witness. Index rules by module and component-delimited root, never expand a
// repository-wide dependency into a change-by-target product.
class Selections {
  private readonly scopes = new Map<string | null, Map<string, ImpactReason>>();
  // Keep one witness per broadening cause, scope and comparison side. The
  // unresolved groups retain every contributing discovery observation.
  readonly fallbacks = new Map<string, ImpactReason>();

  affect(
    module: string | null,
    root: string,
    reason: ImpactReason,
    fallback = false,
  ) {
    const roots = this.scopes.get(module) ?? new Map<string, ImpactReason>();
    if (!roots.has(root)) roots.set(root, reason);
    this.scopes.set(module, roots);
    if (fallback) {
      const key = JSON.stringify([
        reason.code,
        module,
        root,
        "purpose" in reason && reason.purpose,
        "side" in reason && reason.side,
        reason.code === "uncertain-input" && reason.issue,
        reason.code === "uncertain-input" && reason.evidenceRevision.commit,
        "revision" in reason && reason.revision.commit,
      ]);
      if (!this.fallbacks.has(key)) this.fallbacks.set(key, reason);
    }
  }

  match(target: Target): ImpactReason | undefined {
    if (target.unconditional) return { code: "unconditional" };
    const local = this.scopes.get(target.module);
    const shared = this.scopes.get(null);
    function at(path: string) {
      return local?.get(path) ?? shared?.get(path);
    }
    function containing(path: string) {
      const direct = at(path);
      if (direct) return direct;
      for (const root of ancestors(path)) {
        const reason = at(root);
        if (reason) return reason;
      }
    }
    for (const { path } of target.sources) {
      const reason = containing(path);
      if (reason) return reason;
    }
    return containing(target.scope.path);
  }
}

function transition(change: Change): ChangeWitness["transition"] {
  if (!("before" in change && "after" in change)) return "presence";
  if (change.before.path !== change.after.path) return "path";
  if (change.before.mode !== change.after.mode) {
    const ordinary = (entry: TreeEntry) =>
      entry.mode === "100644" || entry.mode === "100755";
    return ordinary(change.before) && ordinary(change.after) ? "mode" : "type";
  }
  return "content";
}

function applySide(
  index: Index,
  candidate: Index,
  changes: Selections,
  entry: TreeEntry,
  witness: ChangeWitness,
) {
  const path = entry.path;
  if (entry.type === "tree") {
    changes.affect(
      null,
      "",
      { ...witness, code: "structural-directory" },
      true,
    );
    return;
  }
  const file = index.files.get(path);
  const type =
    entry.mode === "120000"
      ? "symlink"
      : entry.type === "commit"
        ? "gitlink"
        : "file";
  if (file?.type !== type) {
    changes.affect(
      null,
      "",
      { ...witness, code: "missing-path-evidence" },
      true,
    );
    return;
  }
  const deps = index.dependencies.get(path) ?? [];
  const sources = index.sources.get(path) ?? [];
  for (const dep of deps) {
    changes.affect(dep.module, dep.root, {
      ...witness,
      code: "dependency",
      relationship: dep.kind,
      root: dep.root,
    });
  }
  for (const target of sources) {
    const surviving = candidate.sources
      .get(path)
      ?.some((t) => t.id === target.id);
    if (index === candidate || surviving) {
      changes.affect(target.module, path, { ...witness, code: "source" });
    } else {
      // The old project can split into new projects and standalone files.
      // A disappearing standalone has no evidenced owner to bound its peers.
      const root = target.scope.kind === "file" ? "" : target.scope.path;
      changes.affect(
        target.module,
        root,
        {
          ...witness,
          code: "historical-scope",
          previousScope: target.scope,
          root,
        },
        true,
      );
    }
  }
  for (const gap of index.gaps.get(path) ?? []) {
    if (gap.code === "input-without-target") continue;
    if (
      (gap.code === "unsupported-capability" ||
        gap.code === "incomplete-workspace-membership") &&
      deps.length
    )
      continue;
    selectGap(index, changes, witness, gap);
  }
}

function selectGap(
  index: Index,
  changes: Selections,
  witness: ChangeWitness,
  gap: Gap,
) {
  const root = gap.root ?? "";
  changes.affect(
    gap.module,
    root,
    {
      ...witness,
      code: "uncertain-input",
      issue: gap.code,
      evidencePath: gap.path,
      evidenceRevision: index.revision,
      module: gap.module,
      root,
    },
    true,
  );
}

// An unresolved declaration may name a changed input elsewhere. A budget or
// truncated header can also hide the previous classification of an unchanged
// file. Neither establishes that the candidate's current target is disjoint.
function openRelationships(
  index: Index,
  changes: Selections,
  witness: ChangeWitness,
) {
  for (const gap of index.projection.gaps) {
    if (
      gap.detector === "manifest" ||
      gap.code === "unresolved-references" ||
      gap.code === "byte-budget" ||
      gap.code === "header-limit"
    ) {
      selectGap(index, changes, witness, gap);
    }
  }
}

function applyRange(
  range: ComparisonEvidence,
  before: Index,
  after: Index,
  candidate: Index,
  selections: Selections,
) {
  // The same facts in a different enumeration order must yield the same
  // decisive witness, including when several inputs invalidate one target.
  const firstPath = (change: Change) =>
    "before" in change ? change.before.path : change.after.path;
  const changes = range.changes.toSorted((a, b) => {
    const left = firstPath(a);
    const right = firstPath(b);
    return left < right ? -1 : left > right ? 1 : 0;
  });
  let firstChange: ChangeWitness | undefined;
  for (const change of changes) {
    if (
      change.kind === "modified" &&
      change.before.type === "tree" &&
      change.after.type === "tree" &&
      change.before.path === change.after.path
    )
      continue;
    for (const side of ["before", "after"] as const) {
      const entry =
        side === "before"
          ? "before" in change && change.before
          : "after" in change && change.after;
      if (!entry) continue;
      const witness = {
        purpose: range.purpose,
        side,
        path: entry.path,
        change: change.kind,
        transition: transition(change),
      };
      applySide(
        side === "before" ? before : after,
        candidate,
        selections,
        entry,
        witness,
      );
      firstChange ??= witness;
    }
  }
  if (firstChange) {
    for (const index of new Set([before, after, candidate]))
      openRelationships(index, selections, firstChange);
  } else if (range.before.tree !== range.after.tree) {
    selections.affect(null, "", { code: "invalid-comparison" }, true);
  }
}

export function assessImpact(
  selection: RevisionSelection,
  discovery: Discovery,
  history: readonly Discovery[] = [],
): ImpactAssessment {
  requireTestedRevision(selection);
  const { tested } = selection;
  const identity = discovery.identity;
  if (
    identity.kind !== "committed" ||
    !same(identity.revision, tested) ||
    identity.revision.repository !== tested.repository
  )
    throw new Error("Discovery does not identify the tested revision");

  const candidate = indexDiscovery(discovery, tested);
  const indexes = new Map([[tested.commit, candidate]]);
  const unresolved: { revision: Revision; gaps: Projection["gaps"] }[] = [];
  function record(revision: Revision, index: Index) {
    if (index.projection.gaps.length)
      unresolved.push({ revision, gaps: index.projection.gaps });
  }
  record(tested, candidate);
  const changes = new Selections();
  const comparisons =
    selection.kind === "compared"
      ? selection.comparisons.toSorted(
          (a, b) => purposeOrder[a.purpose] - purposeOrder[b.purpose],
        )
      : [];
  if (selection.kind !== "compared") {
    changes.affect(
      null,
      "",
      {
        code: selection.kind === "full" ? "full-validation" : selection.reason,
      },
      selection.kind === "fallback",
    );
  } else if (!completeRanges(comparisons, tested)) {
    changes.affect(null, "", { code: "invalid-comparison" }, true);
  } else {
    for (const range of comparisons) {
      for (const revision of [range.before, range.after]) {
        if (indexes.has(revision.commit)) continue;
        const matches = history.filter(
          ({ identity: id }) =>
            id.kind === "committed" &&
            same(id.revision, revision) &&
            id.revision.repository === tested.repository,
        );
        const [endpoint] = matches;
        if (matches.length === 1 && endpoint) {
          const index = indexDiscovery(endpoint, revision);
          indexes.set(revision.commit, index);
          record(revision, index);
        } else {
          changes.affect(
            null,
            "",
            {
              code: matches.length ? "ambiguous-history" : "incomplete-history",
              revision,
            },
            true,
          );
        }
      }
      const before = indexes.get(range.before.commit);
      const after = indexes.get(range.after.commit);
      if (before && after) applyRange(range, before, after, candidate, changes);
    }
  }
  return {
    registryVersion: moduleRegistry.version,
    comparisonMode: selection.kind,
    tested,
    comparisons: comparisons.map(({ purpose, before, after }) => ({
      purpose,
      before,
      after,
    })),
    dependencies: candidate.projection.dependencies,
    targets: candidate.projection.targets.map((target) => {
      const reason = changes.match(target);
      return reason
        ? { target, status: "affected", reason }
        : { target, status: "unaffected", reason: { code: "disjoint-inputs" } };
    }),
    unresolved,
    fallbacks: [...changes.fallbacks.values()],
  };
}

import { freezeEvidence } from "../core/immutable.ts";
import { sameSnapshot } from "../core/policy/trust.ts";
import { scannerWorkExpectation } from "../core/results/evidence.ts";
import {
  isPendingInvocation,
  type EstablishedInvocation,
} from "../core/results/planning.ts";
import {
  historyLimits,
  isHistoryView,
  type HistoryView,
} from "./git-history.ts";
import { historyRuntime } from "./execution-runtime.ts";
import { sha256 } from "./execution-tree.ts";
import { imageScannerPolicy } from "./gitleaks-snapshot.ts";
import { planDigest } from "./plan-digest.ts";

export const historyPolicy = {
  ...imageScannerPolicy,
  version: 4,
  runtime: planDigest(historyRuntime),
  eligibility: {
    ...imageScannerPolicy.eligibility,
    modes: ["committed", "pre-push"],
  },
  selection:
    "exact synthetic heads, tags and remote refs plus HEAD and every non-deletion local update, peel to commit",
  traversal: "all parents and roots, no replacements, no shallow boundary",
  projection:
    "per parent, root against empty, two verified blobs, text -U0 no renames, no external diff or textconv, new path",
  metadata: "never detector input, no commit exceptions, no ignore or baseline",
  coverage: {
    ...imageScannerPolicy.coverage,
    required: ["allRefs", "testedCommit", "completeHistory", "rootPatches"],
    emptyInventory: "one observed empty directory per edge without added bytes",
  },
  threshold: "warning",
  historyLimits,
} as const;
freezeEvidence(historyPolicy);
export const historyPolicyDigest = planDigest(historyPolicy);

export function historyInput(inv: EstablishedInvocation, view: HistoryView) {
  if (
    !isPendingInvocation(inv) ||
    !isHistoryView(view) ||
    inv.scannerPolicyDigest !== historyPolicyDigest ||
    inv.historyManifest !== view.digest ||
    inv.scannerMode !== "full-history" ||
    (inv.binding.run.event === "pre-push") !== view.manifest.required.prePush ||
    !sameSnapshot(inv.binding.run.candidate, {
      kind: "committed",
      revision: view.manifest.required.tested,
    })
  )
    throw new Error("history-input-mismatch");
  const work = scannerWorkExpectation(
    inv.scanner.id,
    inv.scannerMode,
    historyPolicyDigest,
    planDigest,
    view.digest,
  );
  const manifestDigest = planDigest([
    "history-input-v1",
    inv.binding,
    work,
    view.digest,
  ]);
  const targets = view.manifest.operands.map((item, i) => {
    const bytes = view.content(i);
    if (
      bytes.length !== item.size ||
      (item.path !== "." && sha256(bytes) !== item.sha256)
    )
      throw new Error("history-input-mismatch");
    return {
      ...item,
      kind: item.path === "." ? "directory" : "file",
      ordinal: i,
    };
  });
  return { work, manifestDigest, targets };
}

// Run this separately for detector summaries and kernel observations. A
// merge needs one complete contribution per parent, including empty edges.
export function historyCoverage(
  view: HistoryView,
  observed: ReadonlySet<number>,
) {
  if (!isHistoryView(view)) throw new Error("history-input-mismatch");
  const { roots, commits, edges, operands, required } = view.manifest;
  const complete = new Set<string>();
  for (const { commit, parents } of commits) {
    const done = edges.filter(
      (e) =>
        e.commit === commit &&
        e.operands.length > 0 &&
        e.operands.every((n) => observed.has(n)),
    );
    if (
      parents.length
        ? parents.every((p) => done.some((e) => e.parent === p))
        : done.some((e) => e.parent === null)
    )
      complete.add(commit);
  }
  const refs = roots.filter((r) => r.kind === "ref");
  const outgoing = roots.filter((r) => r.kind === "outgoing");
  const initial = commits.filter((c) => !c.parents.length);
  return {
    mode: "full-history" as const,
    policyDigest: historyPolicyDigest,
    allRefs:
      refs.length === required.refs.length &&
      refs.every((r) => complete.has(r.commit)),
    testedCommit: complete.has(required.tested.commit),
    completeHistory:
      complete.size === commits.length &&
      observed.size === operands.length &&
      outgoing.length === required.updates.filter((u) => u.tip).length &&
      outgoing.every((r) => complete.has(r.commit)),
    rootPatches:
      initial.length > 0 && initial.every((c) => complete.has(c.commit)),
  };
}

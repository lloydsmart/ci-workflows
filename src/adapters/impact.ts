import type { Discovery } from "../core/discovery/model.ts";
import { assessImpact, requireTestedRevision } from "../core/impact.ts";
import type { Revision, RevisionSelection } from "../core/revision.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";
import { discoverSnapshot } from "./discovery.ts";
import type { GitRepository } from "./git.ts";

// These ceilings apply to the entire assessment, including the tested tree.
const maxCapturedBytes = 32 * 1024 * 1024;
const maxInspectedBytes = 2 * 1024 * 1024;
const maxHistoricalEndpoints = 3; // PR merge base, base and head

interface AcquisitionLimits {
  readonly maxCapturedBytes?: number;
  readonly maxInspectedBytes?: number;
}

function budget(limit: number | undefined, ceiling: number): number {
  if (limit === undefined) return ceiling;
  if (!Number.isSafeInteger(limit) || limit < 0 || limit > ceiling)
    throw new Error("Invalid impact acquisition limit");
  return limit;
}

// The selection comes from selectComparison. Its checkout check precedes even
// full validation. Subsequent snapshot reads use only those immutable IDs.
export async function acquireImpactDiscovery(
  reader: Pick<GitRepository, "snapshot">,
  selection: RevisionSelection,
  limits: AcquisitionLimits = {},
  inspectSnapshot?: (snapshot: RepositorySnapshot) => void,
) {
  requireTestedRevision(selection);
  const { tested } = selection;
  let captureRemaining = budget(limits.maxCapturedBytes, maxCapturedBytes);
  let inspectRemaining = budget(limits.maxInspectedBytes, maxInspectedBytes);

  async function acquire(revision: Revision): Promise<Discovery> {
    const snapshot = await reader.snapshot(
      {
        kind: "committed",
        revision: { ...revision, repository: tested.repository },
      },
      { maxContentBytes: captureRemaining },
    );
    const { identity } = snapshot;
    if (
      identity.kind !== "committed" ||
      identity.revision.commit !== revision.commit ||
      identity.revision.tree !== revision.tree ||
      identity.revision.repository !== tested.repository
    )
      throw new Error("Snapshot does not identify the requested revision");
    for (const entry of snapshot.entries) {
      if (entry.type === "file" || entry.type === "symlink")
        captureRemaining -= entry.size;
    }
    inspectSnapshot?.(snapshot);
    const result = discoverSnapshot(snapshot, inspectRemaining);
    inspectRemaining -= result.inspectedBytes;
    return result;
  }

  // Fail on an unreadable candidate. Only successful discoveries outlive the
  // capture that produced them. No snapshot bytes enter the assessment.
  const candidate = await acquire(tested);
  const history: Discovery[] = [];
  if (selection.kind === "compared" && selection.comparisons.length <= 3) {
    const endpoints = new Map<string, Revision>();
    for (const { before, after } of selection.comparisons) {
      for (const revision of [before, after]) {
        if (revision.commit !== tested.commit || revision.tree !== tested.tree)
          endpoints.set(`${revision.commit}:${revision.tree}`, revision);
      }
    }
    if (endpoints.size <= maxHistoricalEndpoints) {
      for (const revision of endpoints.values()) {
        try {
          history.push(await acquire(revision));
        } catch {
          // The core records missing evidence and broadens scope. A failed
          // capture may have spent budget before throwing; do not try again.
          break;
        }
      }
    }
  }
  return { discovery: candidate, history };
}

export async function assessRepositoryImpact(
  reader: Pick<GitRepository, "snapshot">,
  selection: RevisionSelection,
  limits: AcquisitionLimits = {},
) {
  const { discovery, history } = await acquireImpactDiscovery(
    reader,
    selection,
    limits,
  );
  return assessImpact(selection, discovery, history);
}

import {
  type ComparisonEvidence,
  type ComparisonInput,
  HistoryUnavailable,
  type InvalidRevision,
  type ObjectId,
  type Revision,
  type RevisionReader,
  type RevisionSelection,
} from "./revision.ts";

async function endpoint(reader: RevisionReader, commit: ObjectId) {
  const revision = await reader.resolve(commit);
  if (!revision) throw new HistoryUnavailable();
  return revision;
}

async function evidence(
  reader: RevisionReader,
  purpose: ComparisonEvidence["purpose"],
  before: Revision,
  after: Revision,
): Promise<ComparisonEvidence> {
  return {
    purpose,
    before,
    after,
    changes: await reader.compare(before, after),
  };
}

export async function selectComparison(
  reader: RevisionReader,
  input: ComparisonInput | InvalidRevision,
): Promise<RevisionSelection> {
  if ("kind" in input) return input;
  const { comparison } = input;
  const checkout = await reader.checkedOut();
  if (!checkout || checkout.commit !== input.expected) {
    return {
      kind: "invalid-revision",
      reason: "The checkout does not identify the expected commit and tree.",
    };
  }
  const tested = { ...checkout, repository: input.repository };
  let parentsEvidence: {
    pullRequestParents?: { base: ObjectId; head: ObjectId };
  } = {};
  if (comparison.kind === "integration") {
    const parents = await reader.parents(tested.commit);
    const [base, head] = parents;
    if (
      parents.length !== 2 ||
      !base ||
      !head ||
      (comparison.base !== undefined && parents[0] !== comparison.base) ||
      (comparison.head !== undefined && parents[1] !== comparison.head)
    ) {
      return {
        kind: "invalid-revision",
        reason: "The tested commit does not have the expected merge parents.",
      };
    }
    parentsEvidence = { pullRequestParents: { base, head } };
  }

  try {
    switch (comparison.kind) {
      case "full":
        return { kind: "full", tested };
      case "fallback":
        return { ...comparison, tested };
      case "previous":
      case "group": {
        const before = await endpoint(reader, comparison.before);
        if (comparison.kind === "group") {
          const bases = await reader.mergeBases(before.commit, tested.commit);
          if (bases.length !== 1 || bases[0] !== before.commit) {
            return {
              kind: "fallback",
              tested,
              reason: "group-base-not-ancestor",
            };
          }
        }
        return {
          kind: "compared",
          tested,
          comparisons: [
            await evidence(reader, comparison.kind, before, checkout),
          ],
        };
      }
      case "integration": {
        if (!comparison.base || !comparison.head) {
          return {
            kind: "fallback",
            tested,
            ...parentsEvidence,
            reason: "invalid-comparison-input",
          };
        }
        const base = await endpoint(reader, comparison.base);
        const head = await endpoint(reader, comparison.head);
        const bases = await reader.mergeBases(base.commit, head.commit);
        const ancestor = bases[0];
        if (ancestor === undefined || bases.length > 1) {
          return {
            kind: "fallback",
            tested,
            ...parentsEvidence,
            reason:
              ancestor === undefined ? "no-merge-base" : "ambiguous-merge-base",
          };
        }
        const fork = await endpoint(reader, ancestor);
        return {
          kind: "compared",
          tested,
          ...parentsEvidence,
          comparisons: [
            await evidence(reader, "proposal", fork, head),
            await evidence(reader, "from-base", base, checkout),
            await evidence(reader, "from-head", head, checkout),
          ],
        };
      }
    }
  } catch (error) {
    if (error instanceof HistoryUnavailable) {
      return {
        kind: "fallback",
        tested,
        ...parentsEvidence,
        reason: "history-unavailable",
      };
    }
    throw error;
  }
}

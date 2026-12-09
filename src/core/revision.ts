declare const objectIdBrand: unique symbol;
export type ObjectId = string & { readonly [objectIdBrand]: true };

export function objectId(value: unknown): ObjectId | undefined {
  if (
    typeof value !== "string" ||
    (value.length !== 40 && value.length !== 64) ||
    /[^0-9a-f]/.test(value) ||
    /^0+$/.test(value)
  ) {
    return undefined;
  }
  return value as ObjectId;
}

export interface Revision {
  readonly commit: ObjectId;
  readonly tree: ObjectId;
}

export interface RepositoryRevision extends Revision {
  readonly repository: string;
}

export type TreeEntry = { readonly path: string; readonly oid: ObjectId } & (
  | { readonly mode: "100644" | "100755" | "120000"; readonly type: "blob" }
  | { readonly mode: "040000"; readonly type: "tree" }
  | { readonly mode: "160000"; readonly type: "commit" }
);

export type Change =
  | { readonly kind: "added"; readonly after: TreeEntry }
  | { readonly kind: "deleted"; readonly before: TreeEntry }
  | {
      readonly kind: "modified" | "renamed";
      readonly before: TreeEntry;
      readonly after: TreeEntry;
    };

type InputFallback = "new-branch" | "new-ref" | "invalid-comparison-input";
export interface ComparisonInput {
  readonly repository: string;
  readonly expected: ObjectId;
  readonly comparison:
    | { readonly kind: "full" }
    | { readonly kind: "fallback"; readonly reason: InputFallback }
    | { readonly kind: "previous" | "group"; readonly before: ObjectId }
    | {
        readonly kind: "integration";
        readonly base: ObjectId | undefined;
        readonly head: ObjectId | undefined;
      };
}

export interface RevisionReader {
  checkedOut(): Promise<Revision | undefined>;
  resolve(id: ObjectId): Promise<Revision | undefined>;
  parents(commit: ObjectId): Promise<readonly ObjectId[]>;
  mergeBases(base: ObjectId, head: ObjectId): Promise<readonly ObjectId[]>;
  compare(before: Revision, after: Revision): Promise<readonly Change[]>;
}

// Only an unavailable comparison may widen scope. Invalid evidence is an error.
export class HistoryUnavailable extends Error {}

export interface InvalidRevision {
  readonly kind: "invalid-revision";
  readonly reason: string;
}

export interface ComparisonEvidence {
  readonly purpose:
    | "previous"
    | "group"
    | "proposal"
    | "from-base"
    | "from-head";
  readonly before: Revision;
  readonly after: Revision;
  readonly changes: readonly Change[];
}

export type RevisionSelection =
  | InvalidRevision
  | ({
      readonly tested: RepositoryRevision;
      // Verified merge parents remain available when historical trees cannot
      // be compared. Neither parent authenticates a source of policy.
      readonly pullRequestParents?: {
        readonly base: ObjectId;
        readonly head: ObjectId;
      };
    } & (
      | { readonly kind: "full" }
      | {
          readonly kind: "fallback";
          readonly reason:
            | InputFallback
            | "history-unavailable"
            | "no-merge-base"
            | "ambiguous-merge-base"
            | "group-base-not-ancestor";
        }
      | {
          readonly kind: "compared";
          readonly comparisons: readonly ComparisonEvidence[];
        }
    ));

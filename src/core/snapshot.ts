import type { ObjectId, Revision } from "./revision.ts";

export type SnapshotSource =
  | {
      readonly kind: "committed";
      readonly revision: Revision & { readonly repository?: string };
    }
  | { readonly kind: "staged" | "working-tree" };

export type SnapshotIdentity =
  | Extract<SnapshotSource, { kind: "committed" }>
  | { readonly kind: "staged" | "working-tree"; readonly digest: string };

// Committed captures can preserve the Git object ID in addition to the
// content fingerprint shared by staged and working-tree comparisons.
export type InventoryEntry = {
  readonly path: string;
  readonly oid?: ObjectId;
} & (
  | ({
      readonly digest: string;
      readonly size: number;
    } & (
      | { readonly type: "file"; readonly mode: "100644" | "100755" }
      | { readonly type: "symlink"; readonly mode: "120000" }
    ))
  | { readonly type: "directory"; readonly mode: "040000" }
  // The target recorded by the enclosing repository.
  | {
      readonly type: "gitlink";
      readonly mode: "160000";
      readonly oid: ObjectId;
    }
);

export interface RepositorySnapshot {
  readonly identity: SnapshotIdentity;
  readonly entries: readonly InventoryEntry[];
  // A detached copy of the captured bytes, optionally limited to a prefix.
  readContent(path: string, maxBytes?: number): Uint8Array;
}

export type InventoryChange =
  | { readonly kind: "added"; readonly after: InventoryEntry }
  | { readonly kind: "deleted"; readonly before: InventoryEntry }
  | {
      readonly kind: "modified";
      readonly before: InventoryEntry;
      readonly after: InventoryEntry;
    };

export function validateSnapshotPath(path: string): void {
  if (
    path.length === 0 ||
    !path.isWellFormed() ||
    path.includes("\0") ||
    path.startsWith("/") ||
    path.endsWith("/") ||
    path.includes("//") ||
    /(?:^|\/)(?:\.{1,2}|\.git)(?:\/|$)/i.test(path)
  ) {
    throw new Error("Invalid snapshot path");
  }
}

export function contentIdentity(entry: InventoryEntry): string {
  switch (entry.type) {
    case "directory":
      return "";
    case "gitlink":
      return entry.oid;
    default:
      return entry.digest;
  }
}

export function compareSnapshots(
  before: RepositorySnapshot,
  after: RepositorySnapshot,
): InventoryChange[] {
  const remaining = new Map(after.entries.map((entry) => [entry.path, entry]));
  const changes: InventoryChange[] = [];
  for (const old of before.entries) {
    const next = remaining.get(old.path);
    if (!next) {
      changes.push({ kind: "deleted", before: old });
      continue;
    }
    remaining.delete(old.path);
    if (
      old.mode !== next.mode ||
      contentIdentity(old) !== contentIdentity(next)
    ) {
      changes.push({ kind: "modified", before: old, after: next });
    }
  }
  for (const entry of remaining.values()) {
    changes.push({ kind: "added", after: entry });
  }
  return changes;
}

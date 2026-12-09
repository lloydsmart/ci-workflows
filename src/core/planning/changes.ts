import { discoveryInventory } from "../discovery/index.ts";
import type { Discovery } from "../discovery/model.ts";
import {
  type Change,
  type ComparisonEvidence,
  objectId,
  type TreeEntry,
} from "../revision.ts";
import {
  contentIdentity,
  type InventoryEntry,
  validateSnapshotPath,
} from "../snapshot.ts";

function inconsistent(): never {
  throw new Error("Comparison disagrees with captured inventory");
}
type Inventory = Map<string, InventoryEntry>;

// A root-tree OID and an arbitrary non-empty list of paths are insufficient
// to establish selective coverage. Check every surviving and removed leaf
// against its captured bytes, including both sides of moves and type changes.
export function verifiedChangedPaths(
  ranges: readonly ComparisonEvidence[],
  discoveries: readonly Discovery[],
) {
  const indexes = new Map<string, Inventory>();
  for (const discovery of discoveries) {
    if (discovery.identity.kind !== "committed") inconsistent();
    indexes.set(
      discovery.identity.revision.commit,
      new Map(
        discoveryInventory(discovery).map((entry) => [entry.path, entry]),
      ),
    );
  }
  const changed = new Set<string>();
  let complete = true;
  for (const range of ranges) {
    const before = indexes.get(range.before.commit);
    const after = indexes.get(range.after.commit);
    if (!before || !after) complete = false;
    const oldPaths = new Set<string>();
    const newPaths = new Set<string>();
    let pathUnits = 0;
    function record(
      entry: TreeEntry,
      observed: Set<string>,
      captured: Inventory | undefined,
    ) {
      if (typeof entry.path !== "string") inconsistent();
      pathUnits += entry.path.length;
      if (
        pathUnits > 4 * 1024 * 1024 ||
        objectId(entry.oid)?.length !== range.before.commit.length ||
        observed.has(entry.path)
      )
        inconsistent();
      validateSnapshotPath(entry.path);
      const type =
        entry.mode === "040000"
          ? "tree"
          : entry.mode === "160000"
            ? "commit"
            : ["100644", "100755", "120000"].includes(entry.mode)
              ? "blob"
              : null;
      if (type !== entry.type) inconsistent();
      const actual = captured?.get(entry.path);
      if (
        captured &&
        (!actual ||
          actual.mode !== entry.mode ||
          (actual.oid !== undefined && actual.oid !== entry.oid))
      )
        inconsistent();
      observed.add(entry.path);
      if (entry.type !== "tree") changed.add(entry.path);
    }
    for (const change of range.changes) {
      const left = "before" in change ? change.before : undefined;
      const right = "after" in change ? change.after : undefined;
      if (left) record(left, oldPaths, before);
      if (right) record(right, newPaths, after);
      switch (change.kind) {
        case "added":
          if (left || !right || before?.has(right.path)) inconsistent();
          break;
        case "deleted":
          if (right || !left || after?.has(left.path)) inconsistent();
          break;
        case "modified":
          if (
            !left ||
            !right ||
            left.path !== right.path ||
            (left.mode === right.mode && left.oid === right.oid)
          )
            inconsistent();
          break;
        case "renamed": {
          if (
            !left ||
            !right ||
            left.path === right.path ||
            left.mode !== right.mode ||
            left.oid !== right.oid ||
            before?.has(right.path) ||
            after?.has(left.path)
          )
            inconsistent();
          const old = before?.get(left.path);
          const next = after?.get(right.path);
          if (old && next && contentIdentity(old) !== contentIdentity(next))
            inconsistent();
          break;
        }
        default:
          inconsistent();
      }
    }
    if (before && after) {
      checkSide(before, after, oldPaths);
      checkSide(after, before, newPaths);
    }
  }
  return complete ? [...changed].sort() : null;
}

function checkSide(
  side: Inventory,
  other: Inventory,
  reported: ReadonlySet<string>,
) {
  for (const entry of side.values()) {
    const corresponding = other.get(entry.path);
    // An implied directory can lack a tree OID. Its contents remain covered
    // by the leaf comparison, including subdirectory additions and removals.
    if (entry.type === "directory" && corresponding?.type === "directory") {
      if (
        entry.oid &&
        corresponding.oid &&
        reported.has(entry.path) !== (entry.oid !== corresponding.oid)
      )
        inconsistent();
      continue;
    }
    const changed =
      !corresponding ||
      corresponding.mode !== entry.mode ||
      contentIdentity(corresponding) !== contentIdentity(entry);
    if (reported.has(entry.path) !== changed) inconsistent();
  }
}

export function changesDigest(
  changes: readonly Change[],
  digest: (value: unknown) => string,
) {
  const entry = ({ path, mode, type, oid }: TreeEntry) => ({
    path,
    mode,
    type,
    oid,
  });
  const rows = changes.map((change) => ({
    kind: change.kind,
    before: "before" in change ? entry(change.before) : null,
    after: "after" in change ? entry(change.after) : null,
  }));
  const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  rows.sort(
    (a, b) =>
      compare(a.before?.path ?? "", b.before?.path ?? "") ||
      compare(a.after?.path ?? "", b.after?.path ?? "") ||
      compare(a.kind, b.kind),
  );
  return digest(["comparison-changes-v1", rows]);
}

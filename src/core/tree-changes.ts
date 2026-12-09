import type { Change, TreeEntry } from "./revision.ts";

function byIdentity(entries: TreeEntry[]) {
  return Map.groupBy(entries, (entry) => entry.mode + entry.oid);
}

export function compareTrees(
  before: TreeEntry[],
  after: TreeEntry[],
): Change[] {
  const oldPaths = new Map(before.map((entry) => [entry.path, entry]));
  const newPaths = new Map(after.map((entry) => [entry.path, entry]));
  const removed = before.filter((entry) => !newPaths.has(entry.path));
  const added = after.filter((entry) => !oldPaths.has(entry.path));
  const oldGroups = byIdentity(removed);
  const newGroups = byIdentity(added);
  const paired = new Set<string>();
  const changes: Change[] = [];
  for (const entry of before) {
    const next = newPaths.get(entry.path);
    if (next) {
      if (next.mode !== entry.mode || next.oid !== entry.oid)
        changes.push({ kind: "modified", before: entry, after: next });
      continue;
    }
    const key = entry.mode + entry.oid;
    const candidates = newGroups.get(key);
    const replacement = candidates?.[0];
    if (
      oldGroups.get(key)?.length === 1 &&
      candidates?.length === 1 &&
      replacement
    ) {
      changes.push({ kind: "renamed", before: entry, after: replacement });
      paired.add(replacement.path);
    } else changes.push({ kind: "deleted", before: entry });
  }
  for (const entry of added) {
    if (!paired.has(entry.path)) changes.push({ kind: "added", after: entry });
  }
  return changes;
}

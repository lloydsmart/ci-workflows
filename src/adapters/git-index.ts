import { createHash } from "node:crypto";
import { objectId, type TreeEntry } from "../core/revision.ts";
import { validateSnapshotPath } from "../core/snapshot.ts";
import { readGitMetadata, readGitSetting } from "./git-metadata.ts";
import type { SnapshotBuilder } from "./snapshot.ts";
import { decodeUtf8 } from "./git-tree.ts";

function invalid(): never {
  throw new Error("Malformed or unsupported Git index");
}

// A valid cached subtree can preserve an empty directory in the next commit
// even with no stage-zero entry beneath it. Such an index requires more evidence.
function checkCacheTree(
  data: Buffer,
  hashSize: number,
  budget: SnapshotBuilder,
) {
  let offset = 0;
  let nodes = 1;
  while (offset < data.length) {
    budget.remainingMs();
    const end = data.indexOf(0, offset);
    const newline = end < 0 ? -1 : data.indexOf(10, end + 1);
    if (!nodes || end < 0 || newline < 0 || newline - end > 24) invalid();
    const counts = /^(-1|0|[1-9]\d*) (0|[1-9]\d*)$/.exec(
      data.toString("latin1", end + 1, newline),
    );
    if (!counts || (offset === 0) !== (end === offset)) invalid();
    const entries = Number(counts[1]);
    if (offset && entries === 0)
      throw new Error("Unsupported cached empty index directory");
    nodes += Number(counts[2]) - 1;
    offset = newline + 1 + (entries < 0 ? 0 : hashSize);
  }
  if (offset !== data.length || nodes !== 0) invalid();
}

// See gitformat-index. Reading the on-disk flags distinguishes intent-to-add
// from a legitimately staged empty blob without refreshing the index.
function parseIndex(
  bytes: Buffer,
  width: number,
  budget: SnapshotBuilder,
): TreeEntry[] {
  const hashSize = width / 2;
  if (bytes.length < 12 + hashSize || bytes.toString("latin1", 0, 4) !== "DIRC")
    invalid();
  const data = bytes.subarray(0, -hashSize);
  const digest = createHash(width === 40 ? "sha1" : "sha256")
    .update(data)
    .digest();
  if (!digest.equals(bytes.subarray(-hashSize)))
    throw new Error("Missing or invalid Git index checksum");
  const version = data.readUInt32BE(4);
  if (version < 2 || version > 4) invalid();
  const count = data.readUInt32BE(8);
  if (count > budget.limits.maxEntries)
    throw new Error("Git index entry limit exceeded");
  const entries: TreeEntry[] = [];
  let previous: Buffer = Buffer.alloc(0);
  let offset = 12;
  let pathBytes = 0;
  for (let index = 0; index < count; index++) {
    budget.remainingMs();
    const start = offset;
    // Ten 32-bit stat fields, followed by an object name and 16 bits of flags.
    if (offset + 42 + hashSize > data.length) invalid();
    const mode = data.readUInt32BE(offset + 24).toString(8);
    const oid = objectId(
      data.toString("hex", offset + 40, offset + 40 + hashSize),
    );
    const flags = data.readUInt16BE(offset + 40 + hashSize);
    if (!oid) invalid();
    if (flags & 0x3000) throw new Error("Unsupported unmerged index entry");
    offset += 42 + hashSize;
    if (flags & 0x4000) {
      if (version === 2 || offset + 2 > data.length) invalid();
      const extended = data.readUInt16BE(offset);
      if (extended & 0x2000)
        throw new Error("Unsupported intent-to-add index entry");
      if (extended & 0x4000)
        throw new Error("Unsupported sparse or skip-worktree index entry");
      if (extended !== 0) invalid();
      offset += 2;
    }

    let prefixSize = 0;
    if (version === 4) {
      // v4 removes a variable-length count of bytes from the previous name.
      let removed = 0;
      for (;;) {
        const byte = data[offset++];
        if (byte === undefined) invalid();
        removed = removed * 128 + (byte & 127);
        if (removed > previous.length) invalid();
        if (byte < 128) break;
        removed++;
      }
      prefixSize = previous.length - removed;
    }
    const end = data.indexOf(0, offset);
    if (end < 0) invalid();
    const pathSize = prefixSize + end - offset;
    if ((flags & 0xfff) !== Math.min(pathSize, 0xfff)) invalid();
    if (pathSize === 0)
      throw new Error("Unsupported empty or split index entry");
    pathBytes += pathSize;
    if (pathBytes > budget.limits.maxPathBytes)
      throw new Error("Git index path limit exceeded");
    const suffix = data.subarray(offset, end);
    const raw = prefixSize
      ? Buffer.concat([previous.subarray(0, prefixSize), suffix])
      : suffix;
    if (index && previous.compare(raw) >= 0) invalid();
    previous = raw;
    const path = decodeUtf8(raw);
    validateSnapshotPath(path);
    if (mode === "160000") entries.push({ path, oid, mode, type: "commit" });
    else if (mode === "100644" || mode === "100755" || mode === "120000")
      entries.push({ path, oid, mode, type: "blob" });
    else invalid();
    offset = end + 1;
    if (version !== 4) {
      const padding = (8 - ((offset - start) % 8)) % 8;
      if (
        offset + padding > data.length ||
        data.subarray(offset, offset + padding).some((byte) => byte !== 0)
      )
        invalid();
      offset += padding;
    }
  }
  while (offset < data.length) {
    budget.remainingMs();
    if (offset + 8 > data.length) invalid();
    const signature = data.toString("latin1", offset, offset + 4);
    const size = data.readUInt32BE(offset + 4);
    offset += 8;
    if (!/^[A-Z]/.test(signature))
      throw new Error(
        "Unsupported mandatory Git index extension (including split and sparse indexes)",
      );
    if (size > data.length - offset) invalid();
    if (signature === "TREE")
      checkCacheTree(data.subarray(offset, offset + size), hashSize, budget);
    offset += size;
  }
  // A slash suffix places each leaf next to any descendants in this ordering,
  // even when names like "a-1" would otherwise sort between "a" and "a/b".
  const prefixes = entries.map((entry) => `${entry.path}/`).sort();
  if (
    prefixes.some((path, i) => i > 0 && path.startsWith(prefixes[i - 1] ?? ""))
  )
    invalid();
  budget.remainingMs();
  return entries;
}

export async function readIndex(
  root: string,
  width: number,
  budget: SnapshotBuilder,
): Promise<TreeEntry[]> {
  if (width !== 40 && width !== 64)
    throw new Error("Unsupported Git object format");
  const sparse = await readGitSetting(root, "core.sparseCheckout", budget);
  if (sparse !== undefined && sparse !== "false")
    throw new Error("Unsupported sparse checkout");
  const bytes = await readGitMetadata(root, "index", 16 * 1024 * 1024, budget);
  return bytes === undefined ? [] : parseIndex(bytes, width, budget);
}

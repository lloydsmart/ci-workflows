import { objectId, type ObjectId, type TreeEntry } from "../core/revision.ts";
import { success, type GitOutput } from "./git-process.ts";
import type { SnapshotBuilder } from "./snapshot.ts";

export function parseObjectInfo(text: string, id: ObjectId) {
  if (text === `${id} missing`) return undefined;
  const fields = text.split(" ");
  const [name, type, size] = fields;
  if (
    fields.length !== 3 ||
    id !== name ||
    !type ||
    !["commit", "tree", "blob", "tag"].includes(type) ||
    !size ||
    !/^(0|[1-9][0-9]*)$/.test(size) ||
    !Number.isSafeInteger(Number(size))
  ) {
    throw new Error("Malformed Git object information");
  }
  return { type, size: Number(size) };
}

type BatchRead = (
  args: string[],
  options: { input: string; maxOutput: number; timeoutMs: number },
) => Promise<GitOutput>;

export async function captureObjects(
  entries: readonly TreeEntry[],
  builder: SnapshotBuilder,
  read: BatchRead,
): Promise<void> {
  builder.checkDeadline();
  if (entries.length > builder.limits.maxEntries)
    throw new Error("Snapshot entry limit exceeded");
  const blobs = entries.filter((entry) => entry.type === "blob");
  for (const entry of entries) {
    if (!objectId(entry.oid)) throw new Error("Invalid inventory object ID");
    if (entry.type === "tree") builder.addDirectory(entry.path, entry.oid);
    if (entry.type === "commit") builder.addGitlink(entry.path, entry.oid);
  }
  if (!blobs.length) return;
  // Full verified hex IDs are the only input to cat-file. Repeated blobs
  // appear once per captured path and count towards the retained byte limit.
  const input = blobs.map((entry) => `${entry.oid}\n`).join("");
  const headers = success(
    await read(["cat-file", "--batch-check"], {
      input,
      maxOutput: blobs.length * 96,
      timeoutMs: builder.remainingMs(),
    }),
  );
  const records = headers.toString("latin1").split("\n");
  if (records.pop() !== "" || records.length !== blobs.length)
    throw new Error("Malformed Git object batch");
  let total = 0;
  const sizes = blobs.map((entry, index) => {
    const info = parseObjectInfo(records[index] ?? "", entry.oid);
    if (info?.type !== "blob")
      throw new Error("Missing or invalid snapshot blob");
    if (info.size > builder.limits.maxFileBytes)
      throw new Error("Snapshot file limit exceeded");
    total += info.size;
    if (total > builder.remainingContentBytes)
      throw new Error("Snapshot content limit exceeded");
    return info.size;
  });

  // Default batch framing repeats each checked header and appends one LF
  // after exactly its declared number of raw payload bytes.
  const maxOutput = headers.length + blobs.length + total;
  const batch = success(
    await read(["-c", "core.bigFileThreshold=0", "cat-file", "--batch"], {
      input,
      maxOutput,
      timeoutMs: builder.remainingMs(),
    }),
  );
  if (batch.length !== maxOutput) throw new Error("Incomplete Git blob batch");
  let offset = 0;
  for (const [i, entry] of blobs.entries()) {
    const header = records[i];
    const size = sizes[i];
    if (header === undefined || size === undefined)
      throw new Error("Missing checked blob header");
    const start = offset + header.length + 1;
    const end = start + size;
    if (
      batch.toString("latin1", offset, start) !== `${header}\n` ||
      batch[end] !== 10
    ) {
      throw new Error("Malformed Git blob batch");
    }
    builder.addBlob(
      entry.path,
      entry.mode,
      batch.subarray(start, end),
      entry.oid,
    );
    offset = end + 1;
  }
}

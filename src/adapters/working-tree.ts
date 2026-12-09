import { constants, type BigIntStats } from "node:fs";
import {
  type FileHandle,
  lstat,
  open,
  opendir,
  readlink,
  stat,
} from "node:fs/promises";
import type { TreeEntry } from "../core/revision.ts";
import { validateSnapshotPath } from "../core/snapshot.ts";
import { decodeUtf8 } from "./git-tree.ts";
import type { SnapshotBuilder } from "./snapshot.ts";

// The Linux x86-64 UAPI value. Node exposes O_DIRECTORY and O_NOFOLLOW but
// currently has no O_PATH constant or openat/readlinkat API.
const pathOnly = 0o10000000 | constants.O_NOFOLLOW;
const fdPath = (handle: FileHandle) => `/proc/self/fd/${handle.fd}`;

function changed(): never {
  throw new Error("Working tree changed during snapshot acquisition");
}

function stamp(s: BigIntStats): string {
  return [s.dev, s.ino, s.mode, s.size, s.mtimeNs, s.ctimeNs].join("/");
}

interface Pinned {
  handle: FileHandle;
  name: string;
  stats: BigIntStats;
}

function errno(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

async function openComponent(path: string, directory: boolean) {
  try {
    return await open(path, pathOnly | (directory ? constants.O_DIRECTORY : 0));
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "ELOOP"].includes(String(errno(error))))
      return undefined;
    throw error;
  }
}

// Resolve one component at a time. A procfs descriptor followed by a single
// validated component cannot resolve through an intermediate candidate link.
// Keep the final parent pinned for readlink, which never opens the link target.
async function withPinned<T>(
  root: string,
  path: string,
  builder: SnapshotBuilder,
  visit: (pinned: Pinned) => Promise<T>,
): Promise<T | undefined> {
  if (process.platform !== "linux" || process.arch !== "x64")
    throw new Error(
      "Working-tree acquisition requires Linux x86-64 and procfs",
    );
  builder.checkDeadline();
  if (Buffer.byteLength(path) > builder.limits.maxPathBytes)
    throw new Error("Working-tree path exceeds snapshot limit");
  if (path) validateSnapshotPath(path);
  const parents = path.split("/");
  const leaf = parents.pop();
  try {
    let parent = await open(root, pathOnly | constants.O_DIRECTORY);
    try {
      // A missing descriptor mount must not look like a deleted candidate.
      const proc = fdPath(parent);
      const rootStats = await parent.stat({ bigint: true });
      const procStats = await stat(proc, { bigint: true });
      if (rootStats.ino !== procStats.ino || rootStats.dev !== procStats.dev)
        throw new Error("Cannot establish working-tree root descriptor");
      if (!leaf)
        return await visit({ handle: parent, name: proc, stats: rootStats });
      for (const component of parents) {
        builder.checkDeadline();
        const next = await openComponent(
          `${fdPath(parent)}/${component}`,
          true,
        );
        if (!next) return undefined;
        const previous = parent;
        parent = next;
        await previous.close();
      }
      const name = `${fdPath(parent)}/${leaf}`;
      const handle = await openComponent(name, false);
      if (!handle) return undefined;
      try {
        return await visit({
          handle,
          name,
          stats: await handle.stat({ bigint: true }),
        });
      } finally {
        await handle.close();
      }
    } finally {
      await parent.close();
    }
  } catch (error) {
    // System errors can contain arbitrary candidate filenames.
    if (errno(error)) throw new Error("Cannot access working-tree entry");
    throw error;
  }
}

async function readBytes(
  pinned: Pinned,
  limit: number,
  builder: SnapshotBuilder,
): Promise<Buffer> {
  const { handle, name, stats } = pinned;
  if (stats.size < 0n || stats.size > BigInt(limit))
    throw new Error("Working-tree content exceeds snapshot limit");
  let bytes: Buffer;
  if (stats.isSymbolicLink()) {
    bytes = await readlink(name, { encoding: "buffer" });
    if (
      bytes.length !== Number(stats.size) ||
      stamp(await lstat(name, { bigint: true })) !== stamp(stats)
    )
      changed();
  } else {
    if (!stats.isFile())
      throw new Error("Unsupported special working-tree entry");
    // Opening the reference rather than the filename rules out a swap to a
    // device, FIFO or symlink between the type check and the data read.
    const data = await open(fdPath(handle), constants.O_RDONLY);
    try {
      bytes = Buffer.alloc(Number(stats.size));
      let offset = 0;
      while (offset < bytes.length) {
        builder.checkDeadline();
        const length = Math.min(64 * 1024, bytes.length - offset);
        const { bytesRead } = await data.read(bytes, offset, length, offset);
        if (!bytesRead) changed();
        offset += bytesRead;
      }
      if ((await data.read(Buffer.alloc(1), 0, 1, offset)).bytesRead) changed();
    } finally {
      await data.close();
    }
  }
  if (stamp(await handle.stat({ bigint: true })) !== stamp(stats)) changed();
  builder.checkDeadline();
  return bytes;
}

export async function readIgnoreFile(
  root: string,
  dir: string,
  builder: SnapshotBuilder,
): Promise<Buffer | undefined> {
  const path = dir ? `${dir}/.gitignore` : ".gitignore";
  return withPinned(root, path, builder, async (pinned) => {
    if (pinned.stats.isSymbolicLink()) return undefined;
    if (!pinned.stats.isFile())
      throw new Error("Unsupported working-tree ignore file type");
    return readBytes(pinned, builder.limits.maxFileBytes, builder);
  });
}

interface DirectoryEntry {
  name: string;
  type: "directory" | "file" | "symlink" | "special";
}

export async function listWorkingDirectory(
  root: string,
  path: string,
  builder: SnapshotBuilder,
): Promise<DirectoryEntry[]> {
  const result = await withPinned(
    root,
    path,
    builder,
    async ({ handle, stats }) => {
      if (!stats.isDirectory()) changed();
      // Keep names as bytes even on filesystems where Node needs a further
      // lstat to identify a dirent. Decoding before that lookup can change it.
      const dir = await opendir(fdPath(handle), {
        // @ts-expect-error Node 24 accepts buffer names; OpenDirOptions omits them.
        encoding: "buffer",
      });
      const entries: DirectoryEntry[] = [];
      let pathBytes = 0;
      for await (const ent of dir) {
        builder.checkDeadline();
        if (!Buffer.isBuffer(ent.name))
          throw new Error("Cannot establish working-tree filename bytes");
        pathBytes += ent.name.length;
        if (
          entries.length >= builder.limits.maxEntries ||
          pathBytes > builder.limits.maxPathBytes
        )
          throw new Error("Working-tree directory exceeds snapshot limit");
        const name = decodeUtf8(ent.name);
        const type = ent.isDirectory()
          ? "directory"
          : ent.isFile()
            ? "file"
            : ent.isSymbolicLink()
              ? "symlink"
              : "special";
        entries.push({ name, type });
      }
      if (stamp(await handle.stat({ bigint: true })) !== stamp(stats))
        changed();
      return entries;
    },
  );
  if (!result) changed();
  return result;
}

interface WorkingCandidate {
  path: string;
  tracked?: TreeEntry;
}

export async function captureWorkingTree(
  root: string,
  candidates: readonly WorkingCandidate[],
  builder: SnapshotBuilder,
): Promise<void> {
  if (candidates.length > builder.limits.maxEntries)
    throw new Error("Too many working-tree candidates");
  const observed: (string | undefined)[] = [];
  for (const { path, tracked } of candidates) {
    if (!path) throw new Error("Invalid working-tree candidate");
    const version = await withPinned(root, path, builder, async (pinned) => {
      const { stats } = pinned;
      if (stats.isDirectory()) {
        if (tracked?.mode === "160000") builder.addGitlink(path, tracked.oid);
        else if (!tracked) changed();
        // A tracked file replaced by a directory has disappeared; the walking
        // pass supplies the directory's surviving non-ignored descendants.
      } else {
        const limit = Math.min(
          builder.limits.maxFileBytes,
          builder.remainingContentBytes,
        );
        const bytes = await readBytes(pinned, limit, builder);
        const mode = stats.isSymbolicLink()
          ? "120000"
          : stats.mode & 0o100n
            ? "100755"
            : "100644";
        builder.addBlob(path, mode, bytes);
      }
      return stamp(stats);
    });
    if (version === undefined && !tracked) changed();
    observed.push(version);
  }
  // Re-resolve each candidate from the root. This catches replacements of
  // earlier paths (including deleted paths reappearing) during later reads.
  for (const [i, { path }] of candidates.entries()) {
    if (
      (await withPinned(root, path, builder, async ({ stats }) =>
        stamp(stats),
      )) !== observed[i]
    )
      changed();
  }
  builder.checkDeadline();
}

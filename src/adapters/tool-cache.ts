import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import {
  type FileHandle,
  lstat,
  open,
  opendir,
  rename,
  unlink,
} from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { provisioningLimits } from "../core/provisioning/limits.ts";

export type CacheRead =
  | { status: "captured"; bytes: Buffer }
  | { status: "missing" | "incompatible" | "unsafe" };

// Trusted adapter code handles storage. Everything restored through it still
// goes through the independent artefact, archive and executable checks.
export interface ToolCache {
  restore(key: string, size: number, signal: AbortSignal): Promise<CacheRead>;
  publish(
    key: string,
    bytes: Buffer,
    signal: AbortSignal,
  ): Promise<"stored" | "occupied">;
}

// Linux x86-64 UAPI. O_PATH holds an inode without opening a FIFO or device
// for I/O. /proc/self/fd lets Node address that held inode or directory.
const pathOnly = 0o10000000;
const directoryFlags = pathOnly | constants.O_DIRECTORY | constants.O_NOFOLLOW;
const chunkBytes = 256 * 1024;

function fdPath(file: FileHandle) {
  return `/proc/self/fd/${file.fd}`;
}

function cacheFault(): never {
  throw new Error("cache-unavailable");
}

function checkKey(key: string, size: number) {
  if (
    typeof key !== "string" ||
    key.length !== 64 ||
    /[^a-f0-9]/u.test(key) ||
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > provisioningLimits.downloadBytes
  )
    cacheFault();
}

function errno(error: unknown, code: string) {
  return error instanceof Error && "code" in error && error.code === code;
}

function checkProgress(signal: AbortSignal, deadline: number) {
  if (signal.aborted || performance.now() >= deadline) cacheFault();
}

// The host provides an existing dedicated private directory. Walk components
// relative to held directory handles, including when a name is replaced.
async function withDirectory<T>(
  root: string,
  signal: AbortSignal,
  deadline: number,
  use: (dir: string) => Promise<T>,
) {
  if (
    process.platform !== "linux" ||
    process.arch !== "x64" ||
    typeof root !== "string" ||
    root.length > 4096 ||
    !root.startsWith("/")
  )
    cacheFault();
  const parts = root.slice(1).split("/");
  if (
    parts.length > 64 ||
    parts.some((p) => !p || p === "." || p === ".." || p.includes("\0"))
  )
    cacheFault();
  let dir = await open("/", directoryFlags);
  try {
    for (const part of parts) {
      checkProgress(signal, deadline);
      const previous = dir;
      dir = await open(`${fdPath(previous)}/${part}`, directoryFlags);
      await previous.close();
    }
    const info = await dir.stat();
    if ((info.mode & 0o7777) !== 0o700 || info.uid !== process.geteuid?.())
      cacheFault();
    checkProgress(signal, deadline);
    const result = await use(fdPath(dir));
    checkProgress(signal, deadline);
    return result;
  } finally {
    await dir.close();
  }
}

async function capture(
  path: string,
  size: number,
  signal: AbortSignal,
  deadline: number,
): Promise<CacheRead> {
  let inode: FileHandle;
  try {
    inode = await open(path, pathOnly | constants.O_NOFOLLOW);
  } catch (error) {
    if (errno(error, "ENOENT")) return { status: "missing" };
    throw error;
  }
  try {
    const stat = await inode.stat();
    if (!stat.isFile()) return { status: "unsafe" };
    if (stat.size !== size || stat.nlink !== 1)
      return { status: "incompatible" };
    checkProgress(signal, deadline);
    const reader = await open(
      fdPath(inode),
      constants.O_RDONLY | constants.O_NONBLOCK,
    );
    try {
      const bytes = Buffer.alloc(size);
      let offset = 0;
      while (offset < size) {
        checkProgress(signal, deadline);
        const { bytesRead } = await reader.read(
          bytes,
          offset,
          Math.min(size - offset, chunkBytes),
          offset,
        );
        if (!bytesRead) return { status: "incompatible" };
        offset += bytesRead;
      }
      const tail = await reader.read(Buffer.alloc(1), 0, 1, offset);
      checkProgress(signal, deadline);
      return tail.bytesRead
        ? { status: "incompatible" }
        : { status: "captured", bytes };
    } finally {
      await reader.close();
    }
  } finally {
    await inode.close();
  }
}

// Check the held inode before a name-based mutation. Trusted exclusive
// ownership of the namespace is still needed between this check and unlink
// or rename. Never clean a replacement observed at one of our private names.
async function requireOwnedName(path: string, file: FileHandle) {
  const expected = await file.stat({ bigint: true });
  const actual = await lstat(path, { bigint: true });
  if (
    expected.dev !== actual.dev ||
    expected.ino !== actual.ino ||
    actual.nlink !== 1n
  )
    cacheFault();
}

async function releaseName(path: string, file: FileHandle, remove: boolean) {
  try {
    if (remove) {
      await requireOwnedName(path, file);
      await unlink(path);
    }
  } finally {
    await file.close();
  }
}

async function writeEntry(
  dir: string,
  key: string,
  bytes: Buffer,
  signal: AbortSignal,
  deadline: number,
) {
  const stage = `${dir}/.stage-${randomUUID()}`;
  const writer = await open(
    stage,
    constants.O_WRONLY |
      constants.O_CREAT |
      constants.O_EXCL |
      constants.O_NOFOLLOW,
    0o600,
  );
  let staged = true;
  try {
    let offset = 0;
    while (offset < bytes.length) {
      checkProgress(signal, deadline);
      const { bytesWritten } = await writer.write(
        bytes,
        offset,
        Math.min(chunkBytes, bytes.length - offset),
        offset,
      );
      if (!bytesWritten) cacheFault();
      offset += bytesWritten;
    }
    await requireOwnedName(stage, writer);
    checkProgress(signal, deadline);
    await rename(stage, `${dir}/${key}`);
    staged = false;
    return "stored" as const;
  } finally {
    await releaseName(stage, writer, staged);
  }
}

// Writers take this lock only after verification. With one writer per root,
// reservation includes both retained blobs and the next private stage.
async function publish(
  dir: string,
  key: string,
  bytes: Buffer,
  signal: AbortSignal,
  deadline: number,
) {
  const lockName = ".publication";
  const lockPath = `${dir}/${lockName}`;
  let lock: FileHandle;
  for (;;) {
    checkProgress(signal, deadline);
    try {
      lock = await open(lockPath, "wx", 0o600);
      break;
    } catch (error) {
      if (!errno(error, "EEXIST")) throw error;
      await delay(20, undefined, { signal });
    }
  }
  try {
    // Look only at direct children and never walk an unknown directory.
    // Include abandoned stages and arbitrary restored files in the quota.
    let count = 1;
    let usage = bytes.length;
    const entries = await opendir(dir);
    for await (const entry of entries) {
      checkProgress(signal, deadline);
      // Fail closed on lossy decoding before using the name for lstat.
      if (entry.name.includes("\uFFFD")) cacheFault();
      if (entry.name === lockName) continue;
      if (entry.name === key) return "occupied" as const;
      if (++count > provisioningLimits.cacheEntries) cacheFault();
      const info = await lstat(`${dir}/${entry.name}`);
      if (!info.isFile() || !Number.isSafeInteger(info.size)) cacheFault();
      usage += info.size;
      if (usage > provisioningLimits.retainedBytes) cacheFault();
    }
    checkProgress(signal, deadline);
    return await writeEntry(dir, key, bytes, signal, deadline);
  } finally {
    await releaseName(lockPath, lock, true);
  }
}

export function localToolCache(root: string): ToolCache {
  return {
    async restore(key, size, signal) {
      try {
        checkKey(key, size);
        const deadline = performance.now() + provisioningLimits.cacheMs;
        checkProgress(signal, deadline);
        return await withDirectory(root, signal, deadline, (dir) =>
          capture(`${dir}/${key}`, size, signal, deadline),
        );
      } catch {
        return cacheFault();
      }
    },
    async publish(key, bytes, signal) {
      try {
        checkKey(key, bytes.length);
        const deadline = performance.now() + provisioningLimits.cacheMs;
        checkProgress(signal, deadline);
        return await withDirectory(root, signal, deadline, (dir) =>
          publish(dir, key, bytes, signal, deadline),
        );
      } catch {
        return cacheFault();
      }
    },
  };
}

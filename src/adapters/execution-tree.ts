import { createHash } from "node:crypto";
import {
  closeSync,
  constants as C,
  fchmodSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readSync,
  opendirSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { isMainThread } from "node:worker_threads";
import {
  validateSnapshotPath,
  type RepositorySnapshot,
} from "../core/snapshot.ts";
import { freezeEvidence } from "../core/immutable.ts";

export const executionTreeLimits = Object.freeze({
  files: 64,
  inodes: 129,
  bytes: 1024 * 1024,
  path: 256,
  pathBytes: 8192,
  componentBytes: 100,
  depth: 12,
  concurrent: 4,
  ms: 3000,
});
const limits = executionTreeLimits;
const directory = C.O_RDONLY | C.O_DIRECTORY | C.O_NOFOLLOW;
let occupied = 0;

export function sha256(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}
function refuse(): never {
  throw new Error("execution-tree-unavailable");
}
function same(fd: number, path: string) {
  const a = fstatSync(fd, { bigint: true });
  const b = lstatSync(path, { bigint: true });
  return a.dev === b.dev && a.ino === b.ino;
}
type Member = {
  path: string;
  parent: number;
  name: string;
  fd: number;
  dir: boolean;
};
type FileRecord = {
  path: string;
  mode: number;
  size: number;
  sha256: string;
  role: "source" | "context";
};
export interface ExecutionTree {
  readonly files: readonly Readonly<FileRecord>[];
  capture(): readonly Buffer[];
}

// The callback has exclusive ownership for its duration. All child operations
// resolve one component below a held directory on the trusted Linux host.
export async function withExecutionTree<T>(
  snapshot: RepositorySnapshot,
  sources: readonly string[],
  context: readonly string[],
  signal: AbortSignal,
  use: (tree: ExecutionTree) => Promise<T>,
  allowEmptySnapshot = false,
): Promise<T> {
  if (
    process.platform !== "linux" ||
    !isMainThread ||
    occupied >= limits.concurrent
  )
    refuse();
  const deadline = performance.now() + limits.ms;
  const check = () => {
    if (signal.aborted || performance.now() >= deadline) refuse();
  };
  check();
  if (
    (!sources.length &&
      !(allowEmptySnapshot && !snapshot.entries.length && !context.length)) ||
    sources.length + context.length > limits.files
  )
    refuse();
  if (snapshot.entries.length > 10_000) refuse();
  const inventory = new Map(
    snapshot.entries.map((entry) => [entry.path, entry]),
  );
  if (inventory.size !== snapshot.entries.length) refuse();
  const names = new Map<string, string>();
  const files: FileRecord[] = [];
  let bytes = 0;
  let pathBytes = 0;
  for (const [role, paths] of [
    ["source", sources],
    ["context", context],
  ] as const) {
    for (const path of paths) {
      validateSnapshotPath(path);
      const parts = path.split("/");
      if (
        path.length > limits.path ||
        parts.length > limits.depth ||
        files.some((f) => f.path === path)
      )
        refuse();
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (
          !part ||
          /[^a-zA-Z0-9._ -]/.test(part) ||
          part.endsWith(".") ||
          part.length > limits.componentBytes
        )
          refuse();
        const prefix = parts.slice(0, i + 1).join("/");
        const prior = names.get(prefix.toLowerCase());
        if (prior !== undefined && prior !== prefix) refuse();
        if (!prior) {
          names.set(prefix.toLowerCase(), prefix);
          pathBytes += prefix.length;
        }
        if (i < parts.length - 1 && inventory.get(prefix)?.type !== "directory")
          refuse();
      }
      const entry = inventory.get(path);
      if (
        entry?.type !== "file" ||
        !["100644", "100755"].includes(entry.mode) ||
        !Number.isSafeInteger(entry.size) ||
        entry.size < 0
      )
        refuse();
      bytes += entry.size;
      if (
        names.size + 1 > limits.inodes ||
        pathBytes > limits.pathBytes ||
        bytes > limits.bytes
      )
        refuse();
      files.push({
        role,
        path,
        size: entry.size,
        mode: entry.mode === "100644" ? 0o644 : 0o755,
        sha256: entry.digest,
      });
    }
  }
  for (const entry of snapshot.entries) {
    const selected = names.get(entry.path.toLowerCase());
    if (selected !== undefined && selected !== entry.path) refuse();
  }
  check();
  freezeEvidence(files);
  const members: Member[] = [];
  const dirs = new Map<string, number>();
  const byPath = new Map<string, Member>();
  let root: string | undefined;
  let fd: number | undefined;
  let active = true;
  const child = (parent: number, name: string) =>
    `/proc/self/fd/${parent}/${name}`;
  function capture() {
    if (
      !active ||
      signal.aborted ||
      fd === undefined ||
      !root ||
      !same(fd, root)
    )
      refuse();
    const until = performance.now() + limits.ms;
    for (const [path, dir] of dirs) {
      const expected = members
        .filter((m) => m.parent === dir)
        .map((m) => m.name);
      const pending = new Set(expected);
      const listing = opendirSync(child(dir, "."));
      try {
        for (
          let entry = listing.readSync();
          entry;
          entry = listing.readSync()
        ) {
          if (!pending.delete(entry.name) || performance.now() >= until)
            refuse();
        }
      } finally {
        listing.closeSync();
      }
      const entry = byPath.get(path);
      if (
        pending.size ||
        (path && (!entry || !same(dir, child(entry.parent, entry.name))))
      )
        refuse();
    }
    return files.map((f) => {
      if (performance.now() >= until) refuse();
      const m = byPath.get(f.path);
      if (!m) refuse();
      const st = fstatSync(m.fd);
      if (
        !same(m.fd, child(m.parent, m.name)) ||
        !st.isFile() ||
        st.nlink !== 1 ||
        st.size !== f.size ||
        (st.mode & 0o7777) !== f.mode
      )
        refuse();
      const data = Buffer.alloc(f.size);
      let offset = 0;
      while (offset < data.length) {
        const n = readSync(m.fd, data, offset, data.length - offset, offset);
        if (!n || performance.now() >= until) refuse();
        offset += n;
      }
      if (sha256(data) !== f.sha256) refuse();
      return data;
    });
  }
  occupied++;
  try {
    const tmp = lstatSync("/tmp");
    if (!tmp.isDirectory() || tmp.uid !== 0 || !(tmp.mode & 0o1000)) refuse();
    root = mkdtempSync("/tmp/ci-execution-");
    fd = openSync(root, directory);
    dirs.set("", fd);
    for (const f of files) {
      check();
      const bytes = snapshot.readContent(f.path, f.size + 1);
      if (bytes.length !== f.size || sha256(bytes) !== f.sha256) refuse();
      let prefix = "";
      let parent = fd;
      for (const name of f.path.split("/")) {
        prefix = prefix ? `${prefix}/${name}` : name;
        const existing = dirs.get(prefix);
        if (existing !== undefined) {
          parent = existing;
          continue;
        }
        const path = child(parent, name);
        const dir = prefix !== f.path;
        if (dir) mkdirSync(path, { mode: 0o700 });
        const owned = openSync(
          path,
          dir ? directory : C.O_RDWR | C.O_CREAT | C.O_EXCL | C.O_NOFOLLOW,
          0o600,
        );
        const member = { path: prefix, parent, name, fd: owned, dir };
        members.push(member);
        byPath.set(prefix, member);
        if (dir) dirs.set(prefix, owned);
        else {
          writeFileSync(owned, bytes);
          fchmodSync(owned, f.mode);
        }
        parent = owned;
      }
    }
    capture();
    check();
    return await use({ files, capture });
  } finally {
    retire();
  }
  function retire() {
    active = false;
    try {
      for (const m of members.toReversed()) {
        const path = child(m.parent, m.name);
        if (!same(m.fd, path)) refuse();
        if (m.dir) rmdirSync(path);
        else unlinkSync(path);
      }
      if (root) {
        if (fd === undefined || !same(fd, root)) refuse();
        rmdirSync(root);
      }
      occupied--;
    } catch {
      throw new Error("execution-tree-cleanup-unconfirmed");
    } finally {
      for (const m of members) closeSync(m.fd);
      if (fd !== undefined) closeSync(fd);
    }
  }
}

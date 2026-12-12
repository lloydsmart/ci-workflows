import { lstat, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isDeepStrictEqual } from "node:util";
import { dirname, isAbsolute, join, resolve } from "node:path";
import {
  HistoryUnavailable,
  objectId,
  type ObjectId,
  type Revision,
  type TreeEntry,
} from "../core/revision.ts";
import { outputLimit, runGit, success, type GitOutput } from "./git-process.ts";
import type { RepositorySnapshot, SnapshotSource } from "../core/snapshot.ts";
import { workingSelection } from "./git-ignore.ts";
import { readIndex } from "./git-index.ts";
import { captureObjects, parseObjectInfo } from "./git-snapshot-objects.ts";
import { SnapshotBuilder, type SnapshotLimits } from "./snapshot.ts";
import { captureWorkingTree } from "./working-tree.ts";
import { compareTrees } from "../core/tree-changes.ts";
import { decodeUtf8, parseTree } from "./git-tree.ts";

const scannerSnapshots = new WeakMap<RepositorySnapshot, string>();
export const forbiddenScannerRoots = Object.freeze([
  ".gitleaks.toml",
  ".gitleaksignore",
]);

export function hasScannerRootChecks(
  snapshot: RepositorySnapshot,
  repository: string,
): boolean {
  return scannerSnapshots.get(snapshot) === repository;
}

// Inspect fixed names even if Git ignores them. lstat includes dangling links.
export async function checkScannerRoots(
  root: string,
  index: readonly TreeEntry[],
) {
  for (const name of forbiddenScannerRoots) {
    if (index.some((e) => e.path === name || e.path.startsWith(`${name}/`)))
      throw new Error("scanner-policy-file");
    try {
      await lstat(join(root, name));
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT")
        continue;
      throw new Error("scanner-root-unavailable");
    }
    throw new Error("scanner-policy-file");
  }
}

function terminatedText(bytes: Buffer): string {
  if (bytes.at(-1) !== 10) throw new Error("Truncated Git output");
  return bytes.toString("latin1", 0, bytes.length - 1);
}

function line(bytes: Buffer): string {
  const text = terminatedText(bytes);
  if (text.includes("\n")) throw new Error("Unexpected extra Git output");
  return text;
}

function requireId(value: unknown, width: number): ObjectId {
  const id = objectId(value);
  if (!id || id.length !== width)
    throw new Error("Invalid Git object identity");
  return id;
}

export function commitHeaders(bytes: Buffer, width: number) {
  const end = bytes.indexOf("\n\n");
  if (end < 0) throw new Error("Truncated Git commit headers");
  const headers = bytes.toString("latin1", 0, end).split("\n");
  const first = headers[0];
  if (!first?.startsWith("tree ")) throw new Error("Missing commit tree");
  const tree = requireId(first.slice(5), width);
  const parents: ObjectId[] = [];
  let index = 1;
  while (headers[index]?.startsWith("parent ")) {
    parents.push(requireId(headers[index]?.slice(7), width));
    index++;
  }
  if (
    !headers[index]?.startsWith("author ") ||
    !headers[index + 1]?.startsWith("committer ") ||
    headers.slice(index + 2).some((header) => /^(tree|parent) /.test(header))
  ) {
    throw new Error("Malformed Git commit headers");
  }
  return { tree, parents };
}

// The checkout root and its administrative metadata are supplied by the host.
// Keep the source remote, attributes, grafts and commit-graph out of object reads.
export class GitRepository {
  private constructor(
    privateDir: string,
    sourceDir: string,
    objectDirectory: string,
    width: number,
  ) {
    this.privateDir = privateDir;
    this.sourceDir = sourceDir;
    this.objectDirectory = objectDirectory;
    this.width = width;
  }
  private readonly privateDir: string;
  private readonly sourceDir: string;
  private readonly objectDirectory: string;
  private readonly width: number;

  static async open(checkoutRoot: string): Promise<GitRepository> {
    const sourceDir = resolve(checkoutRoot, ".git");
    const probe = (...args: string[]) =>
      runGit([`--git-dir=${sourceDir}`, "rev-parse", ...args]).then(success);
    const format = line(await probe("--show-object-format=storage"));
    if (format !== "sha1" && format !== "sha256")
      throw new Error("Unsupported Git object format");
    const rawPath = await probe(
      "--path-format=absolute",
      "--git-path",
      "objects",
    );
    if (rawPath.at(-1) !== 10) throw new Error("Truncated Git directory path");
    const objects = decodeUtf8(rawPath.subarray(0, -1));
    if (!isAbsolute(objects) || objects.includes("\0"))
      throw new Error("Invalid Git object directory");
    const privateDir = await mkdtemp(
      join(tmpdir(), "ci-workflows-object-reader-"),
    );
    try {
      success(
        await runGit([
          "init",
          "--quiet",
          "--bare",
          "--template=",
          `--object-format=${format}`,
          privateDir,
        ]),
      );
      return new GitRepository(
        privateDir,
        sourceDir,
        objects,
        format === "sha1" ? 40 : 64,
      );
    } catch (error) {
      await rm(privateDir, { recursive: true, force: true });
      throw error;
    }
  }

  async close() {
    await rm(this.privateDir, { recursive: true, force: true });
  }

  private source(args: string[]) {
    return runGit([`--git-dir=${this.sourceDir}`, ...args]);
  }

  private read(
    args: string[],
    options: {
      input?: string;
      prefix?: number;
      maxOutput?: number;
      timeoutMs?: number;
    } = {},
    budget?: SnapshotBuilder,
  ) {
    return runGit(
      [`--git-dir=${this.privateDir}`, "-c", "core.commitGraph=false", ...args],
      {
        objectDirectory: this.objectDirectory,
        ...options,
        ...(budget && { timeoutMs: budget.remainingMs() }),
      },
    );
  }

  async checkedOut(): Promise<Revision | undefined> {
    const symbolic = await this.source(["symbolic-ref", "--quiet", "HEAD"]);
    let output: Buffer;
    if (symbolic.status === 0) {
      const bytes = success(symbolic);
      if (bytes.at(-1) !== 10) throw new Error("Truncated Git reference");
      const ref = decodeUtf8(bytes.subarray(0, -1));
      if (!ref.startsWith("refs/") || /[\0\n]/.test(ref))
        throw new Error("Invalid symbolic HEAD");
      // An unborn HEAD must not resolve a similarly named tag or branch.
      output = success(
        await this.source([
          "for-each-ref",
          "--count=1",
          "--format=%(refname)%00%(objectname)",
          "--",
          ref,
        ]),
      );
      if (!output.length) return undefined;
      const separator = output.indexOf(0);
      if (separator < 0) throw new Error("Malformed Git reference");
      if (decodeUtf8(output.subarray(0, separator)) !== ref) return undefined;
      output = output.subarray(separator + 1);
    } else if (
      symbolic.status === 1 &&
      !symbolic.diagnostic &&
      !symbolic.bytes.length
    ) {
      output = success(
        await this.source([
          "rev-parse",
          "--verify",
          "--quiet",
          "--end-of-options",
          "HEAD",
        ]),
      );
    } else {
      throw new Error("Cannot identify checkout HEAD");
    }
    return this.resolve(requireId(line(output), this.width));
  }

  private async info(id: ObjectId, budget?: SnapshotBuilder) {
    requireId(id, this.width);
    const result = line(
      success(
        await this.read(
          ["cat-file", "--batch-check"],
          { input: `${id}\n` },
          budget,
        ),
      ),
    );
    return parseObjectInfo(result, id);
  }

  private async commit(id: ObjectId, budget?: SnapshotBuilder) {
    const info = await this.info(id, budget);
    if (info?.type !== "commit") return undefined;
    if (info.size > outputLimit)
      throw new HistoryUnavailable("Git commit exceeds read limit");
    const bytes = success(
      await this.read(["cat-file", "commit", id], {}, budget),
    );
    if (bytes.length !== info.size) throw new Error("Truncated Git commit");
    return commitHeaders(bytes, this.width);
  }

  async resolve(
    id: ObjectId,
    budget?: SnapshotBuilder,
  ): Promise<Revision | undefined> {
    const commit = await this.commit(id, budget);
    if (!commit || (await this.info(commit.tree, budget))?.type !== "tree")
      return undefined;
    return { commit: id, tree: commit.tree };
  }

  async parents(id: ObjectId): Promise<readonly ObjectId[]> {
    const commit = await this.commit(id);
    if (!commit) throw new HistoryUnavailable("Missing commit");
    return commit.parents;
  }

  async mergeBases(
    base: ObjectId,
    head: ObjectId,
  ): Promise<readonly ObjectId[]> {
    requireId(base, this.width);
    requireId(head, this.width);
    const shallow = line(
      success(await this.source(["rev-parse", "--is-shallow-repository"])),
    );
    if (shallow === "true") throw new HistoryUnavailable("Shallow history");
    if (shallow !== "false") throw new Error("Invalid Git shallow status");
    const result = await this.read(["merge-base", "--all", base, head]);
    if (result.status === 1 && !result.bytes.length && !result.diagnostic)
      return [];
    if (result.status !== 0 || result.diagnostic)
      throw new HistoryUnavailable("Incomplete commit history");
    return terminatedText(result.bytes)
      .split("\n")
      .map((value) => requireId(value, this.width));
  }

  async inventory(
    revision: Revision,
    budget?: SnapshotBuilder,
  ): Promise<TreeEntry[]> {
    const known = await this.resolve(revision.commit, budget);
    if (!known) throw new HistoryUnavailable("Missing inventory revision");
    if (known.tree !== revision.tree)
      throw new Error("Commit and inventory tree do not match");
    const result = await this.read(
      ["ls-tree", "-r", "-t", "-z", "--full-tree", known.tree, "--"],
      budget
        ? {
            maxOutput:
              budget.limits.maxPathBytes +
              budget.limits.maxEntries * (this.width + 16),
          }
        : {},
      budget,
    );
    if (result.status !== 0)
      throw new HistoryUnavailable("Unreadable inventory tree");
    return parseTree(success(result), this.width, budget?.limits.maxEntries);
  }

  async snapshot(
    source: SnapshotSource,
    limits?: Partial<SnapshotLimits>,
  ): Promise<RepositorySnapshot> {
    const builder = new SnapshotBuilder(limits);
    const kind = source.kind;
    if (kind === "committed") {
      const revision = { ...source.revision };
      const entries = await this.inventory(revision, builder);
      await captureObjects(entries, builder, this.read.bind(this));
      return builder.finish({ kind, revision });
    }

    if (kind !== "staged" && kind !== "working-tree")
      throw new Error("Unsupported repository snapshot mode");
    return this.localSnapshot(kind, builder, false);
  }

  async scannerSnapshot(
    repository: string,
    kind: "staged" | "working-tree",
  ): Promise<RepositorySnapshot> {
    if (kind !== "staged" && kind !== "working-tree")
      throw new Error("scanner-mode-unavailable");
    const snapshot = await this.localSnapshot(
      kind,
      new SnapshotBuilder(),
      true,
    );
    scannerSnapshots.set(snapshot, repository);
    return snapshot;
  }

  private async localSnapshot(
    kind: "staged" | "working-tree",
    builder: SnapshotBuilder,
    scanner: boolean,
  ) {
    const root = dirname(this.sourceDir);
    const index = await readIndex(root, this.width, builder);
    if (scanner) await checkScannerRoots(root, index);
    if (kind === "staged") {
      await captureObjects(index, builder, this.read.bind(this));
      if (scanner) {
        const finalIndex = await readIndex(root, this.width, builder);
        await checkScannerRoots(root, finalIndex);
        if (!isDeepStrictEqual(index, finalIndex))
          throw new Error("scanner-index-changed");
      }
      return builder.finish({ kind });
    }

    const selected = await workingSelection(
      root,
      this.privateDir,
      index,
      builder,
    );
    const candidates = [
      ...index.map((tracked) => ({ path: tracked.path, tracked })),
      ...selected.untracked.map((path) => ({ path })),
    ];
    await captureWorkingTree(root, candidates, builder);

    const finalIndex = await readIndex(root, this.width, builder);
    if (
      !isDeepStrictEqual(index, finalIndex) ||
      !isDeepStrictEqual(
        selected,
        await workingSelection(root, this.privateDir, finalIndex, builder),
      )
    ) {
      throw new Error("Working-tree selection changed during acquisition");
    }
    if (scanner) await checkScannerRoots(root, finalIndex);
    const snapshot = builder.finish({ kind });
    // An ignored untracked .gitignore may legitimately affect selection
    // without appearing in the inventory. Every selected rule must agree.
    const inventory = new Map(
      snapshot.entries.map((entry) => [entry.path, entry]),
    );
    for (const { path } of candidates) {
      if (!selected.rules.has(path)) continue;
      const entry = inventory.get(path);
      const captured = entry?.type === "file" ? entry.digest : undefined;
      if (selected.rules.get(path) !== captured)
        throw new Error("Ignore file changed during working-tree acquisition");
    }
    builder.checkDeadline();
    return snapshot;
  }

  async compare(before: Revision, after: Revision) {
    const oldEntries = await this.inventory(before);
    const newEntries = await this.inventory(after);
    return compareTrees(oldEntries, newEntries);
  }

  async readBlob(entry: TreeEntry): Promise<Buffer> {
    return this.blob(entry);
  }

  async readBlobPrefix(entry: TreeEntry, bytes: number): Promise<Buffer> {
    if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > outputLimit)
      throw new Error("Invalid blob prefix size");
    return this.blob(entry, bytes);
  }

  private async blob(entry: TreeEntry, limit?: number): Promise<Buffer> {
    if (entry.type !== "blob") throw new Error("Entry is not a blob");
    const info = await this.info(entry.oid);
    if (info?.type !== "blob") throw new Error("Missing or invalid blob");
    const size = Math.min(limit ?? info.size, info.size);
    if (size > outputLimit) throw new Error("Git blob exceeds read limit");
    if (size === 0) return Buffer.alloc(0);
    const result: GitOutput = await this.read(
      ["-c", "core.bigFileThreshold=0", "cat-file", "blob", entry.oid],
      size < info.size ? { prefix: size } : {},
    );
    const bytes = success(result);
    if (bytes.length !== size) throw new Error("Truncated Git blob");
    return bytes;
  }
}

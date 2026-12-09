import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { objectId, type ObjectId } from "../core/revision.ts";
import {
  contentIdentity,
  type InventoryEntry,
  type RepositorySnapshot,
  type SnapshotSource,
  validateSnapshotPath,
} from "../core/snapshot.ts";

export interface SnapshotLimits {
  readonly maxEntries: number;
  readonly maxPathBytes: number;
  readonly maxFileBytes: number;
  readonly maxContentBytes: number;
  readonly timeoutMs: number;
}

const ceilings: SnapshotLimits = {
  maxEntries: 10_000,
  maxPathBytes: 2 * 1024 * 1024,
  maxFileBytes: 8 * 1024 * 1024,
  maxContentBytes: 32 * 1024 * 1024,
  timeoutMs: 30_000,
};

export class SnapshotBuilder {
  readonly limits: SnapshotLimits;
  readonly #deadline: number;
  readonly #entries = new Map<string, InventoryEntry>();
  readonly #content = new Map<string, Uint8Array>();
  #pathBytes = 0;
  #contentBytes = 0;
  #finished = false;

  constructor(overrides: Partial<SnapshotLimits> = {}) {
    this.limits = Object.freeze({ ...ceilings, ...overrides });
    for (const key of Object.keys(ceilings) as (keyof SnapshotLimits)[]) {
      const limit = this.limits[key];
      if (!Number.isSafeInteger(limit) || limit < 0 || limit > ceilings[key]) {
        throw new Error("Invalid snapshot limit");
      }
    }
    this.#deadline = performance.now() + this.limits.timeoutMs;
  }

  get remainingContentBytes(): number {
    return this.limits.maxContentBytes - this.#contentBytes;
  }

  remainingMs(): number {
    const remaining = Math.ceil(this.#deadline - performance.now());
    if (remaining <= 0) throw new Error("Snapshot deadline exceeded");
    return remaining;
  }

  checkDeadline(): void {
    this.remainingMs();
  }

  // Include every parent once, even when a source supplies leaf records only.
  // Charge implied directories before retaining any part of the new path.
  #retain(entry: InventoryEntry): void {
    this.checkDeadline();
    if (this.#finished) throw new Error("Snapshot already finished");
    const path = entry.path;
    if (Buffer.byteLength(path) > this.limits.maxPathBytes)
      throw new Error("Snapshot path limit exceeded");
    validateSnapshotPath(path);

    const additions: InventoryEntry[] = [];
    let total = this.#pathBytes;
    let start = 0;
    while (start <= path.length) {
      const slash = path.indexOf("/", start);
      const end = slash < 0 ? path.length : slash;
      const prefix = path.slice(0, end);
      const item: InventoryEntry =
        slash < 0 ? entry : { path: prefix, mode: "040000", type: "directory" };
      const existing = this.#entries.get(prefix);
      if (!existing) {
        additions.push(item);
        total += Buffer.byteLength(prefix);
        if (this.#entries.size + additions.length > this.limits.maxEntries) {
          throw new Error("Snapshot entry limit exceeded");
        }
        if (total > this.limits.maxPathBytes) {
          throw new Error("Snapshot path limit exceeded");
        }
      } else if (existing.type !== "directory" || item.type !== "directory") {
        throw new Error("Conflicting snapshot entries");
      }
      if (slash < 0) break;
      start = slash + 1;
    }
    for (const item of additions)
      this.#entries.set(item.path, Object.freeze(item));
    this.#pathBytes = total;
  }

  addBlob(
    path: string,
    mode: "100644" | "100755" | "120000",
    bytes: Uint8Array,
    expectedGitOid?: ObjectId,
  ): void {
    if (bytes.byteLength > this.limits.maxFileBytes) {
      throw new Error("Snapshot file limit exceeded");
    }
    if (bytes.byteLength > this.remainingContentBytes) {
      throw new Error("Snapshot content limit exceeded");
    }
    // Copy even when the input is a Node Buffer, whose slice aliases its input.
    const content = Uint8Array.from(bytes);
    const size = content.byteLength;
    if (expectedGitOid !== undefined) {
      const algorithm = expectedGitOid.length === 40 ? "sha1" : "sha256";
      const actual = createHash(algorithm)
        .update(`blob ${size}\0`)
        .update(content)
        .digest("hex");
      if (actual !== expectedGitOid)
        throw new Error("Snapshot blob ID mismatch");
    }
    const digest = createHash("sha256").update(content).digest("hex");
    const git = expectedGitOid === undefined ? {} : { oid: expectedGitOid };
    this.#retain(
      mode === "120000"
        ? { path, mode, size, digest, type: "symlink", ...git }
        : { path, mode, size, digest, type: "file", ...git },
    );
    this.#content.set(path, content);
    this.#contentBytes += size;
  }

  addDirectory(path: string, oid?: ObjectId): void {
    if (oid !== undefined && !objectId(oid))
      throw new Error("Invalid snapshot tree ID");
    this.#retain({
      path,
      type: "directory",
      mode: "040000",
      ...(oid && { oid }),
    });
  }

  addGitlink(path: string, oid: ObjectId): void {
    if (!objectId(oid)) throw new Error("Invalid snapshot gitlink");
    this.#retain({ path, type: "gitlink", mode: "160000", oid });
  }

  finish(source: SnapshotSource): RepositorySnapshot {
    this.checkDeadline();
    if (this.#finished) throw new Error("Snapshot already finished");
    const entries = Object.freeze(
      [...this.#entries.values()].sort((a, b) =>
        a.path < b.path ? -1 : a.path === b.path ? 0 : 1,
      ),
    );
    const identity =
      source.kind === "committed"
        ? { kind: source.kind, revision: Object.freeze({ ...source.revision }) }
        : { kind: source.kind, digest: localDigest(source.kind, entries) };
    this.checkDeadline();
    this.#finished = true;
    const content = this.#content;
    return Object.freeze({
      entries,
      identity: Object.freeze(identity),
      readContent(path: string, maxBytes?: number): Uint8Array {
        const bytes = content.get(path);
        if (!bytes) throw new Error("Snapshot entry has no content");
        if (
          maxBytes !== undefined &&
          (!Number.isSafeInteger(maxBytes) || maxBytes < 0)
        )
          throw new Error("Invalid snapshot prefix size");
        return bytes.slice(0, maxBytes);
      },
    });
  }
}

function localDigest(
  kind: "staged" | "working-tree",
  entries: readonly InventoryEntry[],
): string {
  const hash = createHash("sha256").update(
    `ci-workflows.snapshot.v1\0${kind}\0`,
  );
  for (const entry of entries) {
    hash.update(entry.path).update("\0").update(entry.mode).update("\0");
    hash.update(contentIdentity(entry)).update("\0");
  }
  return hash.digest("hex");
}

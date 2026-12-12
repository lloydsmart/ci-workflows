// Only the trusted synthetic builder supplies the inventory. Never derive the
// required set from a checkout listing, branch selection or candidate policy.
import { createHash } from "node:crypto";
import { isUtf8 } from "node:buffer";
import {
  lstat,
  mkdir,
  mkdtemp,
  opendir,
  rm,
  writeFile,
} from "node:fs/promises";
import { join, resolve } from "node:path";
import { deflateSync } from "node:zlib";
import { freezeEvidence } from "../core/immutable.ts";
import {
  objectId,
  type ObjectId,
  type RepositoryRevision,
} from "../core/revision.ts";
import {
  boundedArray,
  evidenceRecord,
} from "../core/results/evidence-schema.ts";
import {
  checkScannerRoots,
  commitHeaders,
  forbiddenScannerRoots,
} from "./git.ts";
import { readIndex } from "./git-index.ts";
import { runGit, success } from "./git-process.ts";
import { parseObjectInfo } from "./git-snapshot-objects.ts";
import { decodeUtf8 } from "./git-tree.ts";
import { addedHunks } from "./git-history-patch.ts";
import { planDigest } from "./plan-digest.ts";
import { SnapshotBuilder } from "./snapshot.ts";
import { sha256 } from "./execution-tree.ts";

export const historyLimits = Object.freeze({
  refs: 32,
  updates: 16,
  refBytes: 256,
  updateBytes: 12288,
  commits: 64,
  objects: 256,
  edges: 128,
  treeEntries: 1024,
  pathBytes: 8192,
  depth: 12,
  objectBytes: 100000,
  retainedBytes: 1048576,
  patchBytes: 524288,
  operands: 64,
  captureMs: 15000,
  assignmentMs: 120000,
});
type HistoryLimits = { [K in keyof typeof historyLimits]: number };
function boundedLimits(overrides: Partial<HistoryLimits>): HistoryLimits {
  const limits = { ...historyLimits, ...overrides };
  for (const key of Object.keys(limits) as (keyof HistoryLimits)[]) {
    if (
      !Object.hasOwn(historyLimits, key) ||
      !Number.isSafeInteger(limits[key]) ||
      limits[key] < 1 ||
      limits[key] > historyLimits[key]
    )
      refuse();
  }
  return limits;
}
function refuse(): never {
  throw new Error("history-incomplete");
}
function id(value: unknown, width: number) {
  const oid = objectId(value);
  return oid?.length === width ? oid : refuse();
}
function ref(value: unknown, limits: HistoryLimits, remote = true) {
  if (
    typeof value !== "string" ||
    value.length > limits.refBytes ||
    !/^refs\/(?:heads|tags|remotes)\/[a-zA-Z0-9._/-]+$/u.test(value) ||
    (!remote && value.startsWith("refs/remotes/")) ||
    value.includes("..") ||
    value
      .split("/")
      .some(
        (p) =>
          !p || p.startsWith(".") || p.endsWith(".") || p.endsWith(".lock"),
      )
  )
    refuse();
  return value;
}

export interface HistoryAuthority {
  readonly tested: RepositoryRevision;
  readonly refs: readonly { name: string; target: string }[];
  // Complete trusted pre-push stream, including deletions, or null on hosted runs.
  readonly outgoing: string | null;
}

function inventory(input: HistoryAuthority, limits: HistoryLimits) {
  const fields = evidenceRecord(input, ["tested", "refs", "outgoing"]);
  const revision = evidenceRecord(fields.tested, [
    "commit",
    "tree",
    "repository",
  ]);
  const width = objectId(revision.commit)?.length ?? refuse();
  const repository = revision.repository;
  if (repository !== "fixture/shfmt") refuse();
  const tested = {
    repository,
    commit: id(revision.commit, width),
    tree: id(revision.tree, width),
  };
  const refs = boundedArray(fields.refs, limits.refs)
    .map((row) => {
      const entry = evidenceRecord(row, ["name", "target"]);
      return { name: ref(entry.name, limits), target: id(entry.target, width) };
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const names = new Map(refs.map((r) => [r.name, r.target]));
  if (names.size !== refs.length || !names.size) refuse();
  const raw = fields.outgoing;
  const zero = "0".repeat(width);
  const destinations = new Set<string>();
  if (
    raw !== null &&
    (typeof raw !== "string" ||
      raw.length > limits.updateBytes ||
      !raw.endsWith("\n"))
  )
    refuse();
  const rows = raw === null ? [] : raw.slice(0, -1).split("\n");
  if (rows.length > limits.updates) refuse();
  const updates = rows.map((row) => {
    const [local, tip, destination, previous, ...extra] = row.split(" ");
    const name = ref(destination, limits, false);
    if (!local || extra.length || destinations.has(name)) refuse();
    destinations.add(name);
    const old = previous === zero ? null : id(previous, width);
    if (tip === zero) {
      if (local !== "(delete)" || old === null) refuse();
      return { local, tip: null, name, old };
    }
    const target = id(tip, width);
    if (
      local !== target &&
      (local === "HEAD" ? tested.commit : names.get(local)) !== target
    )
      refuse();
    return { local, tip: target, name, old };
  });
  return { tested, refs, updates, prePush: raw !== null, width };
}

type File = { id: ObjectId; mode: string };
type Stored = { id: ObjectId; type: string; bytes: Buffer };
type Commit = { tree: ObjectId; parents: ObjectId[]; files: Map<string, File> };
type Edge = {
  commit: ObjectId;
  parent: ObjectId | null;
  delta: string;
  operands: number[];
};
type Operand = {
  path: string;
  mode: string;
  start: number;
  size: number;
  sha256: string;
};
const issued = new WeakSet<object>();
export type HistoryView = Awaited<ReturnType<typeof captureHistory>>;
export function isHistoryView(view: HistoryView) {
  return issued.has(view);
}

// The source administration and its stability during capture belong to the
// host. An isolated bare reader sees its objects without remotes or grafts.
export async function captureHistory(
  root: string,
  input: HistoryAuthority,
  signal: AbortSignal,
  overrides: Partial<HistoryLimits> = {},
) {
  try {
    const limits = boundedLimits(overrides);
    const budget = new SnapshotBuilder({ timeoutMs: limits.captureMs });
    const remaining = () => (signal.aborted ? refuse() : budget.remainingMs());
    const required = inventory(input, limits);
    const { tested, width, refs, updates } = required;
    const format = width === 40 ? "sha1" : "sha256";
    const source = resolve(root, ".git");
    const objects = join(source, "objects");
    const command = async (
      args: string[],
      maxOutput: number,
      options: { input?: string; objectDirectory?: string } = {},
    ) =>
      success(
        await runGit(args, { ...options, timeoutMs: remaining(), maxOutput }),
      );
    const sourceRead = async (...args: string[]) =>
      decodeUtf8(await command([`--git-dir=${source}`, ...args], 32768));
    async function checkSource() {
      for (const path of [
        source,
        objects,
        join(objects, "info"),
        join(objects, "pack"),
      ])
        if (!(await lstat(path)).isDirectory()) refuse();
      for (const path of [
        "shallow",
        "info/grafts",
        "objects/info/alternates",
        "objects/info/http-alternates",
        "commondir",
      ]) {
        if (
          await lstat(join(source, path)).catch((e: NodeJS.ErrnoException) =>
            e.code === "ENOENT" ? undefined : refuse(),
          )
        )
          refuse();
      }
      let count = 0;
      for await (const entry of await opendir(join(objects, "pack"))) {
        remaining();
        if (
          ++count > limits.objects ||
          !entry.isFile() ||
          entry.name.endsWith(".promisor")
        )
          refuse();
      }
      if (
        (await sourceRead("rev-parse", "--show-object-format=storage")) !==
          `${format}\n` ||
        (await sourceRead("rev-parse", "--is-shallow-repository")) !==
          "false\n" ||
        (await sourceRead("rev-parse", "--verify", "HEAD")) !==
          `${tested.commit}\n` ||
        (await sourceRead(
          "for-each-ref",
          "--sort=refname",
          `--count=${limits.refs + 1}`,
          "--format=%(refname)%00%(objectname)%00%(symref)",
        )) !== refs.map((r) => `${r.name}\0${r.target}\0\n`).join("")
      )
        refuse();
      const index = await readIndex(root, width, budget);
      await checkScannerRoots(root, index);
      return planDigest(index);
    }
    const initial = await checkSource();
    const inventoryDigest = planDigest(required);
    const dir = await mkdtemp("/tmp/ci-history-");
    try {
      await command(
        [
          "init",
          "--quiet",
          "--bare",
          "--template=",
          `--object-format=${format}`,
          dir,
        ],
        0,
      );
      const git = [
        `--git-dir=${dir}`,
        "-c",
        "core.commitGraph=false",
        "-c",
        "core.attributesFile=/dev/null",
        "-c",
        "core.hooksPath=/dev/null",
      ];
      const retained = new Map<ObjectId, Stored>();
      let total = 0;
      async function read(oid: ObjectId, kind?: string) {
        remaining();
        let obj = retained.get(oid);
        if (!obj) {
          if (retained.size >= limits.objects) refuse();
          const output = await command(
            [...git, "cat-file", "--batch"],
            Math.min(limits.objectBytes, limits.retainedBytes - total) + 100,
            { input: `${oid}\n`, objectDirectory: objects },
          );
          const end = output.indexOf(10);
          if (end < 0 || end > 96 || output.at(-1) !== 10) refuse();
          const header = parseObjectInfo(
            output.toString("latin1", 0, end),
            oid,
          );
          const bytes = output.subarray(end + 1, -1);
          total += bytes.length;
          if (
            !header ||
            header.size !== bytes.length ||
            bytes.length > limits.objectBytes ||
            total > limits.retainedBytes
          )
            refuse();
          const encoded = Buffer.concat([
            Buffer.from(`${header.type} ${header.size}\0`),
            bytes,
          ]);
          if (createHash(format).update(encoded).digest("hex") !== oid)
            refuse();
          obj = { id: oid, type: header.type, bytes };
          retained.set(oid, obj);
          // Populate an independent loose store for host-only blob comparisons.
          const folder = join(dir, "objects", oid.slice(0, 2));
          await mkdir(folder, { recursive: true, mode: 0o700 });
          await writeFile(join(folder, oid.slice(2)), deflateSync(encoded), {
            flag: "wx",
            mode: 0o400,
          });
        }
        if (kind && obj.type !== kind) refuse();
        return obj;
      }
      async function peel(target: ObjectId, tag: boolean) {
        let object = await read(target);
        for (let n = 0; tag && object.type === "tag"; n++) {
          if (n >= limits.depth) refuse();
          const match =
            /^object ([a-f0-9]+)\ntype (tag|commit)\ntag [^\0\n]+\n/u.exec(
              object.bytes.toString("latin1"),
            );
          if (!match) refuse();
          object = await read(id(match[1], width), match[2]);
        }
        if (object.type !== "commit") refuse();
        return object.id;
      }
      const roots = [
        { kind: "tested", target: tested.commit, commit: tested.commit },
      ];
      for (const { name, target } of refs)
        roots.push({
          kind: "ref",
          target,
          commit: await peel(target, name.startsWith("refs/tags/")),
        });
      for (const { name, tip } of updates)
        if (tip)
          roots.push({
            kind: "outgoing",
            target: tip,
            commit: await peel(tip, name.startsWith("refs/tags/")),
          });

      let pathBytes = 0,
        entries = 0,
        comparisons = 0;
      async function walk(
        oid: ObjectId,
        prefix: string,
        files: Map<string, File>,
        depth: number,
        testedRoot = false,
      ) {
        if (depth > limits.depth) refuse();
        const { bytes } = await read(oid, "tree");
        let last = "";
        const names = new Set<string>();
        for (let offset = 0; offset < bytes.length; ) {
          const space = bytes.indexOf(32, offset),
            end = bytes.indexOf(0, space + 1);
          if (space < offset || end <= space || ++entries > limits.treeEntries)
            refuse();
          const mode = bytes.toString("latin1", offset, space);
          const name = decodeUtf8(bytes.subarray(space + 1, end));
          const path = prefix + name,
            directory = mode === "40000",
            order = name + (directory ? "/" : "");
          pathBytes += path.length;
          if (
            !/^[A-Za-z0-9._ -]{1,100}$/u.test(name) ||
            (testedRoot && forbiddenScannerRoots.includes(name)) ||
            name.endsWith(".") ||
            name.toLowerCase() === ".git" ||
            names.has(name.toLowerCase()) ||
            order <= last ||
            path.length > 256 ||
            pathBytes > limits.pathBytes
          )
            refuse();
          names.add(name.toLowerCase());
          last = order;
          offset = end + 1 + width / 2;
          const target = id(bytes.toString("hex", end + 1, offset), width);
          if (directory) await walk(target, `${path}/`, files, depth + 1);
          else {
            if (mode !== "100644" && mode !== "100755") refuse();
            const blob = await read(target, "blob");
            if (
              !isUtf8(blob.bytes) ||
              blob.bytes.includes(0) ||
              (!blob.bytes.length && /\.p(?:12|fx)$/i.test(path))
            )
              refuse();
            files.set(path, { id: target, mode });
          }
        }
      }
      const commits = new Map<ObjectId, Commit>();
      async function visit(oid: ObjectId) {
        if (commits.has(oid)) return;
        if (commits.size >= limits.commits) refuse();
        const { bytes } = await read(oid, "commit");
        const { tree, parents } = commitHeaders(bytes, width);
        comparisons += Math.max(1, parents.length);
        if (
          bytes.includes(0) ||
          new Set(parents).size !== parents.length ||
          comparisons > limits.edges
        )
          refuse();
        const files = new Map<string, File>();
        if (oid === tested.commit && tree !== tested.tree) refuse();
        await walk(tree, "", files, 1, oid === tested.commit);
        commits.set(oid, { tree, parents, files });
        for (const parent of parents) await visit(parent);
      }
      for (const root of roots) await visit(root.commit);

      const edges: Edge[] = [],
        operands: Operand[] = [],
        payloads: Buffer[] = [];
      let projected = 0;
      for (const [commit, { files, parents }] of commits) {
        for (const parent of parents.length ? parents : [null]) {
          remaining();
          const previous =
            parent === null
              ? new Map<string, File>()
              : (commits.get(parent)?.files ?? refuse());
          const delta = [];
          const indices: number[] = [];
          function add(
            path: string,
            mode: string,
            start: number,
            bytes: Buffer,
          ) {
            projected += bytes.length;
            if (
              operands.length >= limits.operands ||
              projected > limits.retainedBytes
            )
              refuse();
            indices.push(operands.length);
            operands.push({
              path,
              mode,
              start,
              size: bytes.length,
              sha256:
                path === "."
                  ? sha256(Buffer.from("empty-directory-v1"))
                  : sha256(bytes),
            });
            payloads.push(bytes);
          }
          for (const path of new Set([...previous.keys(), ...files.keys()])) {
            const old = previous.get(path),
              next = files.get(path);
            if (old?.id === next?.id && old?.mode === next?.mode) continue;
            delta.push([path, old ?? null, next ?? null]);
            if (!next || next.id === old?.id) continue;
            const after = await read(next.id, "blob");
            const hunks = old
              ? addedHunks(
                  await read(old.id, "blob"),
                  after,
                  await command(
                    [
                      ...git,
                      "diff",
                      "-U0",
                      "--full-index",
                      "--text",
                      "--no-color",
                      "--no-ext-diff",
                      "--no-textconv",
                      "--no-renames",
                      old.id,
                      next.id,
                      "--",
                    ],
                    limits.patchBytes,
                  ),
                )
              : [{ start: 1, bytes: after.bytes }];
            for (const { start, bytes } of hunks) {
              if (bytes.length) add(path, next.mode, start, bytes);
              else if (/\.p(?:12|fx)$/i.test(path)) refuse();
            }
          }
          // No added text on this edge. Require an observed empty projection.
          if (!indices.length) add(".", "040000", 0, Buffer.alloc(0));
          edges.push({
            commit,
            parent,
            delta: planDigest(delta),
            operands: indices,
          });
        }
      }
      if (
        initial !== (await checkSource()) ||
        planDigest(inventory(input, limits)) !== inventoryDigest
      )
        refuse();
      const manifest = {
        required,
        roots,
        edges,
        operands,
        commits: [...commits].map(([commit, { tree, parents }]) => ({
          commit,
          tree,
          parents,
        })),
        objects: [...retained.values()].map(({ id, type, bytes }) => ({
          id,
          type,
          size: bytes.length,
          sha256: sha256(bytes),
        })),
      };
      freezeEvidence(manifest);
      const view = Object.freeze({
        manifest,
        digest: planDigest(["verified-history-v1", manifest]),
        content: (ordinal: number) =>
          Buffer.from(payloads[ordinal] ?? refuse()),
        object: (oid: ObjectId) =>
          Buffer.from(retained.get(oid)?.bytes ?? refuse()),
      });
      remaining();
      issued.add(view);
      return view;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  } catch {
    throw new Error(
      signal.aborted ? "history-cancelled" : "history-incomplete",
    );
  }
}

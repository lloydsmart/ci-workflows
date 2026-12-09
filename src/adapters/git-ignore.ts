import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import type { TreeEntry } from "../core/revision.ts";
import { readGitMetadata, readGitSetting } from "./git-metadata.ts";
import { runGit, success } from "./git-process.ts";
import { decodeUtf8 } from "./git-tree.ts";
import type { SnapshotBuilder } from "./snapshot.ts";
import { listWorkingDirectory, readIgnoreFile } from "./working-tree.ts";

// The host owns stable Git administrative metadata, including info/exclude.
// Never let check-ignore discover configuration or open names in the live tree.
async function repositoryExcludes(root: string, builder: SnapshotBuilder) {
  if ((await readGitSetting(root, "core.excludesFile", builder)) !== undefined)
    throw new Error("Cannot establish isolated repository exclude settings");
  const casing = await readGitSetting(root, "core.ignoreCase", builder);
  if (casing !== undefined && casing !== "false")
    throw new Error("Case-insensitive Git paths are unsupported");
  return readGitMetadata(
    root,
    "info/exclude",
    builder.limits.maxFileBytes,
    builder,
  );
}

async function ignoredPaths(
  privateDir: string,
  mirror: string,
  exclude: string,
  paths: string[],
  builder: SnapshotBuilder,
) {
  if (!paths.length) return new Set<string>();
  // ./ also protects names starting with pathspec magic. Directory-only rules
  // need real directory placeholders. Appending / would change foo/* matching.
  const input = paths.map((path) => `./${path}\0`).join("");
  const result = await runGit(
    [
      "-C",
      mirror,
      `--git-dir=${privateDir}`,
      `--work-tree=${mirror}`,
      "-c",
      `core.excludesFile=${exclude}`,
      "check-ignore",
      "--no-index",
      "-z",
      "--stdin",
    ],
    {
      input,
      timeoutMs: builder.remainingMs(),
      maxOutput: Buffer.byteLength(input),
    },
  );
  if (result.status === 1 && !result.diagnostic && !result.bytes.length)
    return new Set<string>();
  const records = decodeUtf8(success(result)).split("\0");
  if (records.pop() !== "") throw new Error("Malformed Git exclude result");
  const known = new Set(paths);
  const ignored = new Set<string>();
  for (const record of records) {
    const path = record.slice(2);
    if (!record.startsWith("./") || !known.has(path) || ignored.has(path))
      throw new Error("Unexpected Git exclude path");
    ignored.add(path);
  }
  return ignored;
}

export async function workingSelection(
  root: string,
  privateDir: string,
  index: readonly TreeEntry[],
  builder: SnapshotBuilder,
) {
  const adminRules = await repositoryExcludes(root, builder);
  const tracked = new Map(index.map((entry) => [entry.path, entry]));
  const untracked: string[] = [];
  const rules = new Map<string, string | undefined>();
  const scratch = await mkdtemp(join(privateDir, "ignore-"));
  const mirror = join(scratch, "tree");
  const exclude = join(scratch, "exclude");
  let visited = 0;
  let pathBytes = 0;
  let ruleBytes = adminRules?.length ?? 0;
  try {
    if (ruleBytes > builder.limits.maxContentBytes)
      throw new Error("Snapshot ignore data exceeds limit");
    await mkdir(mirror);
    await writeFile(exclude, adminRules ?? Buffer.alloc(0), { mode: 0o600 });
    const pending = [""];
    for (let dir = pending.pop(); dir !== undefined; dir = pending.pop()) {
      const children = await listWorkingDirectory(root, dir, builder);
      const prefix = dir ? `${dir}/` : "";
      if (dir && children.some((child) => child.name.toLowerCase() === ".git"))
        throw new Error("Untracked nested repository is unsupported");
      const ignore = await readIgnoreFile(root, dir, builder);
      const rulePath = `${prefix}.gitignore`;
      if (ignore) {
        ruleBytes += ignore.length;
        if (ruleBytes > builder.limits.maxContentBytes)
          throw new Error("Snapshot ignore data exceeds limit");
        await writeFile(join(mirror, rulePath), ignore, {
          flag: "wx",
          mode: 0o600,
        });
      }
      rules.set(
        rulePath,
        ignore && createHash("sha256").update(ignore).digest("hex"),
      );
      const candidates: { path: string; directory: boolean }[] = [];
      for (const { name, type } of children) {
        builder.checkDeadline();
        if (name === ".git") continue;
        if (name.toLowerCase() === ".git")
          throw new Error("Unsupported Git administrative path alias");
        const path = prefix + name;
        pathBytes += Buffer.byteLength(path);
        if (
          ++visited > builder.limits.maxEntries ||
          pathBytes > builder.limits.maxPathBytes
        )
          throw new Error("Working-tree enumeration exceeds snapshot limit");
        const entry = tracked.get(path);
        const directory = type === "directory";
        if (entry && (!directory || entry.mode === "160000")) continue;
        if (directory) await mkdir(join(mirror, path));
        candidates.push({ path, directory });
      }
      const ignored = await ignoredPaths(
        privateDir,
        mirror,
        exclude,
        candidates.map((c) => c.path),
        builder,
      );
      for (const { path, directory } of candidates) {
        if (ignored.has(path)) continue;
        if (directory) {
          // A complete inventory would require walking these installation
          // directories. Stop at the boundary when Git has not excluded it.
          const name = basename(path);
          if (name === "node_modules" || name === ".venv")
            throw new Error(
              "Unignored dependency directory prevents complete inventory",
            );
          pending.push(path);
        } else untracked.push(path);
      }
    }
    return {
      untracked: untracked.sort(),
      rules,
      adminDigest:
        adminRules && createHash("sha256").update(adminRules).digest("hex"),
    };
  } catch (error) {
    // Filesystem diagnostics from the private mirror can also contain raw names.
    if (error instanceof Error && "code" in error)
      throw new Error("Cannot construct private ignore input");
    throw error;
  } finally {
    await rm(scratch, { recursive: true, force: true }).catch(() => {
      throw new Error("Cannot remove private ignore input");
    });
  }
}

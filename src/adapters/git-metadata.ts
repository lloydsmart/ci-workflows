import { constants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { runGit, success } from "./git-process.ts";
import { decodeUtf8 } from "./git-tree.ts";
import type { SnapshotBuilder } from "./snapshot.ts";

type Deadline = Pick<SnapshotBuilder, "remainingMs">;

function probe(root: string, args: string[], budget: Deadline) {
  return runGit([`--git-dir=${join(root, ".git")}`, ...args], {
    timeoutMs: budget.remainingMs(),
    maxOutput: 8192,
  });
}

export async function readGitSetting(
  root: string,
  key: "core.sparseCheckout" | "core.ignoreCase" | "core.excludesFile",
  budget: Deadline,
): Promise<string | undefined> {
  const type = key === "core.excludesFile" ? [] : ["--type=bool"];
  const result = await probe(root, ["config", ...type, "--get", key], budget);
  if (result.status === 1 && !result.bytes.length && !result.diagnostic)
    return undefined;
  const bytes = success(result);
  if (bytes.at(-1) !== 10) throw new Error("Malformed Git setting");
  return bytes.toString("latin1", 0, bytes.length - 1);
}

// Git's administrative directory and its ancestors belong to the trusted host.
// Read one bounded descriptor even if Git atomically replaces the index path.
export async function readGitMetadata(
  root: string,
  name: "index" | "info/exclude",
  maxBytes: number,
  budget: Deadline,
): Promise<Buffer | undefined> {
  const output = success(
    await probe(
      root,
      ["rev-parse", "--path-format=absolute", "--git-path", name],
      budget,
    ),
  );
  if (output.at(-1) !== 10) throw new Error("Invalid Git administrative path");
  const path = decodeUtf8(output.subarray(0, -1));
  if (!isAbsolute(path) || path.includes("\0"))
    throw new Error("Invalid Git administrative path");
  budget.remainingMs();
  const listed = await lstat(path, { bigint: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return undefined;
      throw new Error("Cannot inspect Git administrative file");
    },
  );
  if (!listed) return undefined;
  if (!listed.isFile())
    throw new Error("Unsupported Git administrative file type");
  const handle = await open(
    path,
    constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW,
  ).catch(() => {
    throw new Error("Cannot open Git administrative file");
  });
  try {
    const before = await handle.stat({ bigint: true });
    if (
      !before.isFile() ||
      before.dev !== listed.dev ||
      before.ino !== listed.ino
    )
      throw new Error("Git administrative file changed during acquisition");
    if (before.size > BigInt(maxBytes))
      throw new Error("Git metadata size limit exceeded");
    const bytes = Buffer.alloc(Number(before.size));
    let offset = 0;
    while (offset < bytes.length) {
      budget.remainingMs();
      const { bytesRead } = await handle.read(
        bytes,
        offset,
        Math.min(65536, bytes.length - offset),
        offset,
      );
      if (!bytesRead)
        throw new Error("Git administrative file changed during acquisition");
      offset += bytesRead;
    }
    const after = await handle.stat({ bigint: true });
    if (after.ctimeNs !== before.ctimeNs || after.size !== before.size)
      throw new Error("Git administrative file changed during acquisition");
    budget.remainingMs();
    return bytes;
  } catch (error) {
    if (error instanceof Error && !("code" in error)) throw error;
    throw new Error("Cannot read Git administrative file");
  } finally {
    await handle.close();
  }
}

import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { HistoryUnavailable } from "../core/revision.ts";

export const outputLimit = 64 * 1024 * 1024;

export type GitOutput = { status: number; bytes: Buffer; diagnostic: boolean };

type ReadOptions = {
  objectDirectory?: string;
  input?: string;
  prefix?: number;
  timeoutMs?: number;
  maxOutput?: number;
};

// Only internal callers provide commands. Paths and object IDs are separate arguments.
export async function runGit(
  args: readonly string[],
  options: ReadOptions = {},
): Promise<GitOutput> {
  const timeout = Math.min(options.timeoutMs ?? 30_000, 30_000);
  const maximum = Math.min(options.maxOutput ?? outputLimit, outputLimit);
  if (!Number.isSafeInteger(timeout) || timeout < 1)
    throw new HistoryUnavailable("Git read deadline exceeded");
  if (!Number.isSafeInteger(maximum) || maximum < 0)
    throw new Error("Invalid Git output limit");
  const child = spawn(
    "/usr/bin/git",
    ["--no-pager", "--no-replace-objects", ...args],
    {
      cwd: tmpdir(),
      env: {
        PATH: "/usr/bin:/bin",
        LC_ALL: "C",
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_ATTR_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_TERMINAL_PROMPT: "0",
        GIT_ALLOW_PROTOCOL: "",
        GIT_NO_LAZY_FETCH: "1",
        GIT_OPTIONAL_LOCKS: "0",
        ...(options.objectDirectory === undefined
          ? {}
          : { GIT_OBJECT_DIRECTORY: options.objectDirectory }),
      },
      stdio: ["pipe", "pipe", "pipe"],
    },
  );

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let completePrefix = false;
    let diagnostic = false;
    let failure: Error | undefined;
    const abort = (error: Error) => {
      failure ??= error;
      child.kill("SIGKILL");
    };
    const limitExceeded = () =>
      abort(new HistoryUnavailable("Git read limit exceeded"));
    const processFailed = () => abort(new Error("Git process failed"));
    const timer = setTimeout(limitExceeded, timeout);
    child.on("error", processFailed);
    child.stdin.on("error", processFailed);
    child.stderr.on("error", processFailed);
    child.stderr.on("data", () => {
      diagnostic = true;
    });
    child.stdout.on("error", processFailed);
    child.stdout.on("data", (chunk: Buffer) => {
      if (failure || completePrefix) return;
      const bytes =
        options.prefix === undefined
          ? chunk
          : chunk.subarray(0, options.prefix - size);
      size += bytes.length;
      if (size > maximum) return limitExceeded();
      chunks.push(bytes);
      if (size === options.prefix) {
        completePrefix = true;
        child.kill("SIGKILL");
      }
    });
    child.on("close", (status, signal) => {
      clearTimeout(timer);
      if (
        failure ||
        (status === null && !(completePrefix && signal === "SIGKILL"))
      ) {
        reject(failure ?? new Error("Git process failed"));
        return;
      }
      resolve({
        status: status ?? 0,
        bytes: Buffer.concat(chunks, size),
        diagnostic,
      });
    });
    child.stdin.end(options.input);
  });
}

export function success(result: GitOutput): Buffer {
  if (result.status !== 0 || result.diagnostic)
    throw new Error("Git read failed");
  return result.bytes;
}

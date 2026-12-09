import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ProcessGroupControl } from "../../src/adapters/process-lifecycle.ts";
import { createProcessRunner } from "../../src/adapters/process.ts";

const helper = fileURLToPath(new URL("./process-helper.ts", import.meta.url));
const fixedExecutables = [
  "/usr/bin/true",
  "/usr/bin/false",
  // An inaccessible executable and a missing one exercise real spawn errors.
  "/dev/null",
  "/proc/self/fixture-private-diagnostic",
];

export function fixtureGroupControl(
  pid: number | undefined,
  stopFile: string,
): ProcessGroupControl {
  return {
    probe() {
      if (pid === undefined || pid <= 1) return "unknown";
      try {
        // An occupied number could belong to a replacement group.
        process.kill(-pid, 0);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ESRCH") return "absent";
      }
      return "unknown";
    },
    signal(action) {
      // Only the helpers holding this invocation's filename act on the request.
      appendFileSync(stopFile, `${action}\n`);
    },
  };
}

export const runFixtureProcess = createProcessRunner((request) => {
  const { executable, args, cwd, env } = request;
  const cooperative = executable === process.execPath && args[0] === helper;
  if (
    !cooperative &&
    !(fixedExecutables.includes(executable) && args.length === 0)
  )
    return undefined;
  if (!env.TMPDIR) return undefined;
  const stopFile = join(env.TMPDIR, randomUUID());
  writeFileSync(stopFile, "", { flag: "wx", mode: 0o600 });
  const child = spawn(
    executable,
    cooperative ? [helper, stopFile, ...args.slice(1)] : args,
    {
      cwd,
      env,
      shell: false,
      detached: true,
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  return { child, group: fixtureGroupControl(child.pid, stopFile) };
});

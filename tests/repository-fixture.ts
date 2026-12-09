import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";

// Fixtures create unsigned local objects even on a host configured for signing.
export function fixtureGit(
  cwd: string,
  args: string[],
  input?: string | Buffer,
) {
  return execFileSync("git", args, {
    cwd,
    input,
    env: {
      PATH: "/usr/bin:/bin",
      LC_ALL: "C",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_AUTHOR_NAME: "Fixture",
      GIT_AUTHOR_EMAIL: "fixture@example.invalid",
      GIT_COMMITTER_NAME: "Fixture",
      GIT_COMMITTER_EMAIL: "fixture@example.invalid",
      GIT_ALLOW_PROTOCOL: "file",
    },
  });
}

export async function makeRepository(t: TestContext, initArgs: string[] = []) {
  const root = await mkdtemp(join(tmpdir(), "ci-workflows-git-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (args: string[], input?: string | Buffer) =>
    fixtureGit(root, args, input);
  git(["init", "-q", "--initial-branch=main", "--template=", ...initArgs]);
  return { root, git };
}

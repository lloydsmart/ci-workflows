import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { GitRepository } from "../src/adapters/git.ts";
import { makeRepository } from "./repository-fixture.ts";

test("working selection agrees with Git for literal names, directory-only patterns and repository excludes", async (t) => {
  const { root, git } = await makeRepository(t);
  await mkdir(join(root, ".git", "info"), { recursive: true });
  await writeFile(
    join(root, ".git", "info", "exclude"),
    "*.secret\nblocked/\n",
  );
  await writeFile(
    join(root, ".gitignore"),
    "!allowed.secret\n\\#hidden\n/anchored\nliteral-directory/\n",
  );
  await mkdir(join(root, "allowed"));
  await mkdir(join(root, "blocked"));
  for (const path of [
    "!bang",
    "#hidden",
    "ignored.secret",
    "allowed.secret",
    "anchored",
    "allowed/anchored",
    "literal-directory",
    ":(glob)magic",
    "-dash",
    "foo[ab]",
    "\uFEFFbom",
    "é",
    "tab\tline\n",
  ])
    await writeFile(join(root, path), path);
  const expected = git(["ls-files", "--others", "--exclude-standard", "-z"])
    .toString()
    .split("\0")
    .slice(0, -1)
    .sort();

  // Only the adapter sees this special file. The native oracle above runs
  // on an ordinary fixture; pruning makes the selected paths equivalent.
  execFileSync("/usr/bin/mkfifo", [join(root, "blocked", ".gitignore")]);
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  const snapshot = await reader.snapshot({ kind: "working-tree" });
  assert.deepEqual(
    snapshot.entries.filter((e) => e.type !== "directory").map((e) => e.path),
    expected,
  );
});

test("working selection prunes ignored nested repositories and rejects visible embedded repositories", async (t) => {
  const { root, git } = await makeRepository(t);
  git(["init", "--quiet", "--template=", "nested"]);
  await writeFile(join(root, "nested", "unrelated"), "nested project");
  await writeFile(join(root, ".gitignore"), "nested/\n");
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  const snapshot = await reader.snapshot({ kind: "working-tree" });
  assert.deepEqual(
    snapshot.entries.map((e) => e.path),
    [".gitignore"],
  );
  await writeFile(join(root, ".gitignore"), "");
  await assert.rejects(
    reader.snapshot({ kind: "working-tree" }),
    /nested repository/,
  );
});

test("working selection treats a linked ignore file as link evidence and rejects a named pipe used as rules", async (t) => {
  const { root } = await makeRepository(t);
  const external = await makeRepository(t);
  const rules = join(external.root, "rules");
  await writeFile(rules, "local\n");
  await symlink(rules, join(root, ".gitignore"));
  await writeFile(join(root, "local"), "ordinary file");
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  const snapshot = await reader.snapshot({ kind: "working-tree" });
  assert.deepEqual(
    snapshot.entries.map((e) => [e.path, e.type]),
    [
      [".gitignore", "symlink"],
      ["local", "file"],
    ],
  );
  assert.equal(
    Buffer.from(snapshot.readContent(".gitignore")).toString(),
    rules,
  );
  await mkdir(join(root, "visible"));
  execFileSync("/usr/bin/mkfifo", [join(root, "visible", ".gitignore")]);
  await assert.rejects(
    reader.snapshot({ kind: "working-tree" }),
    /ignore file type/,
  );
});

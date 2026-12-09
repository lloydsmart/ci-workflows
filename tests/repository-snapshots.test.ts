import assert from "node:assert/strict";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { GitRepository } from "../src/adapters/git.ts";
import {
  compareSnapshots,
  type RepositorySnapshot,
} from "../src/core/snapshot.ts";
import { makeRepository } from "./repository-fixture.ts";

async function open(t: TestContext, root: string) {
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  return repo;
}

function content(snapshot: RepositorySnapshot, path: string) {
  return Buffer.from(snapshot.readContent(path)).toString();
}

test("one inventory compares committed, staged and working bytes after independent edits", async (t) => {
  const { root, git } = await makeRepository(t);
  await mkdir(join(root, "dir"));
  for (const path of [
    "dir/script",
    "removed",
    "move",
    "tracked.log",
    "work-delete",
    "link",
  ]) {
    await writeFile(join(root, path), "base\n");
  }
  git(["add", "-A"]);
  git(["commit", "-qm", "base"]);
  const repo = await open(t, root);
  const head = await repo.checkedOut();
  assert.ok(head);
  const revision = { ...head, repository: "fixture/test" };
  await writeFile(join(root, "dir/script"), "#!/bin/sh\nstaged\n");
  await writeFile(join(root, "new"), "only in index");
  await rm(join(root, "removed"));
  await rename(join(root, "move"), join(root, "moved"));
  await rm(join(root, "link"));
  await symlink("../../external", join(root, "link"));
  await chmod(join(root, "dir/script"), 0o755);
  git(["add", "-A"]);
  const odd = "-é\n\t🌲";
  await writeFile(join(root, odd), "untracked");
  await writeFile(join(root, ".gitignore"), "*.log\nbuild/\n");
  await mkdir(join(root, "build"));
  await writeFile(join(root, "build", "ignored"), "ignored");
  await writeFile(join(root, "ignored.log"), "ignored");
  await writeFile(join(root, "dir/.gitignore"), "*.tmp\n!important.tmp\n");
  await writeFile(join(root, "dir/important.tmp"), "include");
  await writeFile(join(root, "dir/trash.tmp"), "omit");
  await writeFile(join(root, "dir/script"), "#!/usr/bin/env node\nworktree");
  await chmod(join(root, "dir/script"), 0o644);
  await rm(join(root, "new"));
  await rm(join(root, "work-delete"));
  const committed = await repo.snapshot({ kind: "committed", revision });
  const staged = await repo.snapshot({ kind: "staged" });
  const work = await repo.snapshot({ kind: "working-tree" });
  assert.deepEqual(committed.identity, { kind: "committed", revision });
  assert.equal(content(committed, "dir/script"), "base\n");
  assert.equal(content(staged, "dir/script"), "#!/bin/sh\nstaged\n");
  assert.equal(content(staged, "new"), "only in index");
  assert.equal(content(staged, "link"), "../../external");
  assert.deepEqual(
    staged.entries.map((e) => [e.path, e.mode]),
    [
      ["dir", "040000"],
      ["dir/script", "100755"],
      ["link", "120000"],
      ["moved", "100644"],
      ["new", "100644"],
      ["tracked.log", "100644"],
      ["work-delete", "100644"],
    ],
  );
  assert.equal(content(work, "dir/script"), "#!/usr/bin/env node\nworktree");
  assert.equal(content(work, odd), "untracked");
  assert.equal(content(work, "tracked.log"), "base\n");
  assert.deepEqual(
    work.entries.map((e) => e.path),
    [
      odd,
      ".gitignore",
      "dir",
      "dir/.gitignore",
      "dir/important.tmp",
      "dir/script",
      "link",
      "moved",
      "tracked.log",
    ].sort(),
  );
  const initial = compareSnapshots(committed, staged);
  assert.deepEqual(
    initial.map((c) => [
      c.kind,
      c.kind === "deleted" ? c.before.path : c.after.path,
    ]),
    [
      ["modified", "dir/script"],
      ["modified", "link"],
      ["deleted", "move"],
      ["deleted", "removed"],
      ["added", "moved"],
      ["added", "new"],
    ],
  );
  assert.deepEqual(
    (await repo.snapshot({ kind: "staged" })).identity,
    staged.identity,
  );
  await writeFile(join(root, "dir/script"), "later edit");
  const next = await repo.snapshot({ kind: "working-tree" });
  assert.notDeepEqual(next.identity, work.identity);
  assert.equal(content(work, "dir/script"), "#!/usr/bin/env node\nworktree");
  assert.deepEqual(
    (await repo.snapshot({ kind: "staged" })).identity,
    staged.identity,
  );
});

test("empty, unborn and SHA-256 repositories acquire independently of HEAD", async (t) => {
  const { root, git } = await makeRepository(t, ["--object-format=sha256"]);
  const repo = await open(t, root);
  assert.equal(await repo.checkedOut(), undefined);
  const staged = await repo.snapshot({ kind: "staged" });
  const work = await repo.snapshot({ kind: "working-tree" });
  assert.deepEqual(staged.entries, []);
  assert.deepEqual(compareSnapshots(staged, work), []);
  assert.notDeepEqual(staged.identity, work.identity);
  await writeFile(join(root, "binary"), Buffer.from([10, 0, 255, 10]));
  git(["add", "--", "binary"]);
  const populated = await repo.snapshot({ kind: "staged" });
  assert.deepEqual(
    Buffer.from(populated.readContent("binary")),
    Buffer.from([10, 0, 255, 10]),
  );
  git(["commit", "-qm", "first"]);
  const revision = await repo.checkedOut();
  assert.ok(revision);
  assert.equal(revision.tree.length, 64);
  const committed = await repo.snapshot({ kind: "committed", revision });
  assert.deepEqual(compareSnapshots(committed, populated), []);
});

test("a submodule directory contributes only the enclosing index pointer", async (t) => {
  const { root, git } = await makeRepository(t);
  git(["commit", "--allow-empty", "-qm", "base"]);
  const repo = await open(t, root);
  const revision = await repo.checkedOut();
  assert.ok(revision);
  git([
    "update-index",
    "--add",
    "--cacheinfo",
    `160000,${revision.commit},nested`,
  ]);
  const staged = await repo.snapshot({ kind: "staged" });
  assert.deepEqual(staged.entries, [
    { path: "nested", mode: "160000", type: "gitlink", oid: revision.commit },
  ]);
  await mkdir(join(root, "nested"));
  await writeFile(join(root, "nested", ".git"), "gitdir: /unrelated\n");
  await writeFile(join(root, "nested", "file"), "local");
  const work = await repo.snapshot({ kind: "working-tree" });
  assert.deepEqual(compareSnapshots(staged, work), []);
  await rm(join(root, "nested"), { recursive: true });
  assert.deepEqual((await repo.snapshot({ kind: "working-tree" })).entries, []);
  await symlink("/outside", join(root, "nested"));
  assert.equal(
    content(await repo.snapshot({ kind: "working-tree" }), "nested"),
    "/outside",
  );
});

test("acquisition preserves the source index and objects with helper-bearing configuration", async (t) => {
  const { root, git } = await makeRepository(t);
  await writeFile(join(root, "candidate"), "data");
  await writeFile(join(root, ".gitattributes"), "* diff=probe filter=probe\n");
  git(["add", "-A"]);
  git(["commit", "-qm", "base"]);
  await writeFile(join(root, "candidate"), "modified");
  // Configure helpers only after creating all fixture objects.
  const sentinel = join(root, "sentinel");
  const helper = join(root, "probe");
  await writeFile(helper, `#!/bin/sh\ntouch "${sentinel}"\n`, { mode: 0o755 });
  for (const setting of [
    "filter.probe.clean",
    "filter.probe.smudge",
    "filter.probe.process",
    "diff.external",
    "diff.probe.textconv",
    "core.fsmonitor",
    "credential.helper",
  ])
    git(["config", setting, helper]);
  git(["config", "core.hooksPath", root]);
  await symlink("probe", join(root, "post-index-change"));
  const indexPath = join(root, ".git", "index");
  const before = await readFile(indexPath);
  const indexTime = (await stat(indexPath, { bigint: true })).mtimeNs;
  const objects = () =>
    readdir(join(root, ".git/objects"), { recursive: true });
  const original = await objects();
  const repo = await open(t, root);
  assert.equal(
    content(await repo.snapshot({ kind: "staged" }), "candidate"),
    "data",
  );
  assert.equal(
    content(await repo.snapshot({ kind: "working-tree" }), "candidate"),
    "modified",
  );
  assert.deepEqual(await readFile(indexPath), before);
  assert.equal((await stat(indexPath, { bigint: true })).mtimeNs, indexTime);
  assert.deepEqual(await objects(), original);
  await assert.rejects(stat(join(root, ".git/index.lock")), { code: "ENOENT" });
  await assert.rejects(stat(sentinel), { code: "ENOENT" });
});

test("an unignored dependency installation cannot silently produce a partial inventory", async (t) => {
  const { root } = await makeRepository(t);
  const repo = await open(t, root);
  await mkdir(join(root, "node_modules"));
  await writeFile(join(root, "node_modules", ".git"), "unrelated");
  await assert.rejects(
    repo.snapshot({ kind: "working-tree" }),
    /dependency directory/,
  );
  await writeFile(join(root, ".gitignore"), "node_modules/\n");
  const snapshot = await repo.snapshot({ kind: "working-tree" });
  assert.deepEqual(
    snapshot.entries.map((entry) => entry.path),
    [".gitignore"],
  );
});

test("unsupported ignore settings and acquisition failures release private scratch data", async (t) => {
  const { root, git } = await makeRepository(t);
  const temporary = await mkdtemp(
    join(tmpdir(), "ci-workflows-snapshot-test-"),
  );
  const original = process.env.TMPDIR;
  process.env.TMPDIR = temporary;
  t.after(async () => {
    if (original === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = original;
    await rm(temporary, { recursive: true, force: true });
  });
  const repo = await GitRepository.open(root);
  try {
    const [privateDir] = await readdir(temporary);
    assert.ok(privateDir);
    const contents = () => readdir(join(temporary, privateDir));
    const originalContents = await contents();
    await writeFile(join(root, ".gitignore"), "ignored\n");
    await writeFile(join(root, "file"), "1");
    await assert.rejects(
      repo.snapshot({ kind: "working-tree" }, { maxEntries: 1 }),
      /limit/,
    );
    assert.deepEqual(await contents(), originalContents);
    git(["config", "core.excludesFile", "elsewhere"]);
    await assert.rejects(
      repo.snapshot({ kind: "working-tree" }),
      /exclude settings/,
    );
    git(["config", "--unset", "core.excludesFile"]);
    git(["config", "core.ignoreCase", "true"]);
    await assert.rejects(
      repo.snapshot({ kind: "working-tree" }),
      /Case-insensitive/,
    );
    git(["config", "core.ignoreCase", "false"]);
    assert.equal(
      content(await repo.snapshot({ kind: "working-tree" }), "file"),
      "1",
    );
    assert.deepEqual(await contents(), originalContents);
  } finally {
    await repo.close();
  }
  assert.deepEqual(await readdir(temporary), []);
});

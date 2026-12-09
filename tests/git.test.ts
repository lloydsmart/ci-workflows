import assert from "node:assert/strict";
import {
  chmod,
  mkdir,
  rename,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { pathToFileURL } from "node:url";
import { GitRepository } from "../src/adapters/git.ts";
import { parseTree } from "../src/adapters/git-tree.ts";
import { objectId, type TreeEntry } from "../src/core/revision.ts";
import { fixtureGit, makeRepository } from "./repository-fixture.ts";

async function reader(t: TestContext, root: string) {
  const git = await GitRepository.open(root);
  t.after(() => git.close());
  return git;
}

async function head(git: GitRepository) {
  const revision = await git.checkedOut();
  assert.ok(revision);
  return revision;
}

function entry(entries: TreeEntry[], path: string) {
  const match = entries.find((item) => item.path === path);
  assert.ok(match);
  return match;
}

test("tracks both sides of repository entries through path, mode and type changes", async (t) => {
  const { root, git } = await makeRepository(t);
  const odd = "- naïve\n\t'🚂\\";
  const script = Buffer.from("#!/bin/sh\n\0\u00ff");
  await mkdir(join(root, "dir"));
  await writeFile(join(root, odd), "move");
  await writeFile(join(root, "\ufeffname"), "with BOM");
  await writeFile(join(root, "name"), "without BOM");
  await writeFile(join(root, "script"), script);
  await writeFile(join(root, "dir", "child"), "old content");
  await writeFile(join(root, "stale"), "removed");
  await writeFile(join(root, "becomes-link"), "regular");
  git(["add", "--all"]);
  git(["commit", "-qm", "before"]);
  const adapter = await reader(t, root);
  const before = await head(adapter);
  await rename(join(root, odd), join(root, "renamed"));
  await writeFile(join(root, "dir", "child"), "new content");
  await rm(join(root, "becomes-link"));
  await symlink("../outside", join(root, "becomes-link"));
  await rm(join(root, "stale"));
  await chmod(join(root, "script"), 0o755);
  await writeFile(join(root, "added"), "new file");
  git(["add", "--all"]);
  git([
    "update-index",
    "--add",
    "--cacheinfo",
    `160000,${before.commit},sub module`,
  ]);
  git(["commit", "-qm", "after"]);
  const after = await head(adapter);
  const initial = await adapter.inventory(before);
  const updated = await adapter.inventory(after);
  assert.equal(entry(initial, odd).type, "blob");
  assert.notEqual(entry(initial, "\ufeffname").oid, entry(initial, "name").oid);
  assert.equal(entry(initial, "dir").type, "tree");
  assert.equal(entry(updated, "becomes-link").mode, "120000");
  assert.equal(
    (await adapter.readBlob(entry(updated, "becomes-link"))).toString(),
    "../outside",
  );
  assert.deepEqual(entry(updated, "sub module"), {
    mode: "160000",
    type: "commit",
    oid: before.commit,
    path: "sub module",
  });
  await assert.rejects(
    adapter.readBlob(entry(updated, "sub module")),
    /not a blob/,
  );
  await assert.rejects(adapter.readBlob(entry(updated, "dir")), /not a blob/);
  const changes = await adapter.compare(before, after);
  assert.deepEqual(
    changes.filter((c) => c.kind === "renamed"),
    [
      {
        kind: "renamed",
        before: entry(initial, odd),
        after: entry(updated, "renamed"),
      },
    ],
  );
  for (const path of ["becomes-link", "dir", "dir/child", "script"]) {
    assert.ok(
      changes.some(
        (c) =>
          c.kind === "modified" &&
          c.before.oid === entry(initial, path).oid &&
          c.after.mode === entry(updated, path).mode &&
          c.after.path === path,
      ),
    );
  }
  assert.equal(entry(initial, "script").mode, "100644");
  assert.equal(entry(updated, "script").mode, "100755");
  assert.deepEqual(
    changes.filter((c) => c.kind === "deleted"),
    [{ kind: "deleted", before: entry(initial, "stale") }],
  );
  assert.deepEqual(
    changes.filter((c) => c.kind === "added"),
    ["added", "sub module"].map((path) => ({
      kind: "added",
      after: entry(updated, path),
    })),
  );
  assert.equal(changes.length, 8);
  await writeFile(join(root, "script"), "index");
  git(["add", "--", "script"]);
  await writeFile(join(root, "script"), "worktree");
  assert.deepEqual(await adapter.checkedOut(), after);
  const source = entry(updated, "script");
  assert.deepEqual(await adapter.readBlob(source), script);
  for (const n of [0, 1, 4, script.length, script.length + 100])
    assert.deepEqual(
      await adapter.readBlobPrefix(source, n),
      script.subarray(0, n),
    );
  for (const n of [-1, NaN, 1.1, 2 ** 30])
    await assert.rejects(adapter.readBlobPrefix(source, n), /prefix size/);
  await assert.rejects(
    adapter.inventory({ ...before, tree: after.tree }),
    /do not match/,
  );
});

test("reads full SHA-256 names and preserves an empty-tree-only change", async (t) => {
  const { root, git } = await makeRepository(t, ["--object-format=sha256"]);
  git(["commit", "--allow-empty", "-qm", "empty"]);
  const adapter = await reader(t, root);
  const before = await head(adapter);
  assert.equal(before.commit.length, 64);
  assert.deepEqual(await adapter.inventory(before), []);
  const tree = git(["mktree"], `040000 tree ${before.tree}\tempty\n`)
    .toString()
    .trim();
  const commit = git([
    "commit-tree",
    tree,
    "-p",
    before.commit,
    "-m",
    "empty directory",
  ])
    .toString()
    .trim();
  git(["update-ref", "HEAD", commit]);
  const changes = await adapter.compare(before, await head(adapter));
  assert.deepEqual(changes, [
    {
      kind: "added",
      after: { path: "empty", type: "tree", mode: "040000", oid: before.tree },
    },
  ]);
});

test("keeps ambiguous moves as additions and deletions", async (t) => {
  const { root, git } = await makeRepository(t);
  for (const name of ["a", "b"]) await writeFile(join(root, name), "identical");
  git(["add", "-A"]);
  git(["commit", "-qm", "base"]);
  const adapter = await reader(t, root);
  const before = await head(adapter);
  await rename(join(root, "a"), join(root, "c"));
  await rename(join(root, "b"), join(root, "d"));
  git(["add", "-A"]);
  git(["commit", "-qm", "moved"]);
  const changes = await adapter.compare(before, await head(adapter));
  assert.deepEqual(
    changes.map((c) => c.kind),
    ["deleted", "deleted", "added", "added"],
  );
});

test("rejects truncated, duplicate and structurally invalid tree evidence", () => {
  const id = "1".repeat(40);
  const file = `100644 blob ${id}\tx\0`;
  for (const raw of [
    file.slice(0, -1),
    file + file,
    file.replace("\t", " "),
    file.replace(id, "abc"),
    file.replace(id, "0".repeat(40)),
    file.replace("blob", "tree"),
    file.replace("100644", "000000"),
    file.replace("\tx", "\t"),
    file.replace("\tx", "\t../x"),
    file.replace("\tx", "\t/x"),
    file + file.replace("\tx", "\tx/y"),
    `${file}\0`,
  ]) {
    assert.throws(() => parseTree(Buffer.from(raw), 40));
  }
});

test("invalid UTF-8 aborts immutable inventory and comparison", {
  skip: process.platform === "win32",
}, async (t) => {
  const { root, git } = await makeRepository(t);
  git(["commit", "--allow-empty", "-qm", "empty"]);
  const adapter = await reader(t, root);
  const before = await head(adapter);
  await writeFile(
    Buffer.concat([Buffer.from(`${root}/`), Buffer.from([0xff])]),
    "bytes",
  );
  git(["add", "--all"]);
  git(["commit", "-qm", "raw name"]);
  const after = await head(adapter);
  await assert.rejects(adapter.inventory(after), /non-UTF-8/);
  await assert.rejects(adapter.compare(before, after), /non-UTF-8/);
});

test("requires a checkout root and a commit object behind its exact HEAD ref", async (t) => {
  const { root, git } = await makeRepository(t);
  const adapter = await reader(t, root);
  assert.equal(await adapter.checkedOut(), undefined);
  await mkdir(join(root, "nested"));
  await assert.rejects(GitRepository.open(join(root, "nested")));
  await writeFile(join(root, "file"), "data");
  git(["add", "--all"]);
  git(["commit", "-qm", "real commit"]);
  const commit = await head(adapter);
  git(["update-ref", "refs/tags/HEAD", commit.commit]);
  git(["symbolic-ref", "HEAD", "refs/heads/unborn"]);
  assert.equal(await adapter.checkedOut(), undefined);
  git(["symbolic-ref", "HEAD", "refs/heads/main"]);
  git(["pack-refs", "--all"]);
  assert.deepEqual(await adapter.checkedOut(), commit);
  git(["tag", "-a", "-m", "tag", "snapshot", commit.commit]);
  const tag = objectId(git(["rev-parse", "snapshot"]).toString().trim());
  assert.ok(tag);
  assert.equal(await adapter.resolve(tag), undefined);
  assert.equal(await adapter.resolve(commit.tree), undefined);
  await writeFile(join(root, ".git", "HEAD"), `${tag}\n`);
  assert.equal(await adapter.checkedOut(), undefined);
  const missing = objectId("f".repeat(40));
  assert.ok(missing);
  git(["update-ref", `refs/tags/${missing}`, commit.commit]);
  assert.equal(await adapter.resolve(missing), undefined);
  await writeFile(join(root, ".git", "HEAD"), `${commit.commit}\n`);
  assert.deepEqual(await head(adapter), commit);
  await rm(
    join(
      root,
      ".git",
      "objects",
      commit.tree.slice(0, 2),
      commit.tree.slice(2),
    ),
  );
  assert.equal(await adapter.checkedOut(), undefined);
});

test("ignores replacement refs, grafts, injected environment and executable settings", async (t) => {
  const { root, git } = await makeRepository(t);
  await writeFile(join(root, "file"), "original");
  await writeFile(join(root, ".gitattributes"), "* diff=probe filter=probe\n");
  git(["add", "--all"]);
  git(["commit", "-qm", "before"]);
  const adapter = await reader(t, root);
  const before = await head(adapter);
  await writeFile(join(root, "file"), "modified");
  git(["add", "--all"]);
  git(["commit", "-qm", "after"]);
  const after = await head(adapter);
  const canary = join(root, "sentinel");
  const command = join(root, "helper");
  await writeFile(command, `#!/bin/sh\ntouch "${canary}"\n`, { mode: 0o755 });
  for (const setting of [
    "diff.external",
    "diff.probe.textconv",
    "filter.probe.smudge",
    "core.fsmonitor",
  ])
    git(["config", setting, command]);
  git(["config", "core.hooksPath", root]);
  await symlink(command, join(root, "post-index-change"));
  git(["replace", "--graft", after.commit]);
  await mkdir(join(root, ".git", "info"), { recursive: true });
  await writeFile(join(root, ".git", "info", "grafts"), `${after.commit}\n`);
  const file = entry(await adapter.inventory(before), "file");
  const modified = entry(await adapter.inventory(after), "file");
  git(["replace", file.oid, modified.oid]);
  const original = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries({
    GIT_DIR: join(root, "invalid"),
    GIT_INDEX_FILE: command,
    GIT_TRACE2_EVENT: canary,
    GIT_OBJECT_DIRECTORY: root,
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "core.abbrev",
    GIT_CONFIG_VALUE_0: "4",
    PATH: root,
  })) {
    original.set(key, process.env[key]);
    process.env[key] = value;
  }
  t.after(() => {
    for (const [k, v] of original) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  assert.deepEqual(await adapter.checkedOut(), after);
  assert.deepEqual(await adapter.parents(after.commit), [before.commit]);
  assert.deepEqual(await adapter.mergeBases(before.commit, after.commit), [
    before.commit,
  ]);
  assert.equal((await adapter.readBlob(file)).toString(), "original");
  assert.equal((await adapter.compare(before, after)).length, 1);
  await assert.rejects(stat(canary), { code: "ENOENT" });
});

test("reads a partial clone without acquiring even locally available promised blobs", async (t) => {
  const { root, git } = await makeRepository(t);
  await writeFile(join(root, "large"), Buffer.alloc(1 << 20, 0xfe));
  git(["add", "--all"]);
  git(["commit", "-qm", "source"]);
  git(["config", "uploadpack.allowFilter", "true"]);
  const target = join(root, "partial");
  fixtureGit(root, [
    "clone",
    "--quiet",
    "--no-checkout",
    "--filter=blob:none",
    pathToFileURL(root).href,
    target,
  ]);
  const adapter = await reader(t, target);
  const rev = await head(adapter);
  const blob = entry(await adapter.inventory(rev), "large");
  const missing = () =>
    fixtureGit(target, ["rev-list", "--objects", "--missing=print", "HEAD"])
      .toString()
      .split("\n")
      .includes(`?${blob.oid}`);
  assert.ok(missing());
  await assert.rejects(
    adapter.readBlobPrefix(blob, 16),
    /Missing or invalid blob/,
  );
  assert.ok(missing());
  const full = await reader(t, root);
  assert.deepEqual(await full.readBlobPrefix(blob, 16), Buffer.alloc(16, 0xfe));
});

test("reads a linked worktree at its own HEAD using the common object store", async (t) => {
  const { root, git } = await makeRepository(t);
  git(["commit", "--allow-empty", "-qm", "main"]);
  const primary = await reader(t, root);
  const first = await head(primary);
  const target = join(root, "linked checkout");
  git(["worktree", "add", "--quiet", "--detach", target, first.commit]);
  fixtureGit(target, ["commit", "--allow-empty", "-qm", "detached"]);
  const linked = await reader(t, target);
  const second = await head(linked);
  assert.notEqual(first.commit, second.commit);
  assert.deepEqual(await linked.parents(second.commit), [first.commit]);
  assert.deepEqual(await primary.checkedOut(), first);
});

test("an unreadable descendant tree cannot produce a partial inventory", async (t) => {
  const { root, git } = await makeRepository(t);
  await mkdir(join(root, "nested"));
  await writeFile(join(root, "nested", "file"), "nested");
  git(["add", "-A"]);
  git(["commit", "-qm", "tree"]);
  const adapter = await reader(t, root);
  const revision = await head(adapter);
  const subtree = entry(await adapter.inventory(revision), "nested");
  await rm(
    join(
      root,
      ".git",
      "objects",
      subtree.oid.slice(0, 2),
      subtree.oid.slice(2),
    ),
  );
  await assert.rejects(adapter.inventory(revision), /inventory tree/);
  await assert.rejects(adapter.compare(revision, revision), /inventory tree/);
});

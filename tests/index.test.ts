import assert from "node:assert/strict";
import {
  mkdir,
  readFile,
  readdir,
  stat,
  symlink,
  truncate,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { readIndex } from "../src/adapters/git-index.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { fixtureGit, makeRepository } from "./repository-fixture.ts";

const read = (root: string, width = 40) =>
  readIndex(root, width, new SnapshotBuilder());

test("v2, v3 and prefix-compressed v4 stage entries match Git plumbing", async (t) => {
  const { root, git } = await makeRepository(t, ["--object-format=sha256"]);
  const long = "a".repeat(180);
  await mkdir(join(root, long));
  await mkdir(join(root, long, "é"));
  for (const path of [
    `${long}/é/alpha`,
    `${long}/é/⛄`,
    "-odd\n\t name",
    "\ufeffbom",
  ]) {
    await writeFile(join(root, path), path);
  }
  git(["add", "-A"]);
  for (const version of ["2", "3", "4"]) {
    git(["update-index", `--index-version=${version}`]);
    const result = await read(root, 64);
    const records = result.map((e) => `${e.mode} ${e.oid} 0\t${e.path}\0`);
    assert.deepEqual(
      Buffer.from(records.join("")),
      git(["ls-files", "-s", "-z"]),
    );
  }
  const bytes = await readFile(join(root, ".git/index"));
  assert.equal(bytes.readUInt32BE(4), 4);
});

test("a linked checkout supplies its own index", async (t) => {
  const { root, git } = await makeRepository(t);
  git(["commit", "--allow-empty", "-qm", "base"]);
  const linked = join(root, "linked");
  git(["worktree", "add", "-q", "--detach", linked]);
  await writeFile(join(linked, "file"), "linked");
  fixtureGit(linked, ["add", "file"]);
  assert.deepEqual(
    (await read(linked)).map((e) => e.path),
    ["file"],
  );
  assert.deepEqual(await read(root), []);
});

test("rejects unmerged, intent-to-add, sparse and split indexes without repair", async (t) => {
  const { root, git } = await makeRepository(t);
  const index = join(root, ".git/index");
  await writeFile(join(root, "entry"), "");
  git(["add", "-N", "entry"]);
  await assert.rejects(read(root), /intent-to-add/);
  git(["add", "entry"]);
  assert.equal((await read(root))[0]?.path, "entry");
  git(["commit", "-qm", "base"]);
  const oid = git(["rev-parse", "HEAD:entry"]).toString().trim();
  git(["update-index", "--force-remove", "entry"]);
  git(
    ["update-index", "--index-info"],
    `100644 ${oid} 1\tentry\n100644 ${oid} 2\tentry\n`,
  );
  await assert.rejects(read(root), /unmerged/);
  git(["read-tree", "HEAD"]);
  git(["update-index", "--skip-worktree", "entry"]);
  await assert.rejects(read(root), /skip-worktree/);
  git(["update-index", "--no-skip-worktree", "entry"]);
  await mkdir(join(root, "dir"));
  await writeFile(join(root, "dir/file"), "subdir");
  git(["add", "-A"]);
  git(["commit", "-qm", "dir"]);
  git(["sparse-checkout", "init", "--cone", "--sparse-index"]);
  git(["sparse-checkout", "set", "--cone", "elsewhere"]);
  assert.ok(
    git(["ls-files", "--sparse", "-z"]).includes(Buffer.from("dir/\0")),
  );
  await assert.rejects(read(root), /sparse checkout/);
  git(["sparse-checkout", "disable"]);
  git(["update-index", "--split-index"]);
  const files = (await readdir(join(root, ".git"))).filter((f) =>
    f.startsWith("sharedindex."),
  );
  assert.ok(files.length);
  const times = () =>
    Promise.all(
      files.map(
        async (f) =>
          (await stat(join(root, ".git", f), { bigint: true })).mtimeNs,
      ),
    );
  const original = await readFile(index);
  const mtimes = await times();
  await assert.rejects(read(root), /split/);
  assert.deepEqual(await readFile(index), original);
  assert.deepEqual(await times(), mtimes);
});

test("rejects cache-tree entries that preserve empty subdirectories", async (t) => {
  const { root, git } = await makeRepository(t);
  const empty = git(["mktree"], "").toString().trim();
  const tree = git(["mktree"], `040000 tree ${empty}\tempty\n`)
    .toString()
    .trim();
  git(["read-tree", tree]);
  assert.equal(git(["ls-files"]).length, 0);
  assert.equal(git(["write-tree"]).toString().trim(), tree);
  await assert.rejects(read(root), /empty index directory/);
});

test("rejects undecodable names, damaged or oversized indexes and special admin inputs", async (t) => {
  const { root, git } = await makeRepository(t);
  const index = join(root, ".git/index");
  const raw = Buffer.concat([Buffer.from(`${root}/`), Buffer.from([0xff])]);
  await writeFile(raw, "bytes");
  git(["add", "-A"]);
  await assert.rejects(read(root), /non-UTF-8/);
  await unlink(raw);
  await writeFile(join(root, "valid"), "ordinary");
  git(["-c", "index.skipHash=true", "add", "-A"]);
  const bytes = await readFile(index);
  assert.deepEqual(bytes.subarray(-20), Buffer.alloc(20));
  await assert.rejects(read(root), /checksum/);
  bytes.fill(1, bytes.length - 20);
  await writeFile(index, bytes);
  await assert.rejects(read(root), /checksum/);
  await truncate(index, 16 * 1024 * 1024 + 1);
  await assert.rejects(read(root), /metadata size limit/);
  await unlink(index);
  await symlink("/dev/null", index);
  await assert.rejects(read(root), /administrative file type/);
});

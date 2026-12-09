import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rmdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import {
  chmod,
  mkdir,
  readdir,
  readlink,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { test } from "node:test";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import {
  captureWorkingTree,
  listWorkingDirectory,
  readIgnoreFile,
} from "../src/adapters/working-tree.ts";
import { objectId, type TreeEntry } from "../src/core/revision.ts";
import { makeRepository } from "./repository-fixture.ts";

function tracked(
  path: string,
  submodule = false,
): { path: string; tracked: TreeEntry } {
  const oid = objectId("1".repeat(40));
  assert.ok(oid);
  return {
    path,
    tracked: submodule
      ? { path, oid, mode: "160000", type: "commit" }
      : { path, oid, mode: "100644", type: "blob" },
  };
}

test("working-tree reads retain file modes, raw link targets and opaque enclosing gitlinks", async (t) => {
  const { root } = await makeRepository(t);
  const external = await makeRepository(t);
  const file = "d/-\uFEFF🐈\n\t";
  await mkdir(join(root, "d"));
  await writeFile(join(root, file), "#!/bin/sh\n");
  await chmod(join(root, file), 0o744);
  await symlink(Buffer.from([0x2f, 0xff]), join(root, "binary-target"));
  await writeFile(join(external.root, ".gitignore"), "external bytes");
  await symlink(external.root, join(root, "moved-dir"));
  await mkdir(join(root, "sub"));
  execFileSync("/usr/bin/mkfifo", [join(root, "sub", "elsewhere")]);
  const builder = new SnapshotBuilder();
  assert.deepEqual(
    (await listWorkingDirectory(root, "d", builder)).map((e) => e.name),
    [file.substring(2)],
  );
  await assert.rejects(
    listWorkingDirectory(root, "moved-dir", builder),
    /changed/,
  );
  assert.equal(await readIgnoreFile(root, "moved-dir", builder), undefined);
  await captureWorkingTree(
    root,
    [
      { path: file },
      { path: "binary-target" },
      { path: "moved-dir" },
      tracked("moved-dir/.gitignore"),
      tracked("deleted"),
      tracked("sub", true),
    ],
    builder,
  );
  const snap = builder.finish({ kind: "working-tree" });
  assert.deepEqual(
    snap.entries.map(({ path, mode }) => [path, mode]),
    [
      ["binary-target", "120000"],
      ["d", "040000"],
      [file, "100755"],
      ["moved-dir", "120000"],
      ["sub", "160000"],
    ],
  );
  assert.deepEqual(
    Buffer.from(snap.readContent("binary-target")),
    Buffer.from([0x2f, 0xff]),
  );
  assert.equal(
    Buffer.from(snap.readContent("moved-dir")).toString(),
    external.root,
  );
});

test("directory and ignore reads reject special entries and retain exact UTF-8 names", async (t) => {
  const { root } = await makeRepository(t);
  const builder = new SnapshotBuilder();
  await writeFile(join(root, "rules"), "nested/\n");
  await symlink("rules", join(root, ".gitignore"));
  assert.equal(await readIgnoreFile(root, "", builder), undefined);
  await rm(join(root, ".gitignore"));
  await writeFile(join(root, ".gitignore"), Buffer.from([0xff, 10]));
  assert.deepEqual(
    await readIgnoreFile(root, "", builder),
    Buffer.from([0xff, 10]),
  );
  await rm(join(root, ".gitignore"));
  execFileSync("/usr/bin/mkfifo", [join(root, ".gitignore")]);
  await assert.rejects(readIgnoreFile(root, "", builder), /ignore file type/);
  await assert.rejects(
    captureWorkingTree(root, [{ path: ".gitignore" }], builder),
    /special/,
  );
  const server = createServer();
  await new Promise<void>((resolve, reject) =>
    server.once("error", reject).listen(join(root, "socket"), resolve),
  );
  try {
    await assert.rejects(
      captureWorkingTree(root, [{ path: "socket" }], builder),
      /special/,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await writeFile(
    Buffer.concat([Buffer.from(`${root}/`), Buffer.from([0xc3])]),
    "",
  );
  await assert.rejects(listWorkingDirectory(root, "", builder), /non-UTF-8/);
});

test("working-tree primitives reject traversal and reserved metadata paths", async (t) => {
  const { root } = await makeRepository(t);
  for (const path of [
    "/abs",
    "d//a",
    "../a",
    "d/.git/config",
    ".GIT/HEAD",
    "d/./a",
    "d/\0",
    "\ud800",
  ]) {
    const builder = new SnapshotBuilder();
    await assert.rejects(
      captureWorkingTree(root, [tracked(path)], builder),
      /path/,
    );
  }
});

test("working-tree final observations reject writes, disappearance and replacement after reading", async (t) => {
  const { root } = await makeRepository(t);
  const external = await makeRepository(t);
  await writeFile(join(external.root, "file"), "external");
  for (const mutation of [
    "rewrite",
    "unlink",
    "replace directory with a link",
  ]) {
    const dir = join(root, mutation);
    const path = `${mutation}/file`;
    await mkdir(dir);
    await writeFile(join(root, path), "before");
    const builder = new SnapshotBuilder();
    // Perform the mutation exactly after the bytes have entered the builder.
    const addBlob = builder.addBlob.bind(builder);
    t.mock.method(builder, "addBlob", (...args: Parameters<typeof addBlob>) => {
      addBlob(...args);
      if (mutation === "rewrite") writeFileSync(join(root, path), "modified");
      else {
        unlinkSync(join(root, path));
        if (mutation === "replace directory with a link") {
          rmdirSync(dir);
          symlinkSync(external.root, dir);
        }
      }
    });
    await assert.rejects(
      captureWorkingTree(root, [{ path }], builder),
      /changed/,
    );
  }
  await assert.rejects(
    captureWorkingTree(root, [{ path: "already-gone" }], new SnapshotBuilder()),
    /changed/,
  );
});

test("filesystem limits reject complete acquisition and release directory and file handles", async (t) => {
  const { root } = await makeRepository(t);
  await writeFile(join(root, "a"), "abcd");
  await writeFile(join(root, "b"), "efgh");
  for (const limits of [
    { maxFileBytes: 3 },
    { maxContentBytes: 6 },
    { maxEntries: 1 },
    { timeoutMs: 0 },
  ]) {
    await assert.rejects(
      captureWorkingTree(
        root,
        [{ path: "a" }, { path: "b" }],
        new SnapshotBuilder(limits),
      ),
      /limit|many|deadline/,
    );
  }
  await assert.rejects(
    listWorkingDirectory(root, "", new SnapshotBuilder({ maxEntries: 1 })),
    /limit/,
  );
  for (const fd of await readdir("/proc/self/fd")) {
    const target = await readlink(`/proc/self/fd/${fd}`).catch(() => undefined);
    assert.ok(!target?.startsWith(root));
  }
});

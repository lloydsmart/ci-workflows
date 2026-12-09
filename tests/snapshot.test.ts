import assert from "node:assert/strict";
import { test } from "node:test";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { objectId } from "../src/core/revision.ts";
import { compareSnapshots } from "../src/core/snapshot.ts";
import { makeRepository } from "./repository-fixture.ts";

test("snapshot readers expose detached bytes and immutable entry evidence", () => {
  const builder = new SnapshotBuilder();
  const script = Buffer.from("#!/bin/sh\n");
  const path = "日/-script\t\n";
  builder.addBlob(path, "100755", script);
  builder.addBlob("link", "120000", Buffer.from("../outside"));
  script.fill(0);
  const snapshot = builder.finish({ kind: "working-tree" });
  const prefix = snapshot.readContent(path, 2);
  assert.deepEqual(Buffer.from(prefix), Buffer.from("#!"));
  prefix.fill(0xff);
  assert.equal(
    Buffer.from(snapshot.readContent(path)).toString(),
    "#!/bin/sh\n",
  );
  assert.equal(snapshot.readContent(path, 0).byteLength, 0);
  assert.equal(
    Buffer.from(snapshot.readContent("link")).toString(),
    "../outside",
  );
  assert.throws(() => snapshot.readContent("日"), /no content/);
  assert.throws(() => snapshot.readContent("absent"), /no content/);
  assert.throws(() => snapshot.readContent(path, -1), /prefix/);
  assert.throws(() => snapshot.readContent(path, Infinity), /prefix/);
  assert.ok(Object.isFrozen(snapshot));
  assert.ok(Object.isFrozen(snapshot.identity));
  assert.ok(Object.isFrozen(snapshot.entries));
  assert.ok(snapshot.entries.every(Object.isFrozen));
  assert.throws(() => builder.addDirectory("late"), /already finished/);
});

test("local identity binds origin, raw names, modes, content and recorded gitlinks", () => {
  const first = objectId("a".repeat(40));
  const second = objectId("b".repeat(40));
  assert.ok(first && second);
  function snapshot(
    path: string,
    mode: "100644" | "100755" | "120000",
    content: string,
    target = first,
    reverse = false,
    kind: "staged" | "working-tree" = "staged",
  ) {
    assert.ok(target);
    const builder = new SnapshotBuilder();
    if (reverse) builder.addGitlink("sub", target);
    builder.addBlob(path, mode, Buffer.from(content));
    if (!reverse) builder.addGitlink("sub", target);
    return builder.finish({ kind }).identity;
  }
  const original = snapshot("d/é", "100644", "one");
  assert.deepEqual(original, snapshot("d/é", "100644", "one", first, true));
  for (const other of [
    snapshot("d/e\u0301", "100644", "one"),
    snapshot("d/é", "100755", "one"),
    snapshot("d/é", "120000", "one"),
    snapshot("d/é", "100644", "two"),
    snapshot("d/é", "100644", "one", second),
    snapshot("d/é", "100644", "one", first, false, "working-tree"),
  ])
    assert.notDeepEqual(original, other);
  const empty = new SnapshotBuilder();
  const directory = new SnapshotBuilder();
  directory.addDirectory("empty");
  assert.notDeepEqual(
    directory.finish({ kind: "staged" }).identity,
    empty.finish({ kind: "staged" }).identity,
  );
});

test("directory comparisons report structural changes, including empty trees", () => {
  const before = new SnapshotBuilder();
  before.addDirectory("nested");
  before.addBlob("nested/leaf", "100644", Buffer.from("old"));
  before.addDirectory("empty");
  before.addBlob("changed-type", "100755", Buffer.from("path"));
  const after = new SnapshotBuilder();
  after.addBlob("nested/leaf", "100644", Buffer.from("new"));
  after.addDirectory("new-empty");
  after.addBlob("changed-type", "120000", Buffer.from("path"));
  const changes = compareSnapshots(
    before.finish({ kind: "staged" }),
    after.finish({ kind: "working-tree" }),
  );
  assert.deepEqual(
    changes.map((change) => [
      change.kind,
      change.kind === "deleted" ? change.before.path : change.after.path,
    ]),
    [
      ["modified", "changed-type"],
      ["deleted", "empty"],
      ["modified", "nested/leaf"],
      ["added", "new-empty"],
    ],
  );
});

test("the builder verifies bytes against both storage formats", async (t) => {
  const { git } = await makeRepository(t);
  const bytes = Buffer.from([0, 0xff, 0x42]);
  for (const format of ["sha1", "sha256"]) {
    const repo =
      format === "sha1"
        ? git
        : (await makeRepository(t, ["--object-format=sha256"])).git;
    const expected = objectId(
      repo(["hash-object", "--stdin"], bytes).toString().trim(),
    );
    assert.ok(expected);
    const builder = new SnapshotBuilder();
    builder.addBlob("file", "100644", bytes, expected);
    assert.throws(
      () => builder.addBlob("bad", "100644", Buffer.alloc(3), expected),
      /ID mismatch/,
    );
  }
});

test("resource limits include implied directories, UTF-8 path bytes and all retained content", () => {
  for (const value of [-1, NaN, 0.5, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.throws(
      () => new SnapshotBuilder({ maxEntries: value }),
      /Invalid snapshot limit/,
    );
  }
  assert.throws(
    () => new SnapshotBuilder({ maxEntries: 1 }).addDirectory("d/sub"),
    /entry limit/,
  );
  assert.throws(
    () => new SnapshotBuilder({ maxPathBytes: 5 }).addDirectory("é/s"),
    /path limit/,
  );
  assert.throws(
    () =>
      new SnapshotBuilder({ maxFileBytes: 1 }).addBlob(
        "huge",
        "100644",
        Buffer.alloc(2),
      ),
    /file limit/,
  );
  const bytes = new SnapshotBuilder({ maxContentBytes: 3 });
  bytes.addBlob("a", "100644", Buffer.alloc(2));
  assert.equal(bytes.remainingContentBytes, 1);
  assert.throws(
    () => bytes.addBlob("b", "120000", Buffer.alloc(2)),
    /content limit/,
  );
  assert.throws(
    () => new SnapshotBuilder({ timeoutMs: 0 }).finish({ kind: "staged" }),
    /deadline/,
  );
});

test("ambiguous or unrepresentable paths fail before becoming inventory entries", () => {
  const builder = new SnapshotBuilder();
  for (const path of [
    "",
    ".",
    "../x",
    "/file",
    "a//b",
    "a/",
    "a/.git/config",
    "x\0z",
    "\ud800",
  ]) {
    assert.throws(() => builder.addDirectory(path), /Invalid snapshot path/);
  }
  builder.addBlob("a/b", "100644", Buffer.alloc(0));
  assert.throws(
    () => builder.addBlob("a", "100644", Buffer.alloc(0)),
    /Conflicting/,
  );
  assert.throws(() => builder.addDirectory("a/b/c"), /Conflicting/);
  assert.throws(
    () => builder.addBlob("a/b", "100644", Buffer.alloc(0)),
    /Conflicting/,
  );
});

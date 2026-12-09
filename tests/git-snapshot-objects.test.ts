import assert from "node:assert/strict";
import { test } from "node:test";
import { captureObjects } from "../src/adapters/git-snapshot-objects.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { objectId, type TreeEntry } from "../src/core/revision.ts";
import { makeRepository } from "./repository-fixture.ts";

test("batch capture verifies and retains raw payloads including internal LF and NUL", async (t) => {
  const { git } = await makeRepository(t);
  git(["commit", "--allow-empty", "-qm", "target"]);
  const target = objectId(git(["rev-parse", "HEAD"]).toString().trim());
  const payload = Buffer.from([0, 10, 0xff, 0, 10]);
  const oid = objectId(
    git(["hash-object", "-w", "--stdin"], payload).toString().trim(),
  );
  assert.ok(oid && target);
  const tree = objectId(
    git(
      ["mktree", "-z"],
      Buffer.concat([
        Buffer.from(`100755 blob ${oid}\ta\n\0`),
        Buffer.from(`120000 blob ${oid}\tb\0`),
      ]),
    )
      .toString()
      .trim(),
  );
  assert.ok(tree);
  const entries: TreeEntry[] = [
    { path: "subdir", mode: "040000", type: "tree", oid: tree },
    { path: "subdir/a\n", mode: "100755", type: "blob", oid },
    { path: "subdir/b", mode: "120000", type: "blob", oid },
    { path: "nested", mode: "160000", type: "commit", oid: target },
  ];
  const builder = new SnapshotBuilder();
  let calls = 0;
  await captureObjects(entries, builder, async (args, options) => {
    calls++;
    assert.equal(options.input, `${oid}\n${oid}\n`);
    const bytes = git(args, options.input);
    assert.ok(bytes.length <= options.maxOutput);
    return { status: 0, diagnostic: false, bytes };
  });
  assert.equal(calls, 2);
  const snapshot = builder.finish({ kind: "staged" });
  for (const path of ["subdir/a\n", "subdir/b"])
    assert.deepEqual(Buffer.from(snapshot.readContent(path)), payload);
});

test("missing, wrong-type, oversize and malformed evidence cannot return a partial snapshot", async () => {
  // SHA-1 object ID of Git's empty blob.
  const oid = objectId("e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
  assert.ok(oid);
  const entries: TreeEntry[] = ["a", "b"].map((path) => ({
    path,
    type: "blob",
    mode: "100644",
    oid,
  }));
  const good = `${oid} blob 0\n`;
  const first = `${good}\n`;
  for (const [metadata, data, error] of [
    [`${good}${oid} missing\n`, undefined, /invalid snapshot blob/],
    [`${good}${oid} tree 0\n`, undefined, /invalid snapshot blob/],
    [good + good.slice(0, -1), undefined, /object batch/],
    [`${good}${oid} blob -1\n`, undefined, /object information/],
    [`${good}${oid} blob 11\n`, undefined, /file limit/],
    [`${oid} blob 6\n`.repeat(2), undefined, /content limit/],
    [good + good, first, /Incomplete/],
    [good + good, `${first + first}\n`, /Incomplete/],
    [good + good, `${first + good}!`, /Malformed/],
    [good + good, first + first.replace("blob", "tree"), /Malformed/],
    [`${good}${oid} blob 1\n`, `${first}${oid} blob 1\nx\n`, /ID mismatch/],
  ] as const) {
    const acquire = async () => {
      const builder = new SnapshotBuilder({
        maxFileBytes: 10,
        maxContentBytes: 10,
      });
      await captureObjects(entries, builder, async (args) => {
        const response = args.includes("--batch-check") ? metadata : data;
        assert.notEqual(
          response,
          undefined,
          "preflight must reject before reading content",
        );
        return {
          status: 0,
          diagnostic: false,
          bytes: Buffer.from(response ?? ""),
        };
      });
      return builder.finish({ kind: "staged" });
    };
    await assert.rejects(acquire(), error);
  }
});

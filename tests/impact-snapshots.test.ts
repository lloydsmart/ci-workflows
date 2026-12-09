import assert from "node:assert/strict";
import { mkdir, stat, symlink, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { GitRepository } from "../src/adapters/git.ts";
import { assessRepositoryImpact } from "../src/adapters/impact.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { selectComparison } from "../src/core/comparison.ts";
import { objectId, type Revision } from "../src/core/revision.ts";
import { makeRepository } from "./repository-fixture.ts";

const repository = "fixture/project";

test("the three PR comparisons share immutable snapshots and cover the actual merge", async (t) => {
  const { root, git } = await makeRepository(t);
  const sentinel = join(root, "unexpected-execution");
  const readme = join(root, "README.md");
  const lockfile = join(root, "uv.lock");
  const script = join(root, "check.bash");
  await mkdir(join(root, ".github/workflows"), { recursive: true });
  await writeFile(
    join(root, ".github/workflows/unrelated.yml"),
    "name: test\n",
  );
  await writeFile(
    join(root, ".markdownlint-cli2.cjs"),
    `require("node:fs").writeFileSync(${JSON.stringify(sentinel)}, "")`,
  );
  await writeFile(script, `#!/bin/bash\ntouch "${sentinel}"\n`, {
    mode: 0o755,
  });
  await writeFile(join(root, "app.py"), "pass\n");
  await symlink(sentinel, join(root, "alias.py"));
  await writeFile(readme, "original\n");
  await writeFile(lockfile, "revision = 1\n");

  // Keep separate named parents even when the merge restores proposed text.
  function commit(name: string, ...parents: string[]) {
    git(["add", "-A"]);
    const tree = git(["write-tree"]).toString().trim();
    const id = objectId(
      git([
        "commit-tree",
        tree,
        ...parents.flatMap((p) => ["-p", p]),
        "-m",
        name,
      ])
        .toString()
        .trim(),
    );
    assert.ok(id);
    return id;
  }
  const fork = commit("fork");
  await writeFile(lockfile, "revision = 2\n");
  const base = commit("base", fork);
  await writeFile(lockfile, "revision = 1\n");
  await writeFile(readme, "proposal\n");
  const head = commit("head", fork);
  await writeFile(lockfile, "revision = 2\n");
  await writeFile(readme, "original\n");
  await writeFile(script, `#!/bin/bash\n# resolution\ntouch "${sentinel}"\n`);
  const merge = commit("merge", base, head);
  git(["update-ref", "HEAD", merge]);
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  const selection = await selectComparison(repo, {
    repository,
    expected: merge,
    comparison: { kind: "integration", base, head },
  });
  assert.equal(selection.kind, "compared");
  const visits: string[] = [];
  const remaining: number[] = [];
  const reader: Pick<GitRepository, "snapshot"> = {
    snapshot(source, limits) {
      assert.equal(source.kind, "committed");
      assert.equal(source.revision.repository, repository);
      visits.push(source.revision.commit);
      assert.ok(limits?.maxContentBytes !== undefined);
      remaining.push(limits.maxContentBytes);
      return repo.snapshot(source, limits);
    },
  };
  const report = await assessRepositoryImpact(reader, selection);
  assert.deepEqual(visits, [merge, fork, head, base]);
  assert.ok(
    remaining.every((limit, i) => i === 0 || limit < (remaining[i - 1] ?? 0)),
  );
  assert.ok(
    report.fallbacks.every((reason) => reason.code === "uncertain-input"),
  );
  const affected = report.targets
    .filter((t) => t.status === "affected")
    .map((t) => t.target.module)
    .sort();
  assert.deepEqual(affected, [
    "markdown.lint",
    "python.format",
    "python.lint",
    "secrets.scan",
    "shell.format",
    "shell.lint",
  ]);
  for (const [module, purpose, path] of [
    ["markdown.lint", "proposal", "README.md"],
    ["shell.lint", "from-base", "check.bash"],
    ["python.lint", "from-head", "uv.lock"],
  ]) {
    const reason = report.targets.find(
      (t) => t.target.module === module,
    )?.reason;
    assert.ok(reason && "purpose" in reason);
    assert.equal(reason.purpose, purpose);
    assert.equal(reason.path, path);
  }
  assert.ok(
    report.targets.some(
      (t) =>
        t.target.module === "actions.security" && t.status === "unaffected",
    ),
  );
  assert.ok(!JSON.stringify(report).includes(sentinel));
  await assert.rejects(stat(sentinel), { code: "ENOENT" });

  // Preserve evidence that Phase 2A established before an old blob became
  // unreadable. Losing that blob cannot narrow the surviving target set.
  const historicalBlob = git(["rev-parse", `${head}:README.md`])
    .toString()
    .trim();
  await unlink(
    join(
      root,
      ".git/objects",
      historicalBlob.slice(0, 2),
      historicalBlob.slice(2),
    ),
  );
  visits.length = 0;
  const incomplete = await assessRepositoryImpact(reader, selection);
  assert.deepEqual(visits, [merge, fork, head]);
  assert.ok(
    incomplete.fallbacks.some((reason) => reason.code === "incomplete-history"),
  );
  assert.ok(incomplete.targets.every((t) => t.status === "affected"));
});

function revision(digit: string): Revision {
  const id = objectId(digit.repeat(40));
  assert.ok(id);
  return { commit: id, tree: id };
}

test("all endpoints share capture and inspection ceilings, with candidate evidence first", async () => {
  const before = revision("a");
  const tested = { ...revision("b"), repository };
  const reader: Pick<GitRepository, "snapshot"> = {
    async snapshot(source, limits) {
      assert.equal(source.kind, "committed");
      const builder = new SnapshotBuilder(limits);
      const data =
        source.revision.commit === tested.commit
          ? "#!/bin/bash\n"
          : "#!/usr/bin/python\n";
      builder.addBlob("script", "100755", Buffer.from(data));
      return builder.finish(source);
    },
  };
  const selection = {
    kind: "compared",
    tested,
    comparisons: [
      {
        purpose: "previous",
        before,
        after: tested,
        changes: [
          {
            kind: "modified",
            before: {
              path: "script",
              mode: "100755",
              type: "blob",
              oid: before.tree,
            },
            after: {
              path: "script",
              mode: "100755",
              type: "blob",
              oid: tested.tree,
            },
          },
        ],
      },
    ],
  } as const;
  const contentLimit = Buffer.byteLength("#!/bin/bash\n");
  const incomplete = await assessRepositoryImpact(reader, selection, {
    maxCapturedBytes: contentLimit,
  });
  assert.ok(incomplete.fallbacks.some((r) => r.code === "incomplete-history"));
  assert.ok(incomplete.targets.every((t) => t.status === "affected"));
  const exhausted = await assessRepositoryImpact(reader, selection, {
    maxInspectedBytes: contentLimit,
  });
  assert.ok(exhausted.targets.some((t) => t.target.module === "shell.lint"));
  assert.ok(
    exhausted.unresolved.some(
      (group) =>
        group.revision.commit === before.commit &&
        group.gaps.some((gap) => gap.code === "byte-budget"),
    ),
  );
  await assert.rejects(
    assessRepositoryImpact(reader, selection, {
      maxCapturedBytes: contentLimit - 1,
    }),
    /limit/,
  );
});

test("an invalid tested revision fails before acquisition and a misidentified candidate fails", async () => {
  const reader: Pick<GitRepository, "snapshot"> = {
    async snapshot() {
      assert.fail("Invalid selection must precede acquisition");
    },
  };
  await assert.rejects(
    assessRepositoryImpact(reader, {
      kind: "invalid-revision",
      reason: "test",
    }),
    /Invalid tested revision/,
  );
  const tested = { ...revision("d"), repository };
  await assert.rejects(
    assessRepositoryImpact(
      {
        snapshot: async () =>
          new SnapshotBuilder().finish({
            kind: "committed",
            revision: { ...tested, repository: "wrong/checkout" },
          }),
      },
      { kind: "full", tested },
    ),
    /Snapshot does not identify/,
  );
});

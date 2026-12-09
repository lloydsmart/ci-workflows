import assert from "node:assert/strict";
import { unlink } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { GitRepository } from "../src/adapters/git.ts";
import { githubComparisonInput } from "../src/adapters/github.ts";
import { selectComparison } from "../src/core/comparison.ts";
import {
  HistoryUnavailable,
  objectId,
  type RevisionReader,
} from "../src/core/revision.ts";
import { fixtureGit, makeRepository } from "./repository-fixture.ts";

const repository = "fixture/project";
const origin = { repository: { full_name: repository } };

function event(event_name: string, sha: string, ref: string, payload: object) {
  return githubComparisonInput(
    { event_name, sha, ref, repository },
    { ...origin, ...payload },
  );
}

function pullRequest(sha: string, base: string, head: string) {
  return event("pull_request", sha, "refs/pull/7/merge", {
    number: 7,
    pull_request: {
      base: { sha: base },
      head: { sha: head },
      merge_commit_sha: sha,
    },
  });
}

function push(sha: string, before: string) {
  return event("push", sha, "refs/heads/main", {
    after: sha,
    before,
    ref: "refs/heads/main",
    deleted: false,
    created: /^0+$/.test(before),
  });
}

function group(head: string, base: string) {
  const ref = "refs/heads/gh-readonly-queue/main/pr-7";
  return event("merge_group", head, ref, {
    action: "checks_requested",
    merge_group: { base_sha: base, head_sha: head, head_ref: ref },
  });
}

// Construct explicit trees and parent lists independently of merge strategy,
// index state, wall clock and working files.
function commit(
  root: string,
  name: string,
  files: Record<string, string>,
  ...parents: string[]
) {
  const entries = Object.entries(files).map(([path, content]) => {
    const blob = fixtureGit(root, ["hash-object", "-w", "--stdin"], content)
      .toString()
      .trim();
    return `100644 blob ${blob}\t${path}\0`;
  });
  const tree = fixtureGit(root, ["mktree", "-z"], entries.join(""))
    .toString()
    .trim();
  const args = parents.flatMap((parent) => ["-p", parent]);
  return fixtureGit(root, ["commit-tree", tree, ...args, "-m", name])
    .toString()
    .trim();
}

test("PR evidence preserves the proposal, both parents and merge resolutions", async (t) => {
  const { root, git } = await makeRepository(t);
  const common = { rules: "initial", src: "initial" };
  const fork = commit(root, "fork", common);
  const base = commit(root, "base", { ...common, rules: "updated" }, fork);
  const head = commit(root, "head", { ...common, src: "proposed" }, fork);
  const merge = commit(
    root,
    "merge",
    { rules: "updated", src: "resolved", generated: "in merge" },
    base,
    head,
  );
  git(["update-ref", "HEAD", merge]);
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  const result = await selectComparison(reader, pullRequest(merge, base, head));
  assert.equal(result.kind, "compared");
  assert.equal(result.tested.commit, merge);
  assert.equal(result.tested.repository, repository);
  const summary = result.comparisons.map(
    ({ purpose, before, after, changes }) => [
      purpose,
      before.commit,
      after.commit,
      changes
        .map((change) =>
          change.kind === "deleted" ? change.before.path : change.after.path,
        )
        .sort(),
    ],
  );
  assert.deepEqual(summary, [
    ["proposal", fork, head, ["src"]],
    ["from-base", base, merge, ["generated", "src"]],
    ["from-head", head, merge, ["generated", "rules", "src"]],
  ]);
  for (const input of [
    pullRequest(merge, head, base),
    pullRequest(merge, head, ""),
    pullRequest(head, base, head),
  ]) {
    assert.equal(
      (await selectComparison(reader, input)).kind,
      "invalid-revision",
    );
  }
  assert.equal(
    (await selectComparison(reader, pullRequest(merge, "", head))).kind,
    "fallback",
  );
});

test("unrelated parents and multiple best merge bases widen the entire comparison", async (t) => {
  const { root, git } = await makeRepository(t);
  const a = commit(root, "left root", {});
  const b = commit(root, "right root", {});
  const left = commit(root, "left merge", {}, a, b);
  const right = commit(root, "right merge", {}, b, a);
  const merge = commit(root, "tip", {}, left, right);
  for (const [tested, base, head, reason] of [
    [left, a, b, "no-merge-base"],
    [merge, left, right, "ambiguous-merge-base"],
  ] as const) {
    git(["update-ref", "HEAD", tested]);
    const reader = await GitRepository.open(root);
    try {
      const result = await selectComparison(
        reader,
        pullRequest(tested, base, head),
      );
      assert.equal(result.kind, "fallback");
      assert.equal(result.reason, reason);
    } finally {
      await reader.close();
    }
  }
});

test("direct comparisons span the push, including force pushes, and bind groups to their base", async (t) => {
  const { root, git } = await makeRepository(t);
  const before = commit(root, "previous", { a: "1" });
  const mid = commit(root, "first", { a: "2" }, before);
  const tested = commit(root, "second", { a: "2", b: "3" }, mid);
  const unrelated = commit(root, "previous force-pushed tip", {});
  git(["update-ref", "HEAD", tested]);
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  for (const input of [push(tested, before), group(tested, before)]) {
    const result = await selectComparison(reader, input);
    assert.equal(result.kind, "compared");
    const [evidence] = result.comparisons;
    assert.ok(evidence);
    assert.equal(evidence.before.commit, before);
    assert.equal(evidence.after.commit, tested);
    assert.equal(evidence.changes.length, 2);
  }
  assert.equal(
    (await selectComparison(reader, push(tested, unrelated))).kind,
    "compared",
  );
  for (const [input, reason] of [
    [push(tested, "0".repeat(40)), "new-branch"],
    [push(tested, "f".repeat(40)), "history-unavailable"],
    [group(tested, unrelated), "group-base-not-ancestor"],
  ] as const) {
    const result = await selectComparison(reader, input);
    assert.equal(result.kind, "fallback");
    assert.equal(result.reason, reason);
    assert.equal(result.tested.commit, tested);
  }
  for (const name of ["workflow_dispatch", "schedule"]) {
    const input = event(name, tested, "refs/heads/main", {
      ref: "main",
      schedule: "0 0 * * *",
    });
    assert.equal((await selectComparison(reader, input)).kind, "full");
    const wrong = event(name, mid, "refs/heads/main", {
      ref: "main",
      schedule: "0 0 * * *",
    });
    assert.equal(
      (await selectComparison(reader, wrong)).kind,
      "invalid-revision",
    );
  }
  assert.equal(
    (await selectComparison(reader, push(mid, "0".repeat(40)))).kind,
    "invalid-revision",
  );
});

test("a shallow merge retains its identity and broadens when comparison objects are absent", async (t) => {
  const { root, git } = await makeRepository(t);
  const base = commit(root, "base", {});
  const head = commit(root, "head", {}, base);
  const tested = commit(root, "merge", {}, base, head);
  git(["update-ref", "HEAD", tested]);
  git(["clone", "--quiet", "--depth=1", "--no-local", root, "shallow"]);
  const reader = await GitRepository.open(`${root}/shallow`);
  t.after(() => reader.close());
  const result = await selectComparison(
    reader,
    pullRequest(tested, base, head),
  );
  assert.equal(result.kind, "fallback");
  assert.equal(result.reason, "history-unavailable");
  assert.equal(result.tested.commit, tested);
  assert.equal(
    (await selectComparison(reader, pullRequest(tested, head, base))).kind,
    "invalid-revision",
  );
  assert.equal(
    (await selectComparison(reader, push(base, head))).kind,
    "invalid-revision",
  );
});

test("an incomplete second PR comparison discards the completed proposal evidence", async (t) => {
  const { root, git } = await makeRepository(t);
  const fork = commit(root, "fork", { common: "initial" });
  const subtree = git(["rev-parse", `${fork}^{tree}`])
    .toString()
    .trim();
  // Use a subtree unique to the base, so both the proposal and the tested
  // inventory remain readable after removing that one historical object.
  const baseOnlyTree = git(["mktree"], `040000 tree ${subtree}\tlevel\n`)
    .toString()
    .trim();
  const baseRoot = git(["mktree"], `040000 tree ${baseOnlyTree}\tleft\n`)
    .toString()
    .trim();
  const base = git(["commit-tree", baseRoot, "-p", fork, "-m", "base"])
    .toString()
    .trim();
  const head = commit(root, "head", { common: "proposal" }, fork);
  const tested = commit(root, "merge", { common: "resolution" }, base, head);
  git(["update-ref", "HEAD", tested]);
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  await unlink(
    join(
      root,
      ".git",
      "objects",
      baseOnlyTree.slice(0, 2),
      baseOnlyTree.slice(2),
    ),
  );
  const result = await selectComparison(
    reader,
    pullRequest(tested, base, head),
  );
  assert.equal(result.kind, "fallback");
  assert.equal(result.reason, "history-unavailable");
  assert.equal(result.tested.commit, tested);
  assert.ok(!("comparisons" in result));
});

test("distinct endpoint commits with identical trees yield a verified empty comparison", async (t) => {
  const { root, git } = await makeRepository(t);
  const before = commit(root, "previous", {});
  const tested = commit(root, "tested", {}, before);
  git(["update-ref", "HEAD", tested]);
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  const result = await selectComparison(reader, push(tested, before));
  assert.equal(result.kind, "compared");
  const [comparison] = result.comparisons;
  assert.ok(comparison);
  assert.deepEqual(comparison.changes, []);
  assert.equal(comparison.before.commit, before);
  assert.equal(comparison.after.commit, tested);
  assert.equal(comparison.before.tree, comparison.after.tree);
});

test("full immutable object names exclude expressions, zero IDs and partial hashes", () => {
  for (const invalid of [
    null,
    "HEAD",
    "a".repeat(7),
    "0".repeat(64),
    "A".repeat(40),
    `${"c".repeat(39)}\n`,
    `${"a".repeat(40)}^{commit}`,
  ]) {
    assert.equal(objectId(invalid), undefined);
  }
  for (const size of [40, 64])
    assert.equal(objectId("b".repeat(size)), "b".repeat(size));
});

test("read limits broaden comparison only after the tested identity is established", async () => {
  const before = objectId("a".repeat(40));
  const after = objectId("b".repeat(40));
  const tree = objectId("c".repeat(40));
  assert.ok(before && after && tree);
  const revision = { commit: after, tree };
  const unavailable = async (): Promise<never> => {
    throw new HistoryUnavailable("Git read limit exceeded");
  };
  const reader: RevisionReader = {
    checkedOut: async () => revision,
    resolve: async (commit) => ({ commit, tree }),
    parents: unavailable,
    mergeBases: unavailable,
    compare: unavailable,
  };
  const input = push(after, before);
  assert.deepEqual(await selectComparison(reader, input), {
    kind: "fallback",
    reason: "history-unavailable",
    tested: { ...revision, repository },
  });
  await assert.rejects(
    selectComparison({ ...reader, checkedOut: unavailable }, input),
    HistoryUnavailable,
  );
  await assert.rejects(
    selectComparison(
      {
        ...reader,
        compare: async () => {
          throw new Error("Malformed Git tree record");
        },
      },
      input,
    ),
    /Malformed Git tree record/,
  );
});

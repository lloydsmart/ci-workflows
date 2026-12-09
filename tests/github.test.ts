import assert from "node:assert/strict";
import { test } from "node:test";
import { githubComparisonInput } from "../src/adapters/github.ts";

const expected = "a".repeat(40);
const base = "b".repeat(40);
const head = "c".repeat(40);
const repository = "Example/Project";
const identity = { repository, expected };
const branch = "refs/heads/main";
const repo = { full_name: "example/project" };
const newRef = "0".repeat(40);

function run(event_name: string, ref = branch) {
  return { event_name, sha: expected, ref, repository };
}

function assertInvalid(context: unknown, payload: unknown) {
  const result = githubComparisonInput(context, payload);
  assert.ok("kind" in result);
  assert.equal(result.kind, "invalid-revision");
}

const fallback = {
  ...identity,
  comparison: { kind: "fallback", reason: "invalid-comparison-input" },
};
const prRef = "refs/pull/12/merge";
const pr = {
  number: 12,
  repository: repo,
  pull_request: {
    number: 12,
    merge_commit_sha: expected,
    base: { sha: base, repo },
    head: { sha: head, repo: { full_name: "fork/project" } },
  },
};
const pushed = {
  repository: repo,
  ref: branch,
  before: base,
  after: expected,
  created: false,
  deleted: false,
};
const queueRef = "refs/heads/gh-readonly-queue/main/pr-12-fixture";
const queued = {
  repository: repo,
  action: "checks_requested",
  merge_group: { head_ref: queueRef, head_sha: expected, base_sha: base },
};

test("a fork PR identifies the tested merge, the target repository and both proposed parents", () => {
  const context = run("pull_request", prRef);
  for (const merge_commit_sha of [expected, null, undefined]) {
    assert.deepEqual(
      githubComparisonInput(context, {
        ...pr,
        pull_request: { ...pr.pull_request, merge_commit_sha },
      }),
      { ...identity, comparison: { kind: "integration", base, head } },
    );
  }
  assert.deepEqual(githubComparisonInput(context, {}), {
    ...identity,
    comparison: { kind: "integration", base: undefined, head: undefined },
  });
  for (const sha of [42, "refs/heads/main", "0".repeat(40), "b".repeat(64)]) {
    assert.deepEqual(
      githubComparisonInput(context, {
        ...pr,
        pull_request: { ...pr.pull_request, base: { sha } },
      }),
      {
        ...identity,
        comparison: { kind: "integration", base: undefined, head },
      },
    );
  }
});

test("a contradicted PR identity cannot become a full-validation candidate", () => {
  const context = run("pull_request", prRef);
  for (const ref of ["refs/pull/12/head", "refs/pull/13/merge", branch]) {
    assertInvalid({ ...context, ref }, pr);
  }
  for (const number of ["12", 13, null])
    assertInvalid(context, { ...pr, number });
  for (const patch of [
    { number: 13 },
    { merged: true },
    { merged: "false" },
    { merge_commit_sha: head },
    { merge_commit_sha: 42 },
    { base: { sha: base, repo: { full_name: "another/repo" } } },
  ]) {
    assertInvalid(context, {
      ...pr,
      pull_request: { ...pr.pull_request, ...patch },
    });
  }
  assertInvalid(run("pull_request_target", prRef), pr);
});

test("push uses the full before/after range and ignores the event's per-commit change list", () => {
  const commits = [{ id: head }, { id: expected, modified: ["a"] }];
  assert.deepEqual(
    githubComparisonInput(run("push"), { ...pushed, forced: true, commits }),
    {
      ...identity,
      comparison: { kind: "previous", before: base },
    },
  );
  for (const [ref, reason] of [
    [branch, "new-branch"],
    ["refs/tags/v1", "new-ref"],
  ] as const) {
    assert.deepEqual(
      githubComparisonInput(run("push", ref), {
        ...pushed,
        ref,
        created: true,
        before: newRef,
      }),
      { ...identity, comparison: { kind: "fallback", reason } },
    );
  }
  for (const before of [
    false,
    null,
    newRef,
    "HEAD",
    base.slice(0, 7),
    expected,
    "b".repeat(64),
  ]) {
    assert.deepEqual(
      githubComparisonInput(run("push"), { ...pushed, before }),
      fallback,
    );
  }
  assert.deepEqual(
    githubComparisonInput(run("push"), { ...pushed, created: "false" }),
    fallback,
  );
});

test("push requires an extant ref at the tested commit", () => {
  for (const head_commit of [null, { id: expected }]) {
    assert.deepEqual(
      githubComparisonInput(run("push"), { ...pushed, head_commit }),
      {
        ...identity,
        comparison: { kind: "previous", before: base },
      },
    );
  }
  for (const patch of [
    { ref: "refs/heads/other" },
    { after: head },
    { after: newRef },
    { after: head.slice(0, 7) },
    { deleted: undefined },
    { deleted: true },
    { head_commit: { id: head } },
    { head_commit: {} },
    { head_commit: 42 },
  ])
    assertInvalid(run("push"), { ...pushed, ...patch });
});

test("merge queue uses its head and base from checks_requested", () => {
  const context = run("merge_group", queueRef);
  assert.deepEqual(githubComparisonInput(context, queued), {
    ...identity,
    comparison: { kind: "group", before: base },
  });
  for (const base_sha of [undefined, false, expected, newRef]) {
    assert.deepEqual(
      githubComparisonInput(context, {
        ...queued,
        merge_group: { ...queued.merge_group, base_sha },
      }),
      fallback,
    );
  }
  assertInvalid(context, { ...queued, action: "destroyed" });
  for (const patch of [
    { head_ref: branch },
    { head_sha: base },
    { head_sha: undefined },
  ]) {
    assertInvalid(context, {
      ...queued,
      merge_group: { ...queued.merge_group, ...patch },
    });
  }
});

test("manual and scheduled runs use full validation at the trigger SHA", () => {
  const full = { ...identity, comparison: { kind: "full" } };
  assert.deepEqual(
    githubComparisonInput(run("schedule"), { schedule: "0 1 * * *" }),
    full,
  );
  assert.deepEqual(
    githubComparisonInput(run("schedule"), {
      repository: { ...repo, default_branch: "main" },
    }),
    full,
  );
  assertInvalid(run("schedule", "refs/tags/v1"), {});
  assertInvalid(run("schedule"), {
    repository: { ...repo, default_branch: "other" },
  });
  for (const [ref, short] of [
    [branch, "main"],
    ["refs/tags/test/v1", "test/v1"],
  ] as const) {
    const context = run("workflow_dispatch", ref);
    for (const value of [ref, short]) {
      assert.deepEqual(
        githubComparisonInput(context, {
          repository: repo,
          ref: value,
          inputs: { sha: head },
        }),
        full,
      );
    }
    assertInvalid(context, { repository: repo, ref: "other" });
  }
});

test("rejects missing, ambiguous or mismatched run and payload identities", () => {
  const context = run("push");
  for (const value of [null, [], 42]) {
    assertInvalid(value, pushed);
    assertInvalid(context, value);
  }
  for (const sha of [undefined, 5, newRef, "HEAD", `${expected}\n`]) {
    assertInvalid({ ...context, sha }, pushed);
  }
  for (const repository of [undefined, "project", "x/y/z", {}]) {
    assertInvalid({ ...context, repository }, pushed);
  }
  for (const repository of [undefined, {}, { full_name: "other/repo" }]) {
    assertInvalid(context, { ...pushed, repository });
  }
  for (const suffix of [
    "",
    ".hidden",
    "a..b",
    "a.lock/b",
    "a//b",
    "a@{1}",
    "a\\b",
    "a:b",
    "a\u0000b",
    "a\nb",
  ]) {
    const ref = `refs/heads/${suffix}`;
    assertInvalid({ ...context, ref }, { ...pushed, ref });
  }
  assertInvalid(run("unsupported"), pushed);
});

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { selectComparison } from "../src/core/comparison.ts";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import {
  planningContext,
  planningImpact,
  type PlanningContext,
} from "../src/core/planning/impact.ts";
import { configurationPath } from "../src/core/policy/load.ts";
import { resolvePolicy } from "../src/core/policy/resolve.ts";
import {
  type PolicyRun,
  verifyPolicyInputs,
} from "../src/core/policy/trust.ts";
import {
  objectId,
  type RevisionSelection,
  type TreeEntry,
} from "../src/core/revision.ts";
import { compareTrees } from "../src/core/tree-changes.ts";

const repository = "fixture/planning";
function digest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
function id(value: unknown) {
  const parsed = objectId(digest(value));
  assert.ok(parsed);
  return parsed;
}
function snapshot(commitName: string, files: Record<string, string>) {
  const revision = { repository, commit: id(commitName), tree: id(files) };
  const builder = new SnapshotBuilder();
  const entries: TreeEntry[] = [];
  for (const [path, content] of Object.entries(files)) {
    const bytes = Buffer.from(content);
    const oid = objectId(
      createHash("sha256")
        .update(`blob ${bytes.length}\0`)
        .update(bytes)
        .digest("hex"),
    );
    assert.ok(oid);
    builder.addBlob(path, "100644", bytes, oid);
    entries.push({ path, mode: "100644", type: "blob", oid });
  }
  const captured = builder.finish({ kind: "committed", revision });
  for (const item of captured.entries) {
    if (item.type === "directory") {
      const children = Object.entries(files).filter(([path]) =>
        path.startsWith(`${item.path}/`),
      );
      entries.push({
        path: item.path,
        type: "tree",
        mode: "040000",
        oid: id(children),
      });
    }
  }
  return {
    revision,
    discovery: discoverSnapshot(captured),
    config: loadConfiguration(captured),
    entries,
  };
}
type Fixture = ReturnType<typeof snapshot>;
const pin = snapshot("owner-pin", {});
function selection(before: Fixture, after: Fixture): RevisionSelection {
  return {
    kind: "compared",
    tested: after.revision,
    comparisons: [
      {
        purpose: "previous",
        before: before.revision,
        after: after.revision,
        changes: compareTrees(before.entries, after.entries),
      },
    ],
  };
}
function identify(
  candidate: Fixture,
  options: {
    pin?: Fixture;
    platform?: string;
    event?: PolicyRun["event"];
    invocation?: string;
    contracts?: readonly { capability: string }[];
  } = {},
) {
  const trusted = options.pin ?? pin;
  const run = {
    repository,
    invocation: options.invocation ?? candidate.revision.commit,
    event: options.event ?? "push",
    candidate: candidate.discovery.identity,
  };
  const policy = resolvePolicy(
    verifyPolicyInputs(
      run,
      {
        source: "host-authority",
        authority: "owner",
        revision: trusted.revision,
        run,
      },
      { candidate: candidate.config, trusted: trusted.config },
    ),
  );
  const context = planningContext(
    policy,
    options.platform ?? id("platform"),
    options.contracts ?? [],
    digest,
  );
  return { policy, context };
}

const mixed = {
  "script.sh": "#!/bin/sh\n",
  "README.md": "Before\n",
  "module.py": "pass\n",
};

test("selective planning retains exact changed paths, both endpoints and the original dependency assessment", () => {
  const before = snapshot("old", mixed);
  const after = snapshot("new", { ...mixed, "README.md": "After\n" });
  const { policy, context } = identify(after);
  const input = {
    kind: "hosted",
    selection: selection(before, after),
    discovery: after.discovery,
    history: [before.discovery],
    baselines: [identify(before).context],
  } as const;
  const impact = planningImpact(policy, input, context);
  assert.deepEqual(impact.changedPaths, ["README.md"]);
  assert.deepEqual(
    impact.targets
      .filter((row) => row.status === "affected")
      .map((row) => row.target.module),
    ["markdown.lint", "secrets.scan"],
  );
  assert.deepEqual(
    impact.targets.find((row) => row.target.module === "python.format")?.reason,
    { code: "disjoint-inputs" },
  );
  assert.equal(impact.comparisons[0]?.before.commit, before.revision.commit);
  const missing = planningImpact(policy, { ...input, baselines: [] }, context);
  assert.ok(missing.targets.every((row) => row.status === "affected"));
  const python = missing.targets.find(
    (row) => row.target.module === "python.format",
  );
  assert.equal(python?.reason.code, "planning-context-unavailable");
  assert.equal(python?.sourceImpact.status, "unaffected");
});

test("an empty comparison still observes changed trusted revision, platform and reviewed invocation contracts", () => {
  const before = snapshot("empty-parent", mixed);
  const after = snapshot("empty-tested", mixed);
  const current = identify(after);
  const input = {
    kind: "hosted",
    selection: selection(before, after),
    discovery: after.discovery,
    history: [before.discovery],
  } as const;
  for (const prior of [
    identify(before, { pin: snapshot("other-owner-approved-commit", {}) }),
    identify(before, { platform: id("previous-platform") }),
    identify(before, { contracts: [{ capability: "markdown.lint" }] }),
  ]) {
    const changed = planningImpact(
      current.policy,
      { ...input, baselines: [prior.context] },
      current.context,
    );
    assert.deepEqual(changed.changedPaths, []);
    assert.ok(changed.targets.every((target) => target.status === "affected"));
    assert.ok(
      changed.fallbacks.some(
        (reason) => reason.code === "planning-context-changed",
      ),
    );
  }
  const contracts = [{ capability: "markdown.lint" }];
  const reviewed = identify(after, { contracts });
  const verified = planningImpact(
    reviewed.policy,
    { ...input, baselines: [identify(before, { contracts }).context] },
    reviewed.context,
  );
  assert.deepEqual(
    verified.targets
      .filter((row) => row.status === "affected")
      .map((row) => row.target.module),
    ["markdown.lint", "secrets.scan"],
  );
  assert.equal(
    verified.targets.find((row) => row.target.module === "markdown.lint")
      ?.reason.code,
    "reviewed-inputs-unbounded",
  );
});

test("candidate policy edits and missing history widen impact; missing paths remain unavailable", () => {
  const before = snapshot("previous-policy", mixed);
  const after = snapshot("next-policy", {
    ...mixed,
    [configurationPath]:
      "version: 1\ndefaults: {python.format: {lineLength: 99}}",
  });
  const { policy, context } = identify(after);
  const input = {
    kind: "hosted",
    selection: selection(before, after),
    discovery: after.discovery,
    baselines: [identify(before).context],
    history: [before.discovery],
  } as const;
  const changed = planningImpact(policy, input, context);
  assert.ok(changed.targets.every((row) => row.status === "affected"));
  assert.ok(
    changed.fallbacks.some(
      (reason) => reason.code === "candidate-configuration-changed",
    ),
  );
  assert.notEqual(
    changed.context.policyDigest,
    changed.baselines[0]?.policyDigest,
  );
  assert.deepEqual(changed.changedPaths, [configurationPath]);
  for (const incomplete of [
    { ...input, history: [] },
    {
      ...input,
      history: [],
      baselines: [],
      selection: {
        kind: "fallback" as const,
        tested: after.revision,
        reason: "history-unavailable" as const,
      },
    },
    {
      ...input,
      history: [],
      baselines: [],
      selection: { kind: "full" as const, tested: after.revision },
    },
  ]) {
    const impact = planningImpact(policy, incomplete, context);
    assert.equal(impact.changedPaths, null);
    assert.ok(impact.targets.every((row) => row.status === "affected"));
    assert.deepEqual(impact.context, context);
  }
});

test("a PR needs contexts for all distinct range origins even on identical trees", () => {
  const [fork, base, head, merge] = ["fork", "base", "head", "merge"].map(
    (name) => snapshot(name, mixed),
  ) as [Fixture, Fixture, Fixture, Fixture];
  const options = { event: "pull_request" } as const;
  const { policy, context } = identify(merge, options);
  const ranges = {
    kind: "compared",
    tested: merge.revision,
    comparisons: [
      {
        purpose: "proposal",
        before: fork.revision,
        after: head.revision,
        changes: [],
      },
      {
        purpose: "from-base",
        before: base.revision,
        after: merge.revision,
        changes: [],
      },
      {
        purpose: "from-head",
        before: head.revision,
        after: merge.revision,
        changes: [],
      },
    ],
  } as const;
  const input = {
    kind: "hosted",
    selection: ranges,
    discovery: merge.discovery,
    history: [head.discovery, base.discovery, fork.discovery],
  } as const;
  const contexts = [fork, base, head].map(
    (endpoint) => identify(endpoint, options).context,
  );
  assert.ok(
    planningImpact(
      policy,
      { ...input, baselines: contexts.slice(1) },
      context,
    ).targets.every((row) => row.status === "affected"),
  );
  assert.deepEqual(
    planningImpact(policy, { ...input, baselines: contexts }, context)
      .targets.filter((row) => row.status === "affected")
      .map((row) => row.target.module),
    ["secrets.scan"],
  );
  const untrusted = identify(merge, { ...options, pin: head });
  assert.throws(
    () => planningImpact(untrusted.policy, input, untrusted.context),
    /Proposed head/,
  );
});

test("the planner rejects stale contexts, mismatched discovery, invalid identities and conflicting ranges", () => {
  const before = snapshot("earlier", mixed);
  const after = snapshot("later", mixed);
  const current = identify(after);
  const prior = identify(before);
  const input = {
    kind: "hosted",
    selection: selection(before, after),
    discovery: after.discovery,
    history: [before.discovery],
    baselines: [prior.context],
  } as const;
  for (const inconsistent of [
    { ...input, discovery: before.discovery },
    { ...input, history: [after.discovery] },
    { ...input, baselines: [{ ...prior.context } as PlanningContext] },
    { ...input, baselines: [current.context] },
    { ...input, baselines: [prior.context, prior.context] },
    {
      ...input,
      selection: { kind: "invalid-revision" as const, reason: "test" },
    },
    {
      ...input,
      selection: {
        kind: "compared" as const,
        tested: after.revision,
        comparisons: [
          {
            purpose: "group" as const,
            before: before.revision,
            after: after.revision,
            changes: [],
          },
        ],
      },
    },
  ])
    assert.throws(() =>
      planningImpact(current.policy, inconsistent, current.context),
    );
  assert.throws(() => planningImpact(current.policy, input, prior.context));
  for (const selection of [
    { kind: "fallback", tested: after.revision, reason: "no-merge-base" },
    { kind: "fallback", tested: after.revision, reason: "private-test-text" },
    { kind: "other", tested: after.revision },
    { kind: "full", tested: after.revision, comparisons: [] },
  ]) {
    assert.throws(
      () =>
        planningImpact(
          current.policy,
          {
            ...input,
            history: [],
            baselines: [],
            selection: selection as unknown as RevisionSelection,
          },
          current.context,
        ),
      /comparison mode|fallback reason/,
    );
  }
  assert.throws(() =>
    planningImpact(
      current.policy,
      { kind: "local", discovery: after.discovery },
      current.context,
    ),
  );
});

test("verified leaf comparisons reject incomplete or invalid deltas even beneath changing directory trees", () => {
  const before = snapshot("old-directory", {
    "service/tool.sh": "#!/bin/bash\n",
    "service/legacy.py": "old",
  });
  const after = snapshot("new-directory", {
    "service/tool.sh": "#!/bin/bash\n# updated",
    "service/legacy.py": "new",
  });
  const { policy, context } = identify(after);
  const selected = selection(before, after);
  assert.equal(selected.kind, "compared");
  const [range] = selected.comparisons;
  assert.ok(range);
  const input = {
    kind: "hosted",
    selection: selected,
    discovery: after.discovery,
    history: [before.discovery],
    baselines: [identify(before).context],
  } as const;
  const verified = planningImpact(policy, input, context);
  assert.match(verified.comparisons[0]?.changesDigest ?? "", /^[0-9a-f]{64}$/);
  assert.deepEqual(
    planningImpact(
      policy,
      {
        ...input,
        selection: {
          ...selected,
          comparisons: [
            {
              ...range,
              before: { commit: range.before.commit, tree: range.before.tree },
              changes: range.changes.toReversed(),
            },
          ],
        },
      },
      context,
    ),
    verified,
  );
  assert.deepEqual(verified.changedPaths, [
    "service/legacy.py",
    "service/tool.sh",
  ]);
  const files = range.changes.filter(
    (c) => "after" in c && c.after.type === "blob",
  );
  const directory = range.changes.filter(
    (c) => "after" in c && c.after.type === "tree",
  );
  assert.equal(directory.length, 1);
  const first = files[0];
  assert.ok(first && first.kind === "modified");
  for (const changes of [
    directory,
    [first, ...directory],
    [...range.changes, first],
    range.changes.map((change) =>
      change === first
        ? { ...first, after: { ...first.after, oid: id("wrong-blob") } }
        : change,
    ),
    [...directory, ...files, { ...first, kind: "renamed" as const }],
  ]) {
    assert.throws(
      () =>
        planningImpact(
          policy,
          {
            ...input,
            selection: { ...selected, comparisons: [{ ...range, changes }] },
          },
          context,
        ),
      /Comparison disagrees/,
    );
  }
  assert.throws(
    () =>
      planningImpact(
        policy,
        { ...input, discovery: { ...after.discovery } },
        context,
      ),
    /captured inventory/,
  );
  assert.ok(Object.isFrozen(after.discovery.files[0]?.findings));
});

test("PR fallback carries verified parent identities through missing ancestry and enforces the policy boundary", async () => {
  const head = snapshot("proposal-without-history", mixed);
  const merge = snapshot("pr-fallback", mixed);
  const base = snapshot("pr-base", {});
  const reader = {
    checkedOut: async () => merge.revision,
    parents: async () => [base.revision.commit, head.revision.commit],
    resolve: async () => undefined,
    mergeBases: async () => [],
    compare: async () => [],
  };
  const selected = await selectComparison(reader, {
    repository,
    expected: merge.revision.commit,
    comparison: {
      kind: "integration",
      base: base.revision.commit,
      head: undefined,
    },
  });
  assert.equal(selected.kind, "fallback");
  const request = {
    kind: "hosted",
    discovery: merge.discovery,
    selection: selected,
  } as const;
  const good = identify(merge, { event: "pull_request" });
  const planned = planningImpact(good.policy, request, good.context);
  assert.deepEqual(planned.pullRequestParents, {
    base: base.revision.commit,
    head: head.revision.commit,
  });
  assert.equal(planned.changedPaths, null);
  const unsafe = identify(merge, { event: "pull_request", pin: head });
  assert.throws(
    () => planningImpact(unsafe.policy, request, unsafe.context),
    /Proposed head/,
  );
  assert.throws(
    () =>
      planningImpact(
        good.policy,
        { ...request, selection: { kind: "full", tested: merge.revision } },
        good.context,
      ),
    /merge parents/,
  );
});

test("shell format impact follows EditorConfig changes, new rename destinations and deletions", () => {
  const source = "#!/bin/sh\necho ok\n";
  const before = snapshot("shell-before", {
    "src/.editorconfig": "[*]\nindent_style = tab\n",
    "src/old.sh": source,
    "src/removed.sh": "#!/bin/sh\nexit 0\n",
    "src/unchanged.sh": source,
    "elsewhere.sh": source,
  });
  const after = snapshot("shell-after", {
    "src/.editorconfig": "[*]\nindent_style = space\n",
    "src/new.sh": source,
    "src/unchanged.sh": source,
    "elsewhere.sh": source,
  });
  const { policy, context } = identify(after);
  const impact = planningImpact(
    policy,
    {
      kind: "hosted",
      selection: selection(before, after),
      discovery: after.discovery,
      history: [before.discovery],
      baselines: [identify(before).context],
    },
    context,
  );
  const format = impact.targets.filter(
    (row) => row.target.module === "shell.format",
  );
  assert.deepEqual(
    Object.fromEntries(
      format.map((row) => [row.target.scope.path, row.status]),
    ),
    {
      "src/new.sh": "affected",
      "src/unchanged.sh": "affected",
      "elsewhere.sh": "affected",
    },
  );
  assert.ok(
    impact.changedPaths?.includes("src/old.sh") &&
      impact.changedPaths.includes("src/removed.sh"),
  );
});

test("a changed nested EditorConfig affects the unchanged shell source below it", () => {
  const files = {
    "src/.editorconfig": "[*]\nindent_style = tab\n",
    "src/s.sh": "#!/bin/sh\ntrue\n",
    "outside.sh": "#!/bin/sh\ntrue\n",
  };
  const before = snapshot("ec-before", files);
  const after = snapshot("ec-after", {
    ...files,
    "src/.editorconfig": "[*]\nindent_size = 2\n",
  });
  const { policy, context } = identify(after);
  const impact = planningImpact(
    policy,
    {
      kind: "hosted",
      selection: selection(before, after),
      discovery: after.discovery,
      history: [before.discovery],
      baselines: [identify(before).context],
    },
    context,
  );
  const rows = impact.targets.filter((r) => r.target.module === "shell.format");
  assert.deepEqual(
    Object.fromEntries(rows.map((r) => [r.target.scope.path, r.status])),
    { "src/s.sh": "affected", "outside.sh": "unaffected" },
  );
});

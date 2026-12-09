import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { GitRepository } from "../src/adapters/git.ts";
import { assessRepositoryImpact } from "../src/adapters/impact.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { selectComparison } from "../src/core/comparison.ts";
import { assessImpact } from "../src/core/impact.ts";
import { policyCoverage } from "../src/core/policy/coverage.ts";
import { configurationPath } from "../src/core/policy/load.ts";
import { assessGrant, resolvePolicy } from "../src/core/policy/resolve.ts";
import { verifyPolicyInputs } from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";
import { makeRepository } from "./repository-fixture.ts";

test("zero configuration retains ordinary affected and unaffected scopes alongside unknown inputs", () => {
  const id = objectId("a".repeat(40));
  const priorCommit = objectId("b".repeat(40));
  assert.ok(id && priorCommit);
  const tested = { commit: id, tree: id, repository: "fixture/empty-policy" };
  const before = { ...tested, commit: priorCommit };
  const source = { kind: "committed", revision: tested } as const;
  const builder = new SnapshotBuilder();
  builder.addBlob("tool.sh", "100644", Buffer.from("#!/bin/bash\n"));
  builder.addBlob("unknown.xyz", "100644", Buffer.from("unclassified\n"));
  const snapshot = builder.finish(source);
  const read = loadConfiguration(snapshot);
  const run = {
    event: "push",
    repository: tested.repository,
    invocation: "push-1",
    candidate: snapshot.identity,
  } as const;
  const evidence = {
    source: "host-authority",
    authority: "fixture-owner",
    run,
    revision: tested,
  };
  const policy = resolvePolicy(
    verifyPolicyInputs(run, evidence, { candidate: read, trusted: read }),
  );
  const found = discoverSnapshot(snapshot);
  const impact = assessImpact(
    {
      kind: "compared",
      tested,
      comparisons: [
        { purpose: "previous", before, after: tested, changes: [] },
      ],
    },
    found,
    [{ ...found, identity: { kind: "committed", revision: before } }],
  );
  const joined = policyCoverage(policy, impact);
  assert.deepEqual(
    [policy.candidateStatus, policy.trustedStatus],
    ["absent", "absent"],
  );
  assert.deepEqual(joined.requirements, []);
  assert.ok(
    impact.targets.some(
      (t) => t.target.module === "shell.lint" && t.status === "unaffected",
    ),
  );
  assert.ok(
    impact.targets.some(
      (t) => t.target.module === "secrets.scan" && t.status === "affected",
    ),
  );
  assert.ok(
    impact.unresolved.some((r) =>
      r.gaps.some(
        (g) => g.path === "unknown.xyz" && g.code === "unknown-input",
      ),
    ),
  );
});

test("a policy proposal, selected history and candidate gaps retain independent identities and authority", async (t) => {
  const { root, git } = await makeRepository(t);
  const repository = "fixture/project";
  await mkdir(join(root, ".github"));
  await writeFile(join(root, "notes.md"), "Always present\n");
  await writeFile(join(root, "opaque.xyz"), "unknown type\n");
  await writeFile(join(root, "module.rs"), "fn main() {}\n");
  const baseline = `version: 1
defaults:
  python.lint: {requirement: required}
projects:
  - root: absent
    capabilities:
      markdown.lint: {requirement: required}
`;
  await writeFile(join(root, configurationPath), baseline);
  git(["add", "-A"]);
  git(["commit", "-qm", "trusted policy fixture"]);
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  async function current() {
    const revision = await repo.checkedOut();
    assert.ok(revision);
    return { ...revision, repository };
  }
  const pinned = await current();
  const read = async (revision: typeof pinned) =>
    loadConfiguration(await repo.snapshot({ kind: "committed", revision }));
  const trusted = await read(pinned);
  await writeFile(
    join(root, configurationPath),
    `version: 1
defaults:
  markdown.lint: {requirement: required}
  python.lint: {requirement: advisory}
hints: [{path: dev-stack.yml, capability: compose.validate}]
grants: [{capability: python.lint, project: ., operation: network, target: metadata}]
`,
  );
  git(["add", "--", configurationPath]);
  git(["commit", "-qm", "proposed policy fixture"]);
  const tested = await current();
  const candidate = await read(tested);
  const run = {
    event: "push",
    repository,
    invocation: "push/1",
    candidate: { kind: "committed", revision: tested },
  } as const;
  const evidence = {
    source: "host-authority",
    authority: "fixture-owner",
    revision: pinned,
    run,
  };
  const policy = resolvePolicy(
    verifyPolicyInputs(run, evidence, { candidate, trusted }),
  );
  const selection = await selectComparison(repo, {
    repository,
    expected: tested.commit,
    comparison: { kind: "previous", before: pinned.commit },
  });
  const compared = await assessRepositoryImpact(repo, selection);
  const joined = policyCoverage(policy, compared);
  assert.deepEqual(joined.impact.comparisons, [
    {
      purpose: "previous",
      before: { commit: pinned.commit, tree: pinned.tree },
      after: { commit: tested.commit, tree: tested.tree },
    },
  ]);
  assert.ok(
    joined.impact.unresolved.some((r) => r.revision.commit === pinned.commit),
  );
  assert.deepEqual(
    joined.requirements.map((r) => [
      r.capability,
      r.source.kind,
      r.source.root,
      r.evidence,
    ]),
    [
      ["python.lint", "trusted", null, "no-candidate-target"],
      ["markdown.lint", "trusted", "absent", "no-candidate-target"],
      ["markdown.lint", "candidate", null, "candidate-target-present"],
    ],
  );
  assert.equal(joined.hints[0]?.evidence, "requires-discovery-review");
  assert.equal(
    joined.policy.enforcement,
    "reviewed-validator-contract-unavailable",
  );
  const grant = {
    capability: "python.lint",
    project: "",
    operation: "network",
    target: "metadata",
  } as const;
  assert.equal(assessGrant(policy, grant).standing, null);
  const fallback = await assessRepositoryImpact(repo, {
    kind: "fallback",
    reason: "history-unavailable",
    tested,
  });
  const full = policyCoverage(policy, fallback);
  assert.equal(full.policy, policy);
  assert.equal(full.impact, fallback);
  assert.ok(full.impact.targets.every((t) => t.status === "affected"));
  for (const code of ["unknown-input", "unsupported-capability"])
    assert.ok(
      full.impact.unresolved.some((r) => r.gaps.some((g) => g.code === code)),
    );
  assert.deepEqual(full.requirements, joined.requirements);
  assert.equal(assessGrant(full.policy, grant).standing, null);
  for (const mismatch of [
    { ...compared, registryVersion: 0 },
    { ...compared, tested: pinned },
    { ...compared, tested: { ...tested, repository: "foreign/repository" } },
    {
      ...compared,
      comparisons: compared.comparisons.map((c) => ({
        ...c,
        purpose: "group" as const,
      })),
    },
  ])
    assert.throws(() => policyCoverage(policy, mismatch), /different inputs/);
  // Simulate a later authenticated selection after owner acceptance.
  const nextRun = {
    ...run,
    event: "workflow_dispatch" as const,
    invocation: "dispatch/2",
  };
  const promoted = resolvePolicy(
    verifyPolicyInputs(
      nextRun,
      { ...evidence, run: nextRun, revision: tested },
      { candidate, trusted: await read(tested) },
    ),
  );
  assert.ok(assessGrant(promoted, grant).standing);
  assert.equal(
    assessGrant(promoted, grant).enforcement,
    "reviewed-validator-contract-unavailable",
  );
});

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { GitRepository } from "../src/adapters/git.ts";
import { githubComparisonInput } from "../src/adapters/github.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { planRepositoryValidation } from "../src/adapters/planning.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { selectComparison } from "../src/core/comparison.ts";
import type { InvocationEvidence } from "../src/core/planning/authority.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import type { PolicyRun } from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";
import { makeRepository } from "./repository-fixture.ts";

const repository = "owner/sample";
const platform = "1".repeat(40);
function snapshot(
  commitDigit = "2",
  files: Record<string, string> = {
    "a.md": "text\n",
    "nested/a.md": "text\n",
    "new.xyz": "text\n",
    "sample.py": "text\n",
  },
) {
  const commit = objectId(commitDigit.repeat(40));
  const tree = objectId("3".repeat(40));
  assert.ok(commit && tree);
  const revision = { repository, commit, tree };
  const builder = new SnapshotBuilder();
  for (const [path, content] of Object.entries(files))
    builder.addBlob(path, "100644", Buffer.from(content));
  const candidate = builder.finish({ kind: "committed", revision });
  const run: PolicyRun = {
    repository,
    invocation: "test/1",
    event: "push",
    candidate: candidate.identity,
  };
  const provenance = {
    source: "host-authority",
    authority: "owner",
    revision,
    run,
  };
  const capture = loadConfiguration(candidate);
  return {
    run,
    provenance,
    inputs: {
      provenance,
      candidate: capture,
      trusted: capture,
      impact: {
        kind: "hosted",
        discovery: discoverSnapshot(candidate),
        selection: { kind: "full", tested: revision },
      } as const,
    },
  };
}

test("canonical plan and exact task identities reconcile to the full planning record", () => {
  const { run, inputs } = snapshot();
  const create = () => buildValidationPlan(run, platform, inputs, planDigest);
  const outcome = create();
  assert.equal(outcome.status, "planned");
  assert.deepEqual(outcome, create());
  const { id, tasks, ...body } = outcome.plan;
  assert.equal(
    id,
    planDigest([
      "validation-plan-v1",
      { ...body, tasks: tasks.map(({ id: _id, ...task }) => task) },
    ]),
  );
  assert.deepEqual(
    tasks.map((t) => t.id),
    tasks.map((_, ordinal) => `task-v1/${id}/${ordinal}`),
  );
  assert.deepEqual(
    new Set(tasks.map((t) => body.partitions[t.partition]?.capability)),
    new Set(["markdown.lint", "python.lint", "python.format"]),
  );
  assert.ok(
    tasks.every(
      (t) =>
        t.requirement === "required" &&
        t.invocation.readiness === "unavailable",
    ),
  );
  assert.ok(
    body.coverage.gaps.some((g) =>
      g.observations.some((o) => o.disposition === "unknown-input"),
    ),
  );
  assert.equal(outcome.scanner.requirement, "required");
  assert.deepEqual(outcome.scanner, body.scanner);
  const otherPlatform = buildValidationPlan(
    run,
    "f".repeat(40),
    inputs,
    planDigest,
  );
  assert.equal(otherPlatform.status, "planned");
  assert.notEqual(otherPlatform.plan.id, id);
  assert.notEqual(otherPlatform.plan.tasks[0]?.id, tasks[0]?.id);
  const otherRun = { ...run, invocation: "test/2" };
  const retried = buildValidationPlan(
    otherRun,
    platform,
    { ...inputs, provenance: { ...inputs.provenance, run: otherRun } },
    planDigest,
  );
  assert.equal(retried.status, "planned");
  assert.notEqual(retried.plan.id, id);
  assert.notEqual(retried.scanner.id, outcome.scanner.id);
  const persisted = JSON.stringify(outcome.plan);
  inputs.impact.selection.tested.repository = "another/repo";
  assert.equal(JSON.stringify(outcome.plan), persisted);
  assert.ok(Object.isFrozen(outcome.plan.partitions));
});

function reviewedFile(
  run: PolicyRun,
  capability: string,
  path: string,
): InvocationEvidence {
  return {
    platform,
    run,
    registryVersion: 1,
    contracts: [
      {
        id: "fixture",
        capability,
        scope: { kind: "file", path },
        sources: [path],
        contextInputs: [],
        selection: "exact-sources",
        toolDigest: "a".repeat(64),
        runtimeDigest: "b".repeat(64),
        operations: [],
      },
    ],
    conditions: [
      {
        contract: "fixture",
        established: [
          "verified-tool",
          "verified-runtime",
          "read-only-inputs",
          "scope-and-context",
          "network-boundary",
          "credential-boundary",
          "native-configuration",
          "findings-threshold",
          "data-only",
        ],
      },
    ],
  };
}

test("reviewed fixtures change the work and plan identity without changing the independent expectation", () => {
  const { run, inputs } = snapshot();
  const base = buildValidationPlan(run, platform, inputs, planDigest);
  assert.equal(base.status, "planned");
  const invocations = reviewedFile(run, "markdown.lint", "a.md");
  const plan = buildValidationPlan(
    run,
    platform,
    { ...inputs, invocations },
    planDigest,
  );
  assert.equal(plan.status, "planned");
  assert.deepEqual(plan.scanner, base.scanner);
  assert.notEqual(plan.plan.id, base.plan.id);
  assert.equal(
    plan.plan.tasks.filter((t) => t.invocation.readiness === "ready").length,
    1,
  );
  const unavailable = buildValidationPlan(
    run,
    platform,
    { ...inputs, invocations: { ...invocations, conditions: [] } },
    planDigest,
  );
  assert.equal(unavailable.status, "planned");
  assert.notEqual(unavailable.plan.id, plan.plan.id);
  assert.ok(
    unavailable.plan.tasks.every(
      (t) => t.invocation.readiness === "unavailable",
    ),
  );
  const [contract] = invocations.contracts;
  assert.ok(contract);
  const fallback = buildValidationPlan(
    run,
    platform,
    {
      ...inputs,
      impact: {
        ...inputs.impact,
        selection: {
          kind: "fallback",
          tested: inputs.impact.selection.tested,
          reason: "new-branch",
        },
      },
      invocations: {
        ...invocations,
        contracts: [
          {
            ...contract,
            operations: [
              {
                capability: contract.capability,
                project: "",
                operation: "project-code",
                target: "fixture-plugin",
              },
            ],
          },
        ],
      },
    },
    planDigest,
  );
  assert.equal(fallback.status, "planned");
  const denied = fallback.plan.tasks.find(
    (task) => task.invocation.contract === contract.id,
  );
  assert.equal(denied?.invocation.readiness, "not-authorised");
  assert.equal(denied.requirement, "required");
  assert.deepEqual(fallback.scanner, plan.scanner);
});

function formatterComparison() {
  const files = {
    ".github/ci-workflows.yml": `version: 1
defaults:
  python.format: {requirement: required, adoption: changed, exclusions: [legacy.py]}
  markdown.lint: {requirement: required}
  shell.format: {requirement: advisory, adoption: changed}
`,
    "sample.py": "x = 1\n",
    "legacy.py": "x=1\n",
    "readme.md": "# Title\n",
    "script.sh": "#!/bin/bash\n",
  };
  const base = snapshot("4", files);
  const head = snapshot("5", files);
  const baseline = buildValidationPlan(
    base.run,
    platform,
    base.inputs,
    planDigest,
  );
  assert.equal(baseline.status, "planned");
  const run = { ...head.run, invocation: "test/2" };
  const inputs = {
    ...head.inputs,
    trusted: base.inputs.trusted,
    provenance: { ...base.provenance, run },
    impact: {
      ...head.inputs.impact,
      baselines: [baseline.plan.impact.context],
      history: [base.inputs.impact.discovery],
      selection: {
        kind: "compared",
        tested: head.provenance.revision,
        comparisons: [
          {
            purpose: "previous",
            before: base.provenance.revision,
            after: head.provenance.revision,
            changes: [],
          },
        ],
      } as const,
    },
  };
  return { run, inputs };
}

test("an empty comparison omits execution and independently accounts for required capability support", () => {
  const { run, inputs } = formatterComparison();
  const outcome = buildValidationPlan(run, platform, inputs, planDigest);
  assert.equal(outcome.status, "planned");
  const { plan } = outcome;
  assert.deepEqual(plan.impact.changedPaths, []);
  assert.deepEqual(plan.tasks, []);
  assert.deepEqual(
    plan.coverage.unavailableSupport.map(({ partition, invocation }) => {
      const p = plan.partitions[partition];
      return [p?.capability, p?.disposition, p?.sources, invocation.reasons];
    }),
    [
      [
        "markdown.lint",
        "unaffected",
        ["readme.md"],
        ["no-reviewed-invocation"],
      ],
      [
        "python.format",
        "adoption-unchanged",
        ["sample.py"],
        ["no-reviewed-invocation"],
      ],
    ],
  );
  assert.ok(
    plan.partitions.some(
      (p) =>
        p.sources.includes("legacy.py") &&
        p.disposition === "excluded" &&
        !p.requiresSupport,
    ),
  );
  assert.ok(
    plan.partitions.some(
      (p) =>
        p.capability === "shell.format" &&
        p.settings.requirement === "advisory" &&
        !p.requiresSupport,
    ),
  );
  assert.equal(outcome.scanner.requirement, "required");
});

test("reviewed changed-only formatting needs no task for a verified empty change set", () => {
  const { run, inputs } = formatterComparison();
  const invocations = reviewedFile(run, "python.format", "sample.py");
  const supported = buildValidationPlan(
    run,
    platform,
    { ...inputs, invocations },
    planDigest,
  );
  assert.equal(supported.status, "planned");
  const isFormat = (row: { partition: number }) =>
    supported.plan.partitions[row.partition]?.capability === "python.format";
  assert.ok(!supported.plan.tasks.some(isFormat));
  assert.ok(!supported.plan.coverage.unavailableSupport.some(isFormat));
  assert.ok(
    supported.plan.partitions.some(
      (p) =>
        p.capability === "python.format" &&
        p.disposition === "adoption-unchanged" &&
        p.requiresSupport,
    ),
  );
});

test("missing history retains required unavailable formatter scope", () => {
  const { run, inputs } = formatterComparison();
  const missing = buildValidationPlan(
    run,
    platform,
    { ...inputs, impact: { ...inputs.impact, history: [] } },
    planDigest,
  );
  assert.equal(missing.status, "planned");
  assert.equal(missing.plan.impact.changedPaths, null);
  assert.ok(
    missing.plan.partitions.some(
      (p) =>
        p.capability === "python.format" &&
        p.settings.requirement === "required" &&
        p.disposition === "adoption-unavailable",
    ),
  );
  assert.ok(
    !missing.plan.tasks.some(
      (t) =>
        missing.plan.partitions[t.partition]?.capability === "python.format",
    ),
  );
  assert.equal(missing.scanner.requirement, "required");
});

test("failures retain the independent scanner obligation with bounded diagnostics and no expected-work list", async () => {
  const { run, inputs } = snapshot();
  const expected = buildValidationPlan(
    run,
    platform,
    inputs,
    planDigest,
  ).scanner;
  const invalid = {
    ...inputs.candidate,
    status: "invalid",
    reason: "private-source-text",
  } as const;
  for (const bad of [
    { ...inputs, provenance: {} },
    { ...inputs, candidate: invalid },
    { ...inputs, trusted: { ...inputs.trusted } },
    {
      ...inputs,
      impact: {
        ...inputs.impact,
        discovery: {
          ...inputs.impact.discovery,
          identity: { kind: "staged", digest: "0".repeat(64) } as const,
        },
      },
    },
    {
      ...inputs,
      invocations: {
        run: { ...run, invocation: "different" },
        platform,
        registryVersion: 1,
        contracts: [],
        conditions: [],
      },
    },
  ]) {
    const outcome = buildValidationPlan(run, platform, bad, planDigest);
    assert.equal(outcome.status, "planning-failed");
    assert.deepEqual(outcome.scanner, expected);
    assert.equal("plan" in outcome, false);
    assert.ok(!JSON.stringify(outcome).includes("private-source-text"));
  }
  const noRead = {
    snapshot: async () => {
      throw new Error("private-source-text");
    },
  };
  const failed = await planRepositoryValidation(
    noRead,
    { run, platform, provenance: inputs.provenance },
    { kind: "hosted", selection: inputs.impact.selection },
  );
  assert.equal(failed.status, "planning-failed");
  assert.equal(failed.reason, "input-acquisition");
  assert.deepEqual(failed.scanner, expected);
  const unidentified = buildValidationPlan(
    { ...run, invocation: "" },
    platform,
    inputs,
    planDigest,
  );
  assert.equal(unidentified.status, "planning-failed");
  assert.equal(unidentified.scanner.requirement, "required");
  assert.equal(unidentified.scanner.binding, null);
  assert.equal(unidentified.scanner.id, null);
});

test("canonical bytes distinguish structure, preserve path characters and reject lossy encodings", () => {
  const ordered = '{"a":["é\\n",1,true,null],"z":0}';
  assert.equal(
    planDigest({ z: 0, a: ["é\n", 1, true, null] }),
    createHash("sha256").update(ordered).digest("hex"),
  );
  assert.notEqual(planDigest(["a,b", "c"]), planDigest(["a", "b,c"]));
  for (const input of [
    undefined,
    NaN,
    Infinity,
    0.5,
    -0,
    new Map(),
    [undefined],
    "\ud800",
    Array(1),
    { ignored: undefined },
    { [Symbol("extra")]: true },
    Object.assign([], { extra: true }),
    "x".repeat(32 * 1024 * 1024 + 1),
  ])
    assert.throws(() => planDigest(input));
});

test("real checkout supplies hosted, staged and working-tree plans and reuses identified captures", async (t) => {
  const { root, git } = await makeRepository(t);
  await writeFile(join(root, "readme.md"), "original\n");
  await mkdir(join(root, ".github"));
  await writeFile(
    join(root, ".github", "ci-workflows.yml"),
    "version: 1\ndefaults:\n  markdown.lint: {requirement: required}\n",
  );
  git(["add", "readme.md", ".github/ci-workflows.yml"]);
  git(["commit", "-qm", "base"]);
  const reader = await GitRepository.open(root);
  t.after(() => reader.close());
  const base = await reader.checkedOut();
  assert.ok(base);
  const pin = { ...base, repository };
  const baseRun: PolicyRun = {
    event: "push",
    repository,
    invocation: "host/1",
    candidate: { kind: "committed", revision: pin },
  };
  const request = (run: PolicyRun) => ({
    run,
    platform,
    provenance: {
      run,
      source:
        run.candidate.kind === "committed" ? "host-authority" : "operator-pin",
      authority: "owner",
      revision: pin,
    },
  });
  const reads: string[] = [];
  const counted: Pick<GitRepository, "snapshot"> = {
    snapshot(source, limits) {
      reads.push(
        source.kind === "committed" ? source.revision.commit : source.kind,
      );
      return reader.snapshot(source, limits);
    },
  };
  const initial = await planRepositoryValidation(counted, request(baseRun), {
    kind: "hosted",
    selection: { kind: "full", tested: pin },
  });
  assert.equal(initial.status, "planned");
  assert.deepEqual(reads, [base.commit]);
  git(["commit", "--allow-empty", "-qm", "empty comparison"]);
  const head = await reader.checkedOut();
  assert.ok(head);
  const committed = {
    kind: "committed",
    revision: { ...head, repository },
  } as const;
  const run = { ...baseRun, invocation: "host/2", candidate: committed };
  const ref = "refs/heads/main";
  const selection = await selectComparison(
    reader,
    githubComparisonInput(
      { event_name: "push", repository, ref, sha: head.commit },
      {
        repository: { full_name: repository },
        ref,
        after: head.commit,
        before: base.commit,
        created: false,
        deleted: false,
      },
    ),
  );
  reads.length = 0;
  const compared = await planRepositoryValidation(counted, request(run), {
    kind: "hosted",
    selection,
    baselines: [initial.plan.impact.context],
  });
  assert.equal(compared.status, "planned");
  assert.deepEqual(reads, [head.commit, base.commit]);
  assert.equal(compared.plan.impact.comparisonMode, "compared");
  assert.equal(compared.plan.tasks.length, 0);
  assert.equal(compared.plan.coverage.unavailableSupport.length, 1);
  assert.equal(
    compared.plan.coverage.unavailableSupport[0]?.invocation.readiness,
    "unavailable",
  );
  assert.equal(compared.plan.partitions[0]?.disposition, "unaffected");
  assert.ok(compared.scanner.id);
  for (const event of [
    "merge_group",
    "workflow_dispatch",
    "schedule",
  ] as const) {
    const payload =
      event === "merge_group"
        ? {
            action: "checks_requested",
            merge_group: {
              head_ref: ref,
              head_sha: head.commit,
              base_sha: base.commit,
            },
          }
        : {};
    const selected = await selectComparison(
      reader,
      githubComparisonInput(
        { event_name: event, repository, ref, sha: head.commit },
        {
          ...payload,
          repository: { full_name: repository, default_branch: "main" },
        },
      ),
    );
    const hosted = await planRepositoryValidation(
      counted,
      request({ ...run, event, invocation: event }),
      { kind: "hosted", selection: selected },
    );
    assert.equal(hosted.status, "planned");
    assert.equal(
      hosted.plan.impact.comparisonMode,
      event === "merge_group" ? "compared" : "full",
    );
    assert.ok(hosted.plan.tasks.length > 0);
  }
  await writeFile(join(root, "staged.py"), "x = 1\n");
  git(["add", "staged.py"]);
  await writeFile(join(root, "unstaged.sh"), "#!/bin/bash\n");
  const localIds = new Set<string>();
  for (const event of ["staged", "working-tree"] as const) {
    const snapshot = await reader.snapshot({ kind: event });
    const local = await planRepositoryValidation(
      counted,
      request({
        event,
        repository,
        invocation: "local",
        candidate: snapshot.identity,
      }),
      { kind: "local", snapshot },
    );
    assert.equal(local.status, "planned");
    assert.deepEqual(local.plan.binding.run.candidate, snapshot.identity);
    assert.equal(local.plan.impact.comparisonMode, "full");
    assert.deepEqual(local.plan.impact.comparisons, []);
    assert.equal(local.plan.impact.changedPaths, null);
    assert.equal(
      local.plan.partitions.some((p) => p.sources.includes("unstaged.sh")),
      event === "working-tree",
    );
    localIds.add(local.plan.id);
    const wrong = await planRepositoryValidation(counted, request(run), {
      kind: "local",
      snapshot,
    });
    assert.equal(wrong.status, "planning-failed");
  }
  assert.equal(localIds.size, 2);
});

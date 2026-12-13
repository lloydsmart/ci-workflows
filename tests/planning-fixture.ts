import assert from "node:assert/strict";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import type { InvocationEvidence } from "../src/core/planning/authority.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import type { PolicyRun } from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";

export const repository = "owner/sample";
export const platform = "1".repeat(40);
export function snapshot(
  commitDigit = "2",
  files: Record<string, string> = {
    "a.md": "text\n",
    "nested/a.md": "text\n",
    "new.xyz": "text\n",
    "sample.py": "text\n",
  },
  treeDigit = "3",
) {
  const commit = objectId(commitDigit.repeat(40));
  const tree = objectId(treeDigit.repeat(40));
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

export function reviewedFile(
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

export function formatterComparison() {
  return emptyComparison({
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
  });
}

export function emptyComparison(
  files: Record<string, string>,
  review?: (run: PolicyRun) => InvocationEvidence,
) {
  const base = snapshot("4", files);
  const head = snapshot("5", files);
  const baseline = buildValidationPlan(
    base.run,
    platform,
    { ...base.inputs, ...(review && { invocations: review(base.run) }) },
    planDigest,
  );
  assert.equal(baseline.status, "planned");
  const run = { ...head.run, invocation: "test/2" };
  const inputs = {
    ...head.inputs,
    ...(review && { invocations: review(run) }),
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

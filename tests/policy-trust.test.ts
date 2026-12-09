import assert from "node:assert/strict";
import test from "node:test";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import type { ConfigurationInput } from "../src/core/policy/load.ts";
import {
  type PolicyRun,
  verifyPolicyInputs,
} from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";

const repository = "sample/repo";
function revision(digit: string) {
  const id = objectId(digit.repeat(40));
  assert.ok(id);
  return { repository, commit: id, tree: id };
}

function fixture(event: PolicyRun["event"]) {
  const policyRevision = revision("b");
  const source =
    event === "staged" || event === "working-tree"
      ? { kind: event }
      : { kind: "committed" as const, revision: revision("c") };
  const candidate = loadConfiguration(new SnapshotBuilder().finish(source));
  const trusted = loadConfiguration(
    new SnapshotBuilder().finish({
      kind: "committed",
      revision: policyRevision,
    }),
  );
  const run = {
    repository,
    invocation: "run/1/attempt/1",
    candidate: candidate.identity,
    event,
  };
  const provenance = {
    source: source.kind === "committed" ? "host-authority" : "operator-pin",
    authority: "owner/policy",
    revision: policyRevision,
    run,
  };
  return { run, provenance, candidate, trusted };
}

test("each mode binds verified absence to an independent immutable policy revision", () => {
  for (const event of [
    "pull_request",
    "push",
    "merge_group",
    "schedule",
    "workflow_dispatch",
    "staged",
    "working-tree",
  ] as const) {
    const { run, provenance, ...captures } = fixture(event);
    const result = verifyPolicyInputs(run, provenance, captures);
    assert.equal(result.candidateStatus, "absent");
    assert.equal(result.trustedStatus, "absent");
    assert.deepEqual(result.trusted.grants, []);
    assert.deepEqual(result.provenance, provenance);
    assert.throws(
      () =>
        verifyPolicyInputs(
          run,
          {
            ...provenance,
            source:
              provenance.source === "operator-pin"
                ? "host-authority"
                : "operator-pin",
          },
          captures,
        ),
      /provenance/,
    );
    assert.throws(
      () =>
        verifyPolicyInputs(
          { ...run, invocation: "run/2" },
          provenance,
          captures,
        ),
      /provenance/,
    );
  }
});

test("missing, invalid, unreadable and wrongly identified inputs all stop resolution", () => {
  const { run, provenance, candidate, trusted } = fixture("push");
  const captures = { candidate, trusted };
  for (const evidence of [
    undefined,
    { ref: "refs/heads/main" },
    { ...provenance, authority: "" },
    { ...provenance, source: "candidate" },
    {
      ...provenance,
      revision: { ...provenance.revision, commit: "refs/heads/main" },
    },
    {
      ...provenance,
      revision: { ...provenance.revision, tree: "a".repeat(64) },
    },
    {
      ...provenance,
      revision: { ...provenance.revision, repository: "fork/sample" },
    },
    { ...provenance, run: { ...run, event: "schedule" } },
  ])
    assert.throws(
      () => verifyPolicyInputs(run, evidence, captures),
      /provenance/,
    );
  for (const side of ["candidate", "trusted"] as const) {
    const input = captures[side];
    const other = captures[side === "candidate" ? "trusted" : "candidate"];
    for (const status of ["invalid", "unavailable"] as const) {
      const broken: ConfigurationInput = {
        identity: input.identity,
        status,
        reason: "read-failure",
      };
      assert.throws(
        () =>
          verifyPolicyInputs(run, provenance, { ...captures, [side]: broken }),
        new RegExp(status),
      );
    }
    assert.throws(
      () => verifyPolicyInputs(run, provenance, { ...captures, [side]: other }),
      /identity mismatch/,
    );
    assert.throws(
      () => verifyPolicyInputs(run, provenance, { [side]: input }),
      /unavailable/,
    );
  }
  assert.throws(
    () => verifyPolicyInputs({ ...run, event: "staged" }, provenance, captures),
    /run identity/,
  );
  assert.throws(
    () =>
      verifyPolicyInputs(
        { ...run, repository: "different" },
        provenance,
        captures,
      ),
    /run identity/,
  );
});

test("a synthetic merge and a mutable ref cannot stand in for owner policy", () => {
  for (const event of ["pull_request", "merge_group"] as const) {
    const { run, provenance, candidate } = fixture(event);
    assert.ok(run.candidate.kind === "committed");
    const { revision } = run.candidate;
    assert.throws(
      () =>
        verifyPolicyInputs(
          run,
          { ...provenance, revision },
          { candidate, trusted: candidate },
        ),
      /trusted policy revision/,
    );
  }
});

test("resolved attribution retains the identities captured at verification", () => {
  const { run, provenance, ...captures } = fixture("push");
  const result = verifyPolicyInputs(run, provenance, captures);
  run.invocation = "another-run";
  provenance.revision.commit = revision("f").commit;
  assert.equal(result.run.invocation, "run/1/attempt/1");
  assert.equal(result.provenance.revision.commit, revision("b").commit);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { directory } from "../src/core/discovery/model.ts";
import {
  assessGrant,
  type EffectivePolicy,
  type LocalOperatorOptIn,
  policyScopeForDirectory,
  resolvePolicy,
} from "../src/core/policy/resolve.ts";
import { type Grant, parseConfiguration } from "../src/core/policy/schema.ts";
import {
  type PolicyRun,
  verifyPolicyInputs,
} from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";

const repository = "sample/consumer";
function revision(id: string) {
  const commit = objectId(id.repeat(40));
  const tree = objectId("a".repeat(40));
  if (!commit || !tree) throw new Error("Invalid test revision");
  return { repository, commit, tree };
}
const trustedRevision = revision("1");
const hosted: PolicyRun = {
  invocation: "run-42/1",
  repository,
  event: "pull_request",
  candidate: { kind: "committed", revision: revision("2") },
};
const local: PolicyRun = {
  invocation: "operator-12",
  repository,
  event: "staged",
  candidate: { kind: "staged", digest: "4".repeat(64) },
};

function verifiedInputs(trusted: object, candidate: object, run: PolicyRun) {
  const evidence = {
    source:
      run.candidate.kind === "committed" ? "host-authority" : "operator-pin",
    authority: "owner",
    run,
    revision: trustedRevision,
  };
  return verifyPolicyInputs(run, evidence, {
    trusted: {
      status: "loaded",
      identity: { kind: "committed", revision: trustedRevision },
      configuration: parseConfiguration({ version: 1, ...trusted }),
    },
    candidate: {
      status: "loaded",
      identity: run.candidate,
      configuration: parseConfiguration({ version: 1, ...candidate }),
    },
  });
}

function policy(
  trusted: object = {},
  candidate: object = {},
  run = hosted,
  operator?: LocalOperatorOptIn,
) {
  return resolvePolicy(verifiedInputs(trusted, candidate, run), operator);
}

function settings(policy: EffectivePolicy, path: string, capability: string) {
  const row = policyScopeForDirectory(
    policy,
    directory(path),
  ).capabilities.find((c) => c.capability === capability);
  assert.ok(row);
  return row;
}

const code: Grant = {
  capability: "python.format",
  project: "app",
  operation: "project-code",
  target: "formatter",
};
const network: Grant = { ...code, operation: "network" };
const credential: Grant = { ...code, operation: "credential" };

test("only an intact verified input object can reach policy resolution", () => {
  const checked = verifiedInputs({}, { grants: [code] }, hosted);
  assert.throws(
    () => resolvePolicy({ ...checked, trusted: checked.candidate }),
    /Unchecked policy inputs/,
  );
  assert.throws(
    () => resolvePolicy(JSON.parse(JSON.stringify(checked))),
    /Unchecked policy inputs/,
  );
  assert.deepEqual(resolvePolicy(checked).grants, []);
});

test("candidate weakening is deferred, including secret scanner invariants and exact exclusions", () => {
  const trusted = {
    defaults: {
      "shell.format": {
        requirement: "required",
        findings: "warning",
        adoption: "all",
        exclusions: ["old.sh", "legacy.sh"],
      },
    },
  };
  const candidate = {
    defaults: {
      "secrets.scan": { requirement: "advisory", findings: "error" },
      "shell.format": {
        requirement: "advisory",
        findings: "error",
        adoption: "changed",
        exclusions: ["old.sh", "new.sh"],
      },
    },
  };
  const result = policy(trusted, candidate);
  const scanner = settings(result, "new.sh", "secrets.scan");
  assert.deepEqual(scanner.requirement, {
    value: "required",
    source: { kind: "platform", root: null },
  });
  assert.equal(scanner.findings.value, "warning");
  assert.deepEqual(scanner.exclusions.value, []);
  const format = settings(result, "new.sh", "shell.format");
  assert.equal(format.requirement.value, "required");
  assert.equal(format.findings.value, "warning");
  assert.equal(format.adoption.value, "all");
  assert.deepEqual(format.exclusions, {
    value: ["old.sh"],
    source: { kind: "candidate", root: null },
  });
  assert.deepEqual(
    result.overrides.map((o) => [o.field, o.decision, o.reason]).sort(),
    [
      ["requirement", "rejected", "platform-invariant"],
      ["findings", "rejected", "platform-invariant"],
      ["requirement", "deferred", "trusted-policy-required"],
      ["findings", "deferred", "trusted-policy-required"],
      ["adoption", "deferred", "trusted-policy-required"],
      ["exclusions", "deferred", "outside-trusted-exclusions"],
    ].sort(),
  );
  assert.deepEqual(
    result.overrides.find((o) => o.field === "exclusions")?.proposed,
    ["new.sh"],
  );
});

test("trusted adoption permits gradual rollout and candidate fields can tighten it", () => {
  const policyChange = {
    defaults: {
      "python.format": {
        requirement: "advisory",
        adoption: "changed",
        exclusions: ["old.py"],
      },
    },
  };
  const proposed = policy({}, policyChange);
  assert.equal(
    settings(proposed, "old.py", "python.format").requirement.source.kind,
    "platform",
  );
  assert.equal(proposed.overrides.length, 3);
  const established = policy(policyChange, {});
  const format = settings(established, "old.py", "python.format");
  assert.equal(format.requirement.value, "advisory");
  assert.equal(format.adoption.value, "changed");
  assert.deepEqual(format.exclusions.value, ["old.py"]);
  assert.equal(format.exclusions.source.kind, "trusted");
  const tightened = policy(policyChange, {
    projects: [
      {
        root: "app",
        capabilities: {
          "python.format": {
            requirement: "required",
            findings: "warning",
            adoption: "all",
            exclusions: [],
          },
        },
      },
    ],
  });
  const app = settings(tightened, "app/main.py", "python.format");
  assert.equal(app.requirement.value, "required");
  assert.equal(app.findings.value, "warning");
  assert.equal(app.adoption.value, "all");
  assert.deepEqual(app.exclusions.value, []);
  assert.equal(app.requirement.source.root, "app");
  assert.deepEqual(tightened.overrides, []);
});

test("each origin resolves project fields separately, preserving trusted nested regions", () => {
  const trusted = {
    defaults: {
      "python.format": { requirement: "advisory", adoption: "changed" },
    },
    projects: [
      {
        root: "app/strict",
        capabilities: {
          "python.format": {
            requirement: "required",
            lineLength: 90,
            findings: "warning",
            exclusions: ["app/strict/known.py"],
          },
        },
      },
    ],
  };
  const candidate = {
    defaults: { "python.format": { lineLength: 110 } },
    projects: [
      {
        root: "app",
        capabilities: {
          "python.format": {
            requirement: "advisory",
            lineLength: 120,
            findings: "error",
            exclusions: ["app/strict/known.py", "app/other.py"],
          },
        },
      },
    ],
  };
  const result = policy(trusted, candidate);
  const strict = settings(result, "app/strict/child/a.py", "python.format");
  assert.deepEqual(strict.requirement, {
    value: "required",
    source: { kind: "trusted", root: "app/strict" },
  });
  assert.equal(strict.findings.value, "warning");
  assert.equal(strict.adoption.value, "changed");
  assert.deepEqual(strict.exclusions.value, ["app/strict/known.py"]);
  assert.equal(strict.lineLength.value, 90);
  assert.equal(
    settings(result, "app/strict", "python.format").lineLength.value,
    120,
  );
  const matched = settings(result, "app/strictly/n.py", "python.format");
  assert.deepEqual(matched.lineLength, {
    value: 120,
    source: { kind: "candidate", root: "app" },
  });
  assert.equal(matched.requirement.value, "advisory");
  assert.deepEqual(matched.exclusions.value, []);
  assert.equal(
    settings(result, "application/sub/n.py", "python.format").lineLength.value,
    110,
  );
  assert.equal(
    result.overrides.some(
      (o) => o.scope === "app/strict" && o.reason === "trusted-style-setting",
    ),
    true,
  );
});

test("root project inherits independent fields and cannot weaken trusted repository floors", () => {
  const trusted = {
    defaults: {
      "python.format": { requirement: "required", findings: "warning" },
    },
    projects: [
      {
        root: ".",
        capabilities: {
          "python.format": {
            requirement: "advisory",
            findings: "error",
            lineLength: 92,
          },
        },
      },
    ],
  };
  const result = policy(trusted, {
    projects: [
      {
        root: "nested",
        capabilities: { "python.format": { adoption: "changed" } },
      },
    ],
  });
  for (const path of ["", "nested", "file", "nested/file"]) {
    const row = settings(result, path, "python.format");
    assert.deepEqual(row.requirement, {
      value: "required",
      source: { kind: "trusted", root: null },
    });
    assert.equal(row.findings.value, "warning");
    assert.deepEqual(row.lineLength, {
      value: 92,
      source: { kind: "trusted", root: "" },
    });
    assert.equal(row.adoption.value, "all");
  }
  assert.ok(
    result.overrides.some(
      (o) => o.reason === "trusted-repository-floor" && o.scope === "",
    ),
  );
});

test("explicit requirements survive an absent discovery target and hints stay additive", () => {
  const hint = { path: "tools/tool", capability: "shell.lint" };
  const second = { path: "tools/other", capability: "shell.lint" };
  const result = policy(
    { hints: [hint] },
    {
      hints: [second, hint],
      projects: [
        {
          root: "missing-project",
          capabilities: { "python.format": { requirement: "required" } },
        },
      ],
    },
  );
  const explicit = settings(result, "missing-project/x", "python.format");
  assert.deepEqual(explicit.requirement, {
    value: "required",
    source: { kind: "candidate", root: "missing-project" },
  });
  assert.equal(
    settings(result, "outside", "python.format").requirement.source.kind,
    "platform",
  );
  assert.deepEqual(
    result.hints.map((h) => [h.value.path, h.source.kind]),
    [
      [hint.path, "trusted"],
      [second.path, "candidate"],
    ],
  );
});

test("equal-valued scoped and repository requirements retain both expectations", () => {
  const result = policy(
    { defaults: { "python.format": { requirement: "required" } } },
    {
      projects: [
        {
          root: "api",
          capabilities: { "python.format": { requirement: "required" } },
        },
      ],
    },
  );
  assert.deepEqual(result.requirements, [
    { capability: "python.format", source: { kind: "trusted", root: null } },
    { capability: "python.format", source: { kind: "candidate", root: "api" } },
  ]);
  assert.equal(
    settings(result, "api/src/main.py", "python.format").requirement.source
      .kind,
    "trusted",
  );
});

test("standing grants require an exact tuple and keep adjacent operations, targets and scopes independent", () => {
  const result = policy(
    { grants: [code] },
    { grants: [credential, network, code, { ...code, target: "different" }] },
  );
  assert.deepEqual(result.grants, [
    { source: { kind: "trusted", root: null }, value: code },
  ]);
  assert.equal(result.overrides.length, 3);
  const exact = assessGrant(result, code);
  assert.deepEqual(exact.standing?.value, code);
  assert.equal(exact.operator, "not-required");
  assert.equal(exact.enforcement, "reviewed-validator-contract-unavailable");
  for (const request of [
    network,
    credential,
    { ...code, project: "app/child" },
    { ...code, target: "different" },
    { ...code, capability: "python.lint" },
  ]) {
    assert.equal(assessGrant(result, request).standing, null);
  }
  const afterApproval = policy(
    { grants: [credential] },
    { grants: [network, code] },
  );
  assert.deepEqual(
    assessGrant(afterApproval, credential).standing?.value,
    credential,
  );
  assert.equal(assessGrant(afterApproval, code).standing, null);
  assert.equal(assessGrant(afterApproval, network).standing, null);
});

test("local opt-in is bound to one candidate and project-code tuple, and still requires a standing grant", () => {
  const trusted = { grants: [code, network, credential] };
  const before = policy(trusted, {}, local);
  assert.equal(assessGrant(before, code).operator, "missing");
  assert.equal(assessGrant(before, network).operator, "not-required");
  const intent = {
    run: local,
    projectCode: [{ ...code, target: "other" }, code],
  };
  const optedIn = policy(trusted, {}, local, intent);
  assert.equal(assessGrant(optedIn, code).operator, "opted-in");
  assert.equal(
    assessGrant(optedIn, code).enforcement,
    "reviewed-validator-contract-unavailable",
  );
  assert.equal(
    assessGrant(optedIn, { ...code, target: "other" }).standing,
    null,
  );
  assert.deepEqual(optedIn.localProjectCode, [code]);
  const changed: PolicyRun = {
    ...local,
    candidate: { kind: "staged", digest: "d".repeat(64) },
  };
  const workingTree: PolicyRun = {
    ...local,
    event: "working-tree",
    candidate: { kind: "working-tree", digest: "4".repeat(64) },
  };
  for (const run of [
    changed,
    workingTree,
    hosted,
    { ...local, invocation: "operator-13" },
    { ...local, repository: "other/project" },
  ]) {
    assert.throws(
      () => policy(trusted, {}, local, { run, projectCode: [code] }),
      /Invalid local operator/,
    );
  }
  assert.throws(
    () => policy(trusted, {}, hosted, { run: hosted, projectCode: [code] }),
    /Invalid local operator/,
  );
  assert.throws(
    () => policy(trusted, {}, local, { run: local, projectCode: [network] }),
    /Invalid local operator/,
  );
});

test("operator and grant requests reject malformed and ambiguous declarations", () => {
  const trusted = { grants: [code] };
  for (const operator of [
    { run: local, projectCode: [code], network: true },
    { run: local, projectCode: [{ ...code, command: "format" }] },
    { run: local, projectCode: [code, code] },
    { run: local, projectCode: Array(65).fill(code) },
    { run: local, projectCode: [null] },
  ])
    assert.throws(() =>
      policy(trusted, {}, local, operator as LocalOperatorOptIn),
    );
  const resolved = policy(trusted, {}, local);
  const invalid = { ...code, network: true };
  assert.throws(() => assessGrant(resolved, invalid));
});

test("permuted declarations resolve to identical audit, scopes and grants", () => {
  const a = {
    root: "a",
    capabilities: {
      "python.lint": { findings: "error", exclusions: ["a/c", "a/b"] },
    },
  };
  const b = {
    root: "b",
    capabilities: {
      "shell.format": { requirement: "advisory", adoption: "changed" },
    },
  };
  const config = { projects: [a, b], grants: [network, credential, code] };
  assert.deepEqual(
    policy({}, config),
    policy(
      {},
      {
        grants: [code, network, credential],
        projects: [
          b,
          {
            root: a.root,
            capabilities: {
              "python.lint": { exclusions: ["a/b", "a/c"], findings: "error" },
            },
          },
        ],
      },
    ),
  );
});

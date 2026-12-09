import assert from "node:assert/strict";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { projectTargets } from "../src/core/modules/index.ts";
import { resolveScopes } from "../src/core/planning/scope.ts";
import { configurationPath } from "../src/core/policy/load.ts";
import { resolvePolicy } from "../src/core/policy/resolve.ts";
import { verifyPolicyInputs } from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";

const repository = "fixture/scopes";
const id = objectId("a".repeat(40));
assert.ok(id);
const pin = {
  kind: "committed",
  revision: { repository, commit: id, tree: id },
} as const;

function fixture(
  files: Record<string, string>,
  trusted?: object,
  candidate?: object,
) {
  const builder = new SnapshotBuilder();
  const policyBuilder = new SnapshotBuilder();
  function config(snapshot: SnapshotBuilder, document: object) {
    snapshot.addBlob(
      configurationPath,
      "100644",
      Buffer.from(JSON.stringify({ version: 1, ...document })),
    );
  }
  if (candidate) config(builder, candidate);
  if (trusted) config(policyBuilder, trusted);
  for (const [path, contents] of Object.entries(files))
    builder.addBlob(path, "100644", Buffer.from(contents));
  const snapshot = builder.finish({ kind: "staged" });
  const run = {
    candidate: snapshot.identity,
    event: "staged",
    invocation: "test-1",
    repository,
  } as const;
  const policy = resolvePolicy(
    verifyPolicyInputs(
      run,
      {
        authority: "operator",
        source: "operator-pin",
        revision: pin.revision,
        run,
      },
      {
        candidate: loadConfiguration(snapshot),
        trusted: loadConfiguration(policyBuilder.finish(pin)),
      },
    ),
  );
  const { targets, gaps } = projectTargets(discoverSnapshot(snapshot));
  const impact = {
    targets: targets.map((target) => ({ target, status: "affected" as const })),
    changedPaths: null,
    unresolved: [{ identity: snapshot.identity, gaps }],
  };
  return { policy, impact };
}

const project = {
  "app/pyproject.toml": "[project]\n",
  "app/src/main.py": "",
  "app/tests/shared.py": "",
  "app/tests/legacy.py": "",
};
const noBinding = () => null;

test("source settings partition one native project while independent lint and coverage expectations survive", () => {
  const { policy, impact } = fixture(
    project,
    {
      defaults: {
        "python.format": {
          findings: "warning",
          requirement: "advisory",
          exclusions: ["app/tests/legacy.py"],
        },
      },
      projects: [
        {
          root: "app/tests",
          capabilities: { "python.format": { lineLength: 88 } },
        },
      ],
    },
    {
      projects: [
        {
          root: "app/src",
          capabilities: {
            "python.format": { requirement: "required", lineLength: 100 },
          },
        },
      ],
    },
  );
  const answer = resolveScopes(policy, impact, noBinding);
  const format = answer.partitions.filter(
    (p) => p.capability === "python.format",
  );
  assert.equal(format.length, 3);
  assert.ok(
    format.every(
      (p) =>
        p.scope.kind === "project" && p.scope.path === "app" && !p.wholeTarget,
    ),
  );
  assert.deepEqual(
    format.map((p) => [p.sources, p.disposition, p.settings]),
    [
      [
        ["app/src/main.py"],
        "selected",
        {
          requirement: "required",
          findings: "warning",
          adoption: "all",
          lineLength: 100,
        },
      ],
      [
        ["app/tests/legacy.py"],
        "excluded",
        {
          requirement: "advisory",
          findings: "warning",
          adoption: "all",
          lineLength: 88,
        },
      ],
      [
        ["app/tests/shared.py"],
        "selected",
        {
          requirement: "advisory",
          findings: "warning",
          adoption: "all",
          lineLength: 88,
        },
      ],
    ],
  );
  const lint = answer.partitions.filter((p) => p.capability === "python.lint");
  assert.equal(lint.length, 1);
  assert.ok(lint[0]?.wholeTarget);
  assert.equal(lint[0].sources.length, 3);
  assert.equal(lint[0].settings.requirement, "required");
  assert.equal(answer.requirements[0]?.blocking, false);
});

test("different reviewed authority requirements split otherwise identical sources in their original scope", () => {
  const { policy, impact } = fixture(project);
  const { partitions } = resolveScopes(policy, impact, (_, s) =>
    s.path === "app/src/main.py" ? "first" : "second",
  );
  const lint = partitions.filter((p) => p.capability === "python.lint");
  assert.deepEqual(
    lint.map((p) => [p.scope.path, p.authorityKey, p.sources]),
    [
      ["app", "first", ["app/src/main.py"]],
      ["app", "second", ["app/tests/legacy.py", "app/tests/shared.py"]],
    ],
  );
});

test("changed-only formatting distinguishes reliable changes, empty comparisons and unavailable history", () => {
  const { policy, impact } = fixture(project, {
    defaults: { "python.format": { adoption: "changed" } },
  });
  function format(paths: readonly string[] | null) {
    return resolveScopes(policy, { ...impact, changedPaths: paths }, noBinding)
      .partitions.filter((p) => p.capability === "python.format")
      .map((p) => [p.disposition, p.sources]);
  }
  assert.deepEqual(format(["app/tests/shared.py"]), [
    ["adoption-unchanged", ["app/src/main.py", "app/tests/legacy.py"]],
    ["selected", ["app/tests/shared.py"]],
  ]);
  const all = ["app/src/main.py", "app/tests/legacy.py", "app/tests/shared.py"];
  assert.deepEqual(format([]), [["adoption-unchanged", all]]);
  assert.deepEqual(format(null), [["adoption-unavailable", all]]);
});

test("one project target, an all-excluded region and an unmatched hint cannot discharge independent declarations", () => {
  const { policy, impact } = fixture(project, {
    defaults: { "compose.validate": { requirement: "required" } },
    projects: [
      {
        root: "app/tests",
        capabilities: {
          "python.format": {
            requirement: "required",
            exclusions: ["app/tests/legacy.py", "app/tests/shared.py"],
          },
        },
      },
      {
        root: "missing",
        capabilities: { "python.lint": { requirement: "required" } },
      },
    ],
    hints: [
      { path: "custom.yaml", capability: "compose.validate" },
      { path: "custom-script", capability: "shell.lint" },
    ],
  });
  const answer = resolveScopes(policy, impact, noBinding);
  assert.deepEqual(
    answer.requirements.map((r) => [
      r.capability,
      r.evidence,
      r.included,
      r.blocking,
    ]),
    [
      ["compose.validate", "no-candidate-target", false, true],
      ["python.format", "candidate-target-present", false, true],
      ["python.lint", "no-candidate-target", false, true],
    ],
  );
  assert.deepEqual(
    answer.hints.map((h) => [h.value.path, h.evidence, h.blocking]),
    [
      ["custom-script", "requires-discovery-review", false],
      ["custom.yaml", "requires-discovery-review", true],
    ],
  );
});

test("an advisory project cannot discharge a separately declared repository requirement", () => {
  const trusted = {
    defaults: { "python.format": { requirement: "advisory" } },
  };
  const candidate = {
    defaults: { "python.format": { requirement: "required" } },
    projects: [
      {
        root: "app",
        capabilities: { "python.format": { requirement: "advisory" } },
      },
    ],
  };
  const { policy, impact } = fixture(project, trusted, candidate);
  const answer = resolveScopes(policy, impact, noBinding);
  const [requirement] = answer.requirements;
  assert.ok(requirement);
  assert.deepEqual(requirement.source, { kind: "candidate", root: null });
  assert.equal(requirement.evidence, "advisory-targets-only");
  assert.equal(requirement.blocking, true);
  const format = answer.partitions.find(
    (p) => p.capability === "python.format",
  );
  assert.ok(format?.wholeTarget);
  assert.equal(format.settings.requirement, "advisory");
});

test("unaffected explicit sources still require capability support, respecting exact regions and changed-only adoption", () => {
  const { policy, impact } = fixture(project, {
    projects: [
      {
        root: "app/tests",
        capabilities: {
          "python.lint": { requirement: "required" },
          "python.format": { requirement: "required", adoption: "changed" },
        },
      },
    ],
  });
  const compared = {
    ...impact,
    changedPaths: [],
    targets: impact.targets.map((row) => ({
      ...row,
      status: "unaffected" as const,
    })),
  };
  const answer = resolveScopes(policy, compared, noBinding);
  assert.deepEqual(
    answer.partitions
      .filter((p) => p.requiresSupport)
      .map((p) => [p.capability, p.disposition, p.sources]),
    [
      [
        "python.format",
        "adoption-unchanged",
        ["app/tests/legacy.py", "app/tests/shared.py"],
      ],
      [
        "python.lint",
        "unaffected",
        ["app/tests/legacy.py", "app/tests/shared.py"],
      ],
    ],
  );
});

test("dependency and dialect gaps constrain their capability alongside independent unknown and unsupported inputs", () => {
  const { policy, impact } = fixture({
    ...project,
    "app/requirements.txt": "-r more.txt\n",
    "other/README.md": "# Hello\n",
    "other/plain.zzz": "unknown",
    "other/lib.rs": "",
    "script.sh": "echo test\n",
  });
  const answer = resolveScopes(policy, impact, noBinding);
  assert.ok(
    answer.partitions.find((p) => p.capability === "python.format")?.witness
      ?.code === "unresolved-references",
  );
  assert.ok(
    answer.partitions.find((p) => p.capability === "shell.lint")?.unresolved,
  );
  assert.equal(
    answer.partitions.find((p) => p.capability === "markdown.lint")?.unresolved,
    false,
  );
  assert.deepEqual(answer.requirements, []);
  const gaps = answer.gaps.flatMap((group) => group.observations);
  assert.ok(
    gaps.some(
      (g) =>
        g.evidence.path === "other/lib.rs" && g.disposition === "unsupported",
    ),
  );
  assert.ok(
    gaps.some(
      (g) =>
        g.evidence.path === "other/plain.zzz" &&
        g.disposition === "unknown-input",
    ),
  );
  // Preserve historical gaps without treating them as candidate evidence.
  const historical = resolveScopes(
    policy,
    {
      ...impact,
      unresolved: impact.unresolved.map((group) => ({
        ...group,
        identity: pin,
      })),
    },
    noBinding,
  );
  assert.ok(historical.partitions.every((p) => !p.unresolved));
  assert.equal(historical.gaps.length, 1);
});

test("an observed required target cannot discharge a second plausible source with incomplete evidence", () => {
  const limited = "#".repeat(2200);
  const { policy, impact } = fixture(
    {
      "app/known.sh": "#!/bin/bash\n",
      "app/maybe-script": limited,
      "app/exempt": limited,
      "app/plain.zzz": "unknown data",
      "app/compose.yml": "services: {}\n",
      "app/custom.yaml": "services: {}\n",
      "sibling/maybe-script": limited,
    },
    {
      projects: [
        {
          root: "app",
          capabilities: {
            "shell.lint": {
              requirement: "required",
              exclusions: ["app/exempt"],
            },
            "shell.format": { requirement: "required", adoption: "changed" },
            "compose.validate": { requirement: "required" },
          },
        },
      ],
    },
  );
  const historical = impact.unresolved.map((group) => ({
    ...group,
    identity: pin,
  }));
  const answer = resolveScopes(
    policy,
    {
      ...impact,
      changedPaths: [],
      unresolved: [...impact.unresolved, ...historical],
    },
    noBinding,
  );
  assert.ok(answer.requirements.every((r) => r.included));
  const [candidate, previous] = answer.gaps;
  assert.ok(candidate && previous);
  assert.deepEqual(
    candidate.observations
      .filter((item) => item.blockingFor.length)
      .map((item) => [
        item.evidence.path,
        item.evidence.code,
        item.blockingFor,
      ]),
    [
      ["app/custom.yaml", "unresolved-yaml-purpose", ["compose.validate"]],
      ["app/exempt", "header-limit", ["shell.format"]],
      ["app/maybe-script", "header-limit", ["shell.lint", "shell.format"]],
    ],
  );
  assert.ok(previous.observations.every((item) => !item.blockingFor.length));
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { configurationPath } from "../src/core/policy/load.ts";
import {
  parseConfiguration,
  SchemaError,
  validateGrant,
  withinProject,
} from "../src/core/policy/schema.ts";

const declaration = (root: unknown, capabilities: unknown = {}) => ({
  root,
  capabilities,
});
const grant = {
  capability: "python.lint",
  project: ".",
  operation: "project-code",
  target: "approved-plugin",
};
const compose = { capability: "compose.validate", path: "ops/dev.YAML" };

test("internal grant tuples use the same closed schema with canonical root identity", () => {
  const canonical = { ...grant, project: "" };
  assert.deepEqual(validateGrant(canonical), canonical);
  for (const invalid of [
    grant,
    { ...canonical, execute: true },
    { ...canonical, operation: "*" },
  ])
    assert.throws(() => validateGrant(invalid), SchemaError);
  assert.throws(
    () => parseConfiguration({ version: 1, grants: [canonical] }),
    SchemaError,
  );
});

function rejects(value: unknown, code: string) {
  assert.throws(
    () => parseConfiguration(value),
    (error) => error instanceof SchemaError && error.message === code,
  );
}

test("schema v1 accepts the minimal document and canonicalises explicit settings without filling inherited fields", () => {
  assert.deepEqual(parseConfiguration({ version: 1 }), {
    version: 1,
    defaults: {},
    projects: [],
    hints: [],
    grants: [],
  });
  const defaults = {
    "python.format": {
      requirement: "required",
      findings: "warning",
      adoption: "all",
      lineLength: 40,
      exclusions: ["z.py", "a.py"],
    },
  };
  const project = declaration("lib", {
    "python.format": { lineLength: 200, exclusions: ["lib/old.py"] },
  });
  const grants = [
    grant,
    { ...grant, operation: "network" },
    { ...grant, operation: "credential" },
  ];
  const hints = [
    compose,
    { capability: "shell.lint", path: "check" },
    { capability: "shell.format", path: "check" },
  ];
  const config = parseConfiguration({
    version: 1,
    defaults,
    projects: [project, declaration("library")],
    hints,
    grants,
  });
  assert.deepEqual(config.defaults["python.format"], {
    ...defaults["python.format"],
    exclusions: ["a.py", "z.py"],
  });
  assert.deepEqual(config.projects[0], project);
  assert.equal(config.grants[0]?.project, "");
  assert.equal(
    parseConfiguration({ version: 1, projects: [declaration(".")] }).projects[0]
      ?.root,
    "",
  );
  assert.deepEqual(
    parseConfiguration({
      version: 1,
      defaults,
      projects: [declaration("library"), project],
      hints: hints.toReversed(),
      grants: grants.toReversed(),
    }),
    config,
  );
  assert.equal(withinProject("library/a.py", "lib"), false);
  assert.equal(withinProject("lib/a.py", "lib"), true);
  assert.equal(withinProject("lib", "lib"), true);
});

test("schema rejects unknown properties, unsupported IDs and values at every level", () => {
  for (const bad of [null, [], "version: 1"]) rejects(bad, "invalid-field");
  for (const version of [undefined, null, "1", 2, false])
    rejects({ version }, "unsupported-version");
  for (const field of [
    "trusted",
    "run",
    "enabled",
    "authority",
    "constructor",
    "__proto__",
    "prototype",
  ])
    rejects({ version: 1, [field]: true }, "unknown-field");
  for (const bad of [
    { defaults: { "python.lint": { exclusions: ["x"], arbitrary: "x" } } },
    { projects: [{ ...declaration("app"), name: "app" }] },
    { hints: [{ ...compose, type: "path" }] },
    { grants: [{ ...grant, shell: "build" }] },
    { defaults: { "python.lint": { lineLength: 80 } } },
    { defaults: { "shell.lint": { adoption: "changed" } } },
    { defaults: { "secrets.scan": { exclusions: ["secrets.txt"] } } },
    { defaults: { "secrets.scan": { enabled: false } } },
    { defaults: { ["__proto__"]: {} } },
  ])
    rejects({ version: 1, ...bad }, "unknown-field");
  for (const bad of [
    { defaults: { "rust.build": { requirement: "required" } } },
    { projects: [declaration("lib", { "unknown.lint": {} })] },
    { hints: [{ ...compose, capability: "custom.lint" }] },
    { grants: [{ ...grant, capability: "python.test" }] },
  ])
    rejects({ version: 1, ...bad }, "unsupported-capability");
  for (const bad of [
    { defaults: null },
    { projects: null },
    { hints: null },
    { grants: null },
    { projects: [{ root: "missing-capabilities" }] },
    {
      projects: [
        declaration("lib", { "secrets.scan": { requirement: "advisory" } }),
      ],
    },
    { hints: [{ ...compose, path: "ops/dev.toml" }] },
    { hints: [{ ...compose, capability: "actions.security" }] },
    { grants: [{ ...grant, capability: "secrets.scan" }] },
  ])
    rejects({ version: 1, ...bad }, "invalid-field");
  for (const invalid of [
    { adoption: "off" },
    { findings: false },
    { requirement: "disabled" },
    { exclusions: "file.py" },
    ...["100", 39, 201, 40.1, Infinity, null].map((lineLength) => ({
      lineLength,
    })),
  ])
    rejects(
      { version: 1, defaults: { "python.format": invalid } },
      "invalid-field",
    );
  for (const operation of [
    "deploy",
    "release",
    "publish",
    "repository-write",
    "shell",
    "*",
    true,
  ])
    rejects({ version: 1, grants: [{ ...grant, operation }] }, "invalid-field");
  for (const target of [
    "",
    "*",
    "-x",
    "x:y",
    "x\n",
    "lint && deploy",
    "https://service",
    "x".repeat(64),
    123,
  ])
    rejects({ version: 1, grants: [{ ...grant, target }] }, "invalid-field");
});

test("selectors are canonical component paths and overlapping project subtrees are ambiguous", () => {
  const invalid = [
    "",
    "lib/",
    "/lib",
    "libs/*",
    "../lib",
    ".GiT/hooks",
    "x//y",
    "./lib",
    "x\\lib",
    "a\n",
    "α",
    "x".repeat(256),
    Array(5).fill("x".repeat(205)).join("/"),
  ];
  for (const path of invalid) {
    rejects({ version: 1, projects: [declaration(path)] }, "invalid-selector");
    rejects(
      { version: 1, grants: [{ ...grant, project: path }] },
      "invalid-selector",
    );
    rejects(
      { version: 1, hints: [{ capability: "shell.lint", path }] },
      "invalid-selector",
    );
  }
  for (const exclusions of [
    ["."],
    ["lib"],
    ["library/file.py"],
    ["../other.py"],
  ])
    rejects(
      {
        version: 1,
        projects: [declaration("lib", { "python.format": { exclusions } })],
      },
      "invalid-selector",
    );
  for (const roots of [
    [".", "libs"],
    ["lib", "lib/pkg"],
    ["a", "a-", "a/b"],
    ["lib/pkg", "lib"],
  ])
    rejects(
      { version: 1, projects: roots.map((root) => declaration(root)) },
      "overlap",
    );
  for (const repeated of [
    { projects: [declaration("lib"), declaration("lib")] },
    { hints: [compose, compose] },
    { grants: [grant, grant] },
    {
      defaults: {
        "yaml.lint": { exclusions: ["vendor/a.yml", "vendor/a.yml"] },
      },
    },
  ])
    rejects({ version: 1, ...repeated }, "duplicate");
});

test("schema rejects excessive collections before interpreting their contents", () => {
  for (const field of ["hints", "projects", "grants"])
    rejects({ version: 1, [field]: Array(65).fill(null) }, "limit");
  rejects(
    {
      version: 1,
      defaults: Object.fromEntries(
        Array.from({ length: 65 }, (_, i) => [String(i), {}]),
      ),
    },
    "limit",
  );
});

test("the documented YAML examples load from a captured snapshot", () => {
  const documentation = readFileSync(
    new URL("../docs/architecture/configuration.md", import.meta.url),
    "utf8",
  );
  const examples = [...documentation.matchAll(/^```yaml\n([\s\S]*?)^```$/gm)];
  assert.ok(examples.length >= 3);
  for (const [, source] of examples) {
    assert.ok(source);
    const builder = new SnapshotBuilder();
    builder.addBlob(configurationPath, "100644", Buffer.from(source));
    assert.equal(
      loadConfiguration(builder.finish({ kind: "staged" })).status,
      "loaded",
    );
  }
});

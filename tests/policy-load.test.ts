import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { GitRepository } from "../src/adapters/git.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import {
  configurationPath,
  maximumConfigurationBytes,
} from "../src/core/policy/load.ts";
import { parseConfiguration } from "../src/core/policy/schema.ts";
import type { RepositorySnapshot } from "../src/core/snapshot.ts";
import { makeRepository } from "./repository-fixture.ts";

function capture(content?: string | Uint8Array) {
  const builder = new SnapshotBuilder();
  if (content !== undefined)
    builder.addBlob(
      configurationPath,
      "100644",
      typeof content === "string" ? Buffer.from(content) : content,
    );
  return builder.finish({ kind: "working-tree" });
}

function checkInvalid(source: string | Uint8Array, reason: string) {
  const snapshot = capture(source);
  assert.deepEqual(loadConfiguration(snapshot), {
    identity: snapshot.identity,
    status: "invalid",
    reason,
  });
}

test("verified absence and a minimal file retain the selected snapshot", () => {
  const empty = capture();
  assert.deepEqual(loadConfiguration(empty), {
    identity: empty.identity,
    status: "absent",
  });
  const minimum = capture(
    "\uFEFF---\n# Optional configuration\nversion: 1\n...\n",
  );
  assert.deepEqual(loadConfiguration(minimum), {
    identity: minimum.identity,
    status: "loaded",
    configuration: parseConfiguration({ version: 1 }),
  });
});

test("opaque and unreadable paths cannot supply verified absence", () => {
  const parent = new SnapshotBuilder();
  parent.addBlob(".github", "120000", Buffer.from("elsewhere"));
  const hidden = parent.finish({ kind: "staged" });
  assert.deepEqual(loadConfiguration(hidden), {
    identity: hidden.identity,
    status: "unavailable",
    reason: "inaccessible-parent",
  });
  for (const type of ["directory", "symlink"] as const) {
    const builder = new SnapshotBuilder();
    if (type === "symlink")
      builder.addBlob(configurationPath, "120000", Buffer.from("elsewhere"));
    else builder.addDirectory(configurationPath);
    const nonFile = builder.finish({ kind: "staged" });
    assert.deepEqual(loadConfiguration(nonFile), {
      identity: nonFile.identity,
      status: "invalid",
      reason: "non-regular-file",
    });
  }
  const good = capture("version: 1");
  for (const [reason, readContent] of [
    [
      "read-failure",
      () => {
        throw new Error("private filesystem diagnostics");
      },
    ],
    ["content-length-mismatch", () => new Uint8Array(0)],
  ] as const) {
    const bad: RepositorySnapshot = { ...good, readContent };
    assert.deepEqual(loadConfiguration(bad), {
      identity: good.identity,
      status: "unavailable",
      reason,
    });
  }
});

test("ambiguous YAML, expansion, invalid data and unsafe keys fail with bounded diagnostics", () => {
  for (const [input, reason] of [
    ["version: 1\n'version': 2", "invalid-yaml"],
    ["version: 1\ndefaults: {shell.lint: {}, shell.lint: {}}", "invalid-yaml"],
    ["version: 1\n---\nversion: 1", "multiple-documents"],
    ["%YAML 1.1\n---\nversion: 1", "unsupported-yaml-feature"],
    ["version: !!int 1", "unsupported-yaml-feature"],
    ["!custom {version: 1}", "unsupported-yaml-feature"],
    ["version: 1\nhints: &a [*a]", "unsupported-yaml-feature"],
    ["version: *elsewhere", "unsupported-yaml-feature"],
    ["version: 1\n<<: {}", "unsafe-key"],
    ...["__proto__", "constructor", "prototype"].map(
      (k) => [`version: 1\ndefaults: {"${k}": 1}`, "unsafe-key"] as const,
    ),
    ["{[complex]: 1}", "non-string-key"],
    ["{true: 1}", "non-string-key"],
    ["version: 1\n# \0", "invalid-yaml-character"],
    ["version: 1.00000000000000001", "invalid-number"],
    ["version: 01", "invalid-number"],
    ["version: 2", "unsupported-version"],
    ["version: 1\nunrecognised: private", "unknown-field"],
    ["# empty", "invalid-yaml"],
    ["version: '1'", "unsupported-version"],
  ] as const)
    checkInvalid(input, reason);
  checkInvalid(Uint8Array.of(0xff), "invalid-utf8");
});

test("byte, depth, collection, node and lexer ceilings bound input before conversion", () => {
  const prefix = "version: 1\n#";
  const limit = prefix.padEnd(maximumConfigurationBytes, "x");
  assert.equal(loadConfiguration(capture(limit)).status, "loaded");
  checkInvalid(`${limit}x`, "byte-limit");
  checkInvalid(
    `version: 1\nx: ${"[".repeat(4000)}1${"]".repeat(4000)}`,
    "depth-limit",
  );
  checkInvalid(`${"- ".repeat(256)}1`, "depth-limit");
  checkInvalid(
    `version: 1\nx: [${Array(65).fill("a").join(",")}]\n`,
    "collection-limit",
  );
  const group = `[${Array(64).fill("0").join(",")}]`;
  checkInvalid(`[${Array(16).fill(group).join(",")}]\n`, "node-limit");
  checkInvalid(`version: 1\n${"# a\n".repeat(2500)}`, "token-limit");
});

test("upstream token and stream debug switches cannot print the configuration", () => {
  const snapshot = capture("version: 1");
  for (const name of ["LOG_TOKENS", "LOG_STREAM"]) {
    const previous = process.env[name];
    try {
      process.env[name] = "1";
      assert.deepEqual(loadConfiguration(snapshot), {
        identity: snapshot.identity,
        status: "unavailable",
        reason: "parser-debug-enabled",
      });
    } finally {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    }
  }
});

test("committed, staged and working-tree configuration use their own captured bytes", async (t) => {
  const { root, git } = await makeRepository(t);
  await mkdir(join(root, ".github"));
  await writeFile(join(root, configurationPath), "version: 1\n");
  git(["add", "--", configurationPath]);
  git(["commit", "-qm", "minimal configuration"]);
  await writeFile(join(root, configurationPath), "version: 2\n");
  git(["add", "--", configurationPath]);
  await writeFile(
    join(root, configurationPath),
    "version: 1\ndefaults: {shell.lint: {requirement: required}}\n",
  );
  const repository = await GitRepository.open(root);
  t.after(() => repository.close());
  const revision = await repository.checkedOut();
  assert.ok(revision);
  const committed = loadConfiguration(
    await repository.snapshot({ kind: "committed", revision }),
  );
  const staged = loadConfiguration(
    await repository.snapshot({ kind: "staged" }),
  );
  const work = loadConfiguration(
    await repository.snapshot({ kind: "working-tree" }),
  );
  assert.equal(committed.status, "loaded");
  assert.equal(staged.status, "invalid");
  assert.equal(work.status, "loaded");
  assert.deepEqual(committed.configuration.defaults, {});
  assert.equal(
    work.configuration.defaults["shell.lint"]?.requirement,
    "required",
  );
  assert.equal(staged.reason, "unsupported-version");
});

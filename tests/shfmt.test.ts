import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  formatterInputs,
  syntheticInputs,
} from "../scripts/internal-assignment.ts";
import {
  privateHostExchange,
  type HostExchange,
} from "../src/adapters/execution-channel.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import {
  readShfmt,
  shfmtArguments,
  shfmtCases,
  shfmtDialect,
  shfmtPath,
  shfmtTool,
  shfmtOperand,
} from "../src/adapters/shfmt.ts";
import { provisionTool } from "../src/adapters/tool-provisioning.ts";
import { localToolCache } from "../src/adapters/tool-cache.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import { establishInvocation } from "../src/core/results/planning.ts";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { GitRepository } from "../src/adapters/git.ts";
import { makeRepository } from "./repository-fixture.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";

const platform = "1".repeat(40);
test("shfmt requires one consistent reviewed dialect, independent of filename spelling", () => {
  const b = new SnapshotBuilder();
  for (const [path, text] of [
    ["-f", "#!/bin/sh\necho ok\n"],
    ["many words", "#!/usr/bin/env bash\necho ok\n"],
    ["lib.bats", "@test 'ok' { true; }\n"],
    ["lib.mksh", "print ok\n"],
    ["lib.sh", "echo ok\n"],
    ["lib.bash", "#!/bin/sh\necho ok\n"],
    ["lib.ksh", "echo ok\n"],
    ["lib.zsh", "echo ok\n"],
    ["lib.dash", "echo ok\n"],
    ["lib.ash", "echo ok\n"],
  ] as const)
    b.addBlob(path, "100644", Buffer.from(text));
  const files = discoverSnapshot(b.finish({ kind: "working-tree" })).files;
  assert.deepEqual(
    Object.fromEntries(files.map((f) => [f.path, shfmtDialect(f)])),
    {
      "-f": "posix",
      "many words": "bash",
      "lib.bats": "bats",
      "lib.mksh": "mksh",
      "lib.sh": undefined,
      "lib.bash": undefined,
      "lib.ksh": undefined,
      "lib.zsh": undefined,
      "lib.dash": undefined,
      "lib.ash": undefined,
    },
  );
  assert.deepEqual(shfmtArguments("posix"), [
    "-ln=posix",
    "-i=0",
    "--",
    "inputs/-check file",
  ]);
});

test("shfmt compares complete rendered bytes and accepts only positional parser diagnostics", () => {
  const source = Buffer.from(shfmtCases[0].source);
  const parse = (exitCode: number, stdout: string, stderr: string) =>
    readShfmt(source, {
      exitCode,
      stdout: Buffer.from(stdout),
      stderr: Buffer.from(stderr),
    });
  assert.equal(parse(0, source.toString(), "").code, "formatted");
  assert.equal(parse(0, "echo ok\n", "").code, "formatting");
  assert.deepEqual(
    parse(1, "", `${shfmtOperand}:2:1: PRIVATE_FIXTURE_VALUE\n`),
    { code: "syntax", line: 2 },
  );
  for (const [status, out, err] of [
    [0, "", ""],
    [0, "x", "warning"],
    [1, "diff", ""],
    [2, "", "fatal"],
    [1, "", "open: denied"],
    [1, "", `${shfmtOperand}:1:2: message\nextra\n`],
    [1, "", `${shfmtOperand}:999:2: message\n`],
    [0, "x".repeat(513), ""],
    [1, "", "x".repeat(257)],
  ] as const)
    assert.equal(parse(status, out, err).code, "tool-error");
});

test("trusted legacy exclusions affect formatting while retaining the shell lint target", () => {
  const setup = syntheticInputs(platform, "scope/1", {
    source: shfmtCases[0].source,
    extras: [
      ["legacy.sh", "#!/bin/sh\necho ok\n"],
      [
        ".github/ci-workflows.yml",
        "version: 1\ndefaults:\n  shell.format:\n    exclusions: [legacy.sh]\n",
      ],
    ],
  });
  const result = buildValidationPlan(
    setup.invocation.binding.run,
    platform,
    setup.inputs,
    planDigest,
  );
  assert.equal(result.status, "planned");
  if (result.status === "planned") {
    const rows = result.plan.partitions.filter((p) =>
      p.sources.includes("legacy.sh"),
    );
    assert.deepEqual(
      Object.fromEntries(rows.map((p) => [p.capability, p.disposition])),
      { "shell.lint": "selected", "shell.format": "excluded" },
    );
  }
});

const offline = { status: "unavailable", code: "cache-miss" } as const;
test("unresolved dialect or applicable EditorConfig prevents host preparation", async () => {
  assert.ok(shfmtTool);
  for (const sample of [
    { source: "#!/bin/zsh\necho ok\n" },
    { source: "echo ok\n" },
    {
      source: shfmtCases[0].source,
      extras: [[".editorconfig", "[*]\nindent_size = 9\n"] as [string, string]],
    },
  ]) {
    const f = syntheticInputs(platform, "refuse/1", sample);
    let contacted = false;
    const result = await executeInternalAssignment(
      f.invocation,
      f.inputs,
      f.snapshot,
      shfmtTool,
      offline,
      async () => {
        contacted = true;
        return { terminal: "refused", selection: "none" };
      },
    );
    assert.equal(contacted, false);
    assert.equal(result.process.code, "admission-refused");
    assert.equal(result.host, undefined);
  }
});

const cachePath = process.env.CI_SHFMT_TEST_CACHE;
const native = privateHostExchange(() =>
  spawn(
    "/usr/bin/python3",
    ["-ISB", "tests/fixtures/internal-native-host.py"],
    { stdio: ["pipe", "pipe", "ignore"] },
  ),
);
async function restore() {
  assert.ok(shfmtTool && cachePath);
  const result = await provisionTool(
    shfmtTool,
    localToolCache(cachePath),
    "cache-only",
  );
  assert.ok(result.status === "provisioned" && result.cache === "verified-hit");
  return result;
}
test("verified upstream executable, exact synthetic input, real planner and blocked aggregate", {
  skip: !cachePath,
}, async () => {
  assert.ok(shfmtTool);
  for (const [index, example] of shfmtCases.entries()) {
    const f = formatterInputs(platform, `native/${index}`, example.source);
    const checked = await executeInternalAssignment(
      f.invocation,
      f.inputs,
      f.snapshot,
      shfmtTool,
      await restore(),
      native,
    );
    assert.equal(checked.process.cleanup, "confirmed");
    assert.equal(checked.validator, example.result);
    const gate = evaluateAggregate(
      checked.invocation,
      checked.outcome,
      {
        taskHosts: [checked.host],
        taskDeliveries: [checked.delivery],
        scannerHosts: [],
        scannerDeliveries: [],
      },
      planDigest,
    );
    assert.equal(
      gate.tasks.find((t) => t.capability === "shell.format")?.outcome,
      example.result === "output-limit"
        ? "error"
        : example.result === "formatted"
          ? "passed"
          : "failed",
    );
    if (example.result === "formatted")
      assert.deepEqual(gate.blockers, ["scanner"]);
    assert.equal(gate.scanner.outcome, "missing");
    assert.equal(gate.decision, "blocked");
    assert.ok(
      !JSON.stringify([checked.delivery, checked.host, gate]).includes(
        "PRIVATE_FIXTURE",
      ),
    );
  }
});
test("mounted identity substitution withdraws the formatter before native release", {
  skip: !cachePath,
}, async () => {
  assert.ok(shfmtTool);
  for (const index of [4, 5, 6, 7]) {
    const f = syntheticInputs(platform, "substitute/1", shfmtCases[0]);
    const alter: HostExchange = (prep, decide, deadline, signal) =>
      native(
        prep,
        (held) => {
          const fields = held.split(" ");
          fields[index] = index === 7 ? "mksh" : "0".repeat(64);
          return decide(fields.join(" "));
        },
        deadline,
        signal,
      );
    const checked = await executeInternalAssignment(
      f.invocation,
      f.inputs,
      f.snapshot,
      shfmtTool,
      await restore(),
      alter,
    );
    assert.equal(checked.process.code, "admission-refused");
    assert.equal(checked.process.cleanup, "confirmed");
    assert.equal(checked.delivery, undefined);
  }
});
test("real shfmt uses staged bytes across later checkout edits", {
  skip: !cachePath,
}, async (t) => {
  assert.ok(shfmtTool);
  const { root, git } = await makeRepository(t);
  const source = join(root, shfmtPath);
  await writeFile(source, shfmtCases[0].source);
  git(["add", "--", shfmtPath]);
  git(["commit", "-qm", "fixture"]);
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  const head = await repo.checkedOut();
  assert.ok(head);
  const revision = { ...head, repository: "fixture/shfmt" };
  const trusted = await repo.snapshot({ kind: "committed", revision });
  await writeFile(source, shfmtCases[1].source);
  git(["add", "--", shfmtPath]);
  await writeFile(source, shfmtCases[2].source);
  const snapshot = await repo.snapshot({ kind: "staged" });
  const run = {
    repository: revision.repository,
    event: "staged" as const,
    invocation: "index/1",
    candidate: snapshot.identity,
  };
  const invocation = establishInvocation(
    run,
    platform,
    planDigest(["scanner"]),
    planDigest,
  );
  const inputs = {
    candidate: loadConfiguration(snapshot),
    trusted: loadConfiguration(trusted),
    provenance: {
      source: "operator-pin",
      authority: "synthetic-owner",
      run,
      revision,
    },
    impact: { kind: "local" as const, discovery: discoverSnapshot(snapshot) },
  };
  await writeFile(source, "later checkout bytes\n");
  const checked = await executeInternalAssignment(
    invocation,
    inputs,
    snapshot,
    shfmtTool,
    await restore(),
    native,
  );
  assert.equal(checked.validator, "formatting");
  assert.equal(await readFile(source, "utf8"), "later checkout bytes\n");
  assert.equal(
    git(["show", `:${shfmtPath}`])
      .toString()
      .trimEnd(),
    shfmtCases[1].source.trimEnd(),
  );
});

test("cancelling the selected formatter at the held gate confirms withdrawal", {
  skip: !cachePath,
}, async () => {
  assert.ok(shfmtTool);
  const f = syntheticInputs(platform, "cancel/1", shfmtCases[0]);
  const controller = new AbortController();
  const cancel: HostExchange = (prepare, decide, deadline, signal) =>
    native(
      prepare,
      (held) => {
        controller.abort();
        return decide(held);
      },
      deadline,
      signal,
    );
  const checked = await executeInternalAssignment(
    f.invocation,
    f.inputs,
    f.snapshot,
    shfmtTool,
    await restore(),
    cancel,
    controller.signal,
  );
  assert.equal(checked.process.code, "cancelled");
  assert.equal(checked.process.cleanup, "confirmed");
  assert.equal(checked.delivery, undefined);
});

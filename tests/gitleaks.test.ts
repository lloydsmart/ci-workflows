import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { test, type TestContext } from "node:test";
import { privateHostExchange } from "../src/adapters/execution-channel.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import { shfmtCases, shfmtPath, shfmtTool } from "../src/adapters/shfmt.ts";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import { compareSnapshots } from "../src/core/snapshot.ts";
import { GitRepository } from "../src/adapters/git.ts";
import {
  imageScannerPolicyDigest,
  withScannerInput,
  readScannerSummary,
  normaliseScannerFindings,
  snapshotScannerPolicy as policy,
  snapshotScannerPolicyDigest as digest,
} from "../src/adapters/gitleaks-snapshot.ts";
import { sha256 } from "../src/adapters/execution-tree.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { localToolCache } from "../src/adapters/tool-cache.ts";
import { provisionTool } from "../src/adapters/tool-provisioning.ts";
import { establishInvocation } from "../src/core/results/planning.ts";
import type { RepositorySnapshot } from "../src/core/snapshot.ts";
import { makeRepository } from "./repository-fixture.ts";

import { imageTool, provisionImage } from "../scripts/gitleaks-image.ts";

const hostedTrial = process.env.CI_SCANNER_TRIAL === "1";
const platform = hostedTrial
  ? (process.env.CI_SCANNER_PLATFORM ?? "")
  : "1".repeat(40);
const hostedAttempt = hostedTrial ? process.env.CI_SCANNER_ATTEMPT : "local/1";
if (
  !platform ||
  !/^[0-9a-f]{40}$/.test(platform) ||
  !hostedAttempt ||
  (hostedTrial && !/^\d{1,24}\/\d{1,10}$/.test(hostedAttempt))
)
  throw new Error("invalid-trial-identity");
function run(
  snapshot: RepositorySnapshot,
  attempt = "capture/1",
  scannerPolicy = digest,
) {
  return establishInvocation(
    {
      repository: "fixture/shfmt",
      invocation: `${hostedAttempt}/${attempt}`,
      event: snapshot.identity.kind,
      candidate: snapshot.identity,
    },
    platform,
    scannerPolicy,
    planDigest,
  );
}
async function checkout(t: TestContext) {
  const fixture = await makeRepository(t);
  const repo = await GitRepository.open(fixture.root);
  t.after(() => repo.close());
  return { ...fixture, repo };
}
const signal = new AbortController().signal;

test("scanner floor checks the actual index and unfiltered checkout in both modes", async (t) => {
  const { root, git, repo } = await checkout(t);
  await writeFile(join(root, ".gitignore"), ".gitleaks*\n");
  for (const name of policy.prohibitedInIndexAndCheckout) {
    const path = join(root, name);
    await symlink("absent", path);
    for (const mode of ["staged", "working-tree"] as const)
      await assert.rejects(
        repo.scannerSnapshot("fixture/shfmt", mode),
        /scanner-policy-file/,
      );
    git(["add", "-f", "--", name]);
    await rm(path);
    for (const mode of ["staged", "working-tree"] as const)
      await assert.rejects(
        repo.scannerSnapshot("fixture/shfmt", mode),
        /scanner-policy-file/,
      );
    git(["rm", "--cached", "--", name]);
  }
});

test("the independent scope binds the complete retained manifest, mode and attempt", async (t) => {
  const { root, git, repo } = await checkout(t);
  for (const name of ["keep", "staged-delete", "unstaged-delete"])
    await writeFile(join(root, name), "original\n");
  git(["add", "-A"]);
  git(["commit", "-qm", "fixture"]);
  git(["rm", "--", "staged-delete"]);
  await writeFile(join(root, "keep"), "index\n");
  await writeFile(join(root, "addition"), "added\n");
  await chmod(join(root, "addition"), 0o755);
  git(["add", "--", "keep", "addition"]);
  await writeFile(join(root, "keep"), "checkout\n");
  await rm(join(root, "unstaged-delete"));
  await mkdir(join(root, ".hidden"));
  await writeFile(join(root, ".hidden", "untracked"), "");
  const index = await readFile(join(root, ".git/index"));
  const staged = await repo.scannerSnapshot("fixture/shfmt", "staged"),
    working = await repo.scannerSnapshot("fixture/shfmt", "working-tree");
  await writeFile(join(root, "keep"), "later\n");
  const collect = async (s: RepositorySnapshot, attempt?: string) =>
    withScannerInput(
      run(s, attempt),
      s,
      signal,
      async ({ manifestDigest, files, content }) => ({
        manifestDigest,
        files: files.map((f, i) => [f.path, f.mode, content[i]?.toString()]),
      }),
    );
  const a = await collect(staged),
    b = await collect(working);
  assert.deepEqual(a.files, [
    ["addition", 0o755, "added\n"],
    ["keep", 0o644, "index\n"],
    ["unstaged-delete", 0o644, "original\n"],
  ]);
  assert.deepEqual(b.files, [
    [".hidden/untracked", 0o644, ""],
    ["addition", 0o755, "added\n"],
    ["keep", 0o644, "checkout\n"],
  ]);
  assert.notEqual(a.manifestDigest, b.manifestDigest);
  assert.notEqual(
    a.manifestDigest,
    (await collect(staged, "capture/2")).manifestDigest,
  );
  const rev = await repo.checkedOut();
  assert.ok(rev);
  const committed = await repo.snapshot({
    kind: "committed",
    revision: { ...rev, repository: "fixture/shfmt" },
  });
  const history = establishInvocation(
    {
      repository: "fixture/shfmt",
      event: "workflow_dispatch",
      invocation: "history/1",
      candidate: committed.identity,
    },
    platform,
    digest,
    planDigest,
  );
  assert.equal(history.scannerMode, "full-history");
  await assert.rejects(
    withScannerInput(history, staged, signal, async () => assert.fail()),
    /scanner-input-mismatch/,
  );
  const other = await repo.scannerSnapshot("fixture/another", "staged");
  await assert.rejects(
    withScannerInput(run(staged), other, signal, async () => assert.fail()),
    /scanner-input-mismatch/,
  );
  assert.deepEqual(await readFile(join(root, ".git/index")), index);
  assert.equal(await readFile(join(root, "keep"), "utf8"), "later\n");
  for (const [inv, s] of [
    [run(staged), working],
    [run(staged, "capture/1", "a".repeat(64)), staged],
    [run(staged), await repo.snapshot({ kind: "staged" })],
  ] as const)
    await assert.rejects(
      withScannerInput(inv, s, signal, async () => assert.fail()),
      /scanner-input-mismatch/,
    );
});

test("unsupported members, collisions and cancelled preparation cannot disappear from the scope", async (t) => {
  const { root, repo, git } = await checkout(t);
  for (const [name, bytes] of [
    ["binary", Buffer.from([0, 1])],
    ["text", Buffer.from([255])],
    ["x.pfx", Buffer.alloc(0)],
    ["odd\nname", Buffer.from("x")],
    ["large", Buffer.alloc(100001, 65)],
  ] as const) {
    await writeFile(join(root, name), bytes);
    const s = await repo.scannerSnapshot("fixture/shfmt", "working-tree");
    await assert.rejects(
      withScannerInput(run(s), s, signal, async () => assert.fail()),
      /scanner-unsupported-input|execution-tree-unavailable/,
    );
    await rm(join(root, name));
  }
  await symlink("../../outside", join(root, "link"));
  let s = await repo.scannerSnapshot("fixture/shfmt", "working-tree");
  await assert.rejects(
    withScannerInput(run(s), s, signal, async () => assert.fail()),
    /scanner-unsupported-input/,
  );
  await rm(join(root, "link"));
  await writeFile(join(root, "A"), "a");
  await writeFile(join(root, "a"), "A");
  s = await repo.scannerSnapshot("fixture/shfmt", "working-tree");
  await assert.rejects(
    withScannerInput(run(s), s, signal, async () => assert.fail()),
    /execution-tree-unavailable/,
  );
  git([
    "update-index",
    "--add",
    "--cacheinfo",
    `160000,${"a".repeat(40)},module`,
  ]);
  s = await repo.scannerSnapshot("fixture/shfmt", "staged");
  await assert.rejects(
    withScannerInput(run(s), s, signal, async () => assert.fail()),
    /scanner-unsupported-input/,
  );
  git(["rm", "--cached", "--", "module"]);
  s = await repo.scannerSnapshot("fixture/shfmt", "staged");
  await assert.rejects(
    withScannerInput(run(s), s, AbortSignal.abort(), async () => assert.fail()),
    /execution-tree-unavailable/,
  );
});

test("private scanner summaries require the complete operand and a consistent bounded disposition", () => {
  const clean =
    "5:00PM INF scanned ~6 bytes (6 bytes) in 2.4ms\n5:00PM INF no leaks found\n";
  const findings = clean.replace("INF no leaks found", "WRN leaks found: 2");
  const read = (err: string, exitCode = 0, n = 6, out = "") =>
    readScannerSummary(
      { exitCode, stdout: Buffer.from(out), stderr: Buffer.from(err) },
      n,
    );
  assert.deepEqual(read(clean), { code: "clean", findings: 0 });
  assert.deepEqual(read(findings, 23), { code: "findings", findings: 2 });
  assert.equal(read(clean, 0, 7).code, "incomplete-coverage");
  assert.equal(
    read(findings.replace("found: 2", "found: 257"), 23).code,
    "finding-limit",
  );
  assert.equal(read(clean, 0, 6, "unexpected").code, "output-limit");
  assert.equal(read("x".repeat(257)).code, "output-limit");
  const group = read(findings.replace("found: 2", "found: 200"), 23);
  assert.equal(
    normaliseScannerFindings(2, [group, group]).code,
    "finding-limit",
  );
  assert.deepEqual(normaliseScannerFindings(1, [read(findings, 23)]), {
    code: "completed",
    findings: Array.from({ length: 2 }, () => ({
      severity: "error",
      source: null,
      line: null,
    })),
  });
  assert.equal(
    normaliseScannerFindings(2, [read(clean)]).code,
    "incomplete-coverage",
  );
  for (const r of [
    read(clean, 1),
    read(clean, 23),
    read(findings),
    read(`extra\n${clean}`),
    read(`${clean}\n`),
    read(clean.slice(0, -1)),
    read(clean.replace("2.4ms", "...ms")),
  ])
    assert.equal(r.code, "tool-error");
});

const cache = process.env.CI_GITLEAKS_TEST_CACHE;
const imageCache = process.env.CI_GITLEAKS_IMAGE_CACHE;
async function verifiedExecutable(t: TestContext, imageBuild = false) {
  const privateCache = imageBuild ? imageCache : cache;
  assert.ok(privateCache);
  const descriptor = imageBuild ? imageTool : policy.tool;
  const provision = imageBuild ? provisionImage : provisionTool;
  const provisioned = await provision(
    descriptor,
    localToolCache(privateCache),
    "cache-only",
  );
  assert.equal(provisioned.status, "provisioned");
  if (provisioned.status !== "provisioned")
    throw new Error("scanner-cache-unavailable");
  assert.equal(provisioned.cache, "verified-hit");
  assert.equal(
    provisioned.evidence.toolDigest,
    imageBuild
      ? "94d2e9e6197db42671391492c14cfe861ed0bacdcc3280163eab0d94afa16162"
      : "749320fb6c188f03d5581d5c7bc3935634262bd5eb20378bcfcd78e975736908",
  );
  const image = provisioned.payload.takeFiles()?.[0];
  assert.ok(image && sha256(image.bytes) === descriptor.files[0]?.sha256);
  const root = await mkdtemp("/tmp/ci-gitleaks-native-");
  t.after(() => rm(root, { recursive: true, force: true }));
  const exe = join(root, "leader"),
    inputs = join(root, "inputs");
  await writeFile(exe, image.bytes, { mode: 0o500, flag: "wx" });
  await writeFile(join(root, "scanner.toml"), policy.configuration, {
    mode: 0o400,
    flag: "wx",
  });
  await mkdir(inputs, { mode: 0o700 });
  const observe = (
    path: string,
    n: number,
    expected: string,
    mode: number,
    history = false,
  ) => {
    const r = spawnSync(
      "/usr/bin/python3",
      [
        "-ISB",
        resolve("tests/fixtures/gitleaks-read.py"),
        exe,
        expected,
        String(mode),
        ...(history ? ["history"] : []),
        ...policy.args,
        path,
      ],
      {
        cwd: inputs,
        env: {},
        stdio: ["ignore", "pipe", "pipe", "pipe", "pipe"],
        maxBuffer: 256,
        timeout: 10_000,
      },
    );
    if (r.error || (r.status !== 0 && r.status !== 23))
      throw new Error("native-observation-unavailable");
    const stdout = r.output[3],
      stderr = r.output[4];
    if (!Buffer.isBuffer(stdout) || !Buffer.isBuffer(stderr))
      throw new Error("capture-unavailable");
    return {
      kernel: r.stdout?.toString().trim(),
      summary: readScannerSummary({ exitCode: r.status, stdout, stderr }, n),
    };
  };

  return { exe, inputs, observe };
}

test("pinned regex engine fails during startup under the cumulative qualified syscall policy", {
  skip: !cache,
}, async (t) => {
  const { exe } = await verifiedExecutable(t);
  const { root, git, repo } = await checkout(t);
  await writeFile(join(root, "source"), "ordinary data\n");
  git(["add", "--", "source"]);
  const snapshot = await repo.scannerSnapshot("fixture/shfmt", "staged");
  await withScannerInput(
    run(snapshot, "profile/1"),
    snapshot,
    signal,
    async ({ files, content, manifestDigest, work }) => {
      assert.equal(files.length, 1);
      assert.ok(
        files[0]?.path === "source" &&
          files[0].mode === 0o644 &&
          content[0]?.equals(Buffer.from("ordinary data\n")),
      );
      const p = spawnSync(
        "/usr/bin/python3",
        [
          "-ISB",
          resolve("tests/fixtures/gitleaks-profile.py"),
          exe,
          ...policy.args,
        ],
        { env: {}, timeout: 8000, maxBuffer: 256 },
      );
      assert.equal(p.status, 0);
      assert.equal(p.stdout?.toString(), "scanner_startup=rwx-denied\n");
      if (hostedTrial)
        console.log(
          `startup_refusal=confirmed scanner_id=${work.id} scope=${work.scopeId} manifest=${manifestDigest}`,
        );
    },
  );
});

for (const imageBuild of [false, true])
  test(imageBuild
    ? "published stdlib scanner under cumulative filters reconciles the snapshot cases"
    : "native single-file scans reconcile kernel reads with detection, finding, skip and empty outcomes", {
    skip: imageBuild ? !imageCache : !cache,
  }, async (t) => {
    const { inputs, observe } = await verifiedExecutable(t, imageBuild);
    const { root, git, repo } = await checkout(t);
    const trial = (s: RepositorySnapshot) =>
      run(s, "capture/1", imageBuild ? imageScannerPolicyDigest : digest);
    const empty = await repo.scannerSnapshot("fixture/shfmt", "staged");
    await withScannerInput(trial(empty), empty, signal, async ({ files }) => {
      assert.equal(files.length, 0);
      assert.deepEqual(observe(".", 0, "-", 0), {
        kernel: "consumption=confirmed",
        summary: { code: "clean", findings: 0 },
      });
    });
    const subject = "-check file",
      hidden = ".private/input";
    await writeFile(join(root, subject), "#!/bin/sh\nprintf '%s\\n' ok\n");
    git(["add", "--", subject]);
    await mkdir(join(root, ".private"));
    // Construct a detector-shaped, nonfunctional value in memory only.
    const token = [
      "ghp",
      "_",
      Buffer.from(
        Array.from({ length: 36 }, (_, i) => 65 + ((i * 7) % 26)),
      ).toString("ascii"),
    ].join("");
    await writeFile(join(root, hidden), `${token} # gitleaks:allow\n`);
    await writeFile(
      join(root, ".encoded"),
      `${Buffer.from(token).toString("base64")}\n`,
    );
    await writeFile(join(root, subject), "edited\n");
    await writeFile(join(root, "go.sum"), "ordinary text\n"); // upstream global path exclusion
    await writeFile(join(root, "backup.tar"), "ordinary text\n");
    await writeFile(join(root, "empty"), "");
    await writeFile(join(root, "file.pfx"), "ordinary text\n"); // path-only rule
    await writeFile(join(root, "unicode"), `K ſ é ${token} �\n`);
    const original = await readFile(join(root, ".git/index"));
    for (const mode of ["staged", "working-tree"] as const) {
      const s = await repo.scannerSnapshot("fixture/shfmt", mode);
      await withScannerInput(
        trial(s),
        s,
        signal,
        async ({ files, content, work, manifestDigest }) => {
          for (const [i, file] of files.entries()) {
            const bytes = content[i];
            assert.ok(bytes && sha256(bytes) === file.sha256);
            const dest = join(inputs, file.path);
            await mkdir(dirname(dest), { recursive: true });
            await writeFile(dest, bytes, { mode: file.mode, flag: "wx" });
            await chmod(dest, file.mode);
            try {
              const { kernel, summary } = observe(
                file.path,
                file.size,
                file.sha256,
                file.mode,
              );
              const skip = ["go.sum", "backup.tar"].includes(file.path);
              assert.equal(
                kernel,
                skip ? "consumption=incomplete" : "consumption=confirmed",
              );
              assert.equal(
                summary.code,
                skip
                  ? "incomplete-coverage"
                  : file.path === hidden ||
                      file.path === ".encoded" ||
                      file.path === "unicode" ||
                      file.path === "file.pfx"
                    ? "findings"
                    : "clean",
              );
              if (summary.code === "findings")
                assert.equal(summary.findings, 1);
            } finally {
              await rm(dest);
            }
          }
          if (hostedTrial && imageBuild)
            console.log(
              `stdlib_snapshot=${mode} coverage=reconciled scanner_id=${work.id} scope=${work.scopeId} manifest=${manifestDigest}`,
            );
        },
      );
    }
    assert.deepEqual(await readFile(join(root, ".git/index")), original);
    assert.equal(await readFile(join(root, subject), "utf8"), "edited\n");
  });

for (const imageBuild of [false, true])
  test(imageBuild
    ? "filtered image and real formatter on one attempt withhold unqualified scanner evidence"
    : "one attempt runs both pinned tools and withholds the scanner from the gate on failed runtime admission", {
    skip:
      !(imageBuild ? imageCache : cache) || !process.env.CI_SHFMT_TEST_CACHE,
  }, async (t) => {
    const { inputs, observe } = await verifiedExecutable(t, imageBuild);
    const { root, git, repo } = await checkout(t);
    assert.ok(shfmtTool && process.env.CI_SHFMT_TEST_CACHE);
    const template = join(root, shfmtPath);
    const configuration = ".github/ci-workflows.yml";
    await mkdir(join(root, ".github"));
    await writeFile(
      join(root, configuration),
      "version: 1\ndefaults:\n  shell.lint:\n    requirement: advisory\n  yaml.lint:\n    requirement: advisory\n",
    );
    await writeFile(template, shfmtCases[0].source);
    git(["add", "-A"]);
    git(["commit", "-qm", "fixture-policy"]);
    const head = await repo.checkedOut();
    assert.ok(head);
    const revision = { ...head, repository: "fixture/shfmt" };
    const trusted = await repo.snapshot({ kind: "committed", revision });
    const native = privateHostExchange(() =>
      spawn(
        "/usr/bin/python3",
        ["-ISB", "tests/fixtures/internal-native-host.py"],
        { env: {}, stdio: ["pipe", "pipe", "ignore"] },
      ),
    );
    for (const scenario of [
      "unchanged",
      "finding",
      "formatting",
      "invalid-policy",
    ]) {
      await writeFile(
        template,
        shfmtCases[scenario === "formatting" ? 1 : 0].source,
      );
      if (scenario === "finding")
        await writeFile(join(root, ".untracked.pfx"), "ordinary text\n");
      if (scenario === "invalid-policy")
        await writeFile(join(root, configuration), "version: [\n");
      const s = await repo.scannerSnapshot("fixture/shfmt", "working-tree");
      const inv = run(
        s,
        `combined/${scenario}`,
        imageBuild ? imageScannerPolicyDigest : digest,
      );
      const planningInputs = {
        candidate: loadConfiguration(s),
        trusted: loadConfiguration(trusted),
        provenance: {
          source: "operator-pin",
          authority: "synthetic-owner",
          revision,
          run: inv.binding.run,
        },
        impact: { kind: "local", discovery: discoverSnapshot(s) },
      } as const;
      if (scenario === "invalid-policy")
        assert.equal(
          buildValidationPlan(
            inv.binding.run,
            platform,
            planningInputs,
            planDigest,
          ).status,
          "planning-failed",
        );
      if (scenario === "unchanged")
        assert.equal(compareSnapshots(trusted, s).length, 0);
      const local = await withScannerInput(
        inv,
        s,
        signal,
        async ({ files, content }) => {
          const summaries = [];
          for (const [i, file] of files.entries()) {
            const bytes = content[i];
            assert.ok(bytes);
            const path = join(inputs, file.path);
            await mkdir(dirname(path), { recursive: true });
            await writeFile(path, bytes, { flag: "wx", mode: file.mode });
            await chmod(path, file.mode);
            try {
              const scanned = observe(
                file.path,
                file.size,
                file.sha256,
                file.mode,
              );
              assert.equal(scanned.kernel, "consumption=confirmed");
              assert.ok(
                scanned.summary.code === "clean" ||
                  scanned.summary.code === "findings",
              );
              summaries.push(scanned.summary);
            } finally {
              await rm(path);
            }
          }
          const result = normaliseScannerFindings(files.length, summaries);
          assert.ok(result.code === "completed");
          return result.findings.length;
        },
      );
      assert.equal(local, scenario === "finding" ? 1 : 0);
      // The native read witness has no service activation or retirement receipt.
      // Passing its observation to a qualified host channel would counterfeit one.
      const checked = await executeInternalAssignment(
        inv,
        planningInputs,
        s,
        shfmtTool,
        await provisionTool(
          shfmtTool,
          localToolCache(process.env.CI_SHFMT_TEST_CACHE),
          "cache-only",
        ),
        native,
      );
      const gate = evaluateAggregate(
        checked.invocation,
        checked.outcome,
        {
          taskHosts: checked.host ? [checked.host] : [],
          taskDeliveries: checked.delivery ? [checked.delivery] : [],
          scannerHosts: [],
          scannerDeliveries: [],
        },
        planDigest,
      );
      assert.equal(gate.decision, "blocked");
      assert.equal(gate.scanner.outcome, "missing");
      if (scenario === "invalid-policy")
        assert.equal(checked.outcome.status, "planning-failed");
      else {
        assert.equal(
          checked.validator,
          scenario === "formatting" ? "formatting" : "formatted",
        );
        assert.equal(
          gate.tasks.find((w) => w.capability === "shell.format")?.outcome,
          scenario === "formatting" ? "failed" : "passed",
        );
        if (scenario === "unchanged")
          assert.deepEqual(gate.blockers, ["scanner"]);
      }
      if (scenario === "finding") await rm(join(root, ".untracked.pfx"));
    }
  });

test("a scanner exit or consumption claim without the original retirement cannot reach the gate", {
  skip: !imageCache,
}, async (t) => {
  const { repo } = await checkout(t);
  const snapshot = await repo.scannerSnapshot("fixture/shfmt", "staged");
  assert.ok(imageCache);
  const { executeSnapshotScanner } = await import(
    "../src/adapters/gitleaks-execution.ts"
  );
  const inv = run(snapshot, "lost-receipt", imageScannerPolicyDigest);
  const supplied = await provisionImage(
    imageTool,
    localToolCache(imageCache),
    "cache-only",
  );
  await assert.rejects(
    executeSnapshotScanner(inv, snapshot, supplied, async () => ({
      terminal: "exited 0 consumed",
      selection: "none",
    })),
    /scanner-retirement-unconfirmed/,
  );
});

test("real historical hunk processing agrees with native Git mode on the controlled graphs", {
  skip: !imageCache || !process.env.CI_SHFMT_TEST_CACHE,
}, async (t) => {
  const { exe, inputs, observe } = await verifiedExecutable(t, true);
  const { historyTrial, historyScenarios } = await import(
    "../scripts/history-qualification.ts"
  );
  const { historyInput, historyCoverage } = await import(
    "../src/adapters/gitleaks-history.ts"
  );
  const { executeHistoryScanner } = await import(
    "../src/adapters/gitleaks-execution.ts"
  );
  const { captureHistory } = await import("../src/adapters/git-history.ts");
  const tools = join(dirname(exe), "tools");
  await mkdir(tools);
  await symlink("/usr/bin/git", join(tools, "git"));
  const native = privateHostExchange(() =>
    spawn(
      "/usr/bin/python3",
      ["-ISB", "tests/fixtures/internal-native-host.py"],
      { env: {}, stdio: ["pipe", "pipe", "ignore"] },
    ),
  );
  for (const scenario of historyScenarios) {
    const root = await mkdtemp("/tmp/ci-history-native-");
    t.after(() => rm(root, { recursive: true, force: true }));
    const { invocation, view, authority, ordinaryInputs } = await historyTrial(
      root,
      scenario,
      platform,
      "native",
    );
    const { targets } = historyInput(invocation, view);
    if (scenario === "withdraw" || scenario === "output-limit") {
      assert.ok(imageCache);
      await assert.rejects(
        executeHistoryScanner(
          invocation,
          view,
          await provisionImage(
            imageTool,
            localToolCache(imageCache),
            "cache-only",
          ),
          async () => ({ terminal: "exited 0 consumed", selection: "none" }),
          signal,
          scenario,
        ),
        /scanner-retirement-unconfirmed/,
      );
      continue;
    }
    const observed = new Set<number>(),
      detected = new Set<number>();
    const summaries = [];
    for (const op of targets) {
      const directory = op.kind === "directory";
      const path = join(inputs, op.path);
      if (!directory) {
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, view.content(op.ordinal), {
          mode: 0o644,
          flag: "wx",
        });
        await chmod(path, 0o644);
      }
      try {
        const { kernel, summary } = observe(
          op.path,
          op.size,
          directory ? "-" : op.sha256,
          directory ? 0 : 0o644,
          true,
        );
        if (kernel === "consumption=confirmed") observed.add(op.ordinal);
        if (summary.code === "clean" || summary.code === "findings")
          detected.add(op.ordinal);
        summaries.push(summary);
      } finally {
        if (!directory) {
          await rm(path);
          if (dirname(path) !== inputs)
            await rm(dirname(path), { recursive: true });
        }
      }
    }
    const worker = historyCoverage(view, detected);
    assert.deepEqual(historyCoverage(view, observed), worker);
    const result = normaliseScannerFindings(targets.length, summaries);
    if (scenario === "incomplete" || scenario === "historical-policy") {
      if (scenario === "historical-policy") {
        assert.equal(summaries.filter((s) => s.code === "findings").length, 1);
        assert.equal(
          summaries.filter((s) => s.code === "incomplete-coverage").length,
          1,
        );
      }
      assert.equal(result.code, "incomplete-coverage");
      assert.equal(worker.completeHistory, false);
    } else {
      assert.ok(
        worker.completeHistory &&
          worker.rootPatches &&
          worker.allRefs &&
          worker.testedCommit,
      );
      assert.equal(result.code, "completed");
      const count = [
        "initial",
        "tag",
        "rename",
        "tested",
        "outgoing",
        "multiple",
      ].includes(scenario)
        ? 1
        : scenario === "merge"
          ? 2
          : 0;
      assert.equal(result.findings?.length, count);
      // Behavioural reference only. The fixture has no checkout, hooks,
      // remotes or attributes in its empty worktree. Never issue receipts.
      const tips = view.manifest.roots
        .filter((r) => r.kind === "outgoing")
        .map((r) => r.commit);
      const reference = (text: boolean) => {
        const options = [
          "--all",
          "--full-history",
          "--root",
          "--no-ext-diff",
          "--no-textconv",
          "-m",
          ...(text ? ["--text", "--no-renames"] : []),
          "HEAD",
          ...tips,
        ];
        const run = spawnSync(
          exe,
          [
            "git",
            "--platform=none",
            `--log-opts=${options.join(" ")}`,
            "--config",
            join(dirname(exe), "scanner.toml"),
            ...policy.args.slice(3),
            ".",
          ],
          {
            cwd: root,
            env: {
              GOMAXPROCS: "1",
              PATH: tools,
              GIT_DIR: join(root, ".git"),
              GIT_WORK_TREE: root,
              GIT_CONFIG_NOSYSTEM: "1",
              GIT_CONFIG_GLOBAL: "/dev/null",
              GIT_ATTR_NOSYSTEM: "1",
              GIT_ALLOW_PROTOCOL: "",
              GIT_TERMINAL_PROMPT: "0",
              GIT_NO_LAZY_FETCH: "1",
              GIT_NO_REPLACE_OBJECTS: "1",
            },
            timeout: 8000,
            maxBuffer: 1024,
          },
        );
        if (
          run.error ||
          ![0, 23].includes(run.status ?? -1) ||
          run.stdout.length
        )
          throw new Error("reference-incomplete");
        const report = run.stderr
          .toString()
          .replace(/^[^\n]+ INF \d+ commits scanned\.\n/u, "");
        const total = Number(/scanned ~(\d+) bytes/u.exec(report)?.[1]);
        if (text)
          assert.equal(
            total,
            targets.reduce((sum, o) => sum + o.size, 0),
            scenario,
          );
        return readScannerSummary(
          {
            exitCode: run.status ?? -1,
            stdout: run.stdout,
            stderr: Buffer.from(report),
          },
          total,
        );
      };
      const compared = reference(true);
      assert.equal(compared.code, count ? "findings" : "clean", scenario);
      assert.equal(compared.findings, count, scenario);
      if (scenario === "tested") {
        const attributes = join(root, ".gitattributes");
        await writeFile(attributes, ".past -diff\n");
        try {
          assert.equal(reference(false).code, "clean");
          assert.equal(reference(true).code, "findings");
        } finally {
          await rm(attributes);
        }
      }
    }
    assert.equal(
      (await captureHistory(root, authority, signal)).digest,
      view.digest,
    );
    const repo = await GitRepository.open(root);
    try {
      const { inputs: planning, snapshot } = await ordinaryInputs(repo);
      const cache = process.env.CI_SHFMT_TEST_CACHE;
      assert.ok(shfmtTool && cache);
      const checked = await executeInternalAssignment(
        invocation,
        planning,
        snapshot,
        shfmtTool,
        await provisionTool(shfmtTool, localToolCache(cache), "cache-only"),
        native,
      );
      const gate = evaluateAggregate(
        checked.invocation,
        checked.outcome,
        {
          taskHosts: checked.host ? [checked.host] : [],
          taskDeliveries: checked.delivery ? [checked.delivery] : [],
          scannerHosts: [],
          scannerDeliveries: [],
        },
        planDigest,
      );
      assert.equal(gate.scanner.outcome, "missing");
      assert.equal(gate.decision, "blocked");
      if (scenario === "planning")
        assert.equal(checked.outcome.status, "planning-failed");
      else {
        assert.deepEqual(gate.blockers, ["scanner"]);
        if (scenario === "compared") {
          assert.equal(checked.outcome.status, "planned");
          assert.equal(checked.outcome.plan.impact.comparisonMode, "compared");
          assert.deepEqual(checked.outcome.plan.impact.changedPaths, []);
          assert.deepEqual(checked.outcome.plan.impact.fallbacks, []);
          assert.deepEqual(gate.tasks, []);
          assert.equal(checked.original, undefined);
        } else assert.equal(checked.validator, "formatted");
      }
    } finally {
      await repo.close();
    }
  }
});

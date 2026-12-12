import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import {
  buildHistory,
  checkHistorySubstitutions,
  historyTrial,
} from "../scripts/history-qualification.ts";
import { GitRepository } from "../src/adapters/git.ts";
import {
  captureHistory,
  historyLimits,
  type HistoryAuthority,
} from "../src/adapters/git-history.ts";
import { addedHunks } from "../src/adapters/git-history-patch.ts";
import {
  historyCoverage,
  historyInput,
  historyPolicyDigest,
} from "../src/adapters/gitleaks-history.ts";
import { imageScannerPolicyDigest } from "../src/adapters/gitleaks-snapshot.ts";
import { historicalFinding } from "../src/adapters/gitleaks-execution.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { shfmtPath } from "../src/adapters/shfmt.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import { objectId } from "../src/core/revision.ts";
import {
  establishInvocation,
  expectPlanningOutcome,
} from "../src/core/results/planning.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import {
  reconcileEvidence,
  scannerWorkExpectation,
  taskExpectation,
} from "../src/core/results/evidence.ts";
import { reviewedFile } from "./planning-fixture.ts";
import { fixtureGit, makeRepository } from "./repository-fixture.ts";
import { successfulWork } from "./results-fixture.ts";

const signal = new AbortController().signal;
const platform = "1".repeat(40);
const repository = "fixture/shfmt";
async function temporary(t: TestContext) {
  const root = await mkdtemp("/tmp/ci-histories-");
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
function requireId(value: string) {
  const oid = objectId(value);
  if (!oid) throw new Error("invalid-fixture");
  return oid;
}
const digest = (root: string) =>
  fixtureGit(root, [
    "for-each-ref",
    "--format=%(refname) %(objectname)",
  ]).toString();
function authority(root: string): HistoryAuthority {
  const read = (expr: string) =>
    requireId(fixtureGit(root, ["rev-parse", expr]).toString().trim());
  const tested = {
    commit: read("HEAD"),
    tree: read("HEAD^{tree}"),
    repository,
  };
  return {
    tested,
    refs: [{ name: "refs/heads/main", target: tested.commit }],
    outgoing: null,
  };
}

for (const format of ["sha1", "sha256"])
  test(`${format} keeps detached tested, force, new annotated tag and deletion identities independent of source lifetime`, async (t) => {
    const root = await temporary(t);
    const { authority: required } = buildHistory(root, "multiple", format);
    const view = await captureHistory(root, required, signal);
    const {
      roots,
      commits,
      required: { updates },
      operands,
      objects,
    } = view.manifest;
    assert.equal(updates.length, 3);
    assert.equal(updates[1]?.tip, null);
    assert.equal(updates[2]?.old, null);
    assert.equal(roots.filter((r) => r.kind === "outgoing").length, 2);
    assert.equal(objects.filter((o) => o.type === "tag").length, 1);
    assert.ok(
      roots.some((r) => r.kind === "outgoing" && r.target !== r.commit),
    );
    assert.equal(commits.length, 4);
    assert.ok(!required.refs.some((r) => r.target === required.tested.commit));
    assert.ok(Object.isFrozen(view.manifest.operands[0]));
    const ordinal = operands.findIndex(
      (o) => o.path === ".past" && o.size === historicalFinding.length,
    );
    assert.equal(operands[ordinal]?.mode, "100755");
    const before = view.object(required.tested.commit);
    view.content(ordinal).fill(0);
    view.object(required.tested.commit).fill(0);
    await rename(join(root, ".git", "objects"), join(root, "moved"));
    assert.deepEqual(view.object(required.tested.commit), before);
    assert.ok(view.content(ordinal).equals(Buffer.from(historicalFinding)));
  });

test("zero-context fragments preserve paths, mode, CRLF, pure additions, deletions and final lines", async (t) => {
  const { root, git } = await makeRepository(t);
  const path = join(root, ".hidden");
  await writeFile(path, "old\nsame\nlast\n");
  git(["add", "-A"]);
  git(["commit", "-qm", "initial"]);
  await writeFile(path, "new\r\nsame\nend");
  await chmod(path, 0o755);
  git(["add", "-A"]);
  git(["commit", "-qm", "two changes"]);
  await rename(path, join(root, "moved.pfx"));
  git(["add", "-A"]);
  git(["commit", "-qm", "rename"]);
  const repo = authority(root);
  const index = await readFile(join(root, ".git/index")),
    config = await readFile(join(root, ".git/config")),
    refs = digest(root);
  await writeFile(join(root, "moved.pfx"), "dirty\n");
  const view = await captureHistory(root, repo, signal);
  assert.deepEqual(
    view.manifest.operands.map((o, i) => [
      o.path,
      o.start,
      view.content(i).toString(),
    ]),
    [
      ["moved.pfx", 1, "new\r\nsame\nend"],
      [".hidden", 1, "new\r\n"],
      [".hidden", 3, "end"],
      [".hidden", 1, "old\nsame\nlast\n"],
    ],
  );
  assert.deepEqual(await readFile(join(root, ".git/index")), index);
  assert.deepEqual(await readFile(join(root, ".git/config")), config);
  assert.equal(digest(root), refs);
  assert.equal(await readFile(join(root, "moved.pfx"), "utf8"), "dirty\n");
});

test("malformed, omitted, invented and truncated hunks cannot verify both original blobs", () => {
  const old = { id: "a", bytes: Buffer.from("first\nsame\nlast\n") },
    next = { id: "b", bytes: Buffer.from("new\nsame\nend\n") };
  const prefix = "diff --git a/a b/b\nindex a..b 100644\n--- a/a\n+++ b/b\n";
  const first = "@@ -1 +1 @@\n-first\n+new\n",
    last = "@@ -3 +3 @@\n-last\n+end\n";
  const parse = (body: string) =>
    addedHunks(old, next, Buffer.from(prefix + body));
  assert.equal(parse(first + last).length, 2);
  for (const body of [
    "",
    first,
    last,
    last + first,
    first + last.slice(0, -1),
    first + first + last,
    first + last.replace("end", "other"),
    `${first + last}extra\n`,
    first + last.replace("+3", "+2"),
  ])
    assert.throws(() => parse(body), /history-patch-incomplete/);
});

test("history identities and graph coverage cannot cross manifests, modes, or attempts", async (t) => {
  const root = await temporary(t);
  const {
    view,
    invocation,
    authority: source,
  } = await historyTrial(root, "multiple", platform, "original");
  const { work, targets } = historyInput(invocation, view);
  const issued = invocation.binding.run;
  const missing = await captureHistory(
    root,
    { ...source, outgoing: `${source.outgoing?.split("\n")[0]}\n` },
    signal,
  );
  assert.throws(
    () => historyInput(invocation, missing),
    /history-input-mismatch/,
  );
  assert.throws(
    () => historyInput(invocation, { ...view }),
    /history-input-mismatch/,
  );
  assert.throws(
    () =>
      establishInvocation(issued, platform, historyPolicyDigest, planDigest),
    /manifest/,
  );
  const all = new Set(targets.map((op) => op.ordinal));
  const omitted = new Set(all);
  const tip = targets.find(
    (o) => o.path === ".past" && o.size === historicalFinding.length,
  );
  assert.ok(tip);
  omitted.delete(tip.ordinal);
  const partial = historyCoverage(view, omitted);
  assert.ok(
    !partial.completeHistory &&
      partial.rootPatches &&
      partial.testedCommit &&
      partial.allRefs,
  );
  for (const edge of view.manifest.edges) {
    const remaining = new Set(all);
    for (const n of edge.operands) remaining.delete(n);
    const coverage = historyCoverage(view, remaining);
    assert.ok(!coverage.completeHistory);
    if (!edge.parent) assert.ok(!coverage.rootPatches && !coverage.allRefs);
    if (edge.commit === source.tested.commit) assert.ok(!coverage.testedCommit);
  }
  const changed = establishInvocation(
    issued,
    platform,
    historyPolicyDigest,
    planDigest,
    missing.digest,
  );
  const stale = establishInvocation(
    { ...issued, invocation: "different" },
    platform,
    historyPolicyDigest,
    planDigest,
    view.digest,
  );
  for (const other of [
    historyInput(changed, missing).work,
    historyInput(stale, view).work,
    ...(["staged", "working-tree"] as const).map((mode) =>
      scannerWorkExpectation(
        work.id,
        mode,
        imageScannerPolicyDigest,
        planDigest,
      ),
    ),
  ]) {
    assert.notEqual(other.scopeId, work.scopeId);
    const row = {
      version: 1,
      id: work.id,
      scopeId: other.scopeId,
      completion: "execution-error",
      contract: null,
      findings: null,
      coverage: null,
    };
    const result = evaluateAggregate(
      invocation,
      null,
      {
        taskHosts: [],
        taskDeliveries: [],
        scannerHosts: [],
        scannerDeliveries: [{ id: work.id, producer: "fixture", report: row }],
      },
      planDigest,
    );
    assert.ok(result.evidenceErrors.scanner.includes("malformed-report"));
    assert.equal(result.decision, "blocked");
  }
});

test("multiple-update qualification rejects a substituted manifest and a stale attempt independently", async (t) => {
  const root = await temporary(t);
  const trial = await historyTrial(root, "multiple", platform, "original");
  const { work } = historyInput(trial.invocation, trial.view);
  const original = successfulWork(work);
  const { report } = original.delivery;
  assert.equal(report.completion, "completed");
  const delivery = {
    ...original.delivery,
    report: {
      ...report,
      contract: "violated",
      findings: [{ severity: "error", source: null, line: null }],
    },
  } as const;
  const matched = reconcileEvidence([work], [delivery], [original.host]);
  assert.deepEqual(matched.errors, []);
  assert.equal(matched.outcomes[0]?.coverageComplete, true);
  assert.equal(matched.outcomes[0]?.findings?.length, 1);
  assert.equal(matched.outcomes[0]?.outcome, "failed");

  const checks = await checkHistorySubstitutions(
    root,
    trial,
    "original",
    delivery,
    original.host,
    signal,
  );
  assert.deepEqual(
    checks.map(({ kind }) => kind),
    ["manifest", "attempt"],
  );
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  const { inputs } = await trial.ordinaryInputs(repo);
  for (const { kind, invocation, work: expected } of checks) {
    const { run } = invocation.binding;
    const outcome = buildValidationPlan(
      run,
      platform,
      {
        ...inputs,
        provenance: { ...inputs.provenance, run },
        invocations: reviewedFile(run, "shell.format", shfmtPath),
      },
      planDigest,
    );
    assert.equal(outcome.status, "planned");
    const selected = expectPlanningOutcome(invocation, outcome);
    const ordinary = outcome.plan.tasks
      .filter((task) => task.invocation.readiness === "ready")
      .map((task) =>
        successfulWork(taskExpectation(outcome.plan, task, planDigest)),
      );
    const gate = (scanner: typeof original) =>
      evaluateAggregate(
        selected,
        outcome,
        {
          taskHosts: ordinary.map(({ host }) => host),
          taskDeliveries: ordinary.map(({ delivery }) => delivery),
          scannerHosts: [scanner.host],
          scannerDeliveries: [scanner.delivery],
        },
        planDigest,
      );
    assert.equal(gate(successfulWork(expected)).decision, "passed");
    // Even a clean report for the original work must fail reconciliation.
    for (const rejected of [gate(original), gate({ ...original, delivery })]) {
      assert.equal(rejected.decision, "blocked");
      assert.deepEqual(rejected.blockers, ["scanner-evidence", "scanner"]);
      assert.deepEqual(
        rejected.evidenceErrors.scanner,
        kind === "manifest"
          ? ["malformed-host", "malformed-report"]
          : ["unexpected-host", "unexpected-report"],
      );
      assert.equal(
        rejected.scanner.outcome,
        kind === "manifest" ? "error" : "missing",
      );
      assert.equal(
        rejected.scanner.reason,
        kind === "manifest" ? "malformed-report" : "missing-host",
      );
      assert.equal(rejected.scanner.evidence?.blocking, true);
      assert.equal(rejected.scanner.evidence?.coverageComplete, null);
      assert.equal(rejected.scanner.evidence?.reportedCoverage, null);
      assert.equal(rejected.scanner.evidence?.hostCoverage, null);
      assert.equal(rejected.scanner.evidence?.findings, null);
    }
  }
});

test("ambiguous or changed inventories, invalid updates, shallow state and foreign stores cannot be accepted", async (t) => {
  const root = await temporary(t);
  const { authority: required } = buildHistory(root, "multiple");
  const [main, remote] = required.refs;
  assert.ok(main && remote);
  const reject = (change: Partial<HistoryAuthority> = {}) =>
    assert.rejects(
      captureHistory(root, { ...required, ...change }, signal),
      /^Error: history-incomplete$/,
    );
  await reject({ refs: [main] });
  await reject({ refs: [main, remote, remote] });
  await reject({ refs: [main, { ...remote, target: required.tested.commit }] });
  await reject({
    tested: {
      ...required.tested,
      tree: main.target as typeof required.tested.tree,
    },
  });
  const zeros = "0".repeat(40),
    bad = "d".repeat(40);
  for (const outgoing of [
    "",
    "bad\n",
    `(delete) ${zeros} refs/heads/new ${zeros}\n`,
    `HEAD ${zeros} refs/heads/new ${main.target}\n`,
    `HEAD ${main.target} refs/heads/x ${zeros}\n`,
    `${bad} ${bad} refs/heads/new ${zeros}\n`,
    `HEAD ${required.tested.commit} refs/heads/../new ${zeros}\n`,
    String(required.outgoing).repeat(2),
  ])
    await reject({ outgoing });
  const moving = { ...required };
  const pending = captureHistory(root, moving, signal);
  moving.outgoing = null;
  await assert.rejects(pending, /history-incomplete/);
  const admin = join(root, ".git");
  await mkdir(join(admin, "info"), { recursive: true });
  for (const name of [
    "shallow",
    "objects/info/alternates",
    "info/grafts",
    "objects/pack/incomplete.promisor",
  ]) {
    await writeFile(join(admin, name), `${main.target}\n`);
    await reject();
    await rm(join(admin, name));
  }
  const git = (args: string[]) => fixtureGit(root, args);
  git(["update-ref", `refs/replace/${main.target}`, required.tested.commit]);
  await reject();
  git(["update-ref", "-d", `refs/replace/${main.target}`]);
  git(["update-ref", "-d", remote.name]);
  await reject();
});

test("missing and substituted raw objects of every type fail before release", async (t) => {
  const root = await temporary(t);
  const { authority: source } = buildHistory(root, "tag");
  const view = await captureHistory(root, source, signal);
  const location = (id: string) =>
    join(root, ".git/objects", id.slice(0, 2), id.slice(2));
  for (const type of ["commit", "tree", "blob", "tag"]) {
    const item = view.manifest.objects.find((o) => o.type === type);
    const substitute = view.manifest.objects.find(
      (o) => o.id !== item?.id && (o.type === type || type === "tag"),
    );
    assert.ok(item && substitute);
    const path = location(item.id);
    await rename(path, `${path}.saved`);
    await assert.rejects(
      captureHistory(root, source, signal),
      /history-incomplete/,
    );
    await writeFile(path, await readFile(location(substitute.id)));
    await assert.rejects(
      captureHistory(root, source, signal),
      /history-incomplete/,
    );
    await rename(`${path}.saved`, path);
  }
});

test("every capture ceiling and cancellation fail closed with no partial view", async (t) => {
  const root = await temporary(t);
  const { authority: source } = buildHistory(root, "merge");
  for (const key of [
    "refs",
    "commits",
    "edges",
    "objects",
    "treeEntries",
    "pathBytes",
    "objectBytes",
    "retainedBytes",
    "patchBytes",
    "depth",
    "operands",
    "captureMs",
  ]) {
    await assert.rejects(
      captureHistory(root, source, signal, { [key]: 1 }),
      /history-incomplete/,
      key,
    );
  }
  await assert.rejects(
    captureHistory(root, source, signal, {
      objects: historyLimits.objects + 1,
    }),
    /history-incomplete/,
  );
  await assert.rejects(
    captureHistory(root, source, AbortSignal.abort()),
    /history-cancelled/,
  );
});

test("root policy remains prohibited while past policy, baseline and ignore paths are retained as data", async (t) => {
  const { root, git } = await makeRepository(t);
  const names = [".gitleaks.toml", ".gitleaksignore", "baseline.json"];
  for (const name of names) await writeFile(join(root, name), "untrusted\n");
  git(["add", "-A"]);
  git(["commit", "-qm", "old"]);
  const first = authority(root);
  git(["rm", "-q", ...names]);
  git(["commit", "-qm", "remove"]);
  const clean = authority(root);
  const view = await captureHistory(root, clean, signal);
  assert.deepEqual(
    view.manifest.operands.filter((o) => o.path !== ".").map((o) => o.path),
    names,
  );
  for (const name of names.slice(0, 2)) {
    await symlink("missing", join(root, name));
    await assert.rejects(
      captureHistory(root, clean, signal),
      /history-incomplete/,
    );
    await rm(join(root, name));
    git(["read-tree", first.tested.tree]);
    await assert.rejects(
      captureHistory(root, clean, signal),
      /history-incomplete/,
    );
    git(["read-tree", clean.tested.tree]);
  }
  git(["update-ref", "HEAD", first.tested.commit]);
  await assert.rejects(
    captureHistory(root, first, signal),
    /history-incomplete/,
  );
});

test("binary, invalid UTF-8, links and gitlinks never become successful empty patches", async (t) => {
  const { root, git } = await makeRepository(t);
  for (const [mode, bytes] of [
    ["100644", Buffer.from([0])],
    ["100644", Buffer.from([255])],
    ["120000", Buffer.from("outside")],
    ["160000", Buffer.alloc(0)],
  ] as const) {
    const id =
      mode === "160000"
        ? "b".repeat(40)
        : git(["hash-object", "-w", "--stdin"], bytes).toString().trim();
    git(["update-index", "--add", "--cacheinfo", `${mode},${id},input`]);
    git(["commit", "-qm", "unsupported"]);
    await assert.rejects(
      captureHistory(root, authority(root), signal),
      /history-incomplete/,
    );
  }
});

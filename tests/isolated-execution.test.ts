import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import {
  chmod,
  mkdir,
  mkdtemp,
  rm,
  writeFile,
  readdir,
  readlink,
  readFile,
  rename,
} from "node:fs/promises";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import {
  probeBytes,
  probeDescriptor,
  provisionProbe,
  syntheticInputs,
} from "../scripts/internal-assignment.ts";
import {
  privateHostExchange,
  type HostExchange,
} from "../src/adapters/execution-channel.ts";
import {
  takeStaticClosure,
  runtimeDigest,
  runtimeManifest,
} from "../src/adapters/execution-runtime.ts";
import { withExecutionTree, sha256 } from "../src/adapters/execution-tree.ts";
import { GitRepository } from "../src/adapters/git.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { localToolCache } from "../src/adapters/tool-cache.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import { scannerWorkExpectation } from "../src/core/results/evidence.ts";
import { objectId } from "../src/core/revision.ts";
import { makeRepository } from "./repository-fixture.ts";
import { successfulWork } from "./results-fixture.ts";

test("each attempt binds one observed kernel across all four runtime manifests and the history policy", () => {
  // Load the real frozen manifests in a fresh process for each observation.
  const program = `
    import assert from "node:assert/strict";
    import os from "node:os";
    import { syncBuiltinESMExports } from "node:module";
    os.release = () => process.argv[1];
    syncBuiltinESMExports();
    const { runtimeManifest, shfmtManifest, scannerRuntime, historyRuntime } =
      await import("./src/adapters/execution-runtime.ts");
    const { historyPolicy, historyPolicyDigest } = await import("./src/adapters/gitleaks-history.ts");
    const { planDigest } = await import("./src/adapters/plan-digest.ts");
    for (const manifest of [shfmtManifest("bash"), scannerRuntime, historyRuntime])
      assert.equal(manifest.profile, runtimeManifest.profile);
    assert.ok(Object.isFrozen(runtimeManifest.profile));
    assert.equal(historyPolicy.runtime, planDigest(historyRuntime));
    console.log(runtimeManifest.profile.kernel, historyPolicyDigest);`;
  const observe = (kernel: string) =>
    execFileSync(
      process.execPath,
      ["--input-type=module", "-e", program, kernel],
      {
        encoding: "utf8",
        env: {},
        timeout: 10_000,
      },
    ).trim();
  assert.equal(
    observe("7.0.0-1018-aws"),
    "7.0.0-1018-aws fd6216385e0145083316fff1caacea6f3666a821543abc1a90a7c8ad8ed763d5",
  );
  assert.equal(
    observe("7.0.0-1020-azure"),
    "7.0.0-1020-azure c351e0e9ddd6b3c502dfb407e3d3225e93dfbc43fd5f76e7e3fa28fa4bef2a25",
  );
  assert.match(observe("7.0.0-1020-azure-other"), /^unreviewed /);
});

async function setup(t: TestContext) {
  const root = await mkdtemp("/tmp/ci-internal-test-");
  t.after(() => rm(root, { recursive: true, force: true }));
  const cache = localToolCache(root);
  const prepare = () => provisionProbe(probeDescriptor, cache, "cache-only");
  assert.deepEqual(await prepare(), {
    status: "unavailable",
    code: "cache-miss",
  });
  const cold = await provisionProbe(probeDescriptor, cache, "allow-upstream");
  assert.ok(cold.status === "provisioned" && cold.cache === "stored");
  const warm = await prepare();
  assert.ok(warm.status === "provisioned" && warm.cache === "verified-hit");
  const input = syntheticInputs("1".repeat(40), "test/1");
  const execute = (exchange: HostExchange, signal?: AbortSignal) =>
    executeInternalAssignment(
      input.invocation,
      input.inputs,
      input.snapshot,
      probeDescriptor,
      warm,
      exchange,
      signal,
    );
  return { root, prepare, cold, warm, input, execute };
}
const unit = "a".repeat(32);
const holder = "c".repeat(32);
const observed = [
  runtimeManifest.files[0].sha256,
  runtimeManifest.files[1].sha256,
  sha256(Buffer.from("unit\n")),
].join(" ");
function syntheticHost(reply: string): HostExchange {
  return async (frame, decide) => {
    const lease = frame.split(" ")[1];
    const decision = decide(`held ${lease} ${unit} ${holder} ${observed}`);
    assert.match(decision, /^select /);
    return {
      terminal: `retired ${lease} ${unit} ${holder} ${decision.split(" ")[4]} populated_zero ${reply}`,
      selection: "attempted",
    };
  };
}
test("private provisioned bytes reach a native probe, with the real planner and independent aggregate expectation", async (t) => {
  const f = await setup(t);
  // This unprivileged test host exercises native exec and stdio. Its service
  // and retirement frames are synthetic. Hosted qualification uses the units.
  const native = privateHostExchange(() =>
    spawn(
      "/usr/bin/python3",
      ["-ISB", "tests/fixtures/internal-native-host.py"],
      { stdio: ["pipe", "pipe", "ignore"] },
    ),
  );
  const result = await f.execute(native);
  assert.equal(result.process.code, "exited");
  assert.ok(result.delivery && result.host && result.original);
  const independent = f.input.invocation;
  const scan = successfulWork(
    scannerWorkExpectation(
      independent.scanner.id,
      independent.scannerMode,
      independent.scannerPolicyDigest,
      planDigest,
    ),
  );
  const evidence = {
    taskHosts: [result.host],
    taskDeliveries: [result.delivery],
    scannerHosts: [scan.host],
    scannerDeliveries: [scan.delivery],
  };
  const gate = (e: unknown) =>
    evaluateAggregate(result.invocation, result.outcome, e, planDigest);
  assert.equal(gate(evidence).decision, "passed");
  assert.equal(
    gate({ ...evidence, taskHosts: [], taskDeliveries: [] }).decision,
    "blocked",
  );
  assert.equal(
    gate({ ...evidence, scannerHosts: [], scannerDeliveries: [] }).scanner
      .outcome,
    "missing",
  );
  assert.equal(
    gate({ ...evidence, taskHosts: [result.host, result.host] }).decision,
    "blocked",
  );
  await assert.rejects(f.execute(native), /consumed/);
});
test("restore supplies a separate one-use closure and detects payload or manifest replacement", async (t) => {
  const f = await setup(t);
  assert.equal(
    takeStaticClosure(probeDescriptor, f.cold).runtimeDigest,
    runtimeDigest,
  );
  assert.throws(() => takeStaticClosure(probeDescriptor, f.cold));
  const altered = { ...f.warm, evidence: { ...f.warm.evidence, files: [] } };
  assert.throws(() => takeStaticClosure(probeDescriptor, altered));
  const fresh = await f.prepare();
  assert.ok(fresh.status === "provisioned");
  const file = fresh.payload.takeFiles()?.[0];
  assert.ok(file);
  file.bytes.fill(0);
  assert.throws(() =>
    takeStaticClosure(probeDescriptor, {
      ...fresh,
      payload: { takeFiles: () => [file] } as unknown as typeof fresh.payload,
    }),
  );
});
test("observations require the original attempt, numeric disposition and retirement", async (t) => {
  for (const [reply, code] of [
    ["signalled -15 - -", "signalled"],
    ["exec_failed - - -", "exec-failed"],
    ["setup_failed - - -", "setup-failed"],
    ["output_limit 0 - -", "output-limit"],
    ["timeout -9 - -", "timeout"],
    ["exited 128 6f 65", "exited"],
    ["exited 256 - -", "observation-incomplete"],
  ]) {
    const f = await setup(t);
    assert.ok(reply);
    const result = await f.execute(syntheticHost(reply));
    assert.equal(result.process.code, code);
    if (code !== "exited")
      assert.equal(result.delivery?.report.completion, "execution-error");
  }
  const f = await setup(t);
  const stale: HostExchange = async (...args) => {
    const reply = await syntheticHost("exited 0 6f 65")(...args);
    return { ...reply, terminal: reply.terminal.replace(unit, "b".repeat(32)) };
  };
  const result = await f.execute(stale);
  assert.equal(result.process.cleanup, "unconfirmed");
  assert.equal(result.host, undefined);
});
test("an independently reconstructed inventory cannot replace the planner capture", async (t) => {
  const f = await setup(t);
  const other = syntheticInputs("1".repeat(40), "test/1").snapshot;
  const result = await executeInternalAssignment(
    f.input.invocation,
    f.input.inputs,
    other,
    probeDescriptor,
    f.warm,
    async () => assert.fail("unexpected launch"),
  );
  assert.equal(result.process.code, "preparation-failed");
});
test("cancellation at the verified barrier withdraws without releasing", async (t) => {
  const f = await setup(t);
  const controller = new AbortController();
  const result = await f.execute(async (frame, decide) => {
    controller.abort();
    const lease = frame.split(" ")[1];
    assert.equal(
      decide(`held ${lease} ${unit} ${holder} ${observed}`),
      "withdraw",
    );
    return {
      terminal: `retired ${lease} ${unit} ${holder} - populated_zero withdrawn - - -`,
      selection: "none",
    };
  }, controller.signal);
  assert.equal(result.process.code, "cancelled");
  assert.equal(result.process.cleanup, "confirmed");
  assert.equal(result.delivery, undefined);
});
test("committed, partially staged and captured working bytes survive a concurrent checkout edit", async (t) => {
  const { root, git } = await makeRepository(t);
  const source = join(root, "src", "data");
  await mkdir(join(root, "src"));
  await writeFile(source, "committed");
  await writeFile(join(root, "config"), "context");
  git(["add", "--all"]);
  git(["commit", "-qm", "fixture"]);
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  const head = await repo.checkedOut();
  assert.ok(head);
  await writeFile(source, "index");
  await chmod(source, 0o755);
  git(["add", "src/data"]);
  await writeFile(source, "working");
  const captures = await Promise.all([
    repo.snapshot({
      kind: "committed",
      revision: { ...head, repository: "fixture/input-probe" },
    }),
    repo.snapshot({ kind: "staged" }),
    repo.snapshot({ kind: "working-tree" }),
  ]);
  await Promise.all([
    writeFile(source, "later"),
    ...captures.map((snapshot, i) =>
      withExecutionTree(
        snapshot,
        ["src/data"],
        ["config"],
        new AbortController().signal,
        async (tree) => {
          assert.deepEqual(
            tree.capture().map((b) => b.toString()),
            [["committed", "index", "working"][i], "context"],
          );
          assert.equal(tree.files[0]?.mode, i === 0 ? 0o644 : 0o755);
          assert.deepEqual(
            tree.files.map((f) => f.role),
            ["source", "context"],
          );
        },
      ),
    ),
  ]);
});
test("materialisation refuses ambiguous paths, references, substitution, budgets and aborts", async () => {
  const b = new SnapshotBuilder();
  for (const name of ["Dir/a", "dir/b", "trailing.", "normal"])
    b.addBlob(name, "100644", Buffer.from("b"));
  b.addBlob("link", "120000", Buffer.from("normal"));
  const oid = objectId("1".repeat(40));
  assert.ok(oid);
  b.addGitlink("module", oid);
  const snapshot = b.finish({ kind: "working-tree" });
  for (const paths of [
    ["Dir/a", "dir/b"],
    ["normal", "normal"],
    ["trailing."],
    ["link"],
    ["module"],
    ["module/a"],
    ["../x"],
    Array(65).fill("normal"),
  ]) {
    await assert.rejects(
      withExecutionTree(
        snapshot,
        paths,
        [],
        new AbortController().signal,
        async () => assert.fail(),
      ),
    );
  }
  await assert.rejects(
    withExecutionTree(
      { ...snapshot, readContent: () => Buffer.from("c") },
      ["normal"],
      [],
      new AbortController().signal,
      async () => assert.fail(),
    ),
  );
  await assert.rejects(
    withExecutionTree(snapshot, ["normal"], [], AbortSignal.abort(), async () =>
      assert.fail(),
    ),
  );
});
test("bounded host pipe refuses duplicate and oversized terminal observations", async () => {
  for (const line of ["refused\nrefused\n", `${"x".repeat(2048)}\n`]) {
    const host = privateHostExchange(() =>
      spawn(
        process.execPath,
        [
          "-e",
          "process.stdin.once('data',()=>{process.stdout.write(" +
            JSON.stringify(line) +
            ");process.stdin.destroy()})",
        ],
        { stdio: ["pipe", "pipe", "ignore"] },
      ),
    );
    await assert.rejects(
      host(
        "test",
        () => assert.fail(),
        performance.now() + 1000,
        new AbortController().signal,
      ),
    );
  }
});
test("the reviewed ELF corresponds to the platform assembly", async (t) => {
  const f = await setup(t);
  const obj = join(f.root, "probe.o"),
    text = join(f.root, "probe.text");
  execFileSync("as", ["--64", "-o", obj, "scripts/isolated-input-probe.S"]);
  execFileSync("objcopy", ["-O", "binary", "-j", ".text", obj, text]);
  const elf = execFileSync("/usr/bin/python3", [
    "-IB",
    "-c",
    "import sys,pathlib;sys.path.insert(0,'scripts');from oci_fixture_helper import native_elf;sys.stdout.buffer.write(native_elf(pathlib.Path(sys.argv[1]).read_bytes()))",
    text,
  ]);
  assert.deepEqual(elf, probeBytes());
});

test("a mounted-runtime mismatch withdraws and retires the original reservation", async (t) => {
  const f = await setup(t);
  let attempts = 0;
  const result = await f.execute(async (initial, decide) => {
    const lease = initial.split(" ")[1];
    const held = `held ${lease} ${unit} ${holder} ${observed.replace(runtimeManifest.files[0].sha256, "0".repeat(64))}`;
    assert.equal(decide(held), "withdraw");
    attempts++;
    assert.throws(() => decide(held), /reservation/);
    return {
      terminal: `retired ${lease} ${unit} ${holder} - populated_zero withdrawn - - -`,
      selection: "none",
    };
  });
  assert.equal(attempts, 1);
  assert.equal(result.process.code, "admission-refused");
  assert.equal(result.process.cleanup, "confirmed");
  assert.equal(result.host, undefined);
});

test("interrupted preparation retires the partially populated tree", async () => {
  const builder = new SnapshotBuilder();
  builder.addBlob("dir/a", "100644", Buffer.from("a"));
  builder.addBlob("dir/b", "100644", Buffer.from("b"));
  const snapshot = builder.finish({ kind: "staged" });
  const signal = new AbortController();
  let reads = 0;
  const interrupted = {
    ...snapshot,
    readContent: (p: string) => {
      reads++;
      signal.abort();
      return snapshot.readContent(p);
    },
  };
  await assert.rejects(
    withExecutionTree(
      interrupted,
      ["dir/a", "dir/b"],
      [],
      signal.signal,
      async () => assert.fail(),
    ),
  );
  assert.equal(reads, 1);
  await withExecutionTree(
    snapshot,
    ["dir/a"],
    [],
    new AbortController().signal,
    async (tree) => assert.equal(tree.capture()[0]?.toString(), "a"),
  );
});

test("materialisation refuses same-byte inode substitution and retains the replacement", async (t) => {
  const builder = new SnapshotBuilder();
  const name = "substitution-witness.md";
  builder.addBlob(name, "100644", Buffer.from("original"));
  let replaced: string | undefined;
  await assert.rejects(
    withExecutionTree(
      builder.finish({ kind: "staged" }),
      [name],
      [],
      new AbortController().signal,
      async (tree) => {
        const handles = await readdir("/proc/self/fd");
        for (const fd of handles) {
          const path = await readlink(`/proc/self/fd/${fd}`).catch(() => "");
          if (
            path.startsWith("/tmp/ci-execution-") &&
            path.endsWith(`/${name}`)
          ) {
            replaced = path;
            break;
          }
        }
        assert.ok(replaced);
        const owned = replaced.slice(0, -(name.length + 1));
        t.after(() => rm(owned, { recursive: true, force: true }));
        await rename(replaced, `${replaced}.held`);
        await writeFile(replaced, "original", { mode: 0o644 });
        assert.throws(() => tree.capture());
      },
    ),
    /cleanup-unconfirmed/,
  );
  assert.ok(replaced);
  assert.equal(await readFile(replaced, "utf8"), "original");
});

test("a transport deadline withdraws the held assignment before selection", async (t) => {
  const childScript = `
    process.stdin.once("end", () => {
      process.stdout.end("held late\\nrefused\\n");
    });
    process.stdin.resume();
  `;
  const child = spawn(process.execPath, ["-e", childScript], {
    stdio: ["pipe", "pipe", "ignore"],
  });
  const writes = t.mock.method(child.stdin, "write");
  const end = t.mock.method(child.stdin, "end");
  const host = privateHostExchange(() => child);
  const held: string[] = [];
  // The child only responds to EOF. The parent can still learn the identity
  // but must suppress even a selectable answer after ending the pipe.
  const reply = await host(
    "prepare",
    (line) => {
      held.push(line);
      return "select late";
    },
    performance.now() + 40,
    new AbortController().signal,
  );
  assert.equal(end.mock.callCount(), 1);
  assert.equal(child.stdin.writableEnded, true);
  assert.deepEqual(held, ["held late"]);
  // Initial expiry may also have suppressed preparation.
  const frames = writes.mock.calls.map((call) => call.arguments[0]);
  if (frames.length) assert.deepEqual(frames, ["prepare\n"]);
  assert.deepEqual(reply, { terminal: "refused", selection: "none" });
});

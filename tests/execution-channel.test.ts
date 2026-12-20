import assert from "node:assert/strict";
import type { ChildProcessByStdio } from "node:child_process";
import { EventEmitter, getEventListeners } from "node:events";
import { PassThrough, Writable, type Readable } from "node:stream";
import { test, type TestContext } from "node:test";
import {
  probeBytes,
  probeDescriptor,
  provisionProbe,
  syntheticInputs,
} from "../scripts/internal-assignment.ts";
import {
  type HostExchange,
  privateHostExchange,
} from "../src/adapters/execution-channel.ts";
import { runtimeManifest } from "../src/adapters/execution-runtime.ts";
import { sha256 } from "../src/adapters/execution-tree.ts";
import { scannerReservation } from "../src/adapters/gitleaks-execution.ts";
import {
  imageTool,
  scannerFilters,
} from "../src/adapters/gitleaks-image-tool.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { scannerWorkExpectation } from "../src/core/results/evidence.ts";

const unit = "a".repeat(32);
const holder = "b".repeat(32);
const source = sha256(Buffer.from("unit\n"));
const image = Buffer.from("inert image");
const clean = Buffer.from(
  "5:00PM INF scanned ~5 bytes (5 bytes) in 1ms\n5:00PM INF no leaks found\n",
).toString("hex");

// Drive the monotonic clock independently of timer delivery. Record attempts
// at write() separately from bytes reaching the inert sink.
function peer(t: TestContext, fault?: "backpressure" | "throw") {
  const clock = { now: 0 };
  t.mock.method(performance, "now", () => clock.now);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const seen: string[] = [];
  const stdin = new Writable({
    highWaterMark: 1,
    write(chunk, _, done) {
      const frame = chunk.toString();
      seen.push(frame);
      if (frame.startsWith("select ")) {
        if (fault === "throw") throw new Error("uncertain send");
        if (fault === "backpressure") return queueMicrotask(done);
      }
      done();
    },
  });
  const writes = t.mock.method(stdin, "write");
  const end = t.mock.method(stdin, "end");
  const stdout = new PassThrough();
  const child = Object.assign(new EventEmitter(), {
    stdin,
    stdout,
    unref: t.mock.fn(),
  });
  const exchange = privateHostExchange(
    () => child as unknown as ChildProcessByStdio<Writable, Readable, null>,
  );
  return {
    clock,
    child,
    exchange,
    seen,
    writes,
    end,
    send: (line: string) => stdout.emit("data", Buffer.from(`${line}\n`)),
    close(code = 0, eof = true) {
      if (eof) stdout.emit("end");
      child.emit("close", code, null);
    },
  };
}

type Path = "ordinary" | "snapshot" | "history";
type Schedule = {
  finish?: number;
  earlyTimer?: boolean;
  abort?: "before" | "after";
  lateTerminal?: boolean;
  fault?: "backpressure" | "throw";
  retirement: "assigned" | "unassigned";
};

async function trial(t: TestContext, path: Path, schedule: Schedule) {
  const p = peer(t, schedule.fault);
  const controller = new AbortController();
  const key = path === "history" ? "h-ordinary" : "formatted";
  const observed =
    path === "ordinary"
      ? `${runtimeManifest.files[0].sha256} ${runtimeManifest.files[1].sha256} ${source}`
      : `${imageTool.files[0].sha256} ${scannerFilters.gate} ${source} ${key} ${"c".repeat(64)}`;
  const decisions: string[] = [];
  let endedBeforeHeld = false;
  let endedBeforeTerminal = false;
  const exchange: HostExchange = (prepare, decide, deadline, signal, bytes) => {
    const lease = prepare.split(" ")[1];
    const reply = p.exchange(
      prepare,
      (held) => {
        // The formatter and history qualification wrappers abort on entry.
        if (schedule.abort === "before") controller.abort();
        const decision = decide(held);
        decisions.push(decision);
        // Advance after the caller's last check, before handing back the frame.
        p.clock.now = deadline + (schedule.finish ?? -1);
        if (schedule.abort === "after") controller.abort();
        return decision;
      },
      deadline,
      signal,
      bytes,
    );
    p.clock.now = deadline - 1;
    if (schedule.earlyTimer) t.mock.timers.tick(deadline);
    endedBeforeHeld = p.child.stdin.writableEnded;
    p.send(`held ${lease} ${unit} ${holder} ${observed}`);
    endedBeforeTerminal = p.child.stdin.writableEnded;
    if (schedule.lateTerminal) {
      p.clock.now = deadline + 1;
      t.mock.timers.tick(deadline);
    }
    const assigned = schedule.retirement === "assigned";
    const binding = assigned ? decisions[0]?.split(" ")[4] : "-";
    const status = !assigned
      ? "withdrawn - - -"
      : path === "ordinary"
        ? "exited 0 6f 65"
        : `exited 0 - ${clean}`;
    const witness =
      path === "ordinary" ? "" : assigned ? " consumed" : " incomplete";
    p.send(
      `retired ${lease} ${unit} ${holder} ${binding} populated_zero ${status}${witness}`,
    );
    p.close();
    return reply;
  };

  async function ordinary() {
    const input = syntheticInputs("1".repeat(40), "channel/1");
    const supplied = await provisionProbe(
      probeDescriptor,
      {
        restore: async () => ({ status: "captured", bytes: probeBytes() }),
        publish: async () => assert.fail(),
      },
      "cache-only",
    );
    return executeInternalAssignment(
      input.invocation,
      input.inputs,
      input.snapshot,
      probeDescriptor,
      supplied,
      exchange,
      controller.signal,
    );
  }

  async function scanner() {
    const lease = "d".repeat(64);
    const work = scannerWorkExpectation(
      "scanner",
      path === "history" ? "full-history" : "staged",
      "e".repeat(64),
      planDigest,
      path === "history" ? "f".repeat(64) : null,
    );
    const reservation = scannerReservation(
      lease,
      { key, operand: { size: 5, sha256: source } },
      planDigest([work]),
      work,
      new Set(),
      40,
      controller.signal,
    );
    const reply = await exchange(
      `gitleaks ${lease} ${key}`,
      reservation.decide,
      40,
      controller.signal,
      image,
    );
    return reservation.observe(reply);
  }

  const result = path === "ordinary" ? await ordinary() : await scanner();
  assert.equal(decisions.length, 1);
  const decision = decisions[0];
  assert.ok(decision);
  if (schedule.abort === "before") assert.equal(decision, "withdraw");
  else
    assert.match(
      decision,
      /^select [0-9a-f]{64} [0-9a-f]{32} [0-9a-f]{32} [0-9a-f]{64}$/,
    );
  assert.equal(endedBeforeHeld, schedule.earlyTimer ?? false);
  assert.equal(p.end.mock.callCount(), 1);
  const preparation = path === "ordinary" ? 1 : 2;
  if (path !== "ordinary") {
    assert.equal(p.seen[1], image.toString());
    assert.ok("verifiedHold" in result && result.verifiedHold);
    if (!result.original) assert.equal(result.summary, undefined);
  } else if (!result.original) {
    assert.ok("delivery" in result);
    assert.equal(result.delivery, undefined);
    assert.equal(result.host, undefined);
  }
  const writes = p.writes.mock.calls.slice(preparation);
  return {
    result,
    endedBeforeTerminal,
    writes,
    decision,
    received: p.seen.slice(preparation),
  };
}

for (const path of ["ordinary", "snapshot", "history"] as const) {
  test(`${path} sends a timely selection once and matches the exact retirement`, async (t) => {
    const f = await trial(t, path, { retirement: "assigned" });
    assert.equal(f.endedBeforeTerminal, false);
    assert.equal(f.writes.length, 1);
    assert.deepEqual(f.received, [`${f.decision}\n`]);
    assert.equal(f.result.original?.assignment, f.decision.split(" ")[4]);
    assert.equal(f.result.process.cleanup, "confirmed");
    assert.equal(f.result.process.code, "exited");
    if ("summary" in f.result) assert.equal(f.result.summary?.code, "clean");
    else assert.equal(f.result.host?.status, "success");
  });

  for (const [name, schedule, code] of [
    ["at expiry", { finish: 0 }, "timeout"],
    ["past expiry", { finish: 1 }, "timeout"],
    ["on abort before deciding", { abort: "before" }, "cancelled"],
    ["on abort before sending", { abort: "after" }, "cancelled"],
    ["on abort at expiry", { finish: 0, abort: "after" }, "cancelled"],
    ["after early withdrawal", { earlyTimer: true }, "admission-refused"],
  ] as const) {
    test(`${path} suppresses selection ${name} and confirms unassigned retirement`, async (t) => {
      const f = await trial(t, path, { ...schedule, retirement: "unassigned" });
      assert.equal(f.writes.length, 0);
      assert.deepEqual(f.received, []);
      assert.equal(f.endedBeforeTerminal, true);
      assert.equal(f.result.process.code, code);
      assert.equal(f.result.process.cleanup, "confirmed");
      assert.equal(f.result.original, undefined);
    });
  }

  test(`${path} refuses the candidate binding after suppression`, async (t) => {
    const f = await trial(t, path, { finish: 0, retirement: "assigned" });
    assert.equal(f.writes.length, 0);
    assert.equal(f.result.process.cleanup, "unconfirmed");
    assert.equal(f.result.original, undefined);
  });
}

for (const fault of ["backpressure", "throw"] as const) {
  test(`${fault} retains an attempted binding through retirement`, async (t) => {
    const f = await trial(t, "ordinary", {
      fault,
      lateTerminal: fault === "backpressure",
      retirement: "assigned",
    });
    assert.equal(f.writes.length, 1);
    if (fault === "backpressure") assert.equal(f.writes[0]?.result, false);
    else assert.ok(f.writes[0]?.error);
    assert.deepEqual(f.received, [`${f.decision}\n`]);
    assert.equal(f.result.original?.assignment, f.decision.split(" ")[4]);
    assert.equal(f.result.process.cleanup, "confirmed");
    assert.equal(
      f.result.process.code,
      fault === "backpressure" ? "timeout" : "observation-incomplete",
    );
    assert.ok("host" in f.result && f.result.host?.status === "failure");
    assert.equal(f.result.delivery?.report.completion, "execution-error");
  });

  test(`${fault} cannot turn an attempted scanner selection into withdrawal`, async (t) => {
    const f = await trial(t, "history", { fault, retirement: "unassigned" });
    assert.equal(f.writes.length, 1);
    assert.equal(f.result.process.cleanup, "unconfirmed");
    assert.equal(f.result.original, undefined);
  });
}

test("a held decision can explicitly withdraw while the timer is pending", async (t) => {
  const p = peer(t);
  const reply = p.exchange(
    "prepare",
    () => "withdraw",
    40,
    new AbortController().signal,
  );
  p.clock.now = 40;
  p.send("held ready");
  assert.deepEqual(p.seen, ["prepare\n", "withdraw\n"]);
  p.send("refused");
  p.close();
  assert.deepEqual(await reply, { terminal: "refused", selection: "none" });
});

test("a selection stream error blocks the exchange even with a terminal", async (t) => {
  const p = peer(t);
  const reply = p.exchange(
    "prepare",
    () => "select once",
    40,
    new AbortController().signal,
  );
  p.send("held ready");
  p.child.stdin.emit("error", new Error("broken pipe"));
  p.send("refused");
  p.close();
  await assert.rejects(reply, /host-observation-incomplete/);
  assert.deepEqual(p.seen, ["prepare\n", "select once\n"]);
});

test("an independently ended input cannot carry a selection", async (t) => {
  const p = peer(t);
  const reply = p.exchange(
    "prepare",
    () => {
      p.child.stdin.end();
      return "select once";
    },
    40,
    new AbortController().signal,
  );
  p.send("held ready");
  p.send("refused");
  p.close();
  assert.deepEqual(await reply, { terminal: "refused", selection: "none" });
  assert.equal(p.writes.mock.callCount(), 1);
  assert.equal(p.end.mock.callCount(), 1);
});

for (const missing of ["terminal", "EOF", "clean exit"]) {
  test(`collection fails without ${missing}`, async (t) => {
    const p = peer(t);
    const reply = p.exchange(
      "prepare",
      () => assert.fail(),
      40,
      new AbortController().signal,
    );
    if (missing !== "terminal") p.send("refused");
    p.close(missing === "clean exit" ? 1 : 0, missing !== "EOF");
    await assert.rejects(reply, /host-observation-incomplete/);
  });
}

test("a silent peer is abandoned at the separate cleanup bound", async (t) => {
  const p = peer(t);
  const reply = p.exchange(
    "prepare",
    () => assert.fail(),
    40,
    new AbortController().signal,
  );
  t.mock.timers.tick(40);
  assert.equal(p.child.stdin.writableEnded, true);
  assert.equal(p.child.unref.mock.callCount(), 0);
  t.mock.timers.tick(5000);
  await assert.rejects(reply, /host-observation-incomplete/);
  assert.equal(p.child.unref.mock.callCount(), 1);
  assert.equal(p.child.stdout.destroyed, true);
});

for (const [name, fault] of [
  ["header throw stops the image and selection", 0],
  ["image throw stops selection", 1],
  ["successful writes permit one timely selection", undefined],
] as const) {
  test(`preparation writes — ${name}`, async (t) => {
    const p = peer(t);
    const { stdin, stdout, unref } = p.child;
    const { signal } = new AbortController();
    const lease = "d".repeat(64);
    const header = `gitleaks ${lease} formatted`;
    const held = `held ${lease} ${unit} ${holder} ${imageTool.files[0].sha256} ${scannerFilters.gate} ${source} formatted ${"c".repeat(64)}`;
    const work = scannerWorkExpectation(
      "scanner",
      "staged",
      "e".repeat(64),
      planDigest,
    );
    const { decide } = scannerReservation(
      lease,
      { key: "formatted", operand: { size: 5, sha256: source } },
      planDigest([work]),
      work,
      new Set(),
      40,
      signal,
    );
    const decision = t.mock.fn(decide);
    const injected = new Error("private preparation fault");
    if (fault !== undefined) {
      const forward = Writable.prototype.write.bind(stdin);
      p.writes.mock.mockImplementationOnce((chunk) => {
        forward(chunk);
        throw injected;
      }, fault);
    }

    const reply = p.exchange(header, decision, 40, signal, image);
    p.clock.now = 39;
    const failure =
      fault === undefined
        ? undefined
        : await reply.catch((error: unknown) => error);
    const unrefs = unref.mock.callCount();
    const listeners = getEventListeners(signal, "abort").length;
    // Offer the same valid hold after rejection, even on a destroyed stream.
    p.send(held);
    p.send("refused");
    p.close();
    if (fault !== undefined) {
      stdin.emit("error", new Error());
      stdout.emit("error", new Error());
      p.send(held);
      p.close();
    }
    t.mock.timers.tick(5040);

    const attempts = p.writes.mock.calls.map((call) => call.arguments[0]);
    const expected: (string | Buffer)[] = [`${header}\n`];
    if (fault !== 0) expected.push(image);
    if (fault === undefined) {
      assert.deepEqual(await reply, {
        terminal: "refused",
        selection: "attempted",
      });
      assert.equal(decision.mock.callCount(), 1);
      const selection = decision.mock.calls[0]?.result;
      assert.ok(selection?.startsWith("select "));
      expected.push(`${selection}\n`);
    } else {
      assert.equal(p.writes.mock.calls[fault]?.error, injected);
      assert.equal(
        attempts.filter((chunk) => String(chunk).startsWith("select ")).length,
        0,
      );
      assert.deepEqual(failure, new Error("host-observation-incomplete"));
      assert.equal(decision.mock.callCount(), 0);
      assert.equal(unrefs, 1);
      assert.equal(unref.mock.callCount(), 1);
      assert.equal(listeners, 0);
      assert.ok(stdin.destroyed && stdout.destroyed);
    }
    assert.deepEqual(attempts, expected);
    assert.deepEqual(p.seen, expected.map(String));
  });
}

test("channel failure disables decisions before cleanup can emit a hold", async (t) => {
  const p = peer(t);
  const decide = t.mock.fn(() => "select once");
  p.child.unref.mock.mockImplementationOnce(() => {
    p.send("held ready");
  });
  const reply = p.exchange("prepare", decide, 40, new AbortController().signal);
  p.child.emit("error", new Error());
  p.close();
  await assert.rejects(reply, /host-observation-incomplete/);
  assert.equal(p.writes.mock.callCount(), 1);
  assert.equal(decide.mock.callCount(), 0);
  p.child.emit("error", new Error());
  assert.equal(p.child.unref.mock.callCount(), 1);
});

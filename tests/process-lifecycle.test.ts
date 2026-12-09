import assert from "node:assert/strict";
import childProcess, {
  type ChildProcessWithoutNullStreams,
} from "node:child_process";
import { EventEmitter } from "node:events";
import { test, type TestContext } from "node:test";
import { runProcess } from "../src/adapters/process.ts";
import { processLimits, type ProcessOptions } from "../src/core/process.ts";
import { observeLinuxProcess } from "../src/adapters/process-lifecycle.ts";

const prepared = {
  executable: "/fixture/unexecuted",
  args: [],
  cwd: "/",
  env: {},
  stdin: new Uint8Array(),
  timeoutMs: 500,
  stdoutBytes: 4,
  stderrBytes: 4,
  combinedBytes: 4,
};

function observe(child: EventEmitter, options: ProcessOptions = {}) {
  return observeLinuxProcess(
    child as ChildProcessWithoutNullStreams,
    prepared,
    options,
    performance.now() + prepared.timeoutMs,
    {
      stdout: Buffer.alloc(prepared.stdoutBytes),
      stderr: Buffer.alloc(prepared.stderrBytes),
    },
  );
}

class Pipe extends EventEmitter {
  destroyed = false;
  readableEnded = false;
  writableFinished = false;
  end() {
    this.writableFinished = true;
  }
  destroy() {
    this.destroyed = true;
  }
}

function fixture(t: TestContext) {
  const child = Object.assign(new EventEmitter(), {
    pid: 123,
    stdin: new Pipe(),
    stdout: new Pipe(),
    stderr: new Pipe(),
    unref: t.mock.fn(),
  });
  const state = { group: "present", now: 0 };
  t.mock.method(performance, "now", () => state.now);
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const actions: (number | string)[] = [];
  t.mock.method(process, "kill", (pid: number, action: NodeJS.Signals | 0) => {
    assert.equal(pid, -child.pid);
    actions.push(action);
    if (state.group !== "present")
      throw Object.assign(new Error("sensitive operating-system message"), {
        code: state.group === "absent" ? "ESRCH" : "EPERM",
      });
    return true;
  });
  function advance(ms: number) {
    state.now += ms;
    t.mock.timers.tick(ms);
  }
  function leaderExit() {
    state.group = "absent";
    child.emit("exit", 0, null);
  }
  function completePipes() {
    child.stdout.readableEnded = true;
    child.stderr.readableEnded = true;
    child.emit("close", 0, null);
  }
  return { child, state, actions, advance, leaderExit, completePipes };
}

for (const name of ["stdin", "stdout", "stderr"] as const) {
  for (const event of ["error", "close"] as const) {
    test(`${name} ${event} before completion invalidates output`, async (t) => {
      const f = fixture(t);
      const parser = t.mock.fn(() => undefined);
      const result = observe(f.child, { consumeOutput: parser });
      f.child.emit("spawn");
      f.child.stdin.writableFinished = false;
      f.child[name].emit(event, new Error("sensitive stream error"));
      f.leaderExit();
      f.child.emit("close", 0, null);
      const outcome = await result;
      assert.equal(
        outcome.code,
        name === "stdin" ? "input-error" : "output-error",
      );
      assert.equal(outcome.cleanup, "confirmed");
      assert.equal(parser.mock.callCount(), 0);
      assert.doesNotMatch(JSON.stringify(outcome), /sensitive/);
    });
  }
}

test("leader and absent group do not establish EOF; runtime also bounds draining", async (t) => {
  const f = fixture(t);
  const result = observe(f.child);
  f.child.emit("spawn");
  f.leaderExit();
  // An escaped writer holds a pipe. Even a later process using the same
  // numeric ID must never be signalled after the first ESRCH.
  f.state.group = "present";
  f.advance(prepared.timeoutMs);
  assert.ok(f.child.stdout.destroyed && f.child.stderr.destroyed);
  f.advance(1_250);
  const outcome = await result;
  assert.deepEqual(f.actions, [0]);
  assert.equal(outcome.code, "timeout");
  assert.equal(outcome.cleanup, "unconfirmed");
  assert.equal(f.child.unref.mock.callCount(), 1);
  assert.doesNotThrow(() => f.child.stdout.emit("error", new Error("late")));
});

test("uncertain group after exit escalates and returns a bounded cleanup failure", async (t) => {
  const f = fixture(t);
  const result = observe(f.child);
  f.child.emit("spawn");
  f.state.group = "denied";
  f.child.emit("exit", 0, null);
  f.completePipes();
  f.advance(249);
  assert.ok(f.actions.includes("SIGTERM"));
  assert.ok(!f.actions.includes("SIGKILL"));
  f.advance(1);
  assert.ok(f.actions.includes("SIGKILL"));
  f.advance(1_000);
  const outcome = await result;
  assert.equal(outcome.code, "cleanup-error");
  assert.equal(outcome.cleanup, "unconfirmed");
  assert.equal(outcome.exitCode, 0);
  assert.doesNotMatch(JSON.stringify(outcome), /sensitive/);
});

test("a group signal alone never proves cleanup or leader exit", async (t) => {
  const f = fixture(t);
  const controller = new AbortController();
  const result = observe(f.child, { signal: controller.signal });
  f.child.emit("spawn");
  controller.abort();
  f.state.group = "absent";
  f.advance(1_250);
  const outcome = await result;
  assert.equal(outcome.cleanup, "unconfirmed");
  assert.equal(outcome.code, "cancelled");
  assert.equal(outcome.exitCode, null);
});

for (const cancelFirst of [true, false]) {
  test(`first stop cause survives cancellation/overflow race (cancel first ${cancelFirst})`, async (t) => {
    const f = fixture(t);
    const controller = new AbortController();
    const result = observe(f.child, { signal: controller.signal });
    f.child.emit("spawn");
    f.child.stdout.emit("data", Buffer.from("123"));
    if (cancelFirst) controller.abort();
    f.child.stderr.emit("data", Buffer.from("45"));
    controller.abort();
    f.leaderExit();
    f.completePipes();
    const outcome = await result;
    assert.equal(outcome.code, cancelFirst ? "cancelled" : "output-limit");
    assert.equal(outcome.stdoutBytes, 3);
    assert.equal(outcome.stderrBytes, 0);
    assert.equal(outcome.cleanup, "confirmed");
  });
}

for (const cancelBeforeClose of [true, false]) {
  test(`cancellation races final stream closure (cancel before closure ${cancelBeforeClose})`, async (t) => {
    const f = fixture(t);
    const controller = new AbortController();
    const result = observe(f.child, { signal: controller.signal });
    f.child.emit("spawn");
    f.leaderExit();
    if (cancelBeforeClose) controller.abort();
    f.completePipes();
    controller.abort();
    const outcome = await result;
    assert.equal(outcome.code, cancelBeforeClose ? "cancelled" : "exited");
    assert.equal(outcome.cleanup, "confirmed");
  });
}

test("an expired monotonic deadline wins even before its timer is dispatched", async (t) => {
  const f = fixture(t);
  const result = observe(f.child);
  f.child.emit("spawn");
  f.state.now = prepared.timeoutMs;
  f.child.stdout.emit("data", Buffer.from("overflow"));
  f.leaderExit();
  f.completePipes();
  assert.equal((await result).code, "timeout");
});

test("child close without both EOFs cannot deliver parser input", async (t) => {
  const f = fixture(t);
  const parser = t.mock.fn(() => undefined);
  const result = observe(f.child, { consumeOutput: parser });
  f.child.emit("spawn");
  f.child.stdout.emit("data", Buffer.from("data"));
  f.leaderExit();
  f.child.stdout.readableEnded = true;
  f.child.emit("close", 0, null);
  assert.equal((await result).code, "output-error");
  assert.equal(parser.mock.callCount(), 0);
});

test("a rejected asynchronous parser becomes a fixed diagnostic", async (t) => {
  const f = fixture(t);
  const result = observe(f.child, {
    // @ts-expect-error An untyped integration accidentally returning a Promise.
    consumeOutput: async () => {
      throw new Error("private parser message");
    },
  });
  f.child.emit("spawn");
  f.leaderExit();
  f.completePipes();
  const outcome = await result;
  assert.equal(outcome.code, "consumer-error");
  assert.doesNotMatch(JSON.stringify(outcome), /private/);
});

test("descriptor exhaustion before stdio exists cannot leak an async spawn error", async () => {
  const child = new EventEmitter();
  const result = observe(child);
  assert.doesNotThrow(() => child.emit("error", new Error("private command")));
  child.emit("close");
  const outcome = await result;
  assert.equal(outcome.code, "spawn-error");
  assert.equal(outcome.cleanup, "not-started");
  assert.doesNotMatch(JSON.stringify(outcome), /private/);
});

test("a failed spawn keeps its slot until all allocated pipes and the child handle close", async () => {
  const child = Object.assign(new EventEmitter(), {
    stdin: new Pipe(),
    stdout: new Pipe(),
    stderr: new Pipe(),
  });
  let released = false;
  const result = observe(child).then((outcome) => {
    released = true;
    return outcome;
  });
  assert.ok(
    child.stdin.destroyed && child.stdout.destroyed && child.stderr.destroyed,
  );
  child.emit("error", new Error("private command"));
  child.emit("close");
  child.stdout.emit("close");
  child.stderr.emit("close");
  await Promise.resolve();
  assert.equal(released, false);
  child.stdin.emit("close");
  const outcome = await result;
  assert.equal(outcome.code, "spawn-error");
  assert.equal(outcome.cleanup, "not-started");
});

test("an unclosed handle after a failed spawn has bounded, unconfirmed cleanup", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const child = Object.assign(new EventEmitter(), { unref: t.mock.fn() });
  const result = observe(child);
  child.emit("error", new Error("private command"));
  t.mock.timers.tick(1_250);
  const outcome = await result;
  assert.equal(outcome.code, "spawn-error");
  assert.equal(outcome.cleanup, "unconfirmed");
  assert.equal(child.unref.mock.callCount(), 1);
  assert.equal(child.listenerCount("close"), 0);
  child.emit("close");
});

test("a failed synchronous stdin write takes the same cleanup path as a stream error", async (t) => {
  const f = fixture(t);
  t.mock.method(f.child.stdin, "end", () => {
    throw new Error("sensitive");
  });
  const result = observe(f.child);
  f.child.emit("spawn");
  f.leaderExit();
  f.completePipes();
  const outcome = await result;
  assert.equal(outcome.code, "input-error");
  assert.equal(outcome.cleanup, "confirmed");
});

test("admission retires each slot with an unconfirmed leader", async (t) => {
  if (process.platform !== "linux" || process.arch !== "x64") return t.skip();
  const f = fixture(t);
  t.mock.method(childProcess, "spawn", () => f.child);
  const request = {
    executable: "/fixture/unexecuted",
    args: [],
    cwd: "/",
    environment: { home: "/", temporary: "/tmp" },
    timeoutMs: 500,
    stdoutBytes: 0,
    stderrBytes: 0,
    combinedBytes: 0,
  };
  for (let i = 0; i < processLimits.concurrent; i++) {
    const controller = new AbortController();
    const result = runProcess(request, { signal: controller.signal });
    f.child.emit("spawn");
    controller.abort();
    f.advance(1_250);
    assert.equal((await result).cleanup, "unconfirmed");
  }
  const outcome = await runProcess(request);
  assert.equal(outcome.code, "capacity");
  assert.equal(outcome.cleanup, "not-started");
});

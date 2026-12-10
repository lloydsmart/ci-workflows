import assert from "node:assert/strict";
import childProcess, { spawnSync } from "node:child_process";
import { test } from "node:test";
import { prepareProcess } from "../src/adapters/process-request.ts";
import { createProcessRunner, runProcess } from "../src/adapters/process.ts";
import {
  processLimits,
  type ProcessOptions,
  type ProcessRequest,
} from "../src/core/process.ts";

const request: ProcessRequest = {
  executable: "/reviewed/fixture",
  args: [],
  cwd: "/",
  environment: { home: "/home space", temporary: "/tmp/雪:" },
  timeoutMs: 100,
  stdoutBytes: 2,
  stderrBytes: 2,
  combinedBytes: 2,
};

test("only explicit process controls are accepted", () => {
  const malformed = [
    { executable: "relative" },
    { cwd: "../relative" },
    { environment: { ...request.environment, home: "." } },
    { environment: { ...request.environment, temporary: "/bad\0dir" } },
    { environment: { ...request.environment, LD_PRELOAD: "/private" } },
    { args: ["\uDC80"] },
    { args: ["a\0b"] },
    { args: Array(2) },
    { args: ["a".repeat(processLimits.requestStringBytes)] },
    { args: ["雪".repeat(processLimits.requestStringBytes / 2)] },
    { args: Array(processLimits.arguments + 1).fill("") },
    { stdin: new Uint8Array(new SharedArrayBuffer(16)) },
    { shell: true },
  ];
  for (const changes of malformed) {
    assert.throws(() => prepareProcess({ ...request, ...changes }), {
      message: "Invalid process request",
    });
  }
  for (const key of [
    "stdoutBytes",
    "stderrBytes",
    "combinedBytes",
    "timeoutMs",
  ] as const) {
    for (const value of [NaN, Infinity, -1, 1.5, processLimits[key] + 1])
      assert.throws(() => prepareProcess({ ...request, [key]: value }));
  }
  assert.throws(() => prepareProcess({ ...request, timeoutMs: 0 }));
});

test("snapshots literal arguments and actual input bytes within the platform budget", () => {
  const args = ["--", "-file", "", "dir/ \u2603 \n"];
  const stdin = new Uint8Array([0, 255]);
  const prepared = prepareProcess({ ...request, args, stdin });
  args.pop();
  stdin.fill(42);
  assert.deepEqual(prepared.args, ["--", "-file", "", "dir/ \u2603 \n"]);
  assert.deepEqual([...prepared.stdin], [0, 255]);
  assert.equal(Object.getPrototypeOf(prepared.env), null);
  assert.equal(prepared.env.TMPDIR, request.environment.temporary);
  assert.equal(prepared.env.XDG_RUNTIME_DIR, "/tmp/雪:/runtime");
  const oversized = new Uint8Array(processLimits.stdinBytes + 1);
  Object.defineProperty(oversized, "byteLength", { value: 1 });
  assert.throws(() => prepareProcess({ ...request, stdin: oversized }));
});

test("invalid host options and hidden cancellation do not launch", async () => {
  const options: ProcessOptions[] = [
    Object.defineProperty({}, "signal", { value: AbortSignal.abort() }),
    {
      signal: {
        aborted: false,
        addEventListener() {},
        removeEventListener() {},
      },
    },
    Object.defineProperty({}, "consumeOutput", {
      enumerable: true,
      get() {
        throw new Error("fixture-only private detail");
      },
    }),
  ];
  for (const value of options) {
    const outcome = await runProcess(request, value);
    assert.deepEqual(outcome, {
      code: "invalid-request",
      cleanup: "not-started",
      exitCode: null,
      signal: null,
      stdoutBytes: 0,
      stderrBytes: 0,
    });
  }
});

test("production admission requires an identity-safe backend before spawning", async (t) => {
  if (process.platform !== "linux" || process.arch !== "x64") return t.skip();
  const spawn = t.mock.method(childProcess, "spawn", () => {
    throw new Error("Unexpected launch");
  });
  const outcome = await runProcess(request);
  assert.deepEqual(outcome, {
    code: "termination-unavailable",
    cleanup: "not-started",
    exitCode: null,
    signal: null,
    stdoutBytes: 0,
    stderrBytes: 0,
  });
  assert.equal(
    (await runProcess({ ...request, group: {} } as ProcessRequest)).code,
    "invalid-request",
  );
  assert.equal(
    (await runProcess(request, { launch: () => undefined } as ProcessOptions))
      .code,
    "invalid-request",
  );
  assert.equal(spawn.mock.callCount(), 0);
});

test("losing the group control during launch leaves cleanup unconfirmed", async () => {
  const run = createProcessRunner(() => {
    throw new Error("private backend detail");
  });
  const result = await run(request);
  assert.equal(result.code, "cleanup-error");
  assert.equal(result.cleanup, "unconfirmed");
  assert.doesNotMatch(JSON.stringify(result), /private/);
});

test("unsupported architecture, permission mode and diagnostic hosts reject before launch", () => {
  const module = new URL("../src/adapters/process.ts", import.meta.url).href;
  const cases = [
    {
      args: [],
      setup: 'Object.defineProperty(process, "arch", {value:"arm64"})',
      debug: "",
    },
    { args: ["--permission", "--allow-fs-read=*"], setup: "", debug: "" },
    { args: [], setup: "", debug: "CHILD_PROCESS" },
    { args: [], setup: "", debug: "STREAM" },
  ];
  for (const { args, setup, debug } of cases) {
    // The child sets only a numeric exit status. No test reporter or native
    // stream diagnostic can accidentally echo the invocation in an assertion.
    const program = `import {runProcess} from ${JSON.stringify(module)};
      ${setup};
      const r = await runProcess(${JSON.stringify(request)});
      process.exitCode = r.code === "unsupported-host" && r.cleanup === "not-started" ? 0 : 1;`;
    const child = spawnSync(
      process.execPath,
      [...args, "--input-type=module", "-e", program],
      {
        env: { NODE_DEBUG: debug },
        stdio: "ignore",
        timeout: 10_000,
      },
    );
    assert.equal(child.status, 0);
  }
});

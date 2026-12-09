import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { processLimits, type ProcessRequest } from "../src/core/process.ts";
import {
  fixtureGroupControl,
  runFixtureProcess,
} from "./fixtures/process-runner.ts";

const helper = fileURLToPath(
  new URL("./fixtures/process-helper.ts", import.meta.url),
);
const linux = {
  skip: process.platform !== "linux" || process.arch !== "x64",
  timeout: 45_000,
};

async function fixture(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "ci-workflows-process-"));
  const cwd = join(root, "work dir λ");
  const environment = {
    home: join(root, "home"),
    temporary: join(root, "temp"),
  };
  await Promise.all(
    [cwd, environment.home, environment.temporary].map((path) => mkdir(path)),
  );
  // The synthetic helpers have their own watchdog and exit if the stop file
  // disappears. A PID read from a fixture file is never a signal target.
  t.after(() => rm(root, { recursive: true, force: true }));
  function request(
    args: readonly string[],
    overrides: Partial<ProcessRequest> = {},
  ): ProcessRequest {
    return {
      executable: process.execPath,
      args: [helper, ...args],
      cwd,
      environment,
      timeoutMs: 15_000,
      stdoutBytes: 4096,
      stderrBytes: 4096,
      combinedBytes: 8192,
      ...overrides,
    };
  }
  return { cwd, environment, request };
}

async function capture(request: ProcessRequest) {
  let stdout: Buffer | undefined;
  let stderr: Buffer | undefined;
  const result = await runFixtureProcess(request, {
    consumeOutput(output) {
      stdout = Buffer.from(output.stdout);
      stderr = Buffer.from(output.stderr);
    },
  });
  return { result, stdout, stderr };
}

async function ready(cwd: string, name: string) {
  const deadline = performance.now() + 10_000;
  do {
    try {
      const value = await readFile(join(cwd, `pid-${name}`), "utf8");
      if (/^[1-9][0-9]*$/u.test(value)) return Number(value);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    await delay(20);
  } while (performance.now() < deadline);
  assert.fail("Fixture did not signal readiness");
}

async function processState(pid: number) {
  try {
    const stat = await readFile(`/proc/${pid}/stat`, "utf8");
    return stat.slice(stat.lastIndexOf(")") + 2)[0];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

test("fixture termination stays bound to its stop file when a group number is reused between probes", async (t) => {
  const { environment } = await fixture(t);
  const stopFile = join(environment.temporary, "original-stop");
  await writeFile(stopFile, "", { mode: 0o600 });
  const pid = 1234;
  const owners = new Map([[pid, "original"]]);
  const calls: [string | undefined, number | string][] = [];
  t.mock.method(process, "kill", (target: number, action: number | string) => {
    const owner = owners.get(-target);
    calls.push([owner, action]);
    if (!owner) throw Object.assign(new Error(), { code: "ESRCH" });
    return true;
  });
  const control = fixtureGroupControl(pid, stopFile);
  assert.equal(control.probe(), "unknown");
  owners.delete(pid);
  owners.set(pid, "replacement");
  assert.equal(control.probe(), "unknown");
  control.signal("SIGTERM");
  control.signal("SIGKILL");
  assert.deepEqual(calls, [
    ["original", 0],
    ["replacement", 0],
  ]);
  assert.equal(await readFile(stopFile, "utf8"), "SIGTERM\nSIGKILL\n");
});

test(
  "preserves literal arguments, uses the supplied cwd and constructs the environment",
  linux,
  async (t) => {
    const { cwd, environment, request } = await fixture(t);
    const args = [
      "",
      "with spaces",
      "雪🌿",
      "--leading-hyphen",
      "$(touch injected)",
      "*;`touch injected`",
      "line\nbreak",
    ];
    const coverage = join(cwd, "ambient-coverage");
    const ambient = {
      CI_WORKFLOWS_AMBIENT_PROBE: "test",
      NODE_OPTIONS: "--no-warnings",
      LD_LIBRARY_PATH: cwd,
      SSH_AUTH_SOCK: cwd,
      NODE_V8_COVERAGE: coverage,
    };
    for (const [name, value] of Object.entries(ambient)) {
      const original = process.env[name];
      process.env[name] = value;
      t.after(() => {
        if (original === undefined) delete process.env[name];
        else process.env[name] = original;
      });
    }
    const { result, stdout } = await capture(request(["inspect", ...args]));
    assert.equal(result.code, "exited");
    assert.equal(result.exitCode, 0);
    assert.ok(stdout);
    const child = JSON.parse(stdout.toString());
    assert.deepEqual(child.args, args);
    assert.equal(child.cwd, cwd);
    assert.equal(child.HOME, environment.home);
    assert.equal(child.TMPDIR, environment.temporary);
    assert.equal(child.PATH, "/dev/null");
    assert.equal(child.LC_ALL, "C");
    assert.equal(child.TZ, "UTC");
    assert.deepEqual(child.xdg, [
      join(environment.home, ".config"),
      join(environment.home, ".cache"),
      join(environment.home, ".local/share"),
      join(environment.home, ".local/state"),
      join(environment.temporary, "runtime"),
    ]);
    assert.equal(child.configDirs, "/dev/null");
    assert.equal(child.dataDirs, "/dev/null");
    assert.deepEqual(child.inherited, []);
    assert.equal(existsSync(join(cwd, "injected")), false);
    assert.equal(existsSync(coverage), false);
  },
);

test(
  "delivers binary input and distinct output on ordinary zero and non-zero exits",
  linux,
  async (t) => {
    const { request } = await fixture(t);
    const stdin = Buffer.alloc(processLimits.stdinBytes);
    for (let i = 0; i < stdin.length; i++) stdin[i] = i % 256;
    for (const status of [0, 17]) {
      const { result, stdout, stderr } = await capture(
        request(["echo", String(status)], {
          stdin,
          stdoutBytes: stdin.length,
          combinedBytes: stdin.length + 4096,
        }),
      );
      assert.equal(result.code, "exited");
      assert.equal(result.exitCode, status);
      assert.equal(result.signal, null);
      assert.equal(result.cleanup, "confirmed");
      assert.equal(result.stdoutBytes, stdin.length);
      assert.ok(stdout?.equals(stdin));
      assert.equal(stderr?.toString(), "fixture stderr");
      assert.equal(result.stderrBytes, Buffer.byteLength("fixture stderr"));
    }
    const tooLarge = await runFixtureProcess(
      request(["wait"], { stdin: new Uint8Array(stdin.length + 1) }),
    );
    assert.equal(tooLarge.code, "invalid-request");
    assert.equal(tooLarge.cleanup, "not-started");
  },
);

test(
  "closing empty stdin preserves the status of immediately exiting native tools",
  linux,
  async (t) => {
    const { request } = await fixture(t);
    for (const [executable, code] of [
      ["/usr/bin/true", 0],
      ["/usr/bin/false", 1],
    ] as const) {
      const result = await runFixtureProcess(
        request([], { executable, args: [] }),
      );
      assert.equal(result.code, "exited");
      assert.equal(result.exitCode, code);
      assert.equal(result.cleanup, "confirmed");
    }
  },
);

test(
  "a parser failure cannot expose tool output or the parser exception",
  linux,
  async (t) => {
    const { request } = await fixture(t);
    const secret = "private-test-output";
    const result = await runFixtureProcess(
      request(["echo", "17"], { stdin: Buffer.from(secret) }),
      {
        consumeOutput({ stdout }) {
          throw new Error(Buffer.from(stdout).toString());
        },
      },
    );
    assert.equal(result.code, "consumer-error");
    assert.equal(result.exitCode, 17);
    assert.equal(result.cleanup, "confirmed");
    assert.ok(!JSON.stringify(result).includes(secret));
  },
);

test(
  "reports spawn failures without exposing request arguments, paths or native errors",
  linux,
  async (t) => {
    const { cwd, request } = await fixture(t);
    const canary = "fixture-private-diagnostic";
    const file = join(cwd, canary);
    for (const overrides of [
      { executable: process.execPath, args: ["--version"] },
      { executable: "/usr/bin/true", args: ["--version"] },
      { executable: "/dev/null", args: [] },
      { executable: `/proc/self/${canary}`, args: [] },
      { cwd: `${file}-missing` },
    ]) {
      const { result, stdout, stderr } = await capture(
        request([canary], overrides),
      );
      assert.equal(result.code, "spawn-error");
      assert.equal(result.cleanup, "not-started");
      assert.equal(stdout, undefined);
      assert.equal(stderr, undefined);
      assert.ok(!JSON.stringify(result).includes(canary));
    }
  },
);

test(
  "drains both pipes at their exact limits and withholds incomplete output on overflow",
  linux,
  async (t) => {
    const { request } = await fixture(t);
    const size = 384 * 1024;
    const limits = {
      stdoutBytes: size,
      stderrBytes: size,
      combinedBytes: 2 * size,
    };
    const args = ["output", String(size), String(size)];
    const { result, stdout, stderr } = await capture(request(args, limits));
    assert.equal(result.code, "exited");
    assert.ok(stdout?.equals(Buffer.alloc(size, 0x61)));
    assert.ok(stderr?.equals(Buffer.alloc(size, 0x62)));
    for (const lower of [
      { stdoutBytes: size - 1 },
      { stderrBytes: size - 1 },
      { combinedBytes: 2 * size - 1 },
    ]) {
      const failed = await capture(request(args, { ...limits, ...lower }));
      assert.equal(failed.result.code, "output-limit");
      assert.equal(failed.result.cleanup, "confirmed");
      assert.equal(failed.stdout, undefined);
      assert.equal(failed.stderr, undefined);
    }
  },
);

test(
  "distinguishes signal death, deadline expiry and cancellation before spawn",
  linux,
  async (t) => {
    const { cwd, request } = await fixture(t);
    const signalled = await runFixtureProcess(request(["signal"]));
    assert.equal(signalled.code, "signalled");
    assert.equal(signalled.signal, "SIGTERM");
    assert.equal(signalled.cleanup, "confirmed");
    const timedOut = await runFixtureProcess(
      request(["wait"], { timeoutMs: 150 }),
    );
    assert.equal(timedOut.code, "timeout");
    assert.equal(timedOut.cleanup, "confirmed");
    const cancelled = await runFixtureProcess(request(["wait", "pre-abort"]), {
      signal: AbortSignal.abort("fixture-private-reason"),
    });
    assert.equal(cancelled.code, "cancelled");
    assert.equal(cancelled.cleanup, "not-started");
    assert.equal(existsSync(join(cwd, "pid-pre-abort")), false);
    assert.ok(!JSON.stringify(cancelled).includes("fixture-private-reason"));
  },
);

for (const budget of ["concurrency", "capture"]) {
  test(
    `refuses excess ${budget} immediately and restores admission after cleanup`,
    linux,
    async (t) => {
      const { cwd, request } = await fixture(t);
      const limits =
        budget === "capture"
          ? {
              stdoutBytes: processLimits.stdoutBytes,
              stderrBytes: processLimits.stderrBytes,
              combinedBytes: processLimits.combinedBytes,
            }
          : { stdoutBytes: 0, stderrBytes: 0, combinedBytes: 0 };
      const slots =
        budget === "capture"
          ? Math.floor(
              processLimits.aggregateCaptureBytes /
                (limits.stdoutBytes + limits.stderrBytes),
            )
          : processLimits.concurrent;
      if (budget === "capture") assert.ok(slots < processLimits.concurrent);
      const controller = new AbortController();
      const names = Array.from({ length: slots }, (_, i) => `slot-${i}`);
      const runs = names.map((name) =>
        runFixtureProcess(request(["wait", name], limits), {
          signal: controller.signal,
        }),
      );
      try {
        await Promise.all(names.map((name) => ready(cwd, name)));
        const excess = await runFixtureProcess(
          request(["wait", "excess"], limits),
        );
        assert.equal(excess.code, "capacity");
        assert.equal(excess.cleanup, "not-started");
        assert.equal(existsSync(join(cwd, "pid-excess")), false);
      } finally {
        controller.abort();
        for (const run of await Promise.all(runs))
          assert.equal(run.code, "cancelled");
      }
      assert.equal(
        (await runFixtureProcess(request(["output", "0", "0"], limits))).code,
        "exited",
      );
    },
  );
}

test(
  "cancellation escalates after the leader ignores graceful termination",
  linux,
  async (t) => {
    const { cwd, request } = await fixture(t);
    const controller = new AbortController();
    const run = runFixtureProcess(request(["ignore-term"]), {
      signal: controller.signal,
    });
    try {
      await ready(cwd, "ignore-term");
    } finally {
      controller.abort();
    }
    const result = await run;
    assert.equal(result.code, "cancelled");
    assert.equal(result.cleanup, "confirmed");
    assert.equal(result.signal, "SIGKILL");
    assert.ok(existsSync(join(cwd, "received-term")));
  },
);

test(
  "cancellation terminates the leader, child and grandchild",
  linux,
  async (t) => {
    const { cwd, request } = await fixture(t);
    const controller = new AbortController();
    const run = runFixtureProcess(request(["tree", "2"]), {
      signal: controller.signal,
    });
    let pids: number[];
    try {
      pids = await Promise.all(
        [0, 1, 2].map((depth) => ready(cwd, `tree-${depth}`)),
      );
    } finally {
      controller.abort();
    }
    const result = await run;
    assert.equal(result.code, "cancelled");
    assert.equal(result.cleanup, "confirmed");
    for (const pid of pids) assert.equal(await processState(pid), undefined);
  },
);

test(
  "leader exit with an occupied numeric group leaves identity uncertain",
  linux,
  async (t) => {
    const { cwd, request } = await fixture(t);
    const { result, stdout, stderr } = await capture(request(["leave-pipes"]));
    assert.equal(result.code, "cleanup-error");
    assert.equal(result.exitCode, 0);
    assert.equal(stdout, undefined);
    assert.equal(stderr, undefined);
    const state = await processState(await ready(cwd, "hold-pipes"));
    // A host's init may retain orphan zombies past the final cleanup deadline.
    if (state === "Z") assert.equal(result.cleanup, "unconfirmed");
    else {
      assert.equal(state, undefined);
      assert.ok(
        result.cleanup === "confirmed" || result.cleanup === "unconfirmed",
      );
    }
  },
);

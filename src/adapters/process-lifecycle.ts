import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { addAbortListener, type EventEmitter } from "node:events";
import type {
  ProcessCode,
  ProcessOptions,
  ProcessOutcome,
  ProcessOutput,
} from "../core/process.ts";
import type { PreparedProcess } from "./process-request.ts";

const graceMs = 250;
const killWaitMs = 1_000;
const probeMs = 25;

// Returned by trusted backend code for this launch. Delivery must only address
// this invocation's group. A probe that cannot establish the original group's
// state (including a possibly recycled number) must report "unknown".
export interface ProcessGroupControl {
  probe(): "present" | "absent" | "unknown";
  signal(action: "SIGTERM" | "SIGKILL"): void;
}

function ignoreLateError(): void {}

// Both lifecycle implementations lend complete captures to the same
// synchronous consumer contract. A rejected asynchronous parser is contained.
export function consumeProcessOutput(
  consume: ProcessOptions["consumeOutput"],
  output: ProcessOutput,
): "exited" | "consumer-error" {
  try {
    const value: unknown = consume?.(output);
    if (value === undefined) return "exited";
    void Promise.resolve(value).catch(ignoreLateError);
  } catch {
    return "consumer-error";
  }
  return "consumer-error";
}

function absorbLateErrors(child: ChildProcessWithoutNullStreams) {
  for (const emitter of [child, child.stdin, child.stdout, child.stderr])
    emitter?.on("error", ignoreLateError);
}

// A failed Linux spawn may have opened pipes even though no PID exists.
// Keep its reservation until Node closes the child handle and every such pipe.
function closeFailedSpawn(
  child: ChildProcessWithoutNullStreams,
): Promise<ProcessOutcome> {
  absorbLateErrors(child);
  return new Promise((resolve) => {
    const pipes = [child.stdin, child.stdout, child.stderr].filter(
      (pipe) => pipe != null,
    );
    const pending = new Set<EventEmitter>([
      child,
      ...pipes.filter((pipe) => !pipe.closed),
    ]);
    const timer = setTimeout(() => finish("unconfirmed"), graceMs + killWaitMs);
    function finish(cleanup: "unconfirmed" | "not-started") {
      clearTimeout(timer);
      for (const emitter of pending) emitter.off("close", closed);
      if (cleanup === "unconfirmed") child.unref();
      resolve({
        code: "spawn-error",
        exitCode: null,
        signal: null,
        cleanup,
        stdoutBytes: 0,
        stderrBytes: 0,
      });
    }
    function closed(this: EventEmitter) {
      pending.delete(this);
      if (pending.size === 0) finish("not-started");
    }
    for (const emitter of pending) emitter.once("close", closed);
    for (const pipe of pipes) pipe.destroy();
  });
}

// Observe a child already launched by the admission-controlled Linux adapter.
export function observeLinuxProcess(
  child: ChildProcessWithoutNullStreams,
  request: PreparedProcess,
  options: ProcessOptions,
  deadline: number,
  { stdout, stderr }: { stdout: Buffer; stderr: Buffer },
  group: ProcessGroupControl,
): Promise<ProcessOutcome> {
  const signal = options.signal as AbortSignal | undefined;
  if (child.pid === undefined) return closeFailedSpawn(child);

  return new Promise((resolve) => {
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let exitCode: number | null = null;
    let exitSignal: NodeJS.Signals | null = null;
    let leaderExited = false;
    let groupAbsent = false;
    let closed = false;
    let settled = false;
    let cause: ProcessCode | undefined;
    let grace: NodeJS.Timeout | undefined;
    let cleanupDeadline: NodeJS.Timeout | undefined;
    let poll: NodeJS.Timeout | undefined;
    const detach: (() => void)[] = [];
    const runtime = setTimeout(
      () => stop("timeout"),
      Math.max(0, Math.ceil(deadline - performance.now())),
    );

    function listen<Args extends unknown[]>(
      target: EventEmitter,
      event: string,
      handler: (...args: Args) => void,
    ) {
      target.on(event, handler);
      detach.push(() => target.off(event, handler));
    }

    function probeGroup() {
      if (groupAbsent) return "absent";
      try {
        const state = group.probe();
        groupAbsent = state === "absent";
        return state;
      } catch {
        return "unknown";
      }
    }

    function signalGroup(action: "SIGTERM" | "SIGKILL") {
      if (groupAbsent) return;
      try {
        group.signal(action);
      } catch {
        // Losing a control channel can leave group members alive. Keep the
        // bounded observation and escalation timers even if delivery fails.
      }
    }

    function finish(code: ProcessCode, cleanup: ProcessOutcome["cleanup"]) {
      if (settled) return;
      settled = true;
      clearTimeout(runtime);
      clearTimeout(grace);
      clearTimeout(cleanupDeadline);
      clearInterval(poll);
      for (const remove of detach) remove();

      // A destroyed pipe or an unconfirmed child may still emit an error.
      // Leave no listener holding the request, parser or buffers in that case.
      absorbLateErrors(child);
      if (cleanup === "unconfirmed") child.unref();

      if (code === "exited" && exitCode !== null && options.consumeOutput) {
        code = consumeProcessOutput(options.consumeOutput, {
          exitCode,
          stdout: stdout.subarray(0, stdoutBytes),
          stderr: stderr.subarray(0, stderrBytes),
        });
      }
      // The trusted parser borrows the views for its synchronous call only.
      // A transferred buffer is already detached.
      if (stdout.length) stdout.fill(0);
      if (stderr.length) stderr.fill(0);
      resolve({
        code,
        exitCode,
        signal: exitSignal,
        cleanup,
        stdoutBytes,
        stderrBytes,
      });
    }

    function checkCleanup() {
      if (cause && leaderExited && probeGroup() === "absent" && closed)
        finish(cause, "confirmed");
    }

    function pendingStop() {
      if (signal?.aborted) return "cancelled";
      if (performance.now() >= deadline) return "timeout";
      return undefined;
    }

    function stop(reason: ProcessCode) {
      if (settled || cause) return;
      cause = pendingStop() ?? reason;
      clearTimeout(runtime);
      signalGroup("SIGTERM");
      // Output can no longer be delivered. Release the pipe handles even if
      // another session inherited a writer and never closes it.
      child.stdin.destroy();
      child.stdout.destroy();
      child.stderr.destroy();
      grace = setTimeout(() => signalGroup("SIGKILL"), graceMs);
      poll = setInterval(checkCleanup, probeMs);
      cleanupDeadline = setTimeout(() => {
        checkCleanup();
        if (!settled) finish(cause ?? "cleanup-error", "unconfirmed");
      }, graceMs + killWaitMs);
      checkCleanup();
    }

    function running() {
      const pending = pendingStop();
      if (pending) stop(pending);
      return !settled && !cause;
    }

    function capture(stream: "stdout" | "stderr", bytes: Buffer) {
      if (!running()) return;
      const target = stream === "stdout" ? stdout : stderr;
      const used = stream === "stdout" ? stdoutBytes : stderrBytes;
      if (
        bytes.length > target.length - used ||
        bytes.length > request.combinedBytes - stdoutBytes - stderrBytes
      ) {
        stop("output-limit");
        return;
      }
      target.set(bytes, used);
      if (stream === "stdout") stdoutBytes += bytes.length;
      else stderrBytes += bytes.length;
    }

    listen(child, "spawn", () => {
      if (running()) {
        // An empty write to a peer that already exited can fail with EPIPE.
        // With no payload, only the EOF is required.
        try {
          child.stdin.end(request.stdin.length ? request.stdin : undefined);
        } catch {
          stop("input-error");
        }
      }
    });
    listen(child, "error", () => stop("spawn-error"));
    listen(child.stdin, "error", () => stop("input-error"));
    listen(child.stdin, "close", () => {
      if (!child.stdin.writableFinished) stop("input-error");
    });
    for (const name of ["stdout", "stderr"] as const) {
      const pipe = child[name];
      listen(pipe, "data", (bytes: Buffer) => capture(name, bytes));
      listen(pipe, "error", () => stop("output-error"));
      listen(pipe, "close", () => {
        if (!pipe.readableEnded) stop("output-error");
      });
    }
    listen(child, "exit", (code: number | null, sig: NodeJS.Signals | null) => {
      leaderExited = true;
      exitCode = code;
      exitSignal = sig;
      if (running()) {
        const remaining = probeGroup();
        if (sig !== null) stop("signalled");
        else if (remaining === "present") stop("descendants");
        else if (remaining === "unknown" || code === null)
          stop("cleanup-error");
      }
      checkCleanup();
    });
    listen(child, "close", () => {
      closed = true;
      if (running()) {
        if (!leaderExited || !groupAbsent) stop("cleanup-error");
        else if (!child.stdin.writableFinished) stop("input-error");
        else if (!child.stdout.readableEnded || !child.stderr.readableEnded)
          stop("output-error");
        else finish("exited", "confirmed");
      }
      checkCleanup();
    });
    if (signal) {
      const sub = addAbortListener(signal, () => stop("cancelled"));
      detach.push(() => sub[Symbol.dispose]());
    }
    running();
  });
}

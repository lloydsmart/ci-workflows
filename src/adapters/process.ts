import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { debuglog } from "node:util";
import { isMainThread } from "node:worker_threads";
import {
  processLimits,
  type ProcessCode,
  type ProcessOptions,
  type ProcessOutcome,
  type ProcessRequest,
} from "../core/process.ts";
import {
  observeLinuxProcess,
  type ProcessGroupControl,
} from "./process-lifecycle.ts";
import {
  checkFields,
  type PreparedProcess,
  prepareProcess,
} from "./process-request.ts";

let occupied = 0;
let reservedBytes = 0;

export function unavailable(code: ProcessCode): ProcessOutcome {
  return {
    code,
    exitCode: null,
    signal: null,
    cleanup: "not-started",
    stdoutBytes: 0,
    stderrBytes: 0,
  };
}

// The allocator belongs to one trusted coordinator. Workers and additional
// coordinator processes would each have independent accounting.
const debugChannels = ["child_process", "stream", "net"].map((name) =>
  debuglog(name),
);
function supported() {
  return (
    process.platform === "linux" &&
    process.arch === "x64" &&
    isMainThread &&
    process.versions.node.startsWith("24.") &&
    process.permission === undefined &&
    !debugChannels.some((channel) => channel.enabled)
  );
}

// Bind control at launch. Return undefined only for a confirmed refusal
// before spawning. An exception during hand-off leaves ownership uncertain.
type Launch = (request: PreparedProcess) =>
  | {
      child: ChildProcessWithoutNullStreams;
      group: ProcessGroupControl;
    }
  | undefined;

// The host selects the backend at composition time. Requests and options
// cannot select it. All runners share the coordinator's admission counters.
export function createProcessRunner(launch?: Launch) {
  return createLifecycleRunner(
    launch &&
      (async (prepared, options, deadline, capture) => {
        const launched = launch(prepared);
        if (!launched) return unavailable("spawn-error");
        return observeLinuxProcess(
          launched.child,
          prepared,
          options,
          deadline,
          capture,
          launched.group,
        );
      }),
  );
}

type Lifecycle = (
  request: PreparedProcess,
  options: ProcessOptions,
  deadline: number,
  capture: { stdout: Buffer; stderr: Buffer },
) => Promise<ProcessOutcome>;

// One allocator for the controlled-child fixture and the descriptor-owned backend.
export function createLifecycleRunner(observe?: Lifecycle) {
  return (request: ProcessRequest, options: ProcessOptions = {}) =>
    executeProcess(observe, request, options);
}

// No production termination backend has been established on this baseline.
export const runProcess = createProcessRunner();

async function executeProcess(
  observe: Lifecycle | undefined,
  request: ProcessRequest,
  options: ProcessOptions,
): Promise<ProcessOutcome> {
  if (!supported()) return unavailable("unsupported-host");
  let prepared: PreparedProcess;
  let executionOptions: ProcessOptions;
  try {
    checkFields(options, [], ["signal", "consumeOutput"]);
    const consumeOutput = Object.hasOwn(options, "consumeOutput")
      ? options.consumeOutput
      : undefined;
    const signal = Object.hasOwn(options, "signal")
      ? options.signal
      : undefined;
    if (consumeOutput !== undefined && typeof consumeOutput !== "function")
      return unavailable("invalid-request");
    executionOptions = consumeOutput ? { consumeOutput } : {};
    if (signal !== undefined) {
      if (!(signal instanceof AbortSignal))
        return unavailable("invalid-request");
      // Use the native cancellation state and listener methods even if a
      // caller has decorated its signal instance.
      const cancellation = AbortSignal.any([signal]);
      if (cancellation.aborted) return unavailable("cancelled");
      executionOptions = { ...executionOptions, signal: cancellation };
    }
    prepared = prepareProcess(request);
  } catch {
    return unavailable("invalid-request");
  }
  if (!observe) return unavailable("termination-unavailable");
  const stdoutCapacity = Math.min(prepared.stdoutBytes, prepared.combinedBytes);
  const stderrCapacity = Math.min(prepared.stderrBytes, prepared.combinedBytes);
  const bytes = stdoutCapacity + stderrCapacity;
  if (
    occupied >= processLimits.concurrent ||
    reservedBytes + bytes > processLimits.aggregateCaptureBytes
  )
    return unavailable("capacity");
  occupied++;
  reservedBytes += bytes;
  let releaseSlot = true;
  try {
    const deadline = performance.now() + prepared.timeoutMs;
    // Allocate once per stream so that tiny chunks cannot grow an unbounded
    // chunk list or retain a much larger pooled buffer.
    const capture = {
      stdout: Buffer.alloc(stdoutCapacity),
      stderr: Buffer.alloc(stderrCapacity),
    };
    if (executionOptions.signal?.aborted) return unavailable("cancelled");
    if (performance.now() >= deadline) return unavailable("timeout");
    releaseSlot = false;
    const result = await observe(prepared, executionOptions, deadline, capture);
    // Never admit a replacement for a group whose termination was uncertain.
    releaseSlot = result.cleanup !== "unconfirmed";
    return result;
  } catch {
    if (releaseSlot) return unavailable("spawn-error");
    // An unexpected adapter failure supplies no reliable cleanup observation.
    return {
      code: "cleanup-error",
      exitCode: null,
      signal: null,
      cleanup: "unconfirmed",
      stdoutBytes: 0,
      stderrBytes: 0,
    };
  } finally {
    if (releaseSlot) occupied--;
    reservedBytes -= bytes;
  }
}

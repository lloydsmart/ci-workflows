import { constants } from "node:os";
import type {
  ProcessCode,
  ProcessOptions,
  ProcessOutcome,
} from "../core/process.ts";
import { consumeProcessOutput } from "./process-lifecycle.ts";
import type { HostReply } from "./execution-channel.ts";
import { unavailable } from "./process.ts";

export function unconfirmed(
  code: ProcessCode = "observation-incomplete",
): ProcessOutcome {
  return { ...unavailable(code), cleanup: "unconfirmed" };
}
function confirmed(code: ProcessCode): ProcessOutcome {
  return { ...unavailable(code), cleanup: "confirmed" };
}
type Capture = { stdout: Buffer; stderr: Buffer };
type Final = {
  assignment: string;
  activation: string;
  recovery: string;
  empty: string;
};
export interface Reservation {
  lease: string;
  activation: string;
  recovery: string;
  candidate?: string;
}

function disposition(
  cause: string,
  native: string,
  out: string,
  err: string,
  options: ProcessOptions,
  capture: Capture,
): ProcessOutcome {
  const numeric = /^(0|[1-9][0-9]{0,2})$/.test(native) && Number(native) <= 255;
  const signal = Object.entries(constants.signals).find(
    ([, n]) => String(-n) === native,
  )?.[0];
  if (
    cause === "exited" &&
    numeric &&
    [out, err].every(
      (s, i) =>
        s === "-" ||
        (s.length <= 2 * (i ? capture.stderr : capture.stdout).length &&
          /^(?:[0-9a-f]{2})+$/.test(s)),
    )
  ) {
    const copy = (s: string, b: Buffer) =>
      b.subarray(0, s === "-" ? 0 : b.write(s, 0, "hex"));
    const stdout = copy(out, capture.stdout);
    const stderr = copy(err, capture.stderr);
    const stdoutBytes = stdout.length,
      stderrBytes = stderr.length;
    try {
      const code = consumeProcessOutput(options.consumeOutput, {
        exitCode: Number(native),
        stdout,
        stderr,
      });
      return {
        ...confirmed(code),
        exitCode: Number(native),
        stdoutBytes,
        stderrBytes,
      };
    } finally {
      if (capture.stdout.length) capture.stdout.fill(0);
      if (capture.stderr.length) capture.stderr.fill(0);
    }
  }
  if (out !== "-" || err !== "-") return confirmed("observation-incomplete");
  if (cause === "signalled" && signal)
    return { ...confirmed("signalled"), signal };
  if (cause === "exec_failed" && native === "-")
    return confirmed("exec-failed");
  if (cause === "setup_failed" && native === "-")
    return confirmed("setup-failed");
  if (numeric || signal) {
    if (cause === "resource_limit") return confirmed("resource-limit");
    if (cause === "output_limit") return confirmed("output-limit");
    if (cause === "cancelled" || cause === "timeout" || cause === "descendants")
      return confirmed(cause);
  }
  return confirmed("observation-incomplete");
}

// Retirement is independent of both native status and parser acceptance.
// Only a matching complete execution reaches the borrowed-output callback.
export function readExecutionObservation(
  { terminal: line, selection }: HostReply,
  session: Reservation,
  pending: "cancelled" | "timeout" | undefined,
  options: ProcessOptions,
  capture: Capture,
): { process: ProcessOutcome; original?: Final } {
  const { lease, activation, recovery } = session;
  // Only the channel knows whether a prepared selection reached write().
  const assignment = selection === "none" ? "-" : session.candidate;
  if (!assignment) return { process: unconfirmed() };
  if (!activation && line === "refused")
    return { process: unavailable("admission-refused") };
  if (!activation && line === `incomplete ${lease} setup-failed`)
    return { process: unconfirmed("setup-failed") };
  const [
    phase,
    key,
    unit,
    holder,
    binding,
    empty,
    cause,
    native,
    out,
    err,
    ...extra
  ] = line.split(" ");
  if (
    !activation ||
    phase !== "retired" ||
    key !== lease ||
    unit !== activation ||
    holder !== recovery ||
    binding !== assignment ||
    (empty !== "populated_zero" && empty !== "original_offlined") ||
    !cause ||
    !native ||
    !out ||
    !err ||
    extra.length
  )
    return { process: unconfirmed() };
  if (assignment === "-") {
    const withdrawn =
      cause === "withdrawn" &&
      [native, out, err].every((field) => field === "-");
    return {
      process: confirmed(
        withdrawn ? (pending ?? "admission-refused") : "observation-incomplete",
      ),
    };
  }
  const original = { assignment, activation, recovery, empty };
  if (pending) return { process: confirmed(pending), original };
  if (selection === "write-error")
    return { process: confirmed("observation-incomplete"), original };
  return {
    process: disposition(cause, native, out, err, options, capture),
    original,
  };
}

import type { PlanDigest } from "../planning/index.ts";
import { boundedArray, evidenceRecord } from "../results/evidence-schema.ts";
import {
  selectionId,
  specificationId,
  type Assignment,
  type ExecutionSpec,
} from "./specification.ts";

// Expected measurements. A supervisor would have to obtain the corresponding
// facts from live original objects, independently of the request and payload.
export function boundary(spec: ExecutionSpec, digest: PlanDigest) {
  return {
    specification: specificationId(spec, digest),
    workload: spec.workload,
    original: digest(["leaf", spec.workload]),
    view: digest(["input-view", spec.workload]),
    scratch: digest(["scratch", spec.workload]),
    streams: digest(["pipes", spec.workload]),
    material: spec.session.material,
    runtime: digest(spec.session.runtime),
    inputs: digest(spec.inputs),
    command: digest(spec.command),
    restrictions: digest(spec.restrictions),
    limits: digest(spec.limits),
    protected: true,
    live: true,
  } as const;
}

export function releaseId(assignment: Assignment, digest: PlanDigest) {
  return digest([
    "synthetic-release-v1",
    selectionId(assignment, digest),
    boundary(assignment.spec, digest),
  ]);
}

export function units(spec: ExecutionSpec, digest: PlanDigest) {
  return spec.inputs.map((input, i) =>
    digest(["synthetic-unit-v1", spec.workload, i, input]),
  );
}

export type Stop =
  | "cancelled"
  | "timeout"
  | "resource-limit"
  | "output-limit"
  | "stream-error"
  | "descendants"
  | "signal"
  | "exec-failed"
  | "lost-assurance";

export interface Completion {
  readonly disposition:
    | { readonly kind: "exit" | "signal"; readonly value: number }
    | { readonly kind: "exec-failed" };
  readonly stop: Stop | null;
  readonly descendants: boolean;
  readonly stdout: { readonly bytes: number; readonly eof: boolean };
  readonly stderr: { readonly bytes: number; readonly eof: boolean };
  readonly usage: {
    readonly cpuMs: number;
    readonly memoryBytes: number;
    readonly swapBytes: number;
    readonly tasks: number;
    readonly scratchBytes: number;
    readonly scratchInodes: number;
    readonly limitHit: boolean;
  };
  readonly consumed: readonly string[];
}

function count(value: number) {
  return Number.isSafeInteger(value) && !Object.is(value, -0) && value >= 0;
}

// Reject impossible or incomplete records. Preserve observations of failures,
// including native status after an earlier stop and final resource readings.
export function nativeStop(
  facts: Completion,
  spec: ExecutionSpec,
): Stop | null {
  evidenceRecord(facts, [
    "disposition",
    "stop",
    "descendants",
    "stdout",
    "stderr",
    "usage",
    "consumed",
  ]);
  const { usage, disposition, stdout, stderr, stop } = facts;
  const { limits } = spec;
  const metrics = [
    "cpuMs",
    "memoryBytes",
    "swapBytes",
    "tasks",
    "scratchBytes",
    "scratchInodes",
  ] as const;
  evidenceRecord(usage, [...metrics, "limitHit"]);
  evidenceRecord(
    disposition,
    disposition.kind === "exec-failed" ? ["kind"] : ["kind", "value"],
  );
  for (const stream of [stdout, stderr]) {
    evidenceRecord(stream, ["bytes", "eof"]);
    if (!count(stream.bytes) || typeof stream.eof !== "boolean")
      throw new Error("invalid-stream");
  }
  if (
    !metrics.every((k) => count(usage[k])) ||
    typeof usage.limitHit !== "boolean" ||
    typeof facts.descendants !== "boolean" ||
    !boundedArray(facts.consumed, 64).every(
      (id) => typeof id === "string" && /^[0-9a-f]{64}$/u.test(id),
    ) ||
    ![
      null,
      "cancelled",
      "timeout",
      "resource-limit",
      "output-limit",
      "stream-error",
      "descendants",
      "signal",
      "exec-failed",
      "lost-assurance",
    ].includes(stop)
  )
    throw new Error("invalid-completion");
  if (disposition.kind === "exec-failed") return stop ?? "exec-failed";
  if (
    !["exit", "signal"].includes(disposition.kind) ||
    !count(disposition.value) ||
    disposition.value > 255 ||
    (disposition.kind === "signal" && !disposition.value)
  )
    throw new Error("invalid-status");
  if (stop) return stop;
  if (usage.limitHit || metrics.some((k) => usage[k] > limits[k]))
    return "resource-limit";
  if (
    stdout.bytes > limits.stdoutBytes ||
    stderr.bytes > limits.stderrBytes ||
    stdout.bytes + stderr.bytes > limits.combinedBytes
  )
    return "output-limit";
  if (!stdout.eof || !stderr.eof) return "stream-error";
  if (facts.descendants) return "descendants";
  return disposition.kind === "signal" ? "signal" : null;
}

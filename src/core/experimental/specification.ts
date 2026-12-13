// Phase B.1. Logical values for synthetic trace verification only. No launch
// interface, native handles, transport, catalogue entries or production grants.
import type { PlanDigest, PlanningBinding } from "../planning/index.ts";
import type { WorkExpectation } from "../results/evidence.ts";

export interface RuntimeFile {
  readonly path: string;
  readonly role:
    | "executable"
    | "interpreter"
    | "program"
    | "module"
    | "loader"
    | "library"
    | "helper"
    | "configuration"
    | "data";
  readonly mode: "read" | "read-execute";
  readonly bytes: number;
  readonly sha256: string;
  // Exact dependency edges. Paths refer only to members of this layout.
  readonly dependencies: readonly string[];
}

export interface Runtime {
  readonly cache: {
    readonly descriptor: string;
    readonly artefact: string;
    readonly writerDomain: string;
  };
  readonly toolDigest: string;
  readonly abi: string;
  readonly files: readonly RuntimeFile[];
  readonly lookup: "declared-edges-only";
}

export interface SessionSpec {
  readonly version: "synthetic-session-v1";
  readonly binding: PlanningBinding;
  readonly attempt: number;
  readonly components: {
    readonly coordinator: string;
    readonly backend: string;
    readonly recovery: string;
    readonly guest: string;
    readonly profile: string;
  };
  readonly host: string;
  readonly domain: "static" | "scanner";
  readonly job: string;
  readonly id: string;
  readonly supervisor: string;
  readonly recovery: string;
  readonly original: string;
  readonly material: string;
  readonly runtime: Runtime;
  readonly capacity: {
    readonly workloads: number;
    readonly totalCpuMs: number;
    readonly workingBytes: number;
    readonly recoveryBytes: number;
  };
  readonly deadline: number;
  readonly recoveryDeadline: number;
}

export interface Input {
  readonly role: "source" | "context" | "fragment" | "empty-comparison";
  readonly path: string;
  readonly mode: "100644" | "100755" | "040000";
  readonly bytes: number;
  readonly sha256: string;
  readonly contribution: {
    readonly edge: number;
    readonly line: number;
  } | null;
}

export interface ExecutionSpec {
  readonly version: "synthetic-workload-v1";
  readonly session: SessionSpec;
  readonly workload: string;
  readonly reservation: string;
  readonly expires: number;
  readonly deadline: number;
  // The protected coordinator keeps the review, settings, policy and inventory
  // preimages. The native peer only needs an opaque assignment commitment.
  readonly intent: string;
  readonly inputs: readonly Input[];
  readonly command: {
    // Index in runtime.files. For an interpreter, argv[programArgument]
    // identifies the reviewed program in the same closure.
    readonly executable: number;
    readonly programArgument: number | null;
    readonly argv: readonly string[];
    readonly environment: readonly (readonly [string, string])[];
    readonly cwd: string;
    readonly descriptors: readonly [
      "closed-input",
      "private-stdout",
      "private-stderr",
    ];
  };
  readonly restrictions: {
    readonly filesystem: "sealed-runtime-read-only-data-private-scratch";
    readonly credentials: "none";
    readonly network: "none";
    readonly execution: "reviewed-runtime-only";
    readonly projectCode: false;
  };
  readonly limits: {
    readonly cpuMs: number;
    readonly memoryBytes: number;
    readonly swapBytes: 0;
    readonly tasks: number;
    readonly scratchBytes: number;
    readonly scratchInodes: number;
    readonly stdoutBytes: number;
    readonly stderrBytes: number;
    readonly combinedBytes: number;
  };
  readonly observations: readonly [
    "held-boundary",
    "release-recheck",
    "native-exec",
    "native-wait",
    "first-stop",
    "stream-eofs",
    "resource-use",
    "input-consumption",
    "original-retirement",
  ];
}

// Protected assignment table, outside the observed trace. The final binding
// is separate so that preparation never needs to predict a final task ID.
export interface Assignment {
  readonly spec: ExecutionSpec;
  readonly work: WorkExpectation;
  readonly plan: string | null;
}

export interface ModelSession {
  readonly spec: SessionSpec;
  readonly assignments: readonly Assignment[];
  // In-process stand-ins for independently established channel endpoints.
  readonly peers: {
    readonly coordinator: { readonly job: string };
    readonly supervisor: { readonly activation: string };
    readonly recovery: { readonly activation: string };
    readonly host: { readonly job: string; readonly attempt: number };
  };
}

export function specificationId(spec: ExecutionSpec, digest: PlanDigest) {
  return digest(["synthetic-specification-v1", spec]);
}

export function selectionId(assignment: Assignment, digest: PlanDigest) {
  return digest([
    "synthetic-selection-v1",
    specificationId(assignment.spec, digest),
    assignment.plan,
    assignment.work,
  ]);
}

export function captureBytes({ limits }: ExecutionSpec) {
  return (
    Math.min(limits.stdoutBytes, limits.combinedBytes) +
    Math.min(limits.stderrBytes, limits.combinedBytes)
  );
}

export function runtimeBytes({ runtime }: SessionSpec) {
  return runtime.files.reduce((sum, file) => sum + file.bytes, 0);
}

export function leafBytes(spec: ExecutionSpec) {
  return (
    spec.limits.memoryBytes +
    captureBytes(spec) +
    spec.inputs.reduce((n, input) => n + input.bytes, 0)
  );
}

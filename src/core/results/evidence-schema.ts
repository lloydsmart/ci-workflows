// Authenticated transport metadata and worker payloads arrive through separate
// channels. These readers accept plain in-memory data. A transport must bound
// bytes and reject duplicate JSON names before constructing that data.
export const evidenceLimits = Object.freeze({
  entries: 2048,
  findings: 256,
  producerLength: 128,
});
export type ScannerMode = "full-history" | "staged" | "working-tree";
export type Requirement = "required" | "advisory";
export type Severity = "warning" | "error";
export interface WorkExpectation {
  readonly kind: "task" | "scanner";
  readonly id: string;
  readonly scopeId: string;
  readonly requirement: Requirement;
  readonly threshold: Severity;
  readonly coverageMode: ScannerMode | null;
  readonly policyDigest: string | null;
  readonly sourceCount: number;
}
export interface NormalisedFinding {
  readonly severity: Severity;
  // Ordinal in the planned partition. Scanner findings carry no location.
  readonly source: number | null;
  readonly line: number | null;
}
export type ScanCoverage =
  | {
      readonly mode: "full-history";
      readonly policyDigest: string;
      readonly allRefs: boolean;
      readonly testedCommit: boolean;
      readonly completeHistory: boolean;
      readonly rootPatches: boolean;
    }
  | {
      readonly mode: "staged" | "working-tree";
      readonly policyDigest: string;
      readonly completeSnapshot: boolean;
    };
export type ExecutionReport = {
  readonly version: 1;
  readonly id: string;
  readonly scopeId: string;
} & (
  | {
      readonly completion: "completed";
      readonly contract: "satisfied" | "violated";
      readonly findings: readonly NormalisedFinding[];
      readonly coverage: ScanCoverage | null;
    }
  | {
      readonly completion: "tool-error" | "execution-error";
      readonly contract: null;
      readonly findings: null;
      readonly coverage: null;
    }
);
export interface HostObservation {
  readonly version: 1;
  readonly id: string;
  readonly scopeId: string;
  readonly producer: string;
  readonly status: "success" | "failure" | "cancelled" | "skipped";
  readonly execution: "completed" | "unobserved" | "incomplete";
  readonly coverage: ScanCoverage | null;
}
export interface ReportDelivery {
  readonly id: string;
  readonly producer: string;
  readonly report: ExecutionReport;
}

function invalid(): never {
  throw new Error("Invalid evidence");
}
function ownValue(record: object, key: string): unknown {
  const field = Object.getOwnPropertyDescriptor(record, key);
  if (!field?.enumerable || !Object.hasOwn(field, "value")) invalid();
  return field.value;
}
function record(
  input: unknown,
  names: readonly string[],
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    (Object.getPrototypeOf(input) !== Object.prototype &&
      Object.getPrototypeOf(input) !== null) ||
    Reflect.ownKeys(input).length !== names.length
  )
    invalid();
  return Object.fromEntries(names.map((name) => [name, ownValue(input, name)]));
}
export { record as evidenceRecord };
export function boundedArray(input: unknown, max: number): readonly unknown[] {
  if (
    !Array.isArray(input) ||
    Object.getPrototypeOf(input) !== Array.prototype ||
    input.length > max ||
    Reflect.ownKeys(input).length !== input.length + 1
  )
    invalid();
  return Array.from({ length: input.length }, (_, i) =>
    ownValue(input, String(i)),
  );
}
// Only the independent delivery/host record determines routing. Never echo its
// key into diagnostics. The full schema is checked before accepting the row.
export function evidenceId(row: unknown): string {
  if (!row || typeof row !== "object") invalid();
  const id = ownValue(row, "id");
  if (typeof id !== "string" || id.length === 0 || id.length > 96) invalid();
  return id;
}
function producer(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > evidenceLimits.producerLength ||
    /[^a-zA-Z0-9_.:@/-]/u.test(value)
  )
    invalid();
  return value;
}
function flag(value: unknown): boolean {
  if (typeof value !== "boolean") invalid();
  return value;
}
function coverage(
  value: unknown,
  expected: WorkExpectation,
  completed: boolean,
): ScanCoverage | null {
  if (!completed || expected.kind === "task") {
    if (value !== null) invalid();
    return null;
  }
  const mode = expected.coverageMode;
  const policyDigest = expected.policyDigest;
  if (mode === null || policyDigest === null) invalid();
  if (mode === "full-history") {
    const data = record(value, [
      "mode",
      "policyDigest",
      "allRefs",
      "testedCommit",
      "completeHistory",
      "rootPatches",
    ]);
    if (data.mode !== mode || data.policyDigest !== policyDigest) invalid();
    return {
      mode,
      policyDigest,
      allRefs: flag(data.allRefs),
      testedCommit: flag(data.testedCommit),
      completeHistory: flag(data.completeHistory),
      rootPatches: flag(data.rootPatches),
    };
  }
  const data = record(value, ["mode", "policyDigest", "completeSnapshot"]);
  if (data.mode !== mode || data.policyDigest !== policyDigest) invalid();
  return { mode, policyDigest, completeSnapshot: flag(data.completeSnapshot) };
}
function ordinal(value: unknown, minimum: number, maximum: number): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    Object.is(value, -0) ||
    value < minimum ||
    value > maximum
  )
    invalid();
  return value;
}
function finding(value: unknown, sourceCount: number): NormalisedFinding {
  const { severity, source, line } = record(value, [
    "severity",
    "source",
    "line",
  ]);
  if (
    (severity !== "warning" && severity !== "error") ||
    (source === null && line !== null)
  )
    invalid();
  return {
    severity,
    source: source === null ? null : ordinal(source, 0, sourceCount - 1),
    line: line === null ? null : ordinal(line, 1, 2147483647),
  };
}
function executionReport(
  input: unknown,
  expected: WorkExpectation,
): ExecutionReport {
  const {
    version,
    id,
    scopeId,
    completion,
    contract,
    findings,
    coverage: scan,
  } = record(input, [
    "version",
    "id",
    "scopeId",
    "completion",
    "contract",
    "findings",
    "coverage",
  ]);
  if (version !== 1 || id !== expected.id || scopeId !== expected.scopeId)
    invalid();
  const identity = {
    version,
    id: expected.id,
    scopeId: expected.scopeId,
  } as const;
  if (completion === "completed") {
    if (contract !== "satisfied" && contract !== "violated") invalid();
    const observations = boundedArray(findings, evidenceLimits.findings)
      .map((f) => finding(f, expected.sourceCount))
      .sort(
        (a, b) =>
          (a.source ?? -1) - (b.source ?? -1) ||
          (a.line ?? -1) - (b.line ?? -1) ||
          (a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1),
      );
    return {
      ...identity,
      completion,
      contract,
      findings: observations,
      coverage: coverage(scan, expected, true),
    };
  }
  if (
    (completion !== "tool-error" && completion !== "execution-error") ||
    contract !== null ||
    findings !== null ||
    scan !== null
  )
    invalid();
  return {
    ...identity,
    completion,
    contract,
    findings,
    coverage: null,
  };
}
export function readDelivery(
  input: unknown,
  expected: WorkExpectation,
): ReportDelivery {
  const data = record(input, ["id", "producer", "report"]);
  if (data.id !== expected.id) invalid();
  return {
    id: expected.id,
    producer: producer(data.producer),
    report: executionReport(data.report, expected),
  };
}
export function readHost(
  input: unknown,
  expected: WorkExpectation,
): HostObservation {
  const {
    version,
    id,
    scopeId,
    producer: issuer,
    status,
    execution,
    coverage: scan,
  } = record(input, [
    "version",
    "id",
    "scopeId",
    "producer",
    "status",
    "execution",
    "coverage",
  ]);
  if (
    version !== 1 ||
    id !== expected.id ||
    scopeId !== expected.scopeId ||
    (status !== "success" &&
      status !== "failure" &&
      status !== "cancelled" &&
      status !== "skipped") ||
    (execution !== "completed" &&
      execution !== "incomplete" &&
      execution !== "unobserved")
  )
    invalid();
  return {
    version,
    id: expected.id,
    scopeId: expected.scopeId,
    producer: producer(issuer),
    status,
    execution,
    coverage: coverage(scan, expected, execution === "completed"),
  };
}

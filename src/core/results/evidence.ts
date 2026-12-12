import type { PlannedTask, ValidationPlan } from "../planning/index.ts";
import {
  boundedArray,
  evidenceId,
  evidenceLimits,
  readDelivery,
  readHost,
  type ExecutionReport,
  type HostObservation,
  type ReportDelivery,
  type ScanCoverage,
  type ScannerMode,
  type WorkExpectation,
} from "./evidence-schema.ts";
export type {
  ExecutionReport,
  HostObservation,
  NormalisedFinding,
  ReportDelivery,
  ScanCoverage,
  ScannerMode,
  WorkExpectation,
} from "./evidence-schema.ts";
export { evidenceLimits } from "./evidence-schema.ts";

type Digest = (value: unknown) => string;
export function taskExpectation(
  plan: ValidationPlan,
  task: PlannedTask,
  digest: Digest,
): WorkExpectation {
  const partition = plan.partitions[task.partition];
  if (
    partition?.disposition !== "selected" ||
    task.invocation.readiness !== "ready"
  )
    throw new Error("Expected a selected ready task");
  return {
    kind: "task",
    id: task.id,
    scopeId: digest([
      "execution-scope-v1",
      task.id,
      task.invocation.contract,
      partition.scope,
      partition.sources,
    ]),
    requirement: task.requirement,
    threshold: partition.settings.findings,
    sourceCount: partition.sources.length,
    coverageMode: null,
    policyDigest: null,
  };
}
export function scannerWorkExpectation(
  scannerId: string,
  mode: ScannerMode,
  policyDigest: string,
  digest: Digest,
  historyManifest: string | null = null,
): WorkExpectation {
  return {
    kind: "scanner",
    id: scannerId,
    scopeId:
      historyManifest === null
        ? digest(["scanner-scope-v1", scannerId, mode, policyDigest])
        : digest([
            "scanner-history-scope-v1",
            scannerId,
            mode,
            policyDigest,
            historyManifest,
          ]),
    requirement: "required",
    threshold: "warning",
    sourceCount: 0,
    coverageMode: mode,
    policyDigest,
  };
}

export type EvidenceError =
  | "malformed-report"
  | "duplicate-report"
  | "unexpected-report"
  | "malformed-host"
  | "duplicate-host"
  | "unexpected-host"
  | "producer-mismatch"
  | "unverified-producer"
  | "host-conflict"
  | "coverage-conflict";
export type ExecutionOutcome =
  | "passed"
  | "failed"
  | "error"
  | "missing"
  | "cancelled";
type ExecutionReason =
  | EvidenceError
  | "validated"
  | "contract-violation"
  | "findings-threshold"
  | "missing-report"
  | "missing-host"
  | "host-skipped"
  | "host-cancelled"
  | "host-failed"
  | "unconfirmed-execution"
  | "tool-error"
  | "execution-error"
  | "incomplete-scan";
export interface WorkOutcome {
  readonly kind: WorkExpectation["kind"];
  readonly id: string;
  readonly scopeId: string;
  readonly requirement: WorkExpectation["requirement"];
  readonly outcome: ExecutionOutcome;
  readonly reason: ExecutionReason;
  readonly host: HostObservation["status"] | null;
  readonly execution: HostObservation["execution"] | null;
  readonly completion: ExecutionReport["completion"] | null;
  readonly contract: ExecutionReport["contract"];
  readonly findings: ExecutionReport["findings"];
  readonly threshold: WorkExpectation["threshold"];
  readonly coverageMode: ScannerMode | null;
  readonly coverageComplete: boolean | null;
  readonly reportedCoverage: ScanCoverage | null;
  readonly hostCoverage: ScanCoverage | null;
  readonly blocking: boolean;
}
function collect<T>(
  input: unknown,
  kind: "report" | "host",
  expected: ReadonlyMap<string, WorkExpectation>,
  parse: (input: unknown, expected: WorkExpectation) => T,
  errors: Set<EvidenceError>,
) {
  type Entry = { value: T } | { error: EvidenceError };
  const rows = new Map<string, Entry>();
  let items: readonly unknown[];
  try {
    items = boundedArray(input, evidenceLimits.entries);
  } catch {
    errors.add(`malformed-${kind}`);
    return rows;
  }
  for (const item of items) {
    try {
      const id = evidenceId(item);
      const work = expected.get(id);
      if (!work) {
        errors.add(`unexpected-${kind}`);
        continue;
      }
      let entry: Entry;
      try {
        entry = { value: parse(item, work) };
      } catch {
        const error = `malformed-${kind}` as const;
        errors.add(error);
        entry = { error };
      }
      if (rows.has(id)) {
        const error = `duplicate-${kind}` as const;
        errors.add(error);
        entry = { error };
      }
      rows.set(id, entry);
    } catch {
      errors.add(`malformed-${kind}`);
    }
  }
  return rows;
}
function complete(coverage: ScanCoverage): boolean {
  return coverage.mode === "full-history"
    ? coverage.allRefs &&
        coverage.testedCommit &&
        coverage.completeHistory &&
        coverage.rootPatches
    : coverage.completeSnapshot;
}
function assess(
  expected: WorkExpectation,
  delivery: ReportDelivery | undefined,
  host: HostObservation | undefined,
  invalid: EvidenceError | null,
  errors: Set<EvidenceError>,
): WorkOutcome {
  // Preserve only schema-checked observations from the expected producer. A
  // host record alone has no worker verdict, including on a successful job.
  const report =
    host && delivery?.producer === host.producer ? delivery.report : undefined;
  let coverageComplete: boolean | null = null;
  function result(
    outcome: ExecutionOutcome,
    reason: ExecutionReason,
    integrity?: EvidenceError,
  ): WorkOutcome {
    if (integrity) errors.add(integrity);
    return {
      id: expected.id,
      scopeId: expected.scopeId,
      kind: expected.kind,
      requirement: expected.requirement,
      threshold: expected.threshold,
      coverageMode: expected.coverageMode,
      coverageComplete,
      reportedCoverage: report?.coverage ?? null,
      hostCoverage: host?.coverage ?? null,
      host: host?.status ?? null,
      execution: host?.execution ?? null,
      completion: report?.completion ?? null,
      contract: report?.contract ?? null,
      findings: report?.findings ?? null,
      outcome,
      reason,
      blocking:
        !!integrity ||
        (expected.requirement === "required" && outcome !== "passed"),
    };
  }
  if (invalid) return result("error", invalid, invalid);
  if (!host)
    return delivery
      ? result("missing", "unverified-producer", "unverified-producer")
      : result("missing", "missing-host");
  if (delivery && !report)
    return result("error", "producer-mismatch", "producer-mismatch");
  if (host.status === "cancelled")
    return result(
      "cancelled",
      "host-cancelled",
      report?.completion === "completed" || host.execution === "completed"
        ? "host-conflict"
        : undefined,
    );
  if (host.status === "skipped")
    return result(
      "missing",
      "host-skipped",
      report || host.execution !== "unobserved" ? "host-conflict" : undefined,
    );
  if (!report)
    return host.status === "failure"
      ? result("error", "host-failed")
      : result("missing", "missing-report");
  if (report.completion !== "completed")
    return result(
      "error",
      report.completion,
      host.execution === "completed" ? "host-conflict" : undefined,
    );
  if (host.execution !== "completed")
    return result(
      "error",
      "unconfirmed-execution",
      host.execution === "incomplete" ? "host-conflict" : undefined,
    );
  if (report.coverage && host.coverage) {
    // The readers return detached records with a single field order per mode.
    if (JSON.stringify(report.coverage) !== JSON.stringify(host.coverage))
      return result("error", "coverage-conflict", "coverage-conflict");
    coverageComplete = complete(host.coverage);
    if (!coverageComplete) return result("error", "incomplete-scan");
  }
  if (report.contract === "violated")
    return result("failed", "contract-violation");
  if (
    report.findings.some(
      (f) => expected.threshold === "warning" || f.severity === "error",
    )
  )
    return result("failed", "findings-threshold");
  if (host.status === "failure")
    return result("error", "host-conflict", "host-conflict");
  return result("passed", "validated");
}

// `expected` is produced exclusively from verified planner/independent inputs.
// Each call handles one independently bounded channel (ordinary or scanner).
export function reconcileEvidence(
  expected: readonly WorkExpectation[],
  deliveries: unknown,
  hosts: unknown,
) {
  const errors = new Set<EvidenceError>();
  const byId = new Map(expected.map((work) => [work.id, work]));
  const submitted = collect(deliveries, "report", byId, readDelivery, errors);
  const observed = collect(hosts, "host", byId, readHost, errors);
  const outcomes = expected.map((work) => {
    const delivery = submitted.get(work.id);
    const host = observed.get(work.id);
    return assess(
      work,
      delivery && "value" in delivery ? delivery.value : undefined,
      host && "value" in host ? host.value : undefined,
      delivery && "error" in delivery
        ? delivery.error
        : host && "error" in host
          ? host.error
          : null,
      errors,
    );
  });
  return { outcomes, errors: [...errors].sort() };
}

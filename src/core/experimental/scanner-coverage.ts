// Phase B.3.1. Private, synthetic accounting only. The trusted fixture supplies
// a complete projection and separate peers. No graph traversal or detector.
import { freezeEvidence } from "../immutable.ts";
import type { PlanDigest } from "../planning/index.ts";
import {
  boundedArray,
  evidenceLimits,
  evidenceRecord,
  type ScannerMode,
} from "../results/evidence-schema.ts";
import type { Input } from "./specification.ts";
import { reviewedExit } from "./validator.ts";

export type Operand = Omit<Input, "role"> & {
  readonly role: "source" | "fragment" | "empty-comparison" | "empty-snapshot";
  // Decided before delivery. A worker cannot make an unsupported input eligible.
  readonly eligibility: "required" | "unsupported" | "trusted-exclusion";
};

export interface ScannerTrial {
  readonly repository: string;
  readonly tested: string;
  readonly attempt: string;
  readonly mode: ScannerMode;
  readonly policy: string;
  readonly tool: string;
  readonly runtime: string;
  // Includes all refs, updates (also deletions) and edges for history.
  readonly inventory: string;
  readonly operands: readonly Operand[];
  readonly release: string;
}

type Side = "worker" | "host";
type Reason =
  | "missing-channel"
  | "binding"
  | "missing-unit"
  | "extra-unit"
  | "presentation"
  | "consumption"
  | "processing"
  | "unsupported"
  | "trusted-exclusion"
  | "upstream-skip"
  | "incomplete"
  | "terminal"
  | "execution"
  | "retirement"
  | "malformed";

interface Gap {
  readonly ordinal: number | null;
  readonly reason: Reason;
}

// Fixture bounds only. Directory witnesses occupy a real position even
// when there are no source files or no added bytes on a parent edge.
const limit = 64;

function witness(input: Operand) {
  if (input.role === "empty-comparison" || input.role === "empty-snapshot")
    return "directory-eof";
  return input.bytes === 0 ? "verified-size" : "read-eof";
}

function processing(input: Operand, state: unknown): Reason | null {
  if (input.eligibility !== "required") return input.eligibility;
  if (state === "upstream-skip" || state === "unsupported") return state;
  if (state === "incomplete" || state === "unknown-skip") return "incomplete";
  return state === (input.bytes ? "processed" : "verified-empty")
    ? null
    : "processing";
}

function findingCount(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    Object.is(value, -0) ||
    value < 0 ||
    value > evidenceLimits.findings
  )
    throw new Error("invalid-count");
  return value;
}

interface Inspection {
  first: Gap | null;
  findings: number;
  matches: { ordinal: number; count: number }[];
  exit: ReturnType<typeof reviewedExit> | null;
}

// Read each channel even if its peer failed. Only correctly attributed rows
// contribute to the diagnostic count. A gap anywhere denies complete coverage.
function inspect(
  side: Side,
  peer: object,
  channel: unknown,
  binding: string,
  operands: readonly Operand[],
  ids: readonly string[],
): Inspection {
  const matches: Inspection["matches"] = [];
  let first: Gap | null = null;
  let findings = 0;
  let ordinal: number | null = null;
  let exit: ReturnType<typeof reviewedExit> | null = null;
  function reject(reason: Reason) {
    first ??= { ordinal, reason };
  }
  function read() {
    if (channel === null || channel === undefined)
      return reject("missing-channel");
    const envelope = evidenceRecord(channel, [
      "source",
      "binding",
      "rows",
      "end",
    ]);
    if (envelope.source !== peer || envelope.binding !== binding)
      return reject("binding");
    const rows = boundedArray(envelope.rows, limit);
    for (const [i, input] of operands.entries()) {
      ordinal = i;
      if (i >= rows.length) {
        reject("missing-unit");
        break;
      }
      const expected = ids[i];
      if (side === "host") {
        const row = evidenceRecord(rows[i], [
          "presented",
          "consumed",
          "witness",
        ]);
        if (row.presented !== expected) reject("presentation");
        else if (row.consumed !== expected || row.witness !== witness(input))
          reject("consumption");
      } else {
        const row = evidenceRecord(rows[i], ["processed", "state", "findings"]);
        if (row.processed !== expected) {
          reject("processing");
          continue;
        }
        const reason = processing(input, row.state);
        const n = findingCount(row.findings);
        if (reason || (!input.bytes && n)) {
          reject(reason ?? "processing");
          continue;
        }
        findings = findingCount(findings + n);
        if (n) matches.push({ ordinal: i, count: n });
      }
    }
    if (rows.length > operands.length) {
      ordinal = operands.length;
      reject("extra-unit");
    }
    ordinal = null;
    if (envelope.end === null || envelope.end === undefined)
      return reject("terminal");
    const end = evidenceRecord(
      envelope.end,
      side === "worker"
        ? ["binding", "units", "findings"]
        : ["binding", "units", "exit", "stopped", "retired"],
    );
    if (
      end.binding !== binding ||
      end.units !== operands.length ||
      end.units !== rows.length
    )
      reject("terminal");
    if (side === "worker") {
      if (findingCount(end.findings) !== findings) reject("terminal");
    } else {
      if (end.retired !== true) reject("retirement");
      if (
        end.stopped !== false ||
        (end.exit !== 0 && end.exit !== 1) ||
        Object.is(end.exit, -0)
      )
        reject("execution");
      else exit = reviewedExit(end.exit);
    }
  }
  try {
    read();
  } catch {
    reject("malformed");
  }
  return { first, findings, matches, exit };
}

export function reconcileScanner(
  trial: ScannerTrial,
  peers: Readonly<Record<Side, object>>,
  worker: unknown,
  host: unknown,
  digest: PlanDigest,
) {
  const { operands } = trial;
  if (
    !operands.length ||
    operands.length > limit ||
    !trial.release ||
    peers.worker === peers.host
  )
    throw new Error("invalid-scanner-trial");
  const binding = digest(["synthetic-scanner-v1", trial]);
  const ids = operands.map((unit, i) => digest([binding, i, unit]));
  const report = inspect(
    "worker",
    peers.worker,
    worker,
    binding,
    operands,
    ids,
  );
  const observed = inspect("host", peers.host, host, binding, operands, ids);
  const conflict =
    !report.first &&
    !observed.first &&
    observed.exit !== null &&
    observed.exit !== (report.findings ? "violation" : "clean");
  const complete =
    !report.first && !observed.first && observed.exit !== null && !conflict;
  const result = {
    worker: report.first,
    host: observed.first,
    conflict,
    // Retain bounded worker observations even when they cannot support a verdict.
    observedFindings: report.findings,
    matches: report.matches,
    outcome: !complete ? "error" : report.findings ? "failed" : "passed",
  } as const;
  freezeEvidence(result);
  return result;
}

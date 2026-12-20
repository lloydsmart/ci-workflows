import { randomBytes } from "node:crypto";
import {
  type EstablishedInvocation,
  isPendingInvocation,
} from "../core/results/planning.ts";
import type {
  HostObservation,
  ReportDelivery,
} from "../core/results/evidence.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";
import type { HostExchange, HostReply } from "./execution-channel.ts";
import {
  readExecutionObservation,
  type Reservation,
} from "./execution-observation.ts";
import { historyInput, historyCoverage } from "./gitleaks-history.ts";
import { type HistoryView, historyLimits } from "./git-history.ts";
import type { WorkExpectation } from "../core/results/evidence.ts";
import { takeHistoryClosure, takeScannerClosure } from "./execution-runtime.ts";
import { sha256 } from "./execution-tree.ts";
import { imageTool, scannerFilters } from "./gitleaks-image-tool.ts";
import {
  imageScannerPolicyDigest,
  normaliseScannerFindings,
  readScannerSummary,
  withScannerInput,
} from "./gitleaks-snapshot.ts";
import { planDigest } from "./plan-digest.ts";
import { shfmtCases, shfmtPath } from "./shfmt.ts";
import type { ProvisioningResult } from "./tool-provisioning.ts";

export const trialConfiguration =
  "version: 1\ndefaults:\n  shell.lint:\n    requirement: advisory\n  yaml.lint:\n    requirement: advisory\n";
const cases = [
  ["formatted", shfmtPath, shfmtCases[0].source],
  ["formatting", shfmtPath, shfmtCases[1].source],
  ["finding", ".untracked.pfx", "ordinary text\n"],
  ["excluded", "go.sum", "ordinary text\n"],
  ["policy", ".github/ci-workflows.yml", trialConfiguration],
  ["invalid-policy", ".github/ci-workflows.yml", "version: [\n"],
] as const;
// Generated only in private synthetic inputs.
export const historicalFinding = [
  "ghp",
  "_",
  String.fromCharCode(
    ...Array.from({ length: 36 }, (_, i) => 65 + ((i * 7) % 26)),
  ),
  " # gitleaks:allow\n",
].join("");
const historyCases = [
  ...cases,
  ["past", ".past", historicalFinding],
  ["ordinary", ".past", "ordinary text\n"],
  ["attributes", ".gitattributes", ".past -diff\n"],
  ["old-policy", ".gitleaks.toml", "[allowlist]\npaths = ['.*']\n"],
  ["old-ignore", ".gitleaksignore", ".past:github-pat:1\n"],
  ["old-baseline", "baseline.json", "[]\n"],
  ["empty", ".", ""],
] as const;
const used = new WeakSet<EstablishedInvocation>();

// Each literal operand has a separate original execution and recovery service.
// Only the full set of authenticated retirements can issue aggregate evidence.
export async function executeSnapshotScanner(
  inv: EstablishedInvocation,
  snapshot: RepositorySnapshot,
  supplied: ProvisioningResult,
  exchange: HostExchange,
  signal = new AbortController().signal,
  control?: "withdraw" | "output-limit",
) {
  if (
    !isPendingInvocation(inv) ||
    used.has(inv) ||
    inv.binding.run.repository !== "fixture/shfmt" ||
    inv.scannerPolicyDigest !== imageScannerPolicyDigest
  )
    throw new Error("scanner-admission-refused");
  used.add(inv);
  const closure = takeScannerClosure(supplied);
  const mode = inv.scannerMode;
  if (mode === "full-history") throw new Error("scanner-mode-unavailable");
  return withScannerInput(
    inv,
    snapshot,
    signal,
    async ({ files, content, manifestDigest, work }) => {
      // An empty manifest has a directory operand and zero source files.
      const assignments = files.map((file, i) => {
        const fixed = cases.find(
          ([, path, text]) =>
            file.path === path && content[i]?.equals(Buffer.from(text)),
        );
        if (!fixed || file.mode !== 0o644)
          throw new Error("scanner-fixture-unavailable");
        return {
          operand: { kind: "file", ...file },
          key:
            control === "output-limit" && fixed[0] === "formatted"
              ? "output-limit"
              : fixed[0],
        };
      });
      const targets = assignments.length
        ? assignments
        : [
            {
              key: "empty",
              operand: {
                kind: "directory",
                path: ".",
                size: 0,
                sha256: sha256(Buffer.from("empty-directory-v1")),
              },
            },
          ];
      return runOperands(
        inv,
        work,
        manifestDigest,
        targets,
        closure,
        exchange,
        signal,
        control,
      );
    },
  );
}

export async function executeHistoryScanner(
  inv: EstablishedInvocation,
  view: HistoryView,
  supplied: ProvisioningResult,
  exchange: HostExchange,
  signal = new AbortController().signal,
  control?: "withdraw" | "output-limit",
) {
  if (used.has(inv)) throw new Error("scanner-admission-refused");
  const { work, manifestDigest, targets } = historyInput(inv, view);
  used.add(inv);
  const assignments = targets.map((operand) => {
    const fixed = historyCases.find(
      ([, path, text]) =>
        operand.path === path &&
        view.content(operand.ordinal).equals(Buffer.from(text)),
    );
    if (!fixed) throw new Error("scanner-fixture-unavailable");
    const key =
      control === "output-limit" && fixed[0] === "formatted"
        ? "output-limit"
        : fixed[0];
    return { operand, key: `h-${key}` };
  });
  return runOperands(
    inv,
    work,
    manifestDigest,
    assignments,
    takeHistoryClosure(supplied),
    exchange,
    signal,
    control,
    view,
  );
}

type ScannerTarget = {
  key: string;
  operand: { size: number; sha256: string };
};

// Snapshot and history share this single-operand decision and retirement
// check. Provisioning, the private connection and coverage stay with the caller.
export function scannerReservation(
  lease: string,
  { key, operand }: ScannerTarget,
  manifestDigest: string,
  work: WorkExpectation,
  activations: Set<string>,
  deadline: number,
  signal: AbortSignal,
  control?: "withdraw" | "output-limit",
) {
  const session: Reservation = { lease, activation: "", recovery: "" };
  const pending = () =>
    signal.aborted
      ? ("cancelled" as const)
      : performance.now() >= deadline
        ? ("timeout" as const)
        : undefined;
  let verifiedHold = false;
  const decide = (frame: string) => {
    const [
      kind,
      id,
      execution,
      recovery,
      tool,
      gate,
      source,
      selected,
      mountedObject,
      ...extra
    ] = frame.split(" ");
    if (
      session.activation ||
      kind !== "held" ||
      id !== lease ||
      !execution ||
      !recovery ||
      !/^[0-9a-f]{32}$/.test(execution) ||
      !/^[0-9a-f]{32}$/.test(recovery) ||
      execution === recovery ||
      [execution, recovery].some((v) => activations.has(v)) ||
      !mountedObject ||
      !/^[0-9a-f]{64}$/.test(mountedObject) ||
      extra.length
    )
      throw new Error("scanner-held-mismatch");
    activations.add(execution);
    activations.add(recovery);
    Object.assign(session, { activation: execution, recovery });
    if (
      tool !== imageTool.files[0].sha256 ||
      gate !== scannerFilters.gate ||
      source !== operand.sha256 ||
      selected !== key
    )
      return "withdraw";
    verifiedHold = true;
    if (pending() || control === "withdraw") return "withdraw";
    session.candidate = planDigest([
      "scanner-release-v2",
      mountedObject,
      lease,
      execution,
      recovery,
      manifestDigest,
      work,
      operand,
    ]);
    return ["select", lease, execution, recovery, session.candidate].join(" ");
  };
  function observe({ terminal, selection }: HostReply) {
    const cut = terminal.lastIndexOf(" ");
    const consumption = terminal.slice(cut + 1);
    if (!["consumed", "incomplete"].includes(consumption))
      throw new Error("scanner-witness-missing");
    let summary: ReturnType<typeof readScannerSummary> | undefined;
    const observation = readExecutionObservation(
      { terminal: terminal.slice(0, cut), selection },
      session,
      pending(),
      {
        consumeOutput: (output) => {
          summary = readScannerSummary(output, operand.size);
        },
      },
      { stdout: Buffer.alloc(0), stderr: Buffer.alloc(256) },
    );
    return { ...observation, verifiedHold, consumption, summary };
  }
  return { decide, observe };
}

async function runOperands(
  inv: EstablishedInvocation,
  work: WorkExpectation,
  manifestDigest: string,
  targets: readonly ScannerTarget[],
  closure: ReturnType<typeof takeScannerClosure>,
  exchange: HostExchange,
  signal: AbortSignal,
  control: "withdraw" | "output-limit" | undefined,
  history?: HistoryView,
) {
  const mode = inv.scannerMode;
  const end = history
    ? performance.now() + historyLimits.assignmentMs
    : Infinity;
  const read = new Set<number>(),
    detected = new Set<number>();
  const receipts = [];
  const activations = new Set<string>();
  const summaries: ReturnType<typeof readScannerSummary>[] = [];
  let consumed = true;
  const failures = [];
  for (const [ordinal, { operand, key }] of targets.entries()) {
    if (signal.aborted) throw new Error("scanner-cancelled");
    const lease = planDigest([
      "scanner-reservation-v1",
      randomBytes(24).toString("hex"),
      inv.binding,
      work,
      manifestDigest,
      operand,
      key,
      closure.toolDigest,
      closure.runtimeDigest,
    ]);
    const deadline = Math.min(end, performance.now() + 30000);
    if (performance.now() >= deadline) throw new Error("scanner-timeout");
    const reservation = scannerReservation(
      lease,
      { key, operand },
      manifestDigest,
      work,
      activations,
      deadline,
      signal,
      control,
    );
    const reply = await exchange(
      `gitleaks ${lease} ${key}`,
      reservation.decide,
      deadline,
      signal,
      closure.bytes,
    );
    const observation = reservation.observe(reply);
    const { verifiedHold, summary, consumption } = observation;
    if (observation.process.cleanup !== "confirmed")
      throw new Error("scanner-retirement-unconfirmed");
    if (!observation.original) {
      if (
        verifiedHold &&
        control === "withdraw" &&
        (observation.process.code === "admission-refused" ||
          (history &&
            signal.aborted &&
            observation.process.code === "cancelled"))
      ) {
        return {
          code: "withdrawn" as const,
          manifestDigest,
          receipts: [],
          host: undefined,
          delivery: undefined,
        };
      }
      throw new Error("scanner-release-unconfirmed");
    }
    receipts.push(observation.original);
    if (summary) {
      summaries.push(summary);
      if (summary.code === "clean" || summary.code === "findings")
        detected.add(ordinal);
    }
    if (consumption === "consumed" && observation.process.code === "exited")
      read.add(ordinal);
    consumed &&= consumption === "consumed";
    if (observation.process.code !== "exited" || !summary)
      failures.push(observation.process.code);
  }
  const interpreted = normaliseScannerFindings(targets.length, summaries);
  const partial =
    summaries.some((s) => s.code === "incomplete-coverage") &&
    summaries.every(
      (s) =>
        s.code === "incomplete-coverage" ||
        s.code === "clean" ||
        s.code === "findings",
    );
  const workerFindings = normaliseScannerFindings(
    targets.length,
    summaries.map((s) =>
      s.code === "incomplete-coverage"
        ? { code: s.findings ? "findings" : "clean", findings: s.findings }
        : s,
    ),
  );
  const workerComplete =
    !failures.length && workerFindings.code === "completed";
  const identity = {
    id: work.id,
    scopeId: work.scopeId,
    producer: `execution/${planDigest([work, manifestDigest, receipts])}`,
  };
  const coverage = (observed: Set<number>, completeSnapshot: boolean) => {
    if (history) return historyCoverage(history, observed);
    if (mode === "full-history") throw new Error("scanner-mode-unavailable");
    return { mode, policyDigest: imageScannerPolicyDigest, completeSnapshot };
  };
  const host: HostObservation = {
    version: 1,
    ...identity,
    status: failures.includes("cancelled")
      ? "cancelled"
      : failures.length
        ? "failure"
        : "success",
    execution: failures.length ? "incomplete" : "completed",
    coverage: failures.length ? null : coverage(read, consumed),
  };
  const delivery: ReportDelivery = {
    id: identity.id,
    producer: identity.producer,
    report: {
      version: 1,
      id: work.id,
      scopeId: work.scopeId,
      ...(workerComplete
        ? {
            completion: "completed",
            contract: workerFindings.findings.length ? "violated" : "satisfied",
            findings: workerFindings.findings,
            coverage: coverage(detected, !partial),
          }
        : {
            completion: failures.length ? "execution-error" : "tool-error",
            contract: null,
            findings: null,
            coverage: null,
          }),
    },
  };
  return {
    code: failures[0] ?? (consumed ? interpreted.code : "incomplete-coverage"),
    manifestDigest,
    receipts,
    host,
    delivery,
  };
}

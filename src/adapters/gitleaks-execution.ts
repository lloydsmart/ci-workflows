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
import type { HostExchange } from "./execution-channel.ts";
import {
  readExecutionObservation,
  type Reservation,
} from "./execution-observation.ts";
import { takeScannerClosure } from "./execution-runtime.ts";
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
      const receipts = [];
      const activations = new Set<string>();
      const summaries: ReturnType<typeof readScannerSummary>[] = [];
      let consumed = true;
      const failures = [];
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
      for (const { operand, key } of targets) {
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
        const session: Reservation = {
          lease,
          activation: "",
          recovery: "",
          assignment: "-",
        };
        const deadline = performance.now() + 30000;
        const pending = () =>
          signal.aborted
            ? ("cancelled" as const)
            : performance.now() >= deadline
              ? ("timeout" as const)
              : undefined;
        let verifiedHold = false;
        const terminal = await exchange(
          `gitleaks ${lease} ${key}`,
          (frame) => {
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
            session.assignment = planDigest([
              "scanner-release-v2",
              mountedObject,
              lease,
              execution,
              recovery,
              manifestDigest,
              work,
              operand,
            ]);
            return [
              "select",
              lease,
              execution,
              recovery,
              session.assignment,
            ].join(" ");
          },
          deadline,
          signal,
          closure.bytes,
        );
        const cut = terminal.lastIndexOf(" ");
        const consumption = terminal.slice(cut + 1);
        if (!["consumed", "incomplete"].includes(consumption))
          throw new Error("scanner-witness-missing");
        const count = summaries.length;
        const observation = readExecutionObservation(
          terminal.slice(0, cut),
          session,
          pending(),
          {
            consumeOutput: (output) => {
              summaries.push(readScannerSummary(output, operand.size));
            },
          },
          { stdout: Buffer.alloc(0), stderr: Buffer.alloc(256) },
        );
        if (observation.process.cleanup !== "confirmed")
          throw new Error("scanner-retirement-unconfirmed");
        if (!observation.original) {
          if (
            verifiedHold &&
            control === "withdraw" &&
            observation.process.code === "admission-refused"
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
        consumed &&= consumption === "consumed";
        if (
          observation.process.code !== "exited" ||
          summaries.length !== count + 1
        )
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
      const coverage = { mode, policyDigest: imageScannerPolicyDigest };
      const host: HostObservation = {
        version: 1,
        ...identity,
        status: failures.includes("cancelled")
          ? "cancelled"
          : failures.length
            ? "failure"
            : "success",
        execution: failures.length ? "incomplete" : "completed",
        coverage: failures.length
          ? null
          : { ...coverage, completeSnapshot: consumed },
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
                contract: workerFindings.findings.length
                  ? "violated"
                  : "satisfied",
                findings: workerFindings.findings,
                coverage: { ...coverage, completeSnapshot: !partial },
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
        code:
          failures[0] ?? (consumed ? interpreted.code : "incomplete-coverage"),
        manifestDigest,
        receipts,
        host,
        delivery,
      };
    },
  );
}

// The controlled snapshot experiment. A prepared input and a native summary
// are private worker inputs. Neither constructor issues host coverage.
import { isUtf8 } from "node:buffer";
import { freezeEvidence } from "../core/immutable.ts";
import { sameSnapshot } from "../core/policy/trust.ts";
import { selectTool } from "../core/provisioning/catalogue.ts";
import {
  evidenceLimits,
  scannerWorkExpectation,
} from "../core/results/evidence.ts";
import {
  isEstablishedInvocation,
  type EstablishedInvocation,
} from "../core/results/planning.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";
import type { ProcessOutput } from "../core/process.ts";
import { forbiddenScannerRoots, hasScannerRootChecks } from "./git.ts";
import { withExecutionTree, executionTreeLimits } from "./execution-tree.ts";
import { planDigest } from "./plan-digest.ts";

import { imageTool, scannerFilters } from "./gitleaks-image-tool.ts";

const tool = selectTool("gitleaks", "8.30.1", "linux", "x64");
if (!tool) throw new Error("scanner-catalogue-unavailable");
export const snapshotScannerPolicy = {
  version: 1,
  tool,
  embeddedRulesSha256:
    "e163e53b9e7e8a8511e77271e2b323ed057759542a6d988258afe3a1fa329caf",
  configuration: "[extend]\nuseDefault = true\n",
  cwd: "/inputs",
  environment: ["GOMAXPROCS=1"],
  args: [
    "dir",
    "--config",
    "../scanner.toml",
    "--gitleaks-ignore-path",
    "../absent",
    "--ignore-gitleaks-allow",
    "--redact=100",
    "--no-banner",
    "--exit-code=23",
    "--max-decode-depth=5",
    "--max-archive-depth=0",
    "--max-target-megabytes=0",
    "--no-color",
    "--",
  ],
  operand: "one-exact-repository-relative-file-or-dot-for-empty-inventory",
  prohibitedInIndexAndCheckout: forbiddenScannerRoots,
  eligibility: {
    modes: ["staged", "working-tree"],
    types: ["100644", "100755"],
    encoding: "utf-8",
    nul: "refuse",
    paths: "ASCII letters, digits, spaces, dots, underscores and hyphens",
    trailingDot: "refuse",
    caseCollisions: "refuse",
    symlinks: "refuse",
    gitlinks: "refuse",
  },
  emptyFile: "zero-content-except-unsupported-path-only-pkcs12",
  coverage: {
    input: "contiguous kernel reads of original inode through EOF",
    detector: "exact processed byte count for each operand",
    emptyInventory: "directory enumeration through EOF",
    findings: "fail on any finding or truncation",
    partial: "incomplete",
  },
  limits: {
    ...executionTreeLimits,
    fileBytes: 100_000,
    findings: evidenceLimits.findings,
    stdoutBytes: 0,
    stderrBytes: 256,
    combinedBytes: 256,
    nativeMs: 2000,
    localObservationMs: 8000,
  },
} as const;
freezeEvidence(snapshotScannerPolicy);
export const snapshotScannerPolicyDigest = planDigest(snapshotScannerPolicy);

export const imageScannerPolicy = {
  ...snapshotScannerPolicy,
  version: 3,
  filters: scannerFilters,
  directory:
    "held read-only original, dot and dot-dot only, getdents64(8192) through EOF",
  acceptance:
    "per-operand native completion and original activation retirement",
  tool: imageTool,
  regexp: "go1.24.13-stdlib",
} as const;
freezeEvidence(imageScannerPolicy);
export const imageScannerPolicyDigest = planDigest(imageScannerPolicy);

export async function withScannerInput<T>(
  invocation: EstablishedInvocation,
  snapshot: RepositorySnapshot,
  signal: AbortSignal,
  use: (input: {
    manifestDigest: string;
    work: ReturnType<typeof scannerWorkExpectation>;
    files: readonly {
      path: string;
      size: number;
      mode: number;
      sha256: string;
    }[];
    content: readonly Buffer[];
  }) => Promise<T>,
): Promise<T> {
  if (
    !isEstablishedInvocation(invocation) ||
    invocation.scannerMode === "full-history" ||
    !hasScannerRootChecks(snapshot, invocation.binding.run.repository) ||
    (invocation.scannerPolicyDigest !== snapshotScannerPolicyDigest &&
      invocation.scannerPolicyDigest !== imageScannerPolicyDigest) ||
    !sameSnapshot(invocation.binding.run.candidate, snapshot.identity)
  )
    throw new Error("scanner-input-mismatch");
  const work = scannerWorkExpectation(
    invocation.scanner.id,
    invocation.scannerMode,
    invocation.scannerPolicyDigest,
    planDigest,
  );
  const sources: string[] = [];
  for (const entry of snapshot.entries) {
    if (entry.type === "directory") continue;
    if (
      entry.type !== "file" ||
      entry.size > snapshotScannerPolicy.limits.fileBytes ||
      (entry.size === 0 && /\.p(?:12|fx)$/i.test(entry.path))
    )
      throw new Error("scanner-unsupported-input");
    sources.push(entry.path);
  }
  return withExecutionTree(
    snapshot,
    sources,
    [],
    signal,
    async (tree) => {
      const content = tree.capture();
      if (content.some((bytes) => !isUtf8(bytes) || bytes.includes(0)))
        throw new Error("scanner-unsupported-input");
      const manifestDigest = planDigest([
        "scanner-input-v1",
        invocation.binding,
        work,
        snapshot.identity,
        snapshot.entries,
        tree.files,
      ]);
      return use({ manifestDigest, work, files: tree.files, content });
    },
    true,
  );
}

// Sources.File passes original bytes once to DetectContext. Only one file is
// available as the operand. Additional diagnostics include partial scans and
// traversal errors, even when the process returns 0. Never forward the text.
export function readScannerSummary(
  output: ProcessOutput,
  expectedBytes: number,
) {
  const { exitCode, stdout, stderr } = output;
  if (stdout.length || stderr.length > snapshotScannerPolicy.limits.stderrBytes)
    return { code: "output-limit" } as const;
  if (
    !Number.isSafeInteger(expectedBytes) ||
    expectedBytes < 0 ||
    expectedBytes > snapshotScannerPolicy.limits.fileBytes
  )
    return { code: "tool-error" } as const;
  const text = Buffer.from(stderr).toString("utf8");
  const summary =
    /^(?:1[0-2]|[1-9]):[0-5][0-9](?:AM|PM) INF scanned ~(0|[1-9][0-9]{0,5}) bytes \((?:0|[0-9]+(?:\.[0-9]{1,2})? (?:bytes|KB))\) in [0-9]+(?:\.[0-9]+)?(?:ns|µs|ms|s)\n(?:1[0-2]|[1-9]):[0-5][0-9](?:AM|PM) (?:INF (no leaks found)|WRN leaks found: ([1-9][0-9]{0,3}))\n$/u.exec(
      text,
    );
  if (
    !summary ||
    summary[0].length !== text.length ||
    (summary[3] ? exitCode !== 23 : exitCode !== 0)
  )
    return { code: "tool-error" } as const;
  const findings = Number(summary[3] ?? 0);
  if (findings > evidenceLimits.findings)
    return { code: "finding-limit" } as const;
  if (Number(summary[1]) !== expectedBytes)
    return { code: "incomplete-coverage", findings } as const;
  return { code: findings ? "findings" : "clean", findings } as const;
}

// The caller reconciles each operand against its manifest and kernel reads.
// This reduction accounts for the finding budget across the entire snapshot.
// It supplies no service identity, retirement receipt or host coverage.
export function normaliseScannerFindings(
  operandCount: number,
  summaries: readonly ReturnType<typeof readScannerSummary>[],
) {
  if (
    !Number.isSafeInteger(operandCount) ||
    operandCount < 1 ||
    operandCount > executionTreeLimits.files ||
    summaries.length !== operandCount
  )
    return { code: "incomplete-coverage" } as const;
  let count = 0;
  for (const summary of summaries) {
    if (summary.code !== "clean" && summary.code !== "findings")
      return { code: summary.code } as const;
    if (
      !Number.isSafeInteger(summary.findings) ||
      summary.findings < 0 ||
      (summary.code === "clean") !== (summary.findings === 0)
    )
      return { code: "tool-error" } as const;
    count += summary.findings;
    if (count > evidenceLimits.findings)
      return { code: "finding-limit" } as const;
  }
  return {
    code: "completed",
    findings: Array.from(
      { length: count },
      () => ({ severity: "error", source: null, line: null }) as const,
    ),
  } as const;
}

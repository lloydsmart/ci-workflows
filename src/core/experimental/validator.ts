import type { ExecutionReport } from "../results/evidence.ts";

// Invented TypeScript review shared by the two synthetic commands only.
// The supervisor observes a native exit. The v1 evaluator owns severity,
// coverage and the final validation outcome.
export function reviewedExit(value: number) {
  if (value === 0) return "clean";
  if (value === 1) return "violation";
  return "tool-error";
}

export function agreesWithExit(
  exit: ReturnType<typeof reviewedExit>,
  report: ExecutionReport,
) {
  if (exit === "tool-error") return report.completion === "tool-error";
  if (report.completion !== "completed") return false;
  const violation =
    report.contract === "violated" || report.findings.length > 0;
  return violation === (exit === "violation");
}

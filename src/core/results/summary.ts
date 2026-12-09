import { type AggregateResult, isEvaluatedAggregate } from "./index.ts";

// All labels come from the verified registry or closed result vocabularies.
// Grouping by these labels bounds the rendered summary independently of the
// number of candidate paths, tasks and individual findings in the machine result.
export function renderAggregate(result: AggregateResult): string {
  if (!isEvaluatedAggregate(result))
    throw new Error("Unverified aggregate result");
  const lines = [
    `Aggregate ${result.decision}`,
    `Planning ${result.planning.status}${result.planning.reason ? ` (${result.planning.reason})` : ""}`,
    `Independent secret scan ${result.scanner.outcome} (${result.scanner.mode ?? "unidentified scope"}, ${result.scanner.reason ?? "complete"})`,
    `Selected tasks ${result.tasks.length}`,
  ];
  const counts = new Map<string, number>();
  function count(label: string, amount = 1) {
    counts.set(label, (counts.get(label) ?? 0) + amount);
  }
  for (const task of result.tasks) {
    const detail = task.evidence?.reason;
    count(
      `${task.capability} ${task.requirement} ${task.outcome}${detail ? ` (${detail})` : ""}`,
    );
    for (const reason of task.readinessReasons)
      count(
        `${task.capability} ${task.requirement} missing condition ${reason}`,
      );
    for (const finding of task.evidence?.findings ?? [])
      count(
        `${task.capability} ${task.requirement} reported ${finding.severity} findings`,
      );
  }
  for (const finding of result.scanner.evidence?.findings ?? [])
    count(`Independent secret scan reported ${finding.severity} findings`);
  for (const row of result.coverage) {
    const disposition = row.kind === "omission" ? row.disposition : row.outcome;
    if (row.kind === "unavailable-support")
      for (const reason of row.reasons)
        count(`Blocking support gap ${row.capability} (${reason})`);
    const reason = "reason" in row ? ` (${row.reason})` : "";
    count(
      `${row.blocking ? "Blocking" : "Non-blocking"} ${row.kind} ${row.capability ?? "unclassified"} ${disposition}${reason}`,
    );
  }
  for (const label of [...counts.keys()].sort())
    lines.push(`${label} — ${counts.get(label)}`);
  for (const [channel, errors] of Object.entries(result.evidenceErrors))
    for (const error of errors)
      lines.push(`${channel} evidence error (${error})`);
  if (result.blockers.length)
    lines.push(`Blocked by ${result.blockers.join(", ")}`);
  return lines.join("\n");
}

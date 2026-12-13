import type { PlanDigest, PlanningOutcome } from "../planning/index.ts";
import type {
  ExecutionReport,
  HostObservation,
  ReportDelivery,
} from "../results/evidence.ts";
import {
  boundedArray,
  evidenceRecord,
  readDelivery,
} from "../results/evidence-schema.ts";
import { evaluateAggregate } from "../results/index.ts";
import { checkAssignments, type ModelAttempt } from "./expectations.ts";
import { reviewedExit, agreesWithExit } from "./validator.ts";
import { replaySession, type SelectionWindow } from "./lifecycle.ts";
import type { ModelEvent } from "./events.ts";
import { releaseId, units } from "./observations.ts";
import type { ModelSession } from "./specification.ts";

// The protected receiver supplies the outer routing, channel identities and
// actual job metadata. Only the report and processing claims come from a worker.
export interface Channel {
  events: ModelEvent[];
  job: {
    source: object;
    id: string;
    attempt: number;
    status: HostObservation["status"];
  };
  deliveries: {
    source: object;
    workload: string;
    decision: string;
    processed: readonly string[];
    report: ExecutionReport;
  }[];
}

export interface PlannerDelivery {
  source: object;
  job: Channel["job"];
  outcome: PlanningOutcome | null;
}

type ReceiptError =
  | "assignment"
  | "disposition"
  | "job"
  | "delivery"
  | "processing"
  | "session"
  | "planner";

function reports(
  session: ModelSession,
  channel: Channel,
  digest: PlanDigest,
  errors: Set<ReceiptError>,
  exits: readonly (ReturnType<typeof reviewedExit> | null)[],
) {
  const deliveries: ReportDelivery[] = [];
  const { spec, peers, assignments } = session;
  try {
    boundedArray(channel.deliveries, 64);
    for (const delivery of channel.deliveries) {
      evidenceRecord(delivery, [
        "source",
        "workload",
        "decision",
        "processed",
        "report",
      ]);
      const index = assignments.findIndex(
        (a) => a.spec.workload === delivery.workload,
      );
      const assignment = assignments[index];
      if (
        !assignment ||
        delivery.source !== peers.coordinator ||
        delivery.decision !== releaseId(assignment, digest)
      ) {
        errors.add("delivery");
        continue;
      }
      const { report, processed } = delivery;
      const candidate = { id: assignment.work.id, producer: spec.job, report };
      let checked: ReportDelivery;
      try {
        checked = readDelivery(candidate, assignment.work);
      } catch {
        // Preserve v1 diagnostics for malformed evidence.
        deliveries.push(candidate);
        continue;
      }
      if (
        checked.report.completion === "completed" &&
        (!boundedArray(processed, 64).every(
          (unit) => typeof unit === "string" && unit.length === 64,
        ) ||
          digest(processed) !== digest(units(assignment.spec, digest)))
      ) {
        errors.add("processing");
        continue;
      }
      const exit = exits[index];
      if (exit && !agreesWithExit(exit, checked.report)) {
        errors.add("disposition");
        continue;
      }
      deliveries.push(checked);
    }
  } catch {
    errors.add("delivery");
  }
  return deliveries;
}

function project(
  session: ModelSession,
  channel: Channel,
  digest: PlanDigest,
  selection?: SelectionWindow | null,
) {
  const { spec, peers, assignments } = session;
  const { job } = channel;
  const trace = replaySession(session, channel.events, digest, selection);
  const observed =
    job.source === peers.host &&
    job.id === spec.job &&
    job.attempt === spec.attempt;
  const errors = new Set<ReceiptError>();
  if (!observed) errors.add("job");
  if (trace.errors.length) errors.add("session");
  const exits = trace.workloads.map((row) => {
    const disposition = row.completion?.disposition;
    return row.reliable && disposition?.kind === "exit"
      ? reviewedExit(disposition.value)
      : null;
  });
  const deliveries = reports(session, channel, digest, errors, exits);
  const hosts: HostObservation[] = [];
  for (const [i, assignment] of assignments.entries()) {
    const row = trace.workloads[i];
    if (!row) throw new Error("missing-workload");
    const { work } = assignment;
    const expected = units(assignment.spec, digest);
    const consumed = row.completion?.consumed;
    const complete =
      (exits[i] === "clean" || exits[i] === "violation") &&
      consumed &&
      digest(consumed) === digest(expected);
    if (observed)
      hosts.push({
        version: 1,
        id: work.id,
        scopeId: work.scopeId,
        producer: spec.job,
        status: job.status,
        execution: complete
          ? "completed"
          : row.released
            ? "incomplete"
            : "unobserved",
        // This fixture models a root and optional equal-tree child. Every
        // contribution has an independently expected ordinal and identity.
        coverage:
          complete && work.coverageMode === "full-history" && work.policyDigest
            ? {
                mode: work.coverageMode,
                policyDigest: work.policyDigest,
                allRefs: true,
                testedCommit: true,
                completeHistory: true,
                rootPatches: true,
              }
            : null,
      });
  }
  return { trace, hosts, deliveries, errors: [...errors] };
}

// The existing gate still owns all validation verdicts. In addition the
// synthetic receiver cannot certify its hand-off after lost assurance, even
// for a wholly advisory session with no deliveries.
export function evaluateModel(
  attempt: ModelAttempt,
  planning: PlannerDelivery,
  channels: ReadonlyMap<ModelSession, Channel>,
  digest: PlanDigest,
  // When modelling a dispatch barrier, only the protected receiver can
  // supply the selected windows. The independent scanner has its own authority.
  windows?: ReadonlyMap<ModelSession, SelectionWindow>,
) {
  const absent: Channel = {
    events: [],
    deliveries: [],
    job: { source: {}, id: "", attempt: 0, status: "skipped" },
  };
  const receive = (session: ModelSession) =>
    project(
      session,
      channels.get(session) ?? absent,
      digest,
      windows && session.spec.domain === "static"
        ? (windows.get(session) ?? null)
        : undefined,
    );
  const valid = checkAssignments(attempt, digest);
  const ordinary = valid.ordinary ? attempt.ordinary.map(receive) : [];
  const scanner = valid.scanner ? receive(attempt.scanner) : null;
  const { planner } = attempt;
  const verified =
    valid.planner &&
    planning.source === planner.source &&
    planning.job.source === planner.host &&
    planning.job.id === planner.job &&
    planning.job.attempt === planner.attempt &&
    (planning.job.status === "success" ||
      (planning.job.status === "failure" &&
        planning.outcome?.status === "planning-failed"));
  const { decision, ...diagnostics } = evaluateAggregate(
    attempt.invocation,
    verified ? planning.outcome : null,
    {
      taskHosts: ordinary.flatMap((item) => item.hosts),
      taskDeliveries: ordinary.flatMap((item) => item.deliveries),
      scannerHosts: scanner?.hosts ?? [],
      scannerDeliveries: scanner?.deliveries ?? [],
    },
    digest,
  );
  const errors = new Set([
    ...(scanner?.errors ?? []),
    ...ordinary.flatMap((item) => item.errors),
  ]);
  if (!valid.ordinary || !valid.scanner) errors.add("assignment");
  if (!verified) errors.add("planner");
  if (channels.size !== attempt.ordinary.length + 1) errors.add("session");
  // Keep the issued v1 result private. Only this combined decision can
  // authorise acceptance of a synthetic hand-off.
  return Object.freeze({
    decision: errors.size ? ("blocked" as const) : decision,
    diagnostics: Object.freeze(diagnostics),
    receiptErrors: Object.freeze([...errors]),
    ordinary: ordinary.map((item) => item.trace),
    scanner: scanner?.trace ?? null,
  });
}

import type { PlanDigest } from "../planning/index.ts";
import { boundedArray, evidenceRecord } from "../results/evidence-schema.ts";
import {
  boundary,
  nativeStop,
  releaseId,
  type Completion,
  type Stop,
} from "./observations.ts";
import {
  leafBytes,
  runtimeBytes,
  selectionId,
  specificationId,
  type ModelSession,
} from "./specification.ts";

import {
  issuer,
  type Loss,
  type Refusal,
  type Message,
  type ModelEvent,
} from "./events.ts";

type Phase =
  | "pending"
  | "prepared"
  | "held"
  | "selected"
  | "released"
  | "executing"
  | "completed"
  | "withdrawn"
  | "disputed"
  | "retired";

interface WorkRecord {
  phase: Phase;
  reservedBytes: number;
  released: boolean;
  withdrawn: boolean;
  exec: boolean;
  completion: Completion | null;
  firstStop: Stop | null;
  retirement: "missing" | "confirmed" | "uncertain";
}

export interface SelectionWindow {
  readonly from: number;
  readonly until: number;
}

// Replay only. Neither a valid trace nor its return value can launch anything.
// Session, assignments and peer references are protected fixture inputs. A
// message cannot enlarge this table or choose its verifier.
export function replaySession(
  model: ModelSession,
  events: readonly ModelEvent[],
  digest: PlanDigest,
  // B.2 can withhold selection or narrow its lifetime across worker jobs.
  // This cannot extend a reservation or replace the per-leaf checks.
  selection?: SelectionWindow | null,
) {
  const { spec, peers, assignments } = model;
  const { capacity } = spec;
  const records = assignments.map(
    (): WorkRecord => ({
      phase: "pending",
      reservedBytes: 0,
      released: false,
      withdrawn: false,
      exec: false,
      completion: null,
      firstStop: null,
      retirement: "missing",
    }),
  );
  const errors = new Set<Refusal>();
  let active: number | null = null;
  let next = 0;
  let now = 0;
  let cpuReserved = 0;
  // The slot was reserved at dispatch. Silence cannot refund it.
  let disputed = false;
  let admitted = false;
  let armed = false;
  let closed = false;
  let retired = false;
  let exchanges = 0;
  let peakBytes = 0;
  const failed = new Set<Loss>();
  const expected = assignments.map((a) => ({
    held: boundary(a.spec, digest),
    decision: releaseId(a, digest),
  }));

  function fence(reason: Refusal) {
    errors.add(reason);
    const row = active === null ? undefined : records[active];
    if (row && !row.completion && !row.withdrawn)
      row.firstStop ??=
        reason === "cancelled"
          ? "cancelled"
          : reason === "deadline"
            ? "timeout"
            : "lost-assurance";
  }
  function check(event: ModelEvent) {
    evidenceRecord(event, ["at", "session", "workload", "message", "sender"]);
    const { at, session, workload, message: m, sender } = event;
    if (session !== spec.id) return fence("identity");
    if (!Number.isSafeInteger(at) || at < now) return fence("order");
    now = at;
    const received = digest(m);
    if (typeof m.type !== "string" || !Object.hasOwn(issuer, m.type))
      return fence("invalid-record");
    const role = issuer[m.type];
    if (sender !== peers[role] || (role !== "host" && failed.has(role)))
      return fence("producer");
    const matches = (expected: Message) => received === digest(expected);
    // A denial from the holder concerns the original object, even after
    // reuse or closure. Only a well-formed, attributed denial revokes credit.
    if (m.type === "retire") {
      const index = assignments.findIndex((a) => a.spec.workload === workload);
      const target = assignments[index]?.spec;
      const row = records[index];
      const original = expected[index]?.held.original;
      const { empty, removed, scratchCleared } = m;
      if (
        !target ||
        !row ||
        !original ||
        ![empty, removed, scratchCleared].every(
          (v) => typeof v === "boolean",
        ) ||
        !matches({ type: "retire", original, empty, removed, scratchCleared })
      )
        return fence("invalid-record");
      if (row.phase !== "pending" && !(empty && removed && scratchCleared)) {
        if (row.retirement === "confirmed") row.phase = "disputed";
        row.retirement = "uncertain";
        row.reservedBytes = leafBytes(target);
        return fence("workload-retirement");
      }
    }
    if (m.type === "retired") {
      const { empty, removed, disposed } = m;
      if (
        workload !== null ||
        ![empty, removed, disposed].every((v) => typeof v === "boolean") ||
        !matches({
          type: "retired",
          original: spec.original,
          material: spec.material,
          empty,
          removed,
          disposed,
        })
      )
        return fence("invalid-record");
      if (!(empty && removed && disposed)) {
        disputed = true;
        return fence("session-retirement");
      }
    }
    if (retired) return fence("order");
    const current = active === null ? undefined : assignments[active]?.spec;
    const state = active === null ? undefined : records[active];
    if (m.type === "cancel" && matches({ type: "cancel" }) && workload === null)
      fence("cancelled");
    if (now >= spec.recoveryDeadline) return fence("deadline");
    if (
      (!closed && now >= spec.deadline) ||
      (current &&
        state &&
        !state.completion &&
        !state.withdrawn &&
        (now >= current.deadline ||
          (!state.released && now >= current.expires)))
    )
      fence("deadline");

    switch (m.type) {
      case "cancel":
        if (workload !== null || !matches({ type: "cancel" }))
          fence("invalid-record");
        return;
      case "loss":
        if (
          workload !== null ||
          ![
            "coordinator",
            "supervisor",
            "recovery",
            "material",
            "containment",
          ].includes(m.component) ||
          !matches({ type: "loss", component: m.component })
        )
          return fence("invalid-record");
        failed.add(m.component);
        return fence(m.component);
      case "arm":
        if (armed || errors.size || workload !== null) return fence("order");
        if (
          !matches({
            type: "arm",
            original: spec.original,
            recovery: spec.recovery,
            deadline: spec.recoveryDeadline,
            controlsHeld: true,
          })
        )
          return fence("identity");
        armed = true;
        return;
      case "admit":
        if (!armed || admitted || closed || errors.size || workload !== null)
          return fence("order");
        if (
          !matches({
            type: "admit",
            sessionDigest: digest(spec),
            installed: digest(spec.components),
            host: spec.host,
            reverified: true,
            sealed: spec.material,
          })
        )
          return fence("identity");
        if (
          runtimeBytes(spec) > capacity.workingBytes ||
          capacity.recoveryBytes <= 0
        )
          return fence("capacity");
        admitted = true;
        return;
      case "close":
        if (
          !armed ||
          closed ||
          workload !== null ||
          !matches({ type: "close" })
        )
          return fence("order");
        if (active !== null || next !== assignments.length)
          fence("workload-retirement");
        closed = true;
        return;
      case "retired":
        if (!closed) return fence("order");
        retired = true;
        return;
    }
    if (!admitted || closed) return fence("order");
    const index = m.type === "prepare" ? next : active;
    if (index === null) return fence("order");
    const assignment = assignments[index];
    const checks = expected[index];
    const row = records[index];
    if (
      !assignment ||
      !checks ||
      !row ||
      workload !== assignment.spec.workload ||
      assignment.spec.session !== spec
    )
      return fence("identity");
    const target = assignment.spec;
    const { limits } = target;
    const { held, decision } = checks;
    if (
      selection !== undefined &&
      (m.type === "select" || m.type === "release") &&
      !(selection && selection.from <= now && now < selection.until)
    )
      return fence("selection");
    switch (m.type) {
      case "prepare": {
        if (errors.size || active !== null || row.phase !== "pending")
          return fence("order");
        if (
          !matches({
            type: "prepare",
            specification: specificationId(target, digest),
          })
        )
          return fence("identity");
        if (now >= target.expires || now >= target.deadline)
          return fence("deadline");
        const bytes = leafBytes(target);
        if (
          next >= capacity.workloads ||
          cpuReserved + limits.cpuMs > capacity.totalCpuMs ||
          runtimeBytes(spec) + bytes > capacity.workingBytes
        )
          return fence("capacity");
        cpuReserved += limits.cpuMs;
        row.reservedBytes = bytes;
        peakBytes = Math.max(peakBytes, bytes);
        active = next++;
        row.phase = "prepared";
        return;
      }
      case "held":
        if (errors.size || row.phase !== "prepared") return fence("order");
        if (!matches({ type: "held", measured: held }))
          return fence("readiness");
        row.phase = "held";
        return;
      case "select":
        if (errors.size || row.phase !== "held") return fence("order");
        if (
          !matches({
            type: "select",
            selection: selectionId(assignment, digest),
          })
        )
          return fence("selection");
        row.phase = "selected";
        return;
      case "release":
        if (
          errors.size ||
          row.phase !== "selected" ||
          row.released ||
          !matches({ type: "release", decision, rechecked: held })
        )
          return fence("release");
        row.released = true;
        row.phase = "released";
        return;
      case "withdraw":
        if (
          row.released ||
          row.phase === "withdrawn" ||
          !matches({ type: "withdraw", reservation: target.reservation })
        )
          return fence("order");
        row.phase = "withdrawn";
        row.withdrawn = true;
        return;
      case "exec": {
        // A fence cannot retract an already consumed decision. Preserve a
        // racing native observation while withholding all further releases.
        if (row.phase !== "released") return fence("order");
        const image = spec.runtime.files[target.command.executable];
        if (!image || !matches({ type: "exec", decision, image: image.sha256 }))
          return fence("identity");
        row.exec = true;
        row.phase = "executing";
        return;
      }
      case "complete": {
        if (row.phase !== "executing" && row.phase !== "released")
          return fence("order");
        const stop = nativeStop(m.facts, target);
        if (
          !matches({ type: "complete", decision, facts: m.facts }) ||
          row.exec === (m.facts.disposition.kind === "exec-failed")
        )
          return fence("completion");
        row.firstStop ??= stop;
        row.completion = {
          ...m.facts,
          disposition: { ...m.facts.disposition },
          usage: { ...m.facts.usage },
          stdout: { ...m.facts.stdout },
          stderr: { ...m.facts.stderr },
          consumed: [...m.facts.consumed],
        };
        row.phase = "completed";
        if (stop === "lost-assurance") fence("containment");
        return;
      }
      case "retire":
        if (
          row.phase !== "completed" &&
          row.phase !== "withdrawn" &&
          !errors.size
        )
          fence("order");
        if (row.retirement !== "missing") return fence("order");
        row.retirement = "confirmed";
        row.reservedBytes = 0;
        row.phase = "retired";
        active = null;
        return;
      default:
        return fence("invalid-record");
    }
  }
  try {
    boundedArray(events, 64);
    for (const event of events) {
      exchanges++;
      try {
        check(event);
      } catch {
        fence("invalid-record");
      }
    }
  } catch {
    fence("invalid-record");
  }
  if (!retired || disputed) fence("session-retirement");
  if (records.some((r) => r.retirement !== "confirmed"))
    fence("workload-retirement");
  // An outer proof cannot discharge a missing or uncertain leaf.
  const charged =
    !retired || disputed || records.some((r) => r.reservedBytes !== 0);
  return {
    errors: [...errors],
    armed,
    admitted,
    closed,
    retired: retired && !disputed,
    exchanges,
    cpuReserved,
    peakBytes,
    retainedBytes: charged ? capacity.workingBytes + capacity.recoveryBytes : 0,
    workloads: records.map((row) => ({
      ...row,
      reliable:
        !errors.size &&
        row.exec &&
        row.completion !== null &&
        row.firstStop === null &&
        row.retirement === "confirmed" &&
        retired,
    })),
  };
}

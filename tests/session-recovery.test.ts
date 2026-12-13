import assert from "node:assert/strict";
import test from "node:test";
import { planDigest as digest } from "../src/adapters/plan-digest.ts";
import { replaySession } from "../src/core/experimental/lifecycle.ts";
import type { ModelEvent } from "../src/core/experimental/events.ts";
import type {
  Completion,
  Stop,
} from "../src/core/experimental/observations.ts";
import { locate, ordinaryCase } from "./fixtures/sessions/trace.ts";

test("cancellation and loss at each transition fence new releases", () => {
  for (const component of [
    "cancelled",
    "coordinator",
    "supervisor",
    "recovery",
    "material",
    "containment",
  ] as const) {
    const { session, events } = ordinaryCase();
    for (const [index, event] of events.entries()) {
      const fault: ModelEvent = {
        ...event,
        sender: session.peers.host,
        workload: null,
        message:
          component === "cancelled"
            ? { type: "cancel" }
            : { type: "loss", component },
      };
      const trace = replaySession(
        session,
        events.toSpliced(index, 0, fault),
        digest,
      );
      assert.ok(trace.errors.includes(component));
      assert.ok(trace.workloads.every((row) => !row.reliable));
      const released = events
        .slice(0, index)
        .filter((e) => e.message.type === "release").length;
      assert.equal(
        trace.workloads.filter((row) => row.released).length,
        released,
      );
      if (component === "recovery") {
        assert.equal(trace.retired, false);
        if (index > 0) assert.ok(trace.retainedBytes > 0);
      }
    }
  }
});

test("cancellation after release retains racing exec and wait observations without admitting another workload", () => {
  const { events, fault, result } = ordinaryCase();
  fault(locate(events, "exec").index, { type: "cancel" });
  const { trace, diagnostics, decision } = result();
  const [first, second] = trace.workloads;
  assert.ok(first?.released && first.exec);
  assert.equal(first.firstStop, "cancelled");
  assert.equal(first.completion?.disposition.kind, "exit");
  assert.equal(first.retirement, "confirmed");
  assert.equal(second?.released, false);
  assert.equal(decision, "blocked");
  assert.equal(diagnostics.scanner.outcome, "passed");
});

test("loss between workloads invalidates earlier success, fences reuse and leaves the scanner untouched", () => {
  for (const component of [
    "coordinator",
    "supervisor",
    "recovery",
    "material",
    "containment",
  ] as const) {
    const { events, fault, result } = ordinaryCase();
    fault(locate(events, "prepare", 1).index, { type: "loss", component });
    const { trace, diagnostics, decision } = result();
    const [first, second] = trace.workloads;
    assert.ok(
      first?.completion && first.retirement === "confirmed" && !first.reliable,
    );
    assert.equal(second?.phase, "pending");
    assert.equal(decision, "blocked");
    assert.deepEqual(
      diagnostics.tasks.map((t) => t.outcome),
      ["error", "error"],
    );
    assert.equal(diagnostics.scanner.outcome, "passed");
    assert.equal(trace.retired, component !== "recovery");
  }
});

test("forced recovery of original objects after supervisor loss cannot create a completion", () => {
  const { events, fault, result } = ordinaryCase({ separate: true });
  const index = locate(events, "complete").index;
  events.splice(index, 1);
  fault(index, { type: "loss", component: "supervisor" });
  const { trace, diagnostics, decision } = result();
  assert.ok(trace.retired && trace.retainedBytes === 0);
  assert.equal(trace.workloads[0]?.retirement, "confirmed");
  assert.equal(trace.workloads[0]?.completion, null);
  assert.equal(trace.workloads[0]?.firstStop, "lost-assurance");
  assert.deepEqual(
    diagnostics.tasks.map((t) => t.outcome),
    ["error", "passed"],
  );
  assert.equal(diagnostics.scanner.outcome, "passed");
  assert.equal(decision, "blocked");
});

test("a leaf proof and an enclosing retirement are separately necessary, even with all reports and zero exits", () => {
  for (const type of ["retire", "retired"] as const) {
    for (const corruption of [
      "missing",
      "wrong-object",
      "uncertain",
      "other-peer",
    ]) {
      const { events, result, session } = ordinaryCase();
      const { item, index, message } = locate(
        events,
        type,
        type === "retire" ? 1 : 0,
      );
      if (corruption === "missing") events.splice(index, 1);
      if (corruption === "wrong-object")
        message.original =
          type === "retire"
            ? locate(events, "retire").message.original
            : "other";
      if (corruption === "uncertain") message.empty = false;
      if (corruption === "other-peer")
        events[index] = { ...item, sender: session.peers.supervisor };
      const { trace, diagnostics, decision } = result();
      assert.ok(
        trace.workloads.every(
          (row) => row.completion?.disposition.kind === "exit",
        ),
      );
      assert.equal(trace.retired, type === "retire");
      assert.equal(
        trace.retainedBytes,
        session.spec.capacity.workingBytes +
          session.spec.capacity.recoveryBytes,
      );
      assert.equal(
        trace.workloads.some((w) => w.reservedBytes > 0),
        type === "retire",
      );
      assert.equal(decision, "blocked");
      assert.ok(
        diagnostics.tasks.every(
          (task) =>
            task.outcome === "error" &&
            task.evidence?.completion === "completed",
        ),
      );
      assert.equal(diagnostics.scanner.outcome, "passed");
    }
  }
});

test("a healthy serial slot can be reused, never overlapping or spending recovery headroom", () => {
  for (const capacity of [
    { workloads: 1 },
    { totalCpuMs: 199 },
    { workingBytes: 20739 },
    { recoveryBytes: 0 },
  ]) {
    const { session, events, evaluate } = ordinaryCase({ capacity });
    const rejected = evaluate();
    assert.equal(rejected.decision, "blocked");
    assert.ok(rejected.receiptErrors.includes("assignment"));
    assert.deepEqual(rejected.ordinary, []);
    // The lower-level state machine independently refuses exhaustion.
    const trace = replaySession(session, events, digest);
    assert.ok(trace.errors.includes("capacity"));
    assert.equal(trace.workloads[1]?.released, false);
    if (capacity.workingBytes || capacity.recoveryBytes === 0)
      assert.equal(trace.workloads[0]?.released, false);
  }
  const { events, result } = ordinaryCase();
  const first = locate(events, "retire").index;
  events.splice(first, 1);
  const { trace } = result();
  assert.ok(trace.errors.includes("order"));
  assert.equal(trace.workloads[1]?.released, false);
  assert.ok(trace.retainedBytes > 0);
});

test("resource limits, separate EOFs, native signals and incomplete draining are independent of clean retirement", () => {
  const cases: [Stop, Partial<Completion>][] = [
    ["signal", { disposition: { kind: "signal", value: 15 } }],
    ["stream-error", { stdout: { bytes: 1, eof: false } }],
    ["stream-error", { stderr: { bytes: 1, eof: false } }],
    ["output-limit", { stdout: { bytes: 129, eof: true } }],
    ["output-limit", { stderr: { bytes: 129, eof: true } }],
    [
      "output-limit",
      { stdout: { bytes: 100, eof: true }, stderr: { bytes: 93, eof: true } },
    ],
    ["descendants", { descendants: true }],
    ["timeout", { stop: "timeout" }],
  ];
  const { events, result } = ordinaryCase();
  const { message } = locate(events, "complete");
  const original = message.facts;
  for (const [key, value] of Object.entries({
    cpuMs: 101,
    memoryBytes: 16385,
    tasks: 5,
    swapBytes: 1,
    scratchBytes: 2049,
    scratchInodes: 17,
    limitHit: true,
  })) {
    cases.push([
      "resource-limit",
      { usage: { ...original.usage, [key]: value } },
    ]);
  }
  for (const [reason, change] of cases) {
    message.facts = { ...original, ...change };
    const { trace, diagnostics } = result();
    assert.equal(trace.workloads[0]?.firstStop, reason);
    assert.equal(trace.workloads[0]?.retirement, "confirmed");
    assert.ok(trace.retired);
    assert.deepEqual(
      diagnostics.tasks.map((t) => t.outcome),
      ["error", "passed"],
    );
  }
  message.facts = { ...original, usage: { ...original.usage, tasks: -1 } };
  assert.ok(result().trace.errors.includes("invalid-record"));
});

test("cancellation during draining preserves native disposition and cleanup, an earlier failure remains first", () => {
  for (const before of [true, false]) {
    const { events, result, fault, worker } = ordinaryCase({ separate: true });
    const { index, message } = locate(events, "complete");
    message.facts = {
      ...message.facts,
      stop: "output-limit",
      disposition: { kind: "signal", value: 9 },
    };
    fault(before ? index : index + 1, { type: "cancel" });
    worker.job.status = "cancelled";
    const { trace, diagnostics, decision } = result();
    const [row] = trace.workloads;
    assert.equal(row?.firstStop, before ? "cancelled" : "output-limit");
    assert.equal(row?.completion?.disposition.kind, "signal");
    assert.equal(row?.retirement, "confirmed");
    assert.equal(trace.retired, true);
    assert.equal(diagnostics.tasks[0]?.outcome, "cancelled");
    assert.equal(decision, "blocked");
  }
});

test("exec failure has no exec observation or payload exit", () => {
  const { events, result, worker } = ordinaryCase();
  events.splice(locate(events, "exec").index, 1);
  const { message } = locate(events, "complete");
  message.facts = {
    ...message.facts,
    disposition: { kind: "exec-failed" },
    consumed: [],
    stdout: { bytes: 0, eof: true },
    stderr: { bytes: 0, eof: true },
  };
  const { trace, diagnostics, decision } = result();
  assert.equal(trace.workloads[0]?.firstStop, "exec-failed");
  assert.equal(diagnostics.tasks[0]?.outcome, "error");
  assert.equal(trace.workloads[0]?.exec, false);
  assert.equal(trace.workloads[0]?.retirement, "confirmed");
  assert.equal(decision, "blocked");
  assert.ok(diagnostics.evidenceErrors.tasks.includes("host-conflict"));
  const [delivery] = worker.deliveries;
  assert.ok(delivery);
  delivery.processed = [];
  delivery.report = {
    ...delivery.report,
    completion: "execution-error",
    findings: null,
    contract: null,
    coverage: null,
  };
  const matched = result();
  assert.equal(matched.decision, "blocked");
  assert.deepEqual(matched.diagnostics.evidenceErrors.tasks, []);
  assert.equal(
    matched.diagnostics.tasks[0]?.evidence?.reason,
    "execution-error",
  );
});

test("a silent dispatched session and contradictory final proofs keep the whole reservation charged", () => {
  const { events, session } = ordinaryCase();
  const { item, message } = locate(events, "retired");
  const denial = { ...item, message: { ...message, disposed: false } };
  for (const evidence of [
    [],
    [...events, denial],
    [...events.slice(0, -1), denial, item],
  ]) {
    const trace = replaySession(session, evidence, digest);
    assert.ok(trace.retainedBytes > 0);
    assert.ok(trace.errors.includes("session-retirement"));
    assert.equal(trace.retired, false);
  }
});

test("a holder denial follows the credited original across reuse and closure", () => {
  for (const [stage, ordinal] of [
    ["prepare", 1],
    ["release", 1],
    ["complete", 1],
    ["retired", 0],
  ] as const) {
    const { events, result, session } = ordinaryCase();
    const { item, message } = locate(events, "retire");
    const next = locate(events, stage, ordinal);
    const denial = {
      ...item,
      at: next.item.at,
      message: { ...message, removed: false },
    };
    // Neither a repeated positive leaf proof nor enclosing retirement repairs it.
    events.splice(next.index, 0, denial, { ...item, at: next.item.at });
    const { decision, trace, diagnostics } = result();
    const [first, second] = trace.workloads;
    assert.ok(first && second);
    assert.equal(first.retirement, "uncertain");
    assert.equal(first.phase, "disputed");
    assert.equal(first.reservedBytes, trace.peakBytes);
    assert.equal(first.reliable, false);
    assert.equal(second.released, stage === "complete" || stage === "retired");
    assert.equal(
      second.retirement,
      stage === "prepare" ? "missing" : "confirmed",
    );
    assert.ok(trace.errors.includes("workload-retirement"));
    assert.ok(trace.retired);
    const { workingBytes, recoveryBytes } = session.spec.capacity;
    assert.equal(trace.retainedBytes, workingBytes + recoveryBytes);
    assert.equal(decision, "blocked");
    assert.equal(diagnostics.scanner.outcome, "passed");
  }
});

test("unattributed, malformed and duplicate records fence acceptance without disputing proven cleanup", () => {
  for (const kind of ["sender", "object", "workload", "extra", "duplicate"]) {
    const { events, result } = ordinaryCase();
    const { item, message } = locate(events, "retire");
    const next = locate(events, "retired");
    const added = {
      ...item,
      at: next.item.at,
      message: { ...message, empty: kind === "duplicate" },
    };
    if (kind === "sender") added.sender = {};
    if (kind === "object") added.message.original = "unrelated";
    if (kind === "workload") added.workload = "unrelated";
    if (kind === "extra") Object.assign(added.message, { extra: true });
    events.splice(next.index, 0, added);
    const { decision, trace } = result();
    assert.equal(decision, "blocked");
    assert.ok(trace.workloads.every((row) => row.retirement === "confirmed"));
    assert.ok(trace.retired);
    assert.equal(trace.retainedBytes, 0);
  }
});

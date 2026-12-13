import assert from "node:assert/strict";
import test from "node:test";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { evaluateModel } from "../src/core/experimental/handoff.ts";
import { commitment, selectWorkers } from "./fixtures/sessions/readiness.ts";
import { locate, ordinaryCase } from "./fixtures/sessions/trace.ts";

function dispatch(...args: Parameters<typeof selectWorkers>) {
  const [context, channels] = args;
  const windows = selectWorkers(...args);
  const { planner, outcome } = context;
  const {
    decision,
    ordinary: traces,
    diagnostics,
  } = evaluateModel(
    context,
    {
      outcome,
      source: planner.source,
      job: {
        id: planner.job,
        source: planner.host,
        attempt: planner.attempt,
        status: "success",
      },
    },
    channels,
    planDigest,
    windows,
  );
  assert.equal(diagnostics.scanner.outcome, "passed");
  return {
    selected: windows.size > 0,
    decision,
    traces,
    retainedBytes: traces.reduce((sum, t) => sum + t.retainedBytes, 0),
  };
}

test("commitment, simultaneous holds and deferred readiness apply one selection to two independently verified workloads", () => {
  for (const strategy of ["commit", "reserve", "defer"] as const) {
    const { context, channels, session } = ordinaryCase({
      separate: strategy === "reserve",
    });
    const now = { commit: 2, reserve: 4, defer: 0 }[strategy];
    const result = dispatch(
      context,
      channels,
      strategy,
      now,
      strategy === "commit"
        ? new Map([[session, commitment(session, 2, 20)]])
        : undefined,
    );
    assert.ok(result.selected);
    assert.equal(result.decision, "passed");
    assert.equal(result.retainedBytes, 0);
    const work = result.traces.flatMap((t) => t.workloads);
    assert.equal(work.length, 2);
    assert.ok(work.every((row) => row.released && row.reliable));
    assert.equal(result.traces.length, strategy === "reserve" ? 2 : 1);
  }
});

test("a stale, future, copied or misbound assurance cannot select work", () => {
  for (const fault of ["expired", "future", "copy", "projection", "missing"]) {
    const { session, context, channels } = ordinaryCase();
    const offer = commitment(session, 2, 20);
    if (fault === "expired") offer.expires = 2;
    if (fault === "future") offer.at = 3;
    if (fault === "copy") offer.sender = { ...offer.sender };
    if (fault === "projection")
      offer.projection = commitment(
        ordinaryCase({ attempt: 2 }).session,
        2,
        20,
      ).projection;
    const result = dispatch(
      context,
      channels,
      "commit",
      2,
      fault === "missing" ? new Map() : new Map([[session, offer]]),
    );
    assert.equal(result.selected, false);
    assert.equal(result.decision, "blocked");
    assert.equal(result.traces[0]?.workloads[0]?.released, false);
  }
});

test("the first expired or invalid reservation withholds the whole plan and leaves withdrawal possible", () => {
  for (const fault of ["expired", "unverified", "serial"]) {
    const { session, events, channels, context, channel } = ordinaryCase({
      separate: fault !== "serial",
    });
    const first = session.assignments[0];
    assert.ok(first);
    const now = fault === "expired" ? first.spec.expires : 4;
    if (fault === "unverified") {
      const { message } = locate(events, "held");
      message.measured = { ...message.measured, original: "changed" };
    }
    for (const s of context.ordinary) {
      const leaf = s.assignments[0];
      assert.ok(leaf);
      const e = channel(s).events;
      const select = locate(e, "select");
      const retired = locate(e, "retire");
      e.splice(select.index, retired.index - select.index, {
        ...select.item,
        message: { type: "withdraw", reservation: leaf.spec.reservation },
      });
      for (let i = select.index; i < e.length; i++) {
        const item = e[i];
        assert.ok(item);
        e[i] = { ...item, at: now + 1 + i };
      }
    }
    const result = dispatch(context, channels, "reserve", now);
    assert.equal(result.decision, "blocked");
    assert.equal(result.selected, false);
    assert.ok(
      result.traces.every((t) => t.workloads[0]?.withdrawn && t.retired),
    );
    assert.ok(
      result.traces.every((t) => t.workloads.every((w) => !w.released)),
    );
    assert.equal(result.retainedBytes, 0);
  }
});

test("selection survives queueing as intent only and silence or another activation cannot acknowledge it", () => {
  for (const fault of [
    "silence",
    "replacement",
    "cancel",
    "expired-at-release",
  ] as const) {
    const {
      session,
      context,
      events,
      channels,
      fault: interrupt,
    } = ordinaryCase();
    const offers = new Map([
      [
        session,
        commitment(session, 2, fault === "expired-at-release" ? 6 : 20),
      ],
    ]);
    if (fault === "silence") events.length = 2;
    if (fault === "replacement") {
      const { index, item } = locate(events, "held");
      events[index] = {
        ...item,
        sender: ordinaryCase().session.peers.supervisor,
      };
    }
    if (fault === "cancel")
      interrupt(locate(events, "select").index, { type: "cancel" });
    const result = dispatch(context, channels, "commit", 2, offers);
    assert.ok(result.selected);
    const [trace] = result.traces;
    assert.equal(result.decision, "blocked");
    assert.ok(trace);
    assert.ok(trace.workloads.every((w) => !w.released));
    assert.ok(
      trace.errors.includes(
        (
          {
            silence: "session-retirement",
            replacement: "producer",
            cancel: "cancelled",
            "expired-at-release": "selection",
          } as const
        )[fault],
      ),
    );
    if (fault === "silence") assert.equal(result.retainedBytes, 36864);
  }
});

test("coordinator loss revokes a held reservation without trusting a late withdrawal", () => {
  const { session, channels, context, events, fault } = ordinaryCase({
    separate: true,
  });
  const [leaf] = session.assignments;
  assert.ok(leaf);
  const { item, index } = locate(events, "select");
  events.splice(index, locate(events, "retire").index - index, {
    ...item,
    message: { type: "withdraw", reservation: leaf.spec.reservation },
  });
  fault(index, { type: "loss", component: "coordinator" });
  const result = dispatch(context, channels, "reserve", 4);
  const [trace] = result.traces;
  assert.ok(result.selected && trace);
  assert.equal(result.decision, "blocked");
  assert.ok(
    trace.errors.includes("coordinator") && trace.errors.includes("producer"),
  );
  const [row] = trace.workloads;
  assert.ok(row && !row.withdrawn && !row.released);
  assert.equal(row.firstStop, "lost-assurance");
  assert.equal(row.retirement, "confirmed");
  assert.ok(trace.retired);
  assert.equal(result.retainedBytes, 0);
});

test("loss fences attempted resumption and only the original holder can retire", () => {
  for (const component of ["coordinator", "supervisor"] as const) {
    for (const cleanup of ["confirmed", "replacement", "interrupted"]) {
      const { session, events, context, channels, fault } = ordinaryCase({
        separate: true,
      });
      const start = locate(events, "select").index;
      const retire = locate(events, "retire");
      // Keep a late acknowledgement and release attempt after the loss.
      events.splice(start + 2, retire.index - start - 2);
      fault(start, { type: "loss", component });
      if (cleanup === "replacement") {
        const { item, index } = locate(events, "retire");
        events[index] = { ...item, sender: { ...session.peers.recovery } };
      }
      if (cleanup === "interrupted") events.pop();
      const result = dispatch(context, channels, "defer", 0);
      const [trace, other] = result.traces;
      assert.equal(result.decision, "blocked");
      assert.ok(trace);
      assert.ok(result.selected && trace.errors.includes(component));
      assert.equal(trace.workloads[0]?.released, false);
      assert.equal(trace.workloads[0]?.firstStop, "lost-assurance");
      assert.equal(
        trace.workloads[0]?.retirement,
        cleanup === "replacement" ? "missing" : "confirmed",
      );
      assert.equal(trace.retired, cleanup !== "interrupted");
      assert.equal(result.retainedBytes, cleanup === "confirmed" ? 0 : 36864);
      assert.ok(other?.workloads[0]?.reliable);
    }
  }
});

test("deferred admission refuses a second serial workload borrowing the first hold", () => {
  const { events, context, channels } = ordinaryCase();
  locate(events, "held", 1).message.measured = locate(
    events,
    "held",
  ).message.measured;
  const { selected, traces, decision } = dispatch(
    context,
    channels,
    "defer",
    0,
  );
  const [trace] = traces;
  assert.equal(decision, "blocked");
  assert.ok(trace);
  assert.ok(selected && trace.errors.includes("readiness"));
  assert.equal(trace.workloads[0]?.released, true);
  assert.equal(trace.workloads[0]?.reliable, false);
  assert.equal(trace.workloads[1]?.released, false);
});

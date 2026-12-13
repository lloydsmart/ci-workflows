import assert from "node:assert/strict";
import test from "node:test";
import { planDigest as digest } from "../src/adapters/plan-digest.ts";
import { bindScanner } from "../src/core/experimental/assignments.ts";
import { isEvaluatedAggregate } from "../src/core/results/index.ts";
import { locate, ordinaryCase, scenario } from "./fixtures/sessions/trace.ts";

test("planner absence, planning failure and a genuine empty comparison retain independent scanner accounting", () => {
  for (const planning of [
    "missing",
    "failed",
    "empty",
    "unsupported",
  ] as const) {
    const { evaluate, scan, context, channels } = scenario({ planning });
    const result = evaluate();
    const { diagnostics, decision } = result;
    assert.equal(
      diagnostics.planning.status,
      planning === "missing"
        ? "missing"
        : planning === "failed"
          ? "planning-failed"
          : "planned",
    );
    assert.equal(diagnostics.tasks.length, 0);
    assert.equal(diagnostics.scanner.outcome, "passed");
    assert.ok(result.scanner?.workloads[0]?.reliable);
    assert.equal(decision, planning === "empty" ? "passed" : "blocked");
    if (planning === "unsupported" || planning === "empty") {
      assert.ok(context.outcome?.status === "planned");
      assert.deepEqual(context.outcome.plan.impact.changedPaths, []);
      assert.equal(
        context.outcome.plan.coverage.unavailableSupport.length,
        planning === "unsupported" ? 2 : 0,
      );
      assert.equal(
        diagnostics.blockers.includes("coverage"),
        planning === "unsupported",
      );
    }
    const [delivery] = scan.deliveries;
    assert.ok(delivery?.report.completion === "completed");
    delivery.report = {
      ...delivery.report,
      findings: [{ severity: "warning", source: null, line: null }],
    };
    const { message } = locate(scan.events, "complete");
    message.facts = {
      ...message.facts,
      disposition: { kind: "exit", value: 1 },
    };
    const failed = evaluate().diagnostics;
    assert.equal(failed.scanner.outcome, "failed");
    assert.ok(failed.blockers.includes("scanner"));
    channels.delete(context.scanner);
    const missing = evaluate();
    assert.equal(missing.diagnostics.scanner.outcome, "missing");
    assert.equal(missing.decision, "blocked");
  }
});

test("the protected planner receipt and its actual job are independently necessary", () => {
  for (const kind of ["wrong-peer", "cancelled", "copy", "second", "attempt"]) {
    const { evaluate, planning } = scenario();
    if (kind === "wrong-peer") planning.source = { ...planning.source };
    if (kind === "cancelled") planning.job.status = "cancelled";
    if (kind === "attempt") planning.job.attempt++;
    if (kind === "copy") planning.outcome = structuredClone(planning.outcome);
    if (kind === "second") planning.outcome = scenario().context.outcome;
    const { diagnostics, decision } = evaluate();
    assert.equal(decision, "blocked");
    assert.ok(diagnostics.blockers.includes("planning"));
    assert.equal(diagnostics.scanner.outcome, "passed");
  }
});

test("preserving a digest or job label does not authenticate a delivery, channel or attempt", () => {
  for (const kind of [
    "wrong-peer",
    "job",
    "attempt",
    "wrong-role",
    "decision",
    "scope",
    "duplicate",
    "stale",
  ]) {
    const { worker, scan, evaluate } = ordinaryCase();
    const [delivery] = worker.deliveries;
    assert.ok(delivery);
    if (kind === "wrong-peer") delivery.source = { ...delivery.source };
    if (kind === "job") worker.job.id = scan.job.id;
    if (kind === "attempt") worker.job.attempt++;
    if (kind === "wrong-role") worker.job.source = delivery.source;
    if (kind === "decision") delivery.decision = "0".repeat(64);
    if (kind === "scope")
      delivery.report = { ...delivery.report, scopeId: "0".repeat(64) };
    if (kind === "duplicate") worker.deliveries.push(delivery);
    if (kind === "stale") {
      const prior = ordinaryCase({ attempt: 2 }).worker.deliveries[0];
      assert.ok(prior);
      delivery.report = prior.report;
    }
    const { diagnostics, decision } = evaluate();
    assert.equal(decision, "blocked", kind);
    assert.equal(diagnostics.scanner.outcome, "passed");
  }
});

test("evidence from another session or copied native roles cannot be replayed", () => {
  for (const kind of ["session", "sender", "workload", "other-completion"]) {
    const { events, scan, result } = ordinaryCase();
    const { index, item, message } = locate(events, "complete");
    if (kind === "session")
      events[index] = {
        ...item,
        session: locate(scan.events, "complete").item.session,
      };
    if (kind === "sender")
      events[index] = { ...item, sender: { ...item.sender } };
    if (kind === "workload")
      events[index] = {
        ...item,
        workload: locate(events, "complete", 1).item.workload,
      };
    if (kind === "other-completion")
      message.decision = locate(events, "complete", 1).message.decision;
    const { trace, diagnostics, decision } = result();
    assert.equal(trace.workloads[0]?.completion, null);
    assert.equal(decision, "blocked");
    assert.equal(diagnostics.scanner.outcome, "passed");
  }
});

test("job cancellation, failure or skip cannot be repaired by a clean native observation and report", () => {
  for (const status of ["cancelled", "failure", "skipped"] as const) {
    const { worker, evaluate } = ordinaryCase();
    worker.job.status = status;
    const { diagnostics, ordinary, decision } = evaluate();
    assert.ok(ordinary[0]?.workloads.every((w) => w.reliable));
    assert.equal(decision, "blocked");
    assert.ok(diagnostics.evidenceErrors.tasks.includes("host-conflict"));
    assert.equal(diagnostics.scanner.outcome, "passed");
  }
});

test("scanner worker and independent consumption must each account for exact units, mode and policy", () => {
  for (const kind of [
    "processing",
    "duplicate",
    "reorder",
    "coverage",
    "policy",
    "scope",
    "mode",
    "retirement",
  ]) {
    const { scan, evaluate } = scenario();
    const [delivery] = scan.deliveries;
    assert.ok(delivery && delivery.report.completion === "completed");
    const { coverage } = delivery.report;
    assert.ok(coverage?.mode === "full-history");
    if (kind === "processing") delivery.processed = delivery.processed.slice(1);
    const { message } = locate(scan.events, "complete");
    const { consumed } = message.facts;
    assert.equal(consumed.length, 2);
    if (kind === "duplicate")
      message.facts = {
        ...message.facts,
        consumed: consumed.map(() => consumed[0] ?? ""),
      };
    if (kind === "reorder")
      message.facts = { ...message.facts, consumed: consumed.toReversed() };
    if (kind === "coverage")
      delivery.report = {
        ...delivery.report,
        coverage: { ...coverage, rootPatches: false },
      };
    if (kind === "policy")
      delivery.report = {
        ...delivery.report,
        coverage: { ...coverage, policyDigest: "f".repeat(64) },
      };
    if (kind === "scope")
      delivery.report = { ...delivery.report, scopeId: "f".repeat(64) };
    if (kind === "mode")
      delivery.report = {
        ...delivery.report,
        coverage: {
          mode: "staged",
          policyDigest: coverage.policyDigest,
          completeSnapshot: true,
        },
      };
    if (kind === "retirement") scan.events.pop();
    const { diagnostics, decision } = evaluate();
    assert.equal(decision, "blocked", kind);
    assert.notEqual(diagnostics.scanner.outcome, "passed");
    assert.ok(diagnostics.tasks.every((t) => t.outcome === "passed"));
  }
});

test("a zero-byte comparison requires its own observed operand even when the root was read", () => {
  const { scan, evaluate } = scenario({ planning: "empty" });
  const { message } = locate(scan.events, "complete");
  message.facts = {
    ...message.facts,
    consumed: message.facts.consumed.slice(0, -1),
  };
  const { diagnostics, decision } = evaluate();
  assert.equal(decision, "blocked");
  assert.equal(diagnostics.scanner.outcome, "error");
});

test("bounded evidence rejects excessive or malformed inputs without losing the other channel", () => {
  for (const kind of ["events", "deliveries", "extra"]) {
    const { events, worker, evaluate } = ordinaryCase();
    if (kind === "events") events.push(...events, ...events, ...events);
    if (kind === "deliveries") {
      const [first] = worker.deliveries;
      assert.ok(first);
      worker.deliveries = Array(65).fill(first);
    }
    if (kind === "extra")
      Object.assign(locate(events, "complete").message, {
        extra: "private text",
      });
    const result = evaluate();
    assert.equal(result.decision, "blocked");
    assert.ok(result.receiptErrors.length);
    assert.equal(result.diagnostics.scanner.outcome, "passed");
    assert.ok(!JSON.stringify(result).includes("private text"));
  }
});

test("scanner selection cannot substitute a policy runtime or a different history under the same invocation", () => {
  const { context } = scenario({ planning: "missing" });
  const { history, invocation, scanner } = context;
  const { runtime } = scanner.spec;
  const work = bindScanner(invocation, history, runtime, digest);
  assert.deepEqual(work.work, scanner.assignments[0]?.work);
  assert.throws(
    () =>
      bindScanner(
        invocation,
        { ...history, inputs: history.inputs.slice(1) },
        runtime,
        digest,
      ),
    /selection/,
  );
  assert.throws(
    () => bindScanner(invocation, history, context.runtime, digest),
    /selection/,
  );
});

test("only the hand-off decision is authoritative even with otherwise complete evidence", () => {
  for (const kind of ["valid", "channel", "delivery", "route"]) {
    const { context, planning, channels, worker, evaluate } = ordinaryCase();
    if (kind === "channel") {
      const extra = ordinaryCase({ seed: "extra" });
      channels.set(extra.session, extra.worker);
    }
    if (kind === "delivery") {
      const [valid] = worker.deliveries;
      assert.ok(valid);
      worker.deliveries.push({ ...valid, source: {} });
    }
    if (kind === "route") {
      // Even the expected table and the actual observation agree on this
      // impossible reuse of the planner job as the scanner job.
      context.planner = { ...context.planner, job: context.scanner.spec.job };
      planning.job.id = context.planner.job;
    }
    const result = evaluate();
    assert.equal(result.decision, kind === "valid" ? "passed" : "blocked");
    assert.equal(result.receiptErrors.length === 0, kind === "valid");
    assert.equal("decision" in result.diagnostics, false);
    assert.equal("gate" in result, false);
    assert.ok(!Object.values(result).some(isEvaluatedAggregate));
    assert.equal(result.diagnostics.scanner.outcome, "passed");
    if (kind !== "route") {
      assert.deepEqual(result.diagnostics.blockers, []);
      assert.ok(result.diagnostics.tasks.every((t) => t.outcome === "passed"));
    } else assert.ok(result.receiptErrors.includes("planner"));
  }
});

test("reviewed exits distinguish completed validation failures from tool errors and missing retirement", () => {
  for (const kind of ["clean", "violation", "tool-error", "retirement"]) {
    const { worker, events, evaluate } = ordinaryCase();
    const { message } = locate(events, "complete");
    const value = kind === "tool-error" ? 7 : kind === "clean" ? 0 : 1;
    message.facts = { ...message.facts, disposition: { kind: "exit", value } };
    const [delivery] = worker.deliveries;
    assert.ok(delivery?.report.completion === "completed");
    if (value === 1)
      delivery.report = { ...delivery.report, contract: "violated" };
    if (kind === "tool-error")
      delivery.report = {
        ...delivery.report,
        completion: "tool-error",
        contract: null,
        coverage: null,
        findings: null,
      };
    if (kind === "retirement") events.splice(locate(events, "retire").index, 1);
    const { diagnostics, decision, ordinary, receiptErrors } = evaluate();
    assert.equal(decision, kind === "clean" ? "passed" : "blocked");
    assert.equal(ordinary[0]?.workloads[0]?.reliable, kind !== "retirement");
    const work = diagnostics.tasks[0]?.evidence;
    assert.ok(work);
    assert.equal(
      work.outcome,
      kind === "clean" ? "passed" : kind === "violation" ? "failed" : "error",
    );
    assert.equal(
      work.execution,
      kind === "tool-error" || kind === "retirement"
        ? "incomplete"
        : "completed",
    );
    if (kind === "violation") assert.equal(work.reason, "contract-violation");
    if (kind === "tool-error") assert.equal(work.reason, "tool-error");
    if (kind !== "retirement") {
      assert.deepEqual(receiptErrors, []);
      assert.deepEqual(diagnostics.evidenceErrors.tasks, []);
      assert.equal(diagnostics.tasks[1]?.outcome, "passed");
    }
    assert.equal(diagnostics.scanner.outcome, "passed");
  }
});

test("contradictory reports cannot convert a native exit into a validation success", () => {
  for (const value of [0, 1, 2]) {
    const { worker, events, evaluate } = ordinaryCase();
    const { message } = locate(events, "complete");
    message.facts = { ...message.facts, disposition: { kind: "exit", value } };
    const [delivery] = worker.deliveries;
    assert.ok(delivery?.report.completion === "completed");
    if (value === 0)
      delivery.report = { ...delivery.report, contract: "violated" };
    const result = evaluate();
    assert.equal(result.decision, "blocked");
    assert.ok(result.receiptErrors.includes("disposition"));
    assert.notEqual(result.diagnostics.tasks[0]?.outcome, "passed");
    assert.equal(result.diagnostics.tasks[1]?.outcome, "passed");
    assert.equal(result.diagnostics.scanner.outcome, "passed");
  }
});

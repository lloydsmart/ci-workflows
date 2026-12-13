import assert from "node:assert/strict";
import test from "node:test";
import { planDigest as digest } from "../src/adapters/plan-digest.ts";
import { isEvaluatedAggregate } from "../src/core/results/index.ts";
import { hosted, receive } from "./fixtures/sessions/delivery.ts";
import { locate } from "./fixtures/sessions/trace.ts";

function ordinary(options: Parameters<typeof hosted>[0] = {}) {
  const fixture = hosted(options);
  const [worker] = fixture.input.workers;
  assert.ok(worker);
  return { ...fixture, worker };
}

function blocked(result: ReturnType<typeof receive>) {
  assert.equal(result.decision, "blocked");
  assert.equal(result.diagnostics.scanner.outcome, "passed");
  assert.ok(!("decision" in result.diagnostics));
  assert.equal(isEvaluatedAggregate(result.diagnostics), false);
}

test("fixed current-attempt jobs pass with two separate assignments or one serial job", () => {
  for (const separate of [true, false]) {
    const { evaluate } = hosted({ separate, attempt: 2 });
    const result = evaluate();
    assert.equal(result.decision, "passed");
    assert.deepEqual(result.transportErrors, []);
    assert.deepEqual(
      result.diagnostics.tasks.map((t) => t.outcome),
      ["passed", "passed"],
    );
    assert.equal(result.diagnostics.scanner.outcome, "passed");
  }
});

test("successful status and the right digest cannot identify a producer or authorise another assignment", () => {
  for (const fault of [
    "edge",
    "publisher",
    "redirect",
    "check",
    "assignment",
    "digest",
    "id",
    "status",
    "attempt",
  ]) {
    const { worker, evaluate, input } = ordinary({ separate: true });
    const other = input.workers[1];
    assert.ok(other);
    const { edge, publication, status } = worker;
    if (fault === "edge") edge.source = { ...edge.source };
    if (fault === "publisher")
      publication.publisher = other.publication.publisher;
    if (fault === "redirect") {
      // A genuine output points at the other producer's actual object.
      edge.reference = other.edge.reference;
      worker.publication = other.publication;
    }
    if (fault === "check") edge.check = other.status.check;
    if (fault === "assignment") edge.assignment = other.edge.assignment;
    if (fault === "digest") edge.reference.digest = "0".repeat(64);
    if (fault === "id") edge.reference.id++;
    if (fault === "status") status.source = { ...status.source };
    if (fault === "attempt") edge.attempt++;
    if (fault !== "digest")
      assert.equal(edge.reference.digest, digest(worker.publication.body));
    const result = evaluate();
    blocked(result);
    assert.ok(result.transportErrors.length, fault);
  }
});

test("redirecting a protected reference to identical bytes from a different activation fails origin alone", () => {
  const { worker, evaluate } = ordinary();
  const foreign = ordinary().worker.publication;
  assert.equal(digest(foreign.body), worker.edge.reference.digest);
  assert.equal(foreign.check, worker.status.check);
  worker.publication = { ...foreign, id: 5001 };
  worker.edge.reference.id = worker.publication.id;
  const result = evaluate();
  blocked(result);
  assert.deepEqual(result.transportErrors, ["origin"]);
});

test("the receiver rejects cross-job, cross-run and mixed or partial retry evidence", () => {
  for (const fault of [
    "order",
    "run",
    "old",
    "old-body",
    "partial",
    "old-planner",
    "old-activation",
  ]) {
    const { input, worker, evaluate } = ordinary({
      separate: true,
      attempt: 2,
    });
    const prior = ordinary({ separate: true, attempt: 1 });
    if (fault === "order") input.workers.reverse();
    if (fault === "run")
      worker.edge.job = worker.edge.job.replace("/42/", "/43/");
    if (fault === "old") input.workers[0] = prior.worker;
    if (fault === "old-body") {
      worker.publication.body = prior.worker.publication.body;
      worker.edge.reference.digest = digest(worker.publication.body);
    }
    if (fault === "partial") input.workers.pop();
    if (fault === "old-planner") input.planner = prior.input.planner;
    if (fault === "old-activation") worker.status.attempt--;
    blocked(evaluate());
  }
});

test("duplicate check, job, publication and unexpected or excessive deliveries block even alongside clean evidence", () => {
  for (const fault of [
    "check",
    "job",
    "reference",
    "extra",
    "overflow",
    "duplicate",
  ]) {
    const { input, worker, evaluate } = ordinary({ advisory: true });
    const { scanner } = input;
    if (fault === "check") {
      worker.status.check =
        worker.edge.check =
        worker.publication.check =
          scanner.status.check;
    }
    if (fault === "job") worker.status.restId = scanner.status.restId;
    if (fault === "reference")
      worker.edge.reference.id = worker.publication.id = scanner.publication.id;
    if (fault === "extra") input.workers.push(worker);
    if (fault === "overflow") input.workers.push(worker, worker);
    if (fault === "duplicate") {
      const { deliveries } = worker.publication.body;
      const [first] = deliveries;
      assert.ok(first);
      deliveries.push(first);
      worker.edge.reference.digest = digest(worker.publication.body);
    }
    const result = evaluate();
    blocked(result);
    assert.deepEqual(
      result.diagnostics.tasks.map((t) => t.requirement),
      ["advisory", "advisory"],
    );
    if (fault === "extra")
      assert.ok(result.diagnostics.tasks.every((t) => t.outcome === "passed"));
    if (fault === "duplicate")
      assert.ok(result.diagnostics.blockers.includes("task-evidence"));
  }
});

test("authenticated but inconsistent work, execution or retirement still fails after rehashing", () => {
  for (const fault of [
    "assignment",
    "scope",
    "activation",
    "complete",
    "retire",
    "retired",
  ]) {
    const { worker, evaluate } = ordinary();
    const body = worker.publication.body;
    const [first, second] = body.deliveries;
    assert.ok(first && second);
    if (fault === "assignment") first.workload = second.workload;
    else if (fault === "scope")
      first.report = { ...first.report, scopeId: second.report.scopeId };
    else if (fault === "activation") {
      const { item, index } = locate(body.events, "retired");
      body.events[index] = { ...item, sender: { ...item.sender } };
    } else {
      body.events = body.events.filter((e) => e.message.type !== fault);
    }
    worker.edge.reference.digest = digest(body);
    const result = evaluate();
    blocked(result);
    assert.deepEqual(result.transportErrors, []);
  }
});

test("inconsistent protected routes and second genuine or copied returns fail B.1 verification", () => {
  const { input, context, windows } = ordinary();
  const [session] = context.ordinary;
  assert.ok(session);
  const changed = {
    ...context,
    ordinary: [{ ...session, spec: { ...session.spec, host: "different" } }],
  };
  const inconsistent = receive(changed, input, windows);
  blocked(inconsistent);
  assert.deepEqual(inconsistent.transportErrors, []);
  assert.ok(inconsistent.receiptErrors.includes("assignment"));
  for (const other of [
    hosted().context.outcome,
    structuredClone(context.outcome),
  ]) {
    assert.notEqual(other, context.outcome);
    assert.equal(digest(other), input.planner.edge.reference.digest);
    input.planner.publication.body = other;
    const result = receive(context, input, windows);
    blocked(result);
    assert.deepEqual(result.transportErrors, []);
    assert.ok(result.diagnostics.blockers.includes("planning"));
  }
});

test("actual and dependency conclusions must agree and a non-successful job cannot contribute an apparent pass", () => {
  for (const status of ["failure", "skipped", "cancelled"] as const) {
    for (const role of ["planner", "worker", "scanner"] as const) {
      const { input, worker, evaluate } = ordinary();
      const slot = role === "worker" ? worker : input[role];
      slot.status.status = status;
      assert.ok(evaluate().transportErrors.includes("status"));
      slot.edge.result = status;
      const result = evaluate();
      assert.equal(result.decision, "blocked");
      assert.deepEqual(result.transportErrors, []);
      if (role === "scanner")
        assert.notEqual(result.diagnostics.scanner.outcome, "passed");
      else blocked(result);
    }
  }
});

test("missing or failed planning and empty comparisons retain independent scanner and support obligations", () => {
  for (const planning of [
    "missing",
    "failed",
    "empty",
    "unsupported",
  ] as const) {
    const { context, input, windows } = hosted({ planning });
    const data = {
      ...input,
      planner: planning === "missing" ? null : input.planner,
    };
    const result = receive(context, data, windows);
    assert.equal(result.decision, planning === "empty" ? "passed" : "blocked");
    assert.equal(result.diagnostics.scanner.outcome, "passed");
    assert.equal(result.diagnostics.tasks.length, 0);
    if (planning === "unsupported")
      assert.ok(result.diagnostics.blockers.includes("coverage"));
    const absent = receive(context, { ...data, scanner: null }, windows);
    assert.equal(absent.diagnostics.scanner.outcome, "missing");
    assert.equal(absent.decision, "blocked");
    const scan = input.scanner;
    const [report] = scan.publication.body.deliveries;
    assert.ok(report?.report.completion === "completed");
    report.report = {
      ...report.report,
      findings: [{ severity: "warning", source: null, line: null }],
    };
    const { message } = locate(scan.publication.body.events, "complete");
    message.facts = {
      ...message.facts,
      disposition: { kind: "exit", value: 1 },
    };
    scan.edge.reference.digest = digest(scan.publication.body);
    const failed = receive(context, data, windows);
    assert.equal(failed.diagnostics.scanner.outcome, "failed");
    assert.equal(failed.decision, "blocked");
  }
});

test("an otherwise complete delivery cannot resume a withheld selection or borrow another activation's window", () => {
  const { context, input } = ordinary();
  for (const windows of [new Map(), ordinary().windows]) {
    const result = receive(context, input, windows);
    blocked(result);
    assert.deepEqual(result.transportErrors, []);
    assert.ok(result.ordinary[0]?.errors.includes("selection"));
    assert.ok(result.ordinary[0]?.workloads.every((w) => !w.released));
  }
});

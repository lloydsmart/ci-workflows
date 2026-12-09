import assert from "node:assert/strict";
import test from "node:test";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import type { PolicyRun } from "../src/core/policy/trust.ts";
import {
  type AggregateEvidence,
  evaluateAggregate,
} from "../src/core/results/index.ts";
import { renderAggregate } from "../src/core/results/summary.ts";
import { platform, reviewedFile, snapshot } from "./planning-fixture.ts";
import { resultFixture } from "./results-fixture.ts";

function markdown(
  requirement: "required" | "advisory" = "required",
  findings: "warning" | "error" = "error",
) {
  const paths = ["guide.md", "notes/::warning::[private](evil).md"];
  const { run, inputs } = snapshot("2", {
    ".github/ci-workflows.yml": JSON.stringify({
      version: 1,
      defaults: {
        "markdown.lint": { requirement, findings },
        "yaml.lint": { exclusions: [".github/ci-workflows.yml"] },
      },
    }),
    ...Object.fromEntries(paths.map((path) => [path, "# Title"])),
  });
  const reviews = paths.map((path) => reviewedFile(run, "markdown.lint", path));
  const invocations = {
    run,
    platform,
    registryVersion: 1,
    contracts: reviews.flatMap((review, i) =>
      review.contracts.map((contract) => ({ ...contract, id: `review-${i}` })),
    ),
    conditions: reviews.flatMap((review, i) =>
      review.conditions.map((condition) => ({
        ...condition,
        contract: `review-${i}`,
      })),
    ),
  };
  const envelope = buildValidationPlan(
    run,
    platform,
    { ...inputs, invocations },
    planDigest,
  );
  assert.equal(envelope.status, "planned");
  assert.equal(envelope.plan.tasks.length, 2);
  assert.ok(
    envelope.plan.tasks.every((t) => t.invocation.readiness === "ready"),
  );
  const { invocation, evidence } = resultFixture(run, envelope);
  const evaluate = (changes: Partial<AggregateEvidence> = {}) =>
    evaluateAggregate(
      invocation,
      envelope,
      { ...evidence, ...changes },
      planDigest,
    );
  return { run, inputs, envelope, evidence, evaluate };
}

test("a full planner invocation reconciles both reports and the independently observed history scan", () => {
  const { evaluate, evidence, envelope } = markdown();
  const result = evaluate();
  assert.equal(result.version, 1);
  assert.equal(result.planning.planId, envelope.plan.id);
  assert.equal(result.decision, "passed");
  assert.deepEqual(result.blockers, []);
  assert.deepEqual(
    result.tasks.map((t) => t.outcome),
    ["passed", "passed"],
  );
  assert.equal(result.scanner.mode, "full-history");
  assert.equal(result.scanner.evidence?.coverageComplete, true);
  assert.deepEqual(result.tasks[0]?.evidence?.findings, []);
  assert.equal(
    JSON.stringify(result),
    JSON.stringify(
      evaluate({
        taskDeliveries: [...evidence.taskDeliveries].reverse(),
        taskHosts: [...evidence.taskHosts].reverse(),
      }),
    ),
  );
  const summary = renderAggregate(result);
  assert.match(summary, /Aggregate passed/);
  assert.match(summary, /markdown.lint required passed/);
  assert.match(summary, /Independent secret scan passed/);
  assert.doesNotMatch(
    summary + JSON.stringify(result),
    /warning::|private|\[private\]/u,
  );
  assert.throws(
    () => renderAggregate(structuredClone(result)),
    /Unverified aggregate/,
  );
  assert.ok(Object.isFrozen(result.tasks[0]?.evidence?.findings));
});

test("planned thresholds, advisory findings and independent contract verdicts reach the gate", () => {
  for (const requirement of ["required", "advisory"] as const) {
    for (const threshold of ["error", "warning"] as const) {
      const { evidence, evaluate } = markdown(requirement, threshold);
      const [first, second] = evidence.taskDeliveries;
      assert.ok(first && second);
      const findings = [{ severity: "warning", source: 0, line: 10 }];
      const withReport = (contract: string) =>
        evaluate({
          taskDeliveries: [
            { ...first, report: { ...first.report, contract, findings } },
            second,
          ],
        });
      const result = withReport("satisfied");
      assert.equal(
        result.tasks[0]?.outcome,
        threshold === "warning" ? "failed" : "passed",
      );
      assert.equal(
        result.decision,
        threshold === "warning" && requirement === "required"
          ? "blocked"
          : "passed",
      );
      assert.match(
        renderAggregate(result),
        new RegExp(`${requirement} reported warning findings`),
      );
      const violation = withReport("violated");
      assert.equal(violation.tasks[0]?.evidence?.reason, "contract-violation");
      assert.equal(
        violation.decision,
        requirement === "required" ? "blocked" : "passed",
      );
    }
  }
});

test("even advisory work cannot excuse duplicate, unexpected, malformed or contradictory evidence", () => {
  const { evaluate, evidence } = markdown("advisory");
  const [first, second] = evidence.taskDeliveries;
  const [host, other] = evidence.taskHosts;
  assert.ok(first && second && host && other);
  for (const overrides of [
    { taskDeliveries: [first, second, first] },
    { taskHosts: [host, host, other] },
    { taskDeliveries: [first, second, { ...first, id: "unplanned" }] },
    { taskHosts: [{ ...host, status: "failure" }, other] },
    { taskHosts: [{ ...host, status: "cancelled" }, other] },
    {
      taskDeliveries: [
        { ...first, report: { ...first.report, threshold: "error" } },
        second,
      ],
    },
    { taskDeliveries: [{ ...first, producer: "other-job" }, second] },
  ]) {
    const result = evaluate(overrides);
    assert.equal(result.scanner.outcome, "passed");
    assert.equal(result.decision, "blocked");
    assert.deepEqual(result.blockers, ["task-evidence"]);
  }
  assert.equal(
    evaluate({ taskDeliveries: [], taskHosts: [] }).decision,
    "passed",
  );
});

test("failed, absent and forged envelopes retain independent scanner accounting", () => {
  const { run, inputs, envelope } = markdown();
  const failed = buildValidationPlan(
    run,
    platform,
    { ...inputs, provenance: {} },
    planDigest,
  );
  assert.equal(failed.status, "planning-failed");
  for (const [selected, received, expectedStatus] of [
    [failed, failed, "planning-failed"],
    [undefined, undefined, "missing"],
    [envelope, structuredClone(envelope), "invalid"],
  ] as const) {
    const { invocation, evidence } = resultFixture(run, selected);
    const result = evaluateAggregate(
      invocation,
      received,
      evidence,
      planDigest,
    );
    assert.equal(result.planning.status, expectedStatus);
    assert.equal(result.decision, "blocked");
    assert.equal(result.scanner.outcome, "passed");
    assert.deepEqual(result.tasks, []);
    assert.ok(result.blockers.includes("planning"));
    const missing = evaluateAggregate(
      invocation,
      received,
      {
        ...evidence,
        scannerDeliveries: [],
        scannerHosts: [],
      },
      planDigest,
    );
    assert.equal(missing.scanner.outcome, "missing");
    assert.ok(missing.blockers.includes("scanner"));
    const unverified = evaluateAggregate(
      structuredClone(invocation),
      received,
      evidence,
      planDigest,
    );
    assert.equal(unverified.scanner.outcome, "error");
    assert.equal(unverified.decision, "blocked");
  }
});

test("selected unavailable and unauthorised tasks retain requiredness and reject all reports", () => {
  const { inputs, run, evaluate, evidence } = markdown();
  const review = reviewedFile(run, "markdown.lint", "guide.md");
  const envelope = buildValidationPlan(
    run,
    platform,
    {
      ...inputs,
      invocations: {
        ...review,
        contracts: review.contracts.map((c) => ({
          ...c,
          operations: [
            {
              capability: c.capability,
              project: "",
              operation: "project-code",
              target: "hook",
            },
          ],
        })),
      },
    },
    planDigest,
  );
  assert.equal(envelope.status, "planned");
  const f = resultFixture(run, envelope);
  const result = evaluateAggregate(
    f.invocation,
    envelope,
    f.evidence,
    planDigest,
  );
  assert.deepEqual(
    result.tasks.map((t) => t.outcome),
    ["not-authorised", "unavailable"],
  );
  assert.deepEqual(result.blockers, ["required-task"]);
  assert.ok(result.tasks.every((t) => t.evidence === null));
  const unexpected = evaluateAggregate(
    f.invocation,
    envelope,
    { ...f.evidence, taskDeliveries: evidence.taskDeliveries },
    planDigest,
  );
  assert.deepEqual(unexpected.blockers, ["task-evidence", "required-task"]);
  const requiredMissing = evaluate({ taskHosts: [], taskDeliveries: [] });
  assert.equal(requiredMissing.tasks[0]?.outcome, "missing");
  assert.equal(requiredMissing.decision, "blocked");
});

test("local scanner and validator results are specific to the identified index or working tree", () => {
  const base = snapshot("2", { "guide.md": "# Title" });
  const fixtures = (["staged", "working-tree"] as const).map((event) => {
    const builder = new SnapshotBuilder();
    builder.addBlob("guide.md", "100644", Buffer.from(event));
    const captured = builder.finish({ kind: event });
    const run: PolicyRun = { ...base.run, event, candidate: captured.identity };
    const envelope = buildValidationPlan(
      run,
      platform,
      {
        trusted: base.inputs.trusted,
        provenance: { ...base.provenance, source: "operator-pin", run },
        candidate: loadConfiguration(captured),
        impact: { kind: "local", discovery: discoverSnapshot(captured) },
        invocations: reviewedFile(run, "markdown.lint", "guide.md"),
      },
      planDigest,
    );
    assert.equal(envelope.status, "planned");
    assert.equal(envelope.plan.tasks[0]?.invocation.readiness, "ready");
    const f = resultFixture(run, envelope);
    const evaluate = (evidence: AggregateEvidence) =>
      evaluateAggregate(f.invocation, envelope, evidence, planDigest);
    const result = evaluate(f.evidence);
    assert.equal(result.scanner.mode, event);
    assert.equal(result.decision, "passed");
    return { ...f, evaluate };
  });
  const [index, tree] = fixtures;
  assert.ok(index && tree);
  assert.deepEqual(index.evaluate(tree.evidence).blockers, [
    "task-evidence",
    "required-task",
    "scanner-evidence",
    "scanner",
  ]);
});

test("a malformed ordinary batch leaves the valid independent scanner result intact", () => {
  const { evaluate } = markdown();
  const input = new Array(2049);
  Object.defineProperty(input, "0", {
    get: () => {
      throw new Error("private-test-input");
    },
  });
  const result = evaluate({ taskDeliveries: input });
  assert.equal(result.decision, "blocked");
  assert.deepEqual(result.evidenceErrors.tasks, ["malformed-report"]);
  assert.equal(result.scanner.outcome, "passed");
  assert.doesNotMatch(
    JSON.stringify(result) + renderAggregate(result),
    /private-test-input/,
  );
});

test("a malformed coordinator container blocks without reading accessors or losing independent evidence", () => {
  const { run, envelope } = markdown();
  const { invocation, evidence } = resultFixture(run, envelope);
  let calls = 0;
  const damaged = Object.defineProperty({ ...evidence }, "taskHosts", {
    get() {
      calls++;
      throw new Error("private");
    },
  });
  for (const input of [null, damaged, { ...evidence, other: "unused" }]) {
    const result = evaluateAggregate(invocation, envelope, input, planDigest);
    assert.equal(result.decision, "blocked");
    assert.ok(result.blockers.includes("evidence-input"));
    if (input) assert.equal(result.scanner.outcome, "passed");
  }
  assert.equal(calls, 0);
});

test("unexpected scanner evidence prevents a clean scanner status alongside a valid report", () => {
  const { evaluate, evidence } = markdown();
  const result = evaluate({
    scannerDeliveries: [...evidence.scannerDeliveries, { id: "stale" }],
  });
  assert.deepEqual(result.evidenceErrors.scanner, ["unexpected-report"]);
  assert.equal(result.scanner.outcome, "error");
  assert.equal(result.scanner.evidence?.outcome, "passed");
  assert.equal(result.decision, "blocked");
});

test("a missing reviewed validator stays advisory and an excluded partition accepts no evidence", () => {
  const { inputs, run } = markdown("advisory");
  const envelope = buildValidationPlan(run, platform, inputs, planDigest);
  assert.equal(envelope.status, "planned");
  const { evidence, invocation } = resultFixture(run, envelope);
  const gate = (delivered: unknown) =>
    evaluateAggregate(
      invocation,
      envelope,
      { ...evidence, taskDeliveries: delivered },
      planDigest,
    );
  const absent = gate([]);
  assert.equal(absent.decision, "passed");
  assert.ok(
    absent.tasks.length > 0 &&
      absent.tasks.every(
        (task) => task.outcome === "unavailable" && !task.blocking,
      ),
  );
  const excluded = absent.coverage.find(
    (row) => row.kind === "omission" && row.outcome === "excluded",
  );
  assert.ok(excluded && excluded.kind === "omission");
  const unplanned = gate([
    {
      id: `task-v1/${envelope.plan.id}/${envelope.plan.tasks.length}`,
      partition: excluded.partition,
    },
  ]);
  assert.deepEqual(unplanned.blockers, ["task-evidence"]);
  assert.deepEqual(unplanned.evidenceErrors.tasks, ["unexpected-report"]);
});

test("a completed report and host observation from a previous attempt cannot establish any current work", () => {
  const first = markdown();
  const run = { ...first.run, invocation: "test/2" };
  const envelope = buildValidationPlan(
    run,
    platform,
    {
      ...first.inputs,
      provenance: { ...first.inputs.provenance, run },
      invocations: { ...first.envelope.plan.invocations, run },
    },
    planDigest,
  );
  assert.equal(envelope.status, "planned");
  const { invocation, evidence } = resultFixture(run, envelope);
  assert.equal(
    evaluateAggregate(invocation, envelope, evidence, planDigest).decision,
    "passed",
  );
  const stale = evaluateAggregate(
    invocation,
    envelope,
    first.evidence,
    planDigest,
  );
  assert.deepEqual(
    stale.tasks.map((t) => t.outcome),
    ["missing", "missing"],
  );
  assert.equal(stale.scanner.outcome, "missing");
  assert.deepEqual(stale.evidenceErrors, {
    tasks: ["unexpected-host", "unexpected-report"],
    scanner: ["unexpected-host", "unexpected-report"],
  });
  assert.equal(stale.decision, "blocked");
});

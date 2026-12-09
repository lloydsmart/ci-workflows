import assert from "node:assert/strict";
import test from "node:test";
import { planDigest } from "../src/adapters/plan-digest.ts";
import {
  buildValidationPlan,
  type ValidationPlan,
} from "../src/core/planning/index.ts";
import type { PolicyRun } from "../src/core/policy/trust.ts";
import {
  establishInvocation,
  expectPlanningOutcome,
  isEstablishedInvocation,
  verifyPlanningOutcome,
} from "../src/core/results/planning.ts";
import {
  formatterComparison,
  platform,
  reviewedFile,
  snapshot,
} from "./planning-fixture.ts";

const scannerPolicy = "7".repeat(64);
const establish = (run: PolicyRun, commit = platform) =>
  establishInvocation(run, commit, scannerPolicy, planDigest);

test("a coordinator selects its own single planner return for the exact current attempt", () => {
  const { run, inputs } = snapshot();
  const first = buildValidationPlan(run, platform, inputs, planDigest);
  const second = buildValidationPlan(
    run,
    platform,
    { ...inputs, invocations: reviewedFile(run, "markdown.lint", "a.md") },
    planDigest,
  );
  assert.equal(first.status, "planned");
  assert.equal(second.status, "planned");
  assert.notEqual(first.plan.id, second.plan.id);
  assert.equal(first.scanner.id, second.scanner.id);
  const invocation = establish(run);
  assert.equal(
    verifyPlanningOutcome(invocation, first, planDigest).status,
    "invalid",
  );
  const selected = expectPlanningOutcome(invocation, first);
  const verified = verifyPlanningOutcome(selected, first, planDigest);
  assert.equal(verified.status, "planned");
  assert.equal(verified.plan, first.plan);
  assert.deepEqual(verifyPlanningOutcome(selected, second, planDigest), {
    status: "invalid",
    reason: "planner-not-selected",
  });
  assert.throws(() => expectPlanningOutcome(invocation, second));
  assert.throws(() => expectPlanningOutcome(selected, second));
  assert.equal(
    verifyPlanningOutcome(invocation, first, planDigest).status,
    "invalid",
  );
});

test("transported, altered and self-consistently rehashed plans cannot issue receipts", () => {
  const { run, inputs } = snapshot();
  const issued = buildValidationPlan(run, platform, inputs, planDigest);
  const invocation = establish(run);
  const selected = expectPlanningOutcome(invocation, issued);
  assert.equal(issued.status, "planned");
  const clone = structuredClone(issued);
  const wrongTask = structuredClone(issued);
  const task = wrongTask.plan.tasks[0];
  assert.ok(task);
  task.id = "task-v1/wrong/0";
  const weakened = structuredClone(issued);
  // Reproduce the canonical encoding after removing every task. Its new
  // digest is valid for the bytes but the selected partitions lack work.
  const { id: _id, ...body } = weakened.plan;
  const empty = { ...body, tasks: [] };
  const plan = { ...empty, id: planDigest(["validation-plan-v1", empty]) };
  const unreadable = Object.defineProperty({}, "version", {
    get() {
      throw new Error("read");
    },
  });
  for (const envelope of [
    clone,
    wrongTask,
    { ...weakened, plan },
    { ...issued, version: 2 },
    unreadable,
  ]) {
    assert.deepEqual(verifyPlanningOutcome(selected, envelope, planDigest), {
      status: "invalid",
      reason: "planner-unverified",
    });
  }
  assert.throws(() => expectPlanningOutcome(establish(run), clone));
  assert.equal(isEstablishedInvocation(structuredClone(invocation)), false);
  assert.equal(
    verifyPlanningOutcome({ ...selected }, issued, planDigest).status,
    "invalid",
  );
  assert.deepEqual(verifyPlanningOutcome(invocation, undefined, planDigest), {
    status: "missing",
    reason: "plan-missing",
  });
});

test("independent inputs retain repository, exact committed or local snapshot, attempt and platform", () => {
  const { run, inputs } = snapshot();
  const outcome = buildValidationPlan(run, platform, inputs, planDigest);
  const committed = run.candidate;
  assert.equal(committed.kind, "committed");
  const changedRepository = "different/repository";
  const localDigest = "3".repeat(64);
  const staged = establish({
    ...run,
    event: "staged",
    candidate: { kind: "staged", digest: localDigest },
  });
  const working = establish({
    ...run,
    event: "working-tree",
    candidate: { kind: "working-tree", digest: localDigest },
  });
  const hosted = establish(run);
  assert.deepEqual(
    [hosted, staged, working].map((inv) => inv.scannerMode),
    ["full-history", "staged", "working-tree"],
  );
  assert.notEqual(staged.scanner.id, working.scanner.id);
  for (const wrong of [
    establish({ ...run, invocation: "test/2" }),
    establish(snapshot("4").run),
    establish({
      ...run,
      repository: changedRepository,
      candidate: {
        kind: "committed",
        revision: { ...committed.revision, repository: changedRepository },
      },
    }),
    establish(run, "e".repeat(40)),
    staged,
    working,
  ]) {
    assert.notEqual(wrong.scanner.id, hosted.scanner.id);
    assert.deepEqual(
      verifyPlanningOutcome(
        expectPlanningOutcome(wrong, outcome),
        outcome,
        planDigest,
      ),
      {
        status: "invalid",
        reason: "scanner-mismatch",
      },
    );
  }
  for (const malformed of [
    "",
    "x".repeat(64),
    "A".repeat(64),
    "7".repeat(65),
  ]) {
    assert.throws(() =>
      establishInvocation(run, platform, malformed, planDigest),
    );
  }
  let reads = 0;
  for (const ambiguous of [
    { ...run, attempt: 2 },
    { ...run, registryVersion: 99 },
    { ...run, candidate: { ...committed, digest: localDigest } },
    {
      ...run,
      candidate: {
        ...committed,
        revision: { ...committed.revision, ref: "HEAD" },
      },
    },
    {
      ...run,
      get invocation() {
        reads++;
        return "test/2";
      },
    },
  ])
    assert.throws(() =>
      establishInvocation(ambiguous, platform, scannerPolicy, planDigest),
    );
  assert.equal(reads, 0);
});

test("the gate recomputes canonical plan and independent scanner identities", () => {
  const { run, inputs } = snapshot();
  for (const [domain, reason] of [
    ["validation-plan-v1", "plan-identity"],
    ["independent-scan-v1", "scanner-mismatch"],
  ]) {
    const outcome = buildValidationPlan(run, platform, inputs, (value) =>
      Array.isArray(value) && value[0] === domain
        ? "8".repeat(64)
        : planDigest(value),
    );
    assert.equal(outcome.status, "planned");
    assert.deepEqual(
      verifyPlanningOutcome(
        expectPlanningOutcome(establish(run), outcome),
        outcome,
        planDigest,
      ),
      { status: "invalid", reason },
    );
  }
});

test("semantic joins reject a producer regression even with a recomputed canonical ID", () => {
  const scenarios = [
    { fixture: snapshot(), corrupt: (p: ValidationPlan) => p.tasks.pop() },
    { fixture: snapshot(), corrupt: (p: ValidationPlan) => p.partitions.pop() },
    {
      fixture: snapshot(),
      corrupt: (p: ValidationPlan) => p.coverage.gaps.pop(),
    },
    {
      fixture: formatterComparison(),
      corrupt: (p: ValidationPlan) => p.coverage.unavailableSupport.pop(),
    },
    {
      fixture: formatterComparison(),
      corrupt: (p: ValidationPlan) => p.coverage.requirements.pop(),
    },
  ];
  for (const {
    fixture: { run, inputs },
    corrupt,
  } of scenarios) {
    // Inject a fault between construction and canonical encoding. The digest
    // still describes the altered body and the planner issued the envelope.
    const outcome = buildValidationPlan(run, platform, inputs, (value) => {
      if (Array.isArray(value) && value[0] === "validation-plan-v1")
        corrupt(value[1]);
      return planDigest(value);
    });
    assert.equal(outcome.status, "planned");
    assert.deepEqual(
      verifyPlanningOutcome(
        expectPlanningOutcome(establish(run), outcome),
        outcome,
        planDigest,
      ),
      { status: "invalid", reason: "plan-references" },
    );
  }
});

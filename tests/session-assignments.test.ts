import assert from "node:assert/strict";
import test from "node:test";
import { planDigest as digest } from "../src/adapters/plan-digest.ts";
import { evaluateModel } from "../src/core/experimental/handoff.ts";
import { replaySession } from "../src/core/experimental/lifecycle.ts";
import type {
  Assignment,
  ExecutionSpec,
  ModelSession,
  SessionSpec,
} from "../src/core/experimental/specification.ts";
import {
  leafRoute,
  sessionRoute,
  reviewedBoundary,
  type ModelAttempt,
} from "../src/core/experimental/expectations.ts";
import { freezeEvidence } from "../src/core/immutable.ts";
import { ordinaryCase, trace } from "./fixtures/sessions/trace.ts";

// Trusted construction errors. Rebuild the named objects, endpoints, native
// measurements, job observations and reports from the *changed* table.
function rebuild(
  context: ModelAttempt,
  session: ModelSession,
  changes: Partial<SessionSpec> = {},
  jobs = session.assignments,
): ModelSession {
  const domain = changes.domain ?? session.spec.domain;
  const binding = changes.binding ?? session.spec.binding;
  const spec = {
    ...session.spec,
    ...sessionRoute(
      context.seed,
      binding,
      domain,
      0,
      jobs.map((j) => j.spec.intent),
      digest,
    ),
    ...changes,
  };
  const assignments = jobs.map((a, i) => ({
    ...a,
    spec: {
      ...a.spec,
      session: spec,
      ...leafRoute(spec.id, i, digest),
      ...reviewedBoundary(domain, a.spec.inputs),
    },
  }));
  const { job, attempt } = spec;
  return {
    spec,
    assignments,
    peers: {
      supervisor: { activation: spec.supervisor },
      recovery: { activation: spec.recovery },
      coordinator: { job },
      host: { job, attempt },
    },
  };
}

function check(context: ModelAttempt) {
  freezeEvidence(context);
  const { planner, outcome, ordinary, scanner } = context;
  const channels = new Map(
    [scanner, ...ordinary].map((session) => {
      const channel = trace(session);
      // The supplied claims agree with their local specification. Even a
      // complete low-level replay cannot establish the enclosing assignment.
      assert.deepEqual(
        replaySession(session, channel.events, digest).errors,
        [],
      );
      return [session, channel];
    }),
  );
  return evaluateModel(
    context,
    {
      source: planner.source,
      outcome,
      job: {
        id: planner.job,
        source: planner.host,
        attempt: planner.attempt,
        status: "success",
      },
    },
    channels,
    digest,
  );
}

function rejected(context: ModelAttempt, ordinary: ModelSession) {
  const result = check({ ...context, ordinary: [ordinary] });
  assert.equal(result.decision, "blocked");
  assert.ok(result.receiptErrors.includes("assignment"));
  assert.deepEqual(result.ordinary, []);
  assert.equal(result.diagnostics.scanner.outcome, "passed");
}

test("self-consistent sessions still require the enclosing binding, attempt, domain and established routes", () => {
  const { context, session } = ordinaryCase();
  const other = ordinaryCase({ attempt: 2 });
  assert.equal(
    check({ ...context, ordinary: [rebuild(context, session)] }).decision,
    "passed",
  );
  for (const change of [
    { binding: other.context.invocation.binding },
    { attempt: 2 },
    { domain: "scanner" },
    { job: context.planner.job },
    { id: context.scanner.spec.id },
    { material: context.scanner.spec.material },
    { recovery: session.spec.supervisor },
    { components: { ...session.spec.components, backend: digest("other") } },
    { runtime: context.scanner.spec.runtime },
  ] satisfies Partial<SessionSpec>[])
    rejected(context, rebuild(context, session, change));
  // The host carries the correct job label for the coordinator too. The
  // protected roles still need distinct endpoints.
  rejected(context, {
    ...session,
    peers: { ...session.peers, coordinator: session.peers.host },
  });
  const bad = check({
    ...context,
    planner: { ...context.planner, attempt: 2 },
    ordinary: [rebuild(context, session, { attempt: 2 })],
    scanner: rebuild(context, context.scanner, { attempt: 2 }),
  });
  assert.equal(bad.decision, "blocked");
  assert.ok(bad.receiptErrors.includes("assignment"));
  assert.ok(bad.receiptErrors.includes("planner"));
  const retry = check({
    ...context,
    planner: { ...context.planner, attempt: 2 },
  });
  assert.equal(retry.decision, "blocked");
  assert.deepEqual(retry.receiptErrors, ["planner"]);
  assert.equal(retry.diagnostics.scanner.outcome, "passed");
});

test("a copied parent session fails both the assignment check and local replay", () => {
  const { context, session, channels, planning } = ordinaryCase();
  const copy = { ...session.spec };
  const detached = {
    ...session,
    assignments: session.assignments.map((a) => ({
      ...a,
      spec: { ...a.spec, session: copy },
    })),
  };
  freezeEvidence(detached);
  const channel = trace(detached);
  assert.ok(
    replaySession(detached, channel.events, digest).errors.includes("identity"),
  );
  channels.delete(session);
  channels.set(detached, channel);
  const result = evaluateModel(
    { ...context, ordinary: [detached] },
    planning,
    channels,
    digest,
  );
  assert.equal(result.decision, "blocked");
  assert.deepEqual(result.receiptErrors, ["assignment"]);
  assert.equal(result.diagnostics.scanner.outcome, "passed");
});

test("the selected plan, task, intent, reviewed command and exact input projection must agree", () => {
  const { context, session } = ordinaryCase();
  const [one, two] = session.assignments;
  assert.ok(one && two);
  for (const change of [
    { plan: null },
    { plan: digest("other") },
    { work: { ...one.work, kind: "scanner" } },
    { work: { ...one.work, requirement: "advisory" } },
    { work: { ...one.work, scopeId: digest("other") } },
    { work: two.work },
    { spec: { ...one.spec, intent: two.spec.intent } },
    { spec: { ...one.spec, inputs: two.spec.inputs } },
    { spec: { ...one.spec, inputs: [] } },
    { spec: two.spec },
  ] satisfies Partial<Assignment>[])
    rejected(
      context,
      rebuild(context, session, {}, [{ ...one, ...change }, two]),
    );
  rejected(context, rebuild(context, session, {}, [one]));
  for (const change of [
    { command: { ...one.spec.command, argv: ["/tool/main", "other"] } },
    { workload: two.spec.workload },
    { reservation: two.spec.reservation },
    { reservation: one.spec.workload },
    { reservation: digest("unassigned") },
  ] satisfies Partial<ExecutionSpec>[])
    rejected(context, {
      ...session,
      assignments: [{ ...one, spec: { ...one.spec, ...change } }, two],
    });
  assert.equal(
    check({ ...context, outcome: structuredClone(context.outcome) }).decision,
    "blocked",
  );
});

test("recomputed scanner evidence cannot replace the independent policy, expectation or input manifest", () => {
  const { context } = ordinaryCase();
  const { scanner, history } = context;
  const [scan] = scanner.assignments;
  assert.ok(scan);
  const inputs = scan.spec.inputs.slice(1);
  const changed = (change: Partial<Assignment>) =>
    rebuild(context, scanner, {}, [{ ...scan, ...change }]);
  for (const change of [
    { scanner: changed({ plan: digest("plan") }) },
    {
      scanner: changed({
        work: { ...scan.work, policyDigest: digest("policy") },
      }),
    },
    { scanner: changed({ work: { ...scan.work, scopeId: digest("scope") } }) },
    { scanner: changed({ spec: { ...scan.spec, inputs } }) },
    {
      scanner: changed({ spec: { ...scan.spec, intent: digest("different") } }),
    },
    { scanner: rebuild(context, scanner, { runtime: context.runtime }) },
    {
      history: { ...history, inputs },
      scanner: changed({ spec: { ...scan.spec, inputs } }),
    },
  ]) {
    const result = check({ ...context, ...change });
    assert.equal(result.decision, "blocked");
    assert.ok(result.receiptErrors.includes("assignment"));
    assert.equal(result.scanner, null);
    assert.equal(result.diagnostics.scanner.outcome, "missing");
    assert.ok(result.diagnostics.tasks.every((t) => t.outcome === "passed"));
  }
});

test("apparently timely observations cannot justify incoherent deadlines or resource budgets", () => {
  const { context, session } = ordinaryCase();
  const [one, two] = session.assignments;
  assert.ok(one && two);
  for (const change of [
    { recoveryDeadline: session.spec.deadline },
    { deadline: 75 },
    {
      capacity: {
        ...session.spec.capacity,
        workingBytes: Number.MAX_SAFE_INTEGER,
      },
    },
  ])
    rejected(context, rebuild(context, session, change));
  const { limits } = one.spec;
  for (const change of [
    { expires: one.spec.deadline },
    { deadline: session.spec.deadline + 1 },
    { limits: { ...limits, cpuMs: -1 } },
    { limits: { ...limits, tasks: 0 } },
    { limits: { ...limits, scratchBytes: limits.memoryBytes + 1 } },
    {
      limits: {
        ...limits,
        combinedBytes: limits.stdoutBytes + limits.stderrBytes + 1,
      },
    },
  ])
    rejected(
      context,
      rebuild(context, session, {}, [
        { ...one, spec: { ...one.spec, ...change } },
        two,
      ]),
    );
});

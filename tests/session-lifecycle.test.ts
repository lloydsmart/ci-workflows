import assert from "node:assert/strict";
import test from "node:test";
import { planDigest as digest } from "../src/adapters/plan-digest.ts";
import { replaySession } from "../src/core/experimental/lifecycle.ts";
import { boundary, releaseId } from "../src/core/experimental/observations.ts";
import {
  specificationId,
  type ExecutionSpec,
} from "../src/core/experimental/specification.ts";
import { bindStatic } from "../src/core/experimental/assignments.ts";
import { locate, ordinaryCase } from "./fixtures/sessions/trace.ts";

test("one selected plan, two serial workloads, distinct holds and one independent scan", () => {
  const { context, session, result } = ordinaryCase();
  const { trace, diagnostics, decision } = result();
  assert.equal(decision, "passed");
  assert.equal(diagnostics.scanner.outcome, "passed");
  assert.deepEqual(
    diagnostics.tasks.map((t) => t.outcome),
    ["passed", "passed"],
  );
  assert.deepEqual(trace.errors, []);
  assert.ok(trace.workloads.every((w) => w.reliable && !w.reservedBytes));
  assert.ok(trace.closed && trace.retired && !trace.retainedBytes);
  const [first, second] = session.assignments;
  assert.ok(first && second);
  assert.ok(Object.isFrozen(first.spec.command.argv));
  assert.equal(first.spec.session.material, second.spec.session.material);
  assert.notEqual(first.spec.session.material, context.scanner.spec.material);
  assert.notEqual(first.spec.reservation, second.spec.reservation);
  assert.notEqual(releaseId(first, digest), releaseId(second, digest));
  for (const field of [
    "workload",
    "original",
    "view",
    "scratch",
    "streams",
    "inputs",
  ] as const)
    assert.notEqual(
      boundary(first.spec, digest)[field],
      boundary(second.spec, digest)[field],
    );
  assert.equal(
    first.spec.session.runtime.files[first.spec.command.executable]?.role,
    "interpreter",
  );
  assert.equal(first.spec.command.argv[1], "/tool/program");
  assert.equal(trace.cpuReserved, 200);
});

test("provisional, copied and second genuine returns cannot supply the selected task, nor can a copied inventory", () => {
  const { context, events, result } = ordinaryCase();
  const { invocation, outcome, provisional, runtime, entries } = context;
  assert.ok(provisional?.status === "planned" && outcome?.status === "planned");
  assert.ok(
    provisional.plan.tasks.every(
      (t) => t.invocation.readiness === "unavailable",
    ),
  );
  for (const other of [
    provisional,
    structuredClone(outcome),
    ordinaryCase().context.outcome,
  ]) {
    assert.ok(other);
    assert.throws(
      () =>
        bindStatic(
          invocation,
          other,
          provisional.plan,
          entries,
          runtime,
          digest,
        ),
      /selection/,
    );
  }
  assert.throws(() =>
    bindStatic(
      invocation,
      outcome,
      provisional.plan,
      structuredClone(entries),
      runtime,
      digest,
    ),
  );
  locate(events, "select").message.selection = provisional.plan.id;
  const { trace, decision } = result();
  assert.equal(decision, "blocked");
  assert.ok(trace.errors.includes("selection"));
  assert.equal(trace.workloads[0]?.released, false);
});

test("admission matches the trusted release set, execution host, attempt, domain and recovery activation", () => {
  const { session, events } = ordinaryCase();
  const { spec } = session;
  const { message } = locate(events, "admit");
  for (const change of [
    { version: "synthetic-session-v0" },
    {
      binding: {
        ...spec.binding,
        implementation: {
          ...spec.binding.implementation,
          commit: "a".repeat(40),
        },
      },
    },
    { components: { ...spec.components, backend: digest("other") } },
    {
      binding: {
        ...spec.binding,
        run: { ...spec.binding.run, invocation: "replay" },
      },
    },
    { attempt: 2 },
    { host: "other" },
    { domain: "scanner" },
    { recovery: "other" },
    { supervisor: "other" },
    { material: "other" },
    {
      runtime: {
        ...spec.runtime,
        cache: { ...spec.runtime.cache, writerDomain: "other" },
      },
    },
  ]) {
    message.sessionDigest = digest({ ...spec, ...change });
    const result = replaySession(session, events, digest);
    assert.ok(result.errors.includes("identity"));
    assert.equal(result.admitted, false);
  }
});

test("a changed workload specification cannot use a reservation, even with a fresh digest", () => {
  const { session, events } = ordinaryCase();
  const spec = session.assignments[0]?.spec;
  assert.ok(spec);
  const { message } = locate(events, "prepare");
  for (const change of [
    { intent: "other" },
    { inputs: [] },
    { reservation: "other" },
    { deadline: 99 },
    { command: { ...spec.command, argv: ["other"] } },
    { command: { ...spec.command, cwd: "/" } },
    { command: { ...spec.command, environment: [] } },
    { limits: { ...spec.limits, tasks: 99 } },
  ] satisfies Partial<ExecutionSpec>[]) {
    message.specification = specificationId({ ...spec, ...change }, digest);
    const trace = replaySession(session, events, digest);
    assert.ok(trace.errors.includes("identity"));
    assert.equal(trace.workloads[0]?.released, false);
  }
});

test("held and release-time observations independently match the same exact protected boundary", () => {
  const { session, events } = ordinaryCase();
  const hold = locate(events, "held").message;
  const release = locate(events, "release").message;
  const good = hold.measured;
  for (const key of Object.keys(good)) {
    for (const stage of ["held", "release"]) {
      const changed = {
        ...good,
        [key]:
          typeof good[key as keyof typeof good] === "string"
            ? digest("substitution")
            : false,
      };
      hold.measured = stage === "held" ? changed : good;
      release.rechecked = stage === "release" ? changed : good;
      const trace = replaySession(session, events, digest);
      assert.ok(
        trace.errors.includes(stage === "held" ? "readiness" : "release"),
      );
      assert.equal(trace.workloads[0]?.released, false);
    }
  }
});

test("release is single-use, specific to a held selection and unavailable after withdrawal", () => {
  for (const mutation of [
    "cross",
    "duplicate",
    "withdraw",
    "no-selection",
    "other-session",
  ]) {
    const { events, session, result } = ordinaryCase();
    const { item, index, message } = locate(events, "release");
    const first = session.assignments[0];
    assert.ok(first);
    if (mutation === "cross")
      message.decision = locate(events, "release", 1).message.decision;
    if (mutation === "other-session")
      message.decision = locate(
        ordinaryCase({ seed: "elsewhere" }).events,
        "release",
      ).message.decision;
    if (mutation === "duplicate") events.splice(index, 0, item);
    if (mutation === "withdraw")
      events.splice(index, 0, {
        ...item,
        sender: session.peers.coordinator,
        message: { type: "withdraw", reservation: first.spec.reservation },
      });
    if (mutation === "no-selection")
      events.splice(locate(events, "select").index, 1);
    const { trace, decision } = result();
    assert.ok(trace.errors.includes("release"), mutation);
    assert.equal(trace.workloads[0]?.released, mutation === "duplicate");
    assert.equal(trace.workloads[0]?.exec, mutation === "duplicate");
    assert.equal(trace.workloads[0]?.reliable, false);
    assert.equal(decision, "blocked");
  }
});

test("unused work can withdraw, retire and return its slot without releasing", () => {
  const { session, events, worker, result } = ordinaryCase();
  const first = session.assignments[0];
  assert.ok(first);
  const { index, item } = locate(events, "select");
  events.splice(index, 4, {
    ...item,
    message: { type: "withdraw", reservation: first.spec.reservation },
  });
  worker.deliveries.shift();
  const { trace, decision } = result();
  assert.deepEqual(trace.errors, []);
  assert.equal(trace.workloads[0]?.released, false);
  assert.equal(trace.workloads[0]?.retirement, "confirmed");
  assert.equal(trace.workloads[1]?.reliable, true);
  assert.equal(trace.retainedBytes, 0);
  assert.equal(decision, "blocked");
});

test("missing or reordered stages, contradictory terminal events and replay after closure cannot pass", () => {
  for (const stage of [
    "arm",
    "admit",
    "prepare",
    "held",
    "select",
    "release",
    "exec",
    "complete",
    "retire",
    "close",
    "retired",
  ] as const) {
    const { session, events } = ordinaryCase();
    const { index, item } = locate(events, stage);
    const omitted = events.toSpliced(index, 1);
    const duplicate = events.toSpliced(index, 0, item);
    const previous = events[index - 1];
    const mutations = [omitted, duplicate];
    if (previous)
      mutations.push(
        events.toSpliced(
          index - 1,
          2,
          { ...item, at: previous.at },
          { ...previous, at: item.at },
        ),
      );
    for (const trace of mutations)
      assert.ok(replaySession(session, trace, digest).errors.length, stage);
  }
  const { events, result } = ordinaryCase();
  const { index, item, message } = locate(events, "complete");
  events.splice(index + 1, 0, {
    ...item,
    message: {
      ...message,
      facts: { ...message.facts, disposition: { kind: "signal", value: 9 } },
    },
  });
  const { trace, decision } = result();
  assert.equal(decision, "blocked");
  assert.deepEqual(trace.workloads[0]?.completion?.disposition, {
    kind: "exit",
    value: 0,
  });
});

test("deadline samples govern admission, release, draining and retirement without a scheduled timer", () => {
  for (const [phase, deadline] of [
    ["release", 30],
    ["complete", 50],
    ["close", 100],
    ["retired", 120],
  ] as const) {
    const { session, events } = ordinaryCase();
    const { index } = locate(events, phase);
    const delayed = (at: number) =>
      replaySession(
        session,
        events.map((e, i) => (i >= index ? { ...e, at } : e)),
        digest,
      );
    // The second reservation has its own deadline. Equality expires a lease.
    assert.deepEqual(delayed(deadline - 1).errors, [], phase);
    const trace = delayed(deadline);
    assert.ok(trace.errors.includes("deadline"));
    if (phase === "release") assert.equal(trace.workloads[0]?.released, false);
    if (phase === "complete") {
      assert.equal(trace.workloads[0]?.firstStop, "timeout");
      assert.equal(trace.workloads[0]?.completion?.disposition.kind, "exit");
    }
    if (phase === "retired") assert.ok(trace.retainedBytes > 0);
  }
  const { events, result } = ordinaryCase();
  const { index, item } = locate(events, "complete");
  events[index] = { ...item, at: 0 };
  assert.ok(result().trace.errors.includes("order"));
});

test("recovery readiness, verified installation and material protection precede admission", () => {
  const { events, session } = ordinaryCase();
  const arm = locate(events, "arm");
  const admit = locate(events, "admit");
  for (const mutation of [
    { index: arm.index, message: { ...arm.message, controlsHeld: false } },
    { index: admit.index, message: { ...admit.message, reverified: false } },
    {
      index: admit.index,
      message: { ...admit.message, installed: digest("mixed") },
    },
    { index: admit.index, message: { ...admit.message, sealed: "cache" } },
  ]) {
    const event = events[mutation.index];
    assert.ok(event);
    const trace = replaySession(
      session,
      events.with(mutation.index, { ...event, message: mutation.message }),
      digest,
    );
    assert.equal(trace.admitted, false);
    assert.ok(trace.errors.includes("identity"));
  }
});

test("withdrawal ends release authority while independent cleanup can outlive the lease", () => {
  for (const retry of [false, true]) {
    const { session, events, result, worker } = ordinaryCase();
    const first = session.assignments[0]?.spec;
    assert.ok(first);
    const { item, index } = locate(events, "select");
    const release = locate(events, "release").item;
    events.splice(index, 4, {
      ...item,
      message: { type: "withdraw", reservation: first.reservation },
    });
    worker.deliveries.shift();
    if (retry) events.splice(index + 1, 0, release);
    for (const [i, event] of events.entries())
      if (i > index) events[i] = { ...event, at: first.expires + 1 };
    const { trace, decision } = result();
    const [withdrawn, following] = trace.workloads;
    assert.ok(withdrawn?.withdrawn);
    assert.equal(withdrawn.released, false);
    assert.equal(withdrawn.firstStop, null);
    assert.equal(withdrawn.retirement, "confirmed");
    assert.equal(withdrawn.reservedBytes, 0);
    assert.equal(trace.errors.includes("deadline"), false);
    if (retry) assert.ok(trace.errors.includes("release"));
    else assert.deepEqual(trace.errors, []);
    assert.equal(following?.reliable, !retry);
    assert.equal(trace.retainedBytes, 0);
    assert.equal(decision, "blocked");
  }
});

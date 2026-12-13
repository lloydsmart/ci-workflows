import assert from "node:assert/strict";
import { planDigest as digest } from "../../../src/adapters/plan-digest.ts";
import {
  evaluateModel,
  type Channel,
  type PlannerDelivery,
} from "../../../src/core/experimental/handoff.ts";
import type { ModelEvent } from "../../../src/core/experimental/events.ts";
import {
  boundary,
  releaseId,
  units,
  type Completion,
} from "../../../src/core/experimental/observations.ts";
import {
  selectionId,
  specificationId,
  type ModelSession,
} from "../../../src/core/experimental/specification.ts";
import { successfulWork } from "../../results-fixture.ts";
import { attempt } from "./attempt.ts";

export function trace(session: ModelSession): Channel {
  const { spec, peers } = session;
  const events: ModelEvent[] = [];
  const deliveries: Channel["deliveries"] = [];
  let workload: string | null = null;
  function add(sender: object, message: ModelEvent["message"]) {
    events.push({
      at: events.length + 1,
      sender,
      session: spec.id,
      workload,
      message,
    });
  }
  add(peers.recovery, {
    type: "arm",
    original: spec.original,
    recovery: spec.recovery,
    deadline: spec.recoveryDeadline,
    controlsHeld: true,
  });
  add(peers.supervisor, {
    type: "admit",
    sessionDigest: digest(spec),
    installed: digest(spec.components),
    host: spec.host,
    reverified: true,
    sealed: spec.material,
  });
  for (const assignment of session.assignments) {
    const leaf = assignment.spec;
    workload = leaf.workload;
    const measured = boundary(leaf, digest);
    const decision = releaseId(assignment, digest);
    const image = spec.runtime.files[leaf.command.executable];
    assert.ok(image);
    add(peers.coordinator, {
      type: "prepare",
      specification: specificationId(leaf, digest),
    });
    add(peers.supervisor, { type: "held", measured });
    add(peers.coordinator, {
      type: "select",
      selection: selectionId(assignment, digest),
    });
    add(peers.supervisor, {
      type: "release",
      decision,
      rechecked: boundary(leaf, digest),
    });
    add(peers.supervisor, { type: "exec", decision, image: image.sha256 });
    const facts: Completion = {
      disposition: { kind: "exit", value: 0 },
      stop: null,
      descendants: false,
      stdout: { bytes: 4, eof: true },
      stderr: { bytes: 1, eof: true },
      usage: {
        cpuMs: 20,
        memoryBytes: 8192,
        swapBytes: 0,
        tasks: 2,
        scratchBytes: 512,
        scratchInodes: 2,
        limitHit: false,
      },
      consumed: units(leaf, digest),
    };
    add(peers.supervisor, { type: "complete", decision, facts });
    deliveries.push({
      source: peers.coordinator,
      workload,
      decision,
      processed: units(leaf, digest),
      report: successfulWork(assignment.work).delivery.report,
    });
    add(peers.recovery, {
      type: "retire",
      original: measured.original,
      empty: true,
      removed: true,
      scratchCleared: true,
    });
  }
  workload = null;
  add(peers.recovery, { type: "close" });
  add(peers.recovery, {
    type: "retired",
    original: spec.original,
    material: spec.material,
    empty: true,
    removed: true,
    disposed: true,
  });
  return {
    events,
    deliveries,
    job: {
      source: peers.host,
      id: spec.job,
      attempt: spec.attempt,
      status: "success",
    },
  };
}

export function scenario(options: Parameters<typeof attempt>[0] = {}) {
  const context = attempt(options);
  const { planner, outcome } = context;
  const planning: PlannerDelivery = {
    source: planner.source,
    outcome,
    job: {
      id: planner.job,
      source: planner.host,
      attempt: planner.attempt,
      status: outcome?.status === "planned" ? "success" : "failure",
    },
  };
  const channels = new Map(
    [context.scanner, ...context.ordinary].map((s) => [s, trace(s)]),
  );
  function channel(s: ModelSession) {
    const value = channels.get(s);
    assert.ok(value);
    return value;
  }
  return {
    context,
    planning,
    channels,
    channel,
    scan: channel(context.scanner),
    evaluate: () => evaluateModel(context, planning, channels, digest),
  };
}

export function ordinaryCase(options: Parameters<typeof attempt>[0] = {}) {
  const test = scenario(options);
  const [session] = test.context.ordinary;
  assert.ok(session);
  const channel = test.channel(session);
  const { events } = channel;
  const fault = (before: number, message: ModelEvent["message"]) => {
    const next = events[before];
    assert.ok(next);
    events.splice(before, 0, {
      ...next,
      workload: null,
      sender: session.peers.host,
      message,
    });
  };
  function result() {
    const { diagnostics, ordinary, decision } = test.evaluate();
    const [trace] = ordinary;
    assert.ok(trace);
    return { diagnostics, trace, decision };
  }
  return { ...test, session, worker: channel, events, fault, result };
}

type Message = ModelEvent["message"];
export function locate<K extends Message["type"]>(
  events: ModelEvent[],
  type: K,
  ordinal = 0,
) {
  const item = events.filter((event) => event.message.type === type)[ordinal];
  assert.ok(item);
  const index = events.indexOf(item);
  return {
    index,
    item,
    message: item.message as Extract<Message, { type: K }>,
  };
}

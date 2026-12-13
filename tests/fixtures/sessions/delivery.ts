// Synthetic receiver. Identity references stand for independently established
// channels. No field in a decoded worker report can supply one of them.
import { planDigest as digest } from "../../../src/adapters/plan-digest.ts";
import {
  selectionId,
  type ModelSession,
} from "../../../src/core/experimental/specification.ts";
import {
  evaluateModel,
  type Channel,
} from "../../../src/core/experimental/handoff.ts";
import type { ModelAttempt } from "../../../src/core/experimental/expectations.ts";
import {
  boundedArray,
  evidenceRecord,
} from "../../../src/core/results/evidence-schema.ts";
import type { PlanningOutcome } from "../../../src/core/planning/index.ts";
import { scenario } from "./trace.ts";
import { selectWorkers } from "./readiness.ts";
import type { SelectionWindow } from "../../../src/core/experimental/lifecycle.ts";

type Route = {
  job: string;
  host: object;
  publisher: object;
  assignment: string;
  attempt: number;
};

function routes(context: ModelAttempt) {
  const { planner, invocation } = context;
  return {
    planner: {
      ...planner,
      publisher: planner.source,
      assignment: digest(["plan", invocation.binding]),
    },
    worker: (s: ModelSession): Route => ({
      job: s.spec.job,
      host: s.peers.host,
      publisher: s.peers.coordinator,
      assignment: digest(s.assignments.map((a) => selectionId(a, digest))),
      attempt: s.spec.attempt,
    }),
  };
}

type Evidence = Pick<Channel, "events" | "deliveries">;
type Status = Channel["job"];

// A fixed direct dependency, a protected publication and the service's
// status observation are separate inputs. In particular, 'publisher' on
// the publication models the actual upload return, never REST metadata.
function publish<T>(route: Route, job: Status, body: T, ordinal: number) {
  const check = 100 * route.attempt + ordinal;
  const id = 2000 + check;
  return {
    status: { ...job, restId: 1000 + check, check },
    edge: {
      source: route.publisher,
      check,
      result: job.status,
      attempt: route.attempt,
      job: route.job,
      assignment: route.assignment,
      reference: { id, digest: digest(body) },
    },
    publication: { publisher: route.publisher, check, id, body },
  };
}
type Slot<T> = ReturnType<typeof publish<T>>;

export function hosted(options: Parameters<typeof scenario>[0] = {}) {
  const { context, planning, channel, channels } = scenario(options);
  const windows = selectWorkers(context, channels, "defer", 0);
  const route = routes(context);
  function worker(s: ModelSession, ordinal: number) {
    const { job, events, deliveries } = channel(s);
    return publish(route.worker(s), job, { events, deliveries }, ordinal);
  }
  const input = {
    planner: publish(route.planner, planning.job, planning.outcome, 1),
    scanner: worker(context.scanner, 2),
    workers: context.ordinary.map((s, i) => worker(s, 3 + i)),
  };
  return {
    context,
    input,
    windows,
    evaluate: () => receive(context, input, windows),
  };
}

interface Inputs {
  planner: Slot<PlanningOutcome | null> | null;
  scanner: Slot<Evidence> | null;
  workers: Slot<Evidence>[];
}

function positive(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

export function receive(
  context: ModelAttempt,
  input: Inputs,
  windows: ReadonlyMap<ModelSession, SelectionWindow>,
) {
  const route = routes(context);
  const checks = new Set<number>();
  const jobs = new Set<number>();
  const references = new Set<number>();
  const errors = new Set<
    "status" | "origin" | "reference" | "assignment" | "inventory"
  >();
  function read<T>(expected: Route, slot: Slot<T> | null | undefined) {
    if (!slot) {
      errors.add("inventory");
      return null;
    }
    try {
      const { status, edge, publication } = slot;
      const { restId, check, ...job } = status;
      if (
        job.source !== expected.host ||
        job.id !== expected.job ||
        job.attempt !== expected.attempt ||
        !positive(check) ||
        !positive(restId) ||
        checks.has(check) ||
        jobs.has(restId) ||
        !["success", "failure", "cancelled", "skipped"].includes(job.status) ||
        edge.result !== job.status ||
        edge.check !== check
      ) {
        errors.add("status");
        return null;
      }
      checks.add(check);
      jobs.add(restId);
      if (
        edge.source !== expected.publisher ||
        edge.job !== expected.job ||
        edge.attempt !== expected.attempt ||
        publication.publisher !== expected.publisher ||
        publication.check !== check
      ) {
        errors.add("origin");
        return null;
      }
      if (edge.assignment !== expected.assignment) {
        errors.add("assignment");
        return null;
      }
      const { id, body } = publication;
      if (
        !positive(id) ||
        references.has(id) ||
        edge.reference.id !== id ||
        edge.reference.digest !== digest(body)
      ) {
        errors.add("reference");
        return null;
      }
      references.add(id);
      return { job, body };
    } catch {
      errors.add("reference");
      return null;
    }
  }

  const channels = new Map<ModelSession, Channel>();
  function accept(s: ModelSession, slot: Slot<Evidence> | null | undefined) {
    const packet = read(route.worker(s), slot);
    if (!packet) return;
    try {
      evidenceRecord(packet.body, ["events", "deliveries"]);
      const { events, deliveries } = packet.body;
      channels.set(s, { events, deliveries, job: packet.job });
    } catch {
      errors.add("reference");
    }
  }

  // Reserve the scanner's input independently, even on ordinary overflow.
  accept(context.scanner, input.scanner);
  const planning = read(route.planner, input.planner);
  try {
    boundedArray(input.workers, 2);
    if (input.workers.length !== context.ordinary.length)
      errors.add("inventory");
    for (const [i, session] of context.ordinary.entries())
      accept(session, input.workers[i]);
  } catch {
    errors.add("inventory");
  }
  const { decision, ...observations } = evaluateModel(
    context,
    {
      source: context.planner.source,
      outcome: planning?.body ?? null,
      job: planning?.job ?? {
        id: "",
        source: {},
        status: "skipped",
        attempt: 0,
      },
    },
    channels,
    digest,
    windows,
  );
  return Object.freeze({
    ...observations,
    transportErrors: Object.freeze([...errors]),
    decision: errors.size ? ("blocked" as const) : decision,
  });
}

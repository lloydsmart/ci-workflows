// Synthetic dispatch barrier for the B.1 static jobs. One shared model clock.
// No planning, acquisition, queue, live worker or launch interface.
import { planDigest as digest } from "../../../src/adapters/plan-digest.ts";
import {
  checkAssignments,
  type ModelAttempt,
} from "../../../src/core/experimental/expectations.ts";
import type { Channel } from "../../../src/core/experimental/handoff.ts";
import {
  replaySession,
  type SelectionWindow,
} from "../../../src/core/experimental/lifecycle.ts";
import type { ModelSession } from "../../../src/core/experimental/specification.ts";
import { boundedArray } from "../../../src/core/results/evidence-schema.ts";

type Strategy = "commit" | "reserve" | "defer";

// The supervisor commits to the proposed controls for this exact worker
// and ordered projection. It cannot predict or issue a final plan ID.
export function commitment(session: ModelSession, at: number, expires: number) {
  return {
    sender: session.peers.supervisor,
    projection: digest(session.assignments.map((a) => a.spec)),
    at,
    expires,
  };
}

type Offer = ReturnType<typeof commitment>;

function available(
  session: ModelSession,
  events: Channel["events"],
  strategy: Strategy,
  now: number,
  offer: Offer | undefined,
) {
  // Only observations already received at selection can justify it.
  try {
    boundedArray(events, 64);
  } catch {
    return false;
  }
  const prefix = events.filter((e) => e.at <= now);
  if (strategy === "defer") return prefix.length === 0 && !offer;
  const required =
    strategy === "commit"
      ? ["arm", "admit"]
      : ["arm", "admit", "prepare", "held"];
  if (
    prefix.length !== required.length ||
    !required.every((type, i) => prefix[i]?.message.type === type)
  )
    return false;
  // This prefix is deliberately unfinished. Inspect admission and the
  // actual held phase only. Retirement is judged on the complete trace.
  const state = replaySession(session, prefix, digest);
  if (!state.admitted || now >= session.spec.deadline) return false;
  if (strategy === "reserve") {
    const [leaf] = session.assignments;
    return (
      !offer &&
      session.assignments.length === 1 &&
      leaf !== undefined &&
      state.workloads[0]?.phase === "held" &&
      now < leaf.spec.expires
    );
  }
  const admitted = prefix.at(-1);
  return (
    !!offer &&
    !!admitted &&
    offer.sender === session.peers.supervisor &&
    offer.projection ===
      commitment(session, offer.at, offer.expires).projection &&
    Number.isSafeInteger(offer.at) &&
    Number.isSafeInteger(offer.expires) &&
    admitted.at <= offer.at &&
    offer.at <= now &&
    now < offer.expires &&
    offer.expires <= session.spec.deadline
  );
}

export function selectWorkers(
  attempt: ModelAttempt,
  channels: ReadonlyMap<ModelSession, Channel>,
  strategy: Strategy,
  now: number,
  offers: ReadonlyMap<ModelSession, Offer> = new Map(),
) {
  const checked = checkAssignments(attempt, digest);
  const sessions = attempt.ordinary;
  const selected =
    checked.planner &&
    checked.ordinary &&
    sessions.length > 0 &&
    Number.isSafeInteger(now) &&
    now >= 0 &&
    offers.size === (strategy === "commit" ? sessions.length : 0) &&
    sessions.every((s) =>
      available(s, channels.get(s)?.events ?? [], strategy, now, offers.get(s)),
    );
  // A worker acknowledges this selection at B.1's per-leaf select.
  // A replacement session, even with identical labels, has no window.
  const windows = new Map<ModelSession, SelectionWindow>();
  if (selected)
    for (const s of sessions)
      windows.set(s, {
        from: now,
        until: offers.get(s)?.expires ?? s.spec.deadline,
      });
  return windows;
}

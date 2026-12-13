import type { boundary, Completion } from "./observations.ts";
import type { ModelSession } from "./specification.ts";

export type Loss =
  | "coordinator"
  | "supervisor"
  | "recovery"
  | "material"
  | "containment";
export type Refusal =
  | Loss
  | "producer"
  | "identity"
  | "order"
  | "capacity"
  | "deadline"
  | "cancelled"
  | "readiness"
  | "selection"
  | "release"
  | "completion"
  | "workload-retirement"
  | "session-retirement"
  | "invalid-record";

export type Message =
  | {
      type: "arm";
      original: string;
      recovery: string;
      deadline: number;
      controlsHeld: boolean;
    }
  | {
      type: "admit";
      sessionDigest: string;
      installed: string;
      host: string;
      reverified: boolean;
      sealed: string;
    }
  | { type: "prepare"; specification: string }
  | { type: "held"; measured: ReturnType<typeof boundary> }
  | { type: "select"; selection: string }
  | {
      type: "release";
      decision: string;
      rechecked: ReturnType<typeof boundary>;
    }
  | { type: "exec"; decision: string; image: string }
  | { type: "complete"; decision: string; facts: Completion }
  | { type: "withdraw"; reservation: string }
  | {
      type: "retire";
      original: string;
      empty: boolean;
      removed: boolean;
      scratchCleared: boolean;
    }
  | { type: "close" }
  | {
      type: "retired";
      original: string;
      material: string;
      empty: boolean;
      removed: boolean;
      disposed: boolean;
    }
  | { type: "cancel" }
  | { type: "loss"; component: Loss };

export const issuer = {
  arm: "recovery",
  admit: "supervisor",
  prepare: "coordinator",
  held: "supervisor",
  select: "coordinator",
  release: "supervisor",
  exec: "supervisor",
  complete: "supervisor",
  withdraw: "coordinator",
  retire: "recovery",
  close: "recovery",
  retired: "recovery",
  cancel: "host",
  loss: "host",
} as const satisfies Record<Message["type"], keyof ModelSession["peers"]>;

export interface ModelEvent {
  // Receiver-established channel and sample of its monotonic clock.
  readonly sender: object;
  readonly at: number;
  readonly session: string;
  readonly workload: string | null;
  readonly message: Message;
}

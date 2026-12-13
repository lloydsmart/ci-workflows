import assert from "node:assert/strict";
import {
  captureBytes,
  runtimeBytes,
} from "../../../src/core/experimental/specification.ts";
import { locate, ordinaryCase } from "./trace.ts";

// Count only complete reconciled runs. The failure trial uses the same
// assignments and loses the first ordinary session immediately before close.
export function costs(separate: boolean) {
  const run = ordinaryCase({ separate });
  const { context, evaluate, fault, events } = run;
  const { diagnostics, decision, ordinary, scanner } = evaluate();
  assert.equal(decision, "passed");
  const sessions = [...context.ordinary, context.scanner];
  assert.ok(scanner);
  const traces = [...ordinary, scanner];
  const work = traces.flatMap((trace) => trace.workloads);
  const specs = sessions.flatMap((s) => s.assignments.map((a) => a.spec));
  const inputBytes = specs
    .flatMap((s) => s.inputs)
    .reduce((n, i) => n + i.bytes, 0);
  const runtimeTransfer = sessions.reduce(
    (n, s) => n + runtimeBytes(s.spec),
    0,
  );
  fault(locate(events, "close").index, { type: "loss", component: "material" });
  const failed = evaluate();
  assert.equal(failed.decision, "blocked");
  assert.equal(failed.diagnostics.scanner.outcome, "passed");
  return {
    plan: diagnostics.planning.planId,
    scanner: diagnostics.scanner.id,
    sessions: traces.filter((t) => t.admitted).length,
    holders: traces.filter((t) => t.armed).length,
    workloads: work.length,
    preparations: [...run.channels.values()]
      .flatMap((c) => c.events)
      .filter((e) => e.message.type === "prepare").length,
    releases: work.filter((w) => w.released).length,
    completions: work.filter((w) => w.completion).length,
    workloadRetirements: work.filter((w) => w.retirement === "confirmed")
      .length,
    sessionRetirements: traces.filter((t) => t.retired).length,
    exchanges: traces.reduce((n, t) => n + t.exchanges, 0),
    cpuReserved: traces.reduce((n, t) => n + t.cpuReserved, 0),
    peakLeafBytes: Math.max(...traces.map((t) => t.peakBytes)),
    capturePerWorkload: Math.max(...specs.map(captureBytes)),
    sessionBytes: sessions.reduce(
      (n, s) =>
        n + s.spec.capacity.workingBytes + s.spec.capacity.recoveryBytes,
      0,
    ),
    retainedCharges: traces.reduce((n, t) => n + t.retainedBytes, 0),
    runtimeTransfer,
    projectedCopy: runtimeTransfer + inputBytes,
    invalidated: failed.ordinary
      .flatMap((s) => s.workloads)
      .filter((w) => w.completion && !w.reliable).length,
  };
}

// Optional descriptive timing, with alternate order. No timing assertion.
if (import.meta.main) {
  const runs = [ordinaryCase({ separate: true }), ordinaryCase()];
  const samples = runs.map(() => [] as number[]);
  for (let round = 0; round < 60; round++) {
    for (const index of round % 2 ? [1, 0] : [0, 1]) {
      const run = runs[index];
      assert.ok(run);
      const start = performance.now();
      const { decision } = run.evaluate();
      const elapsed = performance.now() - start;
      assert.equal(decision, "passed");
      if (round >= 10) samples[index]?.push(elapsed);
    }
  }
  for (const [index, times] of samples.entries()) {
    times.sort((a, b) => a - b);
    console.log({
      layout: index === 0 ? "separate" : "serial",
      ...costs(index === 0),
      samples: times.length,
      minMs: times[0],
      medianMs: (Number(times[24]) + Number(times[25])) / 2,
      maxMs: times.at(-1),
    });
  }
}

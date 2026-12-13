import assert from "node:assert/strict";
import test from "node:test";
import { costs } from "./fixtures/sessions/cost.ts";

test("serial reuse saves one setup and retirement with identical work, but doubles exposure to a material fault", () => {
  const separate = costs(true);
  const serial = costs(false);
  assert.ok(serial.plan && serial.scanner);
  const common = {
    plan: serial.plan,
    scanner: serial.scanner,
    workloads: 3,
    preparations: 3,
    releases: 3,
    completions: 3,
    workloadRetirements: 3,
    cpuReserved: 300,
    peakLeafBytes: 16648,
    capturePerWorkload: 256,
    retainedCharges: 0,
  };
  assert.deepEqual(separate, {
    ...common,
    sessions: 3,
    holders: 3,
    sessionRetirements: 3,
    exchanges: 33,
    sessionBytes: 110592,
    runtimeTransfer: 16384,
    projectedCopy: 16400,
    invalidated: 1,
  });
  assert.deepEqual(serial, {
    ...common,
    sessions: 2,
    holders: 2,
    sessionRetirements: 2,
    exchanges: 29,
    sessionBytes: 73728,
    runtimeTransfer: 12288,
    projectedCopy: 12304,
    invalidated: 2,
  });
});

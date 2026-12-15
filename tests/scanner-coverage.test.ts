import assert from "node:assert/strict";
import test from "node:test";
import { planDigest as digest } from "../src/adapters/plan-digest.ts";
import {
  reconcileScanner,
  type ScannerTrial,
} from "../src/core/experimental/scanner-coverage.ts";
import { buildValidationPlan } from "../src/core/planning/index.ts";
import { scannerWorkExpectation } from "../src/core/results/evidence.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import {
  establishInvocation,
  expectPlanningOutcome,
} from "../src/core/results/planning.ts";
import {
  directory,
  file,
  fragment,
  inventory,
  merge,
  observed,
  pair,
  sha,
  trace,
  trial,
} from "./fixtures/scanner-coverage.ts";
import { emptyComparison, platform } from "./planning-fixture.ts";
import { successfulWork } from "./results-fixture.ts";

type Trace = ReturnType<typeof trace>;
type Result = ReturnType<Trace["check"]>;
type Reason = NonNullable<Result["worker"]>["reason"];
type Side = "worker" | "host";

function rejected(
  result: Result,
  side: Side,
  reason: Reason,
  ordinal: number | null,
) {
  assert.equal(result.outcome, "error");
  assert.deepEqual(result[side], { ordinal, reason });
  assert.equal(result[side === "worker" ? "host" : "worker"], null);
}

test("distinct equal-length inputs are both required, even if the channels agree", () => {
  const { check, worker, host } = pair();
  assert.deepEqual(check(), {
    worker: null,
    host: null,
    conflict: false,
    observedFindings: 0,
    matches: [],
    outcome: "passed",
  });
  // Both observers saw aa twice. Even the second path and ordinal are correct.
  const wrong = observed(worker.binding, 1, { path: "b", raw: "aa" });
  worker.rows[1] = wrong.worker;
  host.rows[1] = wrong.host;
  const result = check();
  assert.deepEqual(result.worker, { ordinal: 1, reason: "processing" });
  assert.deepEqual(result.host, { ordinal: 1, reason: "presentation" });
  assert.equal(result.outcome, "error");
});

for (const side of ["worker", "host"] as const) {
  const mismatch = side === "worker" ? "processing" : "presentation";
  function replace(t: Trace, value: unknown) {
    return side === "worker"
      ? t.check(value, t.host)
      : t.check(t.worker, value);
  }
  test(`${side} must supply exactly one ordered sequence and a matching terminal`, () => {
    const t = pair();
    const channel = t[side];
    const [a, b] = channel.rows;
    function rows(items: unknown[]) {
      return replace(t, {
        ...channel,
        rows: items,
        end: { ...channel.end, units: items.length },
      });
    }
    rejected(rows([a]), side, "missing-unit", 1);
    rejected(rows([b]), side, mismatch, 0);
    rejected(rows([a, a]), side, mismatch, 1);
    rejected(rows([b, a]), side, mismatch, 0);
    rejected(rows([a, b, b]), side, "extra-unit", 2);
    rejected(replace(t, null), side, "missing-channel", null);
    rejected(replace(t, { ...channel, source: {} }), side, "binding", null);
    rejected(
      replace(t, { ...channel, binding: "previous" }),
      side,
      "binding",
      null,
    );
    rejected(replace(t, { ...channel, end: null }), side, "terminal", null);
    for (const change of [{ units: 1 }, { binding: "previous" }])
      rejected(
        replace(t, { ...channel, end: { ...channel.end, ...change } }),
        side,
        "terminal",
        null,
      );
  });

  test(`${side} cannot reuse a row under a fresh envelope`, () => {
    const t = pair();
    const stale = observed(
      digest([
        "synthetic-scanner-v1",
        { ...t.expected, release: "old-release" },
      ]),
      0,
      { path: "a", raw: "aa" },
    );
    rejected(
      replace(t, { ...t[side], rows: [stale[side], t[side].rows[1]] }),
      side,
      mismatch,
      0,
    );
  });

  test(`${side} preserves hunk boundaries, empty edges and repeated parent contributions`, () => {
    const t = merge();
    const channel = t[side];
    const good = t.check();
    assert.equal(good.outcome, "failed");
    assert.equal(good.observedFindings, 2);
    assert.deepEqual(good.matches, [
      { ordinal: 4, count: 1 },
      { ordinal: 5, count: 1 },
    ]);
    assert.equal(good.worker, null);
    assert.equal(good.host, null);
    const rows: unknown[] = [...channel.rows];
    const check = (items: unknown[]) => replace(t, { ...channel, rows: items });
    const changed = (i: number, sample: Parameters<typeof observed>[2]) =>
      check(rows.with(i, observed(channel.binding, i, sample)[side]));
    rejected(
      changed(1, { edge: 1, line: 3, path: "a", raw: "x\r\n" }),
      side,
      mismatch,
      1,
    );
    rejected(
      changed(1, { edge: 1, line: 2, path: "a", raw: "x\r\ny" }),
      side,
      mismatch,
      1,
    );
    rejected(check(rows.toSpliced(3, 1)), side, mismatch, 3);
    const joined = observed(channel.binding, 1, {
      path: "a",
      edge: 1,
      line: 2,
      raw: "x\r\ny",
    });
    rejected(check(rows.toSpliced(1, 2, joined[side])), side, mismatch, 1);
    rejected(check(rows.toSpliced(5, 1)), side, "missing-unit", 5);
    rejected(
      changed(5, { edge: 3, line: 1, path: "key.pfx", raw: "z", findings: 1 }),
      side,
      mismatch,
      5,
    );
  });

  test(`${side} rejects malformed and unbounded evidence without invoking getters`, () => {
    const t = pair();
    let called = false;
    const channel = t[side];
    const hidden = Object.defineProperty(
      { ...channel.rows[0] },
      side === "host" ? "presented" : "processed",
      {
        enumerable: true,
        get() {
          called = true;
          return "private";
        },
      },
    );
    for (const rows of [Array(65).fill(null), new Array(2), { length: 2 }])
      rejected(replace(t, { ...channel, rows }), side, "malformed", null);
    for (const row of [hidden, { ...channel.rows[0], extra: "private" }]) {
      const result = replace(t, { ...channel, rows: [row, channel.rows[1]] });
      rejected(result, side, "malformed", 0);
      assert.ok(!JSON.stringify(result).includes("private"));
    }
    assert.equal(called, false);
  });
}

test("unverified worker exclusions and unaccounted clean exits cannot grant credit", () => {
  const { check, worker, host } = pair();
  const [first] = worker.rows;
  assert.ok(first);
  for (const state of ["trusted-exclusion", "verified-empty", "unrecognised"]) {
    first.state = state;
    rejected(check(), "worker", "processing", 0);
  }
  first.state = "processed";
  const truncated = check(
    { ...worker, rows: [], end: { ...worker.end, units: 0 } },
    { ...host, rows: [], end: { ...host.end, units: 0 } },
  );
  assert.equal(truncated.outcome, "error");
  assert.equal(truncated.worker?.ordinal, 0);
  assert.equal(truncated.host?.ordinal, 0);
});

test("a release binds scope independently of either channel", () => {
  const { worker, host, check, expected } = pair();
  const changes: Partial<ScannerTrial>[] = [
    { repository: "other/sample" },
    { tested: "other" },
    { attempt: "fixture/42/2" },
    { mode: "staged" },
    { tool: digest("other") },
    { runtime: digest("other") },
    { policy: digest("other") },
    { release: "second" },
    { inventory: digest("other") },
    { operands: expected.operands.toReversed() },
    {
      operands: expected.operands.map((input) => ({
        ...input,
        mode: "100755",
      })),
    },
  ];
  for (const change of changes) {
    const result = check(worker, host, { ...expected, ...change });
    assert.equal(result.outcome, "error");
    assert.equal(result.worker?.reason, "binding");
    assert.equal(result.host?.reason, "binding");
    assert.equal(result.observedFindings, 0);
  }
  const t = merge();
  for (const change of [
    { updates: inventory.updates.filter((update) => update[2] !== null) },
    { refs: inventory.refs.slice(0, 1) },
    { edges: inventory.edges.slice(1) },
  ]) {
    const result = t.check(t.worker, t.host, {
      ...t.expected,
      inventory: digest({ ...inventory, ...change }),
    });
    assert.equal(result.outcome, "error");
    assert.equal(result.observedFindings, 0);
  }
});

test("path-only finding survives identical content and is distinct from incomplete coverage", () => {
  const t = trace(
    trial([file("a", 1, sha("x")), file("a.pfx", 1, sha("x"))], {
      mode: "staged",
    }),
    [
      { path: "a", raw: "x" },
      { path: "a.pfx", raw: "x", findings: 1 },
    ],
    1,
  );
  assert.equal(t.check().outcome, "failed");
  assert.equal(t.check().observedFindings, 1);
  assert.deepEqual(t.check().matches, [{ ordinal: 1, count: 1 }]);
  t.worker.rows[1] = observed(t.worker.binding, 1, {
    path: "a",
    raw: "x",
  }).worker;
  rejected(t.check(), "worker", "processing", 1);
});

test("host must attest presentation, consumption, native completion and retirement separately", () => {
  const { check, worker, host } = pair();
  const [first, second] = host.rows;
  assert.ok(first && second);
  for (const change of [
    { consumed: second.consumed },
    { witness: "short-read" },
  ])
    rejected(
      check(worker, { ...host, rows: [{ ...first, ...change }, second] }),
      "host",
      "consumption",
      0,
    );
  for (const change of [{ exit: 2 }, { stopped: true }, { retired: false }])
    rejected(
      check(worker, { ...host, end: { ...host.end, ...change } }),
      "host",
      "retired" in change ? "retirement" : "execution",
      null,
    );
  host.end.exit = 1;
  assert.ok(check().conflict);
  assert.equal(check().outcome, "error");
  const t = merge();
  t.host.end.exit = 0;
  assert.ok(t.check().conflict);
  assert.equal(t.check().outcome, "error");
});

test("a zero-length source and an empty inventory require different witnesses", () => {
  for (const empty of [false, true]) {
    const t = trace(trial([empty ? directory() : file("zero", 0, sha(""))]), [
      { path: empty ? "." : "zero", raw: "", directory: empty },
    ]);
    assert.equal(t.check().outcome, "passed");
    const [host] = t.host.rows;
    const [row] = t.worker.rows;
    assert.ok(host && row);
    host.witness = empty ? "verified-size" : "directory-eof";
    rejected(t.check(), "host", "consumption", 0);
    host.witness = empty ? "directory-eof" : "verified-size";
    row.state = "processed";
    rejected(t.check(), "worker", "processing", 0);
    t.worker.rows = [];
    rejected(t.check(), "worker", "missing-unit", 0);
  }
});

test("a worker cannot override an unsupported empty PKCS #12 file or a trusted exclusion", () => {
  for (const eligibility of ["unsupported", "trusted-exclusion"] as const) {
    const path = eligibility === "unsupported" ? "empty.pfx" : "omitted";
    const t = trace(trial([{ ...file(path, 0, sha("")), eligibility }]), [
      { path, raw: "", eligibility },
    ]);
    rejected(t.check(), "worker", eligibility, 0);
  }
});

test("a later skip or lost terminal cannot erase an earlier attributable finding", () => {
  for (const state of [
    "upstream-skip",
    "unknown-skip",
    "incomplete",
    "unsupported",
  ] as const) {
    const t = trace(
      trial([file("a.pfx", 1, sha("z")), file("go.sum", 1, sha("x"))]),
      [
        { path: "a.pfx", raw: "z", findings: 1 },
        { path: "go.sum", raw: "x", state },
      ],
      1,
    );
    const result = t.check();
    rejected(
      result,
      "worker",
      state === "unknown-skip" ? "incomplete" : state,
      1,
    );
    assert.equal(result.observedFindings, 1);
  }
  const { check, worker } = merge();
  const partial = check({ ...worker, end: null });
  rejected(partial, "worker", "terminal", null);
  assert.equal(partial.observedFindings, 2);
});

test("bounded findings, independent peers and a non-vacuous expectation are mandatory", () => {
  const { check, worker, host, expected, peers } = pair();
  const [first] = worker.rows;
  assert.ok(first);
  for (const findings of [-1, -0, 0.5, 257, Number.NaN]) {
    first.findings = findings;
    rejected(check(), "worker", "malformed", 0);
  }
  const [, second] = worker.rows;
  assert.ok(second);
  first.findings = 256;
  second.findings = 1;
  rejected(check(), "worker", "malformed", 1);
  second.findings = 0;
  first.findings = 1;
  rejected(check(), "worker", "terminal", null);
  assert.throws(() =>
    reconcileScanner(
      expected,
      { ...peers, host: peers.worker },
      worker,
      host,
      digest,
    ),
  );
  for (const operands of [[], Array(65).fill(expected.operands[0])])
    assert.throws(() => check(worker, host, { ...expected, operands }));
});

// Test-only hand-off for a root and a genuinely empty comparison.
// Let the existing v1 aggregate, including its planner selection, decide.
test("an independently reconciled scan survives loss of the planner but the aggregate blocks", () => {
  const { run, inputs } = emptyComparison({ "a.md": "x" });
  const [edge] = inputs.impact.selection.comparisons;
  assert.ok(edge);
  const t = trial([fragment(0, 1, "a.md", 1, sha("x")), directory(1)], {
    repository: run.repository,
    attempt: run.invocation,
    tested: digest(run.candidate),
    mode: "full-history",
    inventory: digest({
      refs: [["refs/heads/main", edge.after]],
      tested: edge.after,
      updates: [],
      edges: [
        [null, edge.before],
        [edge.before, edge.after],
      ],
    }),
  });
  const manifest = digest([t.inventory, t.operands]);
  for (const missing of [false, true]) {
    for (const [control, expected] of [
      ["clean", "passed"],
      ["finding", "failed"],
      ["worker-gap", "missing"],
      ["host-gap", "missing"],
    ] as const) {
      const independent = establishInvocation(
        run,
        platform,
        t.policy,
        digest,
        manifest,
      );
      const findings = control === "finding" ? 1 : 0;
      const traceData = trace(
        t,
        [
          { path: "a.md", raw: "x", edge: 0, line: 1, findings },
          { path: ".", raw: "", edge: 1, directory: true },
        ],
        findings,
      );
      if (control === "worker-gap") traceData.worker.rows.pop();
      if (control === "host-gap") traceData.host.rows.pop();
      const scan = traceData.check();
      assert.equal(scan.outcome, expected === "missing" ? "error" : expected);
      const plan = missing
        ? null
        : buildValidationPlan(run, platform, inputs, digest);
      const invocation = plan
        ? expectPlanningOutcome(independent, plan)
        : independent;
      const work = scannerWorkExpectation(
        independent.scanner.id,
        t.mode,
        t.policy,
        digest,
        manifest,
      );
      const { delivery, host } = successfulWork(work);
      assert.ok(delivery.report.completion === "completed");
      const report = {
        ...delivery.report,
        findings: Array.from({ length: scan.observedFindings }, () => ({
          severity: "warning" as const,
          source: null,
          line: null,
        })),
      };
      const gate = evaluateAggregate(
        invocation,
        plan,
        {
          taskHosts: [],
          taskDeliveries: [],
          scannerHosts: scan.host ? [] : [host],
          scannerDeliveries:
            scan.worker || scan.conflict ? [] : [{ ...delivery, report }],
        },
        digest,
      );
      assert.equal(gate.scanner.outcome, expected);
      assert.equal(
        gate.decision,
        missing || control !== "clean" ? "blocked" : "passed",
      );
      assert.equal(gate.blockers.includes("planning"), missing);
    }
  }
});

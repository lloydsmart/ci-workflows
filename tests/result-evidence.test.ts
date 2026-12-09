import assert from "node:assert/strict";
import test from "node:test";
import { planDigest } from "../src/adapters/plan-digest.ts";
import {
  evidenceLimits,
  reconcileEvidence,
  scannerWorkExpectation,
  type HostObservation,
  type ExecutionReport,
  type ScanCoverage,
  type WorkExpectation,
} from "../src/core/results/evidence.ts";

const work: WorkExpectation = {
  kind: "task",
  id: `task-v1/${"a".repeat(64)}/0`,
  scopeId: "b".repeat(64),
  requirement: "required",
  threshold: "warning",
  sourceCount: 2,
  coverageMode: null,
  policyDigest: null,
};
const producer = "fixture-job-2";
function fixture(w: WorkExpectation, coverage: ScanCoverage | null = null) {
  const identity = { version: 1, id: w.id, scopeId: w.scopeId } as const;
  const report = {
    ...identity,
    completion: "completed",
    contract: "satisfied",
    findings: [],
    coverage,
  } as const satisfies ExecutionReport;
  const delivery = { id: w.id, producer, report };
  const host = {
    ...identity,
    status: "success",
    execution: "completed",
    producer,
    coverage,
  } as const satisfies HostObservation;
  return { report, delivery, host };
}
const { report, delivery, host } = fixture(work);
function evaluated(w: WorkExpectation, reports: unknown, hosts: unknown) {
  const result = reconcileEvidence([w], reports, hosts);
  const outcome = result.outcomes[0];
  assert.ok(outcome);
  return { ...outcome, errors: result.errors };
}
test("findings thresholds and validation contracts apply independently, including advisory results", () => {
  const warning = { severity: "warning", source: 0, line: 1 };
  const delivered = (change: object) => [
    { ...delivery, report: { ...report, ...change } },
  ];
  const required = evaluated(work, delivered({ findings: [warning] }), [host]);
  assert.equal(required.outcome, "failed");
  assert.equal(required.reason, "findings-threshold");
  assert.ok(required.blocking);
  const below = evaluated(
    { ...work, threshold: "error" },
    delivered({ findings: [warning] }),
    [host],
  );
  assert.equal(below.outcome, "passed");
  assert.deepEqual(below.findings, [warning]);
  const advisory = evaluated(
    { ...work, requirement: "advisory" },
    delivered({ findings: [{ ...warning, severity: "error" }] }),
    [host],
  );
  assert.equal(advisory.outcome, "failed");
  assert.equal(advisory.blocking, false);
  assert.equal(
    evaluated(work, delivered({ contract: "violated" }), [host]).reason,
    "contract-violation",
  );
});
test("host outcome, confirmed execution and independent delivery provenance constrain the verdict", () => {
  const broken = {
    ...delivery,
    report: {
      ...report,
      completion: "tool-error",
      contract: null,
      findings: null,
    },
  };
  const violation = {
    ...delivery,
    report: { ...report, contract: "violated" },
  };
  for (const [status, execution, receipt, outcome, reason, error] of [
    ["success", "completed", delivery, "passed", "validated", null],
    ["success", "completed", null, "missing", "missing-report", null],
    ["success", "unobserved", delivery, "error", "unconfirmed-execution", null],
    [
      "success",
      "incomplete",
      delivery,
      "error",
      "unconfirmed-execution",
      "host-conflict",
    ],
    ["success", "completed", broken, "error", "tool-error", "host-conflict"],
    ["failure", "incomplete", null, "error", "host-failed", null],
    ["failure", "incomplete", broken, "error", "tool-error", null],
    ["failure", "completed", violation, "failed", "contract-violation", null],
    [
      "failure",
      "completed",
      delivery,
      "error",
      "host-conflict",
      "host-conflict",
    ],
    ["skipped", "unobserved", null, "missing", "host-skipped", null],
    ["skipped", "completed", null, "missing", "host-skipped", "host-conflict"],
    [
      "skipped",
      "unobserved",
      delivery,
      "missing",
      "host-skipped",
      "host-conflict",
    ],
    ["cancelled", "incomplete", null, "cancelled", "host-cancelled", null],
    [
      "cancelled",
      "completed",
      null,
      "cancelled",
      "host-cancelled",
      "host-conflict",
    ],
    [
      "cancelled",
      "incomplete",
      delivery,
      "cancelled",
      "host-cancelled",
      "host-conflict",
    ],
  ] as const) {
    const result = evaluated(
      { ...work, requirement: "advisory" },
      receipt ? [receipt] : [],
      [{ ...host, status, execution }],
    );
    assert.deepEqual(
      [result.outcome, result.reason, result.errors, result.blocking],
      [outcome, reason, error ? [error] : [], error !== null],
    );
  }
  const missing = evaluated(work, [], []);
  assert.equal(missing.outcome, "missing");
  assert.ok(missing.blocking);
  assert.equal(evaluated(work, [delivery], []).reason, "unverified-producer");
  assert.equal(
    evaluated(work, [{ ...delivery, producer: "other" }], [host]).reason,
    "producer-mismatch",
  );
});
test("scope and findings are strictly validated; diagnostics discard untrusted strings and accessors", () => {
  const secret = "DO-NOT-ECHO::workflow-command";
  let reads = 0;
  const hostile = Object.defineProperty({ ...report }, "contract", {
    enumerable: true,
    get() {
      reads++;
      return "satisfied";
    },
  });
  const fields = [
    { ...report, id: "wrong" },
    { ...report, scopeId: "x".repeat(64) },
    { ...report, version: 2 },
    { ...report, contract: "unknown" },
    { ...report, findings: [{ severity: "error", source: 2, line: 1 }] },
    { ...report, findings: [{ severity: "error", source: -0, line: null }] },
    { ...report, findings: [{ severity: "warning", source: null, line: 17 }] },
    {
      ...report,
      findings: [{ severity: "warning", source: 0, line: 2 ** 31 }],
    },
    {
      ...report,
      findings: [
        { severity: "warning", source: 0, line: null, message: secret },
      ],
    },
    { ...report, findings: Array(1) },
    { ...report, completion: "tool-error", contract: null, findings: [] },
    { ...report, requirement: "advisory" },
    { ...report, threshold: "error" },
    { ...report, stdout: secret },
    hostile,
    Object.create(report),
    Object.defineProperty({ ...report }, "__proto__", { value: null }),
    { ...report, [Symbol(secret)]: true },
    Object.assign({ ...report }, { constructor: {} }),
  ];
  for (const bad of fields) {
    const result = evaluated(
      { ...work, requirement: "advisory" },
      [{ ...delivery, report: bad }],
      [host],
    );
    assert.deepEqual(result.errors, ["malformed-report"]);
    assert.equal(result.outcome, "error");
    assert.ok(result.blocking);
    assert.ok(!JSON.stringify(result).includes(secret));
  }
  assert.equal(reads, 0);
  for (const bad of [
    { ...host, status: secret },
    { ...host, scopeId: "stale" },
    { ...host, producer: "a".repeat(129) },
    { ...host, version: 2 },
  ]) {
    assert.deepEqual(evaluated(work, [delivery], [bad]).errors, [
      "malformed-host",
    ]);
  }
});
test("bounded collections, duplicate and unexpected current-attempt records always record integrity failures", () => {
  const tooManyFindings = Array(evidenceLimits.findings + 1).fill({
    severity: "error",
    source: null,
    line: null,
  });
  assert.deepEqual(
    evaluated(
      work,
      [{ ...delivery, report: { ...report, findings: tooManyFindings } }],
      [host],
    ).errors,
    ["malformed-report"],
  );
  assert.deepEqual(
    evaluated(work, [], Array(evidenceLimits.entries + 1).fill(host)).errors,
    ["malformed-host"],
  );
  assert.deepEqual(evaluated(work, { ...delivery }, [host]).errors, [
    "malformed-report",
  ]);
  const first = [
    { ...delivery, report: {} },
    delivery,
    { ...delivery, id: "unexpected" },
  ];
  const observed = [host, host, { ...host, id: "unexpected" }];
  const result = evaluated(work, first, observed);
  assert.deepEqual(result.errors, [
    "duplicate-host",
    "duplicate-report",
    "malformed-report",
    "unexpected-host",
    "unexpected-report",
  ]);
  assert.deepEqual(
    result,
    evaluated(work, first.toReversed(), observed.toReversed()),
  );
  assert.equal(result.blocking, true);
});
test("canonical normalised findings have only severity and planned ordinals, independent of arrival order", () => {
  const findings = [
    { severity: "error", source: 1, line: 12 },
    { severity: "warning", source: null, line: null },
    { severity: "warning", source: 1, line: 3 },
    { severity: "error", source: 1, line: 3 },
  ];
  const read = (items: typeof findings) =>
    evaluated(
      work,
      [{ ...delivery, report: { ...report, findings: items } }],
      [host],
    );
  assert.deepEqual(read(findings), read(findings.toReversed()));
  assert.deepEqual(read(findings).findings, [
    findings[1],
    findings[3],
    findings[2],
    findings[0],
  ]);
});
test("history scan needs agreement on every coverage field, trusted policy, and an observed complete invocation", () => {
  const policyDigest = "f".repeat(64);
  const scanner = scannerWorkExpectation(
    "c".repeat(64),
    "full-history",
    policyDigest,
    planDigest,
  );
  const coverage = {
    mode: "full-history",
    policyDigest,
    allRefs: true,
    testedCommit: true,
    completeHistory: true,
    rootPatches: true,
  } as const;
  const { report, delivery, host } = fixture(scanner, coverage);
  assert.equal(evaluated(scanner, [delivery], [host]).outcome, "passed");
  for (const field of [
    "allRefs",
    "testedCommit",
    "completeHistory",
    "rootPatches",
  ]) {
    const partial = { ...coverage, [field]: false };
    const receipt = { ...delivery, report: { ...report, coverage: partial } };
    assert.deepEqual(evaluated(scanner, [receipt], [host]).errors, [
      "coverage-conflict",
    ]);
    const missing = evaluated(
      scanner,
      [receipt],
      [{ ...host, coverage: partial }],
    );
    assert.equal(missing.reason, "incomplete-scan");
    assert.equal(missing.coverageComplete, false);
    assert.deepEqual(missing.hostCoverage, partial);
    assert.deepEqual(missing.reportedCoverage, partial);
    assert.ok(missing.blocking);
  }
  for (const bad of [
    null,
    { ...coverage, policyDigest: "e".repeat(64) },
    { mode: "working-tree", policyDigest, completeSnapshot: true },
  ]) {
    assert.deepEqual(
      evaluated(
        scanner,
        [{ ...delivery, report: { ...report, coverage: bad } }],
        [host],
      ).errors,
      ["malformed-report"],
    );
    assert.deepEqual(
      evaluated(scanner, [delivery], [{ ...host, coverage: bad }]).errors,
      ["malformed-host"],
    );
  }
  const finding = { severity: "warning", source: null, line: null };
  assert.equal(
    evaluated(
      scanner,
      [{ ...delivery, report: { ...report, findings: [finding] } }],
      [host],
    ).outcome,
    "failed",
  );
  assert.deepEqual(
    evaluated(
      scanner,
      [
        {
          ...delivery,
          report: { ...report, findings: [{ ...finding, source: 0 }] },
        },
      ],
      [host],
    ).errors,
    ["malformed-report"],
  );
  const failure = evaluated(
    scanner,
    [
      {
        ...delivery,
        report: {
          ...report,
          completion: "tool-error",
          contract: null,
          findings: null,
          coverage: null,
        },
      },
    ],
    [{ ...host, status: "failure", execution: "incomplete", coverage: null }],
  );
  assert.equal(failure.outcome, "error");
  assert.equal(failure.findings, null);
  assert.equal(failure.coverageComplete, null);
});
test("snapshot scanner modes require both complete coverage observations and cannot substitute for each other", () => {
  const policyDigest = "f".repeat(64);
  for (const mode of ["staged", "working-tree"] as const) {
    const scanner = scannerWorkExpectation(
      "d".repeat(64),
      mode,
      policyDigest,
      planDigest,
    );
    const coverage = { mode, policyDigest, completeSnapshot: true };
    const { report, delivery, host } = fixture(scanner, coverage);
    assert.equal(evaluated(scanner, [delivery], [host]).coverageComplete, true);
    const other = mode === "staged" ? "working-tree" : "staged";
    assert.deepEqual(
      evaluated(
        scanner,
        [
          {
            ...delivery,
            report: { ...report, coverage: { ...coverage, mode: other } },
          },
        ],
        [host],
      ).errors,
      ["malformed-report"],
    );
    const partial = { ...coverage, completeSnapshot: false };
    assert.equal(
      evaluated(
        scanner,
        [{ ...delivery, report: { ...report, coverage: partial } }],
        [{ ...host, coverage: partial }],
      ).reason,
      "incomplete-scan",
    );
  }
});

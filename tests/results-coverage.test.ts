import assert from "node:assert/strict";
import test from "node:test";
import { planDigest } from "../src/adapters/plan-digest.ts";
import {
  buildValidationPlan,
  type PlanningInputs,
} from "../src/core/planning/index.ts";
import { configurationPath } from "../src/core/policy/load.ts";
import type { PolicyRun } from "../src/core/policy/trust.ts";
import {
  emptyComparison,
  formatterComparison,
  platform,
  reviewedFile,
} from "./planning-fixture.ts";
import { evaluateFixture } from "./results-fixture.ts";

function evaluate(run: PolicyRun, inputs: PlanningInputs) {
  const outcome = buildValidationPlan(run, platform, inputs, planDigest);
  assert.equal(outcome.status, "planned");
  const result = evaluateFixture(run, outcome);
  assert.equal(result.scanner.outcome, "passed");
  return { plan: outcome.plan, result };
}

test("required support gaps block an empty comparison independently of omissions and exclusions", () => {
  const { run, inputs } = formatterComparison();
  const { plan, result } = evaluate(run, inputs);
  assert.deepEqual(plan.tasks, []);
  assert.equal(result.decision, "blocked");
  assert.deepEqual(
    result.coverage
      .filter((row) => row.blocking)
      .map((row) => {
        assert.equal(row.kind, "unavailable-support");
        const partition = plan.partitions[row.partition];
        return [
          row.capability,
          partition?.sources,
          partition?.disposition,
          row.outcome,
          row.reasons,
        ];
      }),
    [
      [
        "markdown.lint",
        ["readme.md"],
        "unaffected",
        "unavailable",
        ["no-reviewed-invocation"],
      ],
      [
        "python.format",
        ["sample.py"],
        "adoption-unchanged",
        "unavailable",
        ["no-reviewed-invocation"],
      ],
    ],
  );
  assert.ok(
    result.coverage.some(
      (row) =>
        row.kind === "omission" &&
        row.disposition === "excluded" &&
        !row.blocking &&
        plan.partitions[row.partition]?.sources.includes("legacy.py"),
    ),
  );
  assert.ok(
    result.coverage.some(
      (row) =>
        row.kind === "omission" &&
        row.capability === "shell.format" &&
        row.disposition === "adoption-unchanged" &&
        row.requirement === "advisory" &&
        !row.blocking,
    ),
  );
});

test("an enforceable changed-only requirement needs no execution on a verified empty comparison", () => {
  const { run, inputs } = emptyComparison(
    {
      [configurationPath]:
        "version: 1\ndefaults:\n  python.format: {requirement: required, adoption: changed}\n",
      "sample.py": "x = 1\n",
    },
    (binding) => reviewedFile(binding, "python.format", "sample.py"),
  );
  const { plan, result } = evaluate(run, inputs);
  assert.deepEqual(plan.tasks, []);
  assert.equal(result.decision, "passed");
  assert.ok(
    result.coverage.some(
      (row) =>
        row.kind === "omission" &&
        row.capability === "python.format" &&
        row.outcome === "adoption-unchanged",
    ),
  );
  assert.ok(result.coverage.every((row) => !row.blocking));

  const review = inputs.invocations;
  const contract = review?.contracts[0];
  assert.ok(review && contract);
  const denied = evaluate(run, {
    ...inputs,
    invocations: {
      ...review,
      contracts: [
        {
          ...contract,
          operations: [
            {
              capability: "python.format",
              project: "",
              operation: "project-code",
              target: "fixture-plugin",
            },
          ],
        },
      ],
    },
  });
  assert.equal(denied.result.decision, "blocked");
  assert.ok(
    denied.result.coverage.some(
      (row) =>
        row.kind === "unavailable-support" &&
        row.capability === "python.format" &&
        row.outcome === "not-authorised" &&
        row.blocking &&
        row.reasons.some((r) => r === "missing-standing-grant"),
    ),
  );
});

test("absent comparison history preserves required and advisory indeterminate adoption scopes", () => {
  const { run, inputs } = formatterComparison();
  const { plan, result } = evaluate(run, {
    ...inputs,
    impact: { ...inputs.impact, history: [] },
  });
  assert.equal(result.decision, "blocked");
  const unavailable = result.coverage.filter(
    (row) =>
      row.kind === "omission" && row.disposition === "adoption-unavailable",
  );
  assert.deepEqual(
    unavailable.map((row) => {
      assert.equal(row.kind, "omission");
      return [
        row.capability,
        row.requirement,
        row.outcome,
        row.blocking,
        plan.partitions[row.partition]?.sources,
      ];
    }),
    [
      ["python.format", "required", "unavailable", true, ["sample.py"]],
      ["shell.format", "advisory", "unavailable", false, ["script.sh"]],
    ],
  );
});

test("a declaration, unmatched hint and each unresolved candidate capability keep their own result", () => {
  const { run, inputs } = emptyComparison({
    [configurationPath]: JSON.stringify({
      version: 1,
      defaults: {
        "markdown.lint": { requirement: "required", exclusions: ["readme.md"] },
        "shell.lint": { requirement: "required" },
        "shell.format": { requirement: "required" },
      },
      hints: [
        { capability: "shell.lint", path: "script-elsewhere" },
        { capability: "compose.validate", path: "elsewhere.yml" },
      ],
    }),
    "readme.md": "# Example\n",
    "maybe-script": "#".repeat(2200),
    "unknown.xyz": "independent",
    "lib.rs": "",
  });
  const { plan, result } = evaluate(run, inputs);
  assert.equal(result.decision, "blocked");
  const requirements = result.coverage.filter(
    (row) => row.kind === "requirement",
  );
  assert.equal(requirements.length, plan.coverage.requirements.length);
  assert.ok(
    requirements.every((row) => row.outcome === "unavailable" && row.blocking),
  );
  assert.ok(
    requirements.some(
      (row) =>
        row.capability === "markdown.lint" &&
        row.reason === "all-required-sources-excluded",
    ),
  );
  assert.ok(
    requirements.some(
      (row) =>
        row.capability === "shell.lint" && row.reason === "no-candidate-target",
    ),
  );
  assert.deepEqual(
    result.coverage
      .filter((row) => row.kind === "hint")
      .map((row) => [row.capability, row.outcome, row.blocking]),
    [
      ["compose.validate", "unresolved", false],
      ["shell.lint", "unresolved", true],
    ],
  );
  const observations = result.coverage.filter(
    (row) => row.kind === "observation",
  );
  assert.deepEqual(
    observations
      .filter((row) => row.blocking)
      .map((row) => {
        const group = plan.coverage.gaps[row.group];
        assert.deepEqual(group?.identity, run.candidate);
        return [
          group?.observations[row.observation]?.evidence.path,
          row.reason,
          row.capability,
        ];
      }),
    [
      ["maybe-script", "header-limit", "shell.lint"],
      ["maybe-script", "header-limit", "shell.format"],
    ],
  );
  assert.ok(
    observations.some((row) => row.reason === "header-limit" && !row.blocking),
  );
  assert.ok(
    observations.some(
      (row) => row.outcome === "unknown-input" && !row.blocking,
    ),
  );
  assert.ok(
    observations.some((row) => row.outcome === "unsupported" && !row.blocking),
  );
});

test("independent unknown and unsupported files cannot supply a gate failure or rendered diagnostic", () => {
  const path = "::warning::[link](data:x)\nprivate-label.xyz";
  const { run, inputs } = emptyComparison({ [path]: "", "lib.rs": "" });
  const { plan, result } = evaluate(run, inputs);
  assert.deepEqual(plan.tasks, []);
  assert.equal(result.decision, "passed");
  assert.ok(result.coverage.some((row) => row.outcome === "unknown-input"));
  assert.ok(result.coverage.some((row) => row.outcome === "unsupported"));
  assert.ok(!JSON.stringify(result).includes("private-label"));
});

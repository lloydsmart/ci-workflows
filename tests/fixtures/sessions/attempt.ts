import assert from "node:assert/strict";
import { planDigest as digest } from "../../../src/adapters/plan-digest.ts";
import { objectId } from "../../../src/core/revision.ts";
import { discoveryInventory } from "../../../src/core/discovery/index.ts";
import type {
  Assignment,
  Input,
  ModelSession,
  Runtime,
  SessionSpec,
} from "../../../src/core/experimental/specification.ts";
import {
  sessionRoute,
  leafRoute,
  reviewedBoundary,
  reviewedComponents,
} from "../../../src/core/experimental/expectations.ts";
import { freezeEvidence } from "../../../src/core/immutable.ts";
import { buildValidationPlan } from "../../../src/core/planning/index.ts";
import {
  bindScanner,
  bindStatic,
  historyIdentity,
  scannerPolicy,
  type SyntheticHistory,
  type SelectedWork,
} from "../../../src/core/experimental/assignments.ts";
import {
  establishInvocation,
  expectPlanningOutcome,
} from "../../../src/core/results/planning.ts";
import {
  emptyComparison,
  formatterComparison,
  platform,
  reviewedFile,
  snapshot,
} from "../../planning-fixture.ts";

// Invented byte identities and sizes. No file or executable acquisition.
function material(domain: SessionSpec["domain"]): Runtime {
  const interpreted = domain === "static";
  const files: Runtime["files"] = [
    {
      path: "/tool/main",
      role: interpreted ? "interpreter" : "executable",
      mode: "read-execute",
      bytes: interpreted ? 3072 : 8192,
      sha256: digest([domain, "main"]),
      dependencies: [],
    },
    ...(interpreted
      ? ([
          {
            path: "/tool/program",
            role: "program",
            mode: "read",
            bytes: 768,
            sha256: digest("program"),
            dependencies: ["/tool/module"],
          },
          {
            path: "/tool/module",
            role: "module",
            mode: "read",
            bytes: 256,
            sha256: digest("module"),
            dependencies: [],
          },
        ] as const)
      : []),
  ];
  return {
    cache: {
      descriptor: digest([domain, "review"]),
      artefact: digest([domain, "archive"]),
      writerDomain: "protected-fixture",
    },
    toolDigest: digest(["fixture-files", files]),
    abi: "model-only",
    files,
    lookup: "declared-edges-only",
  };
}

type Options = {
  planning?: "normal" | "missing" | "failed" | "empty" | "unsupported";
  separate?: boolean;
  advisory?: boolean;
  capacity?: Partial<SessionSpec["capacity"]>;
  attempt?: number;
  seed?: string;
};

export function attempt(options: Options = {}) {
  const mode = options.planning ?? "normal";
  const files = { "one.md": "one\n", "nested/two.md": "two\n" };
  const compared = mode === "empty" || mode === "unsupported";
  const fixture =
    mode === "unsupported"
      ? formatterComparison()
      : compared
        ? emptyComparison(files)
        : snapshot("2", files);
  const authority = options.advisory
    ? snapshot(
        "6",
        {
          ".github/ci-workflows.yml":
            "version: 1\ndefaults:\n  markdown.lint: {requirement: advisory}\n",
        },
        "7",
      ).inputs
    : fixture.inputs;
  const attempt = options.attempt ?? 1;
  const run = { ...fixture.run, invocation: `synthetic/42/${attempt}` };
  const inputs = {
    ...fixture.inputs,
    trusted: authority.trusted,
    provenance: { ...authority.provenance, run },
  };
  const entries = discoveryInventory(inputs.impact.discovery);

  // Synthetic trusted graph: a single root and optionally an equal-tree
  // child. Even a comparison with no additions gets an observed operand.
  const scanInputs: Input[] = entries
    .filter((e) => e.type === "file")
    .map((entry) => ({
      role: "fragment",
      path: entry.path,
      mode: entry.mode,
      sha256: entry.digest,
      bytes: entry.size,
      contribution: { edge: 0, line: 1 },
    }));
  if (compared)
    scanInputs.push({
      role: "empty-comparison",
      path: ".",
      mode: "040000",
      bytes: 0,
      sha256: digest(["empty", entries]),
      contribution: { edge: 1, line: 0 },
    });
  const scanRuntime = material("scanner");
  const policy = scannerPolicy(scanRuntime, digest);
  assert.equal(run.candidate.kind, "committed");
  const tip = run.candidate.revision;
  const commit = objectId("4".repeat(40));
  assert.ok(commit);
  const root = compared ? { ...tip, commit } : tip;
  const history: SyntheticHistory = {
    refs: [["refs/heads/main", tip]],
    tested: tip,
    edges: compared
      ? [
          [null, root],
          [root, tip],
        ]
      : [[null, root]],
    inputs: scanInputs,
  };
  freezeEvidence(history);
  const independent = establishInvocation(
    run,
    platform,
    policy,
    digest,
    historyIdentity(history, digest),
  );
  const scan = bindScanner(independent, history, scanRuntime, digest);

  const seed = options.seed ?? "sample";
  function session(
    domain: SessionSpec["domain"],
    ordinal: number,
    runtime: Runtime,
    jobs: SelectedWork[],
  ): ModelSession {
    const route = sessionRoute(
      seed,
      independent.binding,
      domain,
      ordinal,
      jobs.map((j) => j.intent),
      digest,
    );
    const { job, id } = route;
    const spec: SessionSpec = {
      ...route,
      version: "synthetic-session-v1",
      binding: independent.binding,
      attempt,
      components: reviewedComponents(digest),
      domain,
      runtime,
      capacity: {
        workloads: 2,
        totalCpuMs: 200,
        workingBytes: 32768,
        recoveryBytes: 4096,
        ...(domain === "static" && options.capacity),
      },
      deadline: 100,
      recoveryDeadline: 120,
    };
    const assignments = jobs.map(
      ({ work, plan, inputs, intent }, i): Assignment => {
        return {
          plan,
          work,
          spec: {
            version: "synthetic-workload-v1",
            session: spec,
            ...leafRoute(id, i, digest),
            expires: 30 + i * 30,
            deadline: 50 + i * 30,
            intent,
            inputs,
            ...reviewedBoundary(domain, inputs),
            limits: {
              cpuMs: 100,
              memoryBytes: 16384,
              swapBytes: 0,
              tasks: 4,
              scratchBytes: 2048,
              scratchInodes: 16,
              stdoutBytes: 128,
              stderrBytes: 128,
              combinedBytes: 192,
            },
          },
        };
      },
    );
    const peers = {
      coordinator: { job },
      supervisor: { activation: spec.supervisor },
      recovery: { activation: spec.recovery },
      host: { job, attempt },
    };
    const model = { spec, peers, assignments };
    freezeEvidence(model);
    return model;
  }
  const scanner = session("scanner", 0, scanRuntime, [scan]);

  const runtime = material("static");
  const reviews = Object.keys(files).map((path) =>
    reviewedFile(run, "markdown.lint", path),
  );
  const contracts = reviews.map((review, i) => {
    const [contract] = review.contracts;
    assert.ok(contract);
    return {
      ...contract,
      id: `fixture-${i}`,
      toolDigest: runtime.toolDigest,
      runtimeDigest: digest(runtime),
    };
  });
  const conditions = reviews.map((review, i) => {
    const [condition] = review.conditions;
    assert.ok(condition);
    return { ...condition, contract: `fixture-${i}` };
  });
  // Planning-time control assurances are synthetic. No live readiness can
  // be inferred for the second serial leaf from the first one's hold.
  const plan = (ready: boolean) =>
    buildValidationPlan(
      run,
      platform,
      {
        ...inputs,
        ...(mode === "failed" && { provenance: null }),
        ...(!compared && {
          invocations: {
            platform,
            run,
            registryVersion: 1,
            contracts,
            conditions: ready ? conditions : [],
          },
        }),
      },
      digest,
    );
  const provisional = mode === "normal" ? plan(false) : null;
  const outcome = mode === "missing" ? null : plan(true);
  const invocation = outcome
    ? expectPlanningOutcome(independent, outcome)
    : independent;
  const ordinary: ModelSession[] = [];
  if (provisional?.status === "planned" && outcome) {
    const jobs = bindStatic(
      invocation,
      outcome,
      provisional.plan,
      entries,
      runtime,
      digest,
    );
    const groups = options.separate ? jobs.map((j) => [j]) : [jobs];
    ordinary.push(
      ...groups.map((group, i) => session("static", i, runtime, group)),
    );
  }
  const planner = {
    job: `${run.invocation}/planner`,
    attempt,
    source: { role: "planner" },
    host: { role: "job-status" },
  };
  freezeEvidence(planner);
  return {
    seed,
    planner,
    invocation,
    outcome,
    provisional,
    entries,
    history,
    runtime,
    ordinary,
    scanner,
  };
}

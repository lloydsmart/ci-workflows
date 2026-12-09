import { planDigest } from "../src/adapters/plan-digest.ts";
import type { PlanningOutcome } from "../src/core/planning/index.ts";
import type { PolicyRun } from "../src/core/policy/trust.ts";
import {
  type ExecutionReport,
  type HostObservation,
  type ScanCoverage,
  type WorkExpectation,
  scannerWorkExpectation,
  taskExpectation,
} from "../src/core/results/evidence.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import {
  establishInvocation,
  expectPlanningOutcome,
} from "../src/core/results/planning.ts";
import { platform } from "./planning-fixture.ts";

export const policyDigest = "4".repeat(64);

export function successfulWork(work: WorkExpectation) {
  const { id, scopeId, coverageMode: mode } = work;
  let coverage: ScanCoverage | null = null;
  if (mode && work.policyDigest) {
    coverage =
      mode === "full-history"
        ? {
            mode,
            policyDigest: work.policyDigest,
            allRefs: true,
            testedCommit: true,
            completeHistory: true,
            rootPatches: true,
          }
        : { mode, policyDigest: work.policyDigest, completeSnapshot: true };
  }
  const report: ExecutionReport = {
    version: 1,
    id,
    scopeId,
    completion: "completed",
    contract: "satisfied",
    findings: [],
    coverage,
  };
  const producer = work.kind === "scanner" ? "scan-job" : "validation-job";
  const host: HostObservation = {
    version: 1,
    id,
    scopeId,
    producer,
    status: "success",
    execution: "completed",
    coverage,
  };
  return { delivery: { id, producer, report }, host };
}

export function resultFixture(run: PolicyRun, outcome?: PlanningOutcome) {
  const independent = establishInvocation(
    run,
    platform,
    policyDigest,
    planDigest,
  );
  const invocation = outcome
    ? expectPlanningOutcome(independent, outcome)
    : independent;
  const ordinary =
    outcome?.status === "planned"
      ? outcome.plan.tasks
          .filter((task) => task.invocation.readiness === "ready")
          .map((task) =>
            successfulWork(taskExpectation(outcome.plan, task, planDigest)),
          )
      : [];
  const scan = successfulWork(
    scannerWorkExpectation(
      independent.scanner.id,
      independent.scannerMode,
      policyDigest,
      planDigest,
    ),
  );
  const evidence = {
    taskDeliveries: ordinary.map((item) => item.delivery),
    taskHosts: ordinary.map((item) => item.host),
    scannerDeliveries: [scan.delivery],
    scannerHosts: [scan.host],
  };
  return { invocation, evidence };
}

export function evaluateFixture(run: PolicyRun, outcome: PlanningOutcome) {
  const { invocation, evidence } = resultFixture(run, outcome);
  return evaluateAggregate(invocation, outcome, evidence, planDigest);
}

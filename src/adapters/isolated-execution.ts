import { randomBytes } from "node:crypto";
import {
  readExecutionObservation,
  unconfirmed,
  type Reservation,
} from "./execution-observation.ts";
import {
  buildValidationPlan,
  usesCapturedInventory,
  type PlanningInputs,
} from "../core/planning/index.ts";
import type {
  InvocationEvidence,
  ReviewedInvocation,
} from "../core/planning/authority.ts";
import { sameSnapshot } from "../core/policy/trust.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";
import type { ToolDescriptor } from "../core/provisioning/catalogue.ts";
import {
  taskExpectation,
  type HostObservation,
  type ReportDelivery,
} from "../core/results/evidence.ts";
import {
  expectPlanningOutcome,
  isPendingInvocation,
  verifyPlanningOutcome,
  type EstablishedInvocation,
} from "../core/results/planning.ts";
import { planDigest } from "./plan-digest.ts";
import { takeStaticClosure, runtimeManifest } from "./execution-runtime.ts";
import { withExecutionTree } from "./execution-tree.ts";
import type { ProvisioningResult } from "./tool-provisioning.ts";
import { createLifecycleRunner, unavailable } from "./process.ts";
import type { HostExchange } from "./execution-channel.ts";

import {
  readShfmt,
  shfmtCases,
  shfmtDialect,
  shfmtGate,
  shfmtPath,
  shfmtArguments,
  shfmtTool,
} from "./shfmt.ts";
const request = {
  executable: "/leader",
  args: [],
  cwd: "/",
  environment: { home: "/scratch", temporary: "/scratch" },
  timeoutMs: 30_000,
  stdoutBytes: 1,
  stderrBytes: 1,
  combinedBytes: 2,
};
const conditions = [
  "verified-tool",
  "verified-runtime",
  "read-only-inputs",
  "scope-and-context",
  "network-boundary",
  "credential-boundary",
  "native-configuration",
  "findings-threshold",
  "data-only",
] as const;
const used = new WeakSet<EstablishedInvocation>();
// Only the two controlled fixture repositories can reach the private host.
export async function executeInternalAssignment(
  independent: EstablishedInvocation,
  inputs: Omit<PlanningInputs, "invocations">,
  snapshot: RepositorySnapshot,
  descriptor: ToolDescriptor,
  provisioned: ProvisioningResult,
  exchange: HostExchange,
  signal = new AbortController().signal,
) {
  if (!isPendingInvocation(independent) || used.has(independent))
    throw new Error("invocation-already-consumed");
  used.add(independent);
  const { run, implementation } = independent.binding;
  const plan = (review?: InvocationEvidence) =>
    buildValidationPlan(
      run,
      implementation.commit,
      {
        candidate: inputs.candidate,
        trusted: inputs.trusted,
        provenance: inputs.provenance,
        impact: inputs.impact,
        ...(inputs.operator && { operator: inputs.operator }),
        ...(review && { invocations: review }),
      },
      planDigest,
    );
  let outcome = plan();
  const formatter = run.repository === "fixture/shfmt";
  const path = formatter ? shfmtPath : "docs/sample.md";
  const capability = formatter ? "shell.format" : "markdown.lint";
  const contractId = formatter ? "internal-shfmt" : "internal-input-probe";
  const dialect = formatter
    ? shfmtDialect(inputs.impact.discovery.files.find((f) => f.path === path))
    : undefined;
  let source: Buffer | undefined;
  let mapped: ReturnType<typeof readShfmt> | undefined;
  let selected: EstablishedInvocation | undefined;
  let host: HostObservation | undefined;
  let delivery: ReportDelivery | undefined;
  let received: { id: string; scopeId: string; producer: string } | undefined;
  let satisfied = false;
  let original:
    | {
        assignment: string;
        activation: string;
        recovery: string;
        empty: string;
      }
    | undefined;
  const runner = createLifecycleRunner(
    async (_request, options, deadline, capture) => {
      if (
        (!formatter && run.repository !== "fixture/input-probe") ||
        outcome.status !== "planned" ||
        !usesCapturedInventory(outcome.plan, snapshot.entries) ||
        !sameSnapshot(run.candidate, snapshot.identity)
      )
        return unavailable("preparation-failed");
      const provisional = outcome.plan;
      const partition = provisional.partitions.find(
        (p) =>
          p.capability === capability &&
          p.scope.kind === "file" &&
          p.scope.path === path &&
          p.sources.length === 1 &&
          p.sources[0] === path,
      );
      if (
        partition?.disposition !== "selected" ||
        partition.unresolved ||
        (formatter &&
          (!dialect ||
            descriptor !== shfmtTool ||
            snapshot.entries.some((e) => e.path === ".editorconfig"))) ||
        partition.settings.lineLength !== null
      )
        return unavailable("admission-refused");
      let started = false;
      try {
        const closure = takeStaticClosure(descriptor, provisioned, dialect);
        const contract: ReviewedInvocation = {
          id: contractId,
          capability,
          scope: partition.scope,
          sources: partition.sources,
          contextInputs: [],
          selection: "exact-sources",
          toolDigest: closure.toolDigest,
          runtimeDigest: closure.runtimeDigest,
          operations: [],
        };
        return await withExecutionTree(
          snapshot,
          partition.sources,
          contract.contextInputs,
          signal,
          async (tree) => {
            const bytes = tree.capture()[0];
            if (
              !bytes ||
              (formatter
                ? !shfmtCases.some(
                    (c) =>
                      c.dialect === dialect &&
                      bytes.equals(Buffer.from(c.source)),
                  )
                : bytes.toString("hex") !== "756e69740a") ||
              tree.files[0]?.mode !== 0o644
            )
              return unavailable("preparation-failed");
            source = bytes;
            const lease = planDigest([
              "internal-reservation-v1",
              randomBytes(24).toString("hex"),
              independent.binding,
              provisional.policy.provenance,
              planDigest(snapshot.entries),
              contract,
              partition,
              tree.files,
            ]);
            const session: Reservation = {
              lease,
              activation: "",
              recovery: "",
              assignment: "-",
            };
            const pending = () =>
              signal.aborted
                ? ("cancelled" as const)
                : performance.now() >= deadline
                  ? ("timeout" as const)
                  : undefined;
            const decide = (held: string) => {
              const [
                kind,
                key,
                activation,
                recovery,
                tool,
                helper,
                source,
                ...extra
              ] = held.split(" ");
              if (
                session.activation ||
                kind !== "held" ||
                key !== lease ||
                !activation ||
                !recovery ||
                (formatter ? extra.length !== 1 : extra.length !== 0) ||
                !/^[a-f0-9]{32}$/.test(activation) ||
                !/^[a-f0-9]{32}$/.test(recovery) ||
                activation === recovery
              )
                throw new Error("invalid-host-reservation");
              Object.assign(session, { activation, recovery });
              if (
                pending() ||
                tool !==
                  (formatter
                    ? shfmtTool?.sha256
                    : runtimeManifest.files[0].sha256) ||
                helper !==
                  (formatter ? shfmtGate : runtimeManifest.files[1].sha256) ||
                (formatter && extra[0] !== dialect) ||
                source !== tree.files[0]?.sha256
              )
                return "withdraw";
              tree.capture();
              outcome = plan({
                platform: implementation.commit,
                registryVersion: independent.binding.registryVersion,
                run,
                contracts: [contract],
                conditions: [{ contract: contractId, established: conditions }],
              });
              selected = expectPlanningOutcome(independent, outcome);
              const verified = verifyPlanningOutcome(
                selected,
                outcome,
                planDigest,
              );
              if (
                verified.status !== "planned" ||
                !usesCapturedInventory(verified.plan, snapshot.entries)
              )
                return "withdraw";
              const final = verified.plan;
              const task = final.tasks.find(
                (t) =>
                  t.invocation.contract === contractId &&
                  t.invocation.authority === "authorised" &&
                  t.invocation.readiness === "ready",
              );
              const target = task && final.partitions[task.partition];
              const matches =
                task &&
                target &&
                planDigest(final.policy) === planDigest(provisional.policy) &&
                target.capability === capability &&
                planDigest(target.sources) === planDigest(partition.sources) &&
                planDigest(target.scope) === planDigest(partition.scope) &&
                planDigest(target.settings) ===
                  planDigest(partition.settings) &&
                planDigest(final.invocations.contracts[0]) ===
                  planDigest(contract) &&
                !pending();
              if (!matches) return "withdraw";
              const expected = taskExpectation(final, task, planDigest);
              session.assignment = planDigest([
                "internal-release-v1",
                lease,
                activation,
                recovery,
                final.id,
                task.id,
                task.partition,
                target,
                expected.scopeId,
              ]);
              received = {
                id: task.id,
                scopeId: expected.scopeId,
                producer: `execution/${activation}`,
              };
              return [
                "select",
                lease,
                activation,
                recovery,
                session.assignment,
              ].join(" ");
            };
            started = true;
            const line = await exchange(
              formatter
                ? `shfmt ${lease} ${bytes.toString("hex")}\n${closure.bytes.toString("base64")}`
                : `prepare ${lease} ${closure.bytes.toString("hex")} ${bytes.toString("hex")}`,
              decide,
              deadline,
              signal,
            );
            const observation = readExecutionObservation(
              line,
              session,
              pending(),
              options,
              capture,
            );
            original = observation.original;
            return observation.process;
          },
        );
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "execution-tree-cleanup-unconfirmed"
        )
          return unconfirmed("cleanup-error");
        return started
          ? unconfirmed()
          : unavailable(signal.aborted ? "cancelled" : "preparation-failed");
      }
    },
  );
  const process = await runner(
    formatter
      ? {
          ...request,
          args: dialect ? shfmtArguments(dialect) : [],
          stdoutBytes: 512,
          stderrBytes: 256,
          combinedBytes: 512,
        }
      : request,
    {
      signal,
      consumeOutput: ({ stdout, stderr, exitCode }) => {
        if (formatter && source) {
          mapped = readShfmt(source, { stdout, stderr, exitCode });
          satisfied = mapped.code === "formatted";
          return;
        }
        satisfied =
          exitCode === 0 &&
          stdout.length === 1 &&
          stderr.length === 1 &&
          stdout[0] === 111 &&
          stderr[0] === 101;
      },
    },
  );
  selected ??= expectPlanningOutcome(independent, outcome);
  if (received && original && process.cleanup === "confirmed") {
    const completed =
      process.code === "exited" &&
      (!formatter || (mapped && mapped.code !== "tool-error"));
    host = {
      version: 1,
      ...received,
      status: completed
        ? "success"
        : process.code === "cancelled"
          ? "cancelled"
          : "failure",
      execution: completed ? "completed" : "incomplete",
      coverage: null,
    };
    delivery = {
      id: received.id,
      producer: received.producer,
      report: {
        version: 1,
        id: received.id,
        scopeId: received.scopeId,
        ...(completed
          ? {
              completion: "completed" as const,
              contract: satisfied
                ? ("satisfied" as const)
                : ("violated" as const),
              findings:
                formatter && !satisfied
                  ? [
                      {
                        severity: "error" as const,
                        source: 0,
                        line: mapped?.code === "syntax" ? mapped.line : null,
                      },
                    ]
                  : [],
              coverage: null,
            }
          : {
              completion:
                process.code === "exited"
                  ? ("tool-error" as const)
                  : ("execution-error" as const),
              contract: null,
              findings: null,
              coverage: null,
            }),
      },
    };
  }
  return {
    invocation: selected,
    outcome,
    process,
    original,
    host,
    delivery,
    validator:
      formatter && original && process.cleanup === "confirmed"
        ? (mapped?.code ?? process.code)
        : undefined,
  };
}

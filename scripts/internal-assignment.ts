// Owner-dispatched synthetic experiment. Catalogue-shaped upstream fields are
// test data. Both acquisition and restore are local to this attempt.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { privateHostExchange } from "../src/adapters/execution-channel.ts";
import {
  inputProbeDigest,
  runtimeManifest,
} from "../src/adapters/execution-runtime.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import { sha256 } from "../src/adapters/execution-tree.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { localToolCache } from "../src/adapters/tool-cache.ts";
import { shfmtPath, shfmtCases, shfmtTool } from "../src/adapters/shfmt.ts";
import { shfmtManifest } from "../src/adapters/execution-runtime.ts";
import {
  createToolProvisioner,
  provisionTool,
} from "../src/adapters/tool-provisioning.ts";
import { freezeEvidence } from "../src/core/immutable.ts";
import type { ToolDescriptor } from "../src/core/provisioning/catalogue.ts";
import { establishInvocation } from "../src/core/results/planning.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import { objectId } from "../src/core/revision.ts";

export function probeBytes() {
  return Buffer.from(
    "f0VMRgIBAQAAAAAAAAAAAAIAPgABAAAAsABAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAEAAOAACAAAAAAAAAAEAAAAFAAAAAAAAAAAAAAAAAEAAAAAAAAAAQAAAAAAANgEAAAAAAAA2AQAAAAAAAAAQAAAAAAAAUeV0ZAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAC4AQEAAL+c////SI01XQAAALoAAAoARTHSDwWD+AN1QonHuAMAAAAPBYXAdTVIjTVQAAAAugEAAAC/AQAAALgBAAAADwWD+AF1GEj/xr8CAAAAuAEAAAAPBYP4AXUEMf/rBb9HAAAAuDwAAAAPBWlucHV0cy9kb2NzL3NhbXBsZS5tZABvZQ==",
    "base64",
  );
}
export const probeDescriptor: ToolDescriptor = {
  schemaVersion: 1,
  id: "input-probe",
  version: "0.0.0",
  platform: "linux",
  arch: "x64",
  publisher: "fixture",
  repository: "fixture/input-probe",
  repositoryId: 1,
  sourceCommit: "1".repeat(40),
  releaseTag: "v0.0.0",
  url: "https://github.com/fixture/input-probe/releases/download/v0.0.0/input-probe",
  redirectPolicy: "none",
  size: 310,
  sha256: inputProbeDigest,
  format: "raw",
  archiveEntries: [],
  files: [
    {
      path: "input-probe",
      name: "input-probe",
      size: 310,
      sha256: inputProbeDigest,
      role: "native-executable",
    },
  ],
  licence: "AGPL-3.0-only",
  licencePath: "LICENSE",
  redistribution: "acquire-only",
};
freezeEvidence(probeDescriptor);
export const provisionProbe = createToolProvisioner(
  (value): value is ToolDescriptor => value === probeDescriptor,
  async () => ({ ok: true, bytes: probeBytes() }),
);

export function syntheticInputs(
  platform: string,
  attempt: string,
  shell?: { source: string; extras?: readonly [string, string][] },
) {
  const repository = shell ? "fixture/shfmt" : "fixture/input-probe";
  const builder = new SnapshotBuilder();
  if (shell) {
    builder.addBlob(shfmtPath, "100644", Buffer.from(shell.source));
    for (const [name, bytes] of shell.extras ?? [])
      builder.addBlob(name, "100644", Buffer.from(bytes));
  } else builder.addBlob("docs/sample.md", "100644", Buffer.from("unit\n"));
  const head = objectId(
    shell ? planDigest(["fixture-commit", shell]) : "2".repeat(40),
  );
  const tree = objectId(
    shell ? planDigest(["fixture-tree", shell]) : "3".repeat(40),
  );
  if (!head || !tree) throw new Error("synthetic-revision");
  const revision = {
    repository,
    commit: head,
    tree,
  };
  const snapshot = builder.finish({ kind: "committed", revision });
  const run = {
    repository,
    event: "workflow_dispatch" as const,
    invocation: attempt,
    candidate: snapshot.identity,
  };
  const invocation = establishInvocation(
    run,
    platform,
    planDigest(["synthetic-independent-scanner-policy"]),
    planDigest,
  );
  const capture = loadConfiguration(snapshot);
  const inputs = {
    candidate: capture,
    trusted: capture,
    provenance: {
      source: "host-authority",
      authority: "synthetic-owner",
      revision,
      run,
    },
    impact: {
      kind: "hosted" as const,
      selection: { kind: "full" as const, tested: revision },
      discovery: discoverSnapshot(snapshot),
    },
  };
  return { invocation, snapshot, inputs };
}

// This fixture policy keeps the independent scanner decisive on a clean
// formatter run. Its legacy exception belongs solely to shell.format.
export function formatterInputs(
  platform: string,
  attempt: string,
  source: string,
) {
  return syntheticInputs(platform, attempt, {
    source,
    extras: [
      ["legacy.sh", "#!/bin/sh\necho    legacy\n"],
      [
        ".github/ci-workflows.yml",
        "version: 1\ndefaults:\n  shell.format:\n    exclusions: [legacy.sh]\n  shell.lint:\n    requirement: advisory\n  yaml.lint:\n    requirement: advisory\n",
      ],
    ],
  });
}

async function hosted() {
  const env = process.env;
  if (
    env.GITHUB_EVENT_NAME !== "workflow_dispatch" ||
    env.GITHUB_REPOSITORY !== "lloydsmart/ci-workflows" ||
    env.GITHUB_REF !== "refs/heads/main" ||
    env.GITHUB_ACTOR !== "lloydsmart" ||
    env.GITHUB_TRIGGERING_ACTOR !== "lloydsmart" ||
    env.GITHUB_WORKFLOW_SHA !== env.GITHUB_SHA ||
    env.GITHUB_WORKFLOW_REF !==
      "lloydsmart/ci-workflows/.github/workflows/oci-workload-lifecycle.yml@refs/heads/main" ||
    env.RUNNER_ENVIRONMENT !== "github-hosted" ||
    env.RUNNER_ARCH !== "X64" ||
    env.ImageOS !== "ubuntu24" ||
    env.ImageVersion !== runtimeManifest.profile.version ||
    !env.GITHUB_SHA ||
    !objectId(env.GITHUB_SHA) ||
    !/^\d{1,24}$/.test(env.GITHUB_RUN_ID ?? "") ||
    !/^\d{1,10}$/.test(env.GITHUB_RUN_ATTEMPT ?? "")
  )
    throw new Error();
  const root = await mkdtemp("/tmp/ci-probe-cache-");
  try {
    const cache = localToolCache(root);
    const cold = await provisionProbe(probeDescriptor, cache, "allow-upstream");
    if (cold.status !== "provisioned" || cold.cache !== "stored")
      throw new Error();
    const warm = await provisionProbe(probeDescriptor, cache, "cache-only");
    if (warm.status !== "provisioned" || warm.cache !== "verified-hit")
      throw new Error();
    const { inputs, snapshot, invocation } = syntheticInputs(
      env.GITHUB_SHA,
      `${env.GITHUB_RUN_ID}/${env.GITHUB_RUN_ATTEMPT}`,
    );
    const exchange = privateHostExchange(() =>
      spawn(
        "/usr/bin/sudo",
        [
          "-n",
          "--",
          "/usr/bin/env",
          "-i",
          "/usr/bin/python3",
          "-ISB",
          "/var/lib/ci-oci-fixture/oci_internal_prepare.py",
        ],
        { cwd: "/", env: {}, stdio: ["pipe", "pipe", "ignore"] },
      ),
    );
    const result = await executeInternalAssignment(
      invocation,
      inputs,
      snapshot,
      probeDescriptor,
      warm,
      exchange,
    );
    const gate = evaluateAggregate(
      result.invocation,
      result.outcome,
      {
        taskHosts: [result.host],
        taskDeliveries: [result.delivery],
        scannerHosts: [],
        scannerDeliveries: [],
      },
      planDigest,
    );
    if (
      result.process.code !== "exited" ||
      result.process.exitCode !== 0 ||
      result.process.cleanup !== "confirmed" ||
      !result.original ||
      gate.tasks.length !== 1 ||
      gate.tasks[0]?.outcome !== "passed" ||
      gate.decision !== "blocked" ||
      gate.blockers.join() !== "scanner"
    )
      throw new Error(result.process.code);
    console.log(
      "internal_assignment=passed\nindependent_scanner=missing\naggregate=blocked",
    );
    if (!shfmtTool) throw new Error();
    const fresh = await provisionTool(shfmtTool, cache, "allow-upstream");
    if (fresh.status !== "provisioned" || fresh.cache !== "stored")
      throw new Error();
    for (const [index, example] of shfmtCases.entries()) {
      const restored = await provisionTool(shfmtTool, cache, "cache-only");
      if (
        restored.status !== "provisioned" ||
        restored.cache !== "verified-hit"
      )
        throw new Error();
      const sample = formatterInputs(
        env.GITHUB_SHA,
        `${env.GITHUB_RUN_ID}/${env.GITHUB_RUN_ATTEMPT}/shfmt-${index}`,
        example.source,
      );
      const checked = await executeInternalAssignment(
        sample.invocation,
        sample.inputs,
        sample.snapshot,
        shfmtTool,
        restored,
        exchange,
      );
      const evaluation = evaluateAggregate(
        checked.invocation,
        checked.outcome,
        {
          taskHosts: [checked.host],
          taskDeliveries: [checked.delivery],
          scannerHosts: [],
          scannerDeliveries: [],
        },
        planDigest,
      );
      const task = evaluation.tasks.find(
        (t) => t.capability === "shell.format",
      );
      const expected =
        example.result === "output-limit"
          ? "error"
          : example.result === "formatted"
            ? "passed"
            : "failed";
      if (
        !checked.host ||
        !checked.original ||
        checked.process.cleanup !== "confirmed" ||
        checked.validator !== example.result ||
        task?.outcome !== expected ||
        (expected === "passed" && evaluation.blockers.join() !== "scanner") ||
        evaluation.scanner.outcome !== "missing" ||
        evaluation.decision !== "blocked"
      )
        throw new Error();
      console.log(
        `shfmt_case=${index} dialect=${example.dialect} result=${example.result} assigned=1 retired=confirmed task=${expected} scanner=missing aggregate=blocked`,
      );
      console.log(
        `scope=${checked.host.scopeId} source_sha256=${sha256(sample.snapshot.readContent(shfmtPath))} tool_sha256=${shfmtTool.sha256} runtime_sha256=${planDigest(shfmtManifest(example.dialect))}`,
      );
    }
    const cancel = new AbortController();
    const sample = syntheticInputs(
      env.GITHUB_SHA,
      `${env.GITHUB_RUN_ID}/${env.GITHUB_RUN_ATTEMPT}/withdraw`,
      shfmtCases[0],
    );
    const restored = await provisionTool(shfmtTool, cache, "cache-only");
    const withdrawn = await executeInternalAssignment(
      sample.invocation,
      sample.inputs,
      sample.snapshot,
      shfmtTool,
      restored,
      (prepare, decide, deadline, signal) =>
        exchange(
          prepare,
          (held) => {
            cancel.abort();
            return decide(held);
          },
          deadline,
          signal,
        ),
      cancel.signal,
    );
    if (
      withdrawn.process.code !== "cancelled" ||
      withdrawn.process.cleanup !== "confirmed" ||
      withdrawn.delivery
    )
      throw new Error();
    console.log("shfmt_withdrawal=confirmed");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await hosted();
  } catch {
    console.error("internal_assignment=incomplete");
    process.exitCode = 1;
  }
}

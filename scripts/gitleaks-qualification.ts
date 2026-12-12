// Only the guarded owner-dispatch coordinator supplies the service exchange.
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fixtureGit } from "../tests/repository-fixture.ts";
import { GitRepository } from "../src/adapters/git.ts";
import {
  executeSnapshotScanner,
  trialConfiguration,
} from "../src/adapters/gitleaks-execution.ts";
import { imageScannerPolicyDigest } from "../src/adapters/gitleaks-snapshot.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import type { HostExchange } from "../src/adapters/execution-channel.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import type { localToolCache } from "../src/adapters/tool-cache.ts";
import { provisionTool } from "../src/adapters/tool-provisioning.ts";
import { imageTool, provisionImage } from "./gitleaks-image.ts";
import { shfmtCases, shfmtPath, shfmtTool } from "../src/adapters/shfmt.ts";
import { compareSnapshots } from "../src/core/snapshot.ts";
import { establishInvocation } from "../src/core/results/planning.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import { scannerRuntime } from "../src/adapters/execution-runtime.ts";

export async function qualifySnapshots(
  platform: string,
  attempt: string,
  cache: ReturnType<typeof localToolCache>,
  exchange: HostExchange,
) {
  const root = await mkdtemp("/tmp/ci-snapshot-trial-");
  const repository = "fixture/shfmt";
  const git = (args: string[]) => fixtureGit(root, args);
  const source = join(root, shfmtPath),
    config = join(root, ".github/ci-workflows.yml");
  try {
    git(["init", "-q", "--initial-branch=main", "--template="]);
    await mkdir(join(root, ".github"));
    await writeFile(config, trialConfiguration);
    await writeFile(source, shfmtCases[0].source);
    git(["add", "-A"]);
    git(["commit", "-qm", "synthetic policy"]);
    const repo = await GitRepository.open(root);
    try {
      const head = await repo.checkedOut();
      if (!head || !shfmtTool) throw new Error();
      const revision = { ...head, repository };
      const trusted = await repo.snapshot({ kind: "committed", revision });
      const accepted = [];
      let staged:
        | Awaited<ReturnType<typeof executeSnapshotScanner>>
        | undefined;
      for (const scenario of [
        "staged",
        "unchanged",
        "finding",
        "formatting",
        "incomplete",
        "planning",
        "output-limit",
        "withdraw",
        "empty",
      ] as const) {
        const mode = scenario === "staged" ? "staged" : "working-tree";
        if (scenario === "empty") {
          await rm(source);
          await rm(config);
        } else {
          await writeFile(
            source,
            scenario === "formatting" || scenario === "staged"
              ? shfmtCases[1].source
              : shfmtCases[0].source,
          );
          await writeFile(
            config,
            scenario === "planning" ? "version: [\n" : trialConfiguration,
          );
        }
        const extra =
          scenario === "finding"
            ? ".untracked.pfx"
            : scenario === "incomplete"
              ? "go.sum"
              : undefined;
        if (extra) await writeFile(join(root, extra), "ordinary text\n");
        const snapshot = await repo.scannerSnapshot(repository, mode);
        if (
          scenario === "unchanged" &&
          compareSnapshots(trusted, snapshot).length
        )
          throw new Error();
        if (
          scenario === "empty" &&
          snapshot.entries.some((e) => e.type !== "directory")
        )
          throw new Error();
        const index = await readFile(join(root, ".git/index"));
        const inv = establishInvocation(
          {
            repository,
            event: mode,
            invocation: `${attempt}/${scenario}`,
            candidate: snapshot.identity,
          },
          platform,
          imageScannerPolicyDigest,
          planDigest,
        );
        const supplied = await provisionImage(imageTool, cache, "cache-only");
        const scanner = await executeSnapshotScanner(
          inv,
          snapshot,
          supplied,
          exchange,
          undefined,
          scenario === "withdraw" || scenario === "output-limit"
            ? scenario
            : undefined,
        );
        const after = await repo.scannerSnapshot(repository, mode);
        if (
          planDigest(snapshot.identity) !== planDigest(after.identity) ||
          !index.equals(await readFile(join(root, ".git/index")))
        )
          throw new Error();
        if (
          scenario === "formatting" &&
          staged?.manifestDigest === scanner.manifestDigest
        )
          throw new Error();
        if (scenario === "withdraw") {
          if (scanner.code !== "withdrawn" || scanner.delivery || scanner.host)
            throw new Error();
          console.log("scanner_withdrawal=confirmed");
          continue;
        }
        const expectedCode =
          scenario === "incomplete"
            ? "incomplete-coverage"
            : scenario === "output-limit"
              ? "output-limit"
              : "completed";
        if (
          scanner.code !== expectedCode ||
          scanner.receipts.length !==
            Math.max(
              1,
              snapshot.entries.filter((e) => e.type === "file").length,
            ) ||
          !scanner.delivery ||
          !scanner.host
        )
          throw new Error();
        const ordinary = await executeInternalAssignment(
          inv,
          {
            candidate: loadConfiguration(snapshot),
            trusted: loadConfiguration(trusted),
            provenance: {
              source: "operator-pin",
              authority: "synthetic-owner",
              revision,
              run: inv.binding.run,
            },
            impact: { kind: "local", discovery: discoverSnapshot(snapshot) },
          },
          snapshot,
          shfmtTool,
          await provisionTool(shfmtTool, cache, "cache-only"),
          exchange,
        );
        const evaluate = (
          s?: Awaited<ReturnType<typeof executeSnapshotScanner>>,
        ) =>
          evaluateAggregate(
            ordinary.invocation,
            ordinary.outcome,
            {
              taskHosts: ordinary.host ? [ordinary.host] : [],
              taskDeliveries: ordinary.delivery ? [ordinary.delivery] : [],
              scannerHosts: s?.host ? [s.host] : [],
              scannerDeliveries: s?.delivery ? [s.delivery] : [],
            },
            planDigest,
          );
        const gate = evaluate(scanner);
        if (scenario === "staged") staged = scanner;
        if (scenario === "staged" || scenario === "unchanged")
          accepted.push({ host: scanner.host, delivery: scanner.delivery });
        if (
          scenario === "unchanged" &&
          (!staged ||
            evaluate(staged).decision !== "blocked" ||
            evaluate().decision !== "blocked")
        )
          throw new Error();
        if (
          scenario === "unchanged" &&
          (ordinary.outcome.status !== "planned" ||
            ordinary.outcome.plan.impact.comparisonMode !== "full")
        )
          throw new Error();
        if (scenario === "unchanged")
          console.log(
            "missing_scanner=blocked substituted_mode=blocked equal_snapshots=confirmed local_validation=full",
          );
        if (
          scenario === "planning" &&
          ordinary.outcome.status !== "planning-failed"
        )
          throw new Error();
        if (
          !["planning", "empty"].includes(scenario) &&
          (!ordinary.original ||
            ordinary.validator !==
              (scenario === "formatting" ? "formatting" : "formatted"))
        )
          throw new Error();
        const expectedScanner =
          scenario === "finding"
            ? "failed"
            : scenario === "incomplete" || scenario === "output-limit"
              ? "error"
              : "passed";
        if (
          gate.scanner.outcome !== expectedScanner ||
          (scenario === "finding" &&
            gate.scanner.evidence?.findings?.length !== 1)
        )
          throw new Error();
        if (
          gate.decision !==
          (scenario === "unchanged" ||
          scenario === "staged" ||
          scenario === "empty"
            ? "passed"
            : "blocked")
        )
          throw new Error();
        console.log(
          `scanner_case=${scenario} mode=${mode} scanner=${gate.scanner.outcome} aggregate=${gate.decision} retired=${scanner.receipts.length} manifest=${scanner.manifestDigest} scope=${scanner.host.scopeId} receipts=${planDigest(scanner.receipts)} runtime=${planDigest(scannerRuntime)}`,
        );
        for (const receipt of scanner.receipts)
          console.log(
            `scanner_original=${receipt.empty} execution=${receipt.activation} recovery=${receipt.recovery} release=${receipt.assignment}`,
          );
        if (extra) await rm(join(root, extra));
      }
      return accepted;
    } finally {
      await repo.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

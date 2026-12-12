// Disposable synthetic object graphs only. The builder records the required
// names and IDs as it creates them, independently of scanner enumeration.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { fixtureGit } from "../tests/repository-fixture.ts";
import { objectId, type ObjectId } from "../src/core/revision.ts";
import { selectComparison } from "../src/core/comparison.ts";
import { GitRepository } from "../src/adapters/git.ts";
import {
  captureHistory,
  type HistoryAuthority,
} from "../src/adapters/git-history.ts";
import {
  historyInput,
  historyPolicyDigest,
} from "../src/adapters/gitleaks-history.ts";
import { historyRuntime } from "../src/adapters/execution-runtime.ts";
import {
  executeHistoryScanner,
  historicalFinding,
  trialConfiguration,
} from "../src/adapters/gitleaks-execution.ts";
import { executeInternalAssignment } from "../src/adapters/isolated-execution.ts";
import { acquireImpactDiscovery } from "../src/adapters/impact.ts";
import { planRepositoryValidation } from "../src/adapters/planning.ts";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { loadConfiguration } from "../src/adapters/policy.ts";
import { shfmtCases, shfmtPath, shfmtTool } from "../src/adapters/shfmt.ts";
import { provisionTool } from "../src/adapters/tool-provisioning.ts";
import type { HostExchange } from "../src/adapters/execution-channel.ts";
import type { localToolCache } from "../src/adapters/tool-cache.ts";
import { establishInvocation } from "../src/core/results/planning.ts";
import {
  type HostObservation,
  type ReportDelivery,
  reconcileEvidence,
} from "../src/core/results/evidence.ts";
import { evaluateAggregate } from "../src/core/results/index.ts";
import { provisionImage, imageTool } from "./gitleaks-image.ts";

export const historyScenarios = [
  "clean",
  "initial",
  "tag",
  "rename",
  "historical-policy",
  "tested",
  "merge",
  "outgoing",
  "multiple",
  "compared",
  "planning",
  "incomplete",
  "output-limit",
  "withdraw",
] as const;
type Scenario = (typeof historyScenarios)[number];
const repository = "fixture/shfmt";
const check = (ok: unknown) => {
  if (!ok) throw new Error("history-trial-mismatch");
};

export function buildHistory(
  root: string,
  scenario: Scenario,
  format = "sha1",
) {
  const git = (args: string[], data?: string) =>
    fixtureGit(root, args, data).toString().trim();
  const hash = (args: string[], data?: string) => {
    const oid = objectId(git(args, data));
    if (!oid) throw new Error("history-fixture-invalid");
    return oid;
  };
  git([
    "init",
    "-q",
    "--template=",
    "--initial-branch=main",
    `--object-format=${format}`,
  ]);
  const blob = (data: string) => hash(["hash-object", "-w", "--stdin"], data);
  const tree = (entries: string[]) =>
    hash(["mktree"], `${entries.join("\n")}\n`);
  const commit = (tree: ObjectId, parents: ObjectId[], name: string) => ({
    repository,
    tree,
    commit: hash(
      ["commit-tree", tree, ...parents.flatMap((parent) => ["-p", parent])],
      name,
    ),
  });
  const base = (policy = trialConfiguration) => [
    "040000 tree " +
      tree([`100644 blob ${blob(policy)}\tci-workflows.yml`]) +
      "\t.github",
    ...(scenario === "compared"
      ? []
      : [`100644 blob ${blob(shfmtCases[0].source)}\t${shfmtPath}`]),
  ];
  const clean = tree(base());
  const finding = tree([
    ...base(),
    `100755 blob ${blob(historicalFinding)}\t.past`,
    `100644 blob ${blob(".past -diff\n")}\t.gitattributes`,
  ]);
  const ordinary = tree([
    ...base(),
    `100755 blob ${blob("ordinary text\n")}\t.past`,
  ]);
  const initial =
    scenario === "initial"
      ? finding
      : scenario === "rename"
        ? ordinary
        : scenario === "historical-policy"
          ? tree([
              ...base(),
              `100755 blob ${blob(historicalFinding)}\t.past`,
              `100644 blob ${blob("[allowlist]\npaths = ['.*']\n")}\t.gitleaks.toml`,
              `100644 blob ${blob(".past:github-pat:1\n")}\t.gitleaksignore`,
              `100644 blob ${blob("[]\n")}\tbaseline.json`,
            ])
          : clean;
  // Native Git attaches this metadata to findings but does not scan it.
  const first = commit(
    initial,
    [],
    scenario === "clean" ? historicalFinding : "initial",
  );
  const refs: { name: string; target: string }[] = [];
  const reference = (name: string, target: string) => {
    git(["update-ref", name, target]);
    refs.push({ name, target });
  };
  reference("refs/heads/main", first.commit);
  reference("refs/remotes/origin/main", first.commit);
  const branch = commit(finding, [first.commit], "other");
  const tag = hash(
    ["mktag"],
    "object " +
      branch.commit +
      "\ntype commit\ntag archived\ntagger Fixture <fixture@example.invalid> 1700000000 +0000\n\nfixture\n",
  );
  if (scenario === "tag") reference("refs/tags/archived", tag);
  if (scenario === "rename") {
    const renamed = tree([
      ...base(),
      `100755 blob ${blob("ordinary text\n")}\t.untracked.pfx`,
    ]);
    reference(
      "refs/heads/renamed",
      commit(renamed, [first.commit], "rename").commit,
    );
  }
  const second = commit(ordinary, [first.commit], "parallel");
  const parents =
    scenario === "merge"
      ? [commit(clean, [first.commit], "parallel left").commit, second.commit]
      : [first.commit];
  const candidate =
    scenario === "tested" || scenario === "merge"
      ? finding
      : scenario === "planning"
        ? tree(base("version: [\n"))
        : scenario === "incomplete"
          ? tree([...base(), `100644 blob ${blob("ordinary text\n")}\tgo.sum`])
          : clean;
  const tested = commit(candidate, parents, "tested");
  git(["update-ref", "--no-deref", "HEAD", tested.commit]);
  const zero = "0".repeat(tested.commit.length);
  const outgoing =
    scenario === "outgoing"
      ? `${[branch.commit, branch.commit, "refs/heads/new", zero].join(" ")}\n`
      : scenario === "multiple"
        ? [
            [second.commit, second.commit, "refs/heads/force", tested.commit],
            ["(delete)", zero, "refs/heads/old", first.commit],
            [tag, tag, "refs/tags/new", zero],
          ]
            .map((row) => `${row.join(" ")}\n`)
            .join("")
        : null;
  const authority: HistoryAuthority = { tested, refs, outgoing };
  return { authority, first };
}

export async function historyTrial(
  root: string,
  scenario: Scenario,
  platform: string,
  attempt: string,
) {
  const { authority, first } = buildHistory(root, scenario);
  const { tested } = authority;
  const view = await captureHistory(
    root,
    authority,
    new AbortController().signal,
  );
  const compared = scenario === "compared";
  const event = authority.outgoing
    ? "pre-push"
    : compared
      ? "push"
      : "workflow_dispatch";
  const invocation = establishInvocation(
    {
      repository,
      event,
      invocation: `${attempt}/history/${scenario}`,
      candidate: { kind: "committed", revision: tested },
    },
    platform,
    historyPolicyDigest,
    planDigest,
    view.digest,
  );
  async function ordinaryInputs(repo: GitRepository) {
    const selection = await selectComparison(repo, {
      repository,
      expected: tested.commit,
      comparison: compared
        ? { kind: "previous", before: first.commit }
        : { kind: "full" },
    });
    const trusted = await repo.snapshot({ kind: "committed", revision: first });
    let snapshot: Awaited<ReturnType<typeof repo.snapshot>> | undefined;
    const discovery = await acquireImpactDiscovery(repo, selection, {}, (s) => {
      if (
        s.identity.kind === "committed" &&
        s.identity.revision.commit === tested.commit
      )
        snapshot = s;
    });
    if (!snapshot) throw new Error("history-capture-missing");
    const provenance = {
      source: event === "pre-push" ? "operator-pin" : "host-authority",
      authority: "synthetic-owner",
      revision: first,
      run: invocation.binding.run,
    } as const;
    const baselines = [];
    if (compared) {
      if (
        selection.kind !== "compared" ||
        selection.comparisons.length !== 1 ||
        selection.comparisons[0]?.changes.length !== 0
      )
        throw new Error("history-comparison");
      const run = {
        ...invocation.binding.run,
        invocation: `${attempt}/baseline`,
        candidate: trusted.identity,
      };
      const previous = await planRepositoryValidation(
        repo,
        { run, platform, provenance: { ...provenance, run } },
        { kind: "hosted", selection: { kind: "full", tested: first } },
      );
      if (previous.status !== "planned") throw new Error("history-baseline");
      baselines.push(previous.plan.impact.context);
    }
    const inputs = {
      candidate: loadConfiguration(snapshot),
      trusted: loadConfiguration(trusted),
      provenance,
      impact: { kind: "hosted" as const, selection, baselines, ...discovery },
    };
    return { snapshot, inputs };
  }
  return { invocation, view, ordinaryInputs, authority };
}

export async function checkHistorySubstitutions(
  root: string,
  { invocation, view, authority }: Awaited<ReturnType<typeof historyTrial>>,
  attempt: string,
  delivery: ReportDelivery,
  host: HostObservation,
  signal: AbortSignal,
) {
  // Remove only the outgoing tag, keeping the force update and deletion.
  const stripped = await captureHistory(
    root,
    {
      ...authority,
      outgoing: `${authority.outgoing?.split("\n").slice(0, 2).join("\n")}\n`,
    },
    signal,
  );
  const { run, implementation } = invocation.binding;
  const cases = [
    ["manifest", run, stripped],
    ["attempt", { ...run, invocation: `${attempt}/retry` }, view],
  ] as const;
  return cases.map(([kind, requiredRun, required]) => {
    const expected = establishInvocation(
      requiredRun,
      implementation.commit,
      historyPolicyDigest,
      planDigest,
      required.digest,
    );
    const { work } = historyInput(expected, required);
    const { outcomes, errors } = reconcileEvidence([work], [delivery], [host]);
    const [row] = outcomes;
    // A mismatched scope invalidates both rows. A different work ID leaves
    // the retry without any matching evidence.
    const manifest = kind === "manifest";
    if (
      outcomes.length !== 1 ||
      (work.id === host.id) !== manifest ||
      work.scopeId === host.scopeId ||
      errors.length !== 2 ||
      errors[0] !== (manifest ? "malformed-host" : "unexpected-host") ||
      errors[1] !== (manifest ? "malformed-report" : "unexpected-report") ||
      row?.outcome !== (manifest ? "error" : "missing") ||
      row.reason !== (manifest ? "malformed-report" : "missing-host") ||
      !row.blocking ||
      row.host !== null ||
      row.execution !== null ||
      row.completion !== null ||
      row.contract !== null ||
      row.reportedCoverage !== null ||
      row.hostCoverage !== null ||
      row.coverageComplete !== null ||
      row.findings !== null
    ) {
      console.error(
        manifest ? "history_substitution=mismatch" : "stale_attempt=mismatch",
      );
      throw new Error("history-trial-mismatch");
    }
    return { kind, invocation: expected, work };
  });
}

export async function qualifyHistory(
  platform: string,
  attempt: string,
  cache: ReturnType<typeof localToolCache>,
  exchange: HostExchange,
  snapshots: readonly { host: HostObservation; delivery: ReportDelivery }[],
) {
  if (!shfmtTool) throw new Error("history-formatter-unavailable");
  const identities = new Set<string>();
  for (const scenario of historyScenarios) {
    const root = await mkdtemp("/tmp/ci-history-trial-");
    try {
      const trial = await historyTrial(root, scenario, platform, attempt);
      const { invocation, view, ordinaryInputs, authority } = trial;
      const config = await readFile(join(root, ".git/config"));
      const cancel = new AbortController();
      const client: HostExchange =
        scenario === "withdraw"
          ? (message, decide, deadline, signal, image) =>
              exchange(
                message,
                (held) => {
                  cancel.abort();
                  return decide(held);
                },
                deadline,
                signal,
                image,
              )
          : exchange;
      const scanner = await executeHistoryScanner(
        invocation,
        view,
        await provisionImage(imageTool, cache, "cache-only"),
        client,
        cancel.signal,
        scenario === "output-limit" || scenario === "withdraw"
          ? scenario
          : undefined,
      );
      const after = await captureHistory(
        root,
        authority,
        new AbortController().signal,
      );
      check(
        view.digest === after.digest &&
          config.equals(await readFile(join(root, ".git/config"))),
      );
      if (scenario === "withdraw") {
        check(
          cancel.signal.aborted &&
            scanner.code === "withdrawn" &&
            !scanner.delivery &&
            !scanner.host,
        );
        console.log(
          "history_cancellation=confirmed release=withheld retirement=confirmed",
        );
        continue;
      }
      if (
        !scanner.host ||
        !scanner.delivery ||
        scanner.receipts.length !== view.manifest.operands.length
      )
        throw new Error("history-evidence-incomplete");
      if (scenario === "multiple") {
        await checkHistorySubstitutions(
          root,
          trial,
          attempt,
          scanner.delivery,
          scanner.host,
          cancel.signal,
        );
        console.log("history_substitution=blocked stale_attempt=blocked");
      }
      const repo = await GitRepository.open(root);
      try {
        const { snapshot, inputs } = await ordinaryInputs(repo);
        const ordinary = await executeInternalAssignment(
          invocation,
          inputs,
          snapshot,
          shfmtTool,
          await provisionTool(shfmtTool, cache, "cache-only"),
          exchange,
        );
        const gate = evaluateAggregate(
          ordinary.invocation,
          ordinary.outcome,
          {
            taskHosts: ordinary.host ? [ordinary.host] : [],
            taskDeliveries: ordinary.delivery ? [ordinary.delivery] : [],
            scannerHosts: [scanner.host],
            scannerDeliveries: [scanner.delivery],
          },
          planDigest,
        );
        if (scenario === "clean") {
          check(snapshots.length === 2);
          for (const prior of snapshots) {
            const substituted = evaluateAggregate(
              ordinary.invocation,
              ordinary.outcome,
              {
                taskHosts: [ordinary.host],
                taskDeliveries: [ordinary.delivery],
                scannerHosts: [prior.host],
                scannerDeliveries: [prior.delivery],
              },
              planDigest,
            );
            check(
              substituted.decision === "blocked" &&
                substituted.evidenceErrors.scanner.length > 0,
            );
          }
          console.log("history_snapshot_modes=blocked");
        }
        const finding = [
          "initial",
          "tag",
          "rename",
          "tested",
          "merge",
          "outgoing",
          "multiple",
        ].includes(scenario);
        const error =
          scenario === "output-limit" ||
          scenario === "incomplete" ||
          scenario === "historical-policy";
        check(
          gate.scanner.outcome ===
            (finding ? "failed" : error ? "error" : "passed"),
        );
        check(
          gate.decision ===
            (scenario === "clean" || scenario === "compared"
              ? "passed"
              : "blocked"),
        );
        check(
          scanner.code ===
            (error
              ? scenario === "output-limit"
                ? "output-limit"
                : "incomplete-coverage"
              : "completed"),
        );
        if (!error)
          check(
            gate.scanner.evidence?.coverageComplete &&
              gate.scanner.evidence.findings?.length ===
                (finding ? (scenario === "merge" ? 2 : 1) : 0),
          );
        if (scenario === "planning")
          check(ordinary.outcome.status === "planning-failed");
        else if (scenario === "compared") {
          check(
            ordinary.outcome.status === "planned" &&
              ordinary.outcome.plan.impact.comparisonMode === "compared" &&
              ordinary.outcome.plan.impact.changedPaths?.length === 0 &&
              !ordinary.outcome.plan.impact.fallbacks.length &&
              !ordinary.outcome.plan.tasks.length &&
              !ordinary.original,
          );
        } else check(ordinary.validator === "formatted" && ordinary.original);
        console.log(
          `history_case=${scenario} scanner=${gate.scanner.outcome} aggregate=${gate.decision} commits=${view.manifest.commits.length} comparisons=${view.manifest.edges.length} retired=${scanner.receipts.length} manifest=${scanner.manifestDigest} scope=${scanner.host.scopeId} policy=${historyPolicyDigest} runtime=${planDigest(historyRuntime)}`,
        );
        for (const r of scanner.receipts) {
          for (const identity of [r.activation, r.recovery, r.assignment]) {
            check(!identities.has(identity));
            identities.add(identity);
          }
          console.log(
            `history_original=${r.empty} execution=${r.activation} recovery=${r.recovery} release=${r.assignment}`,
          );
        }
      } finally {
        await repo.close();
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
}

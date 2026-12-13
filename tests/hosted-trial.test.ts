import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { parse } from "yaml";
import {
  cases,
  establish,
  producers,
  type Role,
  type Trial,
} from "../experiments/hosted/action/authority.ts";
import {
  acknowledge,
  aggregate,
  type Edge,
  type Edges,
  encode,
  publication,
  record,
} from "../experiments/hosted/action/evidence.ts";
import {
  observe,
  type Snapshot,
} from "../experiments/hosted/action/service.ts";
import { fingerprint, run } from "../experiments/hosted/action/main.ts";

const base = "experiments/hosted/";
function file(path: string) {
  return readFileSync(base + path, "utf8");
}
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const inventory = [
  "action.yml",
  "index.mjs",
  "authority.ts",
  "service.ts",
  "evidence.ts",
  "main.ts",
]
  .map((f) => `${base}action/${f}`)
  .concat("src/adapters/plan-digest.ts");
const component = hash(
  inventory.map((f) => `${hash(readFileSync(f, "utf8"))}  ${f}\n`).join(""),
);
const release = "3".repeat(40);
const tested = "7".repeat(40);
const root = {
  repository: "example-owner/b2-consumer",
  repositoryId: "15",
  ownerId: "29",
  workflowId: "53",
  callerSha: tested,
  callerDigest: hash(file("caller.yml").replace("0".repeat(40), release)),
  platform: "example-owner/b2-platform",
  release,
  component,
  event: "workflow_dispatch",
  ref: "refs/heads/main",
  tested,
  head: tested,
  scenario: "complete",
};
const definition = `${root.platform}/.github/workflows/trial.yml@${release}`;
const roles: Role[] = [...producers, "gate"];
const checks = {
  planner: 403,
  scanner: 419,
  static: 467,
  project: 499,
  gate: 503,
};
function env(role: Role, scenario = "complete"): NodeJS.ProcessEnv {
  return {
    TRIAL: JSON.stringify({ ...root, scenario }),
    GITHUB_REPOSITORY: root.repository,
    GITHUB_REF: root.ref,
    CALLER: `${root.repository}/.github/workflows/caller.yml@${root.ref}`,
    CALLER_SHA: tested,
    TESTED: tested,
    EVENT: root.event,
    REPOSITORY_ID: "15",
    OWNER_ID: "29",
    RUN_ID: "71",
    ATTEMPT: "2",
    ROLE: role,
    JOB_KEY: role,
    CHECK: String(checks[role]),
    DEFINER: root.platform,
    FILE: ".github/workflows/trial.yml",
    RELEASE: release,
    DEFINITION: definition,
  };
}
function route(t: Trial) {
  return [
    t.repositoryId,
    t.run,
    t.attempt,
    t.check,
    t.platform,
    ".github/workflows/trial.yml",
    t.release,
    t.definition,
  ].join("|");
}
function rows(self: Role) {
  return roles.map((role, i) => ({
    id: 900 + i,
    run_id: 71,
    run_attempt: 2,
    head_sha: tested,
    check_run_url:
      "https://api.github.com/repos/" +
      root.repository +
      "/check-runs/" +
      checks[role],
    name: "identical ignored display",
    status: self === role ? "in_progress" : "completed",
    conclusion: self === role ? null : "success",
  }));
}
function attempt() {
  return {
    id: 71,
    run_attempt: 2,
    workflow_id: 53,
    path: ".github/workflows/caller.yml",
    head_sha: tested,
    event: root.event,
    status: "in_progress",
    conclusion: null,
    check_suite_id: 37,
    repository: { id: 15, full_name: root.repository, owner: { id: 29 } },
    referenced_workflows: [{ path: definition, sha: release }],
  };
}

const token = "do-not-emit";
const noWait = async () => {};
type Page = { total_count: number; jobs: ReturnType<typeof rows> };
function mockApi(
  self: Role,
  change?: (page: Page, n: number, round: number) => void,
  metadata = attempt(),
  inventory: (round: number) => ReturnType<typeof rows> = () => rows(self),
) {
  let round = 0;
  const calls: string[] = [];
  const request: typeof fetch = async (url, options) => {
    const prefix =
      "https://api.github.com/repos/example-owner/b2-consumer/actions/runs/71/attempts/2";
    assert.ok(typeof url === "string" && url.startsWith(prefix));
    assert.equal(options?.method, "GET");
    assert.equal(options.redirect, "error");
    assert.ok(options.signal);
    const headers = new Headers(options.headers);
    assert.equal(headers.get("authorization"), `Bearer ${token}`);
    assert.equal(headers.get("x-github-api-version"), "2026-03-10");
    calls.push(url);
    if (url === prefix) {
      round++;
      return Response.json(metadata);
    }
    assert.match(url.slice(prefix.length), /^\/jobs\?per_page=2&page=[1-8]$/);
    const n = Number(url.at(-1));
    const jobs = inventory(round);
    const page = {
      total_count: jobs.length,
      jobs: jobs.slice(n * 2 - 2, n * 2),
    };
    change?.(page, n, round);
    return Response.json(page, {
      headers: { Link: '<https://untrusted.invalid>; rel="next"' },
    });
  };
  return { request, calls };
}

test("inert assets have one literal call, separate scanner, exact protected expressions and direct edges", () => {
  const caller = parse(file("caller.yml"));
  assert.deepEqual(caller.on, { workflow_dispatch: null });
  assert.deepEqual(caller.permissions, {});
  assert.deepEqual(caller.jobs, {
    trial: {
      permissions: { actions: "read" },
      uses: `${root.platform}/.github/workflows/trial.yml@${"0".repeat(40)}`,
    },
  });
  const yaml = parse(file("trial.yml"));
  assert.deepEqual(Object.keys(yaml), [
    "name",
    "on",
    "permissions",
    "env",
    "jobs",
  ]);
  assert.deepEqual(yaml.on, { workflow_call: null });
  assert.deepEqual(yaml.permissions, {});
  assert.deepEqual(Object.keys(yaml.jobs), roles);
  const expression = (s: string) => `\${{ ${s} }}`;
  const expressions = (values: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, expression(v)]),
    );
  assert.deepEqual(
    yaml.env,
    expressions({
      TRIAL: "vars.B2_AUTHORITY",
      CALLER: "github.workflow_ref",
      CALLER_SHA: "github.workflow_sha",
      REPOSITORY_ID: "github.repository_id",
      OWNER_ID: "github.repository_owner_id",
      EVENT: "github.event_name",
      TESTED: "github.sha",
      RUN_ID: "github.run_id",
      ATTEMPT: "github.run_attempt",
    }),
  );
  for (const role of roles) {
    const deps =
      role === "gate"
        ? producers
        : role === "static" || role === "project"
          ? ["planner"]
          : [];
    const expected: Record<string, string> = {
      JOB_KEY: "github.job",
      CHECK: "job.check_run_id",
      DEFINER: "job.workflow_repository",
      FILE: "job.workflow_file_path",
      RELEASE: "job.workflow_sha",
      DEFINITION: "job.workflow_ref",
    };
    if (deps.length) expected.READ_TOKEN = "github.token";
    for (const d of deps)
      for (const field of ["result", "route", "report"]) {
        expected[`${d}_${field}`.toUpperCase()] =
          `needs.${d}.${field === "result" ? "" : "outputs."}${field}`;
      }
    const outputs = expressions({
      route:
        "format('{0}|{1}|{2}|{3}|{4}|{5}|{6}|{7}', github.repository_id, github.run_id, github.run_attempt, job.check_run_id, job.workflow_repository, job.workflow_file_path, job.workflow_sha, job.workflow_ref)",
      report: "steps.publish.outputs.report",
    });
    assert.deepEqual(yaml.jobs[role], {
      "runs-on": "ubuntu-24.04",
      "timeout-minutes": 3,
      permissions: deps.length ? { actions: "read" } : {},
      ...(deps.length ? { needs: deps, if: expression("!cancelled()") } : {}),
      ...(role === "gate" ? {} : { outputs }),
      steps: [
        {
          id: "publish",
          uses: "$/experiments/hosted/action",
          env: { ROLE: role, ...expressions(expected) },
        },
      ],
    });
  }
  for (const path of ["action", "decoy"])
    assert.deepEqual(parse(file(`${path}/action.yml`)).runs, {
      using: "node24",
      main: "index.mjs",
    });
  assert.match(file("decoy/index.mjs"), /b2-consumer-decoy/);
  assert.notEqual(file("action/index.mjs"), file("decoy/index.mjs"));
});

test("owner record, component, caller and defining contexts precede any use of evidence", () => {
  const good = env("planner");
  for (const key of Object.keys(good))
    assert.throws(() => establish({ ...good, [key]: "unexpected" }), key);
  for (const change of [
    { component: "f".repeat(64) },
    { callerSha: "b".repeat(40) },
    { extra: true },
    { scenario: "other" },
    { release: tested },
  ])
    assert.throws(() =>
      establish({ ...good, TRIAL: JSON.stringify({ ...root, ...change }) }),
    );
  for (const field of ["GITHUB_ACTION_REPOSITORY", "GITHUB_ACTION_REF"])
    assert.throws(() => establish({ ...good, [field]: "decoy" }), /component/);
  for (const bad of ["0", "02", "1e3", "9007199254740992", "-1", "1\n"])
    assert.throws(() => establish({ ...good, CHECK: bad }));
  assert.throws(() =>
    establish({
      ...good,
      TRIAL: JSON.stringify(root).replace("{", '{"scenario":"empty",'),
    }),
  );
});

function graph(scenario = "complete", attempt = "2", run = "71") {
  const context = (role: Role) =>
    establish({ ...env(role, scenario), ATTEMPT: attempt, RUN_ID: run });
  const service = (role: Role): Snapshot => ({
    suite: "37",
    jobs: rows(role).map((r, i) => ({
      check: String(checks[roles[i] as Role]),
      rest: String(r.id),
      status: r.status,
      conclusion: r.conclusion,
    })),
  });
  function edge(t: Trial, body: ReturnType<typeof record>): Edge {
    return { route: route(t), report: encode(body), result: "success" };
  }
  const planner = context("planner");
  const plan = edge(planner, publication(planner));
  const scanner = context("scanner");
  const worker = (role: "static" | "project") =>
    edge(context(role), acknowledge(context(role), plan, service(role)));
  const edges: Edges = {
    planner: plan,
    scanner: edge(scanner, publication(scanner)),
    static: worker("static"),
    project: worker("project"),
  };
  const jobs = service("gate");
  return {
    context,
    service,
    edges,
    jobs,
    decide: () => aggregate(context("gate"), edges, jobs),
  };
}

test("zero is explicit on both channels and scan remains obligatory", () => {
  for (const scenario of ["complete", "empty"]) {
    const { decide, edges } = graph(scenario);
    assert.deepEqual(decide(), {
      decision: "passed",
      scan: "clean",
      errors: [],
    });
    for (const role of ["static", "project"] as const) {
      const body = JSON.parse(
        Buffer.from(edges[role].report, "base64url").toString(),
      );
      assert.equal(body.count, scenario === "empty" ? 0 : 1);
      assert.equal(
        body.disposition,
        scenario === "empty" ? "zero" : "acknowledged",
      );
      assert.equal(
        body.operation,
        JSON.parse(Buffer.from(edges.planner.report, "base64url").toString())
          .operation,
      );
    }
    edges.scanner.report = "";
    assert.equal(decide().decision, "blocked");
  }
});

test("complete byte comparison refuses non-canonical, duplicate, oversized and rehashed records before acknowledgement", () => {
  const { edges, context, service, decide } = graph();
  const t = context("planner");
  const selected = publication(t);
  const second = record(t, "planner", t.check, t.check, 2);
  assert.equal(selected.manifest, second.manifest);
  assert.notEqual(selected.operation, second.operation);
  const body = Buffer.from(edges.planner.report, "base64url").toString();
  const wire = (s: string) => Buffer.from(s).toString("base64url");
  for (const report of [
    "",
    "%",
    "A".repeat(8193),
    `${edges.planner.report}=`,
    wire("{"),
    wire(body + body),
    wire(body.replace("{", '{"version":1,')),
    wire(body.replace("{", '{"unexpected":1,')),
    wire(body.replace('"version":1', '"version":2')),
    encode(second),
    encode({ ...selected, count: 0 }),
    encode({ ...selected, work: [...selected.work, ...selected.work] }),
    encode({
      ...selected,
      work: selected.work.map((w) => ({ ...w, scope: "e".repeat(64) })),
    }),
    edges.scanner.report,
  ]) {
    edges.planner.report = report;
    for (const role of ["static", "project"] as const)
      assert.throws(() =>
        acknowledge(context(role), edges.planner, service(role)),
      );
    assert.equal(decide().decision, "blocked");
    assert.equal(decide().scan, "clean");
  }
});

test("complete stale edges and valid bodies cannot be replayed against a new run, route or attempt", () => {
  for (const old of [graph("complete", "1"), graph("complete", "2", "81")])
    for (const role of producers)
      for (const part of ["route", "report", "both"]) {
        const { edges, decide, context, service } = graph();
        if (part === "both") edges[role] = old.edges[role];
        else if (part === "report") edges[role].report = old.edges[role].report;
        else edges[role].route = old.edges[role].route;
        if (role === "planner")
          assert.throws(() =>
            acknowledge(context("static"), edges.planner, service("static")),
          );
        assert.equal(decide().decision, "blocked");
      }
});

test("the fixed route is required even with a valid digest and a successful sibling job", () => {
  const { edges, decide, context, service } = graph();
  edges.planner.route = edges.scanner.route;
  assert.throws(() =>
    acknowledge(context("project"), edges.planner, service("project")),
  );
  assert.equal(decide().decision, "blocked");
  const same = graph();
  same.edges.static.report = graph().edges.static.report;
  // Source of an identical byte string is unobservable if the protected
  // publisher itself lies. There is no synthetic publisher credential.
  assert.equal(same.decide().decision, "passed");
});

test("contradictory and unsuccessful terminal states block even with prior outputs", () => {
  for (const status of ["skipped", "cancelled", "failure", "neutral"])
    for (const role of producers) {
      const { edges, jobs, decide, service, context } = graph();
      const row = jobs.jobs.find((j) => j.check === String(checks[role]));
      assert.ok(row);
      row.conclusion = status;
      assert.equal(decide().decision, "blocked");
      edges[role].result = status;
      assert.equal(decide().decision, "blocked");
      if (role !== "scanner") assert.equal(decide().scan, "clean");
      if (role === "planner") {
        const observed = service("project");
        observed.jobs[0] = row;
        assert.throws(() =>
          acknowledge(context("project"), edges.planner, observed),
        );
      }
    }
});

test("attempt-specific reads join check URLs and distinct REST IDs across complete pages", async () => {
  const t = establish(env("gate"));
  const api = mockApi("gate");
  const result = await observe(t, undefined, token, api.request, noWait);
  assert.equal(result.round, 2);
  assert.equal(api.calls.length, 10);
  assert.deepEqual(
    result.jobs.map((j) => [j.check, j.rest]),
    [
      ["403", "900"],
      ["419", "901"],
      ["467", "902"],
      ["499", "903"],
      ["503", "904"],
    ],
  );
  const partial = mockApi("static", (page, n) => {
    page.total_count = 3;
    if (n === 2) page.jobs.pop();
    if (n === 3) page.jobs = [];
  });
  const visible = await observe(
    establish(env("static")),
    "403",
    token,
    partial.request,
    noWait,
  );
  assert.equal(visible.jobs.length, 3);
});

test("allow visibility lag within three reads, never an unsettled or contradictory planner", async () => {
  const t = establish(env("project"));
  for (const settle of [true, false]) {
    const api = mockApi("project", ({ jobs }, n, r) => {
      const plan = jobs[0];
      if (plan && n === 1 && (r === 1 || !settle)) {
        plan.status = "in_progress";
        plan.conclusion = null;
      }
    });
    const read = observe(t, "403", token, api.request, noWait);
    if (settle) assert.equal((await read).round, 3);
    else await assert.rejects(read, /visibility/);
    assert.equal(api.calls.length, 15);
  }
  const changed = mockApi("project", ({ jobs }, n, r) => {
    if (jobs[0] && n === 1 && r === 2) jobs[0].conclusion = "failure";
  });
  await assert.rejects(
    observe(t, "403", token, changed.request, noWait),
    /unstable/,
  );
});

test("unknown, missing, repeated, foreign, truncated and contradictory service rows fail closed", async () => {
  const t = establish(env("gate"));
  for (const fault of [
    "extra",
    "missing",
    "partial",
    "tail",
    "total",
    "check",
    "job",
    "url",
    "job-run",
    "job-attempt",
    "head",
    "self",
    "status",
    "unmatched",
  ]) {
    const api = mockApi("gate", (page, n) => {
      const first = page.jobs[0];
      if (fault === "extra") page.total_count = 6;
      if (fault === "missing") {
        page.total_count = 4;
        if (n === 3) page.jobs = [];
      }
      if (fault === "tail" && n === 4) page.jobs = rows("gate");
      if (fault === "self" && n === 3 && first)
        Object.assign(first, { status: "completed", conclusion: "success" });
      if (!first || n !== 2) return;
      if (fault === "partial") page.jobs.pop();
      if (fault === "total") page.total_count = 4;
      if (fault === "check")
        first.check_run_url = first.check_run_url.replace("467", "403");
      if (fault === "job") first.id = 900;
      if (fault === "url") first.check_run_url += "?different";
      if (fault === "job-run") first.run_id++;
      if (fault === "job-attempt") first.run_attempt--;
      if (fault === "head") first.head_sha = release;
      if (fault === "status") first.conclusion = null;
      if (fault === "unmatched")
        first.check_run_url = first.check_run_url.replace("467", "123");
    });
    const read = observe(t, undefined, token, api.request, noWait);
    if (fault === "unmatched")
      assert.equal(aggregate(t, graph().edges, await read).decision, "blocked");
    else await assert.rejects(read);
  }
  for (const change of [
    { run_attempt: 1 },
    { id: 72 },
    { workflow_id: 43 },
    { event: "push" },
    { path: "alternative" },
    { head_sha: release },
    { repository: { id: 1 } },
    { referenced_workflows: [] },
    { referenced_workflows: [{ path: definition, sha: tested }] },
  ]) {
    const data = Object.assign(attempt(), change);
    await assert.rejects(
      observe(
        t,
        undefined,
        token,
        mockApi("gate", undefined, data).request,
        noWait,
      ),
    );
  }
});

test("metadata access fails on denial, invalid UTF-8, excessive size, depth and duplicate or lossy IDs", async () => {
  const t = establish(env("static"));
  for (const response of [
    new Response(token, { status: 403 }),
    new Response(token, { status: 302 }),
    new Response(new Uint8Array([0xff])),
    new Response("X".repeat(1048577)),
    new Response("[".repeat(40)),
    new Response('{"id":1,"\\u0069d":1}'),
    new Response('{"id":9007199254740993}'),
    new Response('{"id":71.00000000000000001}'),
  ]) {
    await assert.rejects(
      observe(t, "403", token, async () => response, noWait),
    );
  }
});

interface Variation {
  denied?: boolean;
  input?: (role: Role, input: NodeJS.ProcessEnv) => void;
  inventory?: (role: Role, round: number, jobs: Page["jobs"]) => Page["jobs"];
  metadata?: (role: Role) => ReturnType<typeof attempt>;
}

function harness(t: TestContext) {
  const path = mkdtempSync(join(tmpdir(), "b2-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const output = join(path, "output");
  const logs: string[] = [];
  t.mock.method(console, "log", (line: string) => logs.push(line));
  return async (scenario: string, variation: Variation = {}) => {
    const edges: NodeJS.ProcessEnv = {};
    const outcomes = new Map<Role, string>();
    const diagnostics = new Map<Role, string[]>();
    for (const role of roles) {
      logs.length = 0;
      writeFileSync(output, "");
      const input = {
        ...env(role, scenario),
        ...edges,
        READ_TOKEN: token,
        GITHUB_OUTPUT: output,
      };
      variation.input?.(role, input);
      const api = mockApi(
        role,
        undefined,
        variation.metadata?.(role),
        (round) => {
          const jobs = rows(role);
          for (const j of jobs) {
            const key = roles[j.id - 900];
            if (key && outcomes.has(key))
              j.conclusion = outcomes.get(key) ?? null;
          }
          return variation.inventory?.(role, round, jobs) ?? jobs;
        },
      );
      const status = await run(
        input,
        variation.denied
          ? async () => new Response(token, { status: 403 })
          : api.request,
        noWait,
      );
      const written = readFileSync(output, "utf8");
      diagnostics.set(role, logs.slice());
      assert.doesNotMatch(
        logs.join(" "),
        /do-not-emit|identical ignored display/,
      );
      assert.ok(Buffer.byteLength(logs.join(" ")) < 32768);
      if (role === "gate") {
        assert.equal(written, "");
        return { status, lines: logs.slice(), edges, diagnostics };
      }
      outcomes.set(role, status === 0 ? "success" : "failure");
      const prefix = role.toUpperCase();
      edges[`${prefix}_RESULT`] = outcomes.get(role);
      edges[`${prefix}_ROUTE`] = route(establish(input));
      if (written) assert.match(written, /^report=[A-Za-z0-9_-]{1,8192}\n$/);
      edges[`${prefix}_REPORT`] = written.slice(7).trim();
    }
    throw Error("missing gate");
  };
}

test("installed action logic publishes no acknowledgement on refusal and never greens a rejected validation", async (t) => {
  const invoke = harness(t);
  for (const scenario of cases) {
    const { status, lines, edges } = await invoke(scenario);
    const accepted = scenario === "complete" || scenario === "empty";
    const interrupted = scenario === "no-final" || scenario === "hold-gate";
    assert.equal(status, accepted ? 0 : 1, scenario);
    assert.equal(
      lines.filter((s) => s.startsWith("aggregate=")).length,
      interrupted ? 0 : 1,
      scenario,
    );
    if (!interrupted)
      assert.ok(
        lines.some((s) =>
          s.includes(
            "scan=" +
              (scenario === "planner-finding"
                ? "finding"
                : scenario === "no-scan"
                  ? "missing"
                  : "clean"),
          ),
        ),
        scenario,
      );
    const refused =
      [
        "planner-fails",
        "planner-finding",
        "no-plan",
        "publisher-second",
        "worker-second",
        "other-run",
        "old-attempt",
        "contradiction",
      ].includes(scenario) || scenario.startsWith("wrong-");
    assert.equal(
      !!edges.STATIC_REPORT,
      !refused && scenario !== "no-ack",
      scenario,
    );
    assert.equal(!!edges.PROJECT_REPORT, !refused, scenario);
    if (scenario === "hold-publish")
      assert.equal(edges.STATIC_RESULT, "failure");
    if (scenario === "hold-gate")
      assert.ok(lines.includes("finalisation-window"));
  }
  const denied = await invoke("complete", { denied: true });
  assert.equal(denied.status, 1);
  assert.ok(!denied.edges.STATIC_REPORT && !denied.edges.PROJECT_REPORT);
  assert.match(denied.lines.join(" "), /http-403/);
});

test("equal file and archive digests do not distinguish a second upload from the retained receipt", () => {
  const receipt = {
    id: "81",
    size: 120,
    file: hash("same"),
    archive: hash("same archive"),
  };
  const other = { ...receipt, id: "82" };
  // Design control only. An exact ID helps only while the original return
  // survives independently. No uploader identity is supplied by this model.
  const matches = (expected: typeof receipt, candidate: typeof receipt) =>
    expected.id === candidate.id &&
    candidate.size === expected.size &&
    candidate.file === hash("same") &&
    candidate.archive === expected.archive;
  assert.ok(matches(receipt, receipt));
  assert.ok(!matches(receipt, other));
  assert.ok(matches(other, other));
});

test("a PR service head is checked separately from the observed tested merge", async () => {
  const ref = "refs/pull/4/merge";
  const head = "a".repeat(40);
  const pr = { ...root, event: "pull_request", ref, head };
  const trial = establish({
    ...env("gate"),
    TRIAL: JSON.stringify(pr),
    GITHUB_REF: ref,
    EVENT: pr.event,
    CALLER: `${root.repository}/.github/workflows/caller.yml@${ref}`,
  });
  const api = mockApi(
    "gate",
    ({ jobs }) => {
      for (const job of jobs) job.head_sha = head;
    },
    { ...attempt(), event: pr.event, head_sha: head },
  );
  assert.equal(
    (await observe(trial, undefined, token, api.request, noWait)).round,
    2,
  );
  await assert.rejects(
    observe(
      trial,
      undefined,
      token,
      mockApi("gate", undefined, { ...attempt(), event: pr.event }).request,
      noWait,
    ),
    /attempt/,
  );
});

test("losing the worker's own check or the completed planner cannot authorise work", async () => {
  const { context, service, edges } = graph();
  for (const role of ["static", "project"] as const) {
    for (const check of [checks.planner, checks[role]]) {
      const api = mockApi(role, ({ jobs }) => {
        for (const row of jobs)
          if (row.check_run_url.endsWith(`/${check}`))
            row.check_run_url = row.check_run_url.replace(String(check), "800");
      });
      await assert.rejects(
        observe(context(role), "403", token, api.request, noWait),
        /visibility/,
      );
      const observed = service(role);
      observed.jobs = observed.jobs.filter((j) => j.check !== String(check));
      assert.throws(() => acknowledge(context(role), edges.planner, observed));
    }
  }
});

test("gate preserves independent scanner evidence on stable incomplete attempts", async (t) => {
  const invoke = harness(t);
  const prior = graph("complete", "1").edges;
  for (const [scenario, missing, expected, code] of [
    ["complete", ["static"], "clean", "static-row-missing"],
    ["planner-finding", ["project"], "finding", "project-row-missing"],
    ["complete", ["planner"], "clean", "planner-row-missing"],
    ["complete", ["scanner"], "missing", "scanner-row-missing"],
    ["complete", ["planner", "static", "project"], "clean", "planner-route"],
    [
      "complete",
      ["planner", "static", "project", "scanner"],
      "missing",
      "scanner-route",
    ],
  ] as const) {
    const omitted = new Set<Role>(missing);
    const { status, lines } = await invoke(scenario, {
      inventory: (role, _, jobs) =>
        role === "gate"
          ? jobs.filter((j) => !omitted.has(roles[j.id - 900] as Role))
          : jobs,
      input(role, input) {
        if (role !== "gate" || missing.length < 3) return;
        // A partial rerun can retain successful old dependency outputs.
        for (const key of missing) {
          input[`${key.toUpperCase()}_ROUTE`] = prior[key].route;
          input[`${key.toUpperCase()}_REPORT`] = prior[key].report;
        }
      },
    });
    assert.equal(status, 1);
    const decisions = lines.filter((s) => s.startsWith("aggregate="));
    assert.equal(decisions.length, 1);
    assert.ok(decisions[0]?.startsWith(`aggregate=blocked scan=${expected} `));
    assert.ok(decisions[0]?.includes(code), code);
    assert.ok(lines.some((s) => s.includes("reads=3")));
  }
  for (const [scenario, key] of [
    ["gate-second", "PLANNER_ROUTE"],
    ["incomplete", "STATIC_ROUTE"],
  ] as const) {
    const result = await invoke(scenario, {
      input(role, input) {
        if (role === "gate") delete input[key];
      },
    });
    assert.equal(result.status, 1);
    assert.match(
      result.lines.join(" "),
      /aggregate=blocked scan=clean errors=.*route-missing/,
    );
  }
});

test("gate withholds scanner credit for a pending, misattributed, stale or altered scan", async (t) => {
  const invoke = harness(t);
  for (const [fault, code] of Object.entries({
    pending: "scanner-row-pending",
    duplicate: "static-duplicate",
    old: "scanner-content",
    scope: "scanner-content",
    failure: "scanner-outcome",
  })) {
    const { status, lines } = await invoke("complete", {
      inventory(role, _, jobs) {
        if (role !== "gate") return jobs;
        if (fault === "pending")
          Object.assign(jobs[1] ?? {}, {
            status: "in_progress",
            conclusion: null,
          });
        return jobs.filter((j) => j.id !== 903);
      },
      input(role, input) {
        if (role !== "gate") return;
        if (fault === "duplicate") input.STATIC_ROUTE = input.SCANNER_ROUTE;
        if (fault === "old")
          input.SCANNER_REPORT = graph("complete", "1").edges.scanner.report;
        if (fault === "failure") input.SCANNER_RESULT = "failure";
        if (fault === "scope") {
          const scan = publication(establish(env("scanner")));
          scan.work = scan.work.map((w) => ({ ...w, scope: "9".repeat(64) }));
          input.SCANNER_REPORT = encode(scan);
        }
      },
    });
    assert.equal(status, 1);
    assert.match(
      lines.join(" "),
      /aggregate=blocked scan=(missing|unverified)/,
    );
    assert.ok(lines.at(-1)?.includes(code), fault);
  }
});

test("globally invalid gate observations never credit an otherwise clean scan", async (t) => {
  const invoke = harness(t);
  for (const fault of [
    "references-path",
    "references-sha",
    "references-ref",
    "attempt-identity",
    "unstable-membership",
    "unstable-observation",
    "duplicate-job",
    "service-job",
  ]) {
    const { status, lines } = await invoke("complete", {
      metadata(role) {
        const data = attempt();
        if (role === "gate") {
          const ref = data.referenced_workflows[0];
          assert.ok(ref);
          if (fault === "references-path") ref.path = token;
          if (fault === "references-sha") ref.sha = tested;
          if (fault === "references-ref") Object.assign(ref, { ref: token });
          if (fault === "attempt-identity") data.run_attempt--;
        }
        return data;
      },
      inventory(role, round, jobs) {
        if (role !== "gate") return jobs;
        const row = jobs[2];
        assert.ok(row);
        if (fault === "unstable-membership" && round > 1) row.id = 911;
        if (fault === "unstable-observation" && round < 3)
          Object.assign(row, {
            status: round === 1 ? "queued" : "in_progress",
            conclusion: null,
          });
        if (fault === "duplicate-job") row.id = 901;
        if (fault === "service-job") row.run_attempt = 1;
        return jobs;
      },
    });
    assert.equal(status, 1);
    assert.deepEqual(
      lines.filter((s) => s.startsWith("aggregate=")),
      [`aggregate=blocked scan=unverified errors=${fault}`],
    );
  }
});

test("workers acknowledge while the scanner and sibling progress between reads", async (t) => {
  const invoke = harness(t);
  for (const delayed of [false, true]) {
    const result = await invoke("complete", {
      inventory(role, round, jobs) {
        if (role !== "static" && role !== "project") return jobs;
        for (const job of jobs) {
          if (job.id === 900 && delayed && round === 1)
            Object.assign(job, { status: "in_progress", conclusion: null });
          if (job.id === 901 || job.id === (role === "static" ? 903 : 902)) {
            if (round < 3)
              Object.assign(job, {
                status: round === 1 ? "queued" : "in_progress",
                conclusion: null,
              });
          }
        }
        return jobs;
      },
    });
    assert.equal(result.status, 0);
    for (const role of ["static", "project"] as const) {
      const lines = result.diagnostics.get(role)?.join(" ") ?? "";
      assert.ok(lines.includes(delayed ? "reads=3" : "reads=2"));
      assert.match(lines, /published=acknowledged/);
    }
  }
});

test("worker projections still reject global contradictions and active state reversal before publication", async (t) => {
  const invoke = harness(t);
  for (const fault of [
    "disappear",
    "reassign",
    "foreign",
    "duplicate",
    "terminal",
    "reverse",
    "extra",
    "planner",
  ]) {
    const { edges, status } = await invoke("complete", {
      inventory(role, round, jobs) {
        if (role !== "static" && role !== "project") return jobs;
        const [plan, scan] = jobs;
        assert.ok(plan && scan);
        if (fault === "reverse")
          Object.assign(plan, {
            status: round === 1 ? "in_progress" : "queued",
            conclusion: null,
          });
        if (round === 1) return jobs;
        if (fault === "reassign") scan.id = 944;
        if (fault === "foreign") scan.run_attempt--;
        if (fault === "duplicate") scan.id = plan.id;
        if (fault === "terminal") scan.conclusion = "failure";
        if (fault === "planner") plan.id = 944;
        if (fault === "extra") jobs.push({ ...scan, id: 944 });
        return fault === "disappear" ? jobs.filter((j) => j !== scan) : jobs;
      },
    });
    assert.equal(status, 1);
    for (const key of ["STATIC", "PROJECT"]) {
      assert.equal(edges[`${key}_RESULT`], "failure", fault);
      assert.equal(edges[`${key}_REPORT`], "", fault);
    }
  }
});

test("publisher and receiver fingerprint the exact encoded UTF-8 bytes", async (t) => {
  assert.equal(
    fingerprint("YWJj"),
    "35d95694d3f160215db293c7899daa5907837838fb4b8119ed713e32446c1266",
  );
  const { edges, diagnostics } = await harness(t)("complete");
  for (const key of producers) {
    const report = edges[`${key.toUpperCase()}_REPORT`];
    assert.ok(report);
    const expected = `report=${hash(report)}`;
    assert.ok(diagnostics.get(key)?.some((line) => line.endsWith(expected)));
    assert.ok(
      diagnostics
        .get("gate")
        ?.some(
          (line) => line.startsWith(`edge=${key} `) && line.endsWith(expected),
        ),
    );
  }
});

test("first-run refusals identify fixed context fields and inventory without disclosing values", async (t) => {
  const invoke = harness(t);
  for (const key of [
    "DEFINER",
    "FILE",
    "RELEASE",
    "DEFINITION",
    "CALLER",
    "CALLER_SHA",
    "component",
  ]) {
    const { status, lines } = await invoke("complete", {
      input(role, input) {
        if (role !== "gate") return;
        if (key === "component")
          input.TRIAL = JSON.stringify({ ...root, component: "0".repeat(64) });
        else input[key] = key.startsWith("CALLER") ? token : "";
      },
    });
    assert.equal(status, 1);
    const code =
      key === "component"
        ? "component-inventory-mismatch"
        : key.startsWith("CALLER")
          ? `mismatch-${key}`
          : `missing-${key}`;
    assert.deepEqual(lines, [`refused=identity code=${code}`]);
  }
});

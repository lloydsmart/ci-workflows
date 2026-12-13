import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import {
  establish,
  producers,
  Refusal,
  requireFact,
  type Producer,
  type Trial,
} from "./authority.ts";
import {
  acknowledge,
  aggregate,
  type Edges,
  encode,
  publication,
  record,
  source,
} from "./evidence.ts";
import { observe } from "./service.ts";

function dependencies(env: NodeJS.ProcessEnv): Edges {
  function edge(role: Producer) {
    const prefix = role.toUpperCase();
    return {
      route: env[`${prefix}_ROUTE`] ?? "",
      report: env[`${prefix}_REPORT`] ?? "",
      result: env[`${prefix}_RESULT`] ?? "",
    };
  }
  return {
    planner: edge("planner"),
    scanner: edge("scanner"),
    static: edge("static"),
    project: edge("project"),
  };
}

// An absent or invalid ordinary route already fails reconciliation. Leave
// that edge intact for the gate instead of aborting before it checks the scan.
function controlCheck(t: Trial, edge: Edges[Producer]) {
  try {
    return source(t, edge);
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return undefined;
  }
}

// Negative controls vary only the observation under test. The unmodified
// workflow expression and service response remain available for comparison.
function vary(t: Trial, edges: Edges) {
  const { scenario, role } = t;
  if (role === "gate") {
    if (scenario === "swap") edges.static.report = edges.project.report;
    if (scenario === "duplicate") edges.project = edges.static;
  } else if (scenario === "contradiction") {
    edges.planner.result = "failure";
  }
  if (scenario === (role === "gate" ? "gate-second" : "worker-second")) {
    const planner = controlCheck(t, edges.planner);
    if (planner)
      edges.planner.report = encode(record(t, "planner", planner, planner, 2));
  }
}

export function fingerprint(report: string) {
  return createHash("sha256").update(report, "utf8").digest("hex");
}

// Observe carry-over even when the current attempt cannot supply a full
// snapshot. These are fingerprints of unverified inputs, never credentials.
function traceEdges(t: Trial, edges: Edges) {
  for (const role of producers) {
    if (role !== "planner" && t.role !== "gate") continue;
    const { route, report } = edges[role];
    const [, run, attempt, check] = route.length <= 512 ? route.split("|") : [];
    const ids = [run, attempt, check].map((v) =>
      v && /^[1-9][0-9]{0,15}$/.test(v) ? v : "unknown",
    );
    const observed =
      report.length && report.length <= 8192 && /^[A-Za-z0-9_-]+$/.test(report)
        ? fingerprint(report)
        : "unavailable";
    console.log(
      `edge=${role} run/attempt/check=${ids.join("/")} report=${observed}`,
    );
  }
}

// Test callers supply a mock HTTP implementation. The installed entry point
// always uses the runner's fetch and command file. No fixture metadata path.
export async function run(
  env: NodeJS.ProcessEnv,
  request: typeof fetch,
  pause: (ms: number) => Promise<void> = delay,
) {
  let stage = "identity";
  try {
    const t = establish(env);
    const { role, scenario } = t;
    console.log(
      `b2-platform ${role} ${scenario} run=${t.run} attempt=${t.attempt} check=${t.check} binding=${t.binding} component=${t.component}`,
    );
    stage = role;
    let body: ReturnType<typeof record>;
    if (role === "planner" || role === "scanner") {
      if (
        role === "planner" &&
        ["planner-fails", "planner-finding"].includes(scenario)
      )
        throw new Refusal("planning");
      if (
        (role === "planner" && scenario === "no-plan") ||
        (role === "scanner" && scenario === "no-scan")
      ) {
        console.log("omitted");
        return 0;
      }
      body = publication(t);
      if (role === "planner") {
        if (scenario === "wrong-role") body.role = "project";
        if (scenario === "wrong-check")
          body.check = t.check === "1" ? "2" : "1";
        if (scenario === "other-run") body.run = t.run === "1" ? "2" : "1";
        if (scenario === "old-attempt")
          body.attempt = String(Number(t.attempt) - 1);
        if (scenario === "wrong-assignment" || scenario === "wrong-scope") {
          const [first, second] = body.work;
          requireFact(first && second, "fixture");
          if (scenario === "wrong-assignment") first.id = second.id;
          else first.scope = second.scope;
        }
      }
    } else {
      const edges = dependencies(env);
      traceEdges(t, edges);
      const planner = role === "gate" ? undefined : source(t, edges.planner);
      const service = await observe(t, planner, env.READ_TOKEN, request, pause);
      console.log(
        `visible suite=${service.suite} reads=${service.round} rows=${service.jobs.map((j) => [j.rest, j.check, j.conclusion ?? j.status].join("/")).join(",")}`,
      );
      vary(t, edges);
      if (role === "gate") {
        if (scenario === "incomplete") {
          const omitted = controlCheck(t, edges.static);
          service.jobs = service.jobs.filter((j) => j.check !== omitted);
        }
        const result = aggregate(t, edges, service);
        if (scenario === "hold-gate") {
          console.log("finalisation-window");
          await pause(30000);
          throw new Refusal("cancel-window-ended");
        }
        if (scenario === "no-final") throw new Refusal("interrupted");
        console.log(
          `aggregate=${result.decision} scan=${result.scan} errors=${result.errors.join(",")}`,
        );
        return result.decision === "passed" ? 0 : 1;
      }
      body = acknowledge(t, edges.planner, service);
      if (role === "static" && scenario === "no-ack") {
        console.log("withheld");
        return 0;
      }
    }
    const report = encode(body);
    requireFact(env.GITHUB_OUTPUT, "channel");
    appendFileSync(env.GITHUB_OUTPUT, `report=${report}\n`);
    // Cancellation here races step completion and job output evaluation.
    if (role === "static" && scenario === "hold-publish") {
      console.log(`publication-window report=${fingerprint(report)}`);
      await pause(30000);
      throw new Refusal("cancel-window-ended");
    }
    console.log(
      `published=${body.disposition} count=${body.count} bytes=${report.length} operation=${body.operation} manifest=${body.manifest} report=${fingerprint(report)}`,
    );
    return role === "static" && scenario === "fail-static" ? 1 : 0;
  } catch (error) {
    const code = error instanceof Refusal ? error.message : "unavailable";
    if (
      stage === "gate" &&
      code !== "interrupted" &&
      code !== "cancel-window-ended"
    )
      console.log(`aggregate=blocked scan=unverified errors=${code}`);
    else console.log(`refused=${stage} code=${code}`);
    return 1;
  }
}

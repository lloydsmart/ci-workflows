import { planDigest as digest } from "../../../src/adapters/plan-digest.ts";
import {
  id,
  producers,
  Refusal,
  requireFact,
  type Producer,
  type Trial,
  workflow,
} from "./authority.ts";
import type { Snapshot } from "./service.ts";

export type Edge = { route: string; report: string; result: string };
export type Edges = Record<Producer, Edge>;

// This value is a protected job output expression, separate from step output.
// Only the fixed needs key in the signed workflow identifies a logical role.
export function source(t: Trial, edge: Edge) {
  requireFact(edge.route.length > 0, "route-missing");
  requireFact(edge.route.length <= 512, "route");
  const check = id(edge.route.split("|")[3]);
  requireFact(
    check !== t.check &&
      edge.route ===
        [
          t.repositoryId,
          t.run,
          t.attempt,
          check,
          t.platform,
          workflow,
          t.release,
          t.definition,
        ].join("|"),
    "route",
  );
  return check;
}

function assignment(role: string, binding: string) {
  return {
    id: digest(["task", binding, role]),
    scope: digest(["scope", role, binding]),
  };
}

// Fixed fixture commitments only. Neither an operational plan nor a v1 receipt.
export function record(
  t: Trial,
  role: Producer,
  check: string,
  planner: string,
  ordinal = 1,
) {
  const scan = role === "scanner";
  const context = {
    version: 1,
    repository: t.repositoryId,
    run: t.run,
    attempt: t.attempt,
    binding: t.binding,
    role,
    job: role,
    check,
    definition: t.definition,
    release: t.release,
    component: t.component,
  };
  const policy = digest([scan ? "scan-policy" : "policy", t.binding]);
  const endpoints = [
    digest(["base", t.binding]),
    digest(["target", t.binding]),
  ];
  const tasks = scan
    ? [assignment("scan", t.binding)]
    : t.scenario === "empty"
      ? []
      : [assignment("static", t.binding), assignment("project", t.binding)];
  const work =
    scan || role === "planner"
      ? tasks
      : tasks.filter((_, i) => i === (role === "static" ? 0 : 1));
  return {
    ...context,
    operation: digest([
      scan ? "scan" : "plan",
      t.binding,
      scan ? check : planner,
      ordinal,
    ]),
    manifest: digest([
      scan ? "history" : "selection",
      policy,
      endpoints,
      tasks,
    ]),
    work,
    count: work.length,
    disposition: scan
      ? t.scenario === "planner-finding"
        ? "finding"
        : "clean"
      : role === "planner"
        ? "selected"
        : work.length
          ? "acknowledged"
          : "zero",
  };
}
type Body = ReturnType<typeof record>;

export function encode(body: Body) {
  const wire = Buffer.from(
    JSON.stringify({ ...body, integrity: digest(body) }),
  ).toString("base64url");
  requireFact(wire.length <= 8192, "size");
  return wire;
}

// The tiny fixture has exactly one valid byte string per role. Compare the
// entire canonical encoding without parsing, normalising or trusting a field.
function receive(
  t: Trial,
  role: Producer,
  edge: Edge,
  service: Snapshot,
  planner: string,
) {
  const check = source(t, edge);
  const row = service.jobs.find((j) => j.check === check);
  requireFact(row, "row-missing");
  requireFact(row.status === "completed", "row-pending");
  requireFact(
    row.conclusion === edge.result && edge.result === "success",
    "outcome",
  );
  requireFact(edge.report.length > 0 && edge.report.length <= 8192, "size");
  const expected = record(t, role, check, planner);
  requireFact(encode(expected) === edge.report, "content");
  return expected;
}

// A failed check cannot yield a worker record, even if a later gate would block.
export function acknowledge(t: Trial, plan: Edge, service: Snapshot) {
  requireFact(t.role === "static" || t.role === "project", "worker");
  const planner = source(t, plan);
  requireFact(
    service.jobs.some((j) => j.check === t.check && j.status === "in_progress"),
    "worker-status",
  );
  const selected = receive(t, "planner", plan, service, planner);
  const body = record(t, t.role, t.check, planner);
  requireFact(
    body.operation === selected.operation &&
      body.manifest === selected.manifest &&
      body.work.every((w) =>
        selected.work.some((s) => s.id === w.id && s.scope === w.scope),
      ),
    "assignment",
  );
  return body;
}

export function publication(t: Trial) {
  requireFact(t.role === "planner" || t.role === "scanner", "publisher");
  const selected = record(t, t.role, t.check, t.check);
  if (t.role === "scanner") return selected;
  const second = record(t, "planner", t.check, t.check, 2);
  const returned = t.scenario === "publisher-second" ? second : selected;
  requireFact(returned === selected, "selection");
  return returned;
}

export function aggregate(t: Trial, edges: Edges, service: Snapshot) {
  requireFact(t.role === "gate", "gate");
  const checks = new Set([t.check]);
  let scannerCheck: string | undefined;
  const errors: string[] = [];
  let scan = "missing";
  let planner = "";
  if (
    service.jobs.length !== 5 ||
    !service.jobs.some(
      (j) => j.check === t.check && j.status === "in_progress",
    ) ||
    Object.keys(edges).length !== producers.length
  )
    errors.push("inventory");
  for (const role of ["scanner", "planner", "static", "project"] as const) {
    try {
      const edge = edges[role];
      const check = source(t, edge);
      if (check === scannerCheck) scan = "unverified";
      requireFact(!checks.has(check), "duplicate");
      checks.add(check);
      if (role === "scanner") scannerCheck = check;
      if (role === "planner") planner = check;
      const body = receive(t, role, edge, service, planner);
      if (role === "scanner") scan = body.disposition;
    } catch (error) {
      errors.push(
        `${role}-${error instanceof Refusal ? error.message : "missing"}`,
      );
    }
  }
  if (checks.size !== 5 || service.jobs.some((j) => !checks.has(j.check)))
    errors.push("membership");
  return {
    decision: errors.length === 0 && scan === "clean" ? "passed" : "blocked",
    scan,
    errors,
  };
}

import { setTimeout as delay } from "node:timers/promises";
import { caller, id, Refusal, requireFact, type Trial } from "./authority.ts";

const limit = 1024 * 1024;
const api = "https://api.github.com/repos/";
const pageSize = 2;
const rounds = 3;
type ObjectRow = Record<string, unknown>;

function object(value: unknown): ObjectRow {
  requireFact(
    value && typeof value === "object" && !Array.isArray(value),
    "service-schema",
  );
  return value as ObjectRow;
}

function numeric(value: unknown) {
  requireFact(typeof value === "number", "service-id");
  return id(String(value));
}

// JSON.parse alone would silently discard duplicate names. Bound structural
// work and check decoded member names before projecting the open REST schema.
function parse(text: string) {
  const names: Set<string>[] = [];
  const tokens = /"(?:[^"\\]|\\.)*"|[{}[\]]|[^\s"{}[\],:]+|[:,]|\s+/gy;
  let index = 0;
  let count = 0;
  while (index < text.length) {
    const token = tokens.exec(text)?.[0];
    requireFact(token && ++count <= 100000, "service-json");
    index = tokens.lastIndex;
    if (token === "{" || token === "[") {
      requireFact(names.length < 32, "service-depth");
      names.push(new Set());
    } else if (token === "}" || token === "]") {
      names.pop();
    } else if (token.startsWith('"')) {
      let next = index;
      while (next < text.length && /\s/.test(text.charAt(next))) next++;
      if (text[next] === ":") {
        const k = JSON.parse(token);
        const keys = names.at(-1);
        requireFact(keys && !keys.has(k), "service-duplicate");
        keys.add(k);
      }
    } else if (/^[0-9-]/.test(token)) {
      requireFact(
        /^(0|-?[1-9][0-9]*)$/.test(token) &&
          Number.isSafeInteger(Number(token)),
        "service-number",
      );
    }
  }
  return object(JSON.parse(text));
}

async function read(response: Response, signal: AbortSignal) {
  requireFact(
    response.status === 200 && response.body && !response.redirected,
    `http-${response.status}`,
  );
  const length = response.headers.get("content-length");
  requireFact(!length || Number(length) <= limit, "service-size");
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0;
  let text = "";
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) return parse(text + decoder.decode());
      total += value.byteLength;
      requireFact(total <= limit, "service-size");
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function metadata(t: Trial, data: ObjectRow) {
  const repo = object(data.repository);
  const refs = data.referenced_workflows;
  requireFact(Array.isArray(refs), "references-missing");
  requireFact(refs.length === 1, "references-count");
  const ref = object(refs[0]);
  requireFact(ref.path === t.definition, "references-path");
  requireFact(ref.sha === t.release, "references-sha");
  requireFact(
    !Object.hasOwn(ref, "ref") || ref.ref === t.release,
    "references-ref",
  );
  const suffix = t.ref.replace(/^refs\/heads\//, "");
  requireFact(
    numeric(repo.id) === t.repositoryId &&
      repo.full_name === t.repository &&
      numeric(object(repo.owner).id) === t.ownerId,
    "attempt-repository",
  );
  requireFact(
    numeric(data.id) === t.run && numeric(data.run_attempt) === t.attempt,
    "attempt-identity",
  );
  requireFact(
    numeric(data.workflow_id) === t.workflowId &&
      [caller, `${caller}@${suffix}`, `${caller}@${t.ref}`].some(
        (p) => data.path === p,
      ),
    "attempt-caller",
  );
  requireFact(
    data.event === t.event && data.head_sha === t.head,
    "attempt-input",
  );
  requireFact(
    data.status === "in_progress" && data.conclusion === null,
    "attempt-status",
  );
  return numeric(data.check_suite_id);
}

function job(t: Trial, item: unknown) {
  const row = object(item);
  const prefix = `${api}${t.repository}/check-runs/`;
  requireFact(
    numeric(row.run_id) === t.run &&
      row.head_sha === t.head &&
      (!Object.hasOwn(row, "run_attempt") ||
        numeric(row.run_attempt) === t.attempt),
    "service-job",
  );
  requireFact(typeof row.check_run_url === "string", "check-url-missing");
  requireFact(row.check_run_url.startsWith(prefix), "check-url-repository");
  const check = id(row.check_run_url.slice(prefix.length));
  const { status, conclusion } = row;
  requireFact(
    typeof status === "string" &&
      (status === "completed"
        ? typeof conclusion === "string" &&
          [
            "success",
            "failure",
            "skipped",
            "cancelled",
            "timed_out",
            "neutral",
            "stale",
            "action_required",
            "startup_failure",
          ].includes(conclusion)
        : ["queued", "waiting", "pending", "in_progress", "requested"].includes(
            status,
          ) && conclusion === null),
    "service-status",
  );
  return { check, rest: numeric(row.id), status, conclusion };
}

export type Job = ReturnType<typeof job>;
export type Snapshot = { suite: string; jobs: Job[] };
type Get = (path: string) => Promise<ObjectRow>;

async function snapshot(t: Trial, get: Get): Promise<Snapshot> {
  const suite = metadata(t, await get(""));
  const jobs: Job[] = [];
  let total: unknown;
  for (let page = 1; page <= 8; page++) {
    const data = await get(`/jobs?per_page=${pageSize}&page=${page}`);
    if (page === 1) total = data.total_count;
    requireFact(
      typeof total === "number" &&
        total >= 0 &&
        total <= 5 &&
        data.total_count === total &&
        Array.isArray(data.jobs) &&
        data.jobs.length === Math.min(pageSize, total - jobs.length),
      "pagination",
    );
    // Deliberately read an empty trailing page. Never follow a Link or job URL.
    if (!data.jobs.length)
      return {
        suite,
        jobs: jobs.sort((a, b) => a.check.localeCompare(b.check)),
      };
    for (const item of data.jobs) {
      const row = job(t, item);
      requireFact(
        !jobs.some((j) => j.rest === row.rest || j.check === row.check),
        "duplicate-job",
      );
      jobs.push(row);
    }
  }
  throw new Refusal("pagination");
}

// Every reader validates the entire inventory, including unrelated siblings.
// The check-to-REST mapping may grow but cannot change or shrink.
function consistent(previous: Snapshot, current: Snapshot) {
  requireFact(previous.suite === current.suite, "unstable-suite");
  for (const old of previous.jobs) {
    const row = current.jobs.find((j) => j.check === old.check);
    requireFact(row && row.rest === old.rest, "unstable-membership");
    if (old.status === "completed")
      requireFact(row.conclusion === old.conclusion, "unstable-terminal");
    if (old.status === "in_progress")
      requireFact(
        row.status === "in_progress" || row.status === "completed",
        "unstable-active",
      );
  }
}

function pending(
  t: Trial,
  planner: string | undefined,
  previous: Snapshot | undefined,
  current: Snapshot,
  last: boolean,
) {
  const self = current.jobs.find((j) => j.check === t.check);
  if (!self) return "visibility-self-missing";
  requireFact(self.status === "in_progress", "self-status");
  if (t.role === "gate") {
    // Give late rows the full window. Only a stable, fully paged observation
    // can reach reconciliation, even for an incomplete graph.
    if (
      !previous ||
      JSON.stringify(previous.jobs) !== JSON.stringify(current.jobs)
    )
      return "unstable-observation";
    const complete =
      current.jobs.length === 5 &&
      current.jobs.every((j) => j === self || j.status === "completed");
    return complete || last ? undefined : "visibility-incomplete";
  }

  const plan = current.jobs.find((j) => j.check === planner);
  if (!plan) return "visibility-planner-missing";
  if (plan.status !== "completed") return "visibility-planner-pending";
  requireFact(plan.conclusion === "success", "planner-outcome");
  // Metadata is pinned each read. consistent() has checked both identities
  // and all previous terminal conclusions, even for unrelated jobs.
  if (
    !previous?.jobs.some(
      (j) => j.check === self.check && j.status === "in_progress",
    ) ||
    !previous.jobs.some(
      (j) => j.check === plan.check && j.conclusion === "success",
    )
  )
    return "unstable-observation";
  return undefined;
}

export async function observe(
  t: Trial,
  planner: string | undefined,
  token: string | undefined,
  request: typeof fetch,
  pause: (ms: number) => Promise<void> = delay,
) {
  requireFact(token, "no-token");
  const base = `${api}${t.repository}/actions/runs/${t.run}/attempts/${t.attempt}`;
  const signal = AbortSignal.timeout(60000);
  const deadline = performance.now() + 60000;
  const get: Get = async (path) =>
    read(
      await request(base + path, {
        method: "GET",
        redirect: "error",
        signal,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2026-03-10",
        },
      }),
      signal,
    );
  let previous: Snapshot | undefined;
  let awaiting = "unstable-observation";
  for (let round = 1; round <= rounds; round++) {
    if (round > 1) await pause(1500);
    signal.throwIfAborted();
    const current = await snapshot(t, get);
    requireFact(performance.now() < deadline && !signal.aborted, "deadline");
    if (previous) consistent(previous, current);
    const reason = pending(t, planner, previous, current, round === rounds);
    if (!reason) return { ...current, round };
    awaiting = reason;
    previous = current;
  }
  throw new Refusal(awaiting);
}

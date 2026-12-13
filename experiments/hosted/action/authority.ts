import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { planDigest } from "../../../src/adapters/plan-digest.ts";

export const producers = ["planner", "scanner", "static", "project"] as const;
export type Producer = (typeof producers)[number];
export type Role = Producer | "gate";
export const caller = ".github/workflows/caller.yml";
export const workflow = ".github/workflows/trial.yml";

export const cases = [
  "complete",
  "empty",
  "planner-fails",
  "planner-finding",
  "no-plan",
  "no-scan",
  "no-ack",
  "wrong-role",
  "wrong-check",
  "wrong-assignment",
  "wrong-scope",
  "publisher-second",
  "worker-second",
  "gate-second",
  "swap",
  "duplicate",
  "other-run",
  "old-attempt",
  "fail-static",
  "contradiction",
  "incomplete",
  "no-final",
  "hold-publish",
  "hold-gate",
] as const;

export class Refusal extends Error {}
export function requireFact(ok: unknown, code: string): asserts ok {
  if (!ok) throw new Refusal(code);
}

export function id(value: unknown): string {
  requireFact(
    typeof value === "string" &&
      /^[1-9][0-9]{0,15}$/.test(value) &&
      Number.isSafeInteger(Number(value)),
    "identifier",
  );
  return value;
}

// Same ordered bytes as the owner's sha256sum list. No input selects a file.
export function installed() {
  const inventory = createHash("sha256");
  for (const path of [
    "experiments/hosted/action/action.yml",
    "experiments/hosted/action/index.mjs",
    "experiments/hosted/action/authority.ts",
    "experiments/hosted/action/service.ts",
    "experiments/hosted/action/evidence.ts",
    "experiments/hosted/action/main.ts",
    "src/adapters/plan-digest.ts",
  ]) {
    let bytes: Buffer;
    try {
      bytes = readFileSync(new URL(`../../../${path}`, import.meta.url));
    } catch {
      throw new Refusal("component-inventory-unavailable");
    }
    inventory.update(
      `${createHash("sha256").update(bytes).digest("hex")}  ${path}\n`,
    );
  }
  return inventory.digest("hex");
}

const fields = [
  "repository",
  "repositoryId",
  "ownerId",
  "workflowId",
  "callerSha",
  "callerDigest",
  "platform",
  "release",
  "component",
  "event",
  "ref",
  "tested",
  "head",
  "scenario",
] as const;
type RecordFields = Record<(typeof fields)[number], string>;

function authority(raw: string | undefined) {
  requireFact(raw && Buffer.byteLength(raw) <= 2048, "authority");
  const value: RecordFields = JSON.parse(raw);
  requireFact(
    value &&
      Object.keys(value).length === fields.length &&
      fields.every(
        (k) => Object.hasOwn(value, k) && typeof value[k] === "string",
      ) &&
      JSON.stringify(value) === raw,
    "authority",
  );
  const repository =
    /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/;
  const sha = /^[0-9a-f]{40}$/;
  requireFact(
    repository.test(value.repository) &&
      repository.test(value.platform) &&
      value.repository.toLowerCase() !== value.platform.toLowerCase() &&
      [value.callerSha, value.release, value.tested, value.head].every((s) =>
        sha.test(s),
      ) &&
      /^[0-9a-f]{64}$/.test(value.callerDigest) &&
      /^[0-9a-f]{64}$/.test(value.component) &&
      [value.repositoryId, value.ownerId, value.workflowId].every(id) &&
      cases.some((c) => c === value.scenario),
    "authority",
  );
  requireFact(
    value.event === "pull_request"
      ? /^refs\/pull\/[1-9][0-9]{0,8}\/merge$/.test(value.ref)
      : ["workflow_dispatch", "push"].includes(value.event) &&
          value.ref === "refs/heads/main" &&
          value.head === value.tested,
    "event",
  );
  return value;
}

// A pinned caller blob is an offline owner observation at callerSha. This
// runner has no contents grant. A path alone cannot reproduce that check.
export function establish(env: NodeJS.ProcessEnv) {
  const root = authority(env.TRIAL);
  const role = env.ROLE;
  requireFact(
    role && [...producers, "gate"].includes(role) && env.JOB_KEY === role,
    "job-key",
  );
  const definition = `${root.platform}/${workflow}@${root.release}`;
  // Emit only names from this fixed list. Values never enter refusal codes.
  const expected = {
    GITHUB_REPOSITORY: root.repository,
    REPOSITORY_ID: root.repositoryId,
    OWNER_ID: root.ownerId,
    CALLER: `${root.repository}/${caller}@${root.ref}`,
    CALLER_SHA: root.callerSha,
    GITHUB_REF: root.ref,
    TESTED: root.tested,
    EVENT: root.event,
    DEFINER: root.platform,
    FILE: workflow,
    RELEASE: root.release,
    DEFINITION: definition,
  };
  for (const [key, value] of Object.entries(expected)) {
    requireFact(env[key], `missing-${key}`);
    requireFact(env[key] === value, `mismatch-${key}`);
  }
  requireFact(
    (!env.GITHUB_ACTION_REPOSITORY ||
      env.GITHUB_ACTION_REPOSITORY === root.platform) &&
      (!env.GITHUB_ACTION_REF || env.GITHUB_ACTION_REF === root.release),
    "component-context",
  );
  requireFact(installed() === root.component, "component-inventory-mismatch");
  for (const key of ["RUN_ID", "ATTEMPT", "CHECK"])
    requireFact(env[key], `missing-${key}`);
  const run = id(env.RUN_ID);
  const attempt = id(env.ATTEMPT);
  return {
    ...root,
    run,
    attempt,
    definition,
    role: role as Role,
    check: id(env.CHECK),
    binding: planDigest(["b2-authority-v1", root, run, attempt]),
  };
}
export type Trial = ReturnType<typeof establish>;

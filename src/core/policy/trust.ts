import { objectId, type RepositoryRevision } from "../revision.ts";
import type { SnapshotIdentity } from "../snapshot.ts";
import type { ConfigurationInput } from "./load.ts";
import { type Configuration, parseConfiguration } from "./schema.ts";

export interface PolicyRun {
  readonly repository: string;
  readonly invocation: string;
  readonly event:
    | "pull_request"
    | "push"
    | "merge_group"
    | "workflow_dispatch"
    | "schedule"
    | "pre-push"
    | "staged"
    | "working-tree";
  readonly candidate: SnapshotIdentity;
}

// Supplied through a trusted channel independent of configuration and Git
// comparisons. Identity checks here cannot authenticate the issuer.
export interface PolicyProvenance {
  readonly source: "host-authority" | "operator-pin";
  readonly authority: string;
  readonly revision: RepositoryRevision;
  readonly run: PolicyRun;
}

const checked = Symbol("verified policy inputs");
const verifiedInputs = new WeakSet<VerifiedPolicyInputs>();
export interface VerifiedPolicyInputs {
  readonly [checked]: true;
  readonly run: PolicyRun;
  readonly provenance: PolicyProvenance;
  readonly trusted: Configuration;
  readonly candidate: Configuration;
  readonly trustedStatus: "absent" | "loaded";
  readonly candidateStatus: "absent" | "loaded";
}

export function assertVerifiedInputs(inputs: VerifiedPolicyInputs): void {
  if (!verifiedInputs.has(inputs)) throw new Error("Unchecked policy inputs");
}

type Fields = Record<string, unknown>;
function record(value: unknown): value is Fields {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function identifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 256 &&
    !/[^a-zA-Z0-9._:/@-]/u.test(value)
  );
}

function identifiedRevision(value: unknown): value is RepositoryRevision {
  if (!record(value) || !identifier(value.repository)) return false;
  const commit = objectId(value.commit);
  return commit !== undefined && objectId(value.tree)?.length === commit.length;
}

const committedEvents = new Set([
  "pull_request",
  "push",
  "merge_group",
  "workflow_dispatch",
  "schedule",
  "pre-push",
]);

function validRun(value: unknown): value is PolicyRun {
  if (
    !record(value) ||
    !identifier(value.repository) ||
    !identifier(value.invocation) ||
    !record(value.candidate)
  )
    return false;
  const { event, candidate } = value;
  if (event === "staged" || event === "working-tree")
    return (
      candidate.kind === event &&
      typeof candidate.digest === "string" &&
      candidate.digest.length === 64 &&
      !/[^0-9a-f]/u.test(candidate.digest)
    );
  return (
    typeof event === "string" &&
    committedEvents.has(event) &&
    candidate.kind === "committed" &&
    identifiedRevision(candidate.revision) &&
    candidate.revision.repository === value.repository
  );
}

function copyRevision(revision: RepositoryRevision): RepositoryRevision {
  const { repository, commit, tree } = revision;
  return Object.freeze({ repository, commit, tree });
}

function copyRun(run: PolicyRun): PolicyRun {
  const { repository, invocation, event, candidate } = run;
  const identity =
    candidate.kind === "committed"
      ? {
          kind: candidate.kind,
          revision: copyRevision({ ...candidate.revision, repository }),
        }
      : { kind: candidate.kind, digest: candidate.digest };
  return Object.freeze({
    repository,
    invocation,
    event,
    candidate: Object.freeze(identity),
  });
}

export function sameSnapshot(
  a: SnapshotIdentity,
  b: SnapshotIdentity,
): boolean {
  if (a.kind === "committed")
    return (
      b.kind === a.kind &&
      a.revision.repository === b.revision.repository &&
      a.revision.commit === b.revision.commit &&
      a.revision.tree === b.revision.tree
    );
  return a.kind === b.kind && a.digest === b.digest;
}

export function samePolicyRun(a: unknown, b: PolicyRun): boolean {
  return (
    validRun(a) &&
    a.repository === b.repository &&
    a.invocation === b.invocation &&
    a.event === b.event &&
    sameSnapshot(a.candidate, b.candidate)
  );
}

export function identifyPolicyRun(value: unknown): PolicyRun {
  if (!validRun(value)) throw new Error("Invalid policy run identity");
  return copyRun(value);
}

export function checkProvenance(
  run: PolicyRun,
  evidence: unknown,
): PolicyProvenance {
  if (!record(evidence)) throw new Error("Missing trusted policy provenance");
  const source =
    run.candidate.kind === "committed" && run.event !== "pre-push"
      ? "host-authority"
      : "operator-pin";
  const { authority, revision } = evidence;
  if (
    evidence.source !== source ||
    !identifier(authority) ||
    !samePolicyRun(evidence.run, run) ||
    !identifiedRevision(revision) ||
    revision.repository !== run.repository
  )
    throw new Error("Invalid or mismatched trusted policy provenance");
  if (run.candidate.kind === "committed") {
    const tested = run.candidate.revision;
    if (
      tested.commit.length !== revision.commit.length ||
      (tested.commit === revision.commit &&
        (tested.tree !== revision.tree ||
          run.event === "pull_request" ||
          run.event === "merge_group"))
    )
      throw new Error("Invalid trusted policy revision for the tested commit");
  }
  return Object.freeze({
    source,
    authority,
    revision: copyRevision(revision),
    run,
  });
}

function checkedConfiguration(
  side: "Candidate" | "Trusted",
  expected: SnapshotIdentity,
  input?: ConfigurationInput,
) {
  if (!input) throw new Error(`${side} configuration unavailable`);
  if (!sameSnapshot(expected, input.identity))
    throw new Error(`${side} configuration identity mismatch`);
  switch (input.status) {
    case "loaded":
      return { status: input.status, configuration: input.configuration };
    case "absent":
      return {
        status: input.status,
        configuration: parseConfiguration({ version: 1 }),
      };
    case "invalid":
      throw new Error(`${side} configuration invalid: ${input.reason}`);
    case "unavailable":
      throw new Error(`${side} configuration unavailable: ${input.reason}`);
    default:
      throw new Error(`${side} configuration status unknown`);
  }
}

// ConfigurationInput is produced by the snapshot loader, never deserialised
// from repository YAML. Missing acquisition evidence cannot assert absence.
export function verifyPolicyInputs(
  context: PolicyRun,
  evidence: unknown,
  captures: {
    readonly candidate?: ConfigurationInput;
    readonly trusted?: ConfigurationInput;
  },
): VerifiedPolicyInputs {
  const run = identifyPolicyRun(context);
  const provenance = checkProvenance(run, evidence);
  const candidate = checkedConfiguration(
    "Candidate",
    run.candidate,
    captures.candidate,
  );
  const trusted = checkedConfiguration(
    "Trusted",
    { kind: "committed", revision: provenance.revision },
    captures.trusted,
  );
  const inputs = Object.freeze({
    [checked]: true as const,
    run,
    provenance,
    candidate: candidate.configuration,
    trusted: trusted.configuration,
    candidateStatus: candidate.status,
    trustedStatus: trusted.status,
  });
  verifiedInputs.add(inputs);
  return inputs;
}

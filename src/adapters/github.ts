import {
  type ComparisonInput,
  type InvalidRevision,
  type ObjectId,
  objectId,
} from "../core/revision.ts";

type Fields = Record<string, unknown>;

function fields(value: unknown): Fields | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Fields)
    : undefined;
}

function invalid(reason: string): InvalidRevision {
  return { kind: "invalid-revision", reason };
}

// Take full object IDs only, in the storage format of the tested commit.
function endpoint(value: unknown, expected: ObjectId): ObjectId | undefined {
  const id = objectId(value);
  return id?.length === expected.length ? id : undefined;
}

function repositoryName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/u.test(value)
  );
}

function matchesRepository(value: unknown, repository: string): boolean {
  const name = fields(value)?.full_name;
  return (
    repositoryName(name) && name.toLowerCase() === repository.toLowerCase()
  );
}

function validRef(ref: string): boolean {
  // The ref stays in this adapter. It is never passed to the Git process.
  return (
    ref.startsWith("refs/") &&
    !ref.endsWith(".") &&
    !ref.includes("..") &&
    !ref.includes("@{") &&
    !/[~^:?*[\\]/u.test(ref) &&
    !Array.from(ref).some(
      (c) => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127,
    ) &&
    ref
      .split("/")
      .every(
        (part) =>
          part.length > 0 && !part.startsWith(".") && !part.endsWith(".lock"),
      )
  );
}

function pullRequest(
  event: Fields,
  ref: string,
  repository: string,
  expected: ObjectId,
): ComparisonInput | InvalidRevision {
  const number = /^refs\/pull\/([1-9][0-9]*)\/merge$/u.exec(ref)?.[1];
  const pr = fields(event.pull_request);
  if (
    number === undefined ||
    [event.number, pr?.number].some(
      (n) =>
        n !== undefined && (!Number.isSafeInteger(n) || String(n) !== number),
    ) ||
    (pr?.merged !== undefined && pr.merged !== false)
  ) {
    return invalid(
      "The event does not identify the tested pull request merge ref.",
    );
  }
  if (pr?.merge_commit_sha != null && pr.merge_commit_sha !== expected) {
    return invalid("The pull request merge SHA disagrees with the run.");
  }
  const base = fields(pr?.base);
  if (base?.repo !== undefined && !matchesRepository(base.repo, repository)) {
    return invalid("The pull request targets a different repository.");
  }
  // GitHub may omit the PR payload. Preserve available parent claims so the
  // core can check them against the actual merge before considering a fallback.
  return {
    repository,
    expected,
    comparison: {
      kind: "integration",
      base: endpoint(base?.sha, expected),
      head: endpoint(fields(pr?.head)?.sha, expected),
    },
  };
}

/**
 * Interpret only run context fields supplied by the host and its parsed JSON
 * event. Checkout identity is checked separately by the core against Git.
 */
export function githubComparisonInput(
  context: unknown,
  payload: unknown,
): ComparisonInput | InvalidRevision {
  const run = fields(context);
  const event = fields(payload);
  const expected = objectId(run?.sha);
  const repository = run?.repository;
  const ref = run?.ref;
  if (
    !expected ||
    !event ||
    typeof ref !== "string" ||
    !validRef(ref) ||
    !repositoryName(repository)
  ) {
    return invalid("Invalid GitHub run context or event payload.");
  }
  const name = run?.event_name;
  const emptyPr = name === "pull_request" && Object.keys(event).length === 0;
  const scheduleWithoutRepository =
    name === "schedule" && event.repository === undefined;
  if (
    !emptyPr &&
    !scheduleWithoutRepository &&
    !matchesRepository(event.repository, repository)
  ) {
    return invalid("The event repository does not match the run.");
  }

  if (name === "pull_request")
    return pullRequest(event, ref, repository, expected);

  const branch = ref.startsWith("refs/heads/");
  const tag = ref.startsWith("refs/tags/");
  const identity = { repository, expected };
  const fallback = {
    ...identity,
    comparison: { kind: "fallback", reason: "invalid-comparison-input" },
  } as const;
  switch (name) {
    case "push": {
      if (
        (!branch && !tag) ||
        event.ref !== ref ||
        event.after !== expected ||
        (event.head_commit != null &&
          fields(event.head_commit)?.id !== expected) ||
        event.deleted !== false
      ) {
        return invalid("The push does not identify the tested commit and ref.");
      }
      if (
        event.created === true &&
        event.before === "0".repeat(expected.length)
      ) {
        return {
          ...identity,
          comparison: {
            kind: "fallback",
            reason: branch ? "new-branch" : "new-ref",
          },
        };
      }
      const before = endpoint(event.before, expected);
      if (event.created !== false || !before || before === expected)
        return fallback;
      return { ...identity, comparison: { kind: "previous", before } };
    }
    case "merge_group": {
      const group = fields(event.merge_group);
      if (
        event.action !== "checks_requested" ||
        !branch ||
        group?.head_ref !== ref ||
        group.head_sha !== expected
      ) {
        return invalid(
          "The merge group does not identify the queued commit and ref.",
        );
      }
      const before = endpoint(group.base_sha, expected);
      if (!before || before === expected) return fallback;
      return { ...identity, comparison: { kind: "group", before } };
    }
    case "workflow_dispatch": {
      const shortRef = ref.slice(
        branch ? "refs/heads/".length : "refs/tags/".length,
      );
      if (
        (!branch && !tag) ||
        (event.ref !== undefined && event.ref !== ref && event.ref !== shortRef)
      ) {
        return invalid(
          "The dispatch ref does not identify the run's branch or tag.",
        );
      }
      return { ...identity, comparison: { kind: "full" } };
    }
    case "schedule": {
      const defaultBranch = fields(event.repository)?.default_branch;
      if (
        !branch ||
        (defaultBranch !== undefined &&
          (typeof defaultBranch !== "string" ||
            ref !== `refs/heads/${defaultBranch}`))
      ) {
        return invalid(
          "The schedule ref does not identify the default branch.",
        );
      }
      return { ...identity, comparison: { kind: "full" } };
    }
    default:
      return invalid("Unsupported GitHub event.");
  }
}

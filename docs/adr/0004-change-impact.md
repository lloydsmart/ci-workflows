# ADR-0004 — Change-impact analysis

**Accepted** · 2026-12-09

## Context

A diff limited to surviving filenames loses the old owner of a renamed file and the only evidence for a deleted manifest. A change to a lockfile, common tool or workspace configuration can invalidate checks whose source files did not change.

## Alternatives considered

Workflow-level path filters can prevent the required check from reporting. Running every check on every change sacrifices useful scope information. Building a universal source-code dependency analyser would require complete knowledge of every supported ecosystem.

## Decision

Keep discovery separate from change analysis. Each module declares the input and dependency relationships that affect its checks. Inspect old and new paths, metadata and relevant content for additions, modifications, renames and deletions. Include the old and new owners of a move. Invalidate affected checks when shared tooling, validator configuration or dependency inputs change.

| Event | Planning rule |
| --- | --- |
| Pull request | Account for the proposed PR changes and any additional changes introduced into the actual tested merge revision. For example, a base-branch change to shared tooling can affect checks beyond the files edited in the PR. |
| Push | Compare the previous and tested revisions where a usable comparison exists. |
| Merge queue (`merge_group`) | Validate the queued merge group at its own tested revision. A previous PR result cannot establish that outcome. |
| Manual or scheduled run | Default to full validation at the identified revision. |

Validate the tested-revision identity first. A missing, invalid or mismatched identity fails the run. With a valid tested revision, missing comparison history triggers full validation. Widen scope on unknown or ambiguous impact, up to full validation when necessary. Every fallback honours existing authority. Keep event admission independent of paths and apply file selection inside the run. [GitHub event reference](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) · [GitHub workflow filtering](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpushpull_requestpull_request_targetpathspaths-ignore)

## Rationale

A comparison is an optimisation. The tested revision establishes what a result can attest. Losing the comparison costs time. Losing the tested identity makes any verdict unreliable.

## Consequences

Modules can start conservative and narrow their scope as tests demonstrate correct invalidation. The independent secret scan retains its required coverage even for changes that affect no other task. The precise Git comparison algorithm and event-specific identity rules remain open for implementation design and testing.

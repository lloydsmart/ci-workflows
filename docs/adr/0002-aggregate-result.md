# ADR-0002 — Aggregate result contract

**Accepted** · 2026-12-09

## Context

A green job can represent an empty task list, a tool with advisory findings, or a validator that checked every expected input. Consumers need one stable check that explains which case occurred, including when another job fails before producing a result.

## Alternatives considered

Requiring individual matrix jobs couples branch rules to a changing set of capabilities. Combining exit codes or trusting whatever result files arrive cannot detect work that disappeared. Accepting the most recent result for a revision would mix evidence from different plans, releases or attempts.

## Decision

Use a plan-driven, fail-closed aggregate. The plan identifies expected tasks, which of them are required, and which scopes the change leaves unaffected. Bind results to the tested revision, platform release and effective plan. Reconcile task identity, scope and evidence with actual GitHub job status. Reject malformed, duplicate, mismatched or unplanned evidence, missing required results and unexpectedly skipped required work. A missing or invalid plan cannot establish success.

Record execution completion, reported findings and the policy applied to those findings separately. A completed scan can report a policy violation. A scanner crash cannot establish a clean scan. Preserve the following distinctions in summaries and versioned machine-readable results.

| Outcome | Meaning |
| --- | --- |
| Passed | Execution completed and the findings satisfied the applicable policy. |
| Failed | Execution completed and the validation contract or findings policy rejected the input. |
| Error | A tool, invocation, plan or evidence error prevented a reliable verdict. |
| Cancelled | The host or operator interrupted the work. |
| Missing | Expected evidence did not arrive. |
| Not applicable | The inputs fall outside the capability's applicability contract. |
| Excluded | Effective policy deliberately omitted an otherwise applicable scope. |
| Not authorised | The task requires a grant that is absent. |
| Unavailable | A supported task lacks a necessary tool, runner, entitlement or enforceable execution condition. |
| Unsupported | The platform has no suitable validation capability for the input or target. |

Keep the aggregate check identity stable. Publish a human-readable summary of what ran, what blocked and what coverage was absent. Required validation that fails, is unavailable or remains incomplete blocks CI. A producer cannot excuse missing work by marking its own required task excluded.

## Rationale

The planner defines the expectation before workers report. Cross-checking independent host status prevents a success file from hiding a cancelled or failed producing job. Keeping findings separate allows advisory findings to remain visible without confusing them with execution errors.

## Consequences

Initially require a complete rerun. Accept a partial rerun only after demonstrating safe reconciliation across attempts of the same run. Do not reuse validation results across independent workflow runs initially. The result schema, evidence transport and exact public check name still need design. [Architecture](../architecture/README.md)

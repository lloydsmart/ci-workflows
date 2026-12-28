# ADR-0015 — Scanner coverage and execution scalability

**Owner-approved requirements** · 2026-12-12 · **Engineering reference selected** · 2026-12-28

## Context

The [snapshot](../architecture/gitleaks-snapshot.md#input-and-consumption-evidence) and [history](../architecture/gitleaks-history.md#scanner-and-evidence) trials use one isolated scanner process per file, hunk or empty comparison. Each history operand transfers the verified executable and establishes a service pair. This is a behavioural reference for controlled inputs. Its cost and fixture limits preclude adopting that lifecycle for production.

## Coverage requirements

Keep the scanner independent of planning, path selection, ordinary exclusions, project grants and planner success. Establish the mode, trusted policy, inventory, attempt and scanner expectation independently. Reconcile worker and host evidence under the [existing coverage contract](../architecture/execution-evidence.md#independent-scanner), including when the comparison is empty.

- Cover the complete identified staged or working-tree snapshot in its own mode. Preserve partially staged differences, untracked inputs in scope and evidence for empty inventories.
- For history, establish the complete required ref inventory, peeled tips, detached tested commit, full ancestry, initial patches and every parent comparison. Bind the complete outgoing update stream, including deletions, force updates and new tips. Preserve original paths, modes, added-line fragments and multiplicity, including path-only changes and merge contributions.
- Reconcile every required input with verified presentation and processing. Equal byte totals can hide a duplicate and an omission. A clean exit, mounted file or read alone cannot prove a complete scan. Retain the [original-object witness](../architecture/gitleaks-snapshot.md#input-and-consumption-evidence) and detector checks as the reference until an equivalent is demonstrated and approved.
- Keep unsupported inputs, deliberate policy exclusions, upstream skips and incomplete processing distinguishable. An exclusion cannot count as scanned. Missing required coverage blocks, even when other inputs have findings. Protect scanner policy from candidate settings, ignore files and inline overrides. Keep raw diagnostics private.

## Alternatives to investigate

Prioritise reviewed upstream batch interfaces with explicit per-input processing and completion evidence. Compare with the reference for path-sensitive rules, fragment boundaries, skips and partial failure. Use independent native consumption observation where a simpler interface demonstrably cannot satisfy the assurance requirement. Gitleaks-specific syscall tracing sets no general requirement for validators. Detection semantics remain those of the reviewed upstream implementation.

Evaluate protected reuse of verified material in bounded [sessions](0013-execution-sessions.md) with independently retired workloads. Investigate persistent bounded Git object acquisition, efficient graph traversal and within-attempt reuse of verified objects and comparisons. Preserve all logical contributions when sharing physical reads. Keep Git acquisition outside the scanner. No cross-run verdict reuse follows.

Review inappropriate upstream global exclusions for removal from trusted scanner configuration. Separate input skips from rule-specific detection semantics. Measure the resulting coverage and findings before proposing a policy change. Batch interfaces, evidence equivalence, exclusions and resource budgets remain open. [Scanner feasibility and acceptance](../architecture/redevelopment-qualification.md#scanner-equivalence)

## Phase B scanner and evidence reference

[Decisions C, D and F](../architecture/redevelopment-qualification.md#owner-decisions) select the scanner contract, restricted analytical reference and reliance requirements for qualification. Existing scanner coverage and refusal obligations remain in force.

Retain the [adopted private compatibility target](../architecture/scanner-evidence-contract.md), original detector policy, unchanged v1 evaluator and independent scanner obligation.

The [successor contract](../architecture/selection-and-evidence.md#6-original-scanner-inventory) requires pre-filter authority, complete original inventories, continuing sender custody, independently attributable worker and host accounts and at most one irreversible judgement over closed evidence.

The [restricted comparison](../architecture/restricted-comparison.md#1-scope) distinguishes a one-contribution analytical construction, its empty-source branch, broader bounded logical comparisons and independently funded refusal.

The larger-history dependency remains unresolved. Scale-1, batching, altered exclusions, changed consequential order and replacement witnesses require separate decisions and evidence.

Retain the [deferred measurements](../architecture/redevelopment-qualification.md#scale-and-performance), complete historical controls and practical self-validation requirements.

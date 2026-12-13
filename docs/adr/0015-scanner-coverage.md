# ADR-0015 — Scanner coverage and execution scalability

**Owner-approved requirements** · 2026-12-12 · **Proposed mechanisms await feasibility evidence and owner approval**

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

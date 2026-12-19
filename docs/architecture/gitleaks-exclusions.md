# Phase B.3.16 — Gitleaks global path exclusions

**Retain the pinned scanner policy and block incomplete required coverage.** A filename cannot establish that content is safe. Removing an exclusion cannot prove that Gitleaks would process the input. The owner accepts the independently reviewed static assessment. The alternative remains a private experimental candidate. Exclusions, policy identity, scanner behaviour and the [evidence contract](scanner-evidence-contract.md) stay unchanged.

B.3.16 concludes when the reviewed documentation merges. The live comparison moves to Phase D scanner integration and must precede any proposal to change policy. Phase B.3 and issue #31 remain open. This decision authorises no execution, further investigation or B.3.17 work.

## What a path match means

The [protected inventory](scanner-evidence-contract.md#what-a-pass-must-cover) determines what is due independently of planning and ordinary filters. A global path match says only that a name satisfies a configured expression. Even without a match, the source can skip an input during [archive handling](gitleaks-snapshot.md#snapshot-policy-and-upstream-semantics), before supplying a fragment. The [detector can count bytes](scanner-feasibility.md#what-the-interfaces-report) before deciding to skip evaluation. Conversely, a rule-specific condition can suppress a finding on fully processed input.

A finding can survive a gap elsewhere. Without an attributable check the private subtotal is unavailable. Zero requires a verified negative and no counted positives. For [complete coverage](scanner-evidence-contract.md#attribution-coverage-and-success), the worker and host must independently account for every required contribution. Missing proof blocks validation. Authoritative success also requires a clean scan, a passing aggregate and [closed evidence](scanner-evidence-contract.md#closing-and-retaining-the-judgement).

## Static comparison

The [catalogue](tool-catalogue.md) pins Gitleaks 8.30.1 to [revision `83d9cd684c87d95d656c1458ef04895a7f1cbd8e`](https://github.com/gitleaks/gitleaks/commit/83d9cd684c87d95d656c1458ef04895a7f1cbd8e). The assessment verified the standalone executable's bytes against the catalogue. Its embedded [default TOML](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/config/gitleaks.toml) matched the [pinned SHA-256](../../src/adapters/gitleaks-snapshot.ts#L23-L30) `e163e53b9e7e8a8511e77271e2b323ed057759542a6d988258afe3a1fa329caf`. The frozen trials used a [different executable](gitleaks-snapshot.md#published-stdlib-image) with the same rules file. That digest establishes neither executable identity nor effective configuration.

The candidate removes **24 of 25 distinct global path expressions** from the full file. The remaining expression matches a terminal lowercase `.git` component. Both [snapshot](../../src/core/snapshot.ts#L52-L64) and [history](../../src/adapters/git-history.ts#L385-L400) checks already refuse `.git` at any depth, ignoring case.

All other parsed fields match, including 13 global value expressions and two global stopwords in order. The complete text of the 222 rules is unchanged byte for byte, preserving order and five rule path predicates. Nine rules retain 13 rule-specific allowlist groups. One group explicitly requires both a path and a line match. The other twelve leave the condition unspecified.

The assessment tested each expression separately on synthetic ASCII relative paths. Each removed expression had a staged text example within platform path limits that matched it alone. The results apply only to these names and this static representation.

## Counting contributions

The **123 cases contain 189 synthetic positions**. Each position represents one planned input or control, identified by case and ordinal. The totals include refused and unissued work.

| Population | Cases | Positions | Positions losing their last global path match |
| --- | ---: | ---: | ---: |
| Path examples | 51 | 51 | 48 |
| Frozen snapshots | 9 | 19 | 1 |
| Frozen history and outgoing updates | 14 | 62 | 2 |
| Focused controls | 42 | 50 | 10 |
| **Primary subtotal** | **116** | **182** | **61** |
| Supplementary examples | 7 | 7 | 2 |

Of the 61 primary positions losing their last match, three fail platform checks and one is empty. Among 148 proposed non-empty primary positions, **57 positions across 56 cases** therefore lose their last configured global path match. One case contributes the same addition against two parents. These counts say nothing about additional files scanned or gates passed.

The original offline analysis reports three identical sets of eight products from the initial run and two replays. Independent review compared the originals and two further replays pairwise. All 24 comparisons matched byte for byte. Neither study ran a scanner, configuration loader, caller or gate.

## Frozen scenarios

Only **three of 23** frozen scenarios lose a global path match. The assessment mapped the [nine snapshot](../../scripts/gitleaks-qualification.ts) and [fourteen history](../../scripts/history-qualification.ts) scenarios without rerunning them.

| Scenario | Contribution losing its last match |
| --- | --- |
| Snapshot `incomplete` | Untracked `go.sum` in the working tree |
| History `incomplete` | Addition of `go.sum` in the tested commit |
| History `historical-policy` | Addition of `.gitleaks.toml` in an earlier root commit |

The [snapshot](gitleaks-snapshot.md#pr-24-hosted-completion) and [history](gitleaks-history.md#pr-27-hosted-completion) trials recorded scanner errors and blocked aggregates in all three. Those outcomes do not locate the skip.

The historical `.gitleaks.toml` was [isolated scan input](gitleaks-history.md#scanner-and-evidence). A separate platform file supplied trusted configuration. The [local check](../../tests/gitleaks.test.ts#L763-L775) counted one summary with findings alongside incomplete coverage. It established neither the number nor the exact source of findings. The [hosted check](../../scripts/history-qualification.ts#L460-L496) required an error without checking finding counts. Restoring coverage while retaining any finding would still block validation.

## Phase D comparison

In an [earlier trial](gitleaks-snapshot.md#tool-and-runtime-admission), cumulative isolation filters denied the standalone build an executable memory mapping at startup, before input processing. That refusal applies to the tested conditions. B.3.16 lacked a verified copy of the frozen standard-library build, verified caller materials and an admitted environment with independent recovery.

Effective loading, source handling, actual processing, finding multiplicity, fault handling, independent consumption, retirement, gate execution and evidence closure remain unverified for this comparison. Newly processed inputs, coverage gains and losses, and changes in findings remain unknown.

The [live comparison](redevelopment-qualification.md#scanner-equivalence) requires separate owner authorisation.

1. Verify each arm's executable, caller, provenance, effective configuration and qualified environment. Check that the reference extending the defaults and an explicit unedited full file give equivalent settings and behaviour. Then verify that only the intended path settings change with the candidate, both at the source and in the detector.
2. Use matched protected inventories and fresh single-operand workloads. Hold the engine, flags, source interface, fragment boundaries, limits and other semantics fixed. Include all 23 scenarios and adverse controls. Record release or refusal, source disposition, processing, completion and findings per original contribution. Reconcile the worker account with [independent host consumption evidence](gitleaks-snapshot.md#input-and-consumption-evidence) per position and across the scan.
3. Measure gains and losses in processing, coverage and findings separately. Identify every newly processed input. Compare finding multiplicity by contribution, path, fragment and rule. Distinguish newly attributable findings from new detections. Keep unresolved comparisons explicit. Investigate losses, false positives and costs.
4. Test omissions, substitutions, partial reads, cancellation, withdrawal and missing terminal records. Prove workload and session retirement separately. Reconcile the actual gate decision and evidence closure against the [B.3.15 target](scanner-evidence-contract.md) and all [six assurance claims](../security.md#assurance-for-a-validation-result). Adoption requires compatibility review, a new policy identity and explicit owner approval.

[Phase B](../roadmap.md#implementation-phases) retains feasibility and measurement. Base throughput on work actually completed. Report blocked and skipped work separately and reject apparent savings from lost coverage. Phase C must qualify generic native enforcement and independent recovery under [ADR-0011](../adr/0011-execution-isolation.md) with exact host admission. The [PR #27 Python baseline](../adr/0012-typescript-and-rust.md#baseline-and-transition) stays frozen without extension, requalification or fallback.

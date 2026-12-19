# Phase B.3.11 — Binding Git inventory authority to scanner results

**Given a complete, independently selected inventory, the model could bind verified Git content to one operation through hand-off, each scanner release and aggregate evaluation.** Five incomplete inventories also passed. The checks established agreement with the selected scope. Two questions still block [issue #31](https://github.com/lloydsmart/ci-workflows/issues/31). Who can establish that nothing required was omitted? When can a consumer rely on the complete decision?

On 18 December 2026 the owner accepted the independently corrected conditional finding and approved the following two directions for qualification. No dedicated authority service, persistence mechanism, receipt format, cryptographic protocol, contract migration, execution topology or production implementation was selected. Production execution remains unavailable. Neither decision authorises another experiment.

## Decision A — Required inventory scope

Extend [B.3.10 Decision A](git-inventory-authority.md#decision-a--inventory-authority). Require one coherent, independently established generation at attempt time, supplemented by independently retained event roots. Block success whenever required inventory authority is unavailable or insufficient.

- Include every in-scope direct branch and tag ref, its direct target and any peeled tag target, and every required remote-tracking ref in the controlled source. Retain the tested revision and tree independently even when unreachable from named refs.
- Retain required displaced historical roots after force updates and deletions. An old destination ID records a transition. It neither cuts off ancestry nor automatically selects another root. Where policy requires an event-time snapshot, establish it separately.
- For pre-push, keep one independently identified destination per operation. Independently establish every expanded proposal before Git filtering, including source, destination ref, old and new IDs, force and lease intent. Preserve filtered identities, applicable tips and independently justified dispositions. Keep every required deletion even when reachable content and scanner operands stay identical.
- Require positive evidence of an empty update inventory. Reconcile ordered hook records, exact bytes, counts and completion separately. Distinguish [proposals, hook delivery, pack-generation inputs, transmitted commands and remote acceptance](git-inventory-authority.md#pre-push-limits-from-upstream-source). Validation grants no authority to push.

Retain [B.3.10 Decision B](git-inventory-authority.md#decision-b--source-protection). Start with an exclusively controlled synthetic source. Verify original eligibility and detached HEAD in the protected history environment. Maintain continuous source stability from first reliance through reader completion and independently verified transfer of the immutable object closure. Protect the receiver's actual material through last use. Account separately for any remaining planner, sender or applicability dependency on the original.

Local authority must cover the controlled namespace, event records, request and applicable sender. [Hosted authority](git-inventory-authority.md#hosted-authority-remains-open) also needs demonstrated visibility and retention for the authorised principal, including any required fork history, approved caller and policy, protected roles, fresh job activations and independently verified status. A checkout or event label alone cannot establish these facts.

## Decision B — Authority and acceptance guarantees

Carry B.3.10's inventory and source protection requirements through to acceptance. Require independent evidence for each property. Verify authority outside the reporting workload at acquisition, hand-off, admission, each release and final evaluation.

| Property | What the verifier must establish |
| --- | --- |
| Authenticity | Who produced the inventory and how it reached the verifier. |
| Authorisation | The producer's current permission to issue it for this scope. |
| Completeness | Every required ref, root and transition is accounted for, including those that leave content unchanged. |
| Freshness | Valid issuance for this attempt, with current approval, expiry and withdrawal checks. |
| Coherence | The relevant facts belong to one consistent generation, with separate evidence for any required historical snapshot. |
| Applicability | The correct repository, event, source, operation, destination and policy. |
| Finality | The complete authoritative decision binds the evidence, settlement and outstanding obligations. No credible outstanding operation can change a required claim. |

Keep one canonical versioned scanner obligation wherever practical. Preserve [strategy C](hosted-trust.md#when-can-a-task-be-ready). Select immutable obligations independently of live readiness, then verify the actual held workload and current authority before each single-use release. Keep scanning independent of ordinary planning, path selection and project grants. Continue to suppress findings without recognised matching host evidence. Preserve independently attributable, secret-safe partial diagnostics separately where justified.

**Withhold authoritative success until enforceable [evidence closure](native-enforcement-feasibility.md#evidence-closure-and-external-acceptance).** Settle all authorised producers' operations and deliveries. The consumer must independently verify the authorised gate and its complete decision. For hosted runs, the consumer must also confirm after the gate exits that both the check and the run attempt finished successfully. Recheck that the approval still applies to the candidate when relying on it.

## Experiment and independent reproduction

At [`140ce9d`](https://github.com/lloydsmart/ci-workflows/commit/140ce9d670e26466e8125ec20c69d9c1441b13bf), local Git processes read synthetic SHA-1 and SHA-256 repositories. The reference used the unchanged [per-object reader](../../src/adapters/git-history.ts#L285-L328). A separate copy added support for confirmed zero updates, retained event roots and an intervention after the first verified object. The candidate traversed all proposed new tips and checked separately scripted hook delivery. No live hook, sender, pack transfer or remote transaction ran.

The trial used the repository's comparison, invocation, [planner selection](../../src/core/results/planning.ts#L218-L263), [history input and coverage](../../src/adapters/gitleaks-history.ts#L43-L127), [unit reconciliation](../../src/core/experimental/scanner-coverage.ts#L197-L241) and [v1 evaluator](../../src/core/results/index.ts#L154-L227) where reached. One process scripted the issuer, witnesses, scanner and host observations, recovery, publishers and terminal verifier. The [frozen release checks](../../src/adapters/gitleaks-execution.ts#L222-L280) did not run. No detector, native workload or hosted job ran.

Independent review matched all 65 reference TypeScript files and the licence to the revision. Separate strict TypeScript checks passed for the reference and candidate. Both fresh offline replays matched each other and all ten preserved deterministic outputs byte for byte. Independent reconstruction checked the fixture graphs, manifests, identities, release sequences, evidence and outcomes against the specified stimuli before comparison with the expected results. Full planner objects and private origin references could not be reconstructed from serialised records. Planner selection relied in part on replay.

## Reconciled controls

Each of the eight reference controls used two expectations against unchanged code. All eight passed against their own view. An independently specified full manifest exposed the missing deletion, force update and tracking ref. Both complete histories passed. Changes to endpoint, issuance generation or force intent also passed because the v1 history identity omits those facts.

| Population per replay | Controls | v1 evaluations | v1 passes | v1 blocks | Final model acceptances |
| --- | ---: | ---: | ---: | ---: | ---: |
| Unchanged reference | 8 | 16 | 13 | 3 | Outside model |
| B — Identity | 33 | 33 | 32 | 1 | 18 |
| C — Completeness | 43 | 43 | 5 | 38 | 5 incomplete |
| D — Pre-push | 24 | 24 | 4 | 20 | 4 |
| E — Hand-off | 23 | 23 | 3 | 20 | 2 |
| F — Lifecycle | 71 | 71 | 26 | 45 | 1 |
| G — Evaluation | 43 | 43 | 19 | 24 | 2 |
| H — Retry | 10 | 10 | 4 | 6 | 2 |
| Candidate subtotal | 247 | 247 | 93 | 154 | 34 |
| Total | 255 | 263 | 106 | 157 | 34 |

All 154 candidate v1 blocks remained unsuccessful. Of 93 passes, the additional checks refused 58 before acceptance. Of 35 initial acceptances, one was invalidated. Final dispositions were **29 successful positive controls, five accepted incomplete inventories, 210 blocked, two labelled unsupported and one invalidated**. The five incomplete successes matched the experimental predictions but would violate Decision A.

All 255 IDs were unique. Removing the ID leaves 246 distinct candidate stimuli because `F.between.cancel` and `H.cancel` coincide. Several different faults also produced identical retained records. A generic refusal cannot identify the exact check. These deterministic controls give no statistical reliability estimate.

Three operational restrictions account for two unsupported labels. `C.snapshot` lacked a required event-time snapshot and `D.peerless` modelled a peerless deletion. Both were labelled unsupported. `C.two-destinations` received an unsupported-operation refusal but counted as blocked. No successful event-time snapshot path was demonstrated.

## Five accepted omissions

The regular fixture had one initial commit and four children selected by the tested revision, a tracking ref, a force update and a displaced event tip. The mixed case added a child reachable only through a filtered proposal. Losing one such child removed its commit, tree, blob, comparison and operand.

Both scanner channels agreed and all four coverage flags passed over each reduced inventory. The fixture generator retained the complete graph and proposals. The verifier relied on its designated sources to establish scope.

| Omitted fact | What survived and what could expose the omission |
| --- | --- |
| Force update | The proposal and its 142-byte hook row both disappeared. Only the rewrite selected that tip. Five operands fell to four. A complete independent request or delivery would disagree. |
| Deletion | The proposal and its 107-byte row both disappeared. The old tip remained an event root. All five operands survived. The tip alone cannot identify the requested deletion or destination name. An independent transition record or complete delivery could expose the loss. |
| Tracking ref | The declaration and installed source both lost the name. Git correctly listed the two remaining refs. Loose objects could not establish the missing name. An independently complete namespace would expose it. |
| Retained event root | Both issuer and event witness omitted the displaced tip. Its ID survived in the deletion and delivery. A rule requiring that displaced history could detect this case. A complete witness blocked `C.partial-events` before admission. |
| Filtered proposal | Ten proposals fell to nine and six operands to five. Both deliveries contained the same six records and 723 identical bytes. Even perfect hook capture cannot distinguish those expansions. |

The filtered case isolates information lost in projection. Other omissions relied on correlated inputs or the rules for selecting history. Substitution controls with a full expectation rejected a different authority object before semantic checks or rejected both v1 channels for the wrong scope. Those refusals do not establish that an appointed producer is exhaustive.

All 19 delivery alterations blocked before release. With confirmed completion, zero proposals and four entirely filtered proposals both yielded empty hook delivery. Four history operands remained due in the first case and five in the second. A deletion alone still required four. The dispositions and order were stipulated.

## Identity and hand-off

The [work ID](../../src/core/planning/index.ts#L118-L153) binds the independent scanner requirement, repository name, event, invocation, tested commit and tree, platform and registry. [History scope](../../src/core/results/evidence.ts#L55-L81) adds mode, trusted policy and manifest. The specialised input joins the invocation binding, work and issued view. The [generic constructor](../../src/core/results/planning.ts#L28-L103) requires history for pre-push but permits other committed invocations to omit it.

The candidate joined the selected authority and verified transfer to that input. It checked generation, receiver activation, delivery, ordered bodies and payloads, then associated each ordinal and release with its observations and both publications. The gate reconstructed those relationships from the protected log. The trial trusted the log's origin and derived equivalent invocations afresh within the process.

- The model treated 16 contexts as authorised. They shared one history and one verified closure. Each of the v1 work, scope and input identities took two values. Only the invocation change distinguished them. There were 16 distinct authority identities and 16 distinct joined assignments. Varying the attempt alone with fixed invocation text was artificial. A retry needs a fresh invocation.
- All 15 cross-authority submissions failed after fresh local releases. Fourteen passed v1. `G.relay` kept current peers but failed the publication association. `H.twin` matched every visible identity but failed the prior and publisher reference checks. Mutual agreement on a wrong producer could still pass v1.
- Across separate cases, 156 assignments used 32 distinct IDs and 630 releases used 153. Serialisation loses object capabilities, `WeakSet` and `WeakMap` membership, peer references and consumption state. Equal values cannot establish fresh authenticated issuance or continuing authority across jobs or coordinator replacement.
- An old issued view passed the standalone input check but failed the fresh capture association. The receiver reverified matching retained bytes against a fresh capture. Retrying leaves earlier recovery obligations intact.

Acquisition reached the first verified object in 181 cases. The reader returned 176 histories. The receiver produced 169 transfer records and bound 156 assignments. Group E had six refusals at source and 13 at transfer, including changes to eligibility and retained material. Loss of custody blocked after one release or after all five. Observations sampled separate copies from the issued view. Byte agreement under exclusive fixture control cannot prove presentation of the actual mounted object, hostile writer exclusion or disposal.

## Release, cancellation and finality

Across all candidates, 639 admissions led to 630 simulated releases. Nine holds remained unspent. Unit reconciliation recorded 608 clean pairs, 11 errors and 11 units with findings. The v1 scanner outcomes were 98 passes, 112 missing results, 34 errors and three failures. The gate recognised 130 host successes and one failure. Another 116 host results were absent or inadmissible. The model quarantined 212 unsuccessful cases with reservations and demonstrated no reclamation.

Of 71 lifecycle controls, 50 applied cancellation, withdrawal, expiry, issuer loss and coordinator replacement once at each of ten positions. Repeated stages used their first occurrence.

| Intervention | Admissions / releases per case | Effect |
| --- | ---: | --- |
| Selection, reading, transfer or admission | 0 / 0 | Refuse selection, discard partial capture, deny transfer or withhold admission respectively. |
| Before release | 1 / 0 | Withhold payload and retain the charge. |
| Running | 1 / 1 | Execution remains possible. The model records completion after denial. |
| Between releases | 1 / 1 | Keep the first observation and refuse the next admission. |
| Worker completion | 5 / 5 | Preserve observations and reject credit retrospectively. |
| Closure | 5 / 5 | Refuse settlement. |
| Acceptance | 5 / 5 | Refuse terminal consumption despite earlier settlement. |

These 50 produced 90 admissions, 85 releases, 15 provisional v1 passes and no acceptance. The other 21 produced 19 blocks, one invalidation and one final pass. In `F.safe-charge` the model assumed a harmless controlled reservation. Settlement never inspected the residual reservation value.

**Inspection found two limits on completion claims.** In all 17 cases that released only one of five operands, the trial submitted a completed worker report and a host record claiming successful completion. All blocked overall. The [frozen integration](../../src/adapters/gitleaks-execution.ts#L325-L390) distinguishes incomplete execution and contract violations. The trial cannot establish reliable reporting of partial execution.

The scanner passed with scripted planner absence, failed policy verification or an unselected plan with the same ID. Each aggregate blocked. The trial awaited selection before capture, so independent progress if the planner hangs or throws remains unproved.

The serial model assumed instantaneous notification, cooperation and surviving accounting state. Loss could not race an indivisible release. Reservation began after some input preparation. No live enforcement or independent recovery was demonstrated. [B.3.8](native-enforcement-feasibility.md#resource-lifetimes-and-admission) still requires independent capacity control before first material commitment, recovery headroom, fencing against surviving rights and separately proven original workload and session retirement. Keep uncertain resources charged and quarantined. Disposal cannot upgrade failed validation. Only independently controlled, fully accounted and harmless reservations may survive success.

**The decision digest did not commit to the full decision.** The normal digest appeared in 43 cases with three final acceptances, 39 blocks and one invalidation. Its inputs covered the authority identity, assignment, publications, retirement and inner v1 result. Decisive outer faults, disposition and settlement were omitted. Identical inputs explain the repeated digest. No cryptographic collision occurred.

The terminal verifier used the same process, expected values, object identity and a local consumption flag. Eleven cases presented the normal terminal value. Across all candidates, 34 final acceptances had 31 distinct terminal digests and ten refusals retained an earlier settlement.

In `F.post-acceptance` the model settled, consumed a simulated terminal result once, then injected a contradiction. It cleared settlement and acceptance and quarantined the domain. Consumption remained recorded. This invalidated provisional internal success. No external consumer acted and no reversal of prior reliance was demonstrated. Fence affected admission immediately on credible contradiction and invalidate dependent results without a dispute timeout. The [hosted provider assumption](native-enforcement-feasibility.md#decision-b--provider-owned-infrastructure) supplies no missing closure proof.

## Findings and aggregate decisions

All six controls blocked correctly. The ledger counted 17 synthetic occurrences across 11 units. In each case the first two belong to the tested child's change. Where present, the third belongs to the initial patch. No genuine detector findings were produced.

| Control | Occurrences | v1 count | Relevant condition |
| --- | --- | ---: | --- |
| `G.findings` | 1–3 | 3 | Threshold reached |
| `G.find-then-loss` | 4–5 | 2 | Withdrawal before the second unit |
| `G.find-then-gate` | 6–8 | 3 | Submitted authority missing |
| `G.find-then-skip` | 9–11 | 3 | Later worker skip conflicts with host coverage |
| `G.find-then-host-missing` | 12–14 | null | Aggregate host omitted |
| `G.find-then-plan-missing` | 15–17 | 3 | Planner absent from the outset |

The aggregate retained 14. In `G.find-then-host-missing`, matching worker and host observations established occurrences 12 and 13 on the first unit and 14 on the second. All five pairs finished before the trial omitted the aggregate host record. The [evaluator](../../src/core/results/evidence.ts#L185-L231) requires a recognised host with matching producer before exposing the report. It correctly marked the scan missing and returned null findings. No count was admissible.

The local ledger survived the omission by copying the same unit reconciliation. It provides no independent authentication across failure. Preserve v1 suppression. Separate partial diagnostics require authenticated unit provenance, bounded counts, permitted severity, safe ordinal associations and fixed reasons. Never promote an unsupported worker claim or expose raw matches.

## Development corrections

- `E.origin-moved` expected five admissions and releases but initially stopped at source with none. Movement before capture would correctly invalidate eligibility. Moving administration only after verified transfer allowed all five releases from held material.
- `G.empty-support` initially passed under the implicit default. A separate trusted policy explicitly requiring Markdown support correctly blocked on [unavailable support](../../src/core/results/coverage.ts#L77-L91). Both comparisons had distinct commits, equal trees, zero changes, zero tasks and identical scanner evidence. The [scope rule](../../src/core/planning/scope.ts#L223-L227) requires an explicit declaration here.

Independent review justified both intended expectations. Timing, fixture construction and selection wiring changed. The pinned evaluator stayed unchanged. Only the two earlier discrepancies and gate results survive from the reported 237-control development run. Its complete sources, traces, edit history and chronology could not be independently verified.

## Structural accounting

Independent review reconciled all ten samples. The regular five-operand SHA-1 case measures raw content and selected compact UTF-8 records separately.

| Measurement | Bytes |
| --- | ---: |
| 16 verified object bodies | 1,367 |
| Projected scanner content | 36 |
| History manifest | 7,172 |
| Four existing aggregate input channels | 1,023 |
| Authority, event witness, transfer and joined identity | 4,165 |
| Total additional modelled records | 12,251 |

The 36 bytes already occur in the blobs. The manifest includes 1,184 bytes of candidate event extensions. The 4,165 bytes cover prior authority (3,340), event witness (360), transfer (399) and joined identity (66). The 12,251 bytes **include** those 4,165 plus permits (1,681), retirement (641), processing (4,971), publications (361) and closure (432). The model deliberately repeats inventory fields, identities and diagnostic summaries. The total excludes actual delivery, full traces, duplicate holds, authentication, protected state, recovery and transport costs.

Inventory grows with names and proposals, custody with selected objects and bytes, and release accounting with logical contributions. By inspection, a clean attempt with n operands checks all material 2n + 3 times and uses 4n + 8 clock ticks. The artificial 100-tick window therefore allows at most 23 clean operands despite a 64-hold ceiling. Fresh attempts repeat verification while unresolved charges survive. These figures establish no marginal production overhead, minimum representation size or runtime performance.

## Architectural disposition and priorities

| Approach | Engineering assessment |
| --- | --- |
| Extend existing identity derivations | Distinguishes supplied facts. A digest alone cannot establish producer authority, completeness or live revocation. |
| Separately authenticated authority receipts | Can establish an approved selection. Equal-scope evidence remains transferable unless each use independently enforces its association with the operation. |
| Combine identity binding and independent verification | Only this additional candidate ran. The substitution controls support both properties. Shared omissions still pass. Comparative implementation cost remains unknown. |

A smaller versioned extension could carry mandatory references through invocation, scanner expectation, verified transfer, release, observations and evaluation. The evidence does not require parallel gates or duplicated records. The instrumented reader retained v1 labels despite changed semantics. The [policy and coverage checks](../../src/adapters/gitleaks-history.ts#L18-L126) lack an explicit event-root count. Any migration must reject missing or mixed evidence and prevent a standalone v1 pass bypassing the required checks.

Preserve the [selected planner return](aggregate-results.md#establishing-the-inputs), both comparison endpoints, independent policy provenance, per-source settings and coverage obligations even on empty comparisons. Retain all [six assurance claims](../security.md#assurance-for-a-validation-result). Input evidence covers the supplied graph. Presentation, consumption and execution were modelled, validator semantics were untested and result completeness remains provisional. Keep [fresh single-operand execution, original-object witnesses and detector checks](../adr/0015-scanner-coverage.md) as references.

Retain the [strict TypeScript core, generic Rust enforcement and observation, separate recovery and frozen PR #27 Python baseline](README.md#phase-a-architectural-reset), [crun and systemd isolation](../adr/0011-execution-isolation.md) and [exact host and release requirements](../adr/0014-native-distribution.md). Persistent Linux and WSL still require separate qualification.

**Recommended next priority, subject to separate owner authorisation.** B.3.12 should investigate independent inventory producer guarantees and completeness. Retain independently established original facts while varying one appointed source at a time. Distinguish detectable omissions from cases where all trusted observations coincide.

Later priorities are irreversible release and surviving execution rights, cancellation races and independently enforceable recovery, authoritative closure and external terminal verification, then the smallest credible versioned contract extension. Consider structural efficiency and separately justified acquisition optimisations afterwards. Keep [sequential persistent Git acquisition](git-acquisition-feasibility.md) as the preferred candidate and the independently verified per-object reader as reference. Each investigation requires separate owner authorisation.

**Subsequent result.** [B.3.12](git-inventory-producers.md) reproduced all five omissions and established when a complete operation and an incomplete submission looked identical to the verifier. The owner retained both decisions and prioritised operation custody and irreversible release rights.

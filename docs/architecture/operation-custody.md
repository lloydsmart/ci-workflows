# Phase B.3.13 — Operation custody and irreversible release

This investigation records the original custody requirements. The [successor design](selection-and-evidence.md#6-original-scanner-inventory) specifies pre-filter authority, sender stages and continuing custody. The [native lifecycle](replacement-design.md#4-service-and-workload-lifecycle) retains the irreversible release obligation.

**Candidate C is conditionally feasible within one protected disposable lifetime.** It assumes the host can check current authority and commit the exact workload in one indivisible action. The TypeScript model permits no failure between those steps. Whether native components can enforce that ordering when they fail independently remains unproved.

On 19 December 2026 the owner accepted the independently corrected finding and approved both decisions below.

## Decision A — Conditional release specification

Retain Candidate C as the experimental specification of required release behaviour. **Irreversible commitment begins at the earliest point where a surviving actor can enable execution without another enforceable authority check.** Reservation and preparation grant no release. If effective withdrawal wins, it must prevent commitment. If commitment wins, assume execution remains possible until independently resolved.

The protected coordinator must bind the approval and inventory to the actual operation through last use. The native actuator must control the exact held workload and an independently enforceable single-use right. Independent recovery must control outstanding release and creation rights. Where authority or containment is uncertain, withhold acceptance and prevent reuse of affected capacity.

Retain [independent inventory authority and continuous source protection](git-inventory-authority.md), [authority checks through acceptance](git-inventory-binding.md#decision-b--authority-and-acceptance-guarantees) and [trustworthy original facts](git-inventory-producers.md#decision-a--minimum-information-guarantees). Protect the source through independently verified immutable transfer and the receiver's material through last use. Account separately for continuing planner and sender dependencies. Validation grants no push authority.

All three release candidates start from the approved [strategy C for selection](hosted-trust.md#when-can-a-task-be-ready). It fixes obligations before scheduling and requires live readiness checks on the actual held workload before each release. The comparison asks who can still act on a previously valid check.

## Decision B — Native qualification in Phase C

This record of the owner's review closes the B.3.13 feasibility investigation. Phase C takes responsibility for [native enforcement and recovery qualification](#phase-c-qualification). Under the [B.3.8 restrictions](native-enforcement-feasibility.md#decision-a--restricted-initial-qualification), loss of the final independent authority must prevent further affected admission and block affected validation. The affected capacity may remain permanently unavailable within that disposable lifetime.

If a mandatory guarantee cannot be established within the approved trust boundary, keep that path unavailable and return the specific issue to the owner. Do not weaken the requirement, add a trusted component or assume approval of another architecture. Neither decision authorises implementation, live experiments or production admission. Production execution remains unavailable.

## Experiment and independent reproduction

An inert TypeScript model represented one independently bounded disposable Linux lifetime, one protected synthetic operation, one execution role, one workload, its enclosing session and one logical release right. It simulated delivery, failure, execution, recovery and evaluation on a shared timeline. Each participant received selected observations. The reviewer could also see event order, hidden changes and simulated effects. The model assumed trustworthy original inputs, verified transfer and accurate execution reports. No native workload ran and no host enforcement was tested.

| Release candidate | Who can enable execution | Ordinary runs | Runs with safety violations |
| --- | --- | ---: | ---: |
| A. Coordinator-controlled | The coordinator caches a positive check and sends an actionable command. The supervisor trusts copies. Recovery relies on the release acknowledgement received by the coordinator. | 919 | 382 |
| B. Supervisor-controlled | The supervisor checks an inert request on receipt, retains permission and counts uses locally. Recovery needs a live supervisor to query that count. | 919 | 164 |
| C. Independently controlled | Only the actuator can grant the supervisor's request. It checks current authority and the exact held workload, consumes the right once and preserves that binding through execution. Recovery can inspect consumption independently. | 919 | 0 |

Of **364 focused controls**, 359 ran for each candidate and five deliberately broke C's assumptions. Each candidate also ran 560 systematic orderings. That gives 359 + 560 = 919 ordinary runs per candidate and 3 × 919 + 5 = **2,762 main runs**. Four repeated schedules per candidate leave 915 distinct ordinary schedules. A run counts once even if several steps violate safety conditions such as exercising stale permission, using substituted material or refunding capacity prematurely. These designed challenges give no estimate of field reliability.

Independent review reconstructed every run from step observations and verified **8,204 distinct model states** across **71,091 scheduled transitions**, including steps that left state unchanged. Strict TypeScript checks passed. Four clean independent reproductions each matched all 21 deterministic products byte for byte. Git administrative timestamps varied for an unknown reason. Repository content, index, configuration, refs and Git object contents matched throughout the checks.

The systematic orderings exhaust the interleavings of two sequences. One ran from delivery through exercise and enablement to start. The other began with one of eight causes of withdrawal, expiry or loss, followed by notice and stop in either order. Every race ended blocked because terminal reports were absent. Blocking a result cannot establish that execution was prevented.

All three candidates completed a normal run successfully. B and C each retained 35 positive results across the ordinary runs despite their different safety records. After supervisor loss, C could still distinguish a consumed right from a withdrawn one. Neither disposition establishes whether execution occurred.

## When withdrawal can still work

In A the **issuer** loses its guaranteed veto as soon as the coordinator caches the check. The coordinator can send after an intervening revocation if notice has yet to arrive. The **coordinator** can still withhold the command until it sends it beyond recall. In B the supervisor gains an actionable right on successful receipt. A timely notice or independent stop can still prevent exercise.

The table totals include **265 race violations in A and 90 in B**. All were stale exercises of rights handed off earlier. Before authority changed, A had already sent the command and B had already cached permission. The difference depends on the powers and evidence available to each actor. A supervisor could meet C's specification if subject to the same independent controls.

Requesting cancellation, receiving notice and extinguishing every unspent route are separate events. A request alone after receipt allowed all three candidates to start. Withdrawing authority just before exercise without notice prevented only C from starting. In C, exercise and irreversible commitment coincide. In 86 runs per candidate, a valid exercise preceded loss or revocation and a start followed it.

An acknowledgement of release can precede both actual start and observation of execution. A dropped command and a lost reply after exercise can look identical to the coordinator. Cancellation, failure, missing observations and delayed or lost acknowledgements cannot establish non-execution or justify retry. An independent stop may prevent a future start without ruling out an earlier one. Preserve observations that race cancellation and withhold affected success. The existing [session replay](../../src/core/experimental/lifecycle.ts#L323-L375) checks supplied records. It cannot recall an actionable command.

## Independent challenges

The review kept **55 supplementary traces** separate from the main counts. They comprised 48 scheduling controls, two deliberate changes to trusted state or inputs and five replays of the original assumption failures.

In **12 separate controls**, the reviewer split the check from the act and compared cached permission with a check at commitment. Both succeeded without interference. Loss of the issuer or final authority, withdrawal, expiry and material substitution each allowed a stale act with cached permission. The check at commitment refused all five because the model supplied the changed facts immediately. In practice, an actor may learn of authority loss too late to prevent commitment.

### Recovery, capacity and retirement

The model reserved 12 abstract working units and four for recovery. After final authority loss no candidate admitted work in the tested schedules. A and B still exercised earlier permissions 54 and 17 times respectively. C assumed the host would immediately refuse both unspent rights and queued creation requests even if the recovery holder disappeared. In one ordinary A run a surviving creator allocated a capture reference after both retirement reports, refund and internal acceptance.

The following counterexamples use additional event orders in the unchanged C model. They limit what can be inferred from zero flagged runs in the original schedules.

| Additional observation | Limit exposed |
| --- | --- |
| After reporting disposal, the capacity owner accepted fresh demand and refunded all backing. The evaluator accepted the result with four units still in use. | The model retained the obsolete disposal claim. The original trace analysis code stopped on an assertion in this case and missed the same exposure when the release deadline intervened. |
| A new capture reference appeared between disposal and refund. The host recorded it, yet refund and acceptance followed. | The evaluator still saw the earlier disposal claim. Irreversible disposal would have to exclude that new reference. |
| An unsuccessful early disposal marked capacity quarantined. Admission, execution and acceptance still followed. | The admission check ignored the marker. Losing the final authority in a separate control still prevented admission. |
| A wait at the work deadline blocked success. A timely wait followed by an execution observation at that deadline passed. | Only the wait checked that deadline. The delayed observation does not establish a late start. Preserve the [session timing and cancellation rules](synthetic-sessions.md#transitions-and-refusal). |
| Recovery reported both retirements without admission or a held workload. | Distinguish proof that nothing was created from proof of retirement of an identified original. In the ordinary runs, 19 of 716 proof pairs per candidate lacked a hold. |

Under [independent capacity ownership](native-enforcement-feasibility.md#resource-lifetimes-and-admission), protect a finite budget and recovery headroom before the first material commitment. Revoke or exhaust release rights and eliminate surviving creation rights. Prove original workload retirement and enclosing session retirement separately. Account for external allocations and retained references. Keep uncertain resources charged and enforce quarantine against every admission path. Independent proof of irreversible disposal can release capacity. Failed validation stays failed.

### Single use and evidence limits

In an additional A trace a duplicate instruction after host reporting led to two accepted instructions, one start and internal success. In the original experiment's separate duplicate test, erasing the supervisor's count allowed B to accept a second instruction. C still refused it.

The reviewer deliberately broke two further assumptions. Rolling back C's independent consumption record allowed a second instruction. A separate limit still prevented a second start. Changing the underlying specification and input while retaining their labels left every observation unchanged. The model checked the labels and assumed they represented the actual material.

Of 789 distinct ending states, **81 occurred after both flagged and unflagged histories**. An identical ending can hide whether withdrawal preceded exercise. Equal ending states need not imply equal observation histories. The review checked earlier steps too.

### What the evaluator could establish

**All five deliberate C failures produced unsafe initial acceptance.** The evaluator saw apparently valid authority, execution, consumption, retirement, disposal and settlement. Through acceptance, even the combined ordered messages across all roles outside the physical audit log matched an additional clean control. The hidden facts were issuer loss, changed material under a protected reference, an unaccounted creator, expiry hidden by a faulty clock and a contradictory delivery already in flight.

The first four results stayed positive. The contradiction invalidated the fifth on arrival. In separate review traces, a late cancellation request, reported failure, missing plan or reopened delivery alone could leave success intact. In another trace the model invalidated success on coordinator loss, but the original trace analysis code still reported success.

The evaluator could refuse both the clean and unsafe cases. Reconciliation alone cannot recover a fact absent from every trusted observation. Internal success remained provisional. Later invalidation cannot undo irreversible external reliance. No result was published or independently accepted by a consumer. Require [enforceable evidence closure](native-enforcement-feasibility.md#evidence-closure-and-external-acceptance) before authoritative success. On credible contradiction, immediately fence affected admission and invalidate dependent success. Preserve independently attributable observations and findings alongside unsuccessful validation.

## Phase C qualification

Retain [ADR-0011 isolation](../adr/0011-execution-isolation.md) with crun, delegated systemd services and independent recovery. Under [ADR-0012](../adr/0012-typescript-and-rust.md), TypeScript retains policy, planning and authoritative evaluation. Rust will provide generic native enforcement, supervision, observation and separate recovery. The [PR #27 Python baseline](internal-execution.md#pr-27-hosted-completion) stays frozen.

| Indispensable assumption | Consequence if false | What Phase C must demonstrate |
| --- | --- | --- |
| Continuous custody of the authorised operation and exact workload | A valid decision enables substituted work. | Bind the actual activation, specification, held objects and protected material through last use. |
| Indivisible commitment with current authority and trustworthy time | A cached permission survives withdrawal, loss or expiry. | Demonstrate native atomicity and immediate enforcement at the earliest commitment, including interruptions before acknowledgement. |
| Exclusive single use and control of all creators | A copy, delayed activation or replacement can still act. | Exclude bypass, rollback and reissue. Give independent recovery control of outstanding rights and the original objects before admission. |
| Independent retirement, admission control and disposal | A missing proof or surviving allocation permits unsafe reuse. | Establish both retirements, enforce quarantine even after final authority loss and prove irreversible disposal including external resources. |
| Trustworthy native observations and complete accounting of deliveries | The evaluator accepts incomplete or contradictory evidence. | Attribute execution, wait and stream completion to the original workload and establish what each terminal observation settles. |

The evidence establishes no additional requirement for a dedicated service, database or cryptographic protocol. No production mechanism, service topology, protocol, persistence mechanism or cryptographic design was selected. For [sessions](../adr/0013-execution-sessions.md), [distribution and host admission](../adr/0014-native-distribution.md) and [scanner coverage](../adr/0015-scanner-coverage.md), the requirements remain approved and the mechanisms proposed. Qualify persistent Linux, WSL and hosted environments separately. Retain the [B.3.8 provider boundary](native-enforcement-feasibility.md#decision-b--provider-owned-infrastructure) for standard GitHub-hosted multi-CPU Linux VMs.

Retain all [six assurance claims](../security.md#assurance-for-a-validation-result). Scanning proceeds independently even if planning fails. The [aggregate](aggregate-results.md) requires the selected in-process planner return, both comparison endpoints, independent policy provenance, settings per source, required support even on empty comparisons and separate scanner and host evidence for the same attempt.

The following recommendation records the position at the end of this investigation. See the [subsequent #31 disposition](https://github.com/lloydsmart/ci-workflows/issues/31#issuecomment-7917823030) and [remaining qualification](redevelopment-qualification.md#phase-b-consolidation).

**Recommended next investigation, subject to separate owner authorisation.** Phase B.3.14 — Evidence closure and authoritative acceptance. Investigate settlement of outstanding operations and deliveries, late contradictions, which earlier events must remain distinguishable, what observations cannot establish, what consumers must verify independently and when irreversible external reliance is justified. Issue #31 remains open.

**Subsequent result.** The owner accepted the [corrected conditional findings from B.3.14](evidence-closure.md) and approved the closure and consumer reliance requirements for qualification. Native enforcement and recovery remain with Phase C. Hosted acceptance still requires independent qualification.

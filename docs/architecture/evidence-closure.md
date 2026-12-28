# Phase B.3.14 — Evidence closure and authoritative acceptance

The [successor judgement design](selection-and-evidence.md#8-closure-and-judgement) and [restricted settlement comparison](restricted-comparison.md#7-settlement-and-correspondence) preserve these closure requirements and distinguish historical validity from current reliance.

**Authoritative success is conditionally feasible within one independently bounded disposable Linux lifetime per protected execution role.** A producer can finish while its earlier correction is still in transit. A consumer can verify a sound result and lose approval before acting. The model assumed control over both gaps. Independent review also found that the corrected experimental implementation could ignore visible contradictions. It remains unqualified.

On 19 December 2026 the owner accepted the corrected conditional conclusion and approved both decisions below for qualification.

## Decision A — Evidence closure and authoritative judgement

Retain **Candidate C's closure guarantees** as the qualification target. Evidence is closed when every required observation reconciles and no outstanding operation, right or delivery can contradict a required claim about the validation. Silence, receipt of all expected reports and local declarations of completion cannot establish this.

1. **Establish what is due.** Independently identify every obligation and every producer able to affect it, including host, recovery and capacity authorities. Bind the actual operation, [inventory authority and generation](git-inventory-producers.md#decision-a--minimum-information-guarantees), invocation, attempt, candidate, caller, platform release, policy and provenance, assignment and actual activation. Preserve [source custody](git-inventory-authority.md#decision-b--source-protection) through verified transfer and protect the material and continuing dependencies through last use.
2. **Settle work and delivery.** Finish the relevant operations, extinguish execution, creation and evidence publication rights and account for every previously authorised send through receipt and validation, including corrections. Exclude surviving copies, queued work, replacement writers and reopened routes. Independently prove retirement of each original workload and of its enclosing session separately.
3. **Resolve harmful exposure.** Under [B.3.8](native-enforcement-feasibility.md#decision-a--restricted-initial-qualification), keep uncertain resources charged and quarantine affected admission, permanently if necessary. Loss of the final independent authority blocks affected validation and admission. A fully accounted, independently controlled reservation can remain outstanding on success only if harmless to every claim. Reclaim capacity only on independent proof of irreversible disposal including external references. Disposal cannot reverse failed validation.
4. **Commit once.** Under current authority, reconcile the closed set or prove the earlier evaluation still covers it. Bind the complete disposition, reasons, evidence, settlement and intended publication route. Preserve earlier failures, integrity faults, contradictions and independently attributable findings, including on refusal. Only the designated gate may publish that judgement, once and while still authorised.
5. **Verify independently before reliance.** Authenticate the actual publication and complete decision. Confirm successful terminal completion of the intended gate and applicable enclosing attempt after exit. The gate can fail after publishing and cannot certify its own future completion.

A fixed protected producer graph with bounded publication rights remains a credible candidate. Its protection must cover every relevant observer and delivery, including the evidence of closure itself. No production mechanism, dedicated service, database, persistence mechanism, cryptographic protocol or service topology has been selected.

## Decision B — Continuing applicability and consumer reliance

**Historical validity** asks whether validation was complete and correct for the identified inputs, operation and policy. **Current applicability** asks whether the result remains eligible for this use. **Consequential authority** determines whether this actor may perform the operation. Validation never grants deployment, publication, release creation, push or repository mutation authority. Each requires [separate explicit authorisation](../adr/0001-execution-authority.md).

| Approved rule | Required behaviour |
| --- | --- |
| Cancellation | Suspend affected acceptance on a credible pending request. Neither sending nor receiving it proves effective withdrawal. Establish that every outstanding route to commitment has lost authority. If prevention is uncertain, assume prior execution or reliance remains possible. |
| Supersession | Authoritative admission of a replacement attempt for the same operation ends previous eligibility. Failure of the replacement does not restore it. An unrelated operation or unauthenticated retry request does not supersede it. Require a complete fresh attempt. |
| Expiry | Require trustworthy time and independently established freshness. Equality with the applicable deadline means expiry. Do not assume that monotonic clocks in independent environments are comparable. |
| Historical validity | Preserve a sound judgement when a later change of policy, approval or operation ends applicability. If credible evidence shows success was already unsound when issued, immediately invalidate it and fence affected admission. Retain the original decision, correction, scope and prior uses. |
| Consumer veto | Enforce current authority at the first transfer or exercise after which no enforceable check can prevent the action. A cached decision or previously issued single-use permission cannot establish continuing approval. |
| Supported environments | Allow authoritative reliance only where the guarantees hold under explicit trust and failure assumptions. Withhold credit wherever a necessary fact or control is unavailable. |

Verification can leave the consumer free to refuse. If a surviving actor gains an actionable right without another enforceable check, the issuer loses its veto at that transfer. Otherwise the decisive point can be later exercise. Require all prerequisites there, including separate authority for the exact operation. A subsequent withdrawal cannot recall an action already irreversibly authorised, even if its effect becomes visible later. A missing acknowledgement proves neither prevention nor permission to retry.

## What the existing gate establishes

A passing [internal v1 aggregate](aggregate-results.md) requires an [established invocation and the exact selected in-process planner return](../../src/core/results/planning.ts). The planning and gate checks cover both comparison endpoints, independent policy provenance, per-source settings and [required support even on empty comparisons](../../src/core/results/coverage.ts). The gate [reconciles ordinary worker and independent scanner reports with matching host observations](../../src/core/results/evidence.ts) for the same attempt. Independent scanner execution remains due on planning failure. An advisory finding can coexist with success. Evidence integrity faults block.

The [synthetic hand-off](../../src/core/experimental/handoff.ts) and [delivery fixture](../../tests/fixtures/sessions/delivery.ts) can reject an extra delivery despite unchanged passing inner diagnostics. [B.3.7](scanner-feasibility.md#aggregate-acceptance-and-publication) showed how later retirement or disposal contradictions can defeat a provisional pass. A valid v1 result alone cannot establish closure or external acceptance.

## Experiment and independent reproduction

The independent review matched all 49 copied TypeScript sources to revision `07e57853f217f8020aedcbd2d03171244bf60756`. Strict TypeScript checks passed. Clean replays reproduced all 17 deterministic products byte for byte. The 30 unchanged-implementation controls comprised 20 v1 cases, six delivery cases and four [scanner reconciliation](../../src/core/experimental/scanner-coverage.ts) cases.

Only the v1 cases supplied precomputed results to the inert TypeScript model. It checked receipt markers against those results for one synthetic push with at most one ordinary task, an independent scan, host and recovery observations, a gate and a consumer. It simulated settlement, publication, service outcomes and irreversible use. No real workload, native closure mechanism, hosted integration or consequential operation ran.

One process represented all roles. A sender can know of a send before the receiver sees it. Here the receiver saw receipt and completion signals, while a separate monitor tracked sends, deliveries, operation ends and withdrawal of writing rights. The consumer read the same decision and shared faults as the gate, with an expected identity copied from the same input. Preloaded finding counts could not prove delivery.

### Ordinary results

Each arrangement ran 473 schedules, comprising 457 ordinary cases and 16 deliberate trust failures. Independent review reconciled all 1,892 runs. The table counts unsafe acts **out of actual positive acts at that stage** in the ordinary cases. Each run could record at most one successful gate commitment and one irreversible use. A run could contribute to both columns or neither.

| Arrangement | Unsafe commitments | Unsafe irreversible uses | Safe uses |
| --- | ---: | ---: | ---: |
| A. Expected evidence | 25 of 291 | 12 of 95 | 83 |
| B. Producer settlement | 24 of 289 | 11 of 93 | 82 |
| C. Independent closure and current authority | 0 of 266 | 0 of 83 | 83 |
| K. C with cached consumer approval | 0 of 266 | 20 of 103 | 83 |

A required the expected reports and positive completion, retirement and resource observations. B also required each producer's declaration. Both credited a result while an earlier authorised correction remained in transit. C required independent evidence that operations had ended, writers were excluded and deliveries had settled. All four checked sampled gate and attempt success at verification. A, B and C checked shared faults and identity again at use. K retained C's closure but allowed exercise on the earlier verification alone.

All four passed the six designated progress controls. Matching by schedule showed exactly the same safe uses for A, C and K. B missed one independently settled case without a declaration. C lost no safe use achieved by A or B. Checking each positive act when it occurred found no unsafe ordinary C commitment or use concealed by later invalidation.

The 457 ordinary cases contained 430 distinct combinations of fixture and event order. K's 20 additional uses were exactly its 20 unsafe exercises, spanning 13 distinct schedules and ten distinct combined observation histories through use. Approval held at verification in all 20. The issuer lost its veto then, leaving the holder free to act later when approval had lapsed. The experiment required approval through exercise. If the transfer itself makes reliance irreversible, Decision B requires all prerequisites at transfer. A later lapse alone does not make that earlier commitment unsound. C combined the check and use indivisibly by construction. These designed cases demonstrate conditional progress. They establish neither production reliability nor failure probabilities.

### Development corrections

In five of eight separate development controls the initial C allowed unsafe use. Discovery of another producer left closure cached immediately before commitment, publication, verification or use. In the fifth case two publications to one slot before receipt counted as one, even in the original safety audit. The revision cleared the stale closure on the explicit producer signal, retained the fault and rejected repeated publication to an occupied slot. It refused use in all five orders. The original population and its safety classifications were unchanged.

## Independent challenges

The following supplementary checks are separate from the 1,892 runs and the development corrections. They identify regression cases for qualification.

| Review population | Observation and consequence |
| --- | --- |
| 57 additional orders on corrected C | All 27 within the stated assumptions matched the review rule. Eight of 11 trust breaches and nine of 12 model limitations led to contrary uses. The audit missed 11 of these 17. The model and the reviewer agreed on whether to allow use in the six policy cases and the case beyond the delivery bound. |
| 14 repeated-slot controls | Immediate repeated publication or receipt at each of seven roles blocked commitment and use. |
| 24 split gate orders | Acting on a cached check admitted six stale commitments. Order authority changes against commitment and check publication authority separately. |
| 77 split consumer orders | Separating even the final check from the irreversible action left seven stale acts. An indivisible check admitted 21 valid acts, seven with a change before the visible effect. |
| 40 decision presentations | The independent verifier rejected all 20 edits against the genuine protected references. When a deliberately faulty gate stored and approved each edit, the verifier accepted 11, including a denial omitted from the reasons. |
| 12 additional repository controls | Repeated evaluation and receipt could pass despite single-use planner selection. Substituting both producer labels consistently or supplying a clean summary despite a known scanner gap could satisfy v1. Independent assignment, origin and faithful reduction remain essential. |

The split orders tested abstract steps separately from C. A detached consumer saw the same local history with and without a hidden withdrawal. Polling later can shorten the interval but cannot exclude a change in it.

### Visible contradictions and lost history

The corrected consumer received a failed attempt or cancelled gate sample after verification and still acted. It updated the sample without revoking verification. Later success could also overwrite an earlier terminal failure. The model even permitted commitment after gate failure, though publication failed, and accepted an enclosing success reported before commitment and repeated later. Require valid service ordering and preserve terminal conflicts.

An unlisted publication admitted after closure left a pending item alongside a positive judgement. In an empty case the monitor explicitly reported an unsuccessful second closure check, yet use followed even with a subsequent producer warning. The warning only triggered refusal while closure still appeared positive. The model also accepted ordinary execution alongside a no-work disposition. Exclude unexpected routes, reject conflicting dispositions and make loss of closure decisive through reliance.

In the order beyond the delivery bound, two outstanding corrections occupied one slot. The first arrival blocked use but could not prove settlement of both. Count each authorised delivery and distinguish an admitted send from one rejected before admission.

In a separate restoration control, a second instance reconstructed the verified state after use and dispute. Both instances consumed the same decision once. Protect failure and consumption history across replacement or prevent further use. A single invalidation flag cannot distinguish an earlier defect from a later withdrawal.

The repository controls also confirmed that an equal copy could not recreate the selected planner return. Malformed ordinary evidence could leave an attributed scanner finding visible. Without matching host evidence v1 withheld the finding despite a separate worker count. Removing a required runtime condition blocked an empty comparison even with the same authority key. Preserve these distinctions before summarising results.

### Facts absent from every observation

All 16 deliberate trust failures allowed unsafe use under every arrangement. The audit knew the underlying synthetic events, including interventions hidden from every participant. For example, a prior correction remained in transit outside the only delivery record. A later dispute invalidated the result after use. Other cases hid a surviving writer, an earlier denial or a false terminal status. Some losses were simply stipulated by the audit. In a supplementary order even a fully backed reservation could not make a hidden harmful reference safe.

For each failure the combined participant observations through use matched the clean control under the same arrangement. The comparison included the initial inputs, ordered nonempty message groups, labelled identities, multiplicity, actions and decision references. It excluded silent steps, elapsed time, private original facts and hidden audit state. Actual authentication was assumed. Downstream reconciliation cannot distinguish identical inputs. An independent witness or enforceable restriction could distinguish or exclude the unsafe history.

### Decision identity and cost

[B.3.11](git-inventory-binding.md#release-cancellation-and-finality) omitted decisive outer facts from a decision digest. Here the eight illustrative histories belonged to **425 C schedules** sharing one partial digest, with 278 positive and 147 blocked judgements. The representation covered the binding, fixture reference and selected receipt and retirement observations. It omitted rights, resource settlement, adverse history, closure, disposition and reasons. A surviving writer could therefore leave the same encoded input as a clean run. No cryptographic collision occurred.

Content integrity alone cannot identify the authorised operation, authenticate its publisher or establish that the gate included every decisive fact. The separate presentation checker tested agreement with a supplied reference. It could not establish the reference's provenance. Preserve the meaning, multiplicity and decisive order of observations before reduction. Even a complete historical decision can precede gate failure or withdrawal. Verify actual delivery, terminal completion and continuing applicability separately.

The normal synthetic fixture occupied 30,572 compact UTF-8 JSON bytes including the aggregate. C added **3,608 bytes** for the protected input record (2,141) and decision (1,467). This includes **320 bytes** over A/B for closure, replacing four bytes of `null` with 324 bytes. These body sizes exclude wrappers, transport, authentication, terminal observations, operational enforcement, retained state outside the records and recovery costs. They establish no throughput or scaling budget.

## Remaining qualification

The model stipulated trustworthy originals, immediate visibility of effective authority changes, protected shared history and indivisible consumption in C. It supplied ordered events without measuring clocks or enforcing physical exclusion. Preserve all [six assurance claims](../security.md#assurance-for-a-validation-result) separately, from [input acquisition](git-acquisition-feasibility.md) through presentation, consumption, validator semantics, execution and complete results.

| Indispensable guarantee | Failure consequence | Outstanding responsibility |
| --- | --- | --- |
| Complete inventories and independent provenance | An omitted producer or obligation disappears from every check. | Establish original scope, authorised publishers and actual fresh activations independently of reports. |
| Irreversible closure and retirement | A surviving right, reference or earlier send defeats success. | Execution and independent recovery authorities must control original objects, every writer, delivery and external charge. |
| Protected historical state | A replacement can erase a denial or spend twice. | The gate and consumer must preserve decisive order, multiplicity, faults and consumption or refuse after loss. |
| Trustworthy time and effective veto | A stale grant remains actionable. | The acting authority must enforce freshness, expiry, cancellation and supersession at the irreversible boundary. |
| Authentic publication and terminal evidence | A copied result or interrupted attempt receives credit. | An independent consumer must join the complete decision to the actual gate, check, attempt and intended use. |

For a disposable local lifetime, a protected invoker must observe successful final return and enclosing completion. Persistent Linux needs separate qualification across restarts and surviving allocations. WSL also needs evidence for suspension, clock behaviour, shutdown and persistent storage.

On standard multi-CPU GitHub-hosted Linux runners, retain the [B.3.8 provider assumption](native-enforcement-feasibility.md#decision-b--provider-owned-infrastructure) for fresh VMs and decommissioning only. Job success cannot establish destruction before publication. Require independent proof wherever destruction is indispensable. [B.2b](hosted-evidence-results.md#attempt-identity-and-partial-reruns) found retained executions under new job identities. On retry require fresh protected execution of selection, scanning and every other role, including empty dispositions. Reject partial reruns and cross-run reuse.

Retain the reusable workflow and stable aggregate check. An external consumer must establish [caller and gate provenance](hosted-trust.md#consumer-owned-authority) and enforce applicability to the actual candidate. The [reviewed evidence](github-evidence.md#validation-and-merge-enforcement) does not establish that ordinary branch protection alone can express the full requirement. No separate merge controller has been shown necessary.

[Selection strategy C](hosted-trust.md#when-can-a-task-be-ready) fixes immutable intent before live readiness. [B.3.13 release Candidate C](operation-custody.md#decision-a--conditional-release-specification) governs irreversible workload release. This closure decision assumes both. Retain [ADR-0011 isolation](../adr/0011-execution-isolation.md) and [ADR-0012's TypeScript and Rust responsibilities and frozen PR #27 Python baseline](../adr/0012-typescript-and-rust.md). The [session](../adr/0013-execution-sessions.md), [distribution](../adr/0014-native-distribution.md) and [scanner](../adr/0015-scanner-coverage.md) requirements remain approved and their mechanisms proposed.

Under the [roadmap](../roadmap.md#implementation-phases), Phase B retains contracts and feasibility. Phase C implements and qualifies generic native enforcement and independent recovery. Phase D integrates validators and scanning, Phase E qualifies scale and host compatibility, and Phase G covers hosted integration and authoritative consumer operation.

This closes B.3.14. No further general closure investigation is recommended. Neither decision authorises implementation, contract migration, live experiments, hosted admission or another investigation. Production execution and authoritative hosted acceptance remain unavailable.

The following recommendation records the position at the end of this investigation. See the [subsequent #31 disposition](https://github.com/lloydsmart/ci-workflows/issues/31#issuecomment-7917823030) and [remaining qualification](redevelopment-qualification.md#phase-b-consolidation).

**Recommended next investigation, subject to separate owner authorisation.** Phase B.3.15 — Minimum credible versioned scanner and evidence contract. Issue #31 remains open.

**Subsequent decision.** The owner adopted the [B.3.15 private compatibility target](scanner-evidence-contract.md) for qualification. The synthetic study left independent evidence closure and the consumer's final veto unproved.

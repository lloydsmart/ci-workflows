# Phases B.3.2–B.3.7 — Scanner feasibility and assurance

<a name="phases-b32b35--scanner-feasibility-and-assurance"></a>
<a name="phases-b32b36--scanner-feasibility-and-assurance"></a>

**[Issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) remains open.** A verified, confined caller could supply evidence of detector processing alongside independent host observations. All experiments here used synthetic host evidence. Equivalence to the frozen scanner remains unproven. [ADR-0015](../adr/0015-scanner-coverage.md) and the [B.3.1 reconciliation model](scanner-reconciliation.md) remain unchanged.

## B.3.2 — Local detector experiments

On 16 December 2026 both studies used the model at [`68fbf82`](https://github.com/lloydsmart/ci-workflows/commit/68fbf827573edbe3fabeb100aa97bdef2dbf9303). The unsigned local callers used Go 1.24.13, standard library regular expressions, the unchanged Gitleaks 8.30.1 detector and its 222 embedded rules.

### What the interfaces report

The [directory command](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/cmd/directory.go#L24-L73) uses a [walker](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/files.go#L60-L138) that can skip empty files and excluded paths. [File processing](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/file.go#L49-L81) adds archive handling, [MIME checks and fragment boundaries](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/file.go#L166-L249). [`DetectSource`](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/detect.go#L207-L267) can log a callback error and continue. It accumulates findings across calls.

Calling [`DetectContext`](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/detect.go#L274-L368) directly bypasses those source checks and returns findings for one fragment. It counts `Bytes` when supplied but scans `Raw`. The counter advances before global skips and cancellation checks. Cancellation can return partial findings. Neither a matching byte count nor a return alone establishes completion.

### B.3.2a — Six cases

Each trial used one detector serially on two named fragments. B.3.1 reported one clean pass and two failures with one finding each. Three cases retained the first finding but returned `error` after a global skip, an injected equal-length substitution in `Raw` or injected cancellation on the second fragment. Delivery loss was simulated. An earlier launch produced no output and received no credit. Its cause and detector entry remain unknown.

The simulated host exit depended on the worker's finding total, making the check circular. Checking only the first gap could also mask a terminal defect. In separate offline controls a fabricated clean processing row passed without evidence of a call, while a coherent overcount produced a violation with inaccurate multiplicity.

### B.3.2b — Corrected replay and multiplicity

The retrospective replay used manifest-based host scenarios with exit, consumption, interruption and retirement fixed independently of worker output. It reproduced all six outcomes, nine negative controls and both counterexamples. Twelve further controls varied host evidence. Separate checks detected all 21 terminal mutations while preserving each earlier gap.

Four new runs withheld the expected answers from the caller. Reversing two paths with identical content changed the direct finding counts from `[1, 2]` to `[2, 1]`. Two fresh `DetectSource` processes each scanned one in-memory file, yielded one fragment and agreed by path. The comparison excluded directory traversal, empty inputs, split fragments and repeated history contributions.

| Exit convention | Interpretation |
| --- | --- |
| [Frozen CLI](../../src/adapters/gitleaks-snapshot.ts#L166-L196) | Exit 0 indicates a clean scan and 23 indicates findings. Both require a matching summary and independent execution evidence. |
| Experimental caller | Exit 0 means successful evidence emission. All four new processes exited 0. |
| [Synthetic model](../../src/core/experimental/validator.ts) | Exit 0 indicates a clean scan and 1 indicates a violation. All four nominal host scenarios used 1. |

### What the 36 offline mutations show

Each order had 18 controls. The checker knew the expected findings and caught all 18 mutations that B.3.1 accepted. Only 12 of those 18 exposed ordinary inconsistencies.

| Cases | Result and interpretation |
| --- | --- |
| 18 | B.3.1 rejected the evidence. The checker also caught 12. The other six changed only synthetic host facts. |
| 12 | Ordinary consistency checks could catch exchanged counts, a wrong returned file, missing or extra finding observations, or a wrong terminal attempt or release. |
| 6 | Exchanging whole finding groups, inflating counts and observations together or replacing a distinct finding with a repeat remained internally consistent. These cases require trusted behaviour or additional semantic knowledge. |

In the last two groups B.3.1 accepted inaccurate violation evidence and returned `failed`. The fabricated `passed` result was a separate B.3.2a control. These counts give no production detection rate.

## B.3.3 — Assurance assessment

The [frozen reference](gitleaks-snapshot.md#input-and-consumption-evidence) binds each process and its streams to one operand, isolating detector state and finding attribution. The host verifies native execution, retirement and the applicable original-object witness. Regular files require contiguous reads through EOF or verified zero size, [history hunks](gitleaks-history.md#scanner-and-evidence) require one full positive read and EOF, and empty directories require enumeration through EOF.

The [coordinator](../../src/adapters/gitleaks-execution.ts#L282-L389) reconciles parsed summaries and host witnesses separately. Both the reference and the caller rely on reviewed code for detector invocation, completion and finding correctness. B.3.2 established no live consumption or retirement witness.

### Validate private evidence before reduction

The experimental projection can discard source callback evidence, caller disposition and individual finding observations checked separately in B.3.2b. For a serial caller, we propose validating those details before reduction to B.3.1 identities, states and counts, with the following [division of responsibility](../security.md#assurance-for-a-validation-result).

- The reviewed caller samples actual fragment arguments, calls, returns, context, skips and counters. It associates every returned file and rule with the current contribution. A coherent false account can survive consistency checks.
- The protected TypeScript coordinator establishes scope and policy independently of planning. Its receiver authenticates delivery, bounds records and matches arguments and results to the ordered manifest. It checks callbacks, disposition, counters, finding totals and terminal identity, context and configuration even after a row gap. It preserves legitimate repeats and attributable earlier findings.
- The generic native backend independently observes presentation, consumption, execution, interruption and stream completion. Separate recovery must establish [workload and session retirement](../adr/0013-execution-sessions.md#execution-and-evidence-contract).
- The [aggregate evaluator](execution-evidence.md#independent-scanner) reconciles the selected plan, independent scan and host evidence for the same attempt. Missing required evidence blocks success. Detailed scanner observations stay private. Diagnostics use fixed codes.

### Recommendations for investigation

| Approach | Benefit and remaining cost |
| --- | --- |
| A — Prioritise protected preparation reuse | Keep fresh, independently confined single-operand workloads. This preserves attribution but retains process startup. Test how shared failures affect earlier work. |
| B — Retain a minimal serial Go caller as a candidate | Sharing detector initialisation could save time. A caller fault can affect the entire batch. A new toolchain needs [release verification](../adr/0014-native-distribution.md). Require equivalent assurance and a practical performance advantage over optimised A. |
| C — Add generic native observation only for a demonstrated gap | Independent object or range observations may help establish consumption. They add host qualification work and cannot establish detector semantics. Keep validator logic outside [the Rust backend](../adr/0012-typescript-and-rust.md). |

Investigate bounded persistent Git acquisition separately. The [history reader](../../src/adapters/git-history.ts#L283-L327) retains verified objects but starts `git cat-file --batch` per uncached object. Shared reads must preserve every path, hunk and parent contribution.

**Measured costs.** The frozen coordinator transferred 23,294,237 executable bytes per operand. Three [local transfers](gitleaks-snapshot.md#scanner-execution-profile) including hashing and process start took 187–200 ms each. Three [direct filtered runs](gitleaks-snapshot.md#published-stdlib-image) on a small input took 53–64 ms each, excluding service and cgroup accounting.

**Estimate.** One transfer per compatible session could save 23,294,237 bytes per subsequent operand. Wall-time savings remain unmeasured. The [qualification plan](redevelopment-qualification.md#scanner-equivalence) still requires snapshot and history equivalence, independent consumption evidence and representative cost comparisons.

No production mechanism has been selected. A first-party Go component, replacement consumption witness, policy relaxation, session reuse mechanism and production admission each require separate owner approval.

## B.3.4 — Offline TypeScript receiver

On 17 December 2026 an offline replay against [`9ce1c91`](https://github.com/lloydsmart/ci-workflows/commit/9ce1c91e6eacc1dd497a91803728d633371058e1) tested whether a bounded receiver could catch inconsistencies before reduction while preserving genuine finding multiplicity. The receiver matched worker observations to the protected manifest and policy, checking callbacks, processing decisions, attribution and terminal totals. It reduced only consistent records to identities, states and counts. The unchanged B.3.1 model reconciled these with independently constructed synthetic host evidence. The evaluator alone used expected detector answers.

### Independent engineering review

The review verified the retained inputs and model copies and reconciled all 36 mutations across both direct orders. The receiver preserved the direct counts `[1, 2]` and `[2, 1]` and the file counts `[1]` and `[2]`. It diagnosed all 21 historical terminal defects separately while preserving each earlier gap and finding.

| Evidence decision | Cases | Interpretation |
| --- | --- | --- |
| Both rejected | 12 | Contribution, binding or terminal defects |
| B.3.1 alone rejected | 6 | Host consumption, exit or retirement disagreement |
| Receiver alone rejected | 12 | B.3.1 had already classified all 12 reports as violations |
| Both accepted | 6 | All six coherent changes to finding groups or counts yielded `failed` |

No mutation produced a clean verdict. A caller can still give a consistent but false account of processing or findings. The replay does not demonstrate that a production gate would prevent a false clean result. Scanner equivalence and live host assurance remain unproven.

### Review findings

- **Diagnostic attribution.** Provisional counts required valid rows, matching run and request identities, wrapper version and profile, plus attempt, release and interface where available. Settings or policy drift and unknown tool versions still left counts attributable to inputs but unverified under the selected configuration. Static inspection showed that the receiver skips the source check on truncated direct deliveries even if it has already received a contradictory declaration. The reviewer did not test that combination. None of these cases permits complete coverage.
- **TypeScript.** A strict no-emit check of private copies under [repository settings](../../tsconfig.json) produced 43 diagnostics, four in the decoder, none in the receiver and 39 in the experimental harness. Any reuse requires a clean strict type-check.
- **Terminal totals.** After row loss, lower bounds and the overall ceiling can miss impossible overcounts. Future receivers should account for the remaining rows’ finding capacity.
- **Control accounting.** The evaluator summarised expected decisions. The review independently counted 13 positive and 98 negative additional controls from observed decisions. Future experiments should count observed outcomes and verify the control inventory separately.
- **Evidence profiles.** For B.3.2a the replay checked hashes of reserialised records and kept reported lengths through edits. Original stream hashes, elapsed times, per-finding file associations and separate terminal attempt and release fields were unavailable. For B.3.2b it checked original stream hashes and recalculated edited delivery lengths. Acceptance meant historical compatibility for B.3.2a and completeness under the serial profile for B.3.2b. Neither satisfied the richer synthetic contract. Both lacked a worker protocol version and measured filesystem modes. Only synthetic file records reported forwarded callback completion and return errors.

### Interrupted delivery

The experiment explicitly marked all 2,304 strict byte prefixes of one ASCII message incomplete. That alone prevented acceptance, so the sweep tested diagnostic recovery without establishing independent detection of transport interruption. The review independently reconstructed why 23 cuts lost earlier diagnostics. Each fell inside a boolean literal after one or two complete rows. Recognising partial literals as truncation preserved the expected diagnostics on every cut. A split multibyte UTF-8 character can prevent decoding. Recovery depends on member order, and the sweep excluded file-source deliveries and other message shapes.

### Disposition

The owner accepted the narrow conclusion that validating detailed private evidence before reduction catches inconsistencies in this domain. Independent host evidence remains mandatory. The receiver and bespoke parser remain private. No first-party Go component or production scanner mechanism has been selected.

B.3.4 recommended investigating protected preparation reuse for fresh single-operand workloads next and studying bounded persistent Git acquisition separately. Batching requires equivalent assurance and demonstrated practical benefit over the optimised single-operand reference. All further experiments require separate owner authorisation.

## B.3.5 — Protected preparation reuse

On 17 December 2026 a private offline TypeScript experiment at [`5cf5e5d`](https://github.com/lloydsmart/ci-workflows/commit/5cf5e5dc6d5b1952054523cdd23d13cf5815aa60) compared **fresh** preparation and a separate session per operand with **shared** preparation in one serial session. Both layouts kept a fresh workload, input view, scratch space, streams, single-use release and independent retirement proof per operand. The holder also had to confirm enclosing session retirement and disposal of the protected material.

Private assignment and hand-off adapters split one independent scan across workloads and combined their evidence for the unchanged [aggregate evaluator](aggregate-results.md). Each release bound the ordered manifest, global position and exact operand. The receiver checked worker processing against separately scripted host consumption and exit observations. It applied [B.3.1](scanner-reconciliation.md) unchanged to each release and to the ordered scan. No real scanner, Git acquisition, native isolation or hosted job ran.

### Independently reproduced results

The independent review verified the preserved package and its repository copies. Both strict TypeScript checks passed. The declarations, control results, semantic counterexamples and verification index reproduced byte for byte. All 317 declared controls matched their expected classifications.

| Controls | Cases | Clean | Violations | Receiver errors |
| --- | ---: | ---: | ---: | ---: |
| Eight base cases, both layouts, with and without a planner return | 32 | 20 | 12 | 0 |
| Split snapshot reads and the 256-finding limit | 4 | 2 | 2 | 0 |
| Shared-session rejection cases | 126 | 0 | 0 | 126 |
| Fresh-session rejection cases | 5 | 0 | 0 | 5 |
| Six faults before each of 25 lifecycle events | 150 | 0 | 0 | 150 |
| **Total** | **317** | **22** | **14** | **281** |

The aggregate passed 12 times and blocked 305 times. In the 16 base cases without a planner return, the scanner reported ten clean results and six violations. All 16 gates blocked. These cases still ran discovery and had no ordinary tasks. They did not exercise arbitrary planner or policy failures or missing support on an empty comparison. Two additional controls combined a missing planner return with an upstream skip. Both retained earlier findings and blocked on both obligations.

Each layout preserved 19 ordered contributions and five findings across the eight base cases, including both merge-parent findings. A later skip preserved earlier findings but denied coverage. The receiver rejected 257 findings spread across individually valid rows. In a separate control, a coherent change from one finding to two still produced a violation in both layouts. Consistency cannot establish truthful multiplicity.

**Both levels of reconciliation matter.** Among the 281 receiver errors, the whole-scan diagnostic alone returned `passed` 20 times and `failed` once. Exchanging two native exits preserved the apparent violation but broke both individual matches. All 281 reached the gate as `missing` and blocked. The private records distinguish cancellation, execution faults and coverage gaps that this aggregate projection loses.

### Dispatch and recovery review

Across the 150 fault controls, no further releases followed the fault and all 180 earlier completions lost credit. All 150 separately admitted canaries passed. These results establish separation in the model only.

Across the full matrix, all 47 cases requiring retention kept the full 132 MiB reservation, including 4 MiB for recovery. Six retained it despite confirmed enclosing retirement because a workload leaf remained unresolved. The model retained capacity both on silence and when two channels claimed the same route.

**Dispatch.** Static inspection found that the fresh layout infers dispatch from trace times and preceding cleanup. It treats overlapping or withheld sessions as unstarted and uncharged. This assumes a trusted dispatcher and one clock. A late cancellation after retirement can register as an ordering error, and a decreasing final timestamp can affect the next dispatch check. Neither combination was tested. Live use needs independent dispatch and [capacity ownership](hosted-trust.md#recovery-accounting), attempt-wide cancellation and accounting that survives restart.

**Retrospective denial.** In one reproduced case the holder disputed the first retirement after the second release. Inspection shows that two leaf charges of 100,663,554 bytes could then coexist. Including the runtime gives a potential obligation of 224,621,372 bytes against 134,217,728 working bytes. The model records the largest individual leaf. Actual consumption, parent enforcement and recovery headroom remain unmeasured. The final retained session charge already includes the unresolved leaf.

**Protection and independence.** The receiver regenerates assignment tables with the same constructor, so a construction error can affect both copies. Deterministic mount identities, peer references, protection samples and a stipulated 76-byte summary cannot prove continuous immutability, independent live observation or detector behaviour.

### Replay and reporting limits

The private adaptation extended [B.1 replay](synthetic-sessions.md#transitions-and-refusal) from 64 events to eight blocks of at most 64. Inspection found one continuous clock, assignment sequence, failure state and reservation ledger. All 323 comparisons with unchanged replay agreed, including three empty traces. Each used at most one block and the longest had 46 events. Separate clean comparisons reached 60 events.

Only the adaptation accepted shared traces of 116, 228 and 452 events. It rejected a 65-event block and a ninth block. Late material loss revoked earlier blocks' successes. The experiment did not systematically test missing, duplicated, reordered or contradictory observations across block boundaries. The adapter builds the sequence before checking bounds, and an invalid later block can prevent replay of the entire prefix.

The review verified control membership. The 126 named shared-session rejections ran in a different order from the declaration. Eight expected causes appeared after another diagnostic, so the checks establish presence only. The 23 pre-dispatch refusals used empty decision vectors. Once a table was admitted, unissued positions retained explicit nulls.

### Preparation costs and failure exposure

The review reproduced the untimed counts and material-loss results for 1, 2, 8, 16, 32 and 64 two-byte files. Each clean session costs four lifecycle events plus seven per operand. Transfer estimates assume one [23,294,237-byte executable](gitleaks-snapshot.md#published-stdlib-image) per preparation.

| Layout for 64 files | Preparations | Total events | Estimated transfer, bytes | Completions exposed per session |
| --- | ---: | ---: | ---: | ---: |
| Fresh | 64 | 704 | 1,490,831,168 | 1 |
| Groups of two, projected | 32 | 576 | 745,415,584 | 2 |
| Groups of four, projected | 16 | 512 | 372,707,792 | 4 |
| Groups of eight, projected | 8 | 480 | 186,353,896 | 8 |
| Shared | 1 | 452 | 23,294,237 | 64 |

The intermediate groups are calculations only. Eight operands leave four spare events under the original bound. The experiment injected material loss just before the first session closed. This invalidated the sole completion so far in the fresh layout and all 64 completions in the shared layout. Both logical scans blocked.

The review recalculated retained timings without repeating either campaign. At 64 files, median evaluation of prebuilt traces took 103.61 ms fresh and 89.04 ms shared over 12 samples each. Separately, allocation, copying and hashing of synthetic buffers took median totals of 1,542.03 ms and 674.65 ms over six samples each. Shared preparation still required 1,490,831,168 bytes of per-use hashing, with a median of 657.05 ms. The campaigns measure different operations and their times cannot be added. They exclude live transfer, protected staging, service and detector startup, scanning, recovery and teardown. They establish no production speed-up.

### Architectural disposition

The owner accepts the narrow synthetic finding that sharing preparation can preserve individual workload accountability in these fixtures. Retain the fresh single-operand reference, independent host evidence and all [assurance requirements](../security.md#assurance-for-a-validation-result). The experimental implementations and evidence remain private.

B.3.5 recommended comparing fresh sessions with groups of two and four initially, then eight, with explicit dispatch, retrospective resource accounting and independent recovery. Detector batching still requires equivalent assurance and practical benefit.

## B.3.6 — Bounded serial reuse and recovery accounting

**Immediate recycling failed at the original capacity in all three layouts.** Restoring the full charge after a disputed retirement could exceed a session's budget. Even fresh sessions could claim the same capacity twice if they shared a surviving pool.

On 17 December 2026 a private offline TypeScript experiment at [`dad980d`](https://github.com/lloydsmart/ci-workflows/commit/dad980dbda1a53f7b760b87b8749edc1dae2b830) compared one session per operand with shared preparation for serial groups of two and four. Each operand still required a fresh isolated workload, input view, scratch space, streams, single-use release, independent consumption evidence and separate retirement. All observations were synthetic. No scanner, native workload or hosted job ran.

The experiment used unchanged [B.1 lifecycle replay](synthetic-sessions.md#transitions-and-refusal) with the original 64-event limit per session and [B.3.1 reconciliation](scanner-reconciliation.md) per release and across the ordered scan. Private adapters handled assignment, dispatch, capacity and hand-off. Inspection showed why the private assignments would fail full [B.1 admission](../../src/core/experimental/expectations.ts). B.1 expects one full-history scanner assignment and positive stream budgets. The adapter split one scan across workloads and deliberately allowed zero stdout bytes, as the [frozen scanner](../../src/adapters/gitleaks-snapshot.ts) requires.

### Independent reproduction and cancellation

Both strict TypeScript checks passed. The review reproduced the declarations and results byte for byte and independently reconciled 15,251 main accounting transitions. The 498 primary and 18 supplemental controls yielded 84 clean scans, 24 violations and 408 errors. The aggregate passed 51 times and blocked 465 times, including all 48 missing-planner controls. All 516 independently admitted canaries passed.

Of 1,120 accepted releases, 632 earned individual diagnostic credit. Only 372 positions belonged to complete reconciled scans, which could still report violations or lack a plan. Normalisation reduced all 408 errors to `missing` at the gate. Shared construction logic could hide mistakes common to proposed and expected assignments. Scripted observations cannot prove detector behaviour or live protection.

The review reproduced six credit discrepancies. B.1 rejected cancellations appended to already retired sessions. Recording cancellation against the attempt restored ten diagnostic credits without changing predictions or unblocking any gate. After final retirement the aggregate evidence reason changed from `unverified-producer` to `missing-report` in three cases.

### Retrospective charges

Each baseline reservation promised 134,217,728 working bytes and 4,194,304 bytes for independent recovery. The review summed the runtime and all active or disputed workload charges at each transition. Only the amount above a session's working reservation is local excess. Adding the reservation to its contents would count them twice. Outstanding reservations can also exceed the pool while each session fits individually. Cumulative placements count repeated grants over time. Quarantine stops new admissions but supplies no additional capacity.

| Reproduced denial | Simultaneous working obligations | Bytes |
| --- | --- | ---: |
| B.3.5, after the second release and before exec | One runtime and two workloads | 224,621,372 |
| Four prior retirements disputed during the fifth execution | One runtime and five workloads | 526,612,034 |

Each calculation includes 23,294,264 runtime bytes and 100,663,554 bytes per two-byte operand. The holder contradicted its earlier report that scratch space was clear, while still confirming emptiness and removal. [B.1 restores the whole workload charge](synthetic-sessions.md#transitions-and-refusal). These contradictory reports do not establish that the original allocations survived or that physical memory ran out. Parent enforcement and recovery headroom remain unmeasured.

Immediate return exceeded a limit in **48/57** matched denial controls against **0/57** with the full attempt backed in advance. Only immediate return included the additional B.3.5 reproduction, bringing its total to 49/58.

In six controls with decreasing timestamps, three per policy, B.1 rejected the chronology. The private allocator restored the charge as an extra precaution. Counting only matched denials recognised by B.1 gives **45/54 against 0/54**. Four pairs of fresh-session cases per policy repeated the same transitions. The 115 named denial controls cover 107 distinct accounting histories and give no real-world probability estimate.

Retaining all revocable charges at the original capacity allowed only one of five releases in each layout with an enforceable per-workload veto. Full backing covered the finite attempt but retained capacity even after clean completion. Repeating this policy on a surviving finite pool would eventually prevent further admission.

### Dispatch and restart limits

The simulated allocator reserved capacity before committing dispatch. Only a reservation known to be unsent could be returned before retirement. Acknowledgement and workload release were separate. No accepted release followed a recorded fence.

- **First negative retirement.** Static inspection identified a counterexample that the experiment did not run. The private adapter can mistake a first negative workload retirement for a proof still awaited. After enclosing retirement it can admit another session with spare backing before final settlement blocks the attempt. The retrospective controls started with a positive proof.
- **Restart.** All 54 accepted reloads relied on surviving authority, bindings, journals and original peers. Different budgets produced identical checkpoints. A checkpoint alone cannot reconstruct the obligations.
- **Silence.** Idle and fully executed groups produced identical visible records after acknowledgement and evidence loss. The private sensitivity estimate for a pair fell from 224,621,372 to 23,294,264 bytes at acknowledgement. Without an enforceable per-workload veto, acknowledgement alone cannot exclude execution of the whole group.
- **Conflicting records.** Inspection showed that a late conflicting acknowledgement can quarantine the pool without restoring a returned charge. The ledger can understate obligations if a distinct activation remains possible.

### Five-operand preparation costs

The clean fixtures used five two-byte files. Estimates assume one 23,294,237-byte executable transfer per preparation. Separate controls measured lost credit when the first group's material lost protection.

| Layout | Preparations | Lifecycle exchanges | Estimated transfer, bytes | Releases | Completions losing credit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fresh | 5 | 55 | 116,471,185 | 5 | 1 |
| Pairs | 3 | 47 | 69,882,711 | 5 | 2 |
| Groups of four | 2 | 43 | 46,588,474 | 5 | 4 |

Logical exchanges count each event once. The harness replayed every prefix and then the complete trace. The review calculated 385, 455 and 637 event examinations respectively. No production speed-up was demonstrated.

### Capacity ownership and reclamation

Fresh single-operand execution remains the reference. Bounded preparation reuse remains an unapproved candidate. The allocator and checkpoint remain unqualified. All [assurance requirements](../security.md#assurance-for-a-validation-result) and [ADR statuses](../adr/README.md) stand.

[Independent destruction evidence](hosted-trust.md#recovery-accounting) could permit physical reclamation while affected validation remains unsuccessful. The proof would need to identify the original domain, establish disposal before reuse and rule out any surviving authority to use or recreate the allocation. It would also need to survive coordinator failure and account for external resources separately. Ordinary enclosing retirement cannot establish this. Restoring a numerical charge cannot restore lost recovery authority.

B.3.6 recommended testing durable capacity ownership and independent reclamation with a third admission against the same surviving pool. [B.3.7](#b37--capacity-ownership-and-independent-reclamation) completed that synthetic comparison, including a challenge to the claimed destruction.

## B.3.7 — Capacity ownership and independent reclamation

**Validation can remain permanently unsuccessful even when capacity is safe to reclaim.** The model assumed an independent authority could prove disposal of the original allocation and prevent its recreation before reuse. The experiment did not establish how to enforce that guarantee.

On 17 December 2026 a private offline TypeScript experiment at [`03e0e84`](https://github.com/lloydsmart/ci-workflows/commit/03e0e84685800c00c3b9e0391435b52e9a14bb6d) compared two serial workloads in fresh sessions with the same pair sharing protected preparation. A separate invocation then requested a third workload from the same pool. The model retained the [B.3.6 adapter limitations](#b36--bounded-serial-reuse-and-recovery-accounting). No scanner, native workload or hosted job ran.

### Independent reproduction and admission

Both strict TypeScript checks passed. The independent review reproduced the declarations and results byte for byte and reconciled all **8,915 accounting transitions**.

| Population | Primary controls | Supplemental controls | Transitions |
| --- | ---: | ---: | ---: |
| Focused B.3.6 dispatcher comparison | 10 | 0 | 235 |
| Common model | 217 | 18 | 8,680 |
| Total | 227 | 18 | 8,915 |

All 245 declared controls matched. Removing control and hidden-state labels left eight distinct focused histories and 229 distinct visible histories among the 235 common controls. Ten separate canaries passed in 160 additional transitions. The declarations predicted third grants. The checker derived third releases and outcomes from the scenario and observed decisions. The review verified both independently.

With spare working and recovery capacity, the private B.3.6 dispatcher released the second workload even when the first retirement report denied scratch clearance. This occurred both after completion and in a race with exec. A proof irrecoverably missing at closure also allowed release. All three attempts eventually blocked. The correction fenced admission on attributed denial or final omission while preserving racing exec and completion observations. A pending proof could still arrive before closure. Denial after confirmation already restored the charge and fenced admission.

**Unexecuted counterexample from independent review.** After a confirmed leaf and closure, a first negative enclosing retirement retains the reservation in unchanged [B.1 replay](../../src/core/experimental/lifecycle.ts). The private common adapter can mistake the diagnostic for an unfinished prefix, accept separate parent disposal and admit another fresh session in the same invocation before settlement blocks it. Physical discharge cannot restore that authority.

### Disposal and retrospective exposure

Under assumed irreversible disposal, all 24 matched validation failures stayed blocked while each third invocation passed. All 54 pre-reuse disposal faults quarantined the pool without a third grant or recorded excess. Both healthy layouts completed three releases and returned all capacity. This finite comparison cannot establish sustained progress.

In each layout, paired histories gave the owner identical evidence through reuse and the later contradiction. If disposal reports can be wrong, even an authenticated journal cannot distinguish genuine destruction from possible survival. Exposure could begin before release, when reserving the second fresh session or preparing the second workload in a shared session. At the second release the [working obligations](#retrospective-charges) could be 123,957,818 or 224,621,372 bytes. These are contractual exposures. Physical occupancy was unmeasured. Retained backing can cover possible survival without ruling it out. An enforceable destruction guarantee would exclude the survival history.

| Excess at any transition in a common history | Ordinary excess | Within ordinary limits | Total |
| --- | ---: | ---: | ---: |
| Candidate excess | 4 | 12 | 16 |
| Within candidate limits | 63 | 156 | 219 |
| Total | 67 | 168 | 235 |

The candidate ledger followed the selected policy of immediate return, retention or independent disposal. Its 16 excesses covered 12 distinct visible histories. The 67 ordinary excesses came from a counterfactual projection of [B.1 reversible charges](synthetic-sessions.md#transitions-and-refusal) over all 235 executed histories. An allocator enforcing those charges could have refused some commitments.

In four immediate-return histories the initial model recorded denial one transition before restoring the charge. Combining both updates removed the transient undercount without changing final outcomes. This establishes atomicity only in the model. Restoration and quarantine cannot cover an earlier double commitment.

### Ownership across replacement

The common model accepted 97 of 129 reconstruction contexts and refused 32. Recovering serialised accounting depended on a current external anchor identifying the writer and latest journal commitment. Identical records could precede healthy reload or coordinator loss. The fixture supplied coordinator liveness information, continuing original-object control and an independent guard against admission after authority loss. Checking a changed generation on a blocked attempt did not test a stale caller at release.

The same constructor generated the disposal claim and the expected answer. A sequence number could match different preceding histories. Distinct issuer labels and matching inventories cannot establish independence, inventory completeness or disposal of external capture buffers. The model simplified acknowledgement, omitted cancellation and withdrawal, and tested issuer loss only before proof acceptance. Crash consistency, rollback prevention and enforcement after authority loss remain unproven.

### Aggregate acceptance and publication

Of 155 individual diagnostic credits in the original invocations, 100 belonged to fully reconciled scans. Across the 235 common histories, **44 original invocations passed provisionally and 34 still passed at final evaluation**. All ten reversals followed the third release. Their provisional inputs satisfied the exercised [in-process aggregate requirements](aggregate-results.md).

- Six ordinary retirement denials invalidated earlier workload evidence.
- In four cases the raw scan still passed. The capacity owner blocked acceptance when later evidence contradicted disposal.

The private adapter reduced all 201 blocked original results to missing scanner evidence at the gate, obscuring two complete scans that reported violations. Preserve findings separately from an [overall refusal](synthetic-sessions.md#producer-hand-off-and-gate).

No result was published externally. [Hosted acceptance](hosted-trust.md#from-selection-to-acceptance) already requires independent terminal gate and run checks. These checks leave open when later credible contradictions can be excluded. A consumer may already have acted on a published success. Physical reclamation supplies no missing validation evidence.

### Proposed owner decision

First define the resource lifetime and which independent authority could establish its end. Decide how to settle surviving external allocations, revoke outstanding creation rights and handle credible contradictions before reuse or authoritative publication.

The review then proposes assessing existing [ADR-0011 enforcement](../adr/0011-execution-isolation.md) and [independent recovery](oci-independent-recovery.md) against that contract. A dedicated disposable domain is a candidate for initial qualification. [Persistent Linux and WSL](hosted-trust.md#recovery-accounting) need separate qualification.

Fresh single-operand execution remains the reference. Bounded preparation reuse remains an unapproved candidate. Keep persistent Git acquisition separate. All [assurance requirements](../security.md#assurance-for-a-validation-result), [ADR statuses](../adr/README.md) and the [frozen PR #27 baseline](internal-execution.md#pr-27-hosted-completion) stand. No mechanism, dispute expiry, execution environment or further experiment is approved here. Production execution remains unavailable.

**Subsequent decision.** On 18 December 2026 the owner approved the [B.3.8 qualification direction](native-enforcement-feasibility.md). [Bounded persistent Git acquisition](native-enforcement-feasibility.md#remaining-qualification) is the recommended next scanner investigation, subject to separate authorisation.

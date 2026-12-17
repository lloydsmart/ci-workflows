# Phases B.3.2–B.3.5 — Scanner feasibility and assurance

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

Prioritise bounded serial reuse with explicit dispatch, retrospective resource accounting and independent recovery. Compare fresh sessions with groups of two and four initially, then eight. Study bounded persistent Git acquisition separately. Defer detector batching pending equivalent assurance and practical benefit. No mechanism, group size or architectural change is approved. Further experiments require separate owner authorisation.

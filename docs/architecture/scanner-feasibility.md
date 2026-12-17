# Phase B.3.2 and B.3.3 — Scanner feasibility and assurance

**[Issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) remains open.** A verified, confined caller could supply evidence of detector processing alongside independent host observations. Both studies simulated host evidence. Equivalence to the frozen scanner remains unproven. [ADR-0015](../adr/0015-scanner-coverage.md) and the [B.3.1 reconciliation model](scanner-reconciliation.md) remain unchanged.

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

## Proposed B.3.4 — Offline TypeScript receiver

**Awaiting separate authorisation.** Use synthetic host records and retained evidence to test whether a bounded receiver can preserve the 18 rejections, catch the 12 additional inconsistencies and retain genuine multiplicity without expected detector answers. Check callback and disposition contradictions and all 21 terminal defects independently. Document the six coherent counterexamples. Stop if this requires duplicating detection logic or rejecting legitimate repeats.

Replay B.3.2a only against its retained fields. Its reserialised rows lack original stream hashes, elapsed times, per-finding file observations and separate terminal attempt and release fields available in B.3.2b. Mark absent observations unavailable. Never reconstruct them from expectations or credit them as independently verified.

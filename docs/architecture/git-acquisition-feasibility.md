# Phase B.3.9 — Bounded persistent Git object acquisition

**The owner accepts the synthetic feasibility finding.** One sequential Git reader per capture is the preferred candidate for further qualification. Keep the verified per-object reader as the reference. [Issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) remains open. No acquisition mechanism, production use or further experiment is approved.

On 18 December 2026 a private Linux x64 experiment at [`0934179`](https://github.com/lloydsmart/ci-workflows/commit/093417907420e3cf0039fe0853a5d8a69f0a2b1a) compared both readers using Ubuntu Git `1:2.43.0-1ubuntu7.5` and Node.js 24.24.0. The candidate preserved the tested histories and reduced capture time. All paths could still return incomplete history when given incomplete authority.

## Acquisition boundary

The [repository adapter](../../src/adapters/git-history.ts) already retains verified objects within one attempt. It starts a fresh `git cat-file --batch` process for each previously unseen object. The private candidate kept one process open with one outstanding request at a time, each for a full object ID. Both kept Git on the trusted host, outside the scanner. Only object reads used the source object directory. Each capture wrote verified loose objects to a fresh private bare repository for [blob comparisons](gitleaks-history.md#authority-and-closure).

Git 2.43 normally [flushes each reply](https://github.com/git/git/blob/v2.43.0/Documentation/git-cat-file.txt#L169-L174). The candidate assembled the [batch header, sized body and final LF](https://github.com/git/git/blob/v2.43.0/Documentation/git-cat-file.txt#L316-L328) across stream chunks. It checked the requested ID, type and decimal size before allocating the frame, then copied exactly the declared bytes. It waited for the [write callback and any required drain](https://github.com/nodejs/node/blob/v24.24.0/doc/api/stream.md?plain=1#L1025-L1034). Association still relies on trusted Git. Matching bytes alone cannot prove when the producer processed a request.

Both paths checked the response, recomputed the [canonical object digest](https://github.com/git/git/blob/v2.43.0/object-file.c#L1780-L1814) using the repository's SHA-1 or SHA-256 format and recorded a separate SHA-256 of the body. The [fixture limits](gitleaks-history.md#scanner-and-evidence) included 256 objects, 100,000 bytes per object, separate 1 MiB retained and projected payload budgets, 512 KiB per patch and 64 operands. The reader allowed 96 header bytes before LF. These bounds exclude runtime buffers, copies, rejected traffic and Git's pack handling.

Before comparison the candidate ended stdin and required input completion, both output streams at EOF, matching request and reply counts, no pending request or diagnostics, zero exit without signal and [child close](https://github.com/nodejs/node/blob/v24.24.0/doc/api/child_process.md?plain=1#L1459-L1474). A missing, malformed, truncated or surplus reply, cancellation or timeout invalidated the capture. On failure the reader blocked further requests and tried to stop the child if it was still running. A retry needs fresh authority and a new capture. The candidate also rechecked cancellation and the shared 15-second deadline after store removal.

## Correctness and independent review

Strict TypeScript checks passed for the checkout and the private experiment. The independent replay reproduced the source hashes and equivalence records byte for byte. Combining the replayed correctness results with the original timing rows reproduced both summaries exactly. The reviewer separately reconciled individual outcomes and measurements. Stream chunking, timings and shutdown races varied.

| Controls | Independently reconciled result |
| --- | --- |
| 52 equivalence cases | All 13 shapes matched across both hash formats and loose and packed storage on the unmodified adapter, instrumented reference and candidate. |
| 93 paired refusals | Each instrumented path refused all 93. On the candidate, 46 stopped during setup and 47 reached the reader. The unmodified adapter refused the same 86 cases that needed no injected checkpoint. |
| 31 negative captures with a controlled peer | All withheld a history, including nine after all three objects verified. These were separate from the paired refusals. |
| 11 direct reader guards | Rejected invalid, overlapping or excessive requests, premature completion, channel failures and reuse after failure or completion. |
| 16 Git interface probes | Matched expected bytes for batch, metadata, command and buffered command modes across both hash formats with LF and [NUL framing](https://github.com/git/git/blob/v2.43.0/Documentation/git-cat-file.txt#L244-L253). |

The reviewer cross-checked the 52 histories against Git ref listings, peeled tips, the tested commit and tree, reachable objects, ancestry and recursive tree entries. Separate `git diff-tree` patches covered [initial commits](https://github.com/git/git/blob/v2.43.0/Documentation/git-diff-tree.txt#L42-L44) and every parent comparison. The checks covered raw objects, digests, paths, modes, hunk starts and bytes, empty comparisons and repeated merge contributions. No scanner ran. [Processing equivalence](redevelopment-qualification.md#scanner-equivalence), detector semantics and production qualification remain open.

## Limits of the evidence

**Outgoing authority.** All three paths accepted each reduced stream with a different manifest digest. Omitting the deletion preserved the operands. Omitting the force update lost a commit reachable only through its outgoing tip. Rechecking supplied records cannot establish completeness. The trusted producer must supply the full stream and the evaluator needs an independent expectation for that attempt.

| Supplied updates | Commits | Objects | Comparisons | Operands |
| --- | ---: | ---: | ---: | ---: |
| All four | 8 | 25 | 8 | 11 |
| Without the deletion | 8 | 25 | 8 | 11 |
| Without the outgoing-only force update | 7 | 22 | 7 | 10 |

**Source stability.** All three paths refused a ref change visible at the second listing. All returned the original digest when the change was reversed between listings or made after the final listing and still present at return. The host must protect the source continuously.

**HEAD and aliases.** The fixture builder detached HEAD. The adapter checked its resolved ID. A [symbolic HEAD](https://github.com/git/git/blob/v2.43.0/Documentation/git-symbolic-ref.txt#L15-L43) resolving to that commit passed on all three paths. A listed symbolic alias failed, but [Git's ref iterator](https://github.com/git/git/blob/v2.43.0/refs/files-backend.c#L764-L786) omitted a dangling branch alias and capture succeeded. Detachment and the administrative layout need separate assurance.

**Shared assumptions.** The fixture generator supplied both inputs and expected metadata. The readers shared traversal, [patch parsing](../../src/adapters/git-history-patch.ts) and manifest logic. In a separate parser control, one four-byte hunk and two two-byte hunks both reconstructed the same before and after content. Exact segmentation still depends on the trusted Git build and options. The independent Git comparisons used the same diff engine.

**Lifecycle and resources.** Failure of the persistent child invalidates all earlier replies. All controlled transport failures blocked success. A [kill request](https://github.com/nodejs/node/blob/v24.24.0/doc/api/child_process.md?plain=1#L1815-L1826) cannot prove termination and [timers](https://github.com/nodejs/node/blob/v24.24.0/doc/api/timers.md?plain=1#L272-L277) cannot guarantee return by the deadline. Neither reader established independent termination, resource enforcement, recovery or disposal. Under [B.3.8](native-enforcement-feasibility.md#requirements-already-approved-by-the-owner), an independent authority must control admission and capacity. Keep uncertain resources charged, quarantine the affected admission domain and withhold authoritative success until evidence closure.

## Local measurements

The series covered 12 synthetic shapes including linear and merge histories, repeated paths and blobs, large compressible text and empty comparisons. Both storage layouts ran under SHA-1 and four shapes also ran under SHA-256. Each of 32 combinations had one excluded warm-up pair (64 captures overall) and six measured pairs, three in each order. Shapes ran in fixed order with reused sources and uncontrolled OS caches.

Each capture used a fresh Node process. Wall time excluded startup, fixture construction, the extra storage census and checks of returned copies. It included cleanup. Acquisition included reader launch, transport and closure. The candidate improved acquisition in all 192 pairs and capture time in 184. The table gives totals except for peak memory.

| Measure | Instrumented reference | Persistent candidate |
| --- | ---: | ---: |
| Capture wall time | 104.185 s | 47.594 s |
| Object acquisition | 54.673 s | 5.263 s |
| Remaining capture time | 49.512 s | 42.331 s |
| Direct Git processes | 20,772 | 5,640 |
| Object requests | 15,324 | 15,324 |
| Git diffs | 2,952 | 2,952 |
| Logical operands | 6,708 | 6,708 |
| Parent CPU | 85.727 s | 47.305 s |
| Waited-child CPU | ≈47.13 s | ≈13.26 s |
| Maximum Node RSS | 105,440 KiB | 102,640 KiB |

CPU includes the census and uses coarse [waited-child ticks](https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html). [Node peak RSS](https://github.com/nodejs/node/blob/v24.24.0/doc/api/process.md?plain=1#L3779-L3787) includes startup and excludes Git. Physical storage reads were unmeasured.

**Time outside acquisition.** The non-overlapping intervals reconciled to each capture. Unrounded totals give a 7.181362 s saving outside acquisition. Loose-object creation accounted for 5.679 s, verification 0.934 s, graph traversal 0.311 s and setup 0.296 s. Other phases together cost 0.039 s more. Four additional pairs on one 256-object fixture showed differences across directory creation, compression and writing. The measurements cannot isolate the effects of scheduling, caching, allocation or other variation.

**Independent timing repeat.** Across 12 measured pairs in six combinations, capture took 6.144 s and 3.054 s respectively. The candidate won 11 pairs and improved acquisition in all 12. Neither series establishes production throughput or hosted performance.

## Proposed investigation priorities

1. Establish authoritative, fresh ref and update inventories, detached HEAD and continuous source stability.
2. Investigate independent verified object-store efficiency. Creating loose objects took 13.851 s on the candidate. Preserve independent verification and keep comparisons separate from the source store.
3. Consider bounded comparison reuse within one attempt where justified. Only the loose and packed variants of one deliberately repetitive fixture repeated ordered blob pairs. Each issued 56 diffs for seven pairs per capture. Across the series, 588 of 2,952 calls were theoretically avoidable. All diffs in those two cells took 2.527 s on the candidate, including the required first comparisons. No reuse saving was measured.

Preserve [every logical contribution](../adr/0015-scanner-coverage.md#coverage-requirements), including paths, modes, parent edges, fragments, ordinals, multiplicity and empty comparisons. Charge projected bytes on every use and preserve attempt boundaries. Each investigation requires separate owner authorisation.

[B.3.10](git-inventory-authority.md) examined the first priority with a separate synthetic graph and the reference reader. It records the owner's qualification directions and the remaining gap between inventory selection and final evaluation.

[B.3.17](scanner-scalability.md) examined the store and comparison priorities with the per-object reader. [B.3.18](bounded-scanner-acquisition.md) subsequently tested both with a reconstruction of the sequential reader.

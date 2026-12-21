# Phase B.3.18 — Bounded Git acquisition and scanner evidence

**Decision A.** The owner accepts the independently reviewed second correction as feasibility evidence within the tested contract. One sequential persistent Git reader per capture remains preferred for qualification. Keep verified per-object acquisition, eager independent storage and recomputation as correctness references. Carry bounded comparison reuse forward for qualification where ordered blob pairs recur within one attempt. Defer general on-demand storage unless sparse access or measured capacity pressure warrants investigation. The larger accounting helper remains unaccepted.

**Decision B.** B.3.18 concludes when the independently reviewed documentation merges. Phase B.3 and [issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) remain open. A separately versioned scalable private evidence representation still needs design. B.3.19a specification work requires a separate task after closeout. B.3.19b requires separate owner approval after specification review. Neither starts here. No implementation, reader adoption, migration or evidence-contract change is authorised.

## What the history represents

[B.3.17](scanner-scalability.md) measured comparison reuse and storage with a fresh Git process per object. B.3.18 asked whether those results held with the [B.3.9 reader design](git-acquisition-feasibility.md#acquisition-boundary) and whether one decision could account for the entire projection, even with a finding followed by a late gap.

At [PR #70](https://github.com/lloydsmart/ci-workflows/commit/cac10ea42ada33f154631f526735e4d4b3b91bfd) the study reused the [synthetic CI history shaped by PR #68](scanner-scalability.md#what-the-histories-represent). All paths, contents, edits and ancestry were invented. The sole branch and detached tested revision shared a tip of 283 files totalling 2,626,568 bytes. The packed SHA-1 history had 103 commits including 47 merges, 149 parent links and one initial comparison.

Capture visited children before parents, in recorded parent order. Within each edge it visited previous paths before new ones. Each file change contributed one added line per applicable edge. Ordinals start at zero.

| Contributions in capture order | Ordinals | Positions | Projected bytes |
| --- | ---: | ---: | ---: |
| 426 first-parent and 329 second-parent changes | 0–754 | 755 | 7,435,618 |
| Initial additions against the empty tree | 755–1,037 | 283 | 3,025,362 |
| **Total** | 0–1,037 | **1,038** | **10,460,980** |

### Acquisition, retention and comparison

The reference started `git cat-file --batch` per unseen object. The private reconstruction kept one host process open outside the scanner, with one full object ID outstanding. It checked reply ID, type, decimal size, exact body length and final line feed. The adapter checked type against the graph, recomputed the canonical Git ID and recorded a separate SHA-256 body digest. Before comparison the reader required completed writes, matching replies, finished input, both output streams at EOF, no diagnostics, zero exit without signal and matching close. Failure invalidated the entire prefix.

With [higher experimental ceilings](scanner-scalability.md#two-separate-refusals) both readers retained all 1,179 verified objects (7,548,001 body bytes). Only object reads used the source store. Each capture used a separate bare comparison store. Eager storage wrote every object. On-demand storage wrote 672 needed blobs at first use with read-back, inflation and canonical verification. This saved space before removal without reducing original retention.

At each merge three ordered blob pairs recurred on the second-parent edge and three more on the next first-parent edge. Repeats came four to seven comparisons apart. Reuse cut **755 physical Git diffs to 473**. All **282 hits** still required parsing and full projection charges. Initial additions needed no diff. The trial kept 16 patches at most, in insertion order, with 512 KiB for encoded keys and patches. Separate controls hit after 15 intervening insertions and missed after 16. The byte limit could force earlier eviction.

Require the same attempt, ordered blob IDs, format, trusted engine, parser, options and path-independent context. Recheck both bodies, authority, cancellation, deadline and budgets on every use. Preserve every edge, path, mode, fragment boundary, line origin, ordinal and repeated contribution. Each position still needs its own release, worker processing evidence and independent host observations. No hit transfers permission, findings, coverage or verdicts. No reuse crosses attempts.

## Historical capture times

The original WSL2 series alternated a fixed order and its reverse over six matched blocks. Independent review used two blocks, reverse then forward. Both excluded one warm-up per arrangement. Instrumented capture included setup through verification, comparison, projection, rechecks, census and cleanup. It excluded runtime startup, source generation, external reconciliation and reporting.

The table gives **median savings in total capture time** and the fraction of blocks with positive savings. Pair times within each block. For reuse and storage, average the two differences in each block before taking the median. Each series stands alone.

| Synthetic CI comparison | Original series | Independent repeat |
| --- | ---: | ---: |
| Per-object minus sequential, both eager with recomputation | 7.440 s (6/6) | 7.788 s (2/2) |
| Recomputation minus reuse, sequential across both stores | 1.345 s (6/6) | 2.602 s (2/2) |
| Eager minus on demand, sequential across both reuse settings | −0.307 s (0/6) | +0.014 s (1/2) |

Sequential acquisition reduced direct Git launches from 1,947 to 769 with recomputation. The original paired capture saving ranged from 4.600 to 9.884 s with fixed object and comparison counts. Scheduling, caches and drift were uncontrolled. The independent storage results swung from +560 to −532 ms.

Thirty distinct pairs gave no hits. Access was dense by object count (60 of 64) but sparse by body bytes (220 of 2,450). Across reuse settings, on-demand storage cost a median **25.73 ms** extra, losing all six blocks. The independent repeat cost 45.97 ms extra. For 61 additions alone, no comparison objects were needed and on-demand storage saved a median 30.23 ms in the original series. These constructed workloads establish no universal threshold, guaranteed latency, production or hosted throughput, or budget.

**Descriptor correction.** The claim of an effective 256-descriptor limit throughout the process tree is withdrawn. In a later check with the original launch order, Bash and `timeout` retained the requested soft limit of 256 while Node and observed Git children had soft and hard limits of 1,048,576. A disposable control lowering both limits retained 256 throughout the observed chain. Counts of open descriptors measured use only at sampled instants. The original effective limits and peak usage remain unknown. No production setting follows.

## Reader lifetime under failure

**Cancellation during creation.** The original reconstruction refused acquisition but reported disposal before receiving the child handle. Git remained alive with writable input until the reviewer intervened. The first correction retained ownership through launch. Collection required a definite exit code or signal and matching close. Neither a stop request nor an exception after possible creation proved disposal.

**Failure before creation.** Independent review froze a native `AbortSignal`. Synchronous listener registration threw after the first correction had entered its starting state. No reader launched. Even after the cleanup timer fired, the wait remained pending and the actual capture adapter could not remove its comparison store.

The second correction separated preparation from process creation. It settled childless failures, attempted to release each timer and any partially installed listener independently, and kept the original acquisition deadline and single five-second cooperative cleanup budget. The generated capture adapters were byte-identical to those of the first correction. The fix was in the reader.

Independent review confirmed bounded refusal through the actual adapter and separately verified store removal. In another control a partially installed listener survived failed removal. The adapter removed the store while reader disposal remained unconfirmed. When cancelled during Git process creation, the reader retained the child, issued no requests and observed matching exit and close without reviewer intervention.

- **Failure attribution.** Established preparation and acquisition failures survived cleanup. In a separate control with no prior failure, reviewers injected a timer release fault followed by a re-entrant abort. The abort supplied the recorded reason. Acquisition failed and cleanup uncertainty remained explicit.
- **Terminal evidence.** The trusted wrapper delivers at most one exit and one close. Missing or inconsistent observations cannot confirm collection. Late collection cannot undo a missed deadline. Outside that contract, the test helper could report collection despite a contradictory second exit. Acquisition still failed. Cooperative cleanup assumes calls return and the event loop can run.

Final independent review confirmed 14/14 preparation and cleanup controls, 27/27 earlier lifecycle controls, 24/24 independent transport controls and 23/23 original two-object controls. Their guarantees overlap.

Two strict clean reconstructions each matched all 88 outcomes (75 complete, nine incomplete, one cancellation and three returned views rejected for scope). Each accounted for all 7,416 asynchronous Git children. Four deterministic products matched across three pairings (12/12 byte comparisons). Successful reads, verification and comparisons remained equivalent, preserving the relevance of the historical observations. Neither correction measured revised performance.

## Three independent limits

1. **Git acquisition.** The unchanged [history adapter](../../src/adapters/git-history.ts#L283-L318) refused request 123 before any diff. Independent tracing confirmed that 122 bodies used 1,048,119 bytes of the 1 MiB allowance. The remaining 457 bytes plus 100 for framing allowed 557 bytes. The 9,168-byte blob required a 9,220-byte reply. The sequential reader also refused at the original limits. Higher experimental ceilings conferred no scanner eligibility.
2. **[B.3.1 reconciliation](scanner-reconciliation.md).** Given the saved 1,038 positions, the [experimental reader](../../src/core/experimental/scanner-coverage.ts#L197-L222) refused at its 64-position fixture guard before deriving its binding or inspecting either account.
3. **[B.3.15 compatibility](scanner-evidence-contract.md).** Keep the unchanged R4 normative profile and exact independently reviewed R5 prototype as the private target with v1 unchanged. R4 permits 12 edges and 12 units of at most 4,096 bytes each. Only for refusal may it retain a whole original with up to 13 units or 4,097 declared bytes per unit. All other bounds still apply, including 12 edges. This original needs 150 edges and 1,038 units of 9,167–41,237 bytes. R4 cannot bind it even for a compact refusal. The reservation stays closed.

Raising the position limit alone would leave 68,508 bytes of quoted unit digests against a 16,384-byte inventory bound. Each role has one stream of at most 4,096 bytes and 14 frames including header and end. The eight-digit byte total exceeds the six-digit field. These explicit rules suffice to establish incompatibility. Missing inherited contract text prevented exhaustive verification. None of these experimental bounds sets production capacity.

One protected original binds the inventory, eligibility, global ordinals and each held activation, object and single-use right. Splitting a span changes the fragment. Independently accepted windows change the binding and cannot establish global order, settle corrections or yield one closed judgement. A v1 summary cannot supply that proof. R4 also requires parent-first order. Separate remapping controls placed raw positions 755 and 10 first and last with fresh keys and scripted observations.

## What the larger model established

Each case ran with eager storage on two paths, per-object acquisition with recomputation and sequential acquisition with reuse. Each of the six trials delivered verified copies of all 1,038 projected inputs in capture order for one offline judgement. Both paths agreed. The worker and host scripts shared facts. The model passed synthetic summaries to the pure v1 evidence check.

| Scripted evidence | Private findings | Sole unpaid position | v1 reason and count | Model |
| --- | --- | --- | --- | --- |
| Complete and clean | Checked zero | None | Validated, 0 | Accepted |
| Early finding, final worker row missing | 1 at ordinal 0 | Worker 1,037 | Tool error, unavailable | Refused |
| Early finding, final host row missing | 1 at ordinal 0 | Host 1,037 | Unconfirmed execution, 1 | Refused |

Both gaps preserved the independently attributable private finding within the model. The worker gap suppressed the v1 count. With the host gap, a matching aggregate host reported incomplete execution and v1 retained the completed worker count. An absent aggregate host suppressed it in a separate control. The model stipulated coverage flags and used different policy markers for the private account and v1.

Independent review reconstructed all 63 scripted decisions. Further checks explain why the owner withheld acceptance of the helper.

- Shortening the expectation before key derivation let 42 of 43 positions pass as clean. Omitting a deletion from the supplied updates changed the manifest but preserved all 33 operands on the sequential reader. Review confirmed this separately on the unchanged per-object adapter. Require [independent original facts](git-inventory-producers.md) and exact correspondence through last use. A directory witness cannot establish an empty file's size or path-only processing.
- Removing all releases left the private count unavailable. A malformed release could prevent any judgement. Hidden extra release data, surplus send flags or a missing clock value could pass. A fresh decision object permitted a second commitment.
- Later acknowledgements could erase unpaid obligations after a failed receipt or stop. With an incorrect reported length the helper lost a correctly keyed finding. R5 retained it as contested without processing credit. Preserve earlier denials, disputes, checked zeros, unavailable counts and overflow separately from coverage.
- In separate clean controls, groups of 1, 37, 64 or 128 rows gave the same judgement. None bounded the full state by group size. The archive size check followed simulated commitment. Resource admission must cover refusal and recovery before commitment. Reconstruction cannot prove continuous ownership.

**All 1,038 actual scanner obligations remain outstanding. The actual finding count is unknown.** No live scanner, detector equivalence test, authoritative gate or native recovery qualification ran.

## Remaining qualification

A scalable private representation must preserve the complete original, independent worker and host attribution, releases, both terminals, the first effective stop, bounded adverse history and unpaid obligations through [evidence closure](evidence-closure.md). Success or refusal consumes the only decision opportunity. Recovery must preserve the same judgement under continuous authority. No encoding, segmentation, limit or new compatibility profile is approved.

Keep all [six assurance claims](../security.md#assurance-for-a-validation-result). Scanning remains independent of planning, filters and grants, including on planning failure. Preserve the [selected return and aggregate inputs](aggregate-results.md#establishing-the-inputs), both comparison endpoints, policy provenance, per-source settings and required support even on empty comparisons. Retain [operation custody](operation-custody.md) and keep uncertain capacity charged and affected admission fenced.

The [roadmap](../roadmap.md#implementation-phases) keeps feasibility and measurement in B. Keep orchestration in [strict TypeScript](../adr/0012-typescript-and-rust.md). The PR #27 Python baseline stays frozen without extension, requalification or fallback. C must qualify generic Rust enforcement and bounded observation, exact release and host admission, [crun and systemd isolation](../adr/0011-execution-isolation.md), independent termination, reclamation and recovery, and separate workload and session retirement.

Keep Gitleaks policy pinned and refuse incomplete coverage. Phase D requires fresh single-operand equivalence and a [separately authorised live comparison](gitleaks-exclusions.md#phase-d-comparison). E requires [complete self-validation at a named revision and owner-approved local and hosted budgets](redevelopment-qualification.md#scale-and-performance). G requires authenticated hosted producers and independent job status. The consumer must verify publication, gate success and enclosing attempt success in order, then enforce separate authority and its [veto at irreversible reliance](evidence-closure.md#decision-b--continuing-applicability-and-consumer-reliance).

**Subsequent result.** [B.3.19](scalable-scanner-evidence.md) demonstrated conditional logical feasibility for one bounded inline judgement over all 1,038 contributions under a separate synthetic policy. The larger helper remains unaccepted. Physical capacity and actual scanning remain unqualified.

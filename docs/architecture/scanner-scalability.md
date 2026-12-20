# Phase B.3.17 — Scanner acquisition and evidence at scale

**Decision A.** The owner accepts the corrected component measurements. Where ordered blob pairs repeat, retain bounded comparison reuse within one attempt as a candidate for qualification. Keep eager independent storage with recomputation as the correctness reference. Defer on-demand storage unless sparse use or measured capacity pressure justifies it. No production mechanism, cache default, threshold or budget is approved.

**Decision B.** B.3.17 concludes when the reviewed documentation merges. Phase B.3 and [issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) remain open. The owner will decide separately whether and what to measure next in Phase B. No further experiment, B.3.18, phase exit, implementation or migration is authorised.

## What the histories represent

The 19 December 2026 metadata census of [PR #68](https://github.com/lloydsmart/ci-workflows/commit/470c2e65b5bf97ad72077129d1fb827605b0f8f7) counted 283 files totalling 2,626,568 bytes at the tip. Its 1,179 reachable objects included 103 commits, 47 of them merges, with 149 parent links. The census measured neither patches nor repetition.

The generated CI model matched these counts and the 7,278,316 bytes across 709 blobs. Paths, edits and ancestry were invented. The last 47 commits each had a second parent two steps back along the chain. Each repeated pair recurred on the same path just four to seven comparisons later.

Other histories covered chains of 3, 15 and 51 commits, 61 initial additions, repeated and distinct pairs across 30 paths, six merges with reversed pairs and empty comparisons, and 58 small hunks.

The six-commit Homelab model used [published dimensions](capability-discovery.md#local-acquisition-and-discovery-measurements) of 31 entries including directories and 45,991 bytes. It included a tag, displaced roots and outgoing updates. Separate staged and working captures differed on a script and a 173-byte untracked file.

Timed histories used SHA-1 except for SHA-256 Homelab. CI, Homelab and the six-merge case used packed sources. The others used loose objects. The repeated pair ran on both layouts.

## Two separate refusals

The unchanged [history adapter](../../src/adapters/git-history.ts) returned incomplete history before any CI diff. The launch trace, object order and instrumented run at unchanged limits explain that generic refusal. After 122 objects, 457 bytes remained of the 1 MiB retention budget. Request 123 needed a 9,220-byte reply for a 9,168-byte blob. The [output guard](../../src/adapters/git-process.ts) allowed 557 bytes including 100 for framing. The 256-object and 100,000-byte per-object limits had not been reached.

Only instrumented variants with higher ceilings completed CI capture and added-text projection. For this model alone, they allowed 128 commits, 256 edges, 1,600 objects, 40,000 tree entries visited, 2 MiB of paths, 16 MiB each for retained and projected bytes, 2,048 operands and 30 seconds. Individual object and patch limits and scanner policy stayed fixed.

Separately, the unchanged [B.3.1 evidence reader](../../src/core/experimental/scanner-coverage.ts) received the saved 1,038-position expectation with both accounts absent. Its 64-position fixture guard rejected the trial before binding or inspecting worker or host evidence. No windows ran. All 1,038 positions remain due for scanning. Findings are unavailable.

## What reuse saved

Each capture started one Git process per distinct object and retained all verified bodies in memory. Comparisons used a fresh independent loose store. Eager storage wrote every object. On-demand storage wrote only blobs needed for diffs and added read-back, inflation and verification. The [B.3.9 sequential persistent reader](git-acquisition-feasibility.md) did not run here.

The trial kept at most 16 patches in insertion order. Encoded patches and keys shared a 512 KiB limit. Reuse required the same attempt, ordered blob IDs, engine, format, parser and path-independent settings. Every use [checked the patch against both bodies](../../src/adapters/git-history-patch.ts). Preserve paths, modes, edges, hunk boundaries, line origins, ordinals and multiplicity. Recheck authority, cancellation, deadlines and budgets on each use. Never reuse permission, processing credit, findings or verdicts.

In the CI model, reuse cut physical Git diffs **from 755 to 473**. Each of the 755 changes contributed one compressible line, including all 282 hits. The 283 initial additions needed no diff. All four arrangements preserved **1,038 ordered contributions and 10,460,980 projected bytes**.

In general, a diff can yield zero or many hunks. An edge without additions needs a directory witness. That witness cannot prove path-only processing or verify an empty file's size.

## Local capture times

Cells show **median capture time in milliseconds** over six measured repetitions per arrangement on WSL2. After one excluded warm-up each, matched blocks alternated column order and its reverse, three each way. The instrumented eager reference ran both faster and slower than the unchanged adapter on three smaller shapes. No adjustment or trimming was applied.

| Generated history | Eager | On demand | Eager with reuse | On demand with reuse |
| --- | ---: | ---: | ---: | ---: |
| 61 additions, loose | 246 | 197 | 250 | 188 |
| 30 distinct pairs, loose | 311 | 317 | 334 | 327 |
| One pair 30 times, loose | 125 | 124 | 57 | 53 |
| One pair 30 times, packed | 127 | 126 | 57 | 54 |
| Homelab | 204 | 160 | 197 | 151 |
| CI with raised acquisition ceilings | 10,147 | 10,215 | 8,839 | 8,587 |

Wall time included setup, verification, comparison, projection, source rechecks and local removal. It excluded Node startup, source generation, external checks and reporting. Each series shared a parent process and each shape a source. Scheduling, allocation, filesystem caches and carry-over were uncontrolled.

The main series sampled the Node parent's peak resident memory before each external check of the returned data. The maximum of 339,892 KiB includes earlier work and checks. It excludes Git child peaks and any later unsampled growth.

### Comparison reuse

For each block, subtract reuse time from recomputation time on each store and average the two savings. The median of six CI averages was **1.732 s**. Both stores improved in every block. Eager pairs alone saved a median **1.333 s**. The eager column medians differ by 1.308 s. Lookup, diff and parsing together saved 1.368 s on the paired measure. Unchanged object reads also varied.

On loose sources, 29 hits in 30 uses saved a median 69.10 ms. With 30 distinct pairs there were no hits and reuse took 8.13 ms longer, winning twice. Lookup cost time, but overall effects varied by order and store. Object counts and bytes also differed between shapes. No crossover is established.

### On-demand storage

A separate census immediately before removal counted 1,442 CI store entries with eager writes and 914 on demand, including directories. Object files fell from 1,179 to 672. Peak scratch use and whole-system savings remain unknown.

Averaging eager minus on-demand capture time across both reuse settings per block gave a median CI saving of 42 ms with three wins. The median reversed from −169 ms in forward order to +311 ms in reverse.

On demand, 61 additions required no object writes and saved 66.95 ms. The 30 distinct pairs needed 60 of 64 objects and cost 10.20 ms extra. For the packed repeated pair without reuse, on-demand materialisation including read-back took a median 1 ms.

### Separate timing repeats

Two further series each used two opposite-order blocks after warm-up. Both favoured on-demand storage for the 61 additions and reuse for the loose repeated pair. With distinct pairs, reuse lost a median 17.66 ms in the first series. Independent review found savings of −13.96 and +0.56 ms and a change from negative to positive median storage savings for that shape. Neither series included CI or entered the table.

## What the checks establish

Independent review reproduced all 27 deterministic products byte for byte in each of two clean runs and separately recomputed summaries from retained timings. Of 189 history checks under assumed source protection, 75 matched the expected objects and projection, 92 returned incomplete history and seven were cancelled. An external check rejected 15 views against the original scope. Dropping a deletion preserved every operand.

A separate illustration omitted an up-to-date tag proposal, copied the hook digest and printed a mismatch label. Independent reconstruction confirmed identical hook bytes with or without the proposal. No receiver checked for the omission. [Intent before filtering](git-inventory-producers.md#decision-a--minimum-information-guarantees), delivery and continuous custody through last use still need independent proof.

## Other component measurements

These times cannot be added to history capture. No detector ran. Protected transport and batching equivalence remain untested.

- Six alternating blocks measured **committed snapshots** of loose single-commit models including CI, retromount, msu-md-sonic2 and MiSTerFin. At 349 entries, increasing content from 6,127,590 to 26,315,549 bytes added a paired median 52.01 ms to open, capture and close. At the smaller size, moving from 349 to 1,094 entries added 48.68 ms.
- In eight blocks with rotating order, **preparing a locally restored inert file once** saved a paired median 65.42 ms over four uses. Each use rechecked all 23,294,237 bytes. This proxy excluded cold acquisition, protection and independent disposal.
- Eight alternating pairs timed **in-memory delivery**, scripted accounts, [B.3.1 reconciliation](scanner-reconciliation.md) and v1 evidence checks. Grouping input and evidence frames saved a median 0.287 ms for 64 two-byte files. The saving for 26 simulated staged files reversed in a four-pair repeat. Individual framing and checks took a median 8.42 ms for one 6,540,547-byte file, above the scanner file limit.
- Both framing arrangements delivered all 26 inputs even when the **worker account was incomplete**. The scripted host returned 26 rows and reported retirement. The worker returned rows 0–11 and a terminal message with a null end. B.3.1 retained one finding at ordinal 0 and reported the first gap at 12. Fourteen positions remained due. The v1 evidence check blocked with a tool error and withheld findings. Neither transport loss nor recovery was tested.

## Remaining qualification

Can one bounded expectation beyond 64 positions retain every root, edge, release and ordinal through two independently attributable accounts, including a late gap after a finding? Summing windows cannot establish completeness. Preserve corrections, outstanding work, overflow handling and one closed judgement under the [B.3.15 private compatibility target](scanner-evidence-contract.md). The v1 evaluator stays unchanged. Neither the full contract nor the gate ran.

All [six assurance claims](../security.md#assurance-for-a-validation-result) remain due. Keep scanning independent of planning, filters and grants, even on planner failure. Retain strict TypeScript coordination, generic Rust enforcement and bounded observation, [crun and systemd isolation](../adr/0011-execution-isolation.md), exact host and release admission, independent recovery and separate workload and session retirement. The [PR #27 Python baseline](../adr/0012-typescript-and-rust.md#baseline-and-transition) stays frozen without extension or fallback.

The preferred sequential reader remains untested with these changes. Its effects on sparse and dense materialisation, miss costs and reuse when repetitions fall outside the cache remain unknown. Keep scanner policy pinned. The [Phase D live Gitleaks comparison](gitleaks-exclusions.md#phase-d-comparison) against fresh single-operand execution requires separate authorisation. [Practical qualification](redevelopment-qualification.md#scale-and-performance) still requires complete self-validation at a named revision, local and hosted measurements and owner-approved budgets. Authenticated hosted integration, consumer performance and live scanner throughput remain unverified.

[B.3.18](bounded-scanner-acquisition.md) subsequently examined the persistent reader, comparison locality and accounting for all 1,038 positions in one attempt.

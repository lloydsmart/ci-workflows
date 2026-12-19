# Phase B.3.12 — Independent Git inventory producer guarantees and completeness

**For a bounded local operation, a protected verifier can check completeness by reconstructing the required inventory from trustworthy original facts.** This depends on capturing those facts before any loss and applying the correct rules. Correct traversal proves what follows from supplied roots. The walk alone cannot reveal an omitted name, a forgotten deletion or a request that disappeared before filtering.

In one control, removing a filtered proposal from a ten-proposal operation left exactly the same six hook records, verifier input and installed Git contents as a genuine nine-proposal operation. The verifier accepted both. Refusing both would be safe. To admit the smaller operation safely, the verifier needs earlier evidence that distinguishes them or an enforceable restriction that excludes the larger one.

[B.3.10](git-inventory-authority.md) established the need for inventory authority and continuous source protection. [B.3.11](git-inventory-binding.md) followed a selected inventory through release and evaluation. B.3.12 asks who can establish what was originally due and whether it still applies to the operation that will use the result.

On 18 December 2026 the owner accepted the independently corrected conditional feasibility finding for [issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) and approved both directions below. Neither authorises production implementation, contract migration, live qualification, policy relaxation or further experiments. Production execution remains unavailable.

## Decision A — Minimum information guarantees

Require independently trustworthy original information for every applicable obligation. Verify it independently of the reporting workload. If an origin can silently omit a required fact, another trustworthy source or constraint must cover that failure. Otherwise withhold success.

| Source of authority | What the verifier needs |
| --- | --- |
| Owner and invocation | Current approval for the principal, repository, caller, policy, event and attempt. Establish the actual operation independently of its reported identity. |
| Authoritative source owner | One complete coherent namespace generation at attempt time. Include all in-scope direct branches and tags, direct targets and applicable peels, required remote-tracking refs and the independently established tested commit and tree even outside named refs. |
| Earlier event authority | Gap-free evidence of required displaced roots after force updates and deletions, their objects and any separately required event-time snapshot. Establish which events and snapshots are due. An old destination ID neither truncates ancestry nor automatically selects a root. |
| Protected intake and destination | Original operation intent and effective settings. For pre-push, establish one destination independently, verify old values or proven absence and cover every possible match for the requested selectors. |
| Proposal and delivery witnesses | Expand all proposals before Git filtering. Preserve source, destination ref, old and new IDs, applicable tips and independently justified dispositions even for filtered proposals. Establish force and lease semantics, including for applicable deletions. Compare actual hook delivery with the expected records, exact order, bytes, counts and completion. Require positive evidence of an empty operation separately from an empty hook stream. |
| Custodians, evaluator and consumer | Continuing authority, freshness, custody and applicability to the actual sender and held material through last use. Require enforceable evidence closure and independent terminal verification before reliance. |

One protected platform component may establish several properties where its authority, sources and failure assumptions justify doing so. Assess independence by the origin and trustworthiness of information. Separate processes, identities, signatures and matching digests cannot independently establish completeness. No dedicated authority service, database, persistence mechanism or additional cryptographic protocol has been selected or shown universally necessary.

## Decision B — Retain existing architectural boundaries

Retain all [B.3.8](native-enforcement-feasibility.md), [B.3.10](git-inventory-authority.md) and [B.3.11](git-inventory-binding.md) decisions. Protected local execution remains conditionally feasible within an explicitly bounded trust model. GitHub-hosted inventory authority remains unqualified. Producer topology, persistence and authentication remain open. Prioritise operation custody and irreversible release rights next.

Preserve the [strict TypeScript core, generic Rust enforcement and observation, independently executing recovery and frozen PR #27 Python baseline](README.md#phase-a-architectural-reset). Retain [isolation](../adr/0011-execution-isolation.md) and [exact host and release requirements](../adr/0014-native-distribution.md).

## What different producers can establish

The investigation compared six arrangements by the information available. It modelled combined derivation with cross-checks and used self-derived expectations as a reference.

| Arrangement | Useful evidence | Remaining dependency |
| --- | --- | --- |
| Expectation derived from the report | Internal consistency and coverage of supplied content | Everything omitted before reporting |
| Protected enumeration | Present names and targets | Complete original import and principal visibility |
| Retained request and expansion | Intent and proposals even when filtered | Complete intake, resolution, destination state and actual sender control |
| Enumeration with event history | Present and earlier obligations | Event coverage, timing and retention |
| Reconciliation across sources | Contradictions wherever duties overlap | Gaps and common upstream losses can survive agreement |
| Combined protected derivation | Reconstruct from originals and independently compare report, source and delivery | First observation, shared rules, approval, clock and exclusion of bypass |

## Experiment and independent review

At [`35bd032`](https://github.com/lloydsmart/ci-workflows/commit/35bd032b3b914fe416255f1ba612efcc3aaa70e9), local Git processes read synthetic SHA-1 and SHA-256 repositories with loose objects. Each child commit had the initial commit as its only parent. The unchanged [per-object reader](../../src/adapters/git-history.ts#L285-L358) supplied the reference. A private copy reused the B.3.11 extensions for confirmed empty updates, event roots and an intervention during capture.

| Boundary | Evidence and limits |
| --- | --- |
| Original facts | The fixture author retained names, history, request, destination, literal proposals and hook records before introducing faults. |
| Producer observations | A census read the first store with a fixture-supplied tag peel. The author varied copies of the census, event record, snapshot, request, destination, hook stream and reported inventory, plus a second installed repository. These shared a builder, rules and identities. |
| Candidate | A child process received the installation and a packet including scheduled faults and choices for planning and scanning. It checked names, peels and some ancestry with Git, derived proposals, dispositions and expected delivery, then compared the report and stream. The parent withheld originals, labels and predictions from this data flow. Both processes ran under the same account. Separation was logical only. |
| Independent oracle | Separate finite rules compared results with withheld originals after execution. The oracle shared fixture assumptions. Independent review reconstructed obligations, graph bodies, projections, all 68 returned histories, release sequences and decisive gate outcomes from retained records. |

Where reached, the candidate used the repository's comparison, planner selection and v1 aggregate evaluator. It derived its scanner expectation from the returned view. [Coverage](../../src/adapters/gitleaks-history.ts#L88-L126) checks the supplied graph and lacks an independent event-root obligation. The private extension retained v1 labels. A standalone v1 pass cannot discharge the new obligations.

Origin, permissions, time, withdrawal, custody, release, retirement and reliance were scripted. The model checked copies in memory and generated both worker and host samples from the issued view. A fixed clock and process-local record of spent rights cannot establish live freshness or prevent reuse across processes. The closure digest covers objects and operands only. No live hook, sender, pack transfer, remote transaction, detector, native workload or hosted job ran.

The original investigation reported two clean runs and a third confirmation. **Two further independent clean reproductions** matched each other and all twelve retained deterministic products byte for byte. Strict TypeScript checks passed for reference and candidate. Review matched all 65 reference TypeScript files and the licence to both the pinned revision and checkout. Full planner returns, private object identities and transient damage could not be recovered from records alone. Some conclusions about selection and intermediate checks depend on source inspection and replay. Compact samples measure this representation alone and establish no cost floor or throughput.

## Reconciled controls

The 211 controls per replay use two harnesses. Two labels recur across harnesses. Count by harness and position. Comparisons and replays add no controls.

| Population | Controls | v1 passes | v1 blocks | No v1 evaluation |
| --- | ---: | ---: | ---: | ---: |
| Unchanged reader, two expectations each | 8 | 13 | 3 | 0 |
| Candidate, valid acceptance under fixture assumptions | 27 | 27 | 0 | 0 |
| Accepted incomplete inventory | 12 | 12 | 0 | 0 |
| Other incorrect acceptance | 6 | 6 | 0 | 0 |
| Refusal | 155 | 6 | 9 | 140 |
| Unsupported operation | 3 | 0 | 0 | 3 |
| Candidate subtotal | 203 | 51 | 9 | 143 |

All eight self-derived reference expectations passed. A separate full expectation exposed the missing rewrite, deletion and tracking ref. Endpoint, generation and force intent changes lay outside v1, leaving five distinct pairs of gate input digests. Across both harnesses 76 evaluations yielded 64 passes and 12 blocks.

**Of 45 candidate acceptances, 27 were valid under the fixture assumptions and 18 were unsafe.** The model followed its finite rules in all 18 cases. Every one requires withholding credit. Classification, stage, reason and v1 decision matched predictions. No model pass establishes authoritative validation. These controls give no production failure probabilities or detection rates.

### Twelve accepted incomplete inventories

For the [five B.3.11 omissions](git-inventory-binding.md#five-accepted-omissions), the investigation removed every non-empty subset of the designated observations. For rewrite and deletion these were report, request and hook. Tracking used report, census and installation. Displaced history used report and event record. The filtered proposal used report and request.

All 13 individual and nine partial correlated losses left detectable disagreements and were refused. All five complete losses passed. The seven shared history digests matched B.3.11, including both complete comparators. A disagreement need not identify the faulty producer. These tests establish no general tolerance of one faulty source.

| Missing fact | Cases | What survived and what could expose the loss |
| --- | ---: | --- |
| Forced rewrite | 1 | Destination state could not establish the requested outgoing tip. Intact intake or an independently captured hook row would expose it. |
| Deletion | 1 | History still selected the old commit. Preserve the requested transition or its emitted row. |
| Tracking ref | 1 | An available object cannot establish its name. Require original membership and target. |
| Displaced root | 1 | Deletion and hook still supplied the old ID. An independently known obligation linking that deletion to its history exposed the loss in a separate control. |
| Filtered divergent proposal | 2 | Separate edits and a shared truncated request produced the same omission. The hook never contained the row. Retain the original selector or complete expansion. |
| Alias | 1 | Other refs selected the same commit. Require the original name too. |
| Wildcard match | 1 | The intact selector matched once on a reduced namespace. A complete match domain, expansion or second emitted row would expose the loss. |
| Additional event | 1 | No transition identified this earlier root. Require complete event coverage. |
| Four filtered proposals replaced by an asserted zero | 1 | Both hook streams were genuinely empty. Establish the pre-filter set independently. |
| Deletion and displaced root together | 1 | The destination retained the old ID. Either obligation could expose the loss. The linked check stopped at the missing deletion. Both obligations remain due. |
| Part of a required snapshot | 1 | Matching labels and remaining entries concealed truncation. Restoring the independent snapshot alone exposed it. |

Ten cases lost one scanner operand each. The isolated deletion and alias omissions changed the history digest while preserving every operand.

### Six other incorrect acceptances

All six preserved the four-field transitions and history.

| Property | Why acceptance was wrong |
| --- | --- |
| Force intent | An unforced fast-forward became forced. Ancestry could establish that force was unnecessary, never whether it was requested. |
| Lease intent | An absent lease became an explicit lease matching the old ID. That match could not establish intent. Protect presence, kind, basis and expected value. |
| Disposition | A stipulated remote-update condition disappeared. Ancestry justified divergence but could not exclude the higher-priority condition. Both suppressed delivery. Restoring the destination predicate alone caused refusal. Actual sender precedence remains untested. |
| Request | Two explicit mappings replaced a wildcard with identical expansion. This violated the oracle's exact intake rule. Equivalent authority, ordering, filtering and immutable use remain unproved. Universal retention of literal spelling does not follow. |
| Applicability | Every label including the supposed independent anchor identified another operation. A surviving independent operation identity exposed disagreement. The acting sender still needs protection. |
| Generation | All labels including the anchor substituted an earlier generation within an apparently valid interval. A contrary generation exposed disagreement. No clock expiry occurred. |

### Which cases were indistinguishable?

The 203 candidate controls combined 181 distinct packets and 13 installed file tables into **188 distinct inputs**. Equality covered the complete packet and relative paths, directory entries and content hashes. It excluded transient process and filesystem metadata. There were 177 singletons, nine pairs, one group of three and one of five. All 22 unordered equal-input pairs had identical complete responses. The candidate produced 139 distinct responses overall.

Of 24 predeclared comparisons, ten matched only selected projections and 14 paired an unsafe acceptance with a complete operation on identical inputs. Review found a fifteenth such pairing for the additional event. Thus 15 distinct unsafe acceptances each had a complete counterpart. The other seven equal-input pairs joined unsafe cases to each other. The two filtered-proposal interventions also shared the same original, leaving 202 distinct combinations of original and input.

**Three unsafe cases had no complete counterpart in this population.** Combined deletion and event loss, partial snapshot loss and the changed disposition demonstrate failures under the tested rules. Each could be refused given the independent constraint above. Even the 15 matches establish an information limit only at the represented boundary.

## Supplementary controls and development corrections

The independent review ran **13 additional controls outside the 211**. A deletion carried a lease inconsistent with the visible old ID. The candidate checked that an old ID existed, took the deletion branch and skipped the lease check. It accepted the eligible row. The unchanged auditor considered the mismatch first, predicted a stale disposition and therefore expected proposal disagreement. The analogous forward update was refused. No original deletion carried a lease. The candidate admitted combinations beyond the exercised rules. Block unqualified combinations pending an explicit decision on supported semantics and precedence.

The other eleven controls narrowed the claims further.

- Removing an unmatched wildcard passed as empty. Renaming a historical ref with the same ID passed unless an independent rule linked the name. A consistent generation change altered the assignment while preserving history.
- Restoring the destination predicate or the earlier snapshot separately caused refusal. Removing the snapshot together with its requirement passed.
- The original policy-file fault affected only the installation. The symbolic HEAD control also moved a branch. With the target fixed, detached HEAD passed and attached HEAD failed. Neither proves eligibility before copying.
- A displaced annotated tag object failed because the extension required a commit. A second displacement of the same name failed uniqueness. Preserve direct targets, peels and event identity. These cases remain unqualified.

The control with an additional event yielded six operands against a forecast of five. After omission it yielded five against a forecast of four. Both discrepancies are consistent with overlooking the ordinary forced rewrite. Neither changed classification.

The first wildcard intervention removed the claimed name as well as the proposal and hook row, causing a namespace refusal. Restoring just that name exposed proposal disagreement before the hook check. Both versions refused. Review reconstructed the earlier streams against retained hashes, without independent timestamps or a complete draft history. Strict typing and comparison audit corrections affected the harness. An aborted transport run contributed no results.

## From selection to reliance

Before verified capture, authority checks refused 64 cases and inventory checks refused 66. Three more cases declared unsupported operations involving multiple destinations, mirror mode or implicit matching. None exercised those sender behaviours. Selection itself could read Git metadata and ancestry.

Of 70 selections, 68 returned histories and 65 reached assignment. Ten refusals occurred from acquisition through release. The 295 simulated releases included one in a partial sequence without complete evidence channels. Of 60 complete sequences, the [v1 gate](../../src/core/results/index.ts#L154-L227) blocked nine. Six further losses after provisional passes prevented reliance.

The simulated scanner passed 55 times, failed once, was missing twice and errored twice. A skip caused conflicting coverage. Missing and duplicate worker evidence blocked. Three warnings failed the threshold. Without [matching host evidence](../../src/core/results/evidence.ts#L185-L231) the same three were suppressed. Simulated reports marked the contract satisfied even with warnings, unlike the [frozen adapter](../../src/adapters/gitleaks-execution.ts#L369-L388).

The scanner passed and the aggregate blocked when the planner return was missing, a different genuine return had the same plan ID or provenance failed. An empty comparison between distinct commits with equal trees still blocked when required Markdown support was unavailable despite zero tasks. Scanning ran first with the ordinary policy pin already supplied. Independent progress during stalled policy acquisition or planning and protected publication remain unproved.

## Outstanding qualification

| Environment | What remains necessary |
| --- | --- |
| Controlled synthetic source | Establish exhaustive originals by construction, define the failure assumptions and retain independent checks. Scripted loss and cooperative copies cannot prove enforcement. |
| Protected local execution | Verify original eligibility, administration, policy and detached HEAD in the protected history environment. Maintain [continuous protection](git-inventory-authority.md#decision-b--source-protection) from first reliance through reader completion and independently verified immutable transfer. Protect held material through last use and account for continuing planner and sender dependencies. |
| Restricted single-destination pre-push | Qualify exhaustive expansion, disposition, exact delivery and control of the same sender through use, excluding bypass and uncontrolled resolution. Keep [hook delivery, pack inputs, pack contents, transmitted commands and remote acceptance](git-inventory-authority.md#pre-push-limits-from-upstream-source) distinct. Validation grants no push authority. |
| GitHub-hosted execution | Establish [coherent visibility and retention](git-inventory-authority.md#hosted-authority-remains-open) for the authorised principal including required fork history, approved caller and policy, fresh protected jobs and attributable delivery. After gate exit, independently verify successful check and run attempt and recheck approval at reliance. Missing guarantees leave feasibility open. |

Retain all [six assurance claims](../security.md#assurance-for-a-validation-result). Input evidence was conditional. Presentation, consumption and execution were simulated. Validator semantics were untested and results remained provisional. Preserve [ADR-0015](../adr/0015-scanner-coverage.md#coverage-requirements), including full ancestry, initial patches, comparisons against every parent, paths, modes, added-line fragments, multiplicity and empty contributions. Keep fresh single-operand execution, original-object witnesses and detector checks as references.

Keep scanning independent of ordinary policy resolution, planning, path selection, exclusions and project grants. The [aggregate](aggregate-results.md) still requires the [selected in-process planner return](../../src/core/results/planning.ts#L218-L263), both endpoints, independent policy provenance, settings per source, required support even on empty comparisons and separate scanner and host evidence for this attempt.

Under [strategy C](hosted-trust.md#when-can-a-task-be-ready), select immutable obligations before scheduling and verify live readiness of the actual held workload before each single-use release. Recheck [authority](git-inventory-binding.md#decision-b--authority-and-acceptance-guarantees) at acquisition, transfer, admission, each release and evaluation. Preserve independent capacity accounting before first commitment, recovery headroom and separate workload and session retirement. Keep uncertain resources charged and quarantine the affected admission domain. Fence affected admission and invalidate affected success on credible contradiction. Require [enforceable closure](native-enforcement-feasibility.md#evidence-closure-and-external-acceptance) of outstanding operations and deliveries.

Event intervals and snapshot duties, supported sender semantics and operation equivalence, and who can still act after authority loss could change the architecture. [Later qualification](../roadmap.md#implementation-phases) covers native enforcement and host proof in C, scanner and integration equivalence in D, scale and compatibility in E and authenticated consumer operation in G.

**Recommended B.3.13, subject to separate owner authorisation.** Start with one protected synthetic operation and one irreversible release right. Investigate continuing custody, surviving rights to execute or create work, authority loss, cancellation and independently enforceable evidence closure. Later B.3 priorities remain provisional.

**Subsequent result.** [B.3.13](operation-custody.md) identified when a surviving actor can enable execution without another enforceable authority check. The owner retained Candidate C as a conditional release specification and assigned native qualification to Phase C. Evidence closure and authoritative acceptance remain open.

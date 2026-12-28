# Scanner accounts

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Use the [published scanner contract](../scanner-evidence-contract.md) for historical compatibility. The two independent accounts must each resolve to the actual population in [original inventory](original-inventory.md). An attributable sound agreeing positive can count once through dispute. A disputed zero gives no checked negative. Identical eligible repetitions count once and retain the integrity defect. The final predecessor and attribution rules below control any simpler sequence example. Keep acquisition and parent-first comparison independently visible.

- [Eligible material, interpretation and release](#eligible-material-interpretation-and-release)
- [Packed evidence and witness atoms](#packed-evidence-and-witness-atoms)
- [Position, end and account layouts](#position-end-and-account-layouts)
- [Predecessors, terminals and traversal](#predecessors-terminals-and-traversal)
- [Attribution, verification and numerical eligibility](#attribution-verification-and-numerical-eligibility)

## Eligible material, interpretation and release

### Scanner policy and input eligibility

Retain the historical reviewed detector identity as a compatibility reference.

| Item | Historical reference |
| --- | --- |
| Scanner | Gitleaks 8.30.1, reviewed stdlib build |
| Source | 83d9cd684c87d95d656c1458ef04895a7f1cbd8e |
| Executable size | 23,294,237 bytes |
| Executable SHA-256 | 09d435057df51b800201bc3bbe0820554b1cac3cd98162e9e02b20c8b441b5bd |
| Tool-set identity | 94d2e9e6197db42671391492c14cfe861ed0bacdcc3280163eab0d94afa16162 |
| Embedded rules | 222 |
| Rules SHA-256 | e163e53b9e7e8a8511e77271e2b323ed057759542a6d988258afe3a1fa329caf |
| Snapshot policy v3 | 6398b4419500365d9de53bef8f52ce88abb41cbb47f38f2961db7f3bdb47e249 |

Preserve the distinct historical runtime and history policy identities.

| Historical identity | SHA-256 |
| --- | --- |
| AWS snapshot runtime | 85c29590270900b74964ce6c213d4cb11b41e5043824752bc385b0e33eeb5b8f |
| Azure snapshot runtime | 1a7ef371c2fd76a2e213a1e868b0a5473c6fcafbe9669e2c05fb469ad137249d |
| AWS history policy | fd6216385e0145083316fff1caacea6f3666a821543abc1a90a7c8ad8ed763d5 |
| AWS history runtime | ee72882ba1de15cf687a1b94875d4f9565569f508ed71f56528ec982fc7eff44 |
| Azure history policy | c351e0e9ddd6b3c502dfb407e3d3225e93dfbc43fd5f76e7e3fa28fa4bef2a25 |
| Azure history runtime | be9c2200d9ffb0b9aa9aa64d54de9b759b196ca1f135350be8ee1c35c4a1a6e9 |

The replacement requires independently established runtime correspondence.

Historical invocation, shown as individual argument tokens in their order:

```text
/leader
dir
--config
../scanner.toml
--gitleaks-ignore-path
../absent
--ignore-gitleaks-allow
--redact=100
--no-banner
--exit-code=23
--max-decode-depth=5
--max-archive-depth=0
--max-target-megabytes=0
--no-color
--
<exact operand>
```

Working directory /inputs. The sole environment entry is GOMAXPROCS=1.

The configuration is exactly 27 bytes, consisting of [extend], LF, useDefault = true, LF.

Preserve pathname identity, supported regular modes, valid UTF-8 and absence of NUL.

For a zero-byte file require actual independently verified size and the applicable reviewed pathname treatment. A zero-byte.p12 or.pfx input, case-insensitively, is unsupported. A zero-length pathname is separately invalid.

Historical empty additions at the special suffixes retain their refusal treatment. An ordinary empty addition that supplies no added data does not acquire fictitious hunk bytes.

A non-empty skipped archive or excluded file cannot earn processing credit.

The distinction between collection and detector processing is supported by the pinned upstream file walker and detector accounting.

### Scanner witnesses and timing

Every released occurrence requires separate worker and host evidence.

Ordinary non-empty snapshot

Require the original held object, verified device, inode, mount and extent, effective process and thread attribution, original descriptor checks, contiguous positive reads beginning at offset zero, complete byte coverage and applicable EOF.

Non-empty historical hunk

Require exactly one positive read of the complete original hunk and the reviewed subsequent EOF evidence.

Two positive reads totalling the right byte count fail this witness.

This stricter historical condition is explicit in execution-runtime.ts.

Empty directory

Require:

- Verified original mounted directory.
- Empty initial inventory.
- Applicable enumeration.
- Exactly one. and one...
- Zero return at the correct enumeration EOF.
- Empty final inventory.
- Clean independently established zero-byte detector result.

Every history edge without added contributions receives its own directory witness.

Terminal observation

Require actual exec disposition, wait, exit or signal, both stream completions, effective first stop, independent leaf retirement and continuing original association.

The historical snapshot witness requirements remain relevant.

Timing

The historical history adapter uses an aggregate 120-second assignment deadline across the operand loop. Each individual exchange is additionally bounded by the earlier of that deadline and its individual 30-second limit.

The 120 seconds are not renewed at every operand.

The historical snapshot path does not establish an equivalent aggregate deadline in the same function.

The logical register retains the aggregate history restriction for the corresponding grouped scanner assignment, with the independently bounded per-position preparations and workload deadlines in [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame).

These bounds are analytical qualification choices.

### Worker interpretation and release collections

Release evidence

```text
ReleasePosition =
(
 ordinal:u16, occurrence:R, assignment:R,
 activation:R, heldOriginal:R,
 releaseRight:R, releaseDisposition:R
)
```

```text
ReleaseList =
(
 scope:R, expectedOrdinal:u16,
 positions:[ReleasePosition]13,
 issuer:R, originalOrder:R
)
```

```text
ReleaseCollection =
(
 scope:R, expectedCount:u16,
 lists:[R]13, arrivalOrder:R,
 observedCount:u16, state:u8
)
```

The maximum adverse raw shape is 13 lists of 13 positions, or 169 claims.

Each 26-byte position is an embedded member. An outer list is independently indexed. The raw collection's maximum position charge is 4,394 bytes before list headers, admission originals and reconciliation.

The authority domain remains at most twelve successful physical exercises.

Every valid position requires one exact matching actual exercise in the correct expected list. A duplicate list or position cannot create additional exercise authority.

Distinguish:

- An identical repeated claim.
- A conflicting claim.
- A misplaced original.
- Two separately observed physical exercises.
- A claim of an exercise for which no original exists.

Only the fourth establishes a second actual physical exercise. It requires containment, exposure recording and invalidation irrespective of the submitted counts.

Reviewed parser

Preserve the exact committed scanner parser.

The accepted output has empty stdout and at most 256 stderr bytes.

It has exactly two LF-terminated lines, with:

- A clock in the 12-hour form 1:00AM through 12:59PM.
- The exact informational detector prefixes.
- A canonical decimal processed count of at most six digits.
- The permitted parenthesised approximate size.
- The permitted numeric duration and ns, µs, ms or s suffix.
- The clean message or a positive decimal leak count of at most four digits.
- Exit zero for clean and 23 for positive.

No additional text, warning, unrecognised output or excess capture is permitted.

A parsed count above 256 is an invalid individual report. The excessive original remains evidence.

A count within 256 with an incorrect processed-byte count is an incomplete-processing observation.

### Deterministic private scanner reduction

This provision resolves the ambiguity in by separating attribution, positive evidence, processing completeness and the selected numerical subtotal.

Step 1 — Establish physical attribution

For every canonical position, independently establish eligibility, original occurrence identity, actual activation, held original, authorised exercise and applicable processing scope.

If the physical original is substituted or the exercise is absent, ambiguous or duplicated, the affected position receives no supported attribution.

An independently disproved physical attribution takes precedence over otherwise valid report content.

A separate missing host account submission does not, by itself, disprove independently established physical attribution.

Step 2 — Classify worker observations

Classify every actual observation without allowing its arrival to replace earlier evidence.

| Worker history | Supported treatment |
| --- | --- |
| Recognised clean, correct processing | Checked negative |
| Recognised positive, correct processing | Supported positive |
| Recognised positive, byte discrepancy | Attributable contested positive |
| Recognised negative, byte discrepancy | No supported zero |
| Invalid parser grammar or detector error | No supported count |
| Above 256 individually | No supported count from that report |
| No worker observation | No supported count |
| Repeated identical valid observation | Count once, integrity failure |
| Different valid observations for the same occurrence | Competing claims, disputed |
| Terminated stream | Preserve received prefix only |
| Missing intermediate row followed by actual later row | Preserve attributable later row separately |

An independently disputed assertion is never silently selected to obtain a favourable result.

Step 6 — Completion

Completion additionally requires:

- Exact accepted inventory and canonical order.
- Both complete account streams.
- Correct headers, position order, end values and independently derived totals.
- Exact release-collection shape.
- Every required processing and consumption witness.
- Matching native outcomes and stream observations.
- Applicable original retirement.
- No effective stop, outstanding material dispute, overflow or unresolved correction.

A positive complete scan fails scanner policy even when every coverage requirement is met.

### Generic scanner packages and public projection

The private reducer and actual evaluator consume related but separate original products.

The trusted worker package contains the actual detector interpretation and worker coverage. The host package contains the actual independent execution and consumption evidence.

Both carry the independently established producer relationship.

The precedence for constructing the restricted scanner packages is:

1. Confirmed prevention before any applicable release — no scanner package from that exercise.
2. Missing or unconfirmed indispensable original release or retirement — preserve uncertainty and prevent successful package interpretation.
3. Native failure, interruption, missing required native summary — actual execution-error report where a recognised report can be issued. Host failure or cancellation with incomplete execution.
4. Recognisable completed execution with invalid scanner collection, excessive individual count, cumulative count excess or malformed detector summary — tool-error with null findings and coverage.
5. Recognisable individual counts with incomplete detector processing — retain the applicable actual completed worker report and independently incomplete coverage, following the committed adapter.
6. Complete valid results — completed, contract violated on a positive count, otherwise satisfied.

The independent host coverage derives from its own evidence. Absence of host consumption cannot be repaired by a worker claim.

Where an aggregate worker or host package does not arrive, the existing evidence assessment applies to the actual absence. The private reducer does not synthesise the missing package.

A completed matching worker report with a host reporting incomplete execution retains recognised findings in the generic aggregate. A missing matching host suppresses those findings.

The actual adapter distinguishes incomplete detector counts from missing summaries and native failures. See gitleaks-execution.ts.

Surplus release list

| Original | Private count | Generic scanner projection | Consequence |
| --- | --- | --- | --- |
| Twelve complete clean positions | 0 | Passed | Conditional success |
| Same plus surplus empty list | 0 | Tool-error, findings unavailable | Refusal |
| Twelve positions with one finding | 1 | Contract violated, one finding | Refusal |
| Same plus surplus empty list | 1 | Tool-error, findings unavailable | Refusal |

The surplus list is a structural failure. It cannot erase independently attributable intact positions.

History coverage

The two sides independently calculate the four historical obligations.

- allRefs requires every original required named ref and complete applicable tip.
- testedCommit requires the independent tested commit.
- completeHistory requires every required commit, parent comparison, ordered occurrence and outgoing tip.
- rootPatches requires at least one applicable root and all applicable initial comparisons.

The logical register additionally requires the original displacement, event snapshot and proposal relationships.

A merge requires all original parent comparisons. A comparison requires every associated contribution.

The committed history coverage function supplies the inherited coverage semantics.

### Retained compatibility boundary

The adopted basis remains the written R4 profile and independently reviewed R5 reference, with the unchanged v1 evaluator.

The following distinction is essential.

- A private observation can retain a valid finding.
- An aggregate worker package can simultaneously be a tool error.
- A generic evaluator can suppress the package's findings.
- The final private judgement can refuse the entire attempt.

None of these results overwrites the others.

The historical pinned scanner reference remains Gitleaks 8.30.1 at source revision 83d9cd684c87d95d656c1458ef04895a7f1cbd8e. The selected executable, embedded rules, platform runtime and policy must retain their separate identities.

The pinned file walker skips empty files before ordinary fragment production. The PKCS #12 path rule depends on pathname evidence. The detector byte accounting cannot replace proof of every applicable rule and original consumption.

The historical snapshot record establishes the reviewed invocation and witness obligations.

### Position eligibility and witnesses

Preserve exact pathname, mode, original content, process, activation, assignment, held object and single-use release correspondence.

| Original | Required evidence |
| --- | --- |
| Non-empty snapshot | Correct held device, inode, mount and extent. Original descriptor and process attribution. Contiguous positive reads from zero through full extent and EOF |
| Non-empty history hunk | Exactly one positive original read covering the entire hunk and required subsequent EOF |
| Ordinary empty file | Verified exact size zero and supported pathname |
| .p12 or.pfx empty file | Refuse case-insensitively |
| Empty special-suffix historical addition | Refuse under the applicable historical rule |
| Empty ordinary historical addition | No invented positive hunk. Apply edge witness where no other addition exists |
| Genuine empty snapshot | Original empty directory, exactly one dot and dot-dot entry, zero enumeration return, initial and final empty inventory and clean zero-byte summary |
| Empty parent comparison | Separate independently established directory witness per edge |
| Skipped archive or excluded non-empty file | No processing completion |
| Substituted original | No supported attribution |
| Ambiguous or duplicated physical exercise | No affected numerical attribution, preserve actual exposure |

Two positive reads of five and five bytes over a ten-byte hunk fail the historical witness. The same two reads can satisfy the snapshot read requirement if all other original, offset, continuity and EOF conditions hold.

The historical distinction is explicit in the snapshot policy, eligibility and parser, runtime witness contract.

### Worker observations and parser

Retain the committed parser in the snapshot policy, eligibility and parser, runtime witness contract.

The deterministic parser expectations include

- Empty stdout.
- At most 256 stderr bytes.
- Exactly the two complete LF-terminated informational lines.
- A 12-hour timestamp with valid hour and minute.
- Canonical processed count of at most six decimal digits.
- Permitted approximate-size text.
- A permitted duration.
- Clean with exit zero or positive finding message with exit 23.
- Positive report count no greater than 256.

For a 27-byte original, the following is a synthetic accepted clean summary.

```text
1:00AM INF scanned ~27 bytes (27 bytes) in 1ms
1:00AM INF no leaks found
```

The final LF is required.

Changing the second line to the recognised warning form for two findings and the exit to 23 supplies a positive observation.

A processed count of 26 with a valid two-finding summary is an incomplete-processing observation with a supported positive claim when physical attribution is established.

A count of 257 is excessive individually.

An invalid required summary and an absent native summary are separately classified.

### Deterministic successor private reduction

For each position, establish physical attribution independently before considering numerical claims.

The substantive claim equivalence tuple is

original occurrence

actual exercise

authorised worker

applicable detector interpretation

finding count

processed-byte assertion

processing disposition

applicable exit interpretation

Arrival time, transport receipt identity and repeated copies alone do not create different substantive detector claims. Retain those original observations separately.

Position rule

| Valid attributable assertions for one actual exercise | Numerical contribution | Other consequence |
| --- | --- | --- |
| None | Unavailable | No processing credit |
| One exact clean assertion | 0 | Checked negative |
| One exact positive k | k | Supported positive |
| One positive k with processed-byte discrepancy | k | Contested positive, incomplete |
| One zero with processed-byte discrepancy | Unavailable | No checked zero |
| Identical repeated valid positive | k once | Duplicate integrity failure |
| Identical repeated valid zero | 0 once | Duplicate integrity failure |
| Equal positive counts, materially different processing | k once | Disputed positive, incomplete |
| Equal zero counts, materially different processing | Unavailable | Disputed negative, incomplete |
| Different valid counts | No unique contribution | Preserve all claims and disputes |
| Individually excessive count | No contribution from that assertion | Individual overflow |
| One valid and one independently invalid assertion | Apply the valid assertion only | Preserve invalid assertion and applicable integrity failure |
| Different actual physical exercises for one required release | No affected contribution | Containment and exposure accounting |

A materially different processing claim includes a different claimed processed byte count, incompatible processing disposition or applicable detector interpretation affecting processing.

An actual authorised correction is recorded independently against its original subject. It can remove credit or establish a contradiction. It cannot retrospectively create an earlier permission or physical exercise.

A later affirmation is redundant only if all substantive, authority, timing and obligation relationships remain unchanged.

Cumulative rule

Start with a numerical accumulator zero and no checked or supported positions.

Traverse the original canonical positions.

For each position

1. Retain every valid and invalid original claim.
2. Establish its independently attributable numerical contribution, if any.
3. Preserve its processing and physical-dispute flags.
4. If already frozen, classify the position without changing the accumulator.
5. Otherwise add the supported contribution once if the resulting sum is at most 256.
6. If the next addition would exceed 256, retain the preceding accumulator, set cumulative overflow and record the first affected position.
7. Continue retaining later original positions.

Diagnostic priority is

1. Frozen cumulative overflow.
2. Material disputed positive or incompatible valid numerical claims.
3. Supported positive.
4. Checked zero, requiring at least one supported checked negative, no counted positive and no material disputed positive.
5. Unavailable.

Every adverse fact remains independently observable, irrespective of the primary diagnostic.

Completion additionally requires complete inventory, both original account streams, correct positions and ends, exact release shape, independently complete processing and consumption, appropriate native terminal evidence, retirement and continuing eligibility.

Overflow, material dispute and unresolved correction prevent successful completion.

### Original eligibility and witnesses

The historical scanner version is Gitleaks 8.30.1 at the supplied pinned source revision.

The pinned file walker skips empty files before normal fragment production. The embedded configuration contains a pathname-dependent PKCS #12 rule. The project's empty special-suffix refusal is appropriately conservative, including names covered more broadly than the precise upstream expression.

The detector implementation accounts for fragment bytes before all subsequent semantic decisions. A numerical processed-byte agreement cannot establish every rule's applicability.

The independently expected witnesses are:

| Input | Required distinction |
| --- | --- |
| Non-empty snapshot | Original held identity, device, inode, mount, extent, process attribution, contiguous positive reads and EOF |
| Non-empty historical hunk | One positive original read covering the full hunk and the required EOF |
| Ordinary empty snapshot file | Verified zero size and eligible path |
| Empty applicable.p12 or.pfx | Refusal |
| Ordinary empty historical addition | No invented positive hunk. Preserve applicable empty-edge witness if no other addition exists |
| Empty snapshot | Original empty directory, dot and dot-dot exactly once, zero enumeration return, initial and final emptiness and clean zero-byte summary |
| Equal-tree or no-addition history edge | An independently established directory witness per edge |
| Skipped non-empty archive or excluded go.sum | Incomplete processing |
| Substituted original | No supported attribution for the substituted position |

Two positive reads of five bytes over a ten-byte historical hunk fail the single-positive-read condition. The equivalent snapshot history can satisfy its contiguous-read condition.

The frozen fixture implementation additionally imposes exact admitted fixture operands. The more general the shared model synthetic operands cannot be represented as historically executed by that adapter.

### Parser and producer precedence

The published parser requires empty stdout, at most 256 stderr bytes, exactly the two accepted LF-terminated lines, valid timestamps, permitted decimal and duration forms, and a matching exit interpretation.

The shared model 27-byte clean example is accepted by the parser grammar.

Preserve the difference between:

- A syntactically valid positive count of 2 with processed count 26 for a 27-byte original.
- A count of 257.
- A missing final LF.
- A wrong numeric exit for the otherwise valid summary.
- Empty stderr following an observed numeric exit.
- A native event which never supplied a parser callback.

These are not interchangeable failure originals.

Precise producer correction

src/adapters/execution-observation.ts  and 96–157, and src/adapters/gitleaks-execution.ts  establish the following.

1. A verified withdrawal with the applicable original retirement can return without a scanner delivery or host.
2. An unconfirmed release or retirement can prevent an issued aggregate pair altogether.
3. A successfully observed numeric exit with an empty stderr buffer still enters the parser. It produces a present tool-error interpretation.
4. A numeric exit inconsistent with the summary also produces tool-error.
5. A process disposition other than exited, or the applicable absence of a summary callback, contributes to execution failure.
6. An independently confirmed cancellation can take precedence before the parser callback. Cancellation before a later loop iteration can instead cause the loop to throw without issuing a pair.
7. For otherwise completed processing, aggregate parser failure or excessive counts yield a tool-error package.
8. Incomplete recognised processing may retain findings in a completed worker package with incomplete coverage.
9. Worker and host package producer IDs in the published loop derive from the same work, manifest and retained receipt relationship.

### Independent numerical reduction

The adopted direction distinguishes numerical contribution from processing credit.

| Attributable valid assertions concerning one authorised actual exercise | Numerical contribution | Other consequence |
| --- | --- | --- |
| One correct clean assertion | 0 | Checked negative |
| One correct positive k | k | Supported positive |
| One positive k, processing discrepancy | k | Contested, incomplete |
| Zero with processing discrepancy | Unavailable | No checked-zero credit |
| Identical valid assertions | One contribution | Duplicate integrity failure |
| Equal positive counts with material processing disagreement | k once | Preserve dispute, incomplete |
| Equal zero counts with material processing disagreement | Unavailable | Preserve dispute |
| Differing valid numerical counts | No unique contribution | Preserve incompatible claims |
| Excessive individual count | No contribution from that assertion | Individual overflow retained |
| One valid and one independently invalid assertion | Valid contribution only | Invalid assertion retained |
| Two actual exercises for one required release | No affected contribution | Containment and exposure accounting |

A valid numerical claim needs independently established attribution to the authorised actual exercise. A merely consistent asserted identity is insufficient.

An assessment of the remaining numerical positions continues after a gap or overflow where the actual observations remain independently available.

## Packed evidence and witness atoms

The 64-byte diff descriptor uses region-local references. Its ordered layout is response offset u32, response length u32, request ordinal u32, raw edge ordinal u16, delta ordinal u32, state u8, flags u8, response digest D, originating generation ordinal u16, subject ordinal u32, reason u16 and Z[4]. This totals 64 bytes. Original request material is separately retained.

A commit cell retains at most 63 distinct earlier parent commits. A maximum SHA-256 parent array occupies 2,081 bytes including its two-byte count. The remaining commit metadata must use compact table ordinals and separately retained original relationships.

Proposal stage observations, source checks and raw rejected members use the appropriate enclosing typed table or their charged original regions. They do not consume an independent ledger record for every table member.

Every table descriptor fixes member width, populated count, original generation, exact applicable namespace and canonical content digest. Zero unused cell bytes are mandatory.

The retained table geometry is an allocation contract. An over-width member must refuse before the relevant commitment.

Witness bank

```text
WitnessAtom =
(
 kind:u8, flags:u8, state:u8, reserved:u8,
 subject:r, process:r, thread:r, original:r,
 sequence:u64, clock:r, tick:u64,
 start:u64, requested:u64, result:i64, end:u64,
 device:u64, inode:u64, mount:u64,
 data:r, count:u32, reason:u16, Z[22]
)
```

Each atom occupies 128 bytes.

Kinds are process, thread, descriptor, file-entry, file-return, directory-entry, directory-return, EOF, mapping, restriction, wait, cancellation, limit and retirement.

Flag bits indicate entry, return, independently observed, original matched, completed, negative, disputed and terminal.

```text
WitnessSpan =
(
 assignment:R,
 bank:u16,
 first:u32,
 count:u32,
 generation:F,
 digest:D
)
```

The physical byte offset is:

```math
128(100,000b+i).
```

Require first + count ≤ 100,000 within the selected bank.

The atom's data field identifies an earlier raw observation descriptor. Its raw bytes occupy the separately protected 16 MiB assignment region. The descriptor identifies the actual observation offsets, lengths, collection method, original owner and generation.

A packed atom is not an indexed ledger record. A span cannot cross an assignment boundary.

Witness exhaustion prevents completion of the affected proof. An indispensable unretained observation locks the affected decision.

## Position, end and account layouts

### Scanner account layout

Retain [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) two independent accounts.

Each account occupies:

```math
384+272n+384.
```

Use the actual selected scanner position count `n`, zero through twelve.

Each account has the applicable original expectation, scope, inventory, producer constraint, activation, route, header and order mapping. Retain the eight references and eight corresponding identities in the logical register order.

Define the following account-specific state values in the observation-state domain.

| State | Interpretation |
| --- | --- |
| 0 | Established original |
| 1 | Denied |
| 2 | Unavailable |
| 3 | Pending |
| 4 | Failed |
| 5 | Incomplete |
| 6 | Rejected |
| 7 | Cancelled |
| 8 | Uncertain |
| 9 | Withdrawn |
| 10 | Superseded |
| 11 | Disputed |
| 12 | Closed |
| 13 | Committed |

The compact header or end is a representation of the actual earlier account or its separately established absence. The absence variant has no invented issuer, activation, issuance or terminal original.

For an absent account use the appropriate unavailable, prevented or uncertain observation disposition, the applicable expected count, zero actual count, absent first and last ordinals `ffff`, and zero for all absent references, identities and quantities. Its independent adverse original must resolve through the final reconciliation.

An existing empty collection is distinguished by its positive header, actual end, original identity and corresponding count.

Retain the logical register sixteen position references in order. Their targets are:

1. Tag 10 occurrence.
2. Tag 14 position identity.
3. Tag 17 logical assignment.
4. Tag 46 physical binding.
5. Tag 16 producer activation.
6. Tag 77 held original.
7. Tag 49 release right.
8. Tag 18 release disposition.
9. Tag 19 or 21 original report.
10. Tag 20 or 22 terminal.
11. Tag 27 admission.
12. Tag 28 delivery.
13. Tag 29 receipt.
14. Tag 85 parser or tag 87 consumption.
15. Tag 82 leaf retirement.
16. Tag 30 applicable correction.

Presence is determined by the actually reached disposition. Required missing links need an earlier absence observation. All achieved adverse links survive.

For role-specific flags:

- Worker positions own processing and numerical count assertions.
- Host positions own presentation, consumption and original-object witnesses.
- Shared position flags express independently established eligibility, original release, native completion, stream completion, retirement and order.
- No role may assert the other role's independent observation by copying its flag.

A missing count has `countAvailable=false` and a zero count field. An available checked zero has `countAvailable=true` and count zero. Preserve the separate count disposition.

When multiple observations concern a position, the compact position identifies the original canonical account occurrence and its complete ordered observation collection. The supplementary reconciliation contains the interpreted disposition. Do not select a later favourable duplicate as the primary original.

The supplementary 4,096-byte area retains:

- 256-byte reconciliation header.
- Twelve 128-byte paired rows.
- Eight 96-byte correction rows.
- Sixteen 64-byte adverse rows.
- Sixteen 32-byte reconciliation digests.

For a position with no eligible account submission, zero the absent delivery links. Keep the independent terminal and actual assignment relationships where established.

A surplus release list consumes separate original and adverse capacity. It cannot enlarge `n`.

### Original eligibility and consumption

Retain [scanner eligibility and interpretation](#eligible-material-interpretation-and-release), including the pinned detector, distinct runtime and policy identities, exact argument and environment contract and the absence of candidate-controlled scanner overrides.

The pinned upstream source skips empty files in the ordinary file walker. Its PKCS #12 rule depends on the pathname. Its detector byte accounting is distinct from complete processing evidence. [File walker](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/files.go#L85-L90) · [Path-dependent rule](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/config/gitleaks.toml#L2724-L2728) · [Detector accounting](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/detect.go#L276-L280).

The historical treatment remains:

| Original | Required positive evidence |
| --- | --- |
| Non-empty snapshot | Original object, exact extent, process and descriptor attribution, contiguous positive reads from offset zero, complete coverage and applicable EOF |
| Non-empty historical hunk | Exactly one positive read of the complete original hunk, followed by the required EOF |
| Ordinary empty file | Supported pathname and independently verified actual zero size |
| Empty `.p12` or `.pfx` | Refuse case-insensitively |
| Empty historical special-suffix addition | Refuse |
| Empty ordinary historical addition | No fabricated hunk. Require the separate edge witness where applicable. |
| Empty snapshot or comparison | Original empty mounted directory, initial and final emptiness, one dot and one dot-dot entry, zero enumeration return, clean zero-byte detector result |

Two positive five-byte reads over a ten-byte hunk fail the historical witness. They may satisfy the snapshot witness with the complete offset and original-object evidence.

The original [history execution restriction](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/execution-runtime.ts#L125-L139) remains material.

A skip or exclusion receives no processing credit.

### Release collections

Retain [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) release positions, lists and outer collection.

- One position occupies 26 bytes.
- Thirteen positions per list give a maximum 354-byte list.
- Thirteen lists give at most 169 original claims.
- The outer collection occupies at most 67 bytes.
- Maximum combined logical bodies are `13×354+67=4,669` bytes.

The outer collection refers to original indexed lists. Each position embedded in a list retains its actual assignment, activation, held original, right and release disposition.

The permitted successful exercise population remains twelve.

Distinguish:

1. An identical repeated claim.
2. A different claim about the same actual exercise.
3. A misplaced original.
4. An independently established additional physical exercise.
5. An unsupported assertion of an exercise.
6. A surplus empty list.

Only positive evidence of an additional physical exercise establishes another actual exercise. It independently requires containment and exposure treatment.

A surplus list can invalidate completion despite every required position having an individually valid original.

### Two independently attributable accounts

For every canonical occurrence retain separate worker and host obligations.

The worker must establish the actual parser input, interpretation, processed count, finding count, exit relationship and processing disposition.

The host must establish actual presentation, original-object consumption, execution, applicable native terminal, both streams, descendant accounting and leaf retirement.

An independently attributable numerical claim requires:

- The genuine required original occurrence.
- A unique actual authorised exercise.
- Original activation, assignment, held material and single-use release correspondence.
- An authorised worker and applicable interpretation.
- A valid individual numerical assertion.

A missing host submission does not by itself disprove physical attribution already established independently. Missing host consumption prevents complete coverage.

A submitted worker package cannot supply its own missing host evidence.

Preserve original account admissions and actual delivery order. An intermediate missing row followed by an actual later row differs from termination of the stream. In the latter case there is no later received assertion to count.

Reconcile headers, positional correspondence, checked totals, actual ends, full release collection, independent consumption and continued authority.

### Numerical reduction

Apply this rule separately to each canonical position before the cumulative reduction.

| Individually attributable claims | Numerical result | Independent consequence |
| --- | --- | --- |
| No valid assertion | Unavailable | Preserve every invalid or missing observation |
| Correct clean assertion | Checked zero | Requires correct applicable processing |
| Positive `k`, correct processing | `k` | Supported positive |
| Positive `k`, inaccurate processed count | `k` | Contested and incomplete |
| Zero with inaccurate processed count | Unavailable | No checked negative |
| Repeated identical valid assertion | Once | Duplicate integrity failure |
| Equal positive counts, materially different processing | Once | Disputed positive, incomplete |
| Equal zeros, materially different processing | Unavailable | Disputed negative |
| Different valid counts | No unique number | Preserve all competing claims |
| One valid claim and one independently invalid claim | Valid contribution only | Preserve invalidity and integrity failure |
| Individual count above 256 | No contribution from that assertion | Preserve individual overflow |
| Ambiguous or multiple actual exercises | No affected contribution | Preserve attribution failure and exposure |
| Proved original substitution | No affected contribution | Refuse affected coverage |

Use [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) substantive equality tuple. Add the selected processing-rule identity and actual release identity to the independently resolved original graph.

Distinct arrival time, delivery identity or repeated copies alone do not establish a different substantive detector claim.

A correction may withdraw or narrow credit. It cannot establish an earlier exercise or permission that did not exist.

Traverse each order separately, starting with zero and an independently recorded absence of checked positions. Historical acquisition order governs the consequential subtotal. The canonical traversal supplies the independent comparison.

For each valid numerical contribution:

- Add once if the total remains at most 256.
- At the first attempted excess, retain the preceding subtotal and the offending ordinal.
- Freeze subsequent additions.
- Continue classifying and retaining all later actual observations.

Diagnostic priority remains:

1. Frozen cumulative overflow.
2. Disputed positive or incompatible valid counts.
3. Supported positive.
4. Checked zero where at least one valid checked negative exists, no counted positive exists and no material disputed positive survives.
5. Unavailable.

A disputed zero supplies no checked-negative credit. A different independently valid checked zero may still be recorded elsewhere without repairing the disputed position.

A numerical classification cannot establish processing completeness or agreement between accounts.

### producer precedence

The [committed parser](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-snapshot.ts#L163-L233) and [actual operand loop](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-execution.ts#L268-L426) establish consequential distinctions.

Use this ordered producer schedule.

1. Proved withdrawal before applicable exercise can return without a worker or host package.
2. Unconfirmed indispensable release or retirement prevents completed package interpretation. Preserve L where the actual exercise or custody cannot be established.
3. Independently established cancellation before interpretation takes its actual cancellation route.
4. A failed native process or absence of the required parser callback supplies execution failure where the surviving issuer can issue the corresponding product.
5. A completed numeric exit with empty stderr enters the parser. It produces a present invalid interpretation.
6. A present invalid grammar, inconsistent exit, excessive individual count, cumulative overflow or applicable collection defect produces tool error where native completion was independently established.
7. Recognised incomplete processing may retain accepted findings and incomplete coverage.
8. Complete recognised processing produces satisfied or violated contract as appropriate.
9. A later contradiction preserves an already issued package and independently changes its applicability.

Cancellation before a later loop iteration can prevent the loop from issuing any pair. A later cancelled host cannot silently be substituted for an earlier completed original.

The host calculates its actual coverage independently. Preserve the [history coverage rules](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-history.ts#L85-L127) separately for detector and host observations.

For the successor, additionally require displaced-root and outgoing-operation reconciliation.

### Timing

Retain [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) analytical deadlines and [Attribution, verification and numerical eligibility](scanner-accounts.md#attribution-verification-and-numerical-eligibility).

For the historical operand loop:

```math
d_i=\min(s+120,\ e_i+30,\ \text{other applicable expiries}).
```

For group start zero:

| Exchange opening | Applicable boundary |
| --- | --- |
| 0 s | 30 s |
| 85 s | 115 s |
| 95 s | 120 s |
| 119 s | 120 s |
| 120 s | Already expired |

An observation exactly at the applicable deadline is late.

The two-second payload and eight-second local observation limits are separately intersected with the applicable original authorities.

Do not silently renew the history deadline for each operand or transfer it to the historical snapshot loop.

### Account presence and adverse originals

Retain [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) account geometry and [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) state values.

Use separate manifest observations for header, every required position and end. Each manifest observation has:

`role:u8, part:u8, expectedOrdinal:?u16, original:r, absenceOrFailure:r, orderedObservations:R, state:u8, observed:T`

Part 1 header, 2 position, 3 end.

Each applicable part must resolve through either a genuine original or independently established absence, interruption or uncertainty. The ordered observation collection contains all actual claims, deliveries, rejection observations, corrections and reassessments concerning that part.

This collection is retained in the earlier scanner reconciliation original. It is not squeezed into one of the sixteen existing position references.

### Header

| State | Population |
| --- | --- |
| Established | Exact original header, actual producer, applicable references and issuance, actual count and ordinals |
| Denied or unavailable | Corresponding absence observation, no invented issuer or header |
| Prevented | State 2 unavailable with independently typed prevention original |
| Pending | State 3, no completed evaluation credit |
| Failed or incomplete | State 4 or 5 with actual preserved earlier header where issued |
| Uncertain | State 8, L where indispensable |
| Rejected or disputed | State 6 or 11, preserve actual offered header and its failed interpretation |

An absent header has expected count equal to the selected `n`, actual zero, first and last `ffff`, all eight original-header references and corresponding D values zero, observed quantities zero, issuance and generation zero. Expected bytes remain the separately known expected amount. The adverse observation resolves through reconciliation.

A genuinely issued empty header uses its actual references, issuance and generation, actual count zero and `ffff` endpoints.

### Position

A selected position occupies its 272-byte cell even when evidence is missing. An unselected position occupies no position and its directory entry is zero.

Retain [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) sixteen reference meanings.

| Actual history | Required position treatment |
| --- | --- |
| Selected position without assignment | References 1–2 present, assignment slot `ffff`, no assignment or later positive references |
| Issued assignment, no physical binding | References 1–3, actual slot and any independent achieved adverse observation |
| Physical binding, no release | Achieved references through 7, with actual prevention or uncertainty in 8 where observed |
| Report never issued, native terminal survives | Reference 9 zero, 10 present, retain actual 14–15 where established |
| Report issued, delivery absent | 9 present, actual 11 where admitted, absent delivery and receipt links unless observed |
| Actual delivery, rejected authentication | Preserve 9–13 as their actual originals, state 6, no accepted processing credit |
| Report missing after indispensable custody loss | Preserve surviving relationships, state 8, L |
| Multiple actual claims | Primary is the earliest actual canonical claim, every additional claim in ordered reconciliation |
| No valid count | Count zero, count-available flag clear, count disposition unavailable |
| Independently checked zero | Count zero, count-available flag set, checked-zero disposition |

Each reference is populated exactly where its actual original exists. Later original references do not require a fictitious missing report.

Actual receipt ordinal is `ffff` in the absence of an actual received occurrence. Missing assignment slot is `ffff`. Native value is zero with native-complete clear when no corresponding completed native value exists. An actual zero exit retains native-complete.

Use the sixteen [position flag bits](#position-end-and-account-layouts). Worker-only processing and numerical flags are clear in the host account. Host-only presentation, consumption and EOF flags are clear in the worker account. Applicable common eligibility, release, native completion, streams, retirement and order are independently verified for each role.

No favourable flag is inferred from an opposite-role observation.

### End

An absent end has its own state and independent original. Preserve expected count, observed count established independently from the actual positions, credited and disputed quantities established by reconciliation, with no invented end issuer.

Its `original end` reference and account identity are absent. An existing header, independently verified terminal collection or other achieved relationship remains present. There are no first and last fields in this record.

A wholly absent account has expected `n`, observed zero, credited zero, disputed zero, no end issuer and the applicable adverse diagnostic. An actual disputed original end retains its original counts, contradiction and independently reconstructed effective counts separately.

### Supplementary reconciliation

Retain the 4,096-byte layout of [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions).

For the paired-row `diagnostics` reference require the position's complete ordered part-observation collection, including both roles, adverse deliveries and additional submissions. The final reconciliation D binds that complete collection, its interpreted primary and every applicable correction.

Position flags and counts must agree with the earlier applicable collection. A late favourable duplicate cannot replace the primary or erase a dispute.

Sixteen adverse summary rows can represent sixteen observations. Further adverse facts require independently funded earlier collection capacity. Where no such capacity exists, preserve the first missing indispensable obligation and withhold completeness.

### Claim classification precedes numerical reduction

Preserve [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) and [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release).

The historical review recorded the pinned upstream [empty-file walker](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/files.go#L75-L103), [pathname-dependent rule](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/config/gitleaks.toml#L2724-L2729) and [detector byte accounting](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/detect.go#L268-L289).

The [published parser](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-snapshot.ts#L163-L233), [operand loop](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-execution.ts#L268-L426), [history witness](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/execution-runtime.ts#L125-L139) and [independent history coverage calculation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-history.ts#L85-L127) govern their existing domains.

### Required claim original

For each assertion independently retain:

`occurrenceD, assignmentD, activationD, heldOriginalD, releaseD, workerD, interpretationD, processingRuleD, captureD, parserObservationD, claimedCount:?u16, claimedBytes:?u64, processing:u8, exitInterpretation:u8, claimF, observed:T`

The original capture, parser and issuance observations are separate antecedents. Preserve an assertion exceeding a local scalar range through its actual rejected raw original without narrowing.

For a stipulated adversarial numerical comparison, allow an independently attributable assertion original in place of an allegedly parser-derived assertion. Its variant must explicitly identify that it is an original assertion whose numerical eligibility has been independently established under the synthetic premise. It confers no claim of actual parser reachability.

An actual deterministic parser operating on the same immutable capture, with the same interpretation and expected extent, cannot produce two different genuine parsed-byte counts. A history asserting that it did is contradictory.

### Eligibility order

1. Establish the exact required occurrence and authority.
2. Establish the physical presentation, held original and unique actual authorised exercise.
3. Establish the worker's original attribution and interpretation.
4. Establish the actual assertion or parser-derived result.
5. Verify applicable grammar, exit relationship and individual count bound.
6. Determine numerical eligibility.
7. Determine processing eligibility separately.
8. Independently determine host consumption, terminal, stream, retirement and coverage.
9. Only then apply numerical reconciliation.

An unsupported count, substituted original, ambiguous physical exercise or actual duplicate exercise has no applicable numerical contribution. A missing host submission does not remove independently established physical attribution. It prevents the missing host contribution from receiving coverage credit.

Two positive five-byte reads may satisfy an otherwise complete ten-byte snapshot witness. They fail the specified historical single-read hunk witness.

An ordinary verified empty file, empty directory and empty special-suffix addition remain three distinct cases. Preserve the special-suffix refusals.

### Numerical order and corrections

Retain the position rule of [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) and [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts).

The equivalence tuple includes the actual occurrence, exercise, authorised worker, interpretation, processing rule, finding count, claimed processed bytes, processing disposition and applicable exit interpretation.

Distinct delivery, assertion or arrival identities alone do not create another numerical contribution.

Keep historical acquisition order for consequential compatibility. Calculate the canonical parent-first comparison independently on the same original population. Changing consequential order needs separate approval.

### Ordering discriminator

Use a child with a valid 255 and its parent with a valid 2, acquired child first.

| Order | First contribution | First excess ordinal | Retained subtotal |
| --- | --- | --- | --- |
| Acquisition | 255 | 1 | 255 |
| Canonical parent-first | 2 | 1 | 2 |

Both preserve the other actual positive and the attempted total 257.

This is a deliberate proposed successor distinction. It requires protected comparison before any historical equivalence claim.

### Correction subject and cost

A correction right identifies exactly one of:

1. Individual claim original.
2. Common physical release attribution.
3. Processing observation.
4. Host consumption observation.
5. Actual delivery.
6. Other eligible [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) authority or lifecycle original.

One applicable correction transmission consumes one of eight global correction positions, ten principal transfer fields and all applicable supporting evidence and four correction auxiliaries. It carries its immutable replacement original and earlier right. It admits one D until independently receipted. A control-only correction consumes no data E or S.

| Correction | Original subject | Additional transfers | Effective numerical result |
| --- | --- | --- | --- |
| Withdraw only the inaccurate claim | Individual assertion | 1 | Other valid 2 survives, freeze 255 |
| Withdraw only the accurate claim | Individual assertion | 1 | Attributable contested 2 survives, freeze 255 |
| Withdraw both assertions independently | Two eligible assertion originals | 2 | Effective subtotal 256 |
| Disprove common physical attribution | Earlier common release | 1 | Effective subtotal 256 |
| Affirm numerical 2 while adding processing defect | Processing observation | 1 | Freeze 255 |
| Disclose the same defect after correction closure | Retrospective original | 0 corrections | Same applicable reconstruction, no renewed correction right |

A common-release correction affects all dependent claims only when its original subject actually established that common relationship. A convenient broad correction label cannot discharge unrelated claims.

The complete original reduction survives. Reconstructed 256 does not cure the earlier exercise or authorise another consequential evaluation.

### Producer and timing distinctions

Retain [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) ordered producer precedence.

A numerical assertion, a worker package and an accepted generic report are separate originals. Public count cannot be inferred from private arithmetic.

For the successor history group, establish its start at the independently observed entry to the first authorised history-operand activity, before the first operand reservation or material admission. Intersect that time with any earlier applicable history-assignment admission.

The deadline is the earlier of the group start plus 120 seconds, each exchange opening plus 30 seconds, and all applicable earlier expiries.

Retain the strict equality refusal and the separate two-second payload and eight-second local observation boundaries. Do not transfer the history-group lifetime to the historical snapshot loop.

The release-list maxima remain 26 bytes per position, 354 per list, 67 for the outer collection and 4,669 for the maximum combined bodies. The 169 adverse raw claims convey at most twelve permitted successful exercise obligations.

## Predecessors, terminals and traversal

### Accounts with missing or contradictory predecessors

Retain the [fixed geometry](judgement-and-publication.md#decision-components-lifecycle-and-dispositions), [sixteen position references](#scanner-account-layout) and [separate part observations](#account-presence-and-adverse-originals).

Use the following explicit account-original variants.

| Part | Positive original | Adverse original |
| --- | --- | --- |
| Header | Genuine tag 55 with actual issuer and order | Protected absence, rejected offer or interruption, without invented header |
| Position | Genuine original report, terminal and achieved delivery relationships | Every actual achieved relationship plus independently established absent or adverse parts |
| End | Genuine tag 56 following its actual earlier header | Original adverse transmission or independently established absence, without a fictitious positive header |

An end claiming a missing header is preserved through the actual raw original, adverse observation, attempted admission and any independently observed receipt. Its tag-56 success relationship is absent.

Use a part-observation record under tag 105 with [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) ordered fields, extended by `claimedPredecessor:r` and `effectivePredecessor:r`.

The first identifies an actually supplied earlier relationship where resolvable. The second identifies its independently verified applicable relationship. Neither reference is fabricated to accommodate a disputed transmission.

A wholly absent account has:

- Expected count `n`.
- Actual count zero.
- Absent first and last ordinals `ffff`.
- Zero original-header references and associated digests.
- No actual header or end issuance.
- Independently established absence or uncertainty.
- Expected quantities preserved where independently known.
- Actual delivery and terminal originals retained wherever independently established.

A genuine issued empty account has an actual header, actual end and genuine issuer. It remains distinct from a missing account.

A selected missing position retains its 272-byte cell and its actual achieved references. A missing count has zero scalar amount and count-available clear. A verified checked zero has count-available set. A missing receipt or assignment ordinal uses `ffff`.

For multiple claims, retain the earliest actual canonical account occurrence as the primary. Preserve every further claim in independent reconciliation order. A later favourable duplicate cannot replace an earlier adverse original.

Where several adverse account states apply simultaneously select the compact state by:

1. Disputed.
2. Uncertain.
3. Rejected.
4. Cancelled.
5. Failed.
6. Incomplete.
7. Withdrawn or superseded according to actual earlier authority effect.
8. Denied.
9. Unavailable.
10. Pending.
11. Established or closed as applicable.

A disputed earlier effect still triggers L where the indispensable underlying relationship cannot be established.

### Numerical evidence and the two orders

**Qualify [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts).**

Retain [original-object requirements](#position-end-and-account-layouts) and the [ordered eligibility checks](#eligibility-order).

Numerical eligibility requires the individual original occurrence, unique actual authorised exercise, held original, genuine worker attribution, applicable interpretation, individually valid count and independent physical attribution.

A synthetic assertion original may expressly stipulate the numerical claim. This does not establish actual parser reachability.

Keep these distinct:

- Exercise approval.
- Actual irreversible release.
- Original presentation.
- Worker processing assertion.
- Independent host consumption.
- Individual numerical validity.
- Generic package issue.
- Generic acceptance and findings.
- Complete processing and coverage.

Retain [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) and [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) position rules, including the owner-approved conditional disputed-positive contribution once.

A valid positive with an inaccurate processed-byte claim can contribute numerically under the approved distinction. It remains incomplete for processing.

Conflicting valid numerical amounts have no unique contribution. Disputed zeros provide no checked negative. A genuinely distinct valid checked zero elsewhere remains independently identifiable.

Freeze cumulative additions at the first attempted sum exceeding 256. Continue classifying every subsequent position.

### Correction

Retain [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) individually scoped corrections. A correction may remove or narrow applicable credit and establish a contradiction. It cannot create an earlier exercise, scanner observation or missing claim.

One original right can address one selected original subject. Use a common physical attribution correction only when the earlier original actually establishes that common dependency.

Each admitted control correction consumes ten principal positions and four auxiliaries. It creates one D until independently validated. It creates no data E or S.

Preserve both original and reconstructed numerical results. A corrected total of 256 cannot cure an earlier unsupported aggregate or material processing dispute.

### Producer limits

Use the [independent accounts](#two-independently-attributable-accounts) and [adverse originals](#account-presence-and-adverse-originals).

A numeric completed process with empty stderr reaches the parser and produces a present invalid interpretation. An independently established native failure or missing required callback can produce execution error. Missing indispensable release or retirement evidence cannot be replaced by a convenient parser result.

The distinction is supported by the [snapshot parser](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-snapshot.ts#L163-L233), [operand loop](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-execution.ts#L268-L426) and [history witness](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/execution-runtime.ts#L125-L139).

The pinned [Gitleaks file walker](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/files.go#L75-L103) and [detector accounting](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/detect.go#L268-L289) also confirm the need to distinguish the original exercise and processor interpretation from a detector byte quantity.

All existing scanner restrictions, including the treatment of special zero-length suffixes and the single-positive-read historical hunk requirement, remain in force.

### Compatible numerical and generic originals

The independent scanner identity must bind one exact protected inventory, ordered mapping, actual earlier contribution population, policy and mode.

Keep the following distinct original populations, with explicit earlier relationships:

| Population | Authority |
| --- | --- |
| Required occurrences and original mapping | Independent inventory authority |
| Actual exercised releases and held originals | Release controller and independent observer |
| Worker assertions and parser products | Actual worker and applicable interpretation authority |
| Independent consumption, execution and retirement | Host and recovery observers |
| Generic worker and host packages | Their respective authorised issuers |
| Material corrections | Earlier designated original-subject authority |
| Numerical reconstruction | Protected reconciliation authority |

An original numerical assertion variant is permitted for analytical comparisons. It cannot claim actual parser production.

Preserve individual numerical eligibility before cumulative reduction. An individually invalid number cannot cause cumulative overflow. A disputed positive contributes once only when individually valid and attributable. A disputed zero cannot supply a checked negative.

Each effective withdrawal requires its own earlier immutable right, genuine proposal, actual admission, delivery, validated receipt, independent substantive verification and observed effect. Admission consumes the right. A missing validated receipt leaves D outstanding. A valid receipt without established substantive effect cannot remove the original claim.

Preserve eight global correction opportunities, one per original subject, no chaining and the earliest applicable correction cutoff. The attempt-origin-plus-930-seconds limit, applicable thirty-second intervals and earlier effective closure or expiry all continue to apply.

Reconstruct the effective numerical interpretation from the surviving eligible claims. Preserve the original reduction, actual generic result and every independent history of the discrepancy.

Retain [Directory obligations and adverse coordinates](original-inventory.md#directory-obligations-and-adverse-coordinates) coordinate conversion and independently authenticated earlier table opening, generation, member kind and populated ordinal.

For each role independently, retain the header, every selected position and end as separate [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) part observations extended by [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal) claimed and effective predecessor references.

Maintain five distinct populations.

| Population | Worker | Host | Required predecessor |
| --- | --- | --- | --- |
| Observed positions | Actual attributable worker position claim | Actual attributable host position claim | Independently established selected occurrence and actual role-specific original. Header unnecessary for observation. |
| Individually numerically eligible | Eligible worker assertion under [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal) | Inapplicable | Actual original, assignment, held material, presentation, unique authorised exercise, worker attribution and permitted interpretation. |
| Credited account positions | Authenticated canonical worker position with applicable verified processing and terminal relationships | Authenticated canonical host position with applicable presentation, original-object consumption, execution, streams and retirement | Genuine applicable header, authenticated ordering, actual required predecessors, original delivery and validated receipt. |
| Disputed positions | Material competing worker claims or relationships | Material competing host claims or relationships | Independently identified selected position and actual conflicting originals. Successful predecessor unnecessary. |
| Terminal-only positions | Actual worker terminal without a report | Actual host terminal without a report | Actual assignment and independently established terminal. No invented report. |

Count distinct selected ordinals in each population. Keep the complete ordered claim population separately. Terminal-only membership excludes observed report membership for the same role at that boundary.

A first account position requires the actual header and the established first position in its selected order for authenticated membership. For a later position verify its selected ordinal, the independently established earlier order and every actually required predecessor. Preserve any intervening absent or adverse part explicitly. An independently authenticated position following a gap cannot discharge the gap. A mandatory predecessor that never existed cannot be supplied by a later position.

For each position retain the earliest actual canonical occurrence as primary, even when adverse. A rejected body with no resolvable selected position stays in the unmatched adverse collection. Every later duplicate retains its own issuance, observation, admission, delivery and receipt where achieved. A favourable duplicate cannot replace the primary.

Assess numerical eligibility across the retained genuine assertions separately. Preserve the [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal) and the disputed-count rule reductions. An attributable agreed positive can survive processing disagreement. Different eligible amounts have no unique contribution. A disputed zero cannot establish a checked negative. An independently invalid assertion cannot erase another sound positive.

The compact fields have these meanings.

- An absent header retains expected `n`, actual zero, first and last `ffff`, zero original-header references, associated identities, issuance and generation. Preserve independently known expected bytes.
- Each selected position retains its 272-byte cell. Missing report reference 9 is zero. A genuine terminal can populate reference 10 using [Logical record register](catalogue.md#logical-record-register) assignment and nullable report amendment. Achievement of later relationships does not manufacture missing earlier ones.
- The end carries expected `n`, distinct observed positions, credited account positions and distinct disputed positions. The independently effective quantities remain recoverable separately from any contradictory supplied end.
- The supplementary worker and host counts use their observed-position populations. Attributable and complete quantities follow their separate reconciliation rules.
- An end claiming a missing predecessor survives as a raw adverse original. No successful tag 56, successful account identity or fabricated issuer follows.
- Genuine empty issuance requires an actual header and end. It remains distinguishable from complete absence.

### Account credit through missing or duplicate predecessors

### Header and terminal precedence

Retain five independent populations per role.

1. Observed report positions.
2. Individually numerically eligible worker positions.
3. Positively credited account positions.
4. Disputed positions.
5. Terminal-only positions.

The host has no worker numerical population.

For each selected role, fix an independently established header, ordered position population and end. Preserve actual supplied predecessor claims separately from the independently established predecessor relationships.

A positive position requires:

- Its actual selected ordinal and applicable original.
- A genuine authenticated header for that role, generation and scope.
- The complete successful ordered predecessor chain through that position.
- Its own applicable report, terminal, exercise, delivery and validated receipt evidence.
- The independently applicable processing or host observations.

A position following a gap cannot obtain positive account credit through its own independent authentication alone.

The earliest identifiable actual canonical occurrence remains primary, including an adverse occurrence. A matching retransmission is a distinct delivery history. A second actual report is a distinct original claim. Neither can replace a missing or adverse primary or silently restore a disputed predecessor.

A genuine adverse observation of a gap can satisfy the obligation to record the gap. It cannot become a successful predecessor.

Where independently established original order itself is disputed, retain the competing claims and refuse positive chain membership. A convenient display order cannot establish a primary original.

Maintain the compact absent-header fields, `ffff` sentinels, 272-byte selected cells, separately supported terminal references and actual end observations from [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts). A genuine issued empty account still requires its original header and end.

**Smallest useful distinction.** Consider a three-position account with a missing position zero, a genuine attributable positive at position one and a genuine terminal at position two.

- The position-one claim can retain individual attribution and numerical eligibility.
- Its positive account credit is zero.
- Its positive successor cannot satisfy the missing chain.
- The terminal at position two remains independently recoverable.
- A later duplicate of position zero cannot retrospectively repair the earlier chain.
- A separately sound opposite-role account survives.

The missing-header, one-position example retains the closure rules expected count one, actual header count zero, observed one, individually eligible one, credited zero and terminal-only zero. If the actual report is missing but the terminal survives, observed becomes zero and terminal-only one.

**Numerical interpretation.** Preserve [material eligibility](#eligible-material-interpretation-and-release), [independent accounts](#position-end-and-account-layouts), [numerical order](#numerical-order-and-corrections), [predecessors](#predecessors-terminals-and-traversal) and the disputed-count rule.

An eligible positive requires the original obligation, actually authorised unique exercise, held presentation, attributable worker, authorised interpretation, valid assertion or parser result, individual range and applicable exit relationship. A material processing disagreement can preserve an agreed positive once while blocking completeness.

Different eligible amounts have no unique contribution. An independently invalid assertion cannot erase a separately sound one. An ambiguous or repeated physical exercise defeats attribution.

A checked negative requires a supported exact clean assertion with correct applicable processing. A disputed zero supplies no checked negative. Identical valid repeated clean assertions can retain zero once alongside the duplicate integrity failure. A sound checked zero elsewhere remains independently identifiable.

Retain the original numerical reduction, independent reconstruction and first attempted cumulative excess beyond 256. Freeze additions there and continue classifying the remaining originals. Numerical support cannot supply missing independent consumption or coverage.

The sixteen further claim groups and sixteen gap or reassessment groups belong to C22. A seventeenth necessary independent group of either class is unsupported.

These distinctions agree with the published [scanner attribution requirements](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-evidence-contract.md#attribution-coverage-and-success) and [limits of the synthetic reconciliation model](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-reconciliation.md#remaining-evidence).

**Disposition.** Positive predecessor membership is deterministic. Independent private diagnostic support survives where its own earlier conditions hold. Public quantities and complete coverage retain their separate requirements.

### Account predecessors and numerical eligibility

Apply the [missing and duplicate predecessor rules](#account-credit-through-missing-or-duplicate-predecessors) separately to attribution, numerical eligibility and chain credit.

A genuine later report following an absent position can retain individual attribution and numerical eligibility. It cannot supply successful account membership through that gap. The opposite role retains its independently established evidence.

For the missing-header example the recorded values are expected one, actual header count zero, observed one, individually eligible one, credited zero and terminal-only zero. Removing the report while retaining its genuine terminal changes observed to zero and terminal-only to one.

**Minimum clarification on duplicates.** Count each selected position at most once. An independently authenticated earliest primary remains the primary. A matching later retransmission adds delivery history and the applicable integrity failure, without adding credit or replacing the predecessor. A material dispute affecting that predecessor prevents positive dependent chain credit. Preserve the historical credit and independent effective reconstruction separately.

Keep [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) and the disputed-count rule's numerical rules. In particular, a disputed zero supplies no checked negative, identical valid repeated clean assertions can preserve zero once, and a separately sound positive can survive incomplete processing without obtaining coverage.

The [scanner contract](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-evidence-contract.md#attribution-coverage-and-success) and [published reconciliation limitations](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-reconciliation.md#remaining-evidence) support these distinctions.

## Attribution, verification and numerical eligibility

### Inventory and original-object evidence

Retain one independently protected inventory and one required selected position.

The empty candidate does not create a zero-obligation scanner.

Use [Directory obligations and adverse coordinates](original-inventory.md#directory-obligations-and-adverse-coordinates) earlier kind-17 directory-obligation cell:

- Snapshot variant.
- Raw edge sentinel `ffff`.
- Original source manifest.
- Independent empty-membership observation.
- Applicable projection, policy authority and custody.
- Mode `040000`.
- Path `.`.
- Directory-EOF witness kind 3.
- Zero fragment and start line.
- Original source relationship and dedicated empty-directory content identity.

The 96-byte original comes before the kind-10 contribution. The latter retains its 211-byte logical body in a 384-byte cell. The kind-10 physical allocation remains 64 cells.

The earlier empty directory is a source obligation. The actual independently held mounted directory is a separate object.

Require the six ordered witness atoms and the actual original observation.

1. Process and held-directory association.
2. Descriptor and original-object verification.
3. Actual enumeration entry.
4. Enumeration return containing dot and dot-dot exactly once each.
5. Subsequent zero-return EOF on that original directory.
6. Independently verified final empty membership.

Also require the independently established initial empty membership, actual authenticated execution, native status, effective limits and protected stream originals.

These requirements follow the [published original-object witness](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/gitleaks-snapshot.md#input-and-consumption-evidence).

### Account and claim allocation

The worker and host each have separate original header, position, terminal and end groups. Every account part also has the actual [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) observation and its claimed and independently established predecessor under [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal).

Use the sixteen-role [receipt assessment order](delivery.md#later-observation-and-original-receipt-histories) in each C22 claim and gap F group. Replace admission and receipt meanings by the original account subject, exercise, delivery, claim, processing assessment and numerical disposition as applicable. Keep sixteen groups for claims and sixteen more for gaps, predecessor evidence, absence and reassessment in discovery order.

An actual disjoint transmission additionally requires funded transport evidence.

Retain the compact 272-byte position cells, 1,040-byte accounts at one occurrence and 4,096-byte supplementary reconciliation.

For each role preserve distinct selected-ordinal populations:

1. Observed.
2. Individually numerically eligible, worker only.
3. Positively credited.
4. Disputed.
5. Terminal only.

The actual supplied count remains its own original. The effective reconstruction has an independently established count.

### Earliest primary, retransmission and duplicate rule

Order candidate primary occurrences by the independently established original occurrence order. Select the first genuine, attributable canonical primary for that selected position, including an adverse original.

If no authenticated order can establish a unique earliest primary, retain the competing originals and refuse positive dependent membership.

A subsequent matching retransmission:

- Has a new receipt and delivery history where those acts occurred.
- Retains the same original assertion identity only where independently established.
- Cannot replace the primary.
- Adds no account or numerical count.
- Preserves its applicable duplicate or delivery-integrity failure.

A second independently issued claim is a distinct original, even when semantically identical.

An otherwise authenticated earliest primary retains its established position through a redundant duplicate. A material contradiction affecting that primary invalidates the effective dependent chain. Preserve both the original historical credit and subsequent loss of effective credit.

Successful account position `i` requires the genuine applicable header, selected ordinal, entire authenticated successful predecessor chain, original applicable report and terminal, authorised exercise, verified delivery, matching receipt and applicable independent processing or host proof.

A report after a gap may retain individual numerical eligibility. It cannot establish successful predecessor continuity through that gap.

An adverse header or gap observation establishes the failure. It cannot act as a positive predecessor.

The missing-header one-position worker discriminator remains expected one, header actual zero, observed one, eligible one, credited zero and terminal-only zero. Removing the report while preserving the genuine terminal changes observed to zero and terminal-only to one.

An independently sound host account remains independently sound.

### Numerical interpretation

Retain [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release), [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts), [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal) and the disputed-count rule.

A private numerical contribution needs a genuine applicable original position, unique authorised release, actual held presentation, attributable worker assertion, authorised interpretation, individual range and applicable exit relationship.

- An independently sound positive can survive material processing disagreement once.
- Distinct eligible amounts yield no unique contribution.
- An independently invalid assertion cannot remove another independently sound assertion.
- A disputed zero supplies no checked negative.
- Identical eligible clean repetitions can retain zero once alongside the duplicate integrity failure.
- An ambiguous or repeated physical exercise defeats affected attribution.
- Cumulative reduction freezes at the first attempted excess beyond 256. Continue assessing the remaining original claims.

No count implies processing, coverage, actual execution or public eligibility.

The [public scanner contract](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-evidence-contract.md#attribution-coverage-and-success) and [reconciliation limitations](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-reconciliation.md#remaining-evidence) remain controlling.

### Capture and authoritative parsing

Capture starts under independently protected limits before release.

Require actual cumulative counts, individual and combined limit observations, retained bytes, both EOFs, actual exec and wait, cancellation and first-stop observations.

The worked witness has zero stdout and a valid 65-byte stderr interpretation of zero scanned bytes and no leaks.

The parser must independently receive the complete original protected bytes after native completion and original leaf retirement. Empty stdout has a genuine original and transfer closure.

Retain the [bounded scanner summary grammar and exit relationship](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-snapshot.ts#L166-L198). A summary mismatch, missing callback, incomplete coverage or unsupported limit must retain its original outcome.

A second successful interpretation cannot replace an interrupted authoritative parser transfer.

Where the genuine positive product is unavailable, use the earlier independently established adverse original and prohibit an invented positive tag.

Use C16 subjects 48–53 for the six independent ordered part-observation collections, in worker header, worker position, worker end, host header, host position, host end order. Use subjects 54–59 for their corresponding tag-105 observations.

The ordered body of each part observation is

`role:u8, part:u8, expectedOrdinal:?u16, original:r, absenceOrFailure:r, orderedObservations:R, state:u8, observed:T, claimedPredecessor:r, effectivePredecessor:r`.

Role 1 is worker and 2 host. Part 1 is header, 2 position, 3 end.

Only position parts have an expected ordinal. The one selected position has ordinal zero.

The header has absent predecessors. The first position's effective successful predecessor is its own role's authentic header. An end requires its genuine preceding successful chain where success is claimed. Preserve the actual claimed predecessor even where independently ineffective.

The genuine terminal is included separately in the position's observation collection. It does not establish a new part code.

Subjects 60–63 retain the paired reconciliation, complete additional-claim collection, distinct population totals and complete supplementary-reference collection. The release-list original remains among subjects 16–23. C22 retains the separately funded adverse claims and gap relationships.

A missing worker header retains independently attributable observed one, individually eligible one, credited zero, terminal-only zero on the stated facts. A missing report with a surviving genuine terminal gives observed zero and terminal-only one.

A second observation of the same report cannot supply a missing predecessor. The earliest actual attributable primary retains its original position. Preserve [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal) qualification for duplicates and the effective loss of credit following a material contradiction.

Keep the five populations and the separate worker and host histories. A disputed zero has no checked-negative credit. An independently substantiated positive can retain its applicable private numerical disposition without establishing successful coverage.

### Worker and host

C16 has 64 G subjects in the following order. The witness, consumption and release assignments refine individual positions.

| Subjects | Original population |
| --- | --- |
| 0–7 | Streams, EOFs, total, native disposition, actual stream originals and protected capture |
| 8–15 | Parser transfer, actual input, callback, summary, interpretation, limits and correspondence |
| 16–23 | Actual held operand consumption, release disposition, release list, exercise, retirement and original-object relationships |
| 24–31 | Worker header, position, terminal, end, scope, totals, issue and account identity |
| 32–39 | Host header, position, terminal, end, scope, totals, issue and account identity |
| 40–47 | Generic worker and host packages, actual deliveries, findings and coverage |
| 48–53 | Six ordered part-observation collections |
| 54–59 | Six actual observations of those collections |
| 60–63 | Paired reconciliation, additional claims, population totals and supplementary references |

Worker principal tags are 55, 19, 20, 56. Host principal tags are 55, 21, 22, 56.

Preserve the actual claimed and independently effective predecessor. The header has none. The first applicable position depends on its actual authentic header. Successful end requires the genuine preceding chain. A terminal is an independently issued member of the position observation history. It does not create an additional part code.

For each role preserve:

1. Observed positions.
2. Individually numerically eligible positions, applicable to the worker.
3. Credited positions.
4. Disputed positions.
5. Terminal-only positions.

The earliest attributable primary retains its original position. An observation of the same report cannot supply a missing header. A missing worker header can leave observed one, numerically eligible one and credited zero. A missing report with a genuine terminal produces terminal-only one.

Apply the separate scanner compact precedence

```math
11>8>6>7>4>5>10>9>1>2>3>
\text{applicable established or closed state}.
```

State 13 requires actual independently established commitment.

A genuine admitted replacement produces supersession 10 where applicable. Preserve any earlier withdrawal and the interval it ended. A failed replacement cannot revive the previous authority. An unproved request cannot supersede an effective withdrawal.

Retain the 272-byte position cells, 1,040-byte accounts for one position, and 4,096-byte supplementary reconciliation.

The current [snapshot implementation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-snapshot.ts#L163-L233), [history acquisition](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/git-history.ts#L415-L522) and [original execution observation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/execution-runtime.ts#L125-L139) remain behavioural evidence.

A completed numeric process with empty stderr gives a real invalid parser interpretation on the applicable facts. It cannot be replaced by a more convenient missing-callback result.

The selected Gitleaks original-object witness remains compulsory. No equivalent witness is assumed.

Preserve all nine snapshot and fourteen history and outgoing controls, the written R4 interpretation, reviewed R5 reference and unchanged generic evaluator. The external hand-off failure with otherwise matching evidence remains an independent qualification obligation.

### Witness, consumption and release

Use the following exclusive C16 principal dictionary.

| G | Principal |
| --- | --- |
| 0–1 | Original stdout and stderr capture 80 |
| 2–3 | Actual EOF observations |
| 4–5 | Combined byte and limit observation, actual native disposition association |
| 6–7 | Original retained streams, protected capture custody 103 |
| 8–15 | Parser transfer collection, original input 59, actual callback, summary 85, interpretation, applicable limits, correspondence and independent check |
| 16 | Consumption 87 |
| 17 | Association to C9 G27 release disposition 18 |
| 18 | Individual release list 86 |
| 19 | Actual exercise association |
| 20 | Original arrival-order collection 98 |
| 21 | Outer release collection 122 |
| 22–23 | Actual retirement and held-original verification |
| 24–31 | Worker header 55, report 19, terminal 20, end 56, scope, totals, actual issue observation, account identity |
| 32–39 | Host header 55, report 21, terminal 22, end 56, scope, totals, actual issue observation, account identity |
| 40–47 | Worker package, host package, two deliveries, accepted findings, independent processing coverage, host correspondence, account closure |
| 48–53 | Six ordered part-observation collections 98 |
| 54–59 | Six actual part observations 105 of [Attribution, verification and numerical eligibility](scanner-accounts.md#attribution-verification-and-numerical-eligibility) |
| 60–63 | Reconciliation, additional claims, population totals and supplementary references |

C4 G46.5, tag 123, resolves the actual earlier assignment, Y3 bank zero, `first:u32`, `count:u32`, generation F and ordered atom digest. Count and first must describe a verified contiguous range within 100,000 atoms. The selected span is specific to the assignment.

The raw acquisition records referenced by its atoms belong to the corresponding C14 group-13 original and its Y2 backing. The earlier held object is C13 object 45.

C16 G16.5, tag 87, requires the held object, witnessed kind, actual span, observed first and final offsets, processed byte quantity, EOF and actual disposition.

C9 G33 is the lifecycle association. It cannot issue 87 again. Y3 stores atoms and cannot issue either 123 or 87.

The original 86 list preserves its exact scope, expected ordinal, embedded ordered positions, actual issuer and earlier original-order collection.

The earlier original-order collection is C16 G18.3. The independently observed arrival order is C16 G20.5. The expected population precedes both and resolves to the selected scanner scope.

The 122 collection at G21.5 references the genuine lists in actual arrival order, expected count, observed count and state. An expected one and an observed one must be independently established.

A second separately issued release list consumes a C22 adverse claim group, with its principal at field 6 selecting 86. Its membership and ordered dependencies are retained. The same rule applies to an independently supplied adverse outer collection with principal 122. Such a principal is never obtained through C32.

A surplus list, misplaced position, additional physical exercise, repeated reference and unsupported claim keep their independent consequences under [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts).

The original release observation and 18 remain authoritative for release. A list cannot grant or exercise the right.

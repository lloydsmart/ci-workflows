# Judgement and publication

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Respect all independent [settlement](settlement.md) boundaries. Retain prevention and possible consumption separately. There is at most one consequential evaluation and at most one irreversible judgement. Material intervention after the final prefix locks the attempt. No replacement basis, second judgement or retrospective restoration of favourable reliance is available. Publication and consumer use each require their own current authority.

- [Decision components, lifecycle and dispositions](#decision-components-lifecycle-and-dispositions)
- [Evaluation, intervention and recovery](#evaluation-intervention-and-recovery)
- [Publication and independent reliance](#publication-and-independent-reliance)

## Decision components, lifecycle and dispositions

### Compact decision construction

The component order and sizes are fixed.

| Component | Encoded bytes |
| --- | --- |
| Authority and inventory | 24,576 |
| Ordinary product | 49,152 |
| Scanner | 5,632+544n |
| Lifecycle | 6,144+1,024m |
| Decision directory | 8,192 |
| Disposition | 8,192 |
| Publication route | 4,096 |
| Ordinary final envelope | 64+96n+q |
| Compact refusal envelope | 64 |

Here:

- n is the number of selected scanner account positions.
- m is the number of represented logical live assignments.
- q is their canonical scanner occurrence pathname total.

A refusal-only inventory has no executable scanner positions. Its original inventory remains in the authority component.

The first five components are mandatory.

```text
M=93,696+544n+1,024m.
W=106,048+640n+1,024m+q.
```

The mandatory ceiling remains 114,688 bytes. The whole-decision ceiling remains 131,072 bytes.

Every individual component must independently fit its bound.

Authority component

0       1,024   Authority directory

```text
1,024   4,096   32 authority rows
5,120   2,048   64 source and mapping digests
7,168   1,024   32 profile digests
8,192  16,384   Inventory body and zero unused extent
```

The 176-byte directory prefix is:

```text
"C1A5", u16(1), u16(rowCount),
inventoryLength:u32, sourceCount:u32,
operation:D, attempt:D, profile:D,
inventory:D, finalEvidenceCheckpoint:D
```

It is followed by 106 offset and length pairs, each u32 and u32.

Entries 0–31 identify authority rows, 32–95 source digests, 96 the profile area and 97 the inventory. Entries 98–105 are zero.

An authority row is 128 bytes:

```text
tag:u16, state:u8, issuer:u8,
primary:r, secondary:r, tertiary:r,
identity:D, dependency:D, authority:D,
sequence:u64, expiry:u64
```

The issuer is the compact binding ordinal, at most 228 under this proposal. The full P is checked against it.

The three references identify the primary original, ordered dependency collection and applicable authority. The three identities bind those exact relationships.

The 32 rows are:

1. Operation.
2. Attempt.
3. Prior backing.
4. Contract set.
5. Limits.
6. Producer constraints.
7. Correction policy.
8. Publication template.
9. Profile.
10. Decision reservation.
11. Invocation intent.
12. Source-generation collection.
13. Candidate.
14. Inventory.
15. Rejection collection.
16. Mapping.
17. Eligibility.
18. Scanner expectation.
19. Scanner scope.
20. Ordinary invocation.
21. Comparison.
22. Planner operation.
23. Selected product.
24. Direct selection receipt.
25. Evaluation basis.
26. Evaluation lock.
27. Actual call.
28. Recognised result or failure observation.
29. Final reconciliation.
30. Decision closure.
31. Final evidence checkpoint.
32. Continuing protected ownership.

Absent optional rows are zero. An established empty collection has a present reference and its typed empty digest.

Source digest cells 0–20 are generation identities, 21–41 corresponding membership identities, 42–49 graph, refs, proposals, hook, raw contributions, mapping, checks and rejection identity. The rest are zero.

Profile cells 0–15 are contract, profile, release, installation, registry, tool, runtime, policy, host, clock, backing, recovery, graph, correction, publication and custody. Other cells are zero.

Ordinary component

The 256-byte header is:

```text
"C1O5", u16(1), variant:u8, state:u8,
length:u32, resultCount:u32,
invocation:r, selection:r, call:r, issuance:r,
invocation:D, selection:D, call:D,
result:D, ordinaryStore:D, coverage:D,
Z[32]
```

The variants are:

1. Exact recognised AggregateV2.
2. Failed evaluator input.
3. Prevented before evaluation.
4. Consumed evaluation with no issued result where non-issue is independently established.

Variants 2–4 use:

(failure:R, originalLength:u32, originalBytes)

A genuinely absent byte input uses zero length, with its absence established by the failure variant.

Uncertainty about earlier evaluation requires a lock rather than variant 4.

The payload capacity is 48,896 bytes. A recognised result always uses variant 1.

Scanner component

The order is worker account, host account, supplementary reconciliation.

Each account is:

384-byte header

n × 272-byte positions

384-byte end

The header consists of:

- C1AH, u16(5), role u8, state u8.
- Expected, actual, first and last ordinals, four u16.
- Eight r values.
- Eight D values.
- Expected bytes, observed bytes, sequence and expiry, four u64.
- Issuance F and generation F.
- Z[16].

The eight references and their corresponding identities are expectation, scope, inventory, producer constraint, activation, route, original header and order mapping.

The position layout is:

| Offset | Field |
| --- | --- |
| 0 | C1AP |
| 4 | u16(5) |
| 6 | Role |
| 7 | State |
| 8 | Canonical ordinal u16 |
| 10 | Actual receipt ordinal u16 |
| 12 | Assignment slot u16 |
| 14 | K |
| 16 | Sixteen r references |
| 80 | Expected bytes, observed bytes, observation sequence and terminal sequence, four u64 |
| 112 | Flags u32 |
| 116 | Native value i32 |
| 120 | Applicable count u16 |
| 122 | Count disposition u16 |
| 124 | Raw position u32 |
| 128 | Original, assignment, release and account-package D values |
| 256 | Original package issuance F |

The ordered references are occurrence, scan identity, logical assignment, physical binding, producer activation, held original, release right, release disposition, original report, terminal, admission, delivery, receipt, parser or consumption, leaf retirement and applicable correction.

Flag bits 0–15 are present, eligible, release verified, presentation, processing, consumption, EOF, zero file, empty directory, native complete, streams complete, retired, count available, count disputed, overflow and ordered.

Missing bounded ordinals use 65535. A missing native value requires the native-complete flag clear. A missing count requires count-available clear.

The worker owns processing and count assertions. The host owns presentation and consumption assertions.

The end consists of:

- C1AE, u16(5), role, state.
- Expected, observed, credited and disputed counts, four u16.
- Twelve r values.
- Eight D values.
- Expected bytes, observed bytes, findings and final sequence, four u64.
- First stop r, diagnostic K, flags u16.
- Original issuer F.
- Z[8].

The twelve references are header, original end, scope, order, terminals, original totals, release collection, admissions, corrections, retirement, closure and supporting checkpoint.

The eight digests are header, position collection, scope, original order, terminals, releases, corrections and account identity.

The account identity excludes its later compact wrapper.

The supplementary 4,096 bytes contain:

| Offset | Bytes | Meaning |
| --- | --- | --- |
| 0 | 256 | Reconciliation header |
| 256 | 1,536 | Twelve paired rows |
| 1,792 | 768 | Eight correction rows |
| 2,560 | 1,024 | Sixteen adverse rows |
| 3,584 | 512 | Sixteen discrepancy and totals digests |

The header contains eight u32 quantities for expected, worker, host, attributable, complete, count disposition, subtotal and dispute mask. Its seven D values are inventory, expectation, scope, worker account, host account, releases and final scanner reconciliation.

A 128-byte paired row contains eight r values for worker, host, occurrence, assignment, release, correction, diagnostics and coverage, followed by D values for occurrence, release disposition and reconciliation.

Correction and adverse rows contain eight r values for original, issuer, admission, delivery, receipt, observation, disposition and continuing authority. Correction rows additionally contain original and corrected D values. Adverse rows contain the observation D.

The totals digests identify worker, host, scope, mapping, both orders, coverage, releases, corrections, adverse history, finding observations, count reduction, retirement, settlement, reconciliation and checkpoint.

### Lifecycle component

The component is:

```math
L=4,096+80(16+8m)+384m+768.
```

Shared area

| Bytes | Meaning |
| --- | --- |
| 256 | Lifecycle header |
| 2,048 | 64 route and authority collection digests |
| 768 | Two 384-byte settlement summaries |
| 512 | Two 256-byte capacity and rights summaries |
| 512 | Two 256-byte observed and reconstructed seal or stop summaries |

The header is eight u32 quantities and seven D values.

Quantities are assignment count, session count, acting-binding count, producer-group count, admission count, adverse count, correction count and first-stop ordinal.

Identities are producer constraints, route collection, activation collection, assignment collection, retirement collection, settlement collection and residual rights.

The 64 route and authority digest cells are four per central accounting group, in group order. They identify constraints, actual bindings, authorised route collections and effective closure.

Each assignment's corresponding collections are bound through its producer rows and assignment references.

Producer rows

Each 80-byte row is:

```text
role:u16, state:u8, flags:u8, count:u32,
constraint:r, activation:r, authority:r, closure:r,
admitted:u64, delivered:u64, validated:u64,
history:D
```

count is the number of actual acting bindings represented by the group.

The references identify complete typed collections where several bindings exist.

Flag bits denote activation established, closure established, pending work, disputed, independently observed, withdrawn, containment retained and absent by design.

Sequence summaries cannot replace the individual admission and receipt histories.

Settlement summary

Each 384-byte summary contains sixteen u32 quantities, sixteen r references and eight D values.

The quantities, in order, are:

1. Admitted.
2. Delivered completely.
3. Delivered partially.
4. Undelivered.
5. Valid positive receipts.
6. Valid negative receipts.
7. Missing receipts.
8. Invalid receipts.
9. Unsubstantiated receipts.
10. Outstanding obligations.
11. Admitted corrections.
12. Unsettled corrections.
13. Duplicate or unsolicited receipts.
14. Contradicted admissions.
15. Rejected pre-admission offers.
16. Remaining authority-bearing rights.

The references identify corresponding typed collections in the same order.

The digests identify admissions, deliveries, receipts, corrections, debt, contradictions, remaining rights and resource settlement.

The first summary represents original observations. The second represents independent reconstruction.

Counts of different categories need not sum to the total where a contradiction is an additional classification.

Capacity and rights summaries

Each contains eight r values and seven D values.

The capacity summary identifies initial backing, committed allocations, active allocations, custody, disputed capacity, independently released capacity, recovery headroom and final settlement.

The rights summary identifies creation, migration, writing, release, correction, publication, consumption and surviving external authority.

Each uses digests of its first six collections and the complete typed summary as its seventh identity.

The observed and reconstructed seal summaries use the same geometry. Their eight references identify prefix, scope, admission history, receipts, debt, producer closure, seal or stop, and original authority. Their digests bind the corresponding collections and applicable seal or stop identity.

A stopped prefix has no successful seal.

Assignment row

Each 384-byte row consists of:

```text
ordinal:u16, type:u8, state:u8,
flags:u32, mask:u16, reason:u16, count:u32
48 × r
4 × D
4 × u64
issuance:F
```

The condition mask uses the ten live predicate bits. Remaining bits are zero.

The flags denote applicable registration, reservation, creation, hold, authorised commitment, uncertain commitment, capture, retirement, disposal, settlement, independently proved non-creation, support-only, and continuing dispute. Unassigned bits are zero.

The count is the exact number of populated dependency references.

The 48 references are fixed.

| No. | Target | No. | Target |
| --- | --- | --- | --- |
| 1 | Logical assignment, 17 | 25 | Live predicate collection, 73 |
| 2 | Original scanner/task/support subject | 26 | Complete workload authority, 76 |
| 3 | Applicable intent | 27 | Release right, 49 |
| 4 | Reviewed contract | 28 | Release disposition, 18 |
| 5 | Coordinator activation, 16 | 29 | Actual executable original, 77 |
| 6 | Execution activation, 16 | 30 | Execution event, 79 |
| 7 | Recovery activation, 16 | 31 | Stdout capture, 80 |
| 8 | Host activation, 16 | 32 | Stderr capture, 80 |
| 9 | Session proposal, 42 | 33 | Capture completion |
| 10 | Original registration, 75 | 34 | Original consumption, 87 |
| 11 | Migration observation | 35 | Native terminal |
| 12 | Accepted session, 43 | 36 | First stop, 31 |
| 13 | Capacity reservation, 44 | 37 | Leaf retirement, 82 |
| 14 | Prospective workload, 45 | 38 | Parser transfer collection |
| 15 | Physical assignment, 46 | 39 | Worker result |
| 16 | Material generation, 47 | 40 | Host result |
| 17 | Input projection | 41 | Support completion, 81 |
| 18 | Actual original domain | 42 | Non-creation proof, 58 |
| 19 | Creator | 43 | Session admission closure |
| 20 | Original OCI init | 44 | Enclosing retirement |
| 21 | Guest startup | 45 | Generation disposal |
| 22 | Guest observation | 46 | Capacity settlement, 83 |
| 23 | Restricted child | 47 | Correction history |
| 24 | Held observation, 48 | 48 | Residual rights |

References whose names denote relationships resolve a typed 34, 77, 79, 98, 103, 105 or 107 record for the named subject and action. The schema's target family and the original observation's relation must both match.

The four D values bind original subject, logical assignment, complete lifecycle and terminal settlement.

The four u64 quantities are initial retained-byte charge, remaining retained-byte charge, first observation sequence and last observation sequence.

The complete resource vector remains in the protected originals.

Presence rules

| Assignment state | Required relationships | Prohibited relationships |
| --- | --- | --- |
| Selected, not dispatched | 1–4 and 48, plus independently established absence or failure | Later physical facts |
| Dispatched, prevented before creation | Actual achieved prefix, 42, applicable closure, 46–48 | Uncreated objects, release and execution |
| Preparatory support created | Applicable 1–22, 24–25, 37, 41, 43–48 | 23, 26–35, 38–40 |
| Support proved without creation | Applicable selection, reservation, predicates, 41–42 and settlement | Payload-specific relationships |
| Payload held | Applicable 1–25 | Actual execution before complete W and release |
| Payload released | 1–30 as applicable, including actual release disposition | Non-creation of that same workload |
| Completed payload | Applicable 1–40 and 43–48 | Support completion |
| Interrupted or disputed | Every achieved original, first stop where applicable, remaining rights and charges | Fabricated later originals |

Reference 36 is present exactly when an applicable stop exists. Reference 47 identifies an established empty correction collection where the correction period closed with none.

Adverse histories must preserve all originally reached states. A missing optional relationship cannot excuse a missing mandatory relationship.

Adverse rows

Sixteen 48-byte rows contain:

```text
kind:u8, state:u8, reason:u16,
subject:r, original:r, related:r,
observation:D
```

They summarise the original bounded adverse observations in event order.

### Directory, disposition, route and envelopes

Decision directory

There are exactly 1,024 (absoluteOffset:u32,length:u32) entries.

| Entries | Meaning |
| --- | --- |
| 0–7 | Eight complete top-level components |
| 8–39 | Authority rows |
| 40–103 | Source digests |
| 104–135 | Profile digests |
| 136–138 | Ordinary header, actual payload, inventory |
| 139–152 | Worker header, positions and end |
| 153–166 | Host header, positions and end |
| 167–178 | Paired positions |
| 179–186 | Corrections |
| 187–202 | Scanner adverse summaries |
| 203–330 | Producer rows |
| 331–344 | Assignment rows |
| 345–360 | Lifecycle adverse rows |
| 361–424 | Diagnostic dictionary |
| 425–488 | Diagnostic instances |
| 489–518 | Publication-route rows |
| 519–530 | Verification rows |
| 531–1023 | Reserved zero |

Absent entries are (0,0). Zero length with non-zero offset is invalid.

Offsets are checked against their exact canonical parent component. Permitted parent-child containment is explicit. Siblings cannot overlap.

Disposition component

The 8,192-byte disposition contains:

- Header, 256 bytes.
- 64 dictionary cells of 64 bytes.
- 64 diagnostic summaries of 48 bytes.
- 24 retained-history digests, 768 bytes.

The header's eight u32 quantities are decision kind, primary reason, diagnostic count, represented count, count disposition, supported subtotal, blocker mask and continuation flag.

The seven D values identify selection, evaluation, scanner reconciliation, closure, both settlements and diagnostics.

The diagnostic dictionary retains these exact codes in ascending order.

| Codes | Ordered ASCII values |
| --- | --- |
| 01–08 | profile, authority, withdrawn, expired, custody, capacity, recovery, generation |
| 09–16 | candidate, source, inventory, ordering, eligibility, occurrence-limit, occurrence-size, edge-limit |
| 17–24 | acquisition-limit, planning-missing, invocation-invalid, planning-invalid, planning-failed, support, readiness, assignment |
| 25–32 | activation, original-object, release-missing, release-duplicate, release-misplaced, release-surplus, worker-missing, host-missing |
| 33–40 | worker-invalid, host-invalid, producer, presentation, consumption, byte-count, empty-witness, excluded |
| 41–48 | finding, finding-limit, execution, stream, output-limit, cancellation, retirement, disposal |
| 49–56 | delivery, receipt, duplicate, correction, debt, stop, seal, aggregate |
| 57–64 | mandatory-overflow, component-overflow, whole-overflow, commitment, publication, terminal, supersession, retrospective-defect |

ASCII text is followed by zeros.

Diagnostic instances use the adverse-row grammar. Their order is effective protected observation sequence, then code, subject class and subject ordinal.

The primary reason is the earliest effective mandatory failure, with the same tie-break.

For more than 64 instances retain the first 63 and a continuation record. The continuation uses a distinct kind value 255, the complete collection reference and digest, with reason zero. The header supplies the total count and continuation flag.

Code 58 continues to mean genuine component overflow.

The final 24 digest cells bind the first 24 authority-row identities.

Publication route

The route occupies 4,096 bytes.

Its 256-byte header is:

```text
"C1R5", u16(1), state:u8, purpose:u8,
operation:r, attempt:r, template:r, grantTemplate:r,
expiry:u64,
recipient:D, publisher:D, authority:D, payloadClass:D,
generation:F, Z[80]
```

The remaining 30 authority rows identify the operation and attempt, contract set, selected profile, release and installation, publication reservation, issuer, recipient, authentication authority, disclosure policy, time origin and relation, terminal authorities, cancellation, supersession, eligibility, continuing custody, consumer purpose and grant constraints, actuator, exposure observer, recovery authority, withdrawal authority and relevant residual-right and settlement collections.

The route is selected before intake. Its eventual actual publication is necessarily later.

Final envelope

```text
"C1E5", version:u16(1), kind:u8, state:u8,
total:u32, rowCount:u16, reason:u16,
inventory:r, closure:r, settlement:r, route:r,
mandatoryPrefix:D
```

Each ordinary verification row is:

```text
ordinal:u16, pathLength:u16, mode:u32,
length:u64, start:u32, edge:u16,
kind:u8, parent:u8,
content:D, occurrence:D,
rawOrdinal:u32, fragmentOrdinal:u32,
rawPath[pathLength]
```

The row occupies 96 bytes plus actual pathname bytes.

The prefix identity covers exactly the first five mandatory components in their canonical order.

A compact refusal has the same 64-byte envelope with zero verification rows and the actual overflow reason.

The separately retained originals, affected causes and outstanding obligations remain mandatory.

### Lifecycle and directory

Retain [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) 48 ordered assignment relationships, producer rows, capacity and rights summaries, settlement summaries and seal summaries.

Use the actual number of represented logical live assignments `m`, at most fourteen.

An ineligible selected ordinary task remains in the ordinary component. It has no logical live assignment.

A genuine issued logical assignment remains represented after interruption or invalidation.

A fifteenth required live assignment cannot be silently omitted. Prevent its unsupported dispatch and preserve the unmet obligation.

The following prefix rule replaces an enumeration of every Cartesian interruption combination.

1. Establish the achieved sequence of original lifecycle milestones.
2. Require every applicable earlier reference through the last independently achieved milestone.
3. Preserve every adverse or additional original actually observed.
4. Prohibit a later successful relationship unless its own required predecessors were independently established.
5. Identify the first stop, continuing obligations, current charges and independent recovery authority in every interrupted variant.

The important milestone sets are:

| Reached state | Required principal relationships | Prohibited favourable assertion |
| --- | --- | --- |
| Logical assignment | 1–4, 48 | Physical exercise |
| Registered session | 5–12 as applicable | Accepted session before registration and migration |
| Reserved workload | 13–15 | Material or child already established |
| Failed material construction | Achieved 16–17 and failure | Successful held boundary |
| Creator established | 18–20 | Verified guest without its original observation |
| Guest established | 21–22 | Payload child implied from guest |
| Held payload | 23–25 | Release before complete authority |
| Complete workload authority | 26–27 | Actual exercise without disposition |
| Release prevented | 28 and prevention evidence | Payload execution |
| Actual release | 28–30 as applicable | Non-creation of that same released workload |
| Failed exec | Consumed release and actual failed transition | Invented payload exit |
| Terminal capture | 31–35 and applicable stop | Successful parsing before required retirement |
| Leaf retirement | 37 and original proof | Enclosing retirement inferred from leaf |
| Parser hand-off | 38–40 | Recreated capture or replacement result |
| Support only | 41–42 and applicable preparation | 23, 26–35 and 38–40 |
| Enclosing retirement | 43–44 | Unresolved external creation rights |
| Disposal and settlement | 45–48 | Reclaimed disputed resource |

References 36 and 47 retain the logical register stop and correction-collection meanings.

The matrix is cumulative where applicable. A separately authorised support preparation may reach a guest observation without a payload child. A support proof requiring no preparation uses its earlier proof and independently established non-creation evidence.

Retain [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) exact directory indices 0–530. Entries 531–1023 are zero. Recompute every offset and length against the canonical component extent.

The three 14-entry scanner-account directory groups occupy the header, twelve possible positions and end for each account. Populate the end only at its assigned directory index. Unused position entries remain zero.

All parent-child containment follows component order. Reject overlapping siblings, references outside a parent, non-zero absent offsets and unrepresented populated records.

The disposition dictionary retains the logical register 64 exact codes. Use code 58 for genuine component overflow.

The diagnostic collection preserves every adverse original. The summary retains the first 63 and an explicit continuation when more than 64 exist.

Use the earliest effective mandatory failure as primary. Break a tie by diagnostic code, subject class, subject ordinal and then original observation sequence. Retain separate effective and discovery times for retrospective facts.

The thirty publication-route authority rows use, in order:

1. Operation.
2. Attempt.
3. Contract set.
4. Profile.
5. Release.
6. Installation.
7. Decision reservation.
8. Publication right.
9. Publisher.
10. Recipient.
11. Authentication authority.
12. Disclosure policy.
13. Payload class.
14. Clock origin.
15. Applicable time relation.
16. Gate terminal authority.
17. Enclosing terminal authority.
18. Cancellation authority.
19. Supersession authority.
20. Eligibility authority.
21. Continuing custody.
22. Consumer purpose.
23. Grant constraints.
24. Actuator.
25. Exposure observer.
26. Recovery authority.
27. Withdrawal authority.
28. Residual rights.
29. Settlement.
30. Continuing protection.

These are earlier authorities and route constraints. Actual subsequent publication, terminal and use observations cannot appear in this directory.

### Decision geometry and overflow

Apply the [component layouts](#decision-components-lifecycle-and-dispositions), [lifecycle row](#lifecycle-component) and [directory amendments](#lifecycle-and-directory).

```math
M=93,696+544n+1,024m.
```

```math
W=106,048+640n+1,024m+q.
```

Here `q` is the sum of actual canonical scanner occurrence pathname bytes.

| Component | Bound |
| --- | --- |
| Authority and inventory | 24,576 |
| Ordinary product | 49,152 |
| Ordinary payload | 48,896 |
| Scanner | `5,632+544n` |
| Lifecycle | `6,144+1,024m` |
| Directory | 8,192 |
| Mandatory total | 114,688 |
| Disposition | 8,192 |
| Publication route | 4,096 |
| Ordinary envelope | `64+96n+q` |
| Compact envelope | 64 |
| Whole decision | 131,072 |

Check individual components before the mandatory sum and the whole decision.

An oversized issued aggregate cannot become an invented failed-input variant.

A verified pre-inventory refusal uses zero candidate and inventory presence where those originals were never established, zero inventory length, `n=m=0`, the explicitly absent account variants and the actual prevention or failed-ingress variant.

Its mandatory geometry is 93,696 bytes. Its ordinary whole geometry is 106,048 bytes.

For an actual failed evaluator ingress use the original failure `R`, `u32` original length and exact retained bytes. The eight-byte prefix is mandatory.

| Original byte count | Payload | Occupied ordinary component | Disposition |
| --- | --- | --- | --- |
| 48,887 | 48,895 | 49,151 | R possible |
| 48,888 | 48,896 | 49,152 | R possible |
| 48,889 | 48,897 | 49,153 | L |

For the structural coverage family:

```math
A=370+16g.
```

At 3,032 rows, A is 48,882 and the ordinary component has fourteen bytes spare. At 3,033 rows, A is 48,898 and the ordinary component exceeds its bound by two bytes.

These are structural discrimination cases. They establish no natural planner reachability.

Overflow precedence is:

1. Prevent unbacked intake or exercise.
2. Record actual earlier causes, reached originals and obligations.
3. Preserve L on unavailable indispensable evidence, uncertain consequential exercise or unavailable mandatory authority.
4. Preserve L on a failed mandatory component.
5. Commit CR when the ordinary whole exceeds its own ceiling and all mandatory components, additional closure evidence and refusal authority survive.
6. Otherwise commit R for a fully established adverse judgement.
7. Permit P only after every favourable obligation has been established.

A compact refusal consumes the same judgement opportunity as success or ordinary refusal.

## Evaluation, intervention and recovery

### Evaluation and evidence prefixes

Define four independently named extents.

| Prefix | Ends after | Excludes |
| --- | --- | --- |
| P_eval | Frozen actual evaluation basis | Evaluation lock, call and result |
| P_seal | Original account, correction, closure and settlement claims | Their later independent reconstruction and judgement |
| P_final | Independent recheck, reconciliation, final debt, applicable seal comparison and closure | Decision image, judgement and commitment checkpoint |
| P_commit | Actual judgement and consumed-right observation | Its own checkpoint and later publication |

A prefix identity is:
```text
H("prefix/<kind>",

  namespace:F || generation:F ||

  lastOrdinal:u32 || lastSequence:u64 ||

  u32(recordCount) || orderedRecordIds)
```
All records from the beginning of the protected generation through the declared boundary participate. Every transitive dependency must be enclosed or independently resolved through an earlier verified external relationship.

Each checkpoint is issued strictly after its covered prefix. Its own issuance does not appear in the hash.

Termination of verification

The terminal independent operation is a protected original append or a protected indivisible consumption directly observed by the responsible independent authority.

Where the actual evidence must cross a communication boundary, the directed message and its transfer records are mandatory.

A receipt record for an independently observed receipt does not require another receipt for that same observation. It requires the independent recipient observation supplier described in the original evidence model.

Without that supplier, an additional communication is necessary. It must be identified and charged before this schedule can be claimed applicable.

### Evaluation, final reconciliation and judgement

Evaluation right

The evaluation reservation has one unspent right.

A successful evaluation route is:

P_eval

→ actual protected evaluation lock

→ exact evaluator call

→ direct result issuance

→ direct recognition

→ preservation of original result

Evaluation input includes the originally selected planner product even when it is a genuine failure.

The evaluation right becomes consumed when the actual call becomes consequential. If the process may have started the consequential call, uncertainty prevents another call.

No-call and interruption variants

| Variant | Required original evidence | Permitted result |
| --- | --- | --- |
| Evaluated | Basis, lock, actual call, original recognised result | Applicable judgement |
| Failed input before call | Actual failed ingress, independently proved non-exercise | Definitive refusal if fully supported |
| Prevented before evaluation | Actual earlier failure and proved non-exercise | Definitive refusal if fully supported |
| Interrupted after consumption | Original lock, consumption, independently established non-issue where known | Refusal if complete adverse basis survives, otherwise lock |
| Uncertain earlier exercise | Surviving evidence and uncertainty | Lock |
| Existing act recovered | Original act and consumed right | Preserve same act |
| Existing lock recovered | Original lock and continuing authority | Preserve lock |

A verified pre-inventory intake refusal may have no valid candidate, inventory, scanner expectation, invocation, evaluation basis, evaluation lock, evaluator call or aggregate.

The authority rows, scanner accounts and ordinary variant explicitly carry those absences.

The decision still requires the original operation, attempt, selected contract set, reservation, actual intake failure, surviving rights, settlement and the independently established adverse closure.

Final reconciliation

After the applicable correction period closes, reconstruct the effective final evaluation basis without performing a second consequential evaluation.

The independent reconstructor SHALL:

1. Verify original and effective eligibility.
2. Reconstruct the original channel histories.
3. Reconcile each correction against its authorised subject.
4. Recompute the private scanner interpretation.
5. Compare readiness, coverage, producer, delivery, settlement and terminal facts.
6. Compare observed and reconstructed closures.
7. Determine whether the original evaluation remains applicable.

An affirmation is redundant only if it preserves all of:

- Original subject and authority.
- Canonical substantive value.
- Applicable scope and coverage.
- Findings and processing interpretation.
- Host and worker relationships.
- Applicable aggregate inputs and blocker consequences.
- Original obligations, timing and effective rights.

A changed private interpretation, changed supported positive, affected coverage, or loss of a required proof prevents favourable use of the earlier evaluation.

A later improvement cannot repair an earlier unsound pass.

Judgement right

The decision reservation has a separate single judgement right.

The sole authorised judgement binds the exact image, final closure, original and reconstructed settlement, applicable diagnostics, publication route and remaining obligations.

The effective consumption of the judgement right is independently protected.

An unacknowledged existing judgement may be recovered as that same judgement. A possibly exercised right without adequate original evidence remains locked.

No second evaluation, judgement, release, publication or irreversible use follows from recovery.

### Overflow and final disposition

The precedence is:

1. Prevent unauthorised or unbacked intake.
2. Preserve original causes and actual admitted obligations.
3. Lock on missing indispensable evidence, uncertain earlier exercise, unavailable mandatory authority or mandatory component overflow.
4. Establish an ordinary definitive refusal for independently proved adverse conditions where its complete applicable image fits.
5. Establish a compact refusal when the ordinary whole exceeds its ceiling, every mandatory component remains intact and all separately required originals survive.
6. Permit success only when all mandatory and outer conditions pass.

An oversized recognised aggregate cannot be replaced by a smaller failed-input variant.

Spare whole-decision capacity cannot rescue a failed mandatory component.

A refusal consumes the same judgement opportunity as success.

Register 3 — Actual producers, directed transitions, custody and capacity

### Prefixes, lock, actual issue and judgement

Define the four literal domains:

- `prefix/eval`
- `prefix/seal`
- `prefix/final`
- `prefix/commit`

Use [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) exact prefix preimage:

`namespaceF || generationF || lastOrdinal:u32 || lastSequence:u64 || count:u32 || orderedRecordIds`

The checkpoint always follows its covered extent.

Earlier externally resolved originals must have their actual earlier identity, authority and continued custody proved separately.

### Evaluation

| Order | Product |
| --- | --- |
| 1 | Tag 121 containing actual invocation observation, selected submission, four channel collections, readiness, support, entitlements and applicable integrity originals |
| 2 | `P_eval`, then tag 108 |
| 3 | Prospective tag 88 containing reservation, basis, unspent right F and deadline |
| 4 | Actual invocation observation and tag 25, establishing the pre-result call identity |
| 5 | Independent actual consumption observation under tag 105 |
| 6 | Actual issued immutable aggregate or independently verified non-issue |
| 7 | Tag 130 recording original issue where it occurred |
| 8 | Tag 72 direct recognition of that issued original |
| 9 | Tag 26 containing original call, aggregate, issue and recognition relationships |

The independent consumption observation is:

`kind:u8, earlierRight:R, actualAct:R, controller:P, observed:T, disposition:u8, survivingRights:R`

The act must be independently established. The later observation cannot create it.

A lost call acknowledgement does not restore an unspent right.

Ordinary variants 2–4 retain their actual failure original, length and bytes. Use variant 4 only for independently established consumption and non-issue. Uncertain consumption requires tag 91 and L.

### Seal and reconciliation

Establish actual closure of every relevant original producer, correction period, transfer, custody and residual exercise right.

Retain original tag 33 settlement and original seal or stop claims within the `P_seal` covered evidence. The seal claims refer to their earlier evidence extent and explicit closing boundary. They do not include their own subsequent protected-prefix checkpoint.

After `P_seal` and its checkpoint, establish two independent tag 32 records:

1. Original claim projected over the exact covered extent.
2. Independently reconstructed claim over the same extent.

Each contains:

`variant:u8, prefix:R, scope:R, settlement:R, closureClaims:R, seal:D`

Use variants 1 original, 2 reconstruction, 3 stopped original, 4 stopped reconstruction.

Use the same explicit seal-preimage rules for both successful projections. Variant, issuer and issuance differ in the record wrapper. The comparison uses their common logical covered claim.

A stopped claim identifies the original tag 31 stop and known outstanding obligations. It cannot establish successful closure.

Tag 89 then records the earlier evaluation basis, sealed prefix, effective final basis, original differences, affected subjects, coverage and dispute dispositions. Preserve true and apparent differences independently where a supplied claim was rejected.

`P_final` covers this reconciliation, both settlements, both applicable seal assessments, independent retirement, remaining obligations, capacity, exposure and current authority.

Tag 108 follows `P_final`. Tag 35 follows that checkpoint. Construct the exact decision image after tag 35.

No prospective decision image may contain its future tag 36.

### Judgement

The judgement authority must independently establish the exact earlier image, remaining exclusive right, effective current authority, complete original relationship and permitted outcome.

The earliest irreversible judgement act consumes its right. Record the actual act, tag 36 and independent consumed-right observation.

`P_commit` includes tag 36 and actual consumption. Its later tag 125 checkpoint identifies the existing judgement and consumption.

A missing acknowledgement permits only recovery of the original act. An uncertain commitment remains locked.

Tag 90 recovery must identify the prior reservation, actual lock, available checkpoints, existing judgement when established, continuity, reconstructed debt, continuing authority and disposition. It never grants fresh evaluation or judgement authority.

### Outcome order

1. Preserve actual historical acts and prior exposure.
2. Refuse unsupported prospective commitment.
3. L for missing indispensable evidence, uncertain consequential commitment or unresolved effective containment.
4. L for a failed mandatory component.
5. CR for genuine whole-decision excess with all mandatory components and adverse commitment authority intact.
6. R for complete independently established adverse closure.
7. P only where every mandatory favourable claim remains established.

A fully enumerated harmless outstanding reservation can remain charged on a favourable result only under the independently established harmlessness requirement in the [evidence-closure contract](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/evidence-closure.md#decision-a--evidence-closure-and-authoritative-judgement).

An earlier validation defect survives later successful disposal.

### Earlier basis and intervening facts

### Interruption and irreversible commitment

Retain the four prefixes, [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) ordered preimage, the typed contract literal domain names, and the independently protected placement relationship from [Admission and independent comparison](delivery.md#admission-and-independent-comparison).

| Prefix | Last applicable earlier product | Principal exclusion |
| --- | --- | --- |
| `P_eval` | Actual tag-121 evaluation basis | Lock and consequential call |
| `P_seal` | Actual original settlement, closure and supplied seal or stop claims | Its checkpoint and independent reconstruction |
| `P_final` | Effective reconciliation and final original obligations | Subsequent tag 35 and decision act |
| `P_commit` | Actual judgement and consumption observation | Its own checkpoint and publication |

A checkpoint is issued after its covered extent. Its creation is separately observed. No checkpoint authenticates itself.

The proposal uses a **single frozen evaluation basis** for the bounded comparison.

Once `P_eval` is established, a newly available material fact affecting its adequacy prevents a still-preventable consequential call. The basis remains historical.

The exclusive evaluation reservation then loses prospective evaluation eligibility. Where non-consumption is established, retain the unconsumed right as conclusively prevented and closed. It cannot be reassigned to a rebuilt basis in this attempt.

A mechanical custody observation, independent verification or redundant affirmation which changes no substantive eligibility, evidence, settlement, restricted scope or applicable obligation does not create a different evaluation basis.

A credible unresolved change suspends progression pending independent resolution within existing authority. If adequacy cannot be established at the irreversible boundary, withhold the call.

This is deliberately stricter than allowing a second basis before the first consumption. The latter could be specified under an independently versioned replacement protocol. It introduces an additional selection and freshness boundary that this comparison does not require.

### Actual consumption, issue and recognition

Use the following causal order.

1. Preserve the exact four channels, invocation, selected submission, eligibility, entitlement, reassessment and integrity originals.
2. Construct tag 121 without its own subsequent prefix.
3. Establish `P_eval` and the subsequent tag 108.
4. Establish prospective tag 88, excluding future consumption.
5. At the earliest consequential invocation boundary independently establish the actual act or its prevention.
6. Establish the pre-result call identity and original tag 25.
7. Record the independent consumption observation under tag 105.
8. Establish actual immutable return issuance or actual independent non-issue.
9. For an issued return, retain the actual return in an earlier tag-59 immutable original, bound to its exact AggregateV2 extent and reserved return issuance.
10. Record tag 130 over that existing issued original.
11. Establish tag 72's direct recognition of that actual instance.
12. Construct tag 26 over the earlier call, actual issued original, recognition and result relationships.

Use the typed contract actual consumption observation with an independently earlier act. A later observation cannot create consumption.

The actual call can have occurred even if tag 25 subsequently fails to become fully recorded. Preserve the strongest independent surviving act observation and consumption uncertainty.

| Actual history | Ordinary variant | Evaluation right | Consequence |
| --- | --- | --- | --- |
| Recognised issued result | 1 | Consumed | Assess original result and continuing applicability |
| Failed input with proved non-exercise | 2 | Prevented and closed | R if complete adverse closure survives |
| Prevented before consequential call | 3 | Prevented and closed | R if complete adverse closure survives |
| Proved consumption and proved non-issue | 4 | Consumed | R if complete adverse closure survives |
| Possible consumption | No invented completed variant | Possibly consumed | L |
| Issued original with lost indispensable recognition or custody | Preserve actual issue | Consumed | L |
| Established earlier analogue recovered | Original variant | Original disposition | Preserve the same product only |

An intervening fact after actual consumption cannot make the act unconsumed. If issuance still occurs, preserve the actual issued product and withdraw applicable credit. If issuance is prevented, use variant 4 only upon independently established non-issue.

A missing acknowledgement alone establishes neither a new evaluation right nor complete non-issue.

### Judgement and recovery

Preserve [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) outcome precedence.

1. Retain actual historical exercises and exposure.
2. Prevent an unsupported prospective commitment.
3. L for indispensable loss, consequential uncertainty or ineffective required containment.
4. L for genuinely failed mandatory representation.
5. CR for supported whole-decision excess with all mandatory components intact and adverse commitment authority available.
6. R for a complete independently established adverse closure.
7. P only with every applicable favourable requirement established.

Use the actual earlier decision image and separate judgement right. The image cannot depend on tag 36 or its later checkpoint.

The irreversible judgement act consumes the right. Retain its actual observation, tag 36, independent consumption, `P_commit` and subsequent tag 125.

Recovery must establish continuity of the same reservation, status, original act, authority and surviving obligations.

- Existing judgement established independently gives H.
- Existing lock without a recoverable definitive act remains locked.
- Possible judgement consumption without an independently established act gives L.
- An already definitive judgement cannot be replaced by another judgement.

Later disposal cannot repair validation. A separately established historical success can remain historically sound after unrelated later expiry, while affected current eligibility ends.

Retain the protected causal sequence:

`P_eval → checkpoint → lock → consumption/prevention → issue/non-issue → recognition → original settlement and claim → P_seal → checkpoint → independent reconstruction → effective reconciliation → P_final → checkpoint → decision closure and image → judgement and consumption → P_commit → checkpoint → publication → consumer verification`.

The proposal uses **no supplementary judgement basis after `P_final`** for this bounded amendment.

A newly established material contradiction after `P_final` or its checkpoint and before irreversible judgement permanently disqualifies that basis for commitment in the attempt. Preserve it unchanged. Prevent the judgement where still enforceable, retain the observed non-consumption or uncertainty, and close the attempt locked without a definitive replacement judgement.

Use C23’s separately protected post-final intervention group. Its positions retain the original disclosure, earlier affected relationship, authority, verification, effective time, discovery time, frozen-prefix association, materiality, independent veto observation, exercise or prevention evidence, remaining rights, settlement consequence, recovery relationship, custody, closure and recheck. The judgement control is independently necessary.

A newly necessary settlement pair consumes a remaining authorised pre-judgement pair. These positions cannot generate an additional final prefix. A further indispensable intervention without earlier backing invokes the exhaustion rule.

| Race | Consequence |
| --- | --- |
| Contradiction wins and effective prevention is established | Preserve the unspent but permanently closed judgement right. L. No new R, CR or P |
| Ordering or actual exercise remains uncertain | Possible consumption, L, no retry |
| Judgement wins independently | H with V for the affected earlier defect. Preserve actual commitment and resulting publication or use exposure |
| Loss of indispensable intervention evidence | Preserve the strongest surviving history, retain charges and apply L or H with V |

Mechanical verification that establishes no substantive change can continue under the existing immutable basis. A mere credible unresolved contradiction suspends progression. It cannot become a favourable judgement through expiry of the investigation period.

**Discriminator.** Disproving an indispensable receipt after the final checkpoint prevents a still-preventable judgement, even though the earlier seal comparison succeeded. Reusing the previous aggregate to issue an adverse judgement against an unrepresented changed closure would still change the basis.

After an actual judgement, retain the independently consumed publication right and the separate consumer check. The designated publication, authenticated delivery, successful gate and enclosing-attempt terminals, current eligibility and separate grant remain mandatory through the earliest irreversible transfer or use.

### Post-final intervention

- A material contradiction before `P_final` may enter the existing independently available reconciliation sequence.
- A new material contradiction after `P_final`, including after its checkpoint, permanently disqualifies that basis for further commitment.
- Proved prevention leaves the opportunity unconsumed but permanently closed. The result is L.
- Uncertain exercise leaves possible consumption and L.
- An independently established earlier judgement gives H with V for affected reliance.

A second independently necessary intervention cannot overwrite this group. A newly required settlement side still competes for the remaining earlier authorised pair population.

Pending credible contradiction suspends progression. Neither elapsed time nor lack of a further report supplies a favourable resolution.

### Corrections and closure

The eight rights address worker position, host position, release disposition, material acquisition, workload retirement, enclosing retirement, transport delivery and original applicable authority observation.

Select the rights before their dependent opportunities, then bind each actual eligible original AD after that admission exists.

A correction requires the selected issuer, original subject and AD, original right, in-scope relation, recipient, time, authentic proposal, authorised admission, actual replacement, delivery and independently validated receipt.

Consume the right at correction admission. Prohibit chains, duplicate-subject admissions, post-stop corrections, invented original ADs and post-cut extensions.

The cutoff is the earliest applicable thirty-second interval following the established original disposition, scanner/support closure or terminal planning failure, attempt +930 seconds, actual closure, withdrawal or expiry.

Correction cannot create a historical exercise, missing original witness or earlier processing claim.

An admitted correction in transit keeps its debt and continuing obligation. A second observer does not transform one proposal into two acts.

Each additional pre-judgement view consumes its C26 group and applicable pair 1–16. Pair 17 cannot be borrowed for a seventeenth earlier view.

### One judgement

Use the following order without a supplementary final basis.

| Boundary | Permitted dependent event |
| --- | --- |
| `P_eval` | Checkpoint, exclusive prospective lock, actual evaluation consumption or independent prevention |
| Evaluation issue | Original aggregate, actual issuance observation, direct recognition and result |
| Original settlement | Historical view, covered boundary, actual supplied membership and claim |
| `P_seal` | Checkpoint and independent reconstruction |
| Reconciliation | Both seal assessments, effective differences, debts, retirement, exposure, capacity and remaining authority |
| `P_final` | Checkpoint, decision closure, mandatory and ordinary image construction |
| Judgement | Actual irreversible judgement and independent consumption |
| `P_commit` | Commitment checkpoint and permitted publication progression |

C18's exact chronological principal sequence includes 121, 108, 88, 25, 105, 59, 130, 72, 26, the actual 32 assessments, 89, 108, 35, 36, 105 and 125 in their applicable [subject dictionaries](catalogue.md#expansion-physical-addressing-and-retained-field-orders).

A prefix excludes its own checkpoint. The actual judgement cannot depend on its own consumption or commitment checkpoint. All checkpoint and placement traversals use earlier committed records only.

After `P_eval`, a material intervention prevents a still-preventable invocation. A consumed invocation remains consumed.

After `P_final`, a newly established material contradiction permanently disqualifies the proposed basis.

- Proved prevention gives L with the judgement opportunity permanently closed.
- Uncertain exercise gives L with possible consumption.
- A genuinely earlier judgement gives H with V.
- Missing indispensable intervention evidence retains the strongest surviving earlier history, all charges and the applicable lock or veto.

The C23 post-final group retains original disclosure, affected relationship, authority, verification, effective and discovery time, frozen-prefix association, materiality, independent veto, exercise or prevention, remaining rights, settlement consequence, recovery relationship, custody, closure and recheck.

A credible unresolved contradiction suspends progression. Expiry cannot turn it into a favourable conclusion.

Recovery may determine that an earlier judgement genuinely occurred. It cannot create a second judgement, evaluation or result.

### Component limits

Retain the original decision geometry.

```math
M=93,696+544n+1,024m,
```

```math
W=106,048+640n+1,024m+q.
```

Here $n$ is the selected scanner population, $m$ the represented live assignments and $q$ the actual scanner pathname-byte total.

| Component | Maximum or expression |
| --- | --- |
| Authority and inventory | 24,576 |
| Ordinary product | 49,152 |
| Ordinary payload | 48,896 |
| Scanner | `5,632+544n` |
| Lifecycle | `6,144+1,024m` |
| Decision directory | 8,192 |
| Mandatory total | 114,688 |
| Disposition | 8,192 |
| Publication route | 4,096 |
| Whole decision | 131,072 |
| Compact envelope | 64 |

The controlling order is:

1. Prevent unauthorised or unfunded intake.
2. Preserve all actual earlier obligations.
3. L for indispensable loss, uncertain consumption, ineffective containment or failed mandatory component/total.
4. CR for a proved ordinary whole-decision excess with intact mandatory components and authorised adverse closure.
5. R for complete ordinary adverse closure.
6. P only with every favourable requirement established.

A spare whole-decision byte cannot repair a failed mandatory component.

Retain [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) failed-ingress discriminator. Original lengths 48,887 and 48,888 occupy 49,151 and 49,152 bytes of the ordinary component respectively. A 48,889-byte original requires 49,153 and gives L.

An issued oversized aggregate cannot be replaced by a smaller invented failure. An ordinary refusal consumes the same judgement opportunity as success.

## Publication and independent reliance

### Publication contract

The publication product is separate from the private decision.

Its length is exactly 512 bytes.

| Offset | Field |
| --- | --- |
| 0 | ASCII C1U5, version u16(1), kind u8, state u8 |
| 8 | Operation D |
| 40 | Attempt D |
| 72 | Contract-set D |
| 104 | Judgement D |
| 136 | Commitment checkpoint D |
| 168 | Publication template D |
| 200 | Recipient D |
| 232 | Publisher D |
| 264 | Publication issuance F |
| 280 | Issued T |
| 292 | Expiry T |
| 304 | Blocker mask u32 |
| 308 | Public count disposition u32 |
| 312 | Public count u32 |
| 316 | Diagnostic count u32 |
| 320 | Authority generation u64 |
| 328 | 64 diagnostic u16 values |
| 456 | Z[56] |

The publication template fixes the purpose, recipient, accepted authentication, disclosure policy, time origins, terminal relationships, grant constraints and continuing authority.

The transmitted times resolve through that template and its protected checkpoint. A recipient lacking the corresponding original time interpretation cannot rely upon the product.

A complete framed transmission costs 544 bytes.

The selected route carries one publication. A full private decision is outside this route.

Public disclosure rules

Public count disposition is unavailable, checked-zero or positive.

A public checked zero requires the actual recognised aggregate scanner evidence to contain an accepted empty findings array, complete coverage, passed scanner and no applicable scanner integrity or private completion discrepancy.

A public positive requires an actual recognised unsuppressed aggregate finding count and the applicable disclosure authority.

A private contested, suppressed, overflowed or incomplete count cannot independently supply a public number.

When the public count is unavailable, its field is zero and disposition is unavailable.

The safe diagnostic sequence follows the private diagnostic order, retaining only approved fixed disclosure codes. Repetition is removed in first-occurrence order.

The published diagnostic count is the total selected safe count. If more than the available number of positions were ever permitted, the publication template would need a separately versioned continuation mechanism. Under the 64-code dictionary the distinct safe set fits.

No pathname, candidate-controlled message, raw capture, secret, credential or detailed authority material is published.

Delivery and use

The required successful sequence is:

1. Existing definitive successful judgement.
2. Current publication authority.
3. Single publication-right consumption.
4. Actual protected product issue.
5. Actual recipient delivery.
6. Independent recipient authentication.
7. Independently observed successful gate terminal.
8. Independently observed successful enclosing-attempt terminal.
9. Continuing eligibility.
10. Applicable independently issued consumer grant.
11. Indivisible final veto and earliest irreversible use.

A failed gate terminal can be observed before publication. It permanently prevents successful reliance.

The consumer grant contains operation R, recipient R, purpose u8, target D, authority R, generation u64, issued T, expiry T and unique exercise F.

Purposes are validation reliance, sender use, release use, deployment use and separately authorised repository operation.

Validation cannot create a deployment, publication, release or repository mutation permission.

The published contradictory Bootstrap CI observation for run 51063264993, job 157664784769, remains a required adverse case. Its in_progress status, success conclusion, finish timestamp and six successful steps cannot be converted into consistent evidence through parent success.

### Finite functional reliance

The restricted reference admits one original publication opportunity and one independently authorised consumer exercise per selected grant. The initial proposed profile selects at most one such grant for the intended operation.

Ordinary reliance requires current evidence custody and expires no later than the applicable time bounds.

Reserve 64 ordinary continuing observations. Each requires the corresponding sixteen relationships, four direct auxiliaries, settlement pair and all applicable separately charged transfer records.

The applicable observations include publication evidence, authentication, terminal facts, cancellation, eligibility, withdrawal, supersession, recovery, grant, exercise, use acknowledgement, allegations and exposure.

The protected owner must retain independent exhaustion protection outside the 64 positions.

Boundary behaviour

| Observation | Required response |
| --- | --- |
| 1–63 | Admit only when the remaining required ordinary and emergency obligations remain funded |
| 64 | Retain the original, prohibit any further ordinary reliance action that would require additional unreserved evidence |
| 65 | Consume the first emergency position, establish effective post-limit stop and suspension, retain the actual original or independent bounded partial observation |
| 66 | Use the second independent emergency position for an additional indispensable exposure or continuing adverse disclosure |
| Further indispensable observations | Keep affected authority permanently quarantined if complete new retention cannot be established |

The second emergency position is reserved separately so the first allegation cannot consume the only ability to record an immediately subsequent independent disclosure of earlier exposure.

Each emergency position has one maximum-sized transfer allowance, an immutable observation, associated custody and exposure or obligation references, and a closure record.

The independent exhaustion state also reserves a fixed 4,096-byte protected directory for counters, last retained references, permanent affected fence, known and possible exposure scope, and surviving external obligation references.

The directory must be backed independently of ordinary admission exhaustion.

The directory cannot represent unbounded future disclosures. Once indispensable detailed evidence is lost, the permanent quarantine state explicitly records the loss of complete reconstructibility.

A closed evidence population cannot acknowledge an unbounded stream of future obligations as if every original had been retained.

The lifetime owner must prevent further affected reliance and retain every independently established unresolved duty. A separately authorised successor custodian may assume those duties only through an independently verified transfer.

### Historical validity, exposure and disposal

Distinguish:

- A sound historical judgement whose eligibility subsequently expired.
- An earlier judgement that was unsound on its original facts.
- A confirmed irreversible use.
- Possible irreversible exposure.
- Lost or disputed current authority.
- Lost reconstruction evidence.

Effective withdrawal, replacement or expiry ends eligibility.

Discovery of an earlier defect invalidates affected historical success. Preserve the original judgement itself, all known prior uses, the earliest affected point, independently established exposure and later action.

Loss of necessary continuing evidence permanently prevents further affected reliance under this restricted direction.

No ordinary expiry discharges a remaining external copy, delayed creation right, disputed allocation or previously incurred exposure obligation.

Disposal requires independently established extinction of all applicable reliance rights, writers, external references and continuing duties, or an authorised and verified successor custody arrangement.

The architecture does not promise indefinite retrospective reconstruction.

### Actual publication and scalar projection

Retain the exact 512-byte [Publication and independent reliance](judgement-and-publication.md#publication-and-independent-reliance) layout and the shared contract three publication kinds.

Use the following order.

1. Independently established existing judgement and commitment checkpoint.
2. Applicable current publication authority.
3. Reserve publication issuance F and prospective delivery ticket.
4. Establish the immutable proposed product fields and applicable issue time under the chosen authority.
5. Indivisibly consume publication authority and issue the exact state-2 product, or independently establish non-issue.
6. Record tag 126 for actual product, tag 130 for original issuance and tag 37 for effective publication.
7. Create T1 for the actual 544-byte class 77 frame.
8. Independently admit and deliver.
9. Establish actual consumer delivery tag 50 and authenticated receipt tag 51.

The proposed fields do not establish an issue. An actual issued product cannot require its own later tag 130 as an earlier input.

Publication state 1 is an independently retained authorisation or intended-issue relationship. The proposed route transmits only actual state 2.

A consumed publication right followed by non-issue is spent. No retry follows.

### Public fields

Use the actual issued aggregate blocker mask where present. With no issued aggregate use zero and a mandatory adverse publication kind with applicable authorised diagnostic. That zero cannot be interpreted as a passed evaluation.

Public count disposition 1 unavailable, 2 checked-zero, 3 positive.

| Original shared and private result | Public treatment |
| --- | --- |
| No scanner expectation | Unavailable, count zero |
| Complete scanner pass, checked empty findings, all scanner obligations sound, disclosure permitted | Checked-zero |
| Independently recognised unsuppressed positive findings, disclosure permitted | Positive actual recognised count |
| Earlier aggregate passed, private adverse discrepancy affects scanner or evaluation validity | Unavailable |
| CR solely because of whole-decision size, scanner independently sound | Checked-zero only if the selected adverse-disclosure rule explicitly permits it |
| Suppressed or disputed private positive without accepted findings | Unavailable |
| Actual issued publication subsequently contradicted | Preserve actual product, invalidate affected reliance |

For the first bounded favourable comparison, choose a template allowing checked-zero on P only, positive on definitive R when its accepted generic scanner evidence remains applicable, and unavailable for CR.

Use only the safe approved diagnostic dictionary, in effective observation order with duplicate codes removed. No private raw diagnostic becomes a public field.

### Consumer veto

Retain [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) order following actual publication.

1. Independent authentication.
2. Successful gate terminal after delivery.
3. Successful enclosing-attempt terminal.
4. Current applicability.
5. Separate applicable consumer grant.
6. Effective irreversible use.
7. Actual acknowledgement or acknowledgement loss.
8. Grant closure and surviving-right reconciliation.

A premature successful terminal cannot be cured by later evidence.

A failed terminal before publication permanently prevents favourable publication. A failure after publication preserves the issued product and prevents continued favourable reliance.

The consumer grant binds operation, recipient, purpose, exact target, original authority, generation, issue and expiry times and non-zero exercise identity.

The final veto must remain independently effective until the earliest point at which any sender, queue, holder or consumer can cause the irreversible act without another veto.

At that point verify the exact grant, current eligibility, terminal ordering, attempt and publication identity, authority interval, mandatory custody and unspent unique right.

A delayed acknowledgement cannot move the act later. A lost acknowledgement gives possible consumption unless an independent original establishes the actual act or complete prevention.

Retain [Publication and independent reliance](judgement-and-publication.md#publication-and-independent-reliance) clock conversion and strict latest-before-earliest rule. Mapped `[98,100]` fails expiry 100. `[97,99]` passes that individual condition.

A replacement attempt permanently supersedes the earlier reliance eligibility when effectively admitted. Failure of the replacement does not revive it.

### Emergency directory

Use this order for the complete 4,096 bytes. All references resolve to independently retained originals. The directory records continuing duties and cannot create authority or replace the evidence it summarises.

**Header, 256 bytes**

`magic[4]="C1E2", version:u16=1, state:u8, flags:u8, namespace:F, generation:F, authority:R, backing:R, operation:D, attempt:D, coveredPrefix:D, owner:D, exclusionAuthority:D, ordinaryCount:u16, emergencyCount:u16, obligationCount:u16, exposureCount:u16, backingCount:u16, fenceCount:u16, lastSequence:u64, Z[28]`

The header has 228 populated bytes and 28 zero bytes.

**Fences, obligations, exposures and backing**

| Entries in physical order | Bytes each | Fields in order |
| --- | ---: | --- |
| 4 fences | 128 | `kind:u8, state:u8, reason:u16, original:R, right:r, effective:T, observed:T, scope:D, authority:D, Z[28]` |
| 16 obligations, then 16 exposures | 64 | `kind:u8, state:u8, reason:u16, subject:r, original:r, authority:r, earliest:T, identity:D, Z[4]` |
| 8 backing entries | 64 | `kind:u8, state:u8, reason:u16, subject:r, original:r, authority:r, earliest:T, identity:D, Z[4]`. Here `subject` identifies the original backing position. |

The two following directories correspond to emergency observations 65 and 66. With the header and terminal the total is `256 + 4×128 + (16+16+8)×64 + 2×256 + 256 = 4,096` bytes.

**Each emergency directory, 256 bytes**

`variant:u8, state:u8, reason:K, ordinal:u16, flags:u16, original:R, custody:R, exposure:r, closure:r, admission:r, receipt:r, effective:T, observed:T, subject:D, evidence:D, remainingRights:D, authority:D, exclusion:D, generation:F, Z[24]`

The first eight bytes, six references, two times, five digests and generation occupy 232 bytes. The padding is 24.

Variant 1 direct, 2 independently admitted transmission.

For variant 1 admission and receipt references are zero. The independent protected observation is mandatory. For variant 2 actual earlier admission and receipt are required where achieved, with the corresponding adverse originals where absent.

**Terminal area, 256 bytes**

`state:u8, flags:u8, reason:K, lastOrdinary:u16, lastEmergency:u16, lastRetained:R, permanentFence:r, rights:R, exposure:R, lostCompleteness:r, custody:R, observed:T, effective:T, prefix:D, operation:D, affectedScope:D, authority:D, remainingRights:D, generation:F, Z[24]`

The populated fields occupy 232 bytes.

The header and terminal flags identify completeness loss, active effective exclusion, established extinction, remaining harmful rights, known exposure and possible exposure in bits 0–5. Other bits are zero.

The emergency directory is an independently protected summary of earlier originals. Its backing and exclusion authority must already exist before exhaustion.

### Exhaustion order

| Position | Permitted action |
| --- | --- |
| 63 | Retain only while required later observations remain funded |
| 64 | Final ordinary observation, block any action requiring unavailable subsequent ordinary capacity |
| 65 | Independently effective stop and first emergency observation |
| 66 | Independent further adverse disclosure or earlier exposure observation |
| 67 | Establish completeness loss where possible, permanent affected quarantine |

A seventeenth obligation or exposure cannot be omitted. Before reaching the sixteen-entry limit, a previously funded complete collection may be referenced through a summary entry for that population. Its actual complete membership remains independently recoverable.

Without that earlier capacity, reject a prospective new commitment. For a newly discovered actual seventeenth obligation retain its strongest surviving original in a protected adverse or emergency position, record overflow explicitly and withhold completeness. Do not overwrite an earlier entry. Permanent V follows if the whole obligation population can no longer be established.

A surviving fence record has no operational effect unless its independently controlled exclusion remains effective.

### Publication and consumer veto

### Continuing eligibility

Actual publication must have its own earlier genuine original before the wrapper which attests its issue.

Use the following order:

`P_commit checkpoint → current publication authority → reserved issue F and MT → immutable intended fields → actual consumption and issue or non-issue → original product → tag 130 → tag 37 → T1 → actual T2 and delivery → tag 50 → tag 51`

Tag 126 records the genuine 512-byte product following actual issue. Its original protected bytes and reserved issuance precede the issue observation which identifies them.

Class 77 carries 544 framed bytes. The authorised publication has its own independently funded position.

An issued adverse product cannot acquire a favourable interpretation from a zero blocker field where no aggregate exists. Preserve the actual publication kind.

For the publication template apply these rules.

- Checked zero requires applicable P, genuine accepted empty scanner findings and complete independent scanner evidence.
- Positive requires applicable accepted, unsuppressed generic findings, definitive R and express disclosure permission.
- CR, unavailable evidence and an unsupported private-only count receive unavailable public count with scalar zero.
- An already issued product survives subsequent invalidation as an original.

Retain [Publication and independent reliance](judgement-and-publication.md#publication-and-independent-reliance) eight direct observations. Authentication is the first of those eight. It is not charged a second time.

At irreversible use require the current operation, exact actual publication, recipient, successful ordered terminals, continuing eligibility, separate grant, current authority, custody, reliable time and the actual unspent right.

An actual sender, queue or intermediate holder capable of acting without another veto sets the earlier irreversible boundary.

A mapped `[98,100]` fails an expiry of 100. `[97,99]` passes the timing condition alone.

Admission of a replacement terminates the previous eligibility permanently. An unsuccessful replacement cannot revive it.

### Emergency and exclusion

Retain [Publication and independent reliance](judgement-and-publication.md#publication-and-independent-reliance) corrected 4,096-byte directory, including 28 header padding bytes and 24 padding bytes in each emergency directory and terminal area.

Use the actual pre-existing emergency positions. No additional observation is inferred from a summary count.

| Position | Effect |
| --- | --- |
| 64 | Last ordinary observation, further dependent favourable acts prevented without available ordinary evidence capacity |
| 65 | Independently effective stop and first emergency observation |
| 66 | Further protected adverse disclosure or earlier exposure |
| 67 | Completeness loss recorded where possible, permanent affected quarantine |

A seventeenth indispensable obligation requires an actual earlier funded complete collection. Without it, prevent the prospective commitment or preserve the strongest surviving adverse original and completeness loss.

If the final effective owner is lost, a surviving summary does not establish continuing exclusion. Preserve known and possible exposure, prohibit new reliance, and retain affected charges.

This follows the [continuing applicability contract](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/evidence-closure.md#decision-b--continuing-applicability-and-consumer-reliance).

### Publication

A judgement establishes the one adjudicated result under its actual authority. Publication requires separate current permission.

Require:

- An earlier actual publication template and selected recipient.
- A genuine committed judgement and `P_commit` checkpoint.
- Independent publication authority and reserved unspent right.
- Actual original tag-126 product.
- Genuine consumption or independent prevention.
- Actual issuance observation 130 and tag 37.
- The distinct class-77 frame, recipient, transport evidence and settlement views.

Use the actual 512-byte public product and 544-byte framed publication.

Checked zero requires P, successful applicable scanner coverage and genuinely accepted empty findings. A positive quantity requires definitive R, unsuppressed accepted generic findings and independent disclosure authority. CR uses an unavailable quantity.

No private disputed, suppressed or unsupported count becomes an authorised public value.

### Hosted delivery

Retain the [hosted trust requirements](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/hosted-trust.md), [evidence-closure decision](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/evidence-closure.md#L7-L32) and [qualification obligations](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/redevelopment-qualification.md#L71-L83).

The Actions adapter must independently establish the authorised caller, reusable workflow version, tested revision, policy source, planner return, selected scanner requirement, actual producer, assignment, job attempt, host identity and terminal history.

A digest, artifact filename, job status, matching output or repository identifier alone cannot establish the actual producer.

Preserve separate planning, scanning, static validation, authorised project execution and gate jobs. Candidate material cannot authorise a credentialed operation. Standard validation retains least privilege, no inherited secrets, no persisted checkout credentials and no implied OIDC authority.

Select authenticated delivery as a separately protected grant over one exact operation and attempt. Require independent verification of actual delivery, recipient, intact bytes, issuance, original producer authority, job/attempt correspondence, and gate and enclosing completion in the correct order.

The authenticated hosted supplier remains unavailable. The local design creates no shortcut around #44.

### Last veto

At the earliest transfer or exercise after which a harmful consequence cannot be prevented, the independent controlling authority must verify:

- Actual current grant and unspent right.
- Exact subject, operation, target, recipient and action.
- Applicable judgement, publication and authentic receipt.
- Successful gate and enclosing terminal order.
- Current release, policy, approval and custody.
- Applicable time, withdrawal, supersession and cancellation.
- Continuing protection, outstanding exposures and decisive adverse evidence.

Consumption and effective permission form one independently protected consequential step.

A queued actionable instruction may itself be that boundary. A later consumer API call or acknowledgement cannot move it.

A lost acknowledgement gives no repeat authority. A retrospective defect preserves the historical action and exposure, blocks further favourable reliance and requires disclosure and disposition under continuing authority.

The 64th ordinary continuing observation is usable only where all remaining indispensable duties are funded. Observation 65 establishes emergency stop and suspension. Observation 66 preserves a further independently necessary disclosure or exposure. Further indispensable loss permanently quarantines affected authority.

Retain the independently backed [emergency directory](#emergency-directory) with its original exclusion authority. Indispensable loss requires permanent affected exclusion.

No finite directory can claim complete retention of an unbounded future disclosure stream.

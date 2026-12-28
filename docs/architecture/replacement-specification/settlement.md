# Settlement

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Work from independent originals on both sides. Only actual admissions receive populated cells. The final association, field incidence, grant and total-order rules below govern generic cell descriptions. Keep presented omissions, repetitions and reversals exactly as supplied. Check against independently reconstructed membership and order. A self-consistent claim may still fail that comparison.

- [Settlement history and cell states](#settlement-history-and-cell-states)
- [Association and mapping](#association-and-mapping)
- [Fields, tables and semantic incidence](#fields-tables-and-semantic-incidence)
- [Grant membership and total order](#grant-membership-and-total-order)
- [Claim, calculation and reconstruction](#claim-calculation-and-reconstruction)

## Settlement history and cell states

The selected association revision is 4. Use settlement membership signature `C1MA` and physical revision 4. Side and view determine placement. The previous view is the actual preceding completed view of that side. The only populated admission states are 2–4.

### Logical and physical identity

For each independently issued side of a view, require these four separately indexed original products in order:

1. Fresh table opening.
2. Completed 152-byte fixed table descriptor.
3. Independent settlement membership and order original.
4. Actual tag-33 settlement original.

Use one fresh non-zero namespace and generation per side and view. Resolve the original backing, selected authority, physical interval and previous applicable tag-33 reference independently.

The table opening uses the 138-byte tag 156.

The fixed table has 1,024 cells, four bytes each, with all unused bytes zero. Cell ordinals are assigned consecutively in original independent observation order for that account. Preserve the initial admission-to-cell association for every existing member.

A discovered concealed admission receives the next available reconstructed cell. It does not change the earlier cell mapping or fill an earlier chronological gap by renumbering. The historical account preserves its actual originally known membership.

| Order | Definition |
| --- | --- |
| Physical | Reserved transfer position and physical cell's own backing |
| Discovery | Actual protected observation sequence, then chronological indexed ordinal |
| Effective | Established effective sequence or time, then independently attributable original order and discovery ordinal |

An asserted earlier ordinal with uncertain authenticity remains a claim. It cannot reorder independently established occurrences. Unresolved indispensable ordering prevents favourable closure.

The proposed tag-33 body uses variant `u8`, two `u32` counts, one 66-byte Slice and two `R` references, giving 83 bytes. Its coverage and exact physical generation are independently checked against the earlier descriptor.

### Recovery and exhaustion

No view is current until its earlier coverage, both applicable independently issued sides, custody, placements and authentic predecessor relationships have been verified.

A partially published view remains an incomplete actual history. A torn index, missing side, unknown generation, overwritten extent or unsubstantiated earlier relationship cannot provide a favourable current interpretation.

An earlier sound view cannot restore an opportunity consumed subsequently.

On exhaustion of a selected view class, prevent the next dependent act requiring that class. If the fact already occurred, preserve the strongest independently available adverse original and its affected charges. Use L before judgement, or H with V after judgement, where the indispensable settlement history cannot be established.

The 86 additional pairs are a deliberately bounded construction. A supplier requiring another separately immutable change between the stated boundaries needs its own earlier selected and charged provision.

An actual AD retains its unique original identity, actual global chronological admission ordinal, MT relationship where genuine, observed authority and effective admission time. The independent observation of discovery is a separate original. The occurrence identity has no universal settlement-cell number.

Retain independently authenticated associations for each account’s first inclusion of that AD.

Use the following 120-byte append-only association body.

| Width | Fields |
| --- | --- |
| 8 | Revision `u8`, side `u8`, cell `u16`, authenticated chronological AD ordinal `u32` |
| 40 | Ten earlier references in the order below |
| 16 | Effective and discovery sequences |
| 24 | Effective and discovery times |
| 32 | Stable original AD identity |

The ten references identify occurrence, discovery observation, previous association on that side, MT, LT, backing, PG, authority, custody and original chronological-order evidence.

Use side 1 historical and 2 reconstructed. The predecessor is absent only for the first member. LT and PG require the actual applicable transfer type. An absent MT in a revealed unauthorised history requires the separately established adverse occurrence relationship. It cannot manufacture a lawful admission or ticket. A claimed ordinal lacking authenticated original-order evidence remains an adverse claim outside the positive association variant.

Use `j/31` for the historical association and `j/32` for the reconstructed association. This makes [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) two supporting settlement relationships explicit. They are issued before the first dependent settlement view of that side. They cannot be overwritten by later settlement assessments.

Each side assigns the next consecutive cell in its own protected inclusion order. A later view references the existing association. The earlier protected chronological directory and association predecessor links supply the ordered crosswalk. The view’s ordered association digest covers the exact verified chain through its covered boundary. The independently verified maximum is 1,024 associations per side.

Keep original order, discovery order, account inclusion order and physical location distinct. A retrospective effective-order vector can change across views. Existing associations cannot.

**Discriminator.** Consider independently established original order A, X, Y, with actual AD ordinals 1, 2 and 3. A is initially known. X was concealed and is independently discovered before Y. Y is then admitted solely under an independently surviving adverse-containment authority. The assumed earlier control must genuinely permit Y despite the ordinary fence.

| Boundary | Historical account | Reconstructed account |
| --- | --- | --- |
| Earlier view | A at 0, remaining cells zero | A at 0, remaining cells zero |
| X independently disclosed | A at 0 | A at 0, X at 1 |
| Actual Y | A at 0, Y at 1 | A at 0, X at 1, Y at 2 |

The historical account preserves its originally observed admissions. The independently identified gap and its disclosure remain separately recorded. No historical AD is renumbered.

The four publication pairs remain dedicated to actual publication admission, delivery, receipt assessment and transport disposition. An independently authorised continuing observation **may interleave** those boundaries.

Physical pair number determines allocation only. Actual predecessor relationships and protected chronology determine the next view.

Before a still-preventable dependent act, apply any newly credible contradiction immediately. Reserve and consume a separate continuing observation and its applicable settlement pair when required. Do not postpone an effective veto while waiting to finish the illustrative publication sequence.

The earlier eight favourable observations retain their identities in that history. An intervening new event consumes the next actual position. It cannot be treated as one of those eight merely because it occurs in the same interval.

### Comparable settlement associations

Keep [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) independent 120-byte physical association originals and their immutable predecessor chains.

For the common semantic comparison, derive each account's ordered mapping from its actual protected earlier associations. The substantive member contains:

- Stable original AD identity and authenticated original admission ordinal.
- Applicable original MT, LT, backing and PG identities.
- Original authority and custody relationships.
- Effective occurrence and actual discovery relationships.
- The corresponding four-byte cell and substantive discrepancy relationships.

Resolve references to their verified logical identities. Bind the ordered sequence of stable AD identities corresponding to the populated cells and the independently verified effective-order permutation.

A cell's physical address, side discriminator, wrapper issuance, predecessor record reference and account-specific table namespace are independently checked physical properties. They do not enter the common preimage as competing physical identities.

A substantive difference in original order, actual membership, creation, entitlement, settlement state, dispute or affected obligations must survive the projection.

In [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) A, X, Y example, the historical mapping contains A and Y. Reconstruction contains A, X and Y. Y retains its original AD identity and ordinal despite its different account cell. The missing X remains a genuine discrepancy. Comparing entire physical association bodies would also report irrelevant differences for A.

Preserve the supplied claim as actually issued. Define:

- $S$ as its supplied identity.
- $C$ as the independent calculation over the exact supplied semantic contents.
- $R$ as the independent reconstruction over the authoritative original population at the same covered boundary.

Require $S=C$, $C=R$, independently complete authorised scope and valid physical custody of each side.

A faithfully encoded false claim can give $S=C\ne R$. An omitted refused proposal, hidden second observation or genuinely unmatched delivery must survive independent reconstruction. An unavailable indispensable chronological relationship prevents positive closure even if identities agree.

No stopped prefix acquires a successful completion seal.

### Admission associations and views

Use [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) exact 120-byte tag-143 association.

The historical and reconstructed sides have different physical issuances, predecessor references and table namespaces. Each preserves the actual original admission identity, authentic ordinal, MT, LT, backing, PG, authority, custody, original occurrence, discovery evidence and ordering relationship.

The two associations occupy the applicable T slots 31 and 32.

The immutable view schedule is:

| Pair | Purpose |
| --- | --- |
| 0 | Initial pre-judgement original and reconstructed settlement |
| 1–16 | Additional independently necessary earlier adverse or correction boundaries |
| 17 | Publication admission |
| 18 | Actual publication delivery |
| 19 | Actual publication receipt assessment |
| 20 | Publication transport ownership disposition |
| 21–84 | Sixty-four ordinary continuing observations |
| 85–86 | Independent emergency observations |

Use C20 address `8i+4a+t`, where pair `i` is zero-based, side `a` is 0 historical or 1 reconstructed and `t` is 0–3.

The four ordered products are opening, 152-byte table descriptor, 3,072-byte membership original and 83-byte tag 33.

Use [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) membership header, vector and bitmaps.

The earlier tag-33 relationship is the actual preceding completed view on the same side. It does not follow numerical pair order.

The physical cell extent for pair `i` is

```math
[8,192i,\ 8,192(i+1))
```

relative to Y7's settlement region.

The historical side occupies the first 4,096 bytes and the reconstructed side the second.

The full reservation is

```math
87(8,192)=712,704.
```

The indexed population is

```math
87(8)=696.
```

Membership bodies consume 534,528 actual supplementary bytes within the applicable indexed reservations.

Every side uses its own fresh table namespace and generation. Every unpopulated cell is zero. Every populated cell resolves one genuine original association or the separately typed adverse admission claim.

Apply these additional rules.

A complete actual occurrence with failed preservation is delivered, state 3, with the applicable delivery or ownership discrepancy. An independently established short reception uses state 4.

Unresolved creation does not establish delivery. An independently disproved receipt retains its original history and changes the effective reconstructed interpretation to unsubstantiated with the appropriate dispute bit.

A later genuine receipt updates only the new applicable view. Earlier invalidity and discrepancies remain.

### Settlement membership

Use the 3,072-byte tag-144 body below with the [C20 side locations](#separate-physical-settlement).

Select the following exact header:

| Offset | Contents |
| --- | --- |
| 0 | ASCII `C1MA` |
| 4 | `u16(4), side:u8, status:u8` |
| 8 | `pair:u16, members:u16, admissions:u16, validated:u16` |
| 16 | `previous:r, opening:R, descriptor:R, coveredOrdinal:u32` |
| 32 | `coveredSequence:u64` |
| 40 | Actual issuance `F` |
| 56 | `authority:R, custody:R` |
| 64 | Six `D` operands in the view-header order below |

Use encoded side 1 historical and 2 reconstructed. Status 1 means established, 2 disputed, 3 incomplete and 4 stopped. The first view on each side has `previous=0`. Subsequent views reference the actually preceding completed same-side tag 33.

The six digests identify the operation, attempt, covered protected prefix, ordered stable associations, effective-order permutation and complete interpretation relationships respectively.

The 1,024-entry effective ordering vector starts at offset 256. Use zero-based `u16` member ordinals, a complete bijection over the populated prefix and zero unused cells.

The unpaid and contradiction bitmaps begin at offsets 2,304 and 2,432. For member `i`, use byte `floor(i/8)` and bit `7−(i mod 8)`. Zero every unused bit. Bytes 2,560–3,071 remain zero.

Unpaid means an actual admission without exactly one substantiated valid receipt at that view. A contradiction is independently established under [Admission and independent comparison](delivery.md#admission-and-independent-comparison) and includes the applicable discrepancy relationship. Non-admission claims cannot create a debt.

For tag 143 retain [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) 120-byte body, including the authentic chronological AD ordinal, immutable inclusion cell, issuer and independently established original ordering. The physical inclusion cell remains local to its side.

The per-side order is opening, complete kind-16 descriptor, tag 144, then tag 33. Both dimension references in tag 33 resolve to the same earlier tag 144 under their different registered meanings.

### Separate physical settlement

There are 87 immutable pairs.

| Pair | Purpose |
| --- | --- |
| 0 | Original pre-judgement settlement |
| 1–16 | Additional earlier adverse and correction boundaries |
| 17 | Publication admission |
| 18 | Publication delivery |
| 19 | Publication receipt assessment |
| 20 | Publication transport ownership disposition |
| 21–84 | Ordinary continuing observations |
| 85–86 | Independent emergency observations |

Each pair has eight product productions in C20. For address side $a=0,1$, use local fields `4a…4a+3`.

The order is tag 156 opening, 152-byte kind-16 descriptor, tag 144 membership, 83-byte tag 33.

Each pair reserves 8,192 external bytes in Y7. The historical side occupies the first 4,096 bytes and reconstruction the second. Total settlement backing is 712,704 bytes, leaving 335,872 bytes of its dedicated 1 MiB subdivision disabled.

Retain each admission's actual authentic chronological ordinal. T31 and T32 are the respective actual physical tag-143 records. Their independently assigned cell indices are stable within their sides.

Later admissions, including independently discovered concealed admissions, acquire new inclusion indices. No admission is renumbered to make histories agree.

The previous-view reference always means the actual preceding completed view of that side. Thus for the sequence `0,17,21,18,19,22,20`, pair 22 follows 19 and pair 20 follows 22.

### Cells and membership header

Use [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) four-byte cell.

| Byte | Required values |
| --- | --- |
| 0 | Admitted 2, delivered 3, partial 4. Value 1 cannot populate a cell |
| 1 | Valid positive, valid negative, missing, invalid, unsubstantiated, values 1–5 |
| 2 | Retained, independently released, disputed, unavailable, values 1–4 |
| 3 | [Admission and independent comparison](delivery.md#admission-and-independent-comparison) dispute bits for original, delivery, credentials, receipt, timing, correction, ownership and other |

A wholly unused cell is zero. Admission state 1 has no populated use in this selection. An unverified admission remains a discrepancy outside the cell population.

Use the 3,072-byte membership body above with signature `C1MA` and revision 4.

Retain its header offsets, 1,024-entry effective-order permutation, unpaid and contradiction bitmaps and zero tail.

The six header digests are, in order:

1. Actual operation logical identity.
2. Actual attempt logical identity.
3. `H("d10-view-prefix", originalNamespaceF || originalGenerationF || lastOrdinal:u32 || lastSequence:u64 || scopeD || count:u32 || orderedOriginalLogicalDs)`.
4. `H("d10-view-associations", u32(n) || orderedA_i)`.
5. `H("d10-view-order", u32(n) || orderedEffectiveIndices:u16)`.
6. `H("d10-view-interpretation", u32(n) || orderedB_iInEffectiveOrder || otherDiscrepanciesD || statusFlags:u8 || unpaidBitmap || contradictionBitmap)`.

`statusFlags` has independently established disputed, incomplete and stopped bits 0–2. All other bits are zero.

The compact status priority is stopped 4, disputed 2, incomplete 3, established 1. Preserve simultaneous adverse flags in the sixth digest and original supporting observations.

Admission and validation counts follow actual ADs and uniquely substantiated ADs respectively. A non-admission claim contributes neither.

For cell ordinal $i$, bitmaps use byte $\lfloor i/8\rfloor$ and bit $7-(i\bmod 8)$. Unused cells, permutation entries and bitmap bits are zero.

The effective permutation must be a complete bijection over the populated associations. A material uncertainty in true order cannot be resolved favourably by a display tie-break.

## Association and mapping

### Settlement preimage

For a genuine admission define the stable `Association` preimage as

`u8(1), originalAD:D, authenticOrdinal:u32, MT:?D, LT:?D, backing:D, PG:?D, authority:D, custody:D, effectiveOccurrence:D, originalDiscovery:D`.

Use each original's independently established logical value. In particular, preserve the actual AD's chronological ordinal.

For an adverse claim lacking an authenticated actual admission use

`u8(2), originalSource:D, scope:D, discovery:D, claimedOrdinal:?u32, assessment:D`.

This cannot acquire an actual AD identity or entitlement. An actual unauthorised admission remains a genuine actual admission with its separately recorded authority failure.

Define

```math
A_i=H(\text{"d8-association"},\text{Association}_i).
```

For discrepancy collection `i` use `H("d8-discrepancies",u32(count) || orderedDiscrepancyDs)`.

Every discrepancy identifies the genuine earlier contradictory, unsubstantiated, missing or adverse original. An established empty discrepancy collection has a real zero-count identity.

The stable cell preimage is

`A_i || admission:u8 || receipt:u8 || ownership:u8 || disputes:u8 || discrepancyD`.

Define `B_i` under `d8-cell` over that preimage.

Let `n` be the populated count, `A[0…n−1]` the actual protected association inclusion sequence and `π` the independently verified effective-order permutation of those cells.

The common settlement mapping identity is

`H("d8-settlement", u32(n) || A[0]…A[n−1] || u32(n) || π[0]:u16…π[n−1]:u16 || B[π[0]]…B[π[n−1]] || otherDiscrepanciesD)`.

The last collection covers consequential discrepancies not attributable to an admitted cell.

For each field-4 member require the actual association and corresponding cell. Its substantive member operand is the `B_i` above. The common field-4 identity additionally binds this complete settlement mapping identity.

Neither the physical side, wrapper predecessor, association wrapper issuance, local cell address nor side-specific table namespace enters `A_i` or `B_i`. Authenticate all of them independently.

### Unknown source

Revise tag 152 to encode an explicit source-known discriminator.

Use the following body:

`revision:u16=2, sourceKind:u8, state:u8, sourceKnown:u8, flags:u8, observer:P, sourceIssuer:u16, originOrdinal:u16, sourceGeneration[16], sourceOccurrence:F, sourceOriginal:R, originalSubject:r, effectiveSequence:u64, discoverySequence:u64, effectiveClock:r, effectiveTick:u64, discovered:T, K, Z[2]`.

The actual observing authority is mandatory. Its authentic issuance and original access are independently established.

Flags bits 0–2 identify effective sequence, effective time and established source-local order. All other bits are zero.

For an established source, require its genuine issuer, generation, source occurrence and applicable original ordering relationships.

For an unresolved actual source:

- Use source kind 8 and `sourceKnown=0`.
- Set source issuer, source generation and unknown origin ordinal to zero.
- Zero inactive effective sequence, clock and tick.
- Retain the independently issued adverse occurrence `F`, the genuine original observation and actual observer attribution.
- Require the applicable adverse diagnostic.
- Preserve separately any actual independently established subject relationship.

The indexed relationship record's source attribution in this unknown case identifies the observer and its generation as the origin of the **observation**. It cannot be interpreted as an authenticated source actor or source generation.

Order known unmatched groups by source kind, actual issuer, generation and occurrence. Order unresolved groups by source kind, independent observer, authenticated observation generation and adverse occurrence identity. Apply [Grant membership and total order](settlement.md#grant-membership-and-total-order) actual effective and discovery order within the group.

An unresolved source never acquires an AD, correction right, successful issuance, positive coverage or settlement credit.

One refused proposal witnessed twice retains one act and two observations. Two independently exercised proposals retain distinct acts regardless of identical supplied bytes.

**For field 4 alone, the common member operand is exactly $B_i$.**

The field is

```math
H(\text{"d8-seal-field"},
u8(4)\Vert u32(n)\Vert B_{\pi(0)}\ldots B_{\pi(n-1)}
\Vert mappingD).
```

No physical relationship number, wrapper issuance or side-specific physical address enters that member preimage.

Authenticate T31 and T32 separately as the genuine physical associations. Require the common logical mapping to correspond to each.

Consequently:

- One association produces a 106-byte mapping preimage and a 69-byte field preimage.
- A genuine wrapper-only change can preserve common equality.
- Receipt 1 changed to 5 changes the 68-byte cell preimage.
- Historical `A,Y` and reconstructed `A,X,Y` retain the actual authentic ordinal of Y and give different mappings.

The only populated T31 or T32 association is [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) 120-byte tag 143 for an actual established AD. It retains the genuine chronological AD ordinal and all ten earlier reference relationships.

The two sides use their own inclusion order, predecessor, physical issuance, local cell address and applicable original access.

For a genuine adverse claim lacking an authenticated admission:

1. Preserve the actual supplied original, its observer, effective or claimed history and discovery.
2. Record the actual known or unresolved source relationship under 152, using C23's delayed group or its specifically identified C32 class-10 owner.
3. Preserve the [Association and mapping](settlement.md#association-and-mapping) discriminator-2 association preimage as a typed adverse discrepancy.
4. Include that discrepancy in the ordered `otherDiscrepanciesD`, fields 2 and 3, and the applicable correction or exposure field.
5. Keep the authentic AD count, cell count, validation count and debt contribution for this observation at zero.
6. Retain the unsupported claim's integrity consequence.

A subsequently established actual admission receives its own original AD identity, authentic chronological ordinal and next actual inclusion index. Its association references the earlier discrepancy. The first claim is never erased.

An actual unauthorised admission established by genuine original evidence still receives its actual admission relationship with the authority failure.

For an unresolved source use tag 152's source kind **8**, `sourceKnown=0` and actual observing authority. Its *semantic member kind* is **7**. This supersedes any use of 8 as the semantic member kind for that case.

### Stable substantive cells

Keep [Association and mapping](settlement.md#association-and-mapping) field-4 construction for actual associations.

```math
A_i=H(\text{"d8-association"},Association_i)
```

```math
B_i=H(\text{"d8-cell"},
 A_i\Vert admission_i\Vert receipt_i\Vert ownership_i
 \Vert disputes_i\Vert discrepancyD_i).
```

Use [Association and mapping](settlement.md#association-and-mapping) explicit mapping preimage with inclusion-ordered $A_i$, complete effective-order permutation, effective-order $B_i$ and the amended `otherDiscrepanciesD`.

The independently observed non-AD discrepancy changes the mapping even when there are zero populated cells.

Use the existing 3,072-byte tag 144 as amended in [Logical record register](catalogue.md#logical-record-register). Preserve the separate unpaid and contradiction bitmaps, actual prior view and six [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) header purposes.

The status precedence remains `4 > 2 > 3 > 1`.

Tag 33's two applicable debt and contradiction references resolve the membership original in their respective registered meanings. The two positive association wrappers are never field-4 members.

## Fields, tables and semantic incidence

A separately issued act with two observations has three incidences. If the first observation alone establishes the act and a second observes it, there are two. A control mirror alone cannot create a new act. The common comparison revision is 5. Field 5 includes applicable T37 and T75 in unpaid histories and its bound is 63,400.

### Common supplied and independently reconstructed seal

Retain original tag 33 and the original supplier's actual seal claim as distinct earlier records. The supplier must select a covered earlier evidence boundary before issuing the claim.

Define the earlier covered extent `C₀` as the last actual protected ordinal and sequence through which the substantive settlement and closing claims are asserted. It excludes the subsequent original seal record.

The original supplier retains the actual covered extent, its earlier prefix identity, scope, claimed ordered admissions and receipt history, original settlement projection, producer obligations, closure facts, retirement, remaining rights and stop assertion.

Use these exact logical comparison fields in order.

| Field | Logical representation |
| --- | --- |
| Comparison revision | `u16(5)` |
| Operation | D |
| Attempt | D |
| Contract set | D |
| Selected profile | D |
| Evidence scope | D |
| Covered namespace and ledger generation | F, F |
| Covered last ordinal and sequence | `u32`, `u64` |
| Covered earlier ordered evidence identity | D |
| Expected producer and route set | D |
| Ordered admissions | D |
| Ordered delivery and receipt relationships | D |
| Four-byte settlement projection | D |
| Ordered unpaid obligations | D |
| Ordered corrections and effects | D |
| Producer closure projection | D |
| Workload and session retirement projection | D |
| Residual ownership and capacity projection | D |
| Remaining harmful rights and exposure projection | D |
| Applicable stop | `?D` |

The comparison identity is `H("seal-common",orderedFields)`.

The following do not enter the common preimage:

- Variant-specific sealer or reconstructor identity.
- Their separate issuance F.
- Physical record ordinals used solely to locate the two wrappers.
- The subsequently issued tag-32 wrapper.
- The later `P_seal` checkpoint.
- The later decision or judgement.

Each omitted field still requires separate authentication and appropriate authority.

Preserve three different objects:

1. The **actual supplied claim and its supplied identity**.
2. An independent calculation over that supplied claim's retained earlier contents.
3. An independent reconstruction from the actual original evidence and independently established settlement.

Compare the first against the second, and the second against the third. Require exact agreement of the covered extent with its authorised expected scope.

A wrong supplied seal followed by a correct reconstruction fails the first comparison or the common projection comparison. It cannot be laundered through recomputation.

`P_seal` covers the original supplied claim and earlier settlement. After that checkpoint establish the two independent tag-32 wrappers and reconstructed tag 33 as applicable.

A stopped history has no successful completion seal. Use the observed and reconstructed stopped variants with actual tag 31, known debt and remaining obligations. A false favourable seal alongside a genuine stop is an adverse original.

Then establish tag 89, `P_final`, its checkpoint, and the later tag 35.

### Semantic tables

Add **[Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) table kind 18**, semantic membership.

- Width 16.
- Maximum 65,536.
- Fixed Slice length 1,048,576.
- Populated cells zero through count minus one.
- Unused cells entirely zero.
- Encoded side `a+1` for address side `a=0,1`.

For field `f=1…11`, Y6 table ordinal is `11a+f−1`. Its relative byte start is that ordinal multiplied by 1,048,576.

Retain C21 base `46a` and use positions `46a+4(f−1)+t`, `t=0…3`.

| t | Product |
| --- | --- |
| 0 | Earlier scope, table opening and independently established membership-completeness basis |
| 1 | Tag 145 |
| 2 | Actual closure and count observation |
| 3 | Independent physical and logical verification |

The earlier opening carries the [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) `TableOpen` operands and an authenticated evidence of the exact earlier authorised population being enumerated. Its completeness assertion must concern the relevant original population.

For the supplied side, authenticate the actual enumeration supplied, while independently assessing its agreement with the authorised scope. A faithfully preserved false list can be complete as a supplied list and incomplete against the authorised originals.

For reconstruction, derive membership solely from the earlier independently authenticated obligation and original histories.

Use the inherited 152-byte descriptor followed by

`revision:u16=4, field:u8, side:u8, coveredBoundary:R, previousTable:r, completeness:R`.

Tag 145 is 168 bytes. The first table's `previousTable` is zero. Each subsequent table references the preceding field's same-side tag 145. The `completeness` reference is the actual earlier opening-and-completeness product at offset zero. If that relationship requires a distinct original, it must already exist and be resolved by the opening.

The physical descriptor retains [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) namespace, original opening, generation and member-identity rules. Physical table identity and common substantive identity remain separate.

Tag 146 has a 164-byte body with revision 4 and encoded side 1 or 2. Its eleven table references and counts are in ascending field order. C21 offsets 44 and 45 per side contain the root and its independent verification.

The root contains the actual supplied or independently reconstructed common identity. The genuine issuance `F` remains a physical authentication operand.

The root, tag 146, contains:

`revision:u16=4, side:u8, state:u8, boundary:R, authority:R, scope:R, eleven table R values, eleven u32 counts, suppliedOrReconstructedD:D, issuance:F, observed:T`.

The root occupies 164 bytes.

### Exact membership grammar

Use kind 18, width 16, maximum 65,536, separately for every field and side.

The member is

`subject:r, occurrence:r, observation:R, relationship:u16, state:u8, memberKind:u8`.

Its kinds are selected subject, selected right, actual act, independent observation, established absence, inapplicability, unmatched adverse source and authoritative collection, values 1–8.

The following selection applies to both readers.

- Start from independently established earlier authorised subjects and their original selection order.
- Include each selected subject once, each distinct selected right once, each distinct actual act once and each independently issued applicable observation once.
- Use the actual original P as the referenced observation. A V validates that P physically. Physical verification alone does not generate a second substantive member.
- Distinct substantive checks have their own P records, including G facet 6 and actual independent actor, recipient, comparator or disposal observations.
- Where the first observation alone establishes an act, it supplies the act member. For a separately issued act include that original as kind 3 and every independently issued observation as kind 4.
- A genuine established absence or inapplicability supplies its own member. Absence of a record never establishes the absence finding.
- A repeated immutable reference to an already represented fact produces no new member.
- A repeated supplied list entry is preserved in the supplied list and obstructs successful correspondence.
- The reconstructed population deduplicates genuine original identity only, preserving every independently issued observation.

### Unknown sources

Retain [Association and mapping](settlement.md#association-and-mapping) 96-byte tag-152 body and explicit `sourceKnown`.

An unresolved genuine source is kind 8 with no fabricated source issuer, generation, origin ordinal or effective identity. Preserve the genuine observer, independent adverse occurrence, discovery, original source observation and diagnostic.

Order known unmatched groups by original kind, issuer, generation and occurrence. Order unresolved groups by kind, independent observer, observation generation and actual adverse occurrence.

An unresolved original obtains no AD, correction right, processing credit or settlement discharge.

### Table and common identity

C21 has 46 productions per side. For field `f=1…11`, local offset `4(f−1)` selects:

1. Actual earlier table opening and independently established scope/completeness basis.
2. Tag 145.
3. Closure and count.
4. Independent physical and logical verification.

Offsets 44 and 45 select tag 146 and its independent verification.

Y6 table ordinal is `11a+f−1`, address side `a=0,1`. Each table occupies 1,048,576 bytes.

Tag 145 retains [Fields, tables and semantic incidence](settlement.md#fields-tables-and-semantic-incidence) 168-byte format with revision 4. Tag 146 retains its 164-byte format with revision 4.

The supplied side authenticates the literal supplied list, including its order, omissions, repetitions and false claims. Reconstruction independently derives the required population from actual earlier authorisations and original histories. A complete acquisition of a false supplied list does not establish completeness against the authorised population.

Traverse every populated member and its references. A full table may require 196,608 reference traversals. This is a registered table traversal, independent of the ordinary dependency-entry limit.

For fields other than 4, use [Claim, calculation and reconstruction](settlement.md#claim-calculation-and-reconstruction) registered member identity, binding the substantive field, family, stable relationship, kind, state, subject, occurrence and observation identities.

For field 4 apply [Association and mapping](settlement.md#association-and-mapping) exclusively.

For field 11 require exactly one established outcome. Use `H("d8-stop",disposition:u8 || field11D)` with disposition 1 for actual stop and 2 for independently proved absence. Both have a present optional outer operand.

An empty stop slot cannot establish the favourable outcome.

The no-stop observation must be obtained under an independently protected cut that includes every accountable event through the last covered sequence. An event intervening between a proposed no-stop observation and the cut requires reassessment. If the actual verified absence cannot cover that final interval, the favourable common identity is unavailable.

Use `d8-covered` over the shared original namespace, generation, last substantive ordinal, last original sequence, scope, count and ordered original logical identities. Its preimage occupies `80+32n` bytes.

The two physical populations retain distinct ledger origins, wrapper issuances and physical verification histories. Each requires an authenticated crosswalk to those same original covered coordinates.

The outer `seal-common` preimage is [Fields, tables and semantic incidence](settlement.md#fields-tables-and-semantic-incidence) ordered fields with comparison revision 5, the common boundary, fields 1–10 and the present stop identity. Its size is 591 bytes.

Require agreement of the supplier's authentic claim S, independent evaluation of that supplied claim C and independent reconstruction R.

```math
S=C=R.
```

Agreement is necessary. Actual authority, population completeness, custody, temporal eligibility, all required non-membership checks and the physical correspondence of both sides remain separately necessary.

A field contains only the terminal substantive incidences declared below. Every terminal still requires complete earlier dependency verification. Such verification does not automatically insert every dependency into every field.

The selection is a union over the following original kinds.

| Kind | Selected incidence |
| --- | --- |
| 1 | Original authorised subject declaration |
| 2 | Distinct original right |
| 3 | Actual act and its first genuine establishing observation |
| 4 | Separately issued substantive observation |
| 5 | Independently established absence |
| 6 | Independently established inapplicability |
| 7 | Unmatched actual source or unsupported actual claim |
| 8 | Individually authoritative original collection |

For one actual act with no independently separate act original, its first genuine establishing observation supplies one combined kind-3 incidence. Each other independently issued observation supplies one kind-4 incidence.

For an actual separately issued act original, that original supplies kind 3. The independently issued observations remain kind 4. An effective control event is the actual control act. Its tag-150 mirror supplies the authenticated crosswalk, without a second control-act incidence.

A separately issued AD observation of that independently controlled transition is a different substantive observation. It does not create a second admission.

A reserved grant and actual transition are distinct. The grant is kind 2; the act is kind 3 even though they identify the same right F.

A unique observation serving several selected purposes in a field has one incidence for its registered original purpose. A newly issued assessment of the relationship is a separate incidence.

A selected subject's initial declaration is its kind-1 incidence. An independent observation verifying that declaration is kind 4. Its named association alone cannot create a second selected subject.

When the same original is encountered by several selectors, use the originating relation of [Record registry and masks](catalogue.md#record-registry-and-masks) and deduplicate by genuine original key. Keep an original supplied duplication literally on the supplied side.

### Physical member and independent grants

Retain the 16-byte member

```text
subject:r, occurrence:r, observation:R,
relationship:u16, state:u8, memberKind:u8
```

The ordinary relationship is the one-based originating P facet for its actual family and group. Resolve its stable original relation under [Record registry and masks](catalogue.md#record-registry-and-masks).

Use reserved values `8000`–`9fc9` hexadecimal for the 8,138 independently protected grants, with relationship `8000 + e` hexadecimal.

A transition uses its tag-150 mirror's ordinary relationship and independently resolves the actual transition event D, original grant and effective occurrence.

The common semantic identity uses [Claim, calculation and reconstruction](settlement.md#claim-calculation-and-reconstruction) field, family, registered relationship, kind, state, subject, occurrence and observation construction. The registered relationship for C32 is its *originating* facet, with the complete [Record registry and masks](catalogue.md#record-registry-and-masks) relation in the substantive observation identity.

An unresolved source has a zero subject only when it genuinely lacks an independently established subject. A known act uses its actual earlier occurrence. A first establishing observation uses its own R for the occurrence where necessary.

A C33 grouping page never supplies an authoritative collection member by its page identity. The separately registered original collection declaration supplies that member.

### Authoritative collections

The following is the exclusive selection of kind 8.

* Original registered source, membership, contribution and inventory collections with separately issued scope or completeness authority.
* Independently selected constraint, route, predicate, actor, account-part and release collections.
* Independently observed custody writer and original inventories.
* Independently issued producer histories and active rights inventories.
* Original comparator, correction, unpaid, contradiction and remaining-rights collections where their constitution is itself asserted.
* The actual independently issued transport extent and handle populations.

The separately named primary collection, including 86 or 122 where it is itself the authoritative assertion, supplies one kind-8 incidence. Separate original constituents retain their own requisite incidences under the selectors.

A typed table merely recording an earlier authoritative population, a 155 internal node, a computational grouping page, an authentication wrapper or an automatically derived decision summary does not create another original.

For an authoritative C33-backed collection include one root declaration incidence through its actual owning P or, for an ordinary directly owned 155 list, its root P. Exclude subordinate pages and leaves from additional incidence. Traverse them all.

A replacement collection with identical members and a different authentic authority, order assertion or issuance has a different original identity.

### Exact field selectors

The following notation specifies finite sets.

* $Q(F)$ means the reached substantive P originals of the named central families or subjects, through the covered original boundary.
* Include C32 originals whose originating parent lies in that set.
* Include separately authoritative C33 collection declarations whose originating parent lies in that set.
* Exclude bare references, physical-only wrappers, V, inactive products, derived page structures and subsequent closure computations.
* An independently issued association or check is substantive. Resolve it according to [Fields, tables and semantic incidence](settlement.md#fields-tables-and-semantic-incidence).
* $T(S)$ means the reached substantive transport positions with one-based local positions in $S$.
* $G(t)$ means the independently established transport grants of the indicated zero-based control kinds. Use all earlier issued grants unless a selector restricts their subjects.

The pre-judgement cut does not include later actual publication or consumer histories simply because their earlier grants exist.

| Field | Terminal population |
| --- | --- |
| 1 | $Q(C0–C8,C30,C31)$, T20 and T33–40, G(0) |
| 2 | For each authentic AD, T1,2,18,20,22,24,37,75 and its grant G(2). Include independently acquired adverse admission claims and applicable unmatched source and discovery observations |
| 3 | T1–8,11–24,27–30,41–54,65–72,76–79. Include all G(0–7), and $Q(C22,C23,C26,C28,C29)$ |
| 4 | Exactly one $B_i$ per actual association in effective order, with the complete mapping extension |
| 5 | The field-2 actual admissions lacking exactly one valid substantiation, their field-3 receipt and independent failure observations, applicable later disproof and their associated discrepancies |
| 6 | $Q(C22,C17\ G48–55)$, the selected original T2 for each bound right, all eight grants per correction reservation, and every actual correction-related T, subsequent assessment, refused or unmatched proposal and applicable continuing consequence |
| 7 | $Q(C8,C17,C22,C23,C24,C28,C29,C31)$, T9–10,25–26,55–64,79–80, G(6,7) |
| 8 | $Q(C9,C10,C11,C13–C17,C24,C29)$, T7–10,13,24–26,55–64,69–72,76,79–80, G(3,6,7) and principal grants 18–27 in the catalogue one-based principal order |
| 9 | $Q(C0,C2–C4,C8,C9,C13–C17,C23,C24,C26,C28–C31)$, T9–10,13,24–26,55–64,67,79–80, G(6,7), principal grants 1 and 2 |
| 10 | All reached central substantive P originals, all 8,138 independent grants and T7–10,13,18,20,24–30,55–64,67,73–80 |
| 11 | The genuine first applicable 31 or the genuine complete no-stop at C17 G62.5 |

In this table T11–24 includes the applicable data and auxiliary positions. T65–72 includes the receiver collection, original acquisition, receptor, source and vector relationships. The field-3 total is 52 possible positions per transfer.

The assignment, material and native supporting relationships excluded from field 3 appear under fields 1, 7, 8, 9 and 10 as selected. Their independent verification remains mandatory wherever any field relies on them.

For field 6 the correction-related transport population is confined to the eight correction reservations, sixteen adverse offers, sixteen shadow reservations, nine authorised containment reservations and the eight identified earlier target transfers. Only their relevant actual relationships are included.

Use all reached substantive assessment originals concerning those histories in the designated C22, C23, C26, C28 and C29 populations. A refused proposal's original account and its actual observed refusal both survive.

### Incidence bounds

The bounds count independently protected grants separately from ledger products. They make no inference from the favourable trace.

For field 3 the constrained central maximum is

```math
576+1,350+1,580+1,808+1,024=6,338.
```

Even charging the entire C32 and C33 populations as additional incidences gives

```math
52(875)+7,000+6,338+2,016+4,096
=\boxed{64,950}.
```

The remaining 586 positions are unassigned headroom.

For field 10 the conservative maximum is

```math
33(875)+28,304+8,138
=\boxed{65,317}.
```

The remaining 219 positions do not confer another entitlement.

Fields 1, 7, 8 and 9 use at most 25 direct transport positions, at most all central P and at most all independent grants.

```math
25(875)+28,304+8,138=58,317.
```

Field 6 has at most 57 relevant transfer identities. Even assigning all 80 positions of all 57, every central product and all independent grants gives

```math
57(80)+28,304+8,138=41,002.
```

Field 4 remains at most 1,024. Field 11 has one established outcome.

An independent check of physical membership capacity remains necessary for an adverse supplied list. A supplied population exceeding 65,536 is not a valid completed semantic table. Preserve its actual bounded original or adverse prefix and the applicable excess. Never truncate it into an apparently complete claim.

## Grant membership and total order

### Original resolution

Retain [Independent inventory and events](control-and-recovery.md#independent-inventory-and-events) and [Controls, contingency and exposure](control-and-recovery.md#controls-contingency-and-exposure) independent inventory, 128-byte originals and event addresses.

Let `X` be the earlier local P reference to C30 G27.2, the authenticated grant-inventory crosswalk. Require its affirmative correspondence to the independently protected original inventory before using it.

For each original grant ordinal $e$, use this unique physical member.

| Operand | Value |
| --- | --- |
| Subject | `X` |
| Occurrence | `X` |
| Observation | `X` |
| Relationship | `0x8000 + e` |
| State | 1, original unspent grant state |
| Member kind | 2 |

The three references are three separately checked projections through the one crosswalk. The reserved relationship identifies their common original inventory member. It does not identify the crosswalk's own issuance as the grant occurrence.

Use semantic family **30** for all these members. Reserve the complete relationship range `8000–9fc9` hexadecimal exclusively for them.

The original subjects are fixed as follows.

| $e$ | Original subject | Grant kind |
| --- | --- | --- |
| $8j+t$ | Transport reservation namespace and `j`, $0\le j<875$ | $1+t$ |
| 7000–7031 | Principal control ordinal $e-7000$ | $9+e-7000$ |
| 7032–7047 | Additional pre-judgement ordinal $e-7032$ | 51 |
| 7048–7111 | Ordinary continuing ordinal $e-7048$ | 41 |
| 7112–7113 | Emergency ordinal $e-7112$ | 42 |
| 7114–8137 | Residual intervention ordinal $e-7114$ | 52 |

For every row resolve the actual earlier envelope, original subject, independently effective authority, original generation, right F, permitted class, applicable lifetime and ordering. Use the table's ordinal as the grant's `subjectOrdinal`. Residual kind 52 continues to admit exactly the eight effective classes 43–50.

The semantic subject `Sₑ` is the authenticated grant's `originalD`, identifying that earliest authorised subject. For a contingent reservation this means its namespace, ordinal and earlier permitted parent envelope. Require independently established correspondence of those operands to the original `scopeD`.

Use the exact `grantD` and define the grant-issuance occurrence

```math
O_e=H(\text{"d11-grant-issue"},
 controlGenerationF\Vert u16(e)\Vert rightF\Vert
 S_e\Vert originalGrantAuthorityD\Vert originalGrantKeyD).
```

`originalGrantKeyD` is [Original identity and placement](catalogue.md#original-identity-and-placement) key for the original grant issuance. It retains the authentic issuer, source generation, occurrence and source-local sequence. When an earlier grant is established by an independently issued original observation, resolve that observation under the same rule.

The registered relation uses family 30, constructor 2, originating subject `Sₑ`, facet 3, ordered field $e+1$, purpose 12 and multiplicity zero.

The semantic member is [Claim, calculation and reconstruction](settlement.md#claim-calculation-and-reconstruction) `d8-seal-member` construction with the selected field, family 30, reserved relationship, kind 2, state 1, **present** `Sₑ`, **present** `Oₑ` and observation `grantD`.

The grant preimage is therefore fully determined before any AD. All three physical references are mandatory. A zero subject, zero occurrence, missing crosswalk or unresolved grant cannot supply this member.

An unavailable grant retains its actual adverse evidence and prevents a complete affirmative required population. It cannot acquire an invented right.

### Exercise and later binding

A subsequent exercise does not change the original grant member.

Use the construction `bindingD` with the resolved actual original subject, occurrence, event kind, authority, earlier original and actual sequences. Retain the association dictionary `d8-control` construction over the original control generation, $8138+e$ and the exact 128-byte effective event.

The effective event supplies the kind-3 control act through its genuine 150 mirror. Its ordinary family and facet apply. Use the original right ordinal and actual transition kind in the purpose-13 relation.

An independently issued T2 remains its own observation. A mirror, control act and T2 cannot create multiple admissions. The grant's issuance order, any separately required earlier binding, actual exercise order and admissibility are independently verified.

The protected grant identity remains available after prevention, consumption, uncertainty, closure or loss of an ordinary mirror. An absent later act creates no invented occurrence.

First select the exact terminal incidences of [Fields, tables and semantic incidence](settlement.md#fields-tables-and-semantic-incidence). Deduplicate only genuine original identities within each reconstructed field. Order the resulting population in four consecutive blocks.

1. **Earlier independent grants.** Include the selected grant subset in strictly increasing $e$.
2. **Principal subject histories.** Use the field-specific order below.
3. **Other identified subjects.** Include the remaining selected, independently identified original subjects and their histories in original authorised subject order.
4. **Unmatched histories.** Use [Association and mapping](settlement.md#association-and-mapping) known groups first and unresolved groups second, retaining [Grant membership and total order](settlement.md#grant-membership-and-total-order) authentic within-group histories.

The grant block is a projection of the single protected inventory. Neither the selected group's subsequent admission order nor its actual issuance chronology changes this projection.

| Field | Grant block | Principal subject histories |
| --- | --- | --- |
| 1 | All G(0) | Producer and route obligations in role, original subject ordinal, route class, direction and original selection order |
| 2 | G(2) for the actual covered ADs' corresponding reservations | Authentic ADs in effective order, retaining their associated admission observations |
| 3 | All G(0–7) | Actual covered ADs in effective order, with each original delivery history nested under its AD |
| 5 | Corresponding G(2) of the selected unpaid ADs | Those ADs in effective order with their selected failure and disproof histories |
| 6 | All eight grants for each of the eight correction reservations | Original correction-right selection order, authentic target AD and proposal histories in occurrence order |
| 7 | All G(6,7) | Selected producers in original producer order, retaining their actual closure and surviving powers |
| 8 | All G(3,6,7) and one-based principal controls 18–27 | Assignment order, followed by enclosing-session, shared-material and external-scope histories |
| 9 | All G(6,7) and one-based principal controls 1–2 | Original reservation order and then holder selection order |
| 10 | All 8,138 grants | Actual creation and harmful-power subjects in original creation order, followed within each by its continuing history |

Apply the following rules to make the merge total.

- An incidence belongs to its original registered subject and occurrence. A supplementary original inherits the subject of its originating field. An observation follows the act or subject it actually establishes.
- Use a principal group where the original relationship establishes that association. An actual AD retains its authentic effective group even when unauthorised. A separate unsupported source claim retains its adverse history.
- For an original explicitly serving multiple selected subjects, its first applicable group in the table's order owns its single incidence. Keep every original relationship in its substantive dependencies.
- Within each identified subject, order the initial declaration, remaining selected original rights in their own authorised inventory order, then actual acts in independently established effective order. Each act carries its first establishing observation where applicable, followed by separately issued observations in protected discovery sequence and original chronological observation ordinal.
- Independently issued subject observations without a separate act use their authentic occurrence order. Authoritative collections occupy the position of their actual original constitution assertion.
- For genuine order ties use selected origin ordinal, authenticated source-local sequence, protected discovery sequence, original chronological observation ordinal, originating family, constructor, original subject ordinal, facet, ordered field, purpose and multiplicity, then unsigned complete original-key bytes. Apply the same tie-break within remaining identified subject inventories. Missing optional ordering coordinates sort after established ones within their applicable comparison.
- The last block preserves known source kind, issuer, generation and occurrence order, followed by unresolved source kind, observer, authenticated observation generation and adverse occurrence order. Retain actual act and observation order within each.
- A credible consequential disagreement about original ordering defeats positive correspondence. The final deterministic display tie-break cannot establish missing authority or chronology.

An unspent reservation without an AD contributes its selected grants. It has no AD history. A genuine earlier reservation observation without an AD remains an identified original. A real unmatched offer or receipt retains its independently established adverse group.

Fields 4 and 11 retain their separate [field constructions](#fields-tables-and-semantic-incidence).

### Two-reader discriminator

Take three reservations in the order $j=0,718,825$, with actual control 1 admitted before data 0 and publication still unexercised.

| Reservation | Grant ordinals | Relationships, hexadecimal | Actual AD in the complete useful history |
| --- | --- | --- | --- |
| 0 | 0–7 | `8000–8007` | 38 |
| 718 | 5744–5751 | `9670–9677` | 1 |
| 825 | 6600–6607 | `99c8–99cf` | None at this cut |

In field 3 the restricted example begins with the three eight-grant runs in that displayed order. Its actual delivery histories follow in order 718, 0. Reservation 825 supplies no delivery history.

In field 2 the two grant members are relationships `8002`, `9672`. The AD histories follow in order 718, 0. The absent publication AD contributes no field-2 grant under this selector.

Reader A may start from the protected inventory and then traverse admissions. Reader B may start from the AD histories and independently retrieve the complete earlier inventory. Both must reproduce the same grant prefix and subsequent actual histories. Each uses its own local `X` and physical records.

When publication genuinely appears, its original grant identities remain unchanged. Its actual transition and AD obtain their own later identities. The earlier covered population remains immutable.

The complete witness has 825 pre-publication admissions and 875 transport reservations. Thus

```math
875-825=50,\qquad 50(8)=400
```

legitimate earlier grant members have no AD history at the cut. All 400 occur in field 3. The 49 non-publication reservations account for 392 of them.

A supplied reversal of the two first grant runs remains reversed in C. Omitting the contingent run gives a possible $S=C\ne R$. Substituting an AD reference for `X`, claiming an ineligible relationship or failing to resolve the original inventory makes the affected calculation unavailable.

Preserve actual false claims, repetitions and omissions. Neither reader may repair the supplied population by sorting or substitute R for S.

Source kinds in ascending order are:

1. Actual admission without recognised selected subject.
2. Refused or prevented offer.
3. Unmatched reception.
4. Unmatched receipt.
5. Unmatched correction proposal.
6. Unmatched holder or native effect.
7. Unmatched substantive claim.
8. Unresolved actual source.

Within that group use effective occurrence order, authenticated tie-breakers and observation order as above.

One actual refused proposal seen by two observers has one act identity and two observation identities. Two actual refused proposals have two act identities even if their original bytes match.

A physical display order cannot resolve an actual consequential ordering dispute. Record the dispute and withhold the affected positive conclusion.

Both readers independently recover the following restricted projection.

| Reservation | Grant ordinals | Actual AD |
| --- | --- | --- |
| Data 0 | 0–7 | 38 |
| Control 1 | 5,744–5,751 | 1 |
| Publication | 6,600–6,607 | Absent at the cut |

Reader A begins with the protected inventory. Reader B begins with actual admission histories and independently retrieves that inventory.

Both obtain the field-3 grant runs in reservation order, followed by actual delivery histories in order 718, 0. Field 2 begins with relationships `8002`, `9672`, followed by those same admission histories.

The complete cut preserves all 7,000 transport grants, including $50(8)=400$ without an AD.

The three mandatory local crosswalk references, family 30, reserved relationship, kind 2, original state 1, substantive subject, grant-issuance occurrence and `grantD` resolve each member before any later exercise. A transition and independently issued T2 retain distinct original observations without multiplying admissions.

The four-block ordering resolves the earlier merge ambiguity across fields 1–3 and 5–10. Actual corrections, separately issued observations, authoritative collections and known or unresolved unmatched histories retain their independent identities and substantive order.

A reversed supplied population remains reversed in C. An omitted contingent run can produce $S=C\ne R$. An unresolvable crosswalk makes the calculation unavailable. A credible consequential ordering dispute defeats favourable correspondence.

## Claim, calculation and reconstruction

### Three-way comparison

Fix one authorised earlier covered boundary $C_0$, independently determined before the supplied claim.

Let:

- $S$ be the actual supplied identity.
- $C$ be the independent identity calculation over the retained supplied semantic contents.
- $R$ be the independently reconstructed common identity from original evidence at the same scope and boundary.

Require $S=C$, $C=R$, and independently verified complete authorised coverage.

| Condition | Consequence |
| --- | --- |
| Supplied identity inconsistent with own retained contents | Preserve supplied identity and calculation discrepancy |
| Supplied contents faithfully encoded but factually wrong | Preserve supplied contents and independent substantive discrepancy |
| Missing or unauthorised covered population | Withhold closure regardless of numerical agreement |
| New relevant fact after the covered boundary | Preserve historical comparison and independently reassess current eligibility |
| Material uncertainty at irreversible commitment | Prevent commitment where effective control exists, otherwise L |
| Actual earlier definitive judgement | Preserve H, apply V where affected |

A successful comparison of the earlier scope establishes no automatic permission to ignore intervening acts.

### Common field and boundary identities

For fields other than 4, define the substantive member identity as

`H("d8-seal-member", field:u8 || family:u16 || registeredRelationship:u16 || memberKind:u8 || state:u8 || subject:?D || occurrence:?D || observation:D)`.

Use the independently established logical identity of the genuine original, excluding its local recording wrapper. For field 4 use the corresponding stable `B_i` as the observation identity.

For field `f` define

`H("d8-seal-field", u8(f) || u32(count) || orderedMemberDs || extension)`.

`extension` is empty except for field 4, where it is the complete settlement mapping identity of [Association and mapping](settlement.md#association-and-mapping).

A separately proved empty population receives a real zero-count field. Missing completeness prevents issuance of a successful field identity.

For field 11 require exactly one applicable substantive outcome:

- A genuine tag-31 first stop, with the resolved stop scope and remaining original rights.
- A separately established no-stop observation covering the same original boundary.

Use C17 subject 62's actual no-stop observation for the favourable history. It must precede the covered boundary and establish coverage independently. A zeroed C23 stop slot is insufficient.

The [Fields, tables and semantic incidence](settlement.md#fields-tables-and-semantic-incidence) outer optional stop operand is present for either established outcome. Its value is

`H("d8-stop", disposition:u8 || field11D)`,

where 1 means actual stop and 2 means independently proved absence.

Missing or uncertain evidence cannot use disposition 2 or a favourable absent optional operand. Retain the corresponding adverse failure. A stopped history remains ineligible for a successful completion seal.

**Common boundary.** Preserve the actual original covered namespace, original generation, last substantive ordinal, original protected sequence, scope and ordered evidence identity of `C₀`.

Each independently protected population retains its own `G₀`, local references, issuance and checkpoint history. Both must resolve the same original `C₀`.

The original evidence identity is

`H("d8-covered", originalNamespaceF || originalGenerationF || originalLastOrdinal:u32 || originalLastSequence:u64 || scopeD || u32(count) || orderedOriginalLogicalDs)`.

Use authentic original substantive order. Exclude subsequent claim construction, physical membership wrappers, reconstruction and later verification.

The substantive original ordinal and sequence are the authenticated covered source coordinates. A separately appended local reconstruction does not replace them with its own ordinal.

Require the independently authenticated crosswalk from each physical population to these original coordinates. If the available histories establish only matching local wrapper digests, withhold common-boundary correspondence.

Use the outer preimage in its original order with comparison revision `u16(5)`, the shared original boundary operands, fields 1–10 and the field-11 optional identity.

Retain the domain `seal-common`.

Calculate separately:

- **S** from the actual supplied seal identity.
- **C** over the literal supplied list, mapping and substantive contents.
- **R** from the independently established original requirements and actual histories.

Require `S=C=R`, genuine original scope, complete applicable membership, valid physical correspondence and all separate closure checks.

A supplier faithfully sealing an omitted refused proposal gives `S=C≠R` where reconstruction contains that proposal. Recovery cannot substitute R for the originally supplied S.

### Supplied claim and reconstruction

Retain the actual literal supplied list, including omissions, repetitions, false references and reversed members.

For $S$ use the supplied authenticated seal claim itself.

For $C$ independently decode the exact supplied original population. Compute its member digests in the order actually supplied.

For field 4 calculate the mapping extension from the literal claimed inclusion sequence, claimed permutation, claimed cells and discrepancies. Calculate the field member sequence in the supplied order. Independently assess whether that list is exactly the sequence selected by the claimed permutation.

For $R$ derive the original required populations independently. Use the authentic inclusion sequence and independently established effective order.

Thus a supplier listing `B₂,B₁` while asserting the genuine ordering `B₁,B₂` retains its reversed field preimage in C. It cannot regain correspondence by sorting. A separately claimed internally inconsistent list also fails the permutation-correspondence condition.

A structurally malformed table, unresolvable operand, non-bijective permutation or unavailable complete supplied original makes the affected calculation unavailable. Preserve its actual acquisition and the adverse evidence. No successful identity follows from unavailable C.

A well-formed omission can give $S=C\ne R$. In particular, absence of an actual refusal from the original supplied claim never establishes that the refusal did not happen.

Retain

```math
S=C=R
```

as necessary, together with complete provenance, crosswalk, entitlement, temporal, issuance, custody and population checks.

For field 11 require a present outer operand for either established outcome. The independent absence must cover the final protected cut. A no-stop observation ending earlier is ineffective.

### Field-5 ceiling

Retain the [field-5 selector](#fields-tables-and-semantic-incidence). It is a filtered population of actual unpaid AD histories, their applicable receipt and independent failure observations, subsequent disproof and associated discrepancies.

The field-2 direct positions are T1, T2, T18, T20, T22, T24, T37 and T75. Of these, **T37 and T75** are absent from the field-3 direct selection. G(2) is already within its grant envelope.

Field 3 contains 52 possible direct positions per reservation. Its conservative bound remains

```math
52(875)+7,000+6,338+2,016+4,096=64,950.
```

[Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) and [Controls, contingency and exposure](control-and-recovery.md#controls-contingency-and-exposure) restrict T14–17 to their named auxiliary subjects. The 359 data, 359 reverse-credit and 107 directed-control reservations cannot own those four class-specific auxiliary originals. This excludes

```math
4(359+359+107)=4(825)=3,300
```

positions from the coarse envelope. An adverse ordinary transfer does not become a correction, publication, separately reserved adverse offer or shadow reservation. Its actual adverse observations remain at their proper owners. Reserved inactivity is not an absence observation.

Conservatively allow both missing admission relationships for all 875 reservations.

```math
\boxed{64,950-3,300+2(875)=63,400}.
```

The remaining margin is 2,136 members.

The receipt, failed-substantiation, adverse assessment, delayed-discovery, retrospective-disproof and discrepancy terminals use the applicable existing transport positions and C22, C23, C26, C28 and C29 owners, with the full C32 and C33 populations already allowed. A separate grant is counted only through the applicable admission selection.

The independently verified supporting authority, backing, recovery and delivery dependencies do not recursively enter field 5. An actual missing-AD discrepancy alone creates no unpaid AD. A subsequent genuine AD retains the earlier discrepancy where applicable.

The bound introduces no field-5 membership. In particular, it does not insert T37 or T75 for an unrelated reservation or give four auxiliary rights to an ordinary transfer.

Retain the other [semantic field bounds](#fields-tables-and-semantic-incidence), including 64,950 for field 3 and 65,317 for field 10. Check actual adverse supplied populations independently against 65,536.

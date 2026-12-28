# Delivery and correspondence

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

A transfer, receipt, comparison, disposal and a credit are different events. Preserve the actual ordered evidence, including delivery with no effective permission. Use the extent, later episode and receipt rules below to refine the general and adverse forms. The [physical catalogue](catalogue.md) supplies the placement and backing. Further observations can change [settlement](settlement.md) without changing the original evidence.

- [Admission and independent comparison](#admission-and-independent-comparison)
- [Reception, comparison and storage](#reception-comparison-and-storage)
- [Extent and progress encoding](#extent-and-progress-encoding)
- [Additional extent sources](#additional-extent-sources)
- [Later observation and original receipt histories](#later-observation-and-original-receipt-histories)
- [Transport fields and preconditions](#transport-fields-and-preconditions)

## Admission and independent comparison

### Independent quantities

Preserve three independent state variables:

- `D` — unpaid admitted delivery obligations.
- `E` — exposed data frames awaiting recognised directional credit.
- `S` — committed receipt-storage slots lacking independent disposal.

For original and reconstructed histories:

```math
D_o=A_o\setminus V_o,\qquad D_r=A_r\setminus V_r.
```

```math
K=(A_o\triangle A_r)\cup(V_o\triangle V_r)
\cup\{\text{other established contradictions}\}.
```

An admission increases `D`. Exposure increases `E`. Reservation of an applicable receipt slot increases `S`.

A validated positive or negative receipt can reduce `D` once.

Only independently recognised returned directional credit reduces `E`.

Only effective physical disposal and its independently retained disposition can reduce `S`.

A valid negative receipt acknowledges an actual adverse delivery. The substantive failure survives.

A later challenge preserves `Dₒ` and reconstructs `Dᵣ`. An originally unsupported receipt can cause the reconstructed debt to exceed the historical four-outstanding allowance.

### Admission and exposure

Before a new ordinary or correction admission require:

1. Applicable unspent authority and exact route.
2. Valid current time and absence of effective stop.
3. Original unpaid debt below four.
4. Retained offered-original capacity.
5. All applicable supporting record positions and original byte backing.
6. Pre-funded independent failure, stop, containment and recovery capacity.
7. For data, a free receipt slot with a fresh generation.
8. Effective control of the original exposure capability.

Reserve and admit indivisibly with respect to the other admissions.

Before exposing an already admitted data frame require its existing reservation, current exposure authority, remaining directional credit, actual sender and recipient custody and absence of a stop.

Do not require another debt slot or a fifth physical receipt slot for that same frame.

Back-pressure before an actual offer may delay an otherwise permitted operation within its existing lifetime. An actual unsupported offer reaching the admission boundary is refused, retained and subject to the applicable stop rule.

An attempted fifth ordinary debt incurs no admission and no debt.

### Transfer records and separately funded observations

The following replaces the assumption that the six original transfer records can implicitly supply every supporting observation.

For each authorised transfer reserve the ten principal T fields within its 80-field production. Preserve the additional applicable supporting and control originals separately.

| Position | Original | Principal tag | Required earlier relationship |
| --- | --- | --- | --- |
| T1 | Immutable offered original | 59 | Actual offer, complete framing and custody |
| T2 | Admission | 27 | T1, earlier authority variant, route, expected extent, backing |
| T3 | Actual receiver occurrence | 59 | T2, actual recipient, observed extent or non-delivery, physical generation |
| T4 | Original delivery and frame interpretation | 28 | T2, T3 and actual exposure evidence |
| T5 | Validated receipt or independently observed absence | 29 | T2–T4 and actual validator |
| T6 | Later independent recheck | 94 | Original history and applicable correspondence, storage and challenges |
| T7 | Actual sender exposure or independently proved prevention | 105 | Protected original actuator, sequence, time and rights |
| T8 | Credential, ancillary and installed-effects observation | 79 | Actual original reception and independent vector observation |
| T9 | Original ownership and remaining-copy inventory | 99 | Applicable original backing and actual holders |
| T10 | Writer closure and independent disposal evidence | 103 or 105 | Actual earlier ownership and independent disposal authority |

These are reserved slot identities. Their position numbers do not establish chronology.

A normal chronology is:

```math
T1,T2,T7,T3,T8,T4,T5,
\text{applicable comparison and correspondence},
T9,T10,\text{storage disposition},T6.
```

A data frame additionally reserves:

- `B1`, separately indexed independent comparison under Construction B.
- `B2`, tag 124 correspondence.
- `B3`, tag 131 receipt storage disposition.

Construction B uses thirteen positions per data transfer. Other transfers use ten. Construction A conditionally uses twelve per data transfer.

An early interruption leaves the later slots reserved until the independent interruption and restoration disposition has been established. Unachieved positive records are never invented.

A physical delivery observation may be received before the independent sender exposure original is collected. In that case retain the actual occurrence, block credit and establish the complete causal relationship before proceeding.

An observation crossing another communication boundary requires a charged earlier transmission. The direct-observation endings in this schedule assume actual original access by the applicable independently protected role.

### Exact tag 124 and tag 131

**Tag 124**

| Offset | Width | Field and earlier source |
| --- | --- | --- |
| 0 | 4 | Admission T2 |
| 4 | 4 | Offered original T1 |
| 8 | 4 | Authenticated receiver binding |
| 12 | 4 | Actual receipt occurrence T3 |
| 16 | 32 | Transfer identity |
| 48 | 4 | Frame ordinal |
| 52 | 8 | Offset |
| 60 | 4 | Expected length |
| 64 | 4 | Actual length |
| 68 | 4 | Sender observation T7 |
| 72 | 4 | Receiver observation T4 |
| 76 | 4 | Framing interpretation T4 |
| 80 | 4 | Credential observation T8 where applicable |
| 84 | 4 | Ancillary observation T8 where applicable |
| 88 | 4 | Earlier independent comparison B1 or approved compound T5 |
| 92 | 1 | Correspondence disposition |
| 93 | 12 | Observation time |
| 105 | 4 | Receipt slot |
| **End** | **109** |  |

T4 may supply both receiver and framing relationships only through independently distinguishable labelled dimensions within that original. T8 likewise preserves separate credential and ancillary dimensions.

Tag 124 uses equal, different, partial, unobservable, disputed and surplus in that order. Apply [comparison precedence](#comparison-precedence) and the [adverse forms](#delivery-comparison-and-correspondence).

When a prefix is both partial and different, select **different** as primary once the differing byte is established. Retain the partial flag, actual length and first differing offset in the comparison original.

If no byte difference has been established and the delivered length is short, select partial.

A complete but unavailable observation gives unobservable. A material unresolved dispute about otherwise supplied comparisons gives disputed.

An equal disposition requires exact complete comparison. An equal digest alone cannot establish it.

There is no additional inline diagnostic `K`. The adverse reason resolves through the independent comparison original.

**Tag 131**

| Offset | Width | Field |
| --- | --- | --- |
| 0 | 4 | Admission T2 |
| 4 | 4 | Receipt occurrence T3 |
| 8 | 4 | Correspondence `r` |
| 12 | 16 | Physical generation |
| 28 | 4 | Receipt slot |
| 32 | 4 | Original backing |
| 36 | 4 | Remaining-owner observation T9 |
| 40 | 4 | Writer closure T10 |
| 44 | 1 | Storage disposition |
| 45 | 12 | Observation time |
| 57 | 2 | Reason |
| **End** | **59** |  |

Disposition values are retained, disposal-proved, transferred-to-permanent-charge, disputed and unavailable.

A positive disposal has reason zero. An adverse disposition has the applicable non-zero reason.

A zero correspondence reference is legal only when an earlier adverse observation establishes why correspondence could not be completed.

Physical generation, slot and backing must all agree with the actual earlier receipt.

### Independent comparison construction

### Construction B

Use a distinct tag 105 comparison original after receipt recognition and, where applicable, after the original credit recognition.

Its comparison variant carries:

| Field | Width |
| --- | --- |
| Variant | 1 |
| Admission, offered original, receiver occurrence, delivery, sender observation | 20 |
| Two original extent descriptors | 132 |
| Transfer identity | 32 |
| Ordinal, expected length, actual length | 12 |
| Offset | 8 |
| First difference or absent `u32` sentinel | 4 |
| Flags | 2 |
| Disposition | 1 |
| Issuer and verifier binding | 4 |
| Comparison issuance | 16 |
| Observation time | 12 |
| Earlier independent authority | 4 |
| Diagnostic | 2 |
| **Total** | **250** |

The flags identify complete enumeration, complete framing, equal length, equal bytes, partial receipt, established difference and interrupted comparison. Spare bits are zero.

The maximum first differing offset is constrained by the original frame extent. Use `ffffffff` only where no difference has been established.

The comparison must cover every received and offered byte, including framing. Preserve first difference and progress without exposing raw material outside protected custody.

The 250-byte body fits one 960-byte inline allowance.

### Construction B original schedule

Maintain ten basic positions per funded transfer and three additional positions per data transfer. They are slot identities, not chronological ordinals.

The following replaces positive-only interpretations of [Admission and independent comparison](delivery.md#admission-and-independent-comparison).

| Position | Required basis and variants |
| --- | --- |
| T1 | Ticket, immutable actual offer and registered original custody. Retain refused pre-admission offer separately. |
| T2 | T1, authority union, route, actual ordinal, time, backing, exposure capability F, optional receipt-slot token and physical generation. |
| T7 | T2, actual actuator or veto owner, disposition exposed/prevented/possible, time, remaining rights. |
| T3 | T2 and actual receptor. Variant 1 complete, 2 partial, 3 proved non-delivery, 4 unavailable observation, 5 historical disposed occurrence. |
| T8 | Credential state, ancillary state, installation knowledge, actual installed set and surviving sender/receiver effects. |
| T4 | T2–T3, observed receiver, actual byte extent, independent framing state, actual sequence, disposition and time. |
| T5 | Actual validator and earlier delivery, or separately typed absence/unavailable validator observation. |
| B1 | Independent original comparison or actual failed comparison observation. |
| B2 | Tag 124 when its earlier required originals exist. Otherwise retain a typed correspondence failure. |
| T9 | Actual backing and complete holder/copy/writer inventory, or explicitly unresolved enumeration. |
| T10 | Independent writer closure and actual physical disposition, including unsuccessful or interrupted observation. |
| B3 | Tag 131 storage disposition, using actual adverse originals where necessary. |
| T6 | Subsequent independently reconstructed receipt and dependency assessment. |

T6 never supplies an earlier missing observation.

### Exact adverse unions

A reservation token contains:

`slot:u32, generation:F, backing:R, capacity:u32, reservationF:F, owner:P, expiry:T`

An actual receiver occurrence contains:

`variant:u8, admission:R, recipient:P, endpoint:R, token:r, observedLength:u32, exactLength:B, extent:?Slice, deliveryObservation:R, observed:T`

For non-delivery, length zero and absent extent are mandatory. For unavailable observation a known lower bound is permitted with `exactLength=false`. A present zero-byte extent differs from non-delivery.

A historical occurrence adds its earlier comparison, correspondence and physical-disposition references. Its earlier physical locator is an observed historical locator. It must not be dereferenced as a live extent.

T4 framing states are complete-valid 1, valid-prefix 2, malformed 3, truncated 4, no delivery 5, unavailable 6 and contradictory 7. Receiver identity, framing validity and semantic acceptability remain separately recoverable.

T8 states for each credential or ancillary dimension are independently verified, independently inapplicable, missing, malformed, incomplete and contradictory. A selected CIWP route requires its actual credential observation. Zero permitted handles requires an independently verified empty applicable vector.

A native operation that does not use ancillary transfer records explicit inapplicability.

Installed effects are complete enumeration, incomplete enumeration or unknown. Incomplete or unknown enumeration cannot establish safe disposal.

T5 retains the logical register 29-byte affirmative or negative receipt body when an actual validator issued one. Missing, unavailable or unsubstantiated receipt uses a separately typed protected adverse observation of the missing relationship. It does not acquire a fictitious validator P or validation time.

T9 identifies retained, queued, mapped, writable and externally exercisable copies separately. Every known holder is charged until independently disposed or transferred. Unknown additional holders prevent positive closure.

T10 records the independent observation of closure or its failure. It can identify a continuing writer, interrupted disposal, inaccessible original or independently demonstrated extinction. A reference to T10 never intrinsically means successful disposal.

Unachieved later positions remain reserved. Do not populate them with fictitious actual events.

### Comparison, correspondence and storage

### Construction B

Retain [Admission and independent comparison](delivery.md#admission-and-independent-comparison) comparison body, inserting one `u32` immediately after the first-difference field.

`comparedPrefixLength:u32`

The amended body occupies **254 bytes**.

Both extent descriptors are the earlier actual protected observed extents. They may describe historical physical occurrences after disposal. Live byte access is required for the actual comparison.

All offsets and lengths in the comparison use the complete framed byte extent. The class 16 data offset remains separately carried in the frame.

`comparedPrefixLength` is the exact number of consecutively examined byte pairs from frame offset zero. It cannot exceed the shorter known extent. A recorded first difference must be strictly below it.

Flags retain the original seven meanings. An interrupted comparison records its last verified prefix. A differing prefix remains different even where comparison was interrupted later.

Select disposition in this order:

1. Established differing byte.
2. Material conflicting comparison originals.
3. Independently established short delivery.
4. Missing or interrupted comparison without a higher applicable disposition.
5. Complete, exact equality.

An interrupted equal prefix can never establish complete equality.

When no actual receiver occurrence exists, use a separately typed failure observation naming the ticket, admission, T7, T3 adverse observation, reason, available extent and remaining rights. Do not fabricate a 254-byte successful comparison with invented Slices.

### Tag 124

Retain [Admission and independent comparison](delivery.md#admission-and-independent-comparison) exact **109 bytes**.

The receiver binding, receipt occurrence, sender, framing, credentials and comparison must resolve their prescribed actual relationships. Credential and ancillary absence is permitted only for genuine independently established inapplicability. A mandatory missing observation uses the adverse route.

When direct observation establishes a missing comparison or receiver original, B2's reserved position contains the corresponding adverse observation. It does not carry a positive tag 124.

### Tag 131

Retain [Admission and independent comparison](delivery.md#admission-and-independent-comparison) exact **59 bytes**.

Its T3 reference may resolve the specifically typed earlier non-delivery observation for a prevented reservation. Its nullable correspondence remains zero where an earlier adverse original establishes why no comparison was possible.

T9 and T10 are mandatory references to actual ownership and closure **observations**, including adverse observations. Their presence grants no disposal credit without the required favourable disposition.

| Disposition | Meaning | S effect |
| --- | --- | --- |
| 1 | Retained | Remains occupied |
| 2 | Independent disposal proved | Reduce once |
| 3 | Transferred to permanent charge | Original slot remains occupied until independently disposed |
| 4 | Disputed | Remains occupied |
| 5 | Unavailable | Remains occupied |

For prevented, unexposed data use the independently proved absence of receiver creation, extinction of every exposure capability, T9 owner set and successful T10 reservation disposal. B3 may establish disposition 2 without fabricated comparison. It creates no correspondence or directional credit. The stopped transaction cannot resume.

For exposed data, a released staging slot additionally requires an independently preserved complete legitimate receipt copy under full duplication, or all sharing prerequisites under [Reception, comparison and storage](delivery.md#reception-comparison-and-storage).

Where an adverse delivered copy must be preserved, it may be independently irreversibly moved to separately protected permanent backing. Its actual receipt remains charged. This does not restore ordinary exposure authority.

### Debt, directional credit and storage

Preserve:

```math
D_o=A_o\setminus V_o,\qquad D_r=A_r\setminus V_r.
```

```math
K=(A_o\triangle A_r)\cup(V_o\triangle V_r)
\cup\{\text{other established contradictions}\}.
```

An originally observed admission remains an actual admission even if its eligibility is subsequently disproved.

Use [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) four-byte settlement cell. Admission values are absent, admitted, delivered and partial. Receipt values are valid-positive, valid-negative, missing, invalid and unsubstantiated. Ownership values are retained, independently released, disputed and unavailable.

Use zero for a wholly absent settlement cell. For an admitted cell assign enumeration values beginning at one in the stated order. Dispute bits retain original, delivery, credential, receipt, timing, correction, ownership and other contradiction.

An actual partial receipt has admission state partial. A complete but substantively rejected delivery has admission state delivered and its actual negative or adverse receipt state.

A positive or negative validated receipt removes the corresponding debt once. Only an independently recognised directional credit reduces E. Only an independently established physical disposition reduces S.

### Independent transition controls

Start at `(D,E,S)=(0,0,0)`.

| Event | D | E | S | Consequence |
| --- | --- | --- | --- | --- |
| Data admission | 1 | 0 | 1 | Reserved, unexposed |
| Actual exposure | 1 | 1 | 1 | Directional credit outstanding |
| Positive delivery receipt | 0 | 1 | 1 | Debt discharged |
| Credit admission | 1 | 1 | 1 | Credit has its own debt |
| Credit validation and recognition | 0 | 0 | 1 | Comparison and disposal remain due |
| Complete comparison and tag 124 | 0 | 0 | 1 | Correspondence established |
| Actual disposal and tag 131 | 0 | 0 | 0 | Future reuse requires fresh generation |

An unvalidated queued credit leaves its D and E outstanding.

### Interrupted comparison

A successful receipt and returned credit followed by comparison interruption gives `(0,0,1)` for the isolated data transaction. With no writer closure, B3 is retained or disputed, never disposal-proved. A completely contained adverse history may finish R. An unidentified remaining writer or unknown receipt extent requires L.

### Exceptional delivery

Before exposure, separately reserve the complete maximum receptor extent for any channel capable of accepting a malformed maximum frame.

A nominal 73-byte credit cannot borrow a currently occupied exceptional buffer. Entitlement is bound to the exact ticket and generation. Queued or delayed exercise keeps its entitlement charged.

Where emergency containment can act directly it is independent of the ordinary four-debt window. A separately required message must use its own explicitly reserved route.

## Reception, comparison and storage

### Original receiver observation and historical view

A T3 actual receiver occurrence requires an earlier independently observed raw receiver original. Fund it in the transfer position's designated slot 23 under [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions).

The order is:

1. Actual recipient acquisition or independently observable non-delivery.
2. Raw receiver observation.
3. T3 typed receiver occurrence.
4. T8 installed-effect observation and T4 interpretation as their prerequisites permit.
5. T5 actual validation or independently recorded absence.

T3's `deliveryObservation` resolves to the earlier raw observation. It cannot resolve to its dependent T4.

Preserve the original T3 permanently for the required custody lifetime.

Replace [Admission and independent comparison](delivery.md#admission-and-independent-comparison) retrospective rewriting interpretation of variant 5 with a separate historical view. Its fields are:

`originalT3:R, earlierComparison:r, correspondence:r, storageDisposition:R, earlierLocator:Slice, retainedOriginal:r, currentCustody:R, observed:T`

Select the variant only after independently established disposition and current custody. The earlier physical locator remains historical. It cannot be dereferenced as a current storage entitlement.

### Total comparison outcome

### Comparison precedence

Retain the proposed 254-byte Construction B body with `comparedPrefixLength:u32` inserted after the first-difference field.

Retain the seven original flags in bits 0–6. Define them precisely.

| Bit | Meaning |
| --- | --- |
| 0 | Complete actual receiver extent independently enumerated |
| 1 | Complete valid framing independently established |
| 2 | Exact expected and actual lengths equal |
| 3 | All expected and actual bytes compared equal, with equal exact lengths |
| 4 | Actual delivery independently proved short |
| 5 | An actual differing byte pair established |
| 6 | Comparison interrupted |

Reserve bits 7–15 zero. Retain surplus, competing originals, uncertainty and other simultaneous facts in the earlier typed observation collection. Do not compress away the underlying original evidence.

`comparedPrefixLength` counts consecutively examined pairs from offset zero, including a compared differing pair. The earliest established differing offset is strictly below that count. Use `ffffffff` for no established differing pair.

A literal prefix agreement with extra receiver bytes never satisfies bit 3.

For an actual received extent select the following first applicable disposition. The proposed numeric values preserve the existing five tag-124 values, with one addition.

| Priority | Condition | Disposition | Byte |
| --- | --- | --- | --- |
| 1 | Established differing byte pair | Different | 2 |
| 2 | Material conflict between comparison originals | Disputed | 5 |
| 3 | Established received length greater than expected | Surplus | 6 |
| 4 | Established received length less than expected | Partial | 3 |
| 5 | Unavailable required comparison, interruption, incomplete enumeration or unresolved exact extent | Unobservable | 4 |
| 6 | Complete pairwise equality, exact lengths and successful complete comparison | Equal | 1 |

If no row can be established, use the adverse unobservable variant. A known lower bound already greater than the expected length establishes surplus even when the final length is unknown. Insufficient extent evidence to prove a difference, surplus or short delivery cannot acquire one by inference.

A proven transmission with no actual receiver occurrence uses the separately typed negative observation. There is no fabricated pairwise comparison.

A differing pair takes precedence over a simultaneous comparison dispute. The dispute survives separately. Credible uncertainty over whether a reported pair actually occurred is a disputed comparison, without established-difference credit.

A complete equality result can coexist with independently failed credentials, ancillary conditions or semantic checks. It establishes byte correspondence alone.

Maintain the separate 109-byte tag 124 and 59-byte tag 131 from [Admission and independent comparison](delivery.md#admission-and-independent-comparison). Add surplus value 6 to the tag-124 disposition vocabulary.

If an indispensable tag-124 prerequisite is absent, retain the adverse B2 observation instead of fabricating an authenticated tag 124. The separately observed comparison result remains available.

**Surplus control.** A 65-byte literal has a 145-byte frame. Receiving the identical prefix followed by one extra byte gives 146 observed bytes, 145 compared pairs, no differing offset, malformed framing, disposition 6. With a valid negative receipt and no returned credit the immediate state is `(0,1,1)`.

### Total storage disposition

Use the shared contract storage bytes with the following ordered rule.

| Priority | Actual independently established condition | B3 state | S |
| --- | --- | --- | --- |
| 1 | Physical generation identity, ownership, disposal or earlier reuse materially disputed | 4 disputed | Retain or restore |
| 2 | Essential enumeration, observed extent, ownership or disposal observation unavailable | 5 unavailable | Retain |
| 3 | Independent physical disposal proved under the applicable route | 2 disposal-proved | Reduce once |
| 4 | Independently established conversion to permanent custody without disposal of the relevant original slot obligation | 3 permanent charge | Retain |
| 5 | Fully identified continuing reservation or holder, including a known contained writer | 1 retained | Retain |

The state concerns the original staging generation and its actual disposition. Permanent evidence and other backing charges have their own custody and resource records.

For a **known contained writer**, state 1 applies when the complete writer set and continuing exclusion are established. An unaccounted additional writer gives state 5. Contradictory writer inventories or earlier disposal evidence give state 4.

An uncontrolled surviving writer requires L even if its identity is known.

For **unexposed prevention**, require effective extinction, proof of no receiver creation, complete ownership, independent writer closure and actual reservation disposal. B3 may be 2 without a comparison or positive receipt.

For **exposure followed by proved non-delivery**, use the following separately selected adverse route.

1. Preserve the actual earlier exposure.
2. Independently prove that no receiver object or copy was created.
3. Establish extinction of every delayed receiving and transmission capability.
4. Establish complete ownership and absence of hidden or externally exercisable copies.
5. Independently dispose of the reservation.
6. Record the actual adverse T3 and B3 with zero correspondence and a non-zero adverse reason.

On those exact facts permit state 2. S falls once. D and E remain unchanged in the absence of their own valid settlement acts. The transaction is permanently fenced.

This permits `(1,1,0)` after an exposed undelivered frame. It never permits a replacement frame or fictional credit.

For **adverse delivered bytes**, require the preserved complete actual receiver original, including surplus bytes, in earlier separately funded backing. Require resolution of all writers, installed objects and external copies before disposal of the original staging reservation. An unsupported original extent yields L where indispensable.

### Debt, exposure and physical generation

Keep the existing independent quantities.

```math
D_o=A_o\setminus V_o,\qquad D_r=A_r\setminus V_r.
```

Here `V` is the set of admissions with one independently established valid receipt, positive or negative.

Use the same earlier distinction for original and reconstructed E and S.

- D arises at actual admission.
- E arises at actual exposure, or occupies the uncertain exposure allowance where effective exercise cannot be disproved.
- S arises at reservation of the physical generation.
- A validated positive or negative receipt can remove D.
- A recognised applicable reverse credit can remove E.
- Independently established physical disposition can remove S.

No cross-credit is permitted.

An ordinary or correction admission requires fewer than four currently unpaid original obligations before admission, no effective stop and no unresolved reconstruction defeating eligibility.

Uncertainty, a credible disproof or a reconstructed excess fences new ordinary progress. A smaller original count cannot excuse the reconstructed adverse state.

Directional capacity is four outstanding class-16 credits per direction. Receipt capacity in the serial reference is four current staging generations.

An already admitted frame does not require another ordinary or physical reservation at exposure.

After apparent disposal and reuse, a retrospective disproof restores the affected earlier generation charge. Four occupied current slots and one disputed earlier generation create five charged generation claims. They do not create a fifth physical slot.

The earlier physical locator remains historical. The current competing generation remains separately identifiable.

Cell `i` corresponds to the independently allocated immutable settlement position of an admitted original. The admission record binds its position, chronological AD ordinal and MT. The original recognised admission population receives increasing settlement positions.

A later concealed admission uses its independently protected shadow position, with explicit observed effective order, discovery order and original ordinal claim. No existing admission is renumbered. The independently reconstructed ordered admission collection retains its proper effective order separately from physical cell order.

The all-zero cell means no represented admission in that view. Refused offers appear in the separate refusal collection.

A valid receipt with a contrary later disclosure remains historically visible. The reconstructed cell records failed substantiation. The original and reconstructed supporting relationships occupy their distinct slots.

Retain [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) separation of occurrence, permission and credit dependencies. Reconstruct each dependent original through the complete affected graph. Unknown dependency independence cannot receive favourable credit.

### Comparison economy

Construction B remains the reference, with thirteen principal data positions, including the independently indexed 254-byte comparison.

Construction A's compound body would occupy `29+1+254=284` bytes. Its economy requires independently effective earlier origination by both authorities before credit. An additional separately indexed comparator eliminates that claimed saving.

Full duplication remains the conservative storage construction. Verified immutable sharing remains conditional on [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) custody, observation, reconstruction and common-failure requirements.

A surviving receiver original cannot recreate the earlier sender instance.

The proposal uses a specifically discriminated adverse extension to [Admission and independent comparison](delivery.md#admission-and-independent-comparison) T3. Keep its ordinary exact representation when sufficient. Use the new tag-59 variant 6 whenever the ordinary scalar or extent representation would lose an indispensable distinction.

The proposed T3 adverse body is 93 bytes without a Slice and 159 with one.

| Width | Fields |
| --- | --- |
| 8 | Variant `u8`, extent status `u8`, observed recipient slot `u16`, flags `u16`, diagnostic `K` |
| 24 | Admission or adverse occurrence basis, endpoint, token, raw observation, earlier authority and backing, six four-byte references |
| 12 | Actual observation time `T` |
| 48 | Declared length, observed lower bound, observed exact length, retained contiguous length, first unsupported offset, first established excess offset, six `u64` |
| 1 or 67 | `?Slice` for actual retained receiver material |

The admission or adverse occurrence basis, raw observation, authority and backing are mandatory earlier originals. Endpoint and token are nullable only with the independently observed corresponding adverse explanation. Recipient zero means no established recipient binding in this adverse variant.

Use extent statuses 1 exact, 2 lower bound only, 3 unavailable, 4 invalid, 5 disputed, 6 proved non-creation, 7 unresolved creation, 8 over-width exact observation and 9 over-width lower-bound observation.

T3 flag bits 0–5 mark presence of the six quantities in field order. Bits 6–10 respectively record over-width evidence, invalidity, material extent dispute, declared excess and observed actual excess. Remaining bits are zero.

Apply these rules.

### Adverse comparison evidence

Keep the proposed 128-byte body and the separately issued 254-byte complete comparison. Use the following precise adverse interpretation.

| Offset | Width | Fields |
| --- | --- | --- |
| 0 | 8 | Variant, extent status, framing state, primary disposition, `u16` flags and `K` |
| 8 | 32 | Eight earlier references |
| 40 | 40 | Expected length, lower bound, exact length, compared prefix, first established difference, each `u64` |
| 80 | 16 | Genuine comparison issuance |
| 96 | 12 | Observation time |
| 108 | 4 | Independent authority `R` |
| 112 | 16 | Reserved zero |

Use variant 1 for an adverse actual receiver comparison and 2 for a separately observed failed comparison with an unresolved receiver. Proved non-creation uses the distinct non-delivery observation, outside pairwise comparison.

The eight references resolve the ticket/admission association, offered original, sender observation, T3, applicable retained material, earlier comparison observations, ownership inventory and outstanding obligations. A nullable missing positive operand requires an applicable independently retained adverse basis. The ownership and obligations references identify their earlier observations at comparison time. They cannot refer forward to a future T9, T10 or final disposition.

The independent comparator’s acting binding is in the indexed header. Its applicable credential, original access and verifier relationships remain independently recoverable.

For this adverse schema only, bits 0–6 retain [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) complete enumeration, complete valid framing, equal lengths, complete equal bytes, proved short delivery, established differing pair and interruption. Bits 7–11 indicate presence of the five scalar operands. Bits 12–15 respectively mean proved surplus, material comparison conflict, invalid extent evidence and over-width evidence.

The complete 254-byte schema keeps its original reserved bits zero and its `ffffffff` absent-difference sentinel.

An active difference of zero means a disagreement in the first examined pair. An absent difference has its presence bit clear. Progress counts consecutively examined pairs including the differing pair. A difference requires active progress and a smaller offset. Progress cannot exceed the independently accessible common extent. An unexamined pair cannot acquire a difference by inference.

Use the earlier independent priority:

`different 2 → disputed 5 → surplus 6 → partial 3 → unobservable 4 → equal 1`.

Only established facts enter this priority. An established difference survives a separate later dispute or interruption. A disputed allegation of a difference cannot establish the pair. A lower bound exceeding the expected length establishes surplus. Uncertain exact length cannot establish equality. Invalid framing, credentials, ancillary evidence or semantic interpretation retain their separate vetoes even where a byte comparison succeeds.

### Physical disposition

Retain [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) priority `4 > 5 > 2 > 3 > 1` for physical dispute, unavailable indispensable evidence, proved disposal, permanent charge and identified retention.

A complete adverse delivery requires preservation of its actual receiver original and independent treatment of all installed objects, writers, copies and external rights before staging disposal. The exclusive exceptional receptor cannot extend the ordinary receiver extent retrospectively.

For the 65,569-byte observation above, the first unavailable ordinary receiver byte is at 65,568. Preserve the achieved prefix and independently established excess evidence. Retain the affected generation, exposure and other charges. A genuine negative receipt may settle its D. It cannot supply the missing receiver original, credit or disposal. An indispensable unrepresentable actual original gives L or H with V.

For genuine non-creation after exposure, the conditional non-creation route requires proved non-creation, extinction of every delayed transmission and receiving capability, complete holder and writer closure and actual independent disposal. Only then can S fall. Without separate receipt and credit, `(1,1,0)` remains possible with a permanent fence.

**Disposition.** The adverse status and width ambiguity is conditionally closed. The 128-byte form avoids a second invented complete descriptor. Its strongest objection is additional schema and validation complexity. Retaining only complete comparisons would be simpler but would lose independently established surplus, difference or interruption where one full extent is unavailable. The seventeenth additional comparator, an unavailable raw original or a required second distinct supporting original without an assigned location still defeats complete representation.

### Separate creation, claims, supported measurements and preservation

Retain the closure rules 93-byte adverse T3 body without a Slice and 159-byte body with one. Select its interpretation through a new compatibility revision.

The earlier raw observation must preserve the actual declarations and length claims, their sources, interpretation, independently established measurements, actual creation evidence, retention evidence and relevant contradictions. A typed value records only what those observations independently support.

In particular, distinguish five different questions.

1. Did an actual receiver occurrence exist?
2. What did the sender or receiver claim?
3. What length or minimum length can independently be established?
4. Which actual bytes remain protected?
5. What comparison can the independent observer establish?

A false answer to one question cannot supply a missing answer to another.

For the six T3 scalars retain the closure rules order.

| Bit | Scalar | Presence condition |
| --- | --- | --- |
| 0 | Declared length | One independently interpretable, representable declaration in the selected declaration role |
| 1 | Observed lower bound | An independently supported representable lower bound for an actual receiver |
| 2 | Observed exact length | An independently supported representable exact length for an actual receiver |
| 3 | Retained contiguous length | An independently identified retained receiver Slice covering that prefix |
| 4 | First unsupported actual offset | The earliest actual required byte independently established to lack the selected backing or achieved preservation |
| 5 | First established excess offset | The expected complete-frame length where a further actual byte is independently established |

Bits 6–10 remain respectively over-width evidence, invalid extent evidence, material extent dispute, declared capacity excess and established actual excess. Bits 11–15 are zero.

The selected declaration role must be fixed before admission. A CIWP header's declared body length has its actual `u32` grammar. A statement about the complete frame is a different relationship and must include the header through checked arithmetic. A purported wider CIWP field is malformed. A separately supplied wider measurement can still constitute independent evidence.

For this amendment, bit 9 concerns declared need beyond the selected receptor capacity. A declaration inconsistent with the expected offer but within capacity remains an independent framing or correspondence discrepancy.

Preserve every competing declared value in the earlier original. Do not arbitrarily choose one for bit 0.

### Canonical extent interpretation

Determine creation first.

| Creation evidence | Status | Permitted receiver facts |
| --- | --- | --- |
| Independently proved non-creation | 6 | No actual extent, retained receiver, compared prefix or actual byte offsets |
| Actual creation unresolved | 7 | No positively established receiver extent or receiver material. Retain possible effects and obligations |
| Actual receiver established | Apply the priority below | Only independently supported actual receiver facts |

A genuine receiver Slice establishes creation. Any representation combining it with status 6 or 7 is inconsistent.

For an established actual receiver, select the first applicable row.

| Priority | Condition | Status |
| --- | --- | --- |
| 1 | Material unresolved dispute concerning an extent proposition | 5 |
| 2 | Applicable invalid extent evidence | 4 |
| 3 | Independently established exact magnitude beyond `u64` | 8 |
| 4 | Independently established representable exact magnitude | 1 |
| 5 | Independently established strongest lower bound beyond `u64`, without exact magnitude | 9 |
| 6 | Independently established representable lower bound only | 2 |
| 7 | No independently supported magnitude | 3 |

The status is the primary interpretation. The flags and earlier originals retain simultaneous facts.

Apply the following compatibility rules.

- Inactive scalars are zero-filled. Active zero requires an actual observation of that value.
- An independently established representable exact length supplies an equal lower-bound operand. An exact value cannot be smaller than any independently established lower bound.
- A material unresolved dispute about the actual exact length precludes exact presence. An independently established lower bound can survive that dispute.
- Invalid supplied values do not acquire numerical credit. An independent measurement of the same quantity may remain valid.
- When several compatible representable lower bounds exist, use the greatest independently supported one. Preserve all earlier observations.
- A retained contiguous prefix is itself evidence of at least that many actual bytes. A greater independently established lower bound may also exist.
- A quantity exceeding `u32` and fitting `u64` uses its exact full-width value. This alone does not set bit 6.
- Bit 6 records an actual original whose magnitude exceeds `u64`. Status 8 or 9 additionally requires independently supported magnitude evidence. A merely asserted over-width value cannot obtain either status through its presence alone.
- Over-width originals retain their exact bounded raw representation, recognised source grammar and independent interpretation. No truncation, saturation or invented representable approximation is permitted.
- A wide exact or lower-bound original can coexist with a separately proved representable minimum. That minimum remains active. It never becomes a fabricated representation of the wider magnitude.
- Where the original cannot itself be retained and interpreted within the selected bounds, preserve the strongest achieved evidence. An indispensable loss gives L or H with V.

Status 5 or 4 can coexist with independently sound magnitude information. An incompatible scalar cannot survive merely because another flag records the incompatibility.

Status 3 permits an independently retained observation of the occurrence without numerical measurement. An actual, independently verified empty receiver has active zero extent and differs from status 3.

For status 6 or 7, earlier declarations, invalid claims, contradictory supplied observations and their width evidence may survive. They establish no actual receiver magnitude.

### Preservation, excess and interruption

The retained Slice must identify the actual receptor region, generation, contiguous extent from receiver offset zero, original digest and applicable custody. Its length must equal the active retained-length scalar. A present zero-length Slice requires a genuine established empty extent or independently established retained zero-byte prefix of an actual receiver.

An absent Slice has inactive retained length. An independently established failure to preserve even the first actual byte can establish unsupported offset zero through its separate earlier observation.

Do not infer an unsupported actual byte solely from an untrusted declaration or an unknown final length.

For an independently established actual extent with a retained prefix of length $p$, the first unsupported offset is $p$ when the earlier evidence establishes that the actual receiver contains another required byte there and the selected preservation fails there. Preserve an earlier known preservation gap instead if its independent evidence establishes a smaller offset.

The first excess offset is determined relative to the expected complete frame. The first unsupported offset is determined relative to the selected protection and actual preservation.

Those quantities can coincide, differ or independently be absent.

A prospective declaration beyond capacity retains its first unsupported prospective offset in the earlier declaration or prevention observation. It does not manufacture an actual receiver byte.

An interrupted observation preserves its verified prefix. Interruption does not establish an exact short length without independent terminal evidence.

- Ordinary receiver `[65568,131136)`.
- Exceptional receiver `[131136,196704)`.
- Slot-23 supporting extent `[248568,249592)`.

The last extent supplies bounded raw observations and declarations where sufficient. The exceptional receptor belongs to its own authorised occurrence. It cannot extend an occupied ordinary receptor.

### Adverse T4 and subsequent correspondence

[Logical record register](catalogue.md#logical-record-register) tag 28 carries an actual-length `u32`. [Admission and independent comparison](delivery.md#admission-and-independent-comparison) and [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) tag 124 carry expected and actual lengths as `u32`. Both need a defined alternative when their positive operands are unavailable or insufficient.

The proposal uses two distinct adverse record schemas selected by the revised descriptor. Their schema tags must be uniquely assigned before implementation. They cannot be decoded as positive tags 28 or 124.

**Adverse delivery, occupying T4.** Use a 64-byte body.

| Offset | Bytes | Ordered fields |
| --- | --- | --- |
| 0 | 8 | Revision `u8`, framing `u8`, delivery disposition `u8`, presence/interrupt flags `u8`, recipient `u16`, diagnostic `K` |
| 8 | 36 | Nine earlier references in the order below |
| 44 | 8 | Actual observed direction sequence |
| 52 | 12 | Independent delivery observation time |

The references identify admission or adverse occurrence basis, offered original, actual T7, earlier T3, raw receiver observation, applicable T8, recipient binding, independent framing evidence and delivery-observer authority.

The admission or adverse basis, T3, raw observation, independent framing evidence and authority are mandatory. An absent offer, sender observation, recipient binding or T8 requires its own earlier independently established adverse or inapplicable relationship. Where the actual earlier observation exists, retain it, including an adverse T7 or T8.

Use flag bit 0 for actual sequence presence, bit 1 for established delivery interruption and bit 2 for an established recipient binding. Remaining bits are zero. Recipient zero means no established binding. Sequence zero without presence means absent. An observed invalid sequence, including zero where prohibited, remains an active adverse observation.

Delivery dispositions are:

1. Established complete actual reception relative to the expected frame, with independently established actual extent and preservation.
2. Independently established partial reception.
3. Actual receipt with unresolved completeness or preservation.
4. Proved non-creation.
5. Unresolved creation.

Malformed surplus can have complete actual reception without valid framing. A damaged observation of a complete reception does not establish short delivery.

Retain [Admission and independent comparison](delivery.md#admission-and-independent-comparison) seven framing states. Determine them from the actual framing evidence. A material conflict comes first, independently established non-delivery uses state 5, established malformed framing uses 3, established truncation uses 4, and otherwise use complete-valid, valid-prefix or unavailable as established. An unproved complete extent cannot acquire complete-valid framing.

The checked T3 relationship carries the full magnitude semantics. T4 contains no second, narrowed length. Verify that its recipient, sequence, framing, creation and delivery interpretation agree with the earlier observations.

**Adverse correspondence, occupying B2.** Use a 68-byte body.

| Bytes | Ordered fields |
| --- | --- |
| 8 | Revision `u16`, correspondence variant `u8`, primary comparison disposition `u8`, reference-presence mask `u16`, diagnostic `K` |
| 48 | Twelve earlier references |
| 12 | Independent correspondence time |

The twelve positions identify the AD or adverse basis, T1, actual receiver binding, T3, T7, T4, T8, first B1 or its negative observation, optional second B1, independent adjudication where reached, original LT/MT/PG and schedule association, and the authority and adverse-reason relationship.

The mask uses bits 0–11 in field order. Other bits are zero. Presence and the reference must agree. The basis, T3 or its typed adverse original, delivery interpretation or established failure to obtain it, and independent authority/reason relationship are mandatory. Any other missing applicable operand requires the corresponding earlier adverse evidence.

Variants distinguish incomplete correspondence with an actual receiver, failed correspondence with unresolved creation, and established non-delivery. The last has no fabricated comparative disposition and uses disposition zero. Use zero also when no comparison could actually be made or independently assessed. The earlier adverse original establishes why.

The schedule association supplies the complete independently established expected frame, transfer identity, ordinal, literal offset and actual receipt-slot relationship where applicable. T3 supplies the independent actual length interpretation. The original binding, custody and generation remain separately verified.

Use positive tag 28 or 124 only when every required positive operand exists, is independently authenticated and fits its prescribed field. Where extent distinctions require the adverse schema, use it throughout the affected delivery and correspondence chain.

A separate adverse B2 can preserve an independently established byte comparison without establishing authenticated correspondence.

Retain tag 131's 59-byte body and [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) physical disposition rule. Its correspondence reference must resolve an applicable earlier relationship. A zero reference requires independently established inability to complete correspondence. T9 and T10 remain actual ownership and closure observations, including their genuine adverse variants.

### Independent comparison and adjudication

Retain Construction B's 254-byte complete comparison, including the `ffffffff` absent-difference sentinel and reserved bits. Use it only when its independently accessible exact original extent descriptors exist and its operands are representable.

Retain [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories) 128-byte adverse comparison. Apply the earlier T3 extent interpretation unchanged.

In that adverse body:

- Bits 0–6 retain [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) complete enumeration, complete valid framing, exact equal lengths, complete equal bytes, proved short delivery, established differing pair and interruption.
- Bits 7–11 give presence for expected length, supported lower bound, exact length, examined prefix and first established difference.
- Bits 12–15 give proved surplus, material comparison conflict, invalid extent evidence and over-width evidence.

The commitment to an extent interpretation is independent of the comparison disposition. A dispute over exact magnitude does not by itself establish conflicting byte comparisons.

Require the respective scalar values and flags to agree with the earlier originals and the actual observation boundary.

An active compared prefix counts consecutively examined pairs from complete-frame offset zero, including a differing pair. It cannot exceed the independently accessible common extent. An active difference requires an active prefix and a strictly smaller offset. The earliest established differing pair must be retained.

No comparison can credit an inaccessible byte. A subsequently established measurement supports a new independent assessment when authorised. It cannot rewrite the earlier comparator's claim.

Use [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) priority.

**Different 2 → disputed 5 → surplus 6 → partial 3 → unobservable 4 → equal 1.**

Only independently established propositions enter that priority.

- A proved differing pair survives interruption and a separate extent dispute.
- A material conflict over the disputed pair itself supplies no established difference.
- A proved lower bound exceeding the expected length establishes surplus.
- Partial requires independently established short delivery.
- An incomplete equal prefix cannot establish complete equality.
- Complete byte equality does not establish credentials, ancillary correctness, semantic approval or physical disposal.

An unresolved-creation comparison attempt uses adverse variant 2. It has no positively credited receiver magnitude, examined prefix or difference. Proved non-creation uses its distinct negative observation.

**Adjudication.** Complete [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories) 108-byte body with an eight-byte leading group of `revision:u16, disposition:u8, presence:u8, adjudicator:P, diagnostic:K`. Bits 0–4 govern agreed claimed progress, independently supported examined prefix, independently supported equal prefix, first established difference and first disputed pair respectively. Other bits are zero.

Retain the eight earlier references, five full-width operands, genuine issuance and independent observation time. A claimed examination and independently substantiated examination are different operands. Agreement on a claimed prefix cannot authenticate it.

The equal prefix cannot exceed supported examination. An established difference terminates common equality at or before that pair. A disputed pair may be beyond the established equal prefix. Preserve each independently issued comparator claim, its earlier access evidence, verification, and the actual adjudication. No synthesised common B1 word is permitted.

The essential improvement is the separation of actual receiver creation, supplied declarations, independently established measurements, retained material and comparison. The primary status can now coexist with independently supported secondary facts.

| Established history | Required result |
| --- | --- |
| Expected 65,568, actual minimum 65,569, disputed exact claims including an over-`u64` claim, retained 65,568 | Status 5, exact absent, minimum and retained prefix active, unsupported and excess offsets both 65,568. T3 flags `057a` on the stated premises. |
| Same history with independently invalid supplied evidence | Status 5 remains. Invalidity also survives. |
| Same history with an established first-pair difference | Active difference zero, examined prefix at least one, comparison 2. Surplus survives independently. |
| Actual exact 4,294,967,296 | Status 1 absent stronger conditions. Full `u64` exact and lower bound. No width flag merely for exceeding `u32`. |
| Independently established exact magnitude beyond `u64` | Status 8 absent stronger conditions. Retain the bounded raw original. No fabricated exact scalar. |
| Actual 146, expected 145, all bytes retained | Excess 145, unsupported offset absent. |
| Actual 146, expected 145, preservation fails at 100 | Unsupported 100, excess 145. Independent comparison has at most 100 accessible consecutive pairs. |
| Genuine empty receiver and empty Slice | Active zero extent and retained length. |
| Non-creation or unresolved creation | Status 6 or 7 respectively, without receiver material or comparison progress. |

For the first history, where the independent comparator examines the available prefix completely and establishes agreement, I also obtain `9580` for the adverse B1 flags. The comparison disposition is 6. The exact-length dispute alone does not establish a comparison conflict.

An independently supported over-width magnitude can establish surplus through its actual interpreted original even without a separately supported representable minimum. It must never manufacture a saturated lower-bound operand.

The proposal uses the distinction between independently observed invalid claims and reliable measurements. An untrusted declaration alone supplies neither receiver creation nor actual excess.

### Adverse T4, B2 and adjudication

The proposed widths reconcile.

| Body | Bytes |
| --- | --- |
| T3 without / with Slice | 93 / 159 |
| Adverse T4 | 64 |
| Adverse B1 | 128 |
| Complete B1 | 254 |
| Adverse B2 | 68 |
| Independent adjudication | 108 |
| Existing tags 124 / 131 | 109 / 59 |

The adverse delivery model earlier T3 relationship avoids narrowing actual length into T4 and tag 124. The proposal uses retaining distinct adverse schemas, explicit reference presence and the existing adverse physical priorities.

Two interpretation corrections remain.

1. **Comparison zero versus unobservable 4.** Reserve B2 disposition zero for established non-delivery or absence of any independently established comparison assessment. An actual independently established failed comparison has its applicable disposition, ordinarily 4. An independently established surplus remains 6 even if no actual byte pair could be examined. An attempted comparison with unresolved creation cannot obtain an active receiver magnitude or examined prefix.
2. **Claimed versus substantiated progress.** Matching claims of 145 examined pairs cannot themselves establish 144 equal pairs. [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) result requires the stipulated independent evidence for those earlier pairs. Preserve both genuine claims, the independent examination and equality extents, and disputed pair 144. Retain adjudication 5 and no established differing offset on those premises.

Use the complete comparison only where its actual earlier descriptors are available and representable. Require the selected adverse interpretation consistently through delivery and correspondence wherever the narrower form would lose a distinction.

A non-zero reason remains necessary for the expressly adverse non-creation route to physical disposal. Its possible `(1,1,0)` consequence does not restore transmission authority.

### Late receiver evidence

**Critical finding for the successor allocation.**

A message is exposed. Independent evidence initially establishes unresolved creation. The first raw observation, adverse T3 and delivery assessment are retained. A delayed actual receiver original subsequently becomes available.

The first failed obligation, if only one original population was reserved, occurred **before the sender obtained the independently actionable capability**. It did not first arise when the delayed receiver was discovered.

[Admission and independent comparison](delivery.md#admission-and-independent-comparison) and [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases) prohibit rewriting the original receiver record. The historical view following disposal cannot serve as a second live receiver observation. A later receipt cannot manufacture the missing earlier receiver evidence.

**Minimum correction.** Require a bounded append-only history of independently consequential receiver observations, assessments and supporting originals under the original AD, applicable MT and PG. Preserve effective occurrence and discovery separately. An assessment of the same occurrence does not generate another admission. A genuinely distinct reception retains its own occurrence and effects.

Until this continuation is funded, refuse any route that can require it. On unexpected actual exhaustion, preserve the earlier history and strongest surviving evidence, charge possible effects and use L or H with V where indispensable.

This rule is compatible with [Controls, contingency and exposure](control-and-recovery.md#controls-contingency-and-exposure). It must be explicit before relying on the successor's adverse capacity.

## Extent and progress encoding

This section governs the actual receiver episode, including its separately typed declarations, independent measurements, retained extent and progress. Apply the unavailable-source state, earlier union and evidence duties in [Additional extent sources](#additional-extent-sources) to the entire collection.

### Raw extent originals

Retain an original extent-evidence record, tag 147, before interpreting T3.

Its fixed ordered body is:

`revision:u16=1, creation:u8, termination:u8, preservation:u8, framingBasis:u8, claimCount:u8, measurementCount:u8, basis:R, sender:r, recipient:r, receptor:R, authority:R, custody:R, original:r, observations:R, observed:T`.

The eight-byte lead-in is followed by eight references and the observed time, giving 52 bytes.

Creation values are 1 established, 2 proved non-creation and 3 unresolved.

Termination values are 1 complete original boundary independently observed, 2 independently proved short, 3 interrupted, 4 unresolved and 5 inapplicable.

Preservation values are 1 complete, 2 failed, 3 incomplete, 4 unresolved and 5 inapplicable.

Framing basis is 1 packet, 2 bounded stream comparison, 3 original native operation or 4 unavailable.

The original observation collection admits eight declared claims and eight independently supplied measurements, separately typed and ordered by original observation.

Each measurement entry is:

`kind:u8, grammar:u8, state:u8, flags:u8, source:R, authority:R, custody:R, original:R, rawOffset:u32, rawLength:u16, Z[2], represented:u64, observed:T`.

The entry occupies 48 bytes.

Kinds are declared body, declared complete frame, actual exact extent, actual minimum, retained prefix, first failed preservation, first excess and examined comparison extent.

Grammar values are unsigned `u32` binary, unsigned `u64` binary, canonical unsigned decimal, and actual unreadable or malformed original.

Canonical decimal uses one to 128 ASCII digits, without a redundant leading zero. Original malformed input may occupy at most 128 bytes per claim.

The declaration role for normal CIWP is the actual `u32` header body field. Its independently checked complete-frame interpretation adds 32. A separately supplied complete-frame measurement is a separate original, with its own grammar.

State is valid, invalid, disputed or unavailable. Flags establish independently authenticated measurement, over-width magnitude and presence of a representable scalar. The latter is active only when independently supported. Inactive numerical fields are zero.

The ordinary raw extent collection fits the 2,008-byte local original area for short observations. The separate 1,024-byte slot-23 raw extent and its applicable supporting slots retain longer original representations. Each independently issued source has its own supporting record.

The selected positive supplier has one declaration, one independently established exact length, one independently established preservation observation and no conflicting measurement.

The adverse supplier permits up to eight claims and eight genuine measurements per receiver episode, subject to the raw backing limit. A full 128-byte decimal original cannot be truncated to obtain numerical eligibility.

### T3 interpretation

Retain [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) tag-59 adverse variant 6, 93 bytes without a Slice and 159 with one.

Select the ordinary positive variant only for a fully established, independently retained, representable, undisputed occurrence for which the ordinary grammar preserves every applicable distinction.

Otherwise use variant 6 when there is an actual adverse extent interpretation.

The six `u64` fields are declared length, established minimum, established exact, retained contiguous length, earliest unsupported actual offset and earliest established excess offset.

Their presence uses bits 0–5 respectively. Bits 6–10 retain over-width, invalidity, dispute, declared capacity excess and established actual excess.

Independently establish creation before selecting the primary status.

| Priority | Condition | Status |
| --- | --- | --- |
| 1 | Proved non-creation | 6 |
| 2 | Unresolved creation | 7 |
| 3 | Material unresolved extent dispute | 5 |
| 4 | Applicable invalid extent evidence | 4 |
| 5 | Independently established exact magnitude beyond `u64` | 8 |
| 6 | Independently established representable exact magnitude | 1 |
| 7 | Independently established lower bound beyond `u64`, without exact magnitude | 9 |
| 8 | Independently supported representable lower bound | 2 |
| 9 | Established occurrence without supported magnitude | 3 |

The subsequent rows apply only to established creation.

Apply [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) simultaneous-fact rules.

In particular:

- A representable exact magnitude supplies an equal lower bound.
- A retained contiguous prefix establishes at least that actual extent.
- A separately credible dispute over the actual exact magnitude suppresses exact presence.
- A mere over-width assertion retains the original and width evidence. It does not establish actual excess.
- An independently established over-width actual magnitude can establish actual excess even without a separately representable minimum.
- Do not manufacture a saturated minimum.
- Independently established actual excess is determined relative to the expected occurrence length.
- Unsupported offset is determined relative to actual storage and preservation.
- Neither offset implies the other.
- For status 6 or 7, prohibit actual receiver magnitude, actual Slice, pair progress and actual byte offsets.

### Delivery, comparison and correspondence

Use tag 139 for the [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) adverse T4 body, revision 1.

Determine delivery in the following order.

| Disposition | Exact condition |
| --- | --- |
| 4 | Independently proved non-creation |
| 5 | Creation unresolved |
| 2 | Established actual reception independently proved short |
| 1 | Complete actual occurrence established with complete preservation |
| 3 | Established occurrence with otherwise incomplete, failed or unresolved preservation or completeness |

Disposition 3 therefore applies to a terminal 146-byte packet whose preservation fails at 100.

Its actual delivered occurrence remains established. The failure relates independently to preservation.

Retain [Reception, comparison and storage](delivery.md#reception-comparison-and-storage) nine earlier T4 references and flags and [Admission and independent comparison](delivery.md#admission-and-independent-comparison) independent framing states.

For framing priority use contradictory, established non-delivery, established malformed, established truncation, complete valid, valid prefix, unavailable.

Use the complete 254-byte comparison under Construction B only where its actual earlier descriptors and scalar operands exist and preserve all required distinctions.

Use tag 140 for an adverse comparison and tag 142 for independent adjudication.

The primary comparison order remains:

```math
2\ {\rm different}
>
5\ {\rm disputed}
>
6\ {\rm surplus}
>
3\ {\rm partial}
>
4\ {\rm unobservable}
>
1\ {\rm equal}.
```

Use tag 141, adverse B2, revision 1, variants 1 actual receiver, 2 unresolved creation, 3 proved non-delivery.

B2 disposition zero is reserved for proved non-delivery or absence of any independently established assessment.

A failed assessment that independently establishes unobservability has disposition 4. A supported surplus has disposition 6 even if no actual byte pair was accessible.

The ordinary tag 124 remains 109 bytes. Tag 131 remains 59 bytes. Each adverse physical-disposal route carries its applicable non-zero reason.

For the comparison originals and tag-142 adjudication, retain distinct fields for:

1. Agreed claimed progress.
2. Independently substantiated examined prefix.
3. Independently substantiated equal prefix.
4. Earliest established difference.
5. Earliest disputed pair.

These are independent presence-controlled quantities. Matching claims alone establish none of the independently substantiated prefixes.

The adjudication cannot create a common comparator word that neither observer issued.

The separate sixteen-comparator maximum applies cumulatively. An independently necessary further comparator cannot consume an unused delivery position.

| Original evidence | Required interpretation |
| --- | --- |
| Sequenced packet, offered 145, actual 146, all retained and first 145 pairs equal | Excess 145, unsupported absent, malformed, delivery 1, comparison 6 |
| Same packet, terminal extent 146, preservation failed at 100 | Unsupported 100, excess 145, delivery 3, at most 100 accessible pairs, surplus 6 absent higher established failure |
| Stream frame of 145 followed by the next message's first byte | No surplus for the first frame merely from that next byte |
| Expected 65,568, supported minimum 65,569, incompatible exact claims including an over-`u64` claim, retained 65,568 | T3 status 5, flags `057a`, exact absent, both offsets 65,568 |
| Same with complete substantiated examination and agreement on the preserved prefix | Adverse B1 `9580`, disposition 6, no comparison dispute solely from the extent dispute |
| Same with independently established first-pair difference | Active difference zero, progress at least one, disposition 2, surplus retained |
| Supported exact 4,294,967,296 | Full scalar and equal lower bound retained, no `u64` width flag |
| Independently established magnitude beyond `u64` | Status 8 or 9 as applicable, no saturated scalar, exact bounded original retained |
| Established empty receiver with zero-length Slice | Active zero extent and retained length |
| Non-creation | 6, delivery 4, B2 zero |
| Unresolved creation without an assessment | 7, delivery 5, B2 zero |
| Unresolved creation with independently failed comparison | 7, delivery 5, adverse comparison variant 2, disposition 4, no active receiver progress |
| Established surplus without accessible pairs | Disposition 6, examined prefix absent unless actually observed |
| Two genuine 145-pair claims conflicting at 144, independent support through pair 143 | Claimed 145, independent equal prefix 144, disputed pair 144, no established difference, adjudication 5 |
| Same claims without independent support for preceding pairs | Preserve claims. No invented equal prefix of 144 |

### Exact collection

Use tag 98, the association dictionary extent-collection subtype `8001` hexadecimal.

The canonical body is

`kind:u16=8001, count:u32, storage:u8=3, claims:u8, measurements:u8, Z[3], entries, orderedD:D`.

The fixed cost is 44 bytes.

The count is `claims+measurements`, with each population at most eight and the total at most sixteen. The collection is inline.

Each entry uses [Extent and progress encoding](delivery.md#extent-and-progress-encoding) 48-byte layout:

`kind:u8, grammar:u8, state:u8, flags:u8, source:R, authority:R, custody:R, original:R, rawOffset:u32, rawLength:u16, Z[2], represented:u64, observed:T`.

The two populations use the same physical width. Their roles are determined by their positions in the collection, claims first and measurements second. Preserve authenticated original observation order within each population and the underlying independent discovery order across them.

Use kinds 1–8 in [Extent and progress encoding](delivery.md#extent-and-progress-encoding) order. Grammar values are 1 unsigned binary `u32`, 2 unsigned binary `u64`, 3 canonical unsigned decimal and 4 malformed or unreadable.

State is 1 valid, 2 invalid, 3 disputed and 4 unavailable.

Flags:

- Bit 0 identifies an independently authenticated measurement.
- Bit 1 identifies an actual recognised magnitude beyond `u64`.
- Bit 2 identifies an independently supported representable scalar.
- Bit 3 identifies a claim whose representable scalar is preserved solely as the actual supplied claim.
- Bits 4–7 are zero.

Claim entries cannot set bit 0. Their supplied scalar does not independently establish a measurement. An assessment of independently corroborated declaration content resolves its earlier original and the applicable authority.

Binary grammar requires exactly four or eight bytes respectively. Decimal grammar requires 1–128 canonical digits. An unrepresentable original has its exact retained digits and zero inactive scalar. Malformed input is limited to its actually observed bounded extent. An unavailable original supplies neither content nor a positive measurement.

Each `rawOffset,rawLength` resolves within the exclusive raw original of the named earlier record. It never addresses an arbitrary region chosen by the reader.

An entry's logical identity is

`H("d8-extent-entry", population:u8 || logicalEntry)`,

where population is 1 claim or 2 measurement and `logicalEntry` uses the [logical conversion](catalogue.md#storage-membership-and-binding). Use

`H("d8-extents",u8(claims) || u8(measurements) || orderedEntryDs)`

for `orderedD`.

### Dependencies, originals and tag 147

Allow 80 direct dependency occurrences **only** for this subtype at C30 and C31.

For entry `i`, the five dependency numbers are `5i+1…5i+5`, in this order:

1. Source.
2. Authority.
3. Custody.
4. Raw original.
5. Observation clock.

The occurrence, authority and credit masks are respectively `01,03,03,01,03` hexadecimal for an unsupported claim. For an independently supported measurement or established declaration add credit bit `04` to the relationships actually providing that support. A claim that remains contested gets no inferred credit.

Retain repeated occurrences exactly. One source used by sixteen entries still contributes its sixteen source occurrences.

The 80 dependency entries occupy bytes 256–895 of the existing relationship record. Bytes 896–1023 remain zero. Every other relationship record retains its ordinary 64-entry limit.

The descriptor has no other direct `R` operands. The authority and access fields of its separate relationship record remain individually verified under [Storage, membership and binding](catalogue.md#storage-membership-and-binding).

For the favourable transfer, select the following earlier source relationships:

- T41 retains the original sender declaration and corresponding source observation.
- T42 retains the independent actual recipient and exact-extent observation.
- T43 retains the independently observed framing and contiguous preservation relationship.

This is a specific occupation premise. It requires that the actual T43 observation independently includes that preservation observation. A distinct separately issued preservation original consumes its own additional position.

For the first episode, the ordered relationship is

`actual receptor and earlier supporting originals → T65 → T23/147 → T3 → applicable T8 and T4`

T23 is the raw extent observation descriptor. Its `original` identifies the actual earlier receiver original where one exists. Its `observations` identifies T65. Its `basis`, `receptor`, `authority` and `custody` retain their own genuine earlier relationships.

Retain the field dictionary 52-byte tag-147 body. The collection itself does not establish receiver creation or preservation.

### Maximum-frame declaration

Apply this declaration to the corresponding receiver episode.

Select the declaration role before admission. For normal CIWP, use the actual `u32` body field at header offset 8.

A verified declaration of 65,536 represents an expected complete frame of 65,568 after checked addition of the 32-byte header. Retain the body declaration itself in the declared scalar.

Assess independently:

1. Declaration presence.
2. Receiver creation.
3. Independently supported actual minimum.
4. Actual exact magnitude.
5. Preserved extent.
6. Unsupported and excess offsets.
7. Actual comparison.

The maximum-frame case with supported minimum 65,569, incompatible exact assertions including an over-width assertion, and a retained prefix of 65,568 has the following outcomes:

| Quantity | Selected result |
| --- | --- |
| T3 status | 5 |
| Declared body, independently established | 65,536 |
| Actual minimum | 65,569 |
| Actual exact | Absent |
| Retained | 65,568 |
| First unsupported and excess offsets | 65,568 each |
| T3 flags with independently established declaration | `057b` |
| T3 flags without a selected declaration scalar | `057a` |

The difference is bit zero alone.

For the independently examined matching prefix the adverse B1 remains `9580`, examined progress 65,568 and disposition 6, absent a higher proved comparison failure.

An established first-pair difference activates offset zero, requires at least one examined pair and gives disposition 2. Preserve the independent surplus and over-width evidence.

An unresolved actual extent does not remove an established declaration. An over-width assertion cannot manufacture a saturated numeric value.

There is no additional storage charge.

### Actual reception and extent evidence

Use [Extent and progress encoding](delivery.md#extent-and-progress-encoding) exact extent collection body.

`kind:u16=8001, count:u32, storage:u8=3, claims:u8, measurements:u8, Z[3], entries, orderedD:D`.

Each 48-byte entry retains the original kind, grammar, state, flags, source, authority, custody, original, raw offset, length, represented scalar and observed time.

At most eight claims and eight measurements are allowed. Claims precede measurements in original order within each population. Independently preserve total discovery order.

Use the [raw extent grammar](#raw-extent-originals) and [comparison dispositions](#delivery-comparison-and-correspondence).

For unavailable content select state 4, grammar 4, zero raw offset, length, scalar and flags. The original reference identifies the genuine earlier adverse acquisition observation. The remaining source, authority, custody and observation-clock relationships are still mandatory.

Malformed available bytes retain their actual bounded extent. A missing scalar cannot establish a positive measurement.

Each entry has exactly five dependency occurrences in source, authority, custody, original and clock order. Apply `01,03,03,01,03` before actual separately established credit. An independently substantiated measured relationship may add bit `04` for its contributing fields.

Use the association dictionary `d8-extent-entry` and `d8-extents` logical construction, binding the population discriminator.

The general T43 preservation observation must actually establish the claimed contiguous extent. A separately issued preservation observation receives an additional independently funded original.

| Entries | Body bytes | Dependency occurrences | Exclusive relationship end |
| --- | --- | --- | --- |
| 3 | 188 | 15 | 376 |
| 13 | 668 | 65 | 776 |
| 16 | 812 | 80 | 896 |

All fit inline. The sixteenth entry ends before byte 896. The last 128 relationship bytes are zero.

Only the original T65 and the later C28 collection have the exception permitting 80 direct relationships.

The first episode is ordered as follows.

1. Actual earlier receptor, authority, raw acquisition and supporting originals.
2. Actual T41–43 observations and separately required extent originals.
3. T65 extent collection.
4. T23 tag 147.
5. Actual T3, applicable installation observation T8 and delivery T4.
6. Actual comparison and correspondence, validation, recheck and disposition.

An actual receiver installation must be under cleanup ownership before semantic parsing. Its genuine newly acquired tag-77 originals precede T8.

### Descriptor and native hazards

For the selected LP64 ABI, the reviewed reference has 16-byte ancillary headers, eight-byte alignment, four-byte descriptors and twelve-byte credentials.

A 120-byte receive allocation can deliver 18 complete descriptors with the expected credentials layout and up to 26 without the credentials record. The accepted semantic maximum of 16 cannot determine the cleanup maximum.

Require raw control validation, actual delivered lengths, truncation flags, credential count and correspondence, complete delivered descriptor enumeration, access, identity, alias and custody checks. Unsupported control-bearing options are excluded.

The two C15 hazard groups each contain:

- 26 independently acquired original-object groups.
- 26 recipient/installed holder groups.
- 26 surviving sender or queued-holder groups.
- Four separately funded supporting groups for acquisition, credentials/ancillary, enumeration and containment/disposal.

Each requires 480 product pairs. Two consume 960 pairs, 15,728,640 indexed bytes and 30,720 append bytes per image.

A third independently possible hazardous exercise must be prevented by prior authority. Unallocated object positions elsewhere cannot absorb it.

C14's twenty primary native effects follow the named native controls. Its twelve additional effect groups follow authenticated actual occurrence order. At most two independent effects per native relationship are selected. Each effect retains request, effect, authority, verification, surviving rights, continuing control, disposition and recheck.

C14's delayed assessment half provides one distinct subsequent observation per effect. It cannot authorise another effect.

The C13 original-object dictionary retains all 64 subjects in the [object, holder and effect orders](native-lifecycle.md#object-holder-and-effect-orders). Object 45 is the selected held file or directory. Object 27 and objects 28–42 establish the restricted child and its own observation vector. A guest observation does not establish the child's vector.

Each designated original has two initial holder entitlements. Additional holders consume C29 groups in authenticated discovery order, through 128. A 129th independently necessary additional holder exceeds the selected route.

### Maximum frame and comparison

Retain the adverse delivery review and [Extent and progress encoding](delivery.md#extent-and-progress-encoding) complete interpretation.

| Fact | Established-declaration case | No selected declaration |
| --- | --- | --- |
| Expected complete frame | 65,568 | 65,568 where independently established |
| Actual lower bound | 65,569 | 65,569 |
| Exact actual length | Absent | Absent |
| Retained | 65,568 | 65,568 |
| First unsupported offset | 65,568 | 65,568 |
| First excess offset | 65,568 | 65,568 |
| T3 status | 5 | 5 |
| T3 mask | `057b` | `057a` |

The declared body length, when independently established, is 65,536 at offset 8.

For a fully examined matching retained prefix, preserve adverse B1 `9580`, progress 65,568 and disposition 6. An independently established first difference at pair zero requires at least one examined pair and gives disposition 2, with surplus still recorded.

The 145/146 packet with preservation failure at 100 retains separate expected, actual and retained facts, delivery 3 and at most 100 accessible pairs. A later packet cannot repair it.

An unselected stream comparison would require its own framing interpretation. No subsequent stream byte alone establishes that the preceding packet exceeded its length.

## Additional extent sources

For C28's third constructor, `B(16,16)`, every reserved source position has the same complete earlier tag alphabet

```math
[59,104,105,153].
```

The applicable extent purposes are exactly [Extent and progress encoding](delivery.md#extent-and-progress-encoding) eight meanings.

| Kind | Meaning | Raw declaration or acquisition | Independent observation or measurement | Failed acquisition | Separate association or adverse finding |
| --- | --- | --- | --- | --- | --- |
| 1 | Declared body | 59 | 105 | 104 | 153 |
| 2 | Declared complete frame | 59 | 105 | 104 | 153 |
| 3 | Actual exact extent | 59 | 105 | 104 | 153 |
| 4 | Actual minimum | 59 | 105 | 104 | 153 |
| 5 | Retained prefix | 59 | 105 | 104 | 153 |
| 6 | First failed preservation | 59 | 105 | 104 | 153 |
| 7 | First excess | 59 | 105 | 104 | 153 |
| 8 | Examined comparison extent | 59 | 105 | 104 | 153 |

The columns are distinct original roles. The numerical kind never converts an asserted quantity into an independent measurement.

For this constructor specialise the inherited bodies as follows.

| Tag | Selected body restriction | Maximum canonical bytes |
| --- | --- | --- |
| 59 | Actual immutable or partial acquisition discriminator `u8`, extent kind `u8`, owner `P`, source `r`, length `u32`, digest `D`, exact local `Slice` | 110 |
| 104 | Acquisition stage `u8`, last valid `r`, operation `r`, assignment `r`, `K`, original `r`, uncertainty `B` | 20 |
| 105 | Extent kind `u8`, actual actor `P`, subject `r`, earlier ordered basis `R`, disposition `u8`, observed `T` | 24 |
| 153 | [Logical record register](catalogue.md#logical-record-register) corrected body with [Additional extent sources](delivery.md#additional-extent-sources) applicable variants | 252 |

In 59 use discriminator 1 for complete and 2 for partial. Historical receipt and asserted absence variants of 59 are excluded here. In 105 use the association dictionary extent state for disposition, retaining the separately authenticated claim or measurement population in its originating relationship and entry.

An ordered basis is an actual earlier registered collection. Reference an existing identical basis. Where a separately necessary reference-only basis is required, use its earlier C33 directory under [Dependency pages and collection order](catalogue.md#dependency-pages-and-collection-order), subject to the cumulative page cut.

These refinements apply solely to this specialised constructor.

### Ownership and admissibility

Use the following exclusive resolution.

1. Resolve the original key before allocating. An already established T41–43, T66, applicable earlier comparator, native original, later receiver source or other specifically owned original retains its own tag and position. An unchanged reference consumes no C28 source position.
2. A newly necessary original having an exclusive specific owner under [Exclusive first owners](catalogue.md#exclusive-first-owners) is produced there. This includes a genuine native observation 79, native frame 107, registered comparison or adjudication. Reference it from the extent evidence.
3. An otherwise independently additional extent acquisition uses 59. Preserve actual malformed, disputed, partial and over-width bytes within the inherited grammar.
4. An independently issued extent assertion, checked declaration, observation or measurement uses 105. Its actual earlier basis distinguishes its claimed content from independently established support.
5. A genuine failed acquisition uses 104, with the applicable earlier references and failure diagnostic.
6. A separately issued relationship to a previously established original uses 153 variant 2 or 3 as applicable. Independently established absence, inapplicability, adverse observation, dispute and continuing assessment use variants 4–8 under the [registered priority](catalogue.md#stable-relation-and-masks). A 153 cannot originate a positive raw acquisition or replace a necessary measurement.

There is no remaining source-dependent tag choice.

For an available entry, `source` identifies the authentic source assertion or observation. `original` identifies the exact earlier record retaining the raw extent. They may agree where one genuine original supplies both relationships. Preserve both dependency occurrences.

A separate raw claim and separate genuine measurement consume two original positions when neither has an earlier owner. A separately issued assertion concerning the acquired claim consumes another position if genuinely required. An ordinary reference between them creates none.

For unavailable acquisition retain the genuine 104, or the already established specific adverse acquisition original. A separately required adverse relationship remains independently attributable. Use [Extent and progress encoding](delivery.md#extent-and-progress-encoding) state 4, grammar 4 and zero inactive raw quantities and flags. The source, authority, custody, adverse original and clock remain mandatory.

For available malformed material use the actual bounded bytes and applicable adverse state. Require independent measurement support for bit 0, preserve over-width and supported-scalar distinctions, and reserve bit 3 for the actual supplied claim alone.

Retain the association dictionary claim-before-measurement collection order, underlying discovery history, five dependency occurrences per entry and `d8-extent-entry` and `d8-extents` preimages.

The sixteen C28 groups are assigned by the protected requirement order of the actual collections needing additional originals. Within each, assign additional originals in protected discovery order, with the construction original-source tie-breaks. One independently issued original used repeatedly consumes one position.

The group is exhausted after sixteen originals, even if fewer than sixteen entries were needed. A seventeenth original cannot be relocated to C32. The same applies to a seventeenth independently necessary source group.

The earlier alphabet is exactly `[59,104,105,153]`. The respective body limits independently reproduce as 110, 20, 24 and 252 bytes.

The raw-acquisition-plus-measurement continuation consumes two additional originals. Failed acquisition consumes its genuine adverse original. An unreached group consumes none. All begin with the identical earlier template.

The unavailable alternative retains state 4, grammar 4, mandatory original provenance and zero inactive quantities. A disputed claim cannot establish an independent measurement.

The ordinary-list and extent-source templates occupy 148 and 152 bytes respectively. Their canonical maxima are 295 and 252, with no external entitlement. The registry remains 196,608 rows and 12,582,912 bytes.

## Later observation and original receipt histories

Apply three distinct rules.

**Same occurrence, later evidence.** The earlier uncertain observation survives. The later actual original obtains its own record and discovery boundary. It does not create a second AD, entitlement or irreversible exercise.

**Actual second reception.** Preserve its distinct occurrence, original bytes, installed effects and holder population. Use its separately pre-funded shadow or other genuine transport reservation. No lawful AD is invented.

**Additional assessment without new bytes.** Preserve the independently consequential assessment and its earlier original association. It cannot acquire fresh receiver bytes through a historical locator.

The maximum per AD is one original episode and one later episode. Any independent third receiver episode is outside the selected population.

An actual hidden earlier exposure that can require another receptor must be charged before the original actor obtains its independently actionable capability.

The sixteen relationships in either group are:

1. Actual claim or assessment opening.
2. Issuer or independent observer.
3. Original order and discovery.
4. Earlier AD.
5. Actual received occurrence.
6. Delivery observation.
7. Original authority.
8. Continuing validation authority.
9. Custody and access.
10. Earlier receipt or assessment.
11. Actual raw claim.
12. Validation observation.
13. Independent verification.
14. Discrepancy membership.
15. Settlement effect.
16. Remaining rights and closure.

Tag 149 is:

`revision:u16=1, occurrenceKind:u8, state:u8, admission:R, actualDelivery:r, earlierReceipt:r, original:R, authority:R, verification:r, discrepancy:r, settlement:r, effective:T, discovered:T, K, Z[2]`.

Occurrence kinds are 1 new claim, 2 independent assessment, 3 independently originated receipt with indivisible assessment and 4 retrospective disproof.

A delivered claim and an independently later assessment consume two positions in the occurrence population. A single genuine direct receipt-and-assessment observation under an independently established authority consumes one.

A new independently necessary communication must have its own earlier MT and AD. The direct-observation form cannot absorb a message.

Receipt validity requires the actual delivered occurrence, applicable issuer, authority, matching operation, sequence and contents, independent authentication and coverage of that actual event.

A valid negative receipt can settle D. It cannot validate the substantive transmission.

For a given AD:

- No applicable validated receipt leaves D outstanding.
- Exactly one recognised valid receipt discharges its D once.
- An invalid earlier receipt followed by one genuine valid receipt permits that one discharge.
- A matching repeated observation of the same genuine receipt changes no debt.
- A second distinct valid receipt is a duplicate integrity failure. Preserve both. The AD cannot receive a second discharge. A material conflict that defeats unique substantiation restores the reconstructed debt.

No earlier assessment is overwritten.

### Debt, exposure and storage

Retain [Reception, comparison and storage](delivery.md#reception-comparison-and-storage).

```math
D_o=A_o\setminus V_o,\qquad D_r=A_r\setminus V_r.
```

Track original and reconstructed E and S independently.

| Event | D | E | S |
| --- | --- | --- | --- |
| Reserve and admit one data occurrence | +1 | 0 | +1 |
| Actual exposure | 0 | +1 | 0 |
| Independently valid data receipt | −1 | 0 | 0 |
| Admit reverse credit | +1 | 0 | 0 |
| Validate and independently recognise credit | −1 | −1 | 0 |
| Actual independently established staging disposal | 0 | 0 | −1 |

The rows describe distinct events. When a reservation precedes admission, S is charged at reservation. The admission must reference that original charge and cannot charge it a second time.

The ordinary limits remain four unpaid admissions, four outstanding data credits per direction and four physical staging generations.

Apply pre-admission checks to original debt and independently established effective debt. A concealed earlier admission or reconstructed excess permanently fences affected ordinary progress.

Use B3 priority `4 > 5 > 2 > 3 > 1`.

A known contained writer retains state 1. Unknown indispensable ownership gives 5. Contradictory ownership or disputed disposal gives 4.

For independently proved non-creation following exposure, require extinction of all delayed transmission and receiving powers, complete holder and writer closure and actual independent disposal. A genuine adverse B3 state 2 can reduce S. It cannot reduce D or E. The resulting `(1,1,0)` remains permanently fenced.

The positive application of malformed or unavailable correspondence is prohibited independently of debt settlement.

Select tag 148 revision 2, retaining its 64-byte width:

`revision:u16=2, episode:u8=2, variant:u8, originalEpisode:R, admissionOrBasis:R, MT:r, PG:r, raw:R, T3:R, T4:R, assessment:R, effective:T, discovered:T, K, Z[2]`.

Variant 1 is later actual evidence. It requires C31 and the genuine later raw and receiver products.

Variant 2 is an independently consequential assessment without new receiver material. Its raw, T3 and T4 references name the genuine earlier products under assessment. The independently issued assessment is new. The new receiver positions and C31 stay unpopulated. An absent earlier indispensable product cannot be invented to form this variant.

Every independently occupied production costs its pair of indexed positions and append entitlements. Charge actual effective controls separately.

A second **actual reception** has a different occurrence, dedicated pre-funded transfer or shadow reservation and distinct installed effects and holders. It cannot consume the assessment-only route. No AD is created merely to explain that reception.

A third independently necessary receiver episode remains unsupported.

The original unresolved example retains `(D,E,S)=(1,1,1)` immediately after exposure. Genuine later evidence of the same occurrence can support a valid negative receipt and subsequently `(0,1,1)`. Only physical disposition affects S. Directional exposure retains its separate recognition requirement.

### Receipt multiplicity

The original claim, its independently observed later assessment and a retrospective disproof use their respective actual independently consequential groups. The indivisible receipt-and-assessment variant requires one genuine original with both properties.

For each actual AD and each view, construct the ordered set of distinct independently substantiated receipt **original identities**. Preserve the complete ordered observation population separately.

- Zero valid originals leaves D outstanding.
- One distinct valid original settles D once.
- An invalid original followed by exactly one independently valid original permits that one settlement.
- A second observation of the same valid original adds no credit.
- Two distinct independently valid originals defeat unique substantiation, including where their contents are equal. Restore reconstructed D, retain both originals and the duplicate integrity failure.

The historical account retains its actual earlier credit history. A retrospectively established loss remains visible in reconstruction.

This follows the [published exact-one receipt rule](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/scanner-evidence-contract.md#L26-L34).

### Later receiver and receipt populations

C28's first constructor is sixteen groups of 33 products.

In each C28 receiver group the original 32 fields occupy positions 0–31. Additional field 32 owns the separate extent collection, giving 33 products. Apply the [receiver substitutions and inactive variants](#later-evidence).

Group selection is by first independently protected discovery requiring an additional receiver episode. Each group binds one exact earlier transfer. The same transfer cannot receive a second such group.

| Variant | Required treatment |
| --- | --- |
| Later actual evidence of the same reception | Preserve original adverse episode, actual later source, authority, custody, measurements, new extent collection and tag 147, new T3/T8/T4, comparison and closure |
| Additional assessment with no new receiver material | Use the genuine earlier tag 147, T3 and T4, the new independent assessment and tag 148 variant 2. Leave new receiver, vector and extent products absent |
| Genuine second reception | Use a distinct previously funded original or shadow transfer, its own raw backing, actual installation, effects and holders |
| Third separately necessary receiver episode | Outside selection, stop affected reliance |

For variant 1 T148's raw field resolves the new tag 147. For variant 2 it resolves the earlier tag 147. The variant-2 closure never obtains a freshly manufactured receiver original.

C28's second constructor has sixteen groups of 32. Each selects one original transfer in discovery order and provides two consecutive sixteen-field later receipt or assessment groups.

Use [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories) exact sixteen-role order and tag 149. A separate claim followed by a distinct assessment consumes both groups. An indivisible independently established original carrying both properties consumes one.

The third constructor supplies sixteen separately identified extent-source groups of sixteen originals. Each is assigned to one actual collection in protected discovery order. Earlier identical originals are referenced. An independently issued extra measurement receives its own position.

Use the first adverse comparator and additional comparator orders in the [later receiver and receipt populations](#later-receiver-and-receipt-populations) for the last two F populations. The second comparator occupies its required separate original and independent adjudication. No historical comparator is rewritten.

For thirteen entries supported by three existing originals, ten new original pairs plus the collection cost

```math
11(16,416)=180,576
```

bytes of indexed and append backing per image. For sixteen independently originated sources plus their collection the corresponding cost is 279,072 bytes.

These figures exclude separately needed control events and extra verification observations.

### Debt, exposure and storage

Use the original and independently reconstructed accounts separately.

```math
D_o=A_o\setminus V_o,\qquad D_r=A_r\setminus V_r.
```

A valid receipt is counted by genuine original identity. Preserve the complete ordered observations separately.

- Zero valid originals leaves the admission unpaid.
- Exactly one settles the debt once.
- An invalid earlier claim followed by one genuine valid receipt permits that one settlement.
- Two observations of one genuine receipt provide one discharge.
- Two distinct independently valid originals defeat unique substantiation. Restore reconstructed debt and retain the duplicate integrity failure.

Positive and negative valid receipts can settle delivery debt. A negative receipt provides no processing or successful correspondence credit.

| Event | D | E | S |
| --- | --- | --- | --- |
| Reserve receipt generation | 0 | 0 | +1 |
| Admit data | +1 | 0 | 0 |
| Expose data | 0 | +1 | 0 |
| Independently validate delivery receipt | −1 | 0 | 0 |
| Admit reverse credit | +1 | 0 | 0 |
| Validate and recognise applicable credit | −1 | −1 | 0 |
| Independently dispose of staging | 0 | 0 | −1 |

The ordinary limits remain four unpaid admissions, four outstanding data credits per direction and four physical staging generations.

An unresolved exposure gives `(1,1,1)`. A later valid negative receipt can give `(0,1,1)`. Actual independent disposal is still necessary.

Use B3 priority `4 > 5 > 2 > 3 > 1`. Proved non-creation and extinction of all receiving and transmission powers can release S without releasing D or E. Preserve the fenced `(1,1,0)` history.

A concealed earlier admission or later reconstructed excess defeats further affected ordinary progress.

### Later evidence

For C28 the following are the complete substitutions.

**Receiver constructor.** Use these local fields and reserve field 32 for the separate extent collection.

| Local fields | Selected meaning |
| --- | --- |
| 0–3 | Earlier episode relationship, AD or adverse basis, MT/PG, continuing authority |
| 4–7 | Later source, independent access, custody, tag 147 |
| 8–11 | Creation, magnitude, preservation, framing |
| 12–15 | New T3, actual credential/ancillary original, new T8, new T4 |
| 16–19 | Comparison access, comparison, adjudication, correspondence |
| 20–23 | Independent assessment, effect inventory, holder relationship, continuing charge |
| 24–27 | Actual T9, T10, B3 and discrepancies |
| 28–31 | Recheck, effective rights, recovery relationship and tag 148 |
| 32 | Actual new extent collection 98/8001 |

For a required genuinely new receiver vector, field 0 instead owns its 156 opening, resolving the earlier episode and authority. Field 21 owns the vector descriptor. The distinct earlier-episode association is a class-10 supplementary original whenever separately required. The original sender vector remains earlier evidence.

An independently required further vector population is outside this single later-episode selection and needs a separately reserved actual reception.

Variant 1 retains every actual new original and its earlier dependencies. Variant 2 uses the earlier raw, T3 and T4 in tag 148. It leaves the new receiver, vector and extent products inactive, retaining only genuinely reached assessment and continuing facts.

**Receipt constructor.** Each of its two sixteen-field groups follows [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories), with tags determined as follows.

```text
opening, issuer, order/discovery, AD, received occurrence,
delivery, original authority, continuing validation authority,
custody/access, earlier receipt, actual original,
validation, independent verification, discrepancy collection,
settlement effect, tag 149
```

Positions 3–5 and 9 reference their actual earlier originals. Position 10 owns the new original claim. Position 11 owns its applicable validation. Position 12 independently verifies it. Position 15 binds the occurrence and remaining rights in the tag-149 form.

An independently received claim and subsequently issued independent assessment use both consecutive groups. An actual indivisible claim and verification under a separately established original authority can use one. The mere existence of a verifier receipt V cannot satisfy the second substantive duty.

**First adverse comparator constructor.** Use these sixteen subjects in order.

```text
authority, actor/access, pair observations, extent/generation,
ownership, outstanding obligations, framing, ordered basis,
first-claim check, single-claim adjudication, issue,
invalid/over-width evidence, discrepancies, applicability,
recovery, adverse disposition
```

The first comparison remains T11. The adjudication selects 142 at field 9 when applicable.

**Additional comparator constructor.** Select the following complete order in place of the indirect earlier placement reference.

```text
second authority, actual independent access, second comparison,
original extent and subject, comparison verification,
independently established examination basis, adjudication 142,
verification directory, discrepancy directory, claimed progress,
supported equal prefix, disputed offsets, continuing custody,
affected credit, recovery association, final disposition
```

The second comparison at field 2 is the complete comparison or 140. Its field 6 adjudicates the two actual claims. A single-claim adjudication and a later two-claim adjudication are different original assessments if both were issued.

C29 consists of additional H groups, subsequent eight-field assessments using the C14 assessment dictionary, and failed acquisitions using the normal F dictionary with an actual failure 104 at field 6.

### Delivery, debt and disposal

Retain the catalogue maximum-frame cases.

* Actual lower bound 65,569 with 65,568 retained has status 5 and the established-declaration or absent-declaration masks `057b` or `057a`.
* Fully examined equal retained prefix gives adverse comparison `9580`, progress 65,568 and disposition 6.
* First actual difference at pair zero gives disposition 2 with positive examined progress.
* A terminal 146-byte occurrence against 145 expected with a preservation failure at 100 gives delivery 3 and at most 100 accessible pairs.
* A later observation preserves the original failed preservation.
* A genuine second reception consumes a separate previously funded original or shadow transfer.
* Two apparently matching 145-pair comparator claims do not establish 144 equal pairs without their independent basis.
* Actual unresolved creation and an independently failed examination retain the failed-comparison disposition. They cannot establish fabricated magnitude or examination progress.

Preserve the separate original and reconstructed debt sets.

One genuine valid receipt settles once. A second observation of that receipt changes no debt. Two distinct independently valid conflicting originals defeat unique substantiation and restore reconstructed debt. Retain the earlier historical discharge.

Exposure can leave `(1,1,1)`. A valid negative receipt can give `(0,1,1)`. Independently proved non-creation and extinction of every delayed power with physical disposal may establish `(1,1,0)`.

A storage disposal cannot repair an unpaid delivery or release an unreturned data credit.

An admitted correction remains charged through its actual settlement. The right is consumed on admission. Preserve one per original, eight globally, no chains and the earliest applicable cutoff, including the 930-second attempt limit and relevant thirty-second intervals.

A correction cannot retroactively create historical release, scanner consumption or lawful receipt.

## Transport fields and preconditions

Read T1–T32 as logical relationships at the start of each eighty-field reservation. T19 associates the earlier T68 product, T21 observes issuance, T7 preserves exposure and C14 owns an actual native effect. Additional episodes and receipt assessments consume C28 productions. Only the first 32 local fields have the designated X supporting raw subextents.

| Local slot | Earlier or actual original | Required issuer or observing role |
| --- | --- | --- |
| 1 | T1 immutable original offer | Actual sender, independently captured |
| 2 | T2 actual admission | Independent admission owner |
| 3 | T3 actual receiver occurrence | Recipient observation owner |
| 4 | T4 delivery and framing | Independent delivery observer |
| 5 | T5 validated receipt or its adverse absence | Actual validator or independent absence observer |
| 6 | T6 subsequent recheck | Independent reconstructor |
| 7 | T7 actual exposure, prevention or uncertainty | Actuator or independent veto observer |
| 8 | T8 credentials, ancillary and installed effects | Independent actual receiver observer |
| 9 | T9 holder, copy and writer inventory | Custody observer |
| 10 | T10 physical closure or adverse observation | Independent disposal verifier |
| 11 | B1 actual comparison or adverse observation | Independent comparator |
| 12 | B2 correspondence or its adverse basis | Correspondence verifier |
| 13 | B3 storage disposition | Independent storage verifier |
| 14–17 | Four class-specific auxiliaries | Defined below |
| 18 | Original prospective message ticket | Route authority |
| 19 | Earlier registered original product or native-operation original | Actual product issuer |
| 20 | Applicable earlier route, approval and phase authority | Independent route authority |
| 21 | Actual product issuance or established non-issue | Independent issue observer |
| 22 | Actual ticket/product/admission association | Independent association observer |
| 23 | Raw receiver observation before T3 | Independent receiver observer |
| 24 | Earlier exclusive token/backing and applicable custody relationship | Backing authority |
| 25 | Independent writer and copy observations supporting T9–T10 | Custody verifier |
| 26 | Final owner and remaining-rights collection | Independent custody owner |
| 27 | Actual interruption or independently proved prevention | Applicable controller |
| 28 | Withdrawal, timeout or other applicable adverse act | Earlier authority |
| 29 | Historical view following actual physical disposition | Custody observer |
| 30 | Retrospective challenge or independent recovery association | Independent reconstructor |
| 31 | Original settlement supporting relationship | Settlement observer |
| 32 | Reconstructed settlement supporting relationship | Independent reconstructor |

Additional slots 14–17 have these exclusive interpretations.

| Position family | Four auxiliary originals |
| --- | --- |
| Correction | Actual unspent right, immutable proposal, retained replacement, effective correction or independently observed non-effect |
| Publication | Actual consumption or prevention, issued product relationship, actual publication observation, delivery relationship |
| Direct continuing or emergency observation | Original observation, authority and custody, exposure or obligation, actual closure or outstanding disposition |
| Adverse offer | Actual offer, refusal observation, first applicable affected relationship, continuing cost or exposure |
| Shadow transfer | Discovery, independent original association, historical settlement challenge, affected-generation relationship |
| Failed ingress | Rejected original, failure, independent non-consumption or uncertainty, continuing custody |

Use the supporting original region as 32 individually bounded 1,024-byte physical subextents, one per field T1–T32 in the [transport slab](catalogue.md#external-regions-and-exact-subdivisions). An inline indexed body does not require a second original copy unless the selected role has a distinct supplied original.

Any supplied original exceeding its selected local support extent must have an earlier named large-original or central supplementary allocation. Otherwise prevent the affected intake.

The original offered, actual received and exceptional extents are separately protected. An exceptional actual arrival cannot use another ticket's reserved maximum receptor.

For the installed-effects population:

- Two kind-15 vectors of 26 entries consume 1,664 bytes.
- The remaining 384 bytes cover the two actual vector descriptors and bounded relationship metadata.
- Each of 52 holder subrecords has four 128-byte sections for original identity, provenance/custody, actual effects and final disposition.
- These embedded members remain distinct from [indexed objects and holders](native-lifecycle.md#object-holder-and-effect-orders) and [physical verification](catalogue.md#one-production-and-its-two-physical-records).

There is no change to the maximum authorised application vector of sixteen.

| T position | Permitted principal |
| --- | --- |
| 1 | 59, immutable offered original |
| 2 | 27, actual admission with the applicable authority union |
| 3 | 59, ordinary receiver or adverse variant 6 |
| 4 | 28 or 139 |
| 5 | 29 or actual protected adverse receipt observation 93 |
| 6 | 94 |
| 7 | 105, actual exposure or independently established prevention |
| 8 | 79, actual applicable credential and installation observation |
| 9 | 99 |
| 10 | 103 for actual custody closure, otherwise 105 for the actual adverse disposal assessment |
| 11 | 105 complete comparison or 140 adverse comparison |
| 12 | 124 or 141 |
| 13 | 131 |

### Transport grammar

The following production order fixes `j`.

| j | Count | Original purpose |
| --- | --- | --- |
| 0–358 | 359 | Data |
| 359–717 | 359 | Reverse credit for data `j−359` |
| 718–824 | 107 | Directed control `c=j−717` |
| 825 | 1 | Publication |
| 826–833 | 8 | Correction `j−826` |
| 834–842 | 9 | Independently authorised containment |
| 843–858 | 16 | Refused or adverse offers |
| 859–874 | 16 | Independently discovered shadow occurrences |

Data ordinals 0–355 are executable chunks, 356 is configuration, 357 is the selected non-empty literal, and 358 is the frozen stderr transfer. Empty material generates no data AD. A zero-length stdout has its own opening and closure.

Use [controls 1–107 and their actual directions](protocol.md#directed-opening-exercise-and-closure). Controls 43–45 cover the selected file or directory.

The twenty native controls remain 5–12, 16–18, 50, 52, 53, 55, 56 and 95–98.

For reservation `j`, one-based local field `s` has

```math
q=80j+s-1.
```

| s | Product and selector |
| --- | --- |
| 1–10 | T1–T10, using [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) explicit tag alternatives |
| 11–13 | B1, B2, B3 for actual data |
| 14–17 | Applicable [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) correction, publication, adverse-offer or shadow auxiliaries |
| 18 | Actual prospective MT, tag 97 subtype 2 |
| 19 | Original registered-product or native-original association |
| 20 | Earlier actual route, tag 97 subtype 1 |
| 21 | Genuine issuance 130 or independently established non-issue |
| 22 | Ticket, product and admission association |
| 23 | Raw receiver extent observation 147 |
| 24 | Earlier actual backing 100 and applicable PG |
| 25–26 | Writer/copy assessment, final-owner and continuing-right collection |
| 27–30 | Interruption, withdrawal, historical disposition, retrospective challenge |
| 31–32 | Separate historical and reconstructed physical associations 143 |
| 33–40 | Route template, phase entry, endpoint generation, actual issuer, authority, operand, independent access, route verification |
| 41–48 | Sender observation, actual recipient observation, framing/preservation, credentials, ancillary original, delivery authority, validator authority, independent settlement observation |
| 49–56 | Data-specific schedule, offered extent, actual extent, comparison access, comparison authority, examination basis, writer inventory, independent staging verification |
| 57–60 | Sender or queued-copy holder's four fields |
| 61–64 | Recipient or destination holder's four fields |
| 65 | Original extent collection, 98 subtype hexadecimal `8001` |
| 66 | Actual raw acquisition or independently observed acquisition failure |
| 67 | Earlier receptor reservation and custodian |
| 68 | Original typed registered source or exact native request/response original |
| 69–70 | Sender and receiver vector openings |
| 71–72 | Actual sender and receiver kind-15 vector descriptors |
| 73–80 | Eight independently protected event mirrors |

The earlier product is separate from the ticket, the offer and the original issuance observation. When a genuine earlier central product exists, T68 is its actual source association. It cannot become a second issuance.

For a native operation T68 retains its actual earlier proposed request or response and the original native class, actual issuing actor, raw length, complete bytes or bounded adverse prefix, operation identity, independently verified endpoint and custody.

The subsequent native submission, installation, manager consequence and response are later originals. No native request is represented as an invented CIWP frame.

Control, credit and reference-only transfers cannot consume data positions. A publication, correction or adverse offer uses only its own auxiliaries. Containment needs its own selected original route and surviving authority.

Each favourable transfer uses 45 baseline fields, eight further fields at 65–72 and eight transition mirrors. Data additionally uses eleven fields. Publication also uses its four auxiliaries.

An absent actual vector has a genuine zero-count descriptor and opening where the selected transport establishes absence of delivered handles. A native operation without an ancillary channel uses its independently established non-applicability relationship. There is no invented credentials message.

### Transport originals

Retain [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) `j`, `s` and 80-position addressing.

The following is the complete principal selection and actual actor rule. `S` and `Rcv` denote the authenticated sender and recipient of the directed transfer. `O` denotes its original registered product issuer.

| T | Product | Issuer rule |
| --- | --- | --- |
| 1 | 59 actual immutable offer | S |
| 2 | 27 genuine admission | 19 |
| 3 | 59 actual receiver, including bounded adverse form | Rcv |
| 4 | 28 or 139 | 20 |
| 5 | 29 or actual absence/adverse 93 | 20 |
| 6 | 94 | 21 |
| 7 | 105 exposure, actual prevention or uncertainty | Actual actuator or independent 18 |
| 8 | 79 applicable installation, otherwise independently established inapplicability | 44 |
| 9 | 99 | 22 |
| 10 | 103 or adverse 105 | 46 |
| 11 | Complete comparison 105 or adverse 140 | 45 |
| 12 | 124 or 141 | 21 |
| 13 | 131 | 46 |
| 14–17 | The four class-specific auxiliaries | [Controls, contingency and exposure](control-and-recovery.md#controls-contingency-and-exposure) |
| 18 | 97 subtype 2, MT | Earlier route authority |
| 19 | Association to T68 and actual applicable earlier product | O |
| 20 | 97 subtype 1, route | Earlier route authority |
| 21 | 130 or established non-issue | Independent actual issue observer |
| 22 | 105 ticket/product/admission association | 19 |
| 23 | 147 | 20 |
| 24 | 100, including applicable PG binding | 17 |
| 25 | 98 independently observed writer and copy inventory | 22 |
| 26 | 98 original remaining-rights and final-owner inventory | 22 |
| 27–30 | Interruption, withdrawal, historical disposition, retrospective challenge | 18, applicable withdrawal authority, 46, 21 |
| 31–32 | Actual affirmative 143 association | 23, 21 |
| 33–40 | Template, phase, endpoint, issuer, authority, operand, independent access, verification | 5, route owner, 35, S, authority issuer, O, 22, 35 |
| 41–48 | Sender, recipient, framing, credential, ancillary, delivery authority, validation authority, settlement | S, Rcv, 20, 44, 44, 20, 20, 21 |
| 49–56 | Schedule, offered extent, received extent, comparison access, comparison authority, examination, writer inventory, staging check | LT issuer, S, Rcv, 22, 45, 45, 22, 46 |
| 57–60 | Sender/copy holder | S or authenticated queued custodian, then 22, 22, 46 |
| 61–64 | Destination holder | Rcv, then 22, 22, 46 |
| 65 | 98 subtype 8001 | 20 |
| 66 | Original acquisition 59 or actual adverse acquisition 104 | Rcv |
| 67 | Independently verified earlier receptor and custodian 105 | 17 |
| 68 | Actual native request/response 107 or independently issued registered source association | O |
| 69–70 | Vector openings 156 | S, Rcv |
| 71–72 | Vector descriptors 98 | S, Rcv |
| 73–80 | Independent transition mirrors 150 | 18 |

Where the role column identifies an independently issued authority observation, the actual earlier authority remains separately accessible. The supporting defaults are 105 for a substantive observation and 153 for an association, with specific 95 or 109 for an actual newly established authority and 59 for a newly retained original.

For a native route without an ancillary channel, T8, T44–45 and T69–72 carry their separately established applicability observations in the favourable supplier considered here. They do not issue fictitious handles or vector descriptors. A CIWP zero-handle route has its actual two zero-count descriptors.

T25 and T26 must independently establish the ordered writer/copy and original/final-owner relationships needed by T9 and T10. They are actual lists. An independently different custody inventory requires its own collection and earlier verification.

T68 owns the earlier proposed operation or actual response. T19 establishes the association to it. T21 establishes actual issue. T7 and the corresponding independent transition retain exposure. C14 owns the separately observed actual native effect. An actual response is another separately charged original.

T33–40, T24, T67 and applicable original route prerequisites precede MT as required. An actual native effect cannot supply its own prospective authority. The issuance original cannot depend on the AD of the offer it authorises.

T66 and T41–43 precede T65. T65 precedes T23. T23 precedes T3. Actual installed objects precede T8. Comparison, validation and disposal follow their independently established prerequisites.

T18 may predate actual issue only when its registered class permits a prospective ticket with the necessary independent earlier operands. Class 77 has the specific order in [Publication precedence](protocol.md#publication-precedence).

On the favourable witness each actual admission uses 45 positions:

- Ten T positions.
- Nine positions 18–26.
- Two association positions.
- Sixteen route and observation support positions.
- Eight holder positions.

Each data admission uses an additional eleven, including its three B records and eight specific earlier supporting records.

Publication uses its four auxiliaries.

A protected direct continuing observation uses four auxiliaries. It creates no AD.

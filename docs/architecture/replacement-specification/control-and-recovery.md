# Control and recovery

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Use the actual [admission and delivery history](delivery.md), not an asserted balance. Keep the loss, interruption, late disclosure and available remedy separate. The specialised control inventory and exposure restrictions below govern all growth and reuse. Full duplication and independently indexed comparison apply. Conditions for immutable sharing describe a separate, unselected alternative.

- [Continuing protection and custody](#continuing-protection-and-custody)
- [Independent inventory and events](#independent-inventory-and-events)
- [Controls, contingency and exposure](#controls-contingency-and-exposure)

## Continuing protection and custody

A correction is separately authorised and independently admitted. It reinterprets its genuine earlier subject within scope. It confers no new exercise. The protected payment, effect and custody histories remain independent when a correction changes a credit.

### Admissions, receipts and correction rights

Individual accountability

Each admitted consequential transfer reserves six independent supporting records:

1. Offered original.
2. Admission.
3. Received original or original non-delivery/partial-delivery observation.
4. Actual delivery.
5. Validated receipt or absence.
6. Independent recheck.

A negative validated receipt establishes that the actual malformed or rejected delivery was accounted for. It does not establish substantive correctness.

Adverse pre-admission offers do not create admitted debt.

```text
Debt
Let:
```

- A_o be originally observed admissions.
- V_o be admissions with exactly one independently valid original receipt.
- A_r be reconstructed admissions.
- V_r be reconstructed substantiated receipts.

```math
\begin{aligned}
D_o&=A_o\setminus V_o \\
D_r&=A_r\setminus V_r \\
K&=(A_o\triangle A_r)\cup(V_o\triangle V_r)\cup\{\text{other established contradictions}\}.
\end{aligned}
```

A duplicate or unsolicited receipt cannot create an additional credit.

An unsubstantiated earlier receipt changes reconstructed debt. It does not rewrite the original receipt history.

A queued receipt is unpaid.

The two settlement tables each contain a four-byte cell per admitted ordinal.

```text
admissionState:u8
receiptState:u8
ownershipState:u8
disputeFlags:u8
```

Admission states are absent, admitted, delivered and partial.

Ownership states are retained, independently released, disputed and unavailable.

The dispute bits cover original, delivery, credential, receipt, timing, correction, ownership and other contradiction.

Separate complete original records remain authoritative.

Four outstanding

For each new ordinary or correction admission require:

```math
|D_o|<4.
```

This applies to controls, data, credits and evidence transfers.

There is a separate maximum of four outstanding class 16 frames per direction.

A valid recipient observation can settle delivery debt without returning transport credit.

The later credit is independently admitted and accounted for.

An attempted fifth ordinary debt is refused before admission. Preserve its original offer and the first effective stop.

An independently revealed earlier concealed admission expands reconstruction. It cannot rewrite the original admission sequence.

Corrections

The eligible original subjects are:

- Worker observation.
- Host observation.
- Lifecycle observation.
- Material or disposal observation.
- Actual delivery disposition.
- Original authority observation.

The original subject, designated correction issuer, route, entitlement and maximum correction period must have been preselected.

Each original has at most one correction right. There are at most eight correction admissions globally.

The sequence is:

Original admission

→ eligible unspent correction right

→ immutable correction proposal

→ correction admission

→ actual delivery

→ validated receipt

→ effective correction relationship

The original and replacement evidence remain separately retained.

An affirmation can preserve applicability only under [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery).

Narrowing, contradiction and withdrawal can remove credit or eligibility. They cannot create missing historical facts.

A second correction, chained correction or ambiguous subject is rejected.

An admitted correction without its validated receipt is independently unpaid.

No ordinary or correction admission is permitted after the first effective stop.

First stop and containment

The stop fixes the affected scope, original admitted prefix, outstanding and pending obligations, reason and effective time.

A stopped prefix cannot acquire a successful completion seal, even if all earlier debts subsequently settle.

Reserve nine independently protected cancellation or containment relationships per represented fresh session:

- Two cancellation notices.
- Two prevention or possible-commitment dispositions.
- Five bounded role-specific refusal, containment or ownership observations.

The safety mechanism is the earlier original control. It does not depend on obtaining an ordinary slot or completing a cancellation message.

### Independent accounting dimensions

Three quantities must remain separate.

| Dimension | Increases | Decreases |
| --- | --- | --- |
| Admission debt | Actual admitted obligation | Independently valid receipt |
| Directional credit | Actual exposed data frame awaiting applicable credit | Actual recognised return of that credit |
| Receipt-byte storage | Protected separately received capacity committed before exposure | Independent disposal after lifetime-safe correspondence or separately charged permanent retention |

Receipt validation alone cannot replenish the third quantity.

A credit cannot prove actual custody of the corresponding received bytes.

For [first exposure](delivery.md#admission-and-exposure) of an admitted class 16 frame require all of the following together.

- Its existing admission and outstanding reservation.
- Remaining directional credit for this exposure.
- Its already protected physical receipt slot and exact reserved generation.
- Continuing capacity and custody for its retained offered original.
- Current exposure authority for the exact transfer and route, actual sender and recipient custody, valid time and no effective stop.
- Effective independent control of the relevant writers and queues.

Do not reserve a second ordinary obligation or physical receipt slot for the frame. Four reserved frames can still reach exposure under these conditions. A fifth ordinary admission while four remain unpaid is prohibited.

Saturated progress example

1. Admit four data frames and allocate four receipt slots.
2. Expose the first frame under those conditions and independently validate its delivery.
3. Original debt falls to three.
4. Admit the corresponding credit as a separate obligation.
5. Validate credit delivery.
6. Directional credit becomes available again.
7. The physical receipt slot remains occupied until its comparison and disposal are established.
8. Admit and expose the next data frame only after all three limits permit it.

This corrects the earlier assumption that a surviving receipt observation automatically frees received-byte capacity.

### Verified immutable sharing

The selected comparison uses full duplication. Conditional verified sharing concerns class 16 data bytes alone and cannot release backing in the selected comparison.

Retain full independent received originals for control messages, credit frames, ancillary observations, corrections, publication, adverse offers and every other transfer class.

Immutable received occurrence

At admission reserve the physical receipt slot and its generation. At exposure verify that same reservation.

The received-original record retains its actual receipt occurrence, recipient, protected slot token, observed extent, original digest, sequence, custody and applicable comparison relationship.

The slot token is a historical identity. It is not an indefinitely dereferenceable Slice after independent disposal.

The original received byte sequence is represented after disposal through the established correspondence to the immutable offered original, together with its separately retained recipient observation.

Tag 124

Use the [109-byte correspondence order](delivery.md#exact-tag-124-and-tag-131). The last four bytes identify the slot.

```text
admission:R                 4
offered:R                   4
receiver:R                  4
actualReceipt:R             4
transfer:D                 32
ordinal:u32                 4
offset:u64                  8
expectedLength:u32          4
actualLength:u32            4
senderObservation:R         4
receiverObservation:R       4
framing:R                   4
credentials:r               4
ancillary:r                 4
comparison:R                4
disposition:u8              1
observed:T                 12
receiptSlot:u32             4
```

The receipt slot begins at offset 105 and ends at byte boundary 109.

Use the [comparison precedence](delivery.md#comparison-precedence), including surplus value 6. An adverse observation cannot supply missing correspondence.

actualReceipt resolves to the immutable receipt-occurrence record. The physical slot generation is retained there.

The comparison evidence is an earlier protected observation of the actual bytes. It cannot be derived from a later reconstructed settlement that requires storage release.

The record is independently indexed.

Tag 131

A separate storage disposition record is required for every affected data transfer.

```text
ReceiptStorageDisposition =
(
 admission:R,
 actualReceipt:R,
 correspondence:r,
 physicalGeneration:F,
 receiptSlot:u32,
 originalBacking:R,
 remainingOwners:R,
 writerClosure:R,
 disposition:u8,
 observed:T,
 reason:K
)
```

Disposition values are retained, disposal-proved, transferred-to-permanent-charge, disputed and unavailable.

This record is appended after the corresponding comparison or independent adverse observation. It cannot be an antecedent of its own comparison.

Replenishment

Replenish a reusable physical receipt slot only when all the following hold:

1. Exact recipient observation completed.
2. Original offer and route independently established.
3. Every received byte, including framing, independently compared in order.
4. Actual length and progress checked.
5. Immutable tag 124 established.
6. Offered original and observation records remain protected for the required lifetime.
7. Every separate writer and relevant copy is accounted for.
8. Separate receipt backing is independently disposed of.
9. Tag 131 records that effective disposal.

An equal digest alone is insufficient.

Permanent data fence

The first independently observed unequal, partial, unobservable, improperly retained or otherwise unverifiable data correspondence permanently closes ordinary data exposure for the attempt.

The fence applies to:

- New data admissions.
- Previously authorised but unexposed frames.
- Delayed sender and recipient actions.
- Recovery attempts to resume the original transaction.
- Outstanding writing and materialisation rights that could reintroduce exposure.

Independently contain surviving writers.

Previously exposed frames remain separately charged and require independent disposition.

Four-slot invariant

Let S be the set of receipt slots with committed storage for which independent disposal has not been proved.

For a new data admission requiring a slot, check `|S| < 4` and reserve its generation before any exposure.

Exposure uses the frame’s existing slot even when all four are reserved. Apply [the exposure checks](#independent-accounting-dimensions) to that frame.

Only independent disposal removes the slot from S.

The first adverse correspondence permanently prevents new exposure.

Therefore:

```math
|S|\le4
```

for the complete affected attempt, including:

- Four simultaneous unresolved receipts.
- A validated receipt whose comparison is incomplete.
- An equal comparison followed by interrupted disposal.
- A hidden outstanding divergence while other slots are independently recycled.
- Cancellation during comparison.
- Sender or recipient loss.
- A permanent adverse fence during delayed delivery.

The invariant requires effective physical control over outstanding exposures and retained writers. A sender able to bypass this control invalidates the supplier.

Later challenge

The historical sharing example had 4,490 data transfers. In the selected comparison all [359 data transfers](delivery.md#transport-grammar) remain independently challengeable under full duplication.

A correct historical comparison and independent disposal do not preserve the physical identity of a discarded receipt buffer forever.

After a later challenge:

- Recheck original offer, immutable receipt occurrence, comparison, original custody and storage disposition.
- Preserve the challenge and original settlement.
- Reconstruct the applicable later debt and contradictions.
- Suspend reliance during uncertainty.
- Invalidate affected earlier success where the original correspondence was unsound.

Loss of the correspondence proof cannot be repaired by claiming that the offered bytes must have been received.

Correlated loss of the offer and comparison evidence causes loss of the applicable reconstruction. Permanent affected quarantine follows.

Full duplication remains the conservative comparison where independent receipt-byte recovery after comparison-proof loss is required.

No automatic fallback between storage profiles is permitted.

### Correction rights and transitive reconstruction

Retain the eight-global, one-per-original and no-chaining rules of [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody).

A correction right must contain:

`originalAdmissionD, originalSubjectD, originalIssuerD, correctionIssuerD, recipientD, routeD, permittedRelationMask:u8, earliest:T, expiry:T, rightF`

The actual present authority and proposed replacement must be verified before admission. Consume the right on actual correction admission. Uncertain consumption cannot be retried.

The cutoff is the earliest applicable time from [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) and [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery), including attempt origin plus 930 seconds, the applicable 30-second completion or closure interval and any earlier actual closure or expiry.

A ninth, duplicate-subject, chained, expired or post-stop correction is refused before admission. Preserve any actual unsupported offer and applicable independent adverse observations.

### Transitive effect

Each actual original must distinguish:

- **Occurrence dependencies**, necessary to establish that the original event happened.
- **Authority dependencies**, necessary for the event to have been permitted.
- **Credit dependencies**, necessary to give the event its claimed substantive or settlement effect.

For an earlier adverse disclosure:

1. Preserve every actual occurrence.
2. Mark the disproved or unresolved original.
3. Reassess every later relationship that requires that original.
4. Continue through all dependent relationships until none remains unexamined.
5. Reconstruct admissions, substantiated receipts, outstanding rights, charges and applicability separately.
6. Preserve independent origins unaffected by that dependency.

A receipt may remain valid as a receipt of an unauthorised act where its independent validating authority and real recipient observations remain sound. A positive authority-dependent receipt cannot survive loss of a necessary original.

Unresolved dependencies cannot be assumed independent.

### Correction rights

Retain the exact correction-right fields, earlier subject identification, one-per-original and eight-global restriction from [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody).

Before a proposed correction, establish:

1. Actual original subject and its admission.
2. Applicable earlier correction authority and recipient.
3. Original settlement phase entry, with the continuing interval still open.
4. A unique unspent correction right.
5. An immutable replacement supported by actual earlier evidence.
6. Current eligibility, earlier than the applicable cutoff.
7. Available ordinary debt and independent correction funding.

Consume the right on actual admission. Uncertain consumption cannot be retried.

Retain the earliest cutoff under [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame), including attempt origin plus 930 seconds, each applicable thirty-second closure interval and earlier effective expiry or closure.

### Additional receipt assessment

An early purported receipt before actual delivery cannot settle D. A separately observed later valid receipt may settle its own applicable admission where the required authority survives.

Every genuinely new adverse receipt claim, later genuine receipt or independent reassessment after the first occupied assessment requires its own applicable protected original and corresponding continuing boundary where settlement changes. The original T5 and pair 19 remain immutable. A repeated reference consumes no new occurrence. An actual extra communication also requires its own authorised transport reservation.

Thus, if an invalid assessment already occupies pair 19, a genuinely new valid assessment cannot overwrite it. Following the illustrated disproof it would normally require the next independently available continuing allowance, with its own original, and pair 22 where a full view is required. The closure rules do not establish the supplier for every such branch.

The direct observation limits otherwise reconcile. One intervention followed by eight independently reached further observations spends nine ordinary positions and leaves 55 ordinary plus two emergency positions. Pair 17 cannot become a seventeenth earlier adverse view. Observation 67 exceeds the continuing allowance.

Retain [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) incomplete-view rule. A torn association, missing side, unresolved original order or broken custody chain cannot make an earlier view current.

### Additional receipt history after pair 19

Retain the 87 independently backed settlement pairs and their existing purposes. A pair is a new view of actual evidence. It cannot supply the earlier observations from which it is derived.

Consider a separate adverse example. The first publication receipt assessment is invalid, then a genuine valid receipt is independently assessed. Assume surviving lawful receipt-assessment authority, one delivered occurrence, one valid receipt and no further consequential transmission. A separate disproof of receipt 15 has already occupied pair 21.

Pair 19 retains the earlier invalid assessment. The genuine subsequent receipt has a different original issuance and validation relationship. The disproof of receipt 15 remains consequential.

The actual predecessor for pair 22 is pair 19 in this sequence. If transport disposition or another discovery intervenes, its actual predecessor changes accordingly.

If a separate communication is necessary, charge its authorised MT, AD, actual original, receipt, transport and surviving effects as well. The direct observation construction cannot absorb it. If two independent acts have occurred, retain two acts regardless of whether their payloads agree.

An earlier purported receipt before delivery cannot settle D. A valid negative receipt after an adverse actual delivery can settle the corresponding D under its own surviving authority. Neither receipt can restore permission for publication, correction, execution or use.

Keep occurrence, authority and credit dependencies distinct under [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody). Disproof of receipt 15 restores that debt without automatically restoring a separately sound credit or disposed generation. Unresolved independence earns no favourable credit.

### Unacknowledged acts and continuing exhaustion

A missing acknowledgement is evidence of a missing acknowledgement.

Retain the actual earlier instruction, admission, exposure, authorised issuer, recipient, possible exercise, outstanding rights and subsequent attempts to establish disposition. An independently observed irreversible act remains consumed. An uncertain exercise remains possibly consumed. Neither permits retry.

A later recovery report cannot create an earlier exercise acknowledgement or prove non-exercise merely by failing to find the original object.

This applies separately to correction admission, manager submission, release, generic evaluation, judgement, publication and consumer use.

Retain the [publication limits](judgement-and-publication.md#publication-and-independent-reliance) and [continuing eligibility limits](judgement-and-publication.md#continuing-eligibility).

| Boundary | Consequence |
| --- | --- |
| Pre-judgement additional view 17 | Unavailable. Pair 17 belongs to publication |
| Ordinary continuing observations 1–63 | Require remaining applicable observations and emergency protection to be funded |
| Ordinary observation 64 | Final ordinary observation. Prevent a favourable act requiring unavailable later evidence |
| Observation 65 | First independently protected emergency observation and effective stop |
| Observation 66 | Further independent adverse disclosure or earlier exposure observation |
| Observation 67 | No further observation allowance. Record loss of completeness where possible and permanently quarantine affected authority |

The corrected 4,096-byte [emergency directory](judgement-and-publication.md#emergency-directory) remains a summary of earlier independently retained originals. Its four fence entries, sixteen obligation entries, sixteen exposure entries, eight backing entries and two emergency directories do not create additional original capacity.

A seventeenth obligation can be represented through an independently established earlier complete collection where the summary relationship genuinely permits that collection. Otherwise prevent the prospective commitment or preserve actual overflow and permanent affected loss of reliance.

Eight ordinary favourable observations use eight positions. One intervention followed by eight distinct further observations uses nine. The later receipt assessment in [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) would consume another independent position if also required. A repeated reference alone consumes no new occurrence.

The genuine valid receipt settles its admission once. It cannot erase an earlier invalid assessment, a separate disproof or loss of favourable reliance.

### Hazardous installations

**Additional requirement.** Count the maximum independently possible effects of each surviving capability, including repeated exercise through the same endpoint, queued work, outstanding manager requests and restored copies. Excluding a second nominal sender is insufficient where a single existing sender can create both effects.

Apply the same test to a nominal 73-byte credit's malformed-reception provision. Its identity and protected receptor cannot be borrowed by another pending occurrence.

The [published late-creation counterexamples](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/operation-custody.md#recovery-capacity-and-retirement) support this distinction.

### Exhaustion, recovery and the first commitment

Retain the separate limits of sixteen additional pre-judgement views, 64 ordinary continuing observations and two emergency observations. Pair 17 remains reserved for publication. Observation 67 exceeds the selected continuing allowance.

The emergency summary cannot supply a seventeenth independently required obligation without a previously funded complete collection.

There is a further important failure boundary. Under [Admission and independent comparison](delivery.md#admission-and-independent-comparison), an interrupted physical append can leave a torn index or an uncertain original. An emergency location in the same failed recording domain does not establish an independently available append path.

**Minimum correction.** Before making an act actionable, independently establish that the required exclusion, containment and protected recording of failure can survive interruption of the ordinary append. Do not backfill a missing ordinal or infer the absence of exercise from an earlier valid prefix. Where recording also fails, retain the strongest surviving history, permanent affected exclusion and L or H with V.

This condition does not assume another service. If no existing independently effective owner can meet it, the route is unavailable.

The earliest unresolved operational dependency remains protection before the first attributable request, verifier acquisition, installation, reservation or actionable prerequisite. The earliest complete occupation gap, even with stipulated prior protection, remains the actual authority, release, verifier and prerequisite original population.

The [first-commitment requirement](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#who-protects-the-first-commitment) and [continuing eligibility rules](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#before-another-client-commits) are decisive here. No later verifier or ledger record establishes its own prior protection.

Select at most eight independent right inventory entries at C22 G ordinals 0–7.

For the favourable example their subjects are the worker position, host position, release disposition, material acquisition, workload retirement, enclosing retirement, transport delivery and original applicable authority observation.

Each right has its selected issuer, original subject, authority, recipient, permitted relation and interval. An unavailable future admission cannot become an eligible correction subject before its actual applicable original exists.

The right's initial template is selected earlier. Its binding to the actual eligible original AD follows that admission.

Consume the correction right on actual admission. No chaining, duplicate-subject admission, ninth correction, post-stop correction or unauthorised exercise.

Use the earliest of the applicable thirty-second intervals, attempt origin plus 930 seconds, closure, withdrawal, expiry and earlier applicable ending.

Each additional pre-judgement view needs its own C26 group and one of settlement pairs 1–16.

Use F groups 0–81 of C26 in this order.

- `i=0…15` pre-judgement additional observations.
- `i=16…79` ordinary continuing observations.
- `i=80…81` emergency observations.

Use the sixteen post-final intervention relationships with the actual subject and affected rights. Each direct continuing observation additionally uses its four C26 auxiliaries.

## Independent inventory and events

### Independent control allocations

Each retained image has a separate 16 MiB control allocation.

| Interval in MiB | Purpose |
| --- | --- |
| `[0,1)` | 64-entry independently protected bootstrap directory |
| `[1,4)` | 196,608 sixteen-byte append-commit records |
| `[4,6)` | 16,384 independently controlled 128-byte veto and consumption records |
| `[6,8)` | Eight emergency raw slabs of 262,144 bytes |
| `[8,16)` | 1,024 independently protected 8,192-byte failure positions |

The two control allocations must be able to survive interruption of the ordinary recording path under the stipulated failure model.

They are reservations against existing independently effective protection duties. No new service or additional privileged agent is assumed.

The append-commit record contains:

`R:u32, p:u32, populatedLength:u32, state:u8, domain:u8, Z[2]`.

Its location fixes the generation and chronological ordinal. State 1 means independently committed, 2 means a permanently failed claim, 3 means uncertain. The record must be protected by the earlier independent custody and ordering mechanism.

A digest or a checksum cannot make a torn record complete.

The 128-byte veto/consumption record contains:

`kind:u16, state:u8, flags:u8, subjectOrdinal:u32, right:F, originalD:D, scopeD:D, effectiveSequence:u64, observedSequence:u64, tick:u64, generation:F`.

States are unspent, prevented, consumed, possibly consumed and permanently closed. A state transition is an independently effective event with its own immutable control record. The original right inventory itself is supplied by the earlier protected owner.

Fix the 32 principal events in order:

1. Initial protection acceptance.
2. Complete simultaneous reservation.
3. Verifier acquisition authority.
4. Verifier installation acceptance.
5. Release acquisition authority.
6. Installed-set acceptance.
7. Exact host acceptance.
8. Registry selection.
9. Reader selection.
10. Operation admission.
11. Attempt admission.
12. Contract selection.
13. Profile selection.
14. Decision reservation.
15. Source custody acceptance.
16. Scanner inventory closure.
17. Planner selection.
18. Assignment issue.
19. Recovery activation acceptance.
20. Execution activation acceptance.
21. Original registration acceptance.
22. Migration.
23. Session admission.
24. Creator admission.
25. Irreversible payload release.
26. Leaf retirement acceptance.
27. Enclosing retirement acceptance.
28. Evaluation consumption or prevention.
29. Judgement consumption or prevention.
30. Publication consumption or prevention.
31. Consumer grant issue.
32. Consumer exercise or prevention.

These are single independent consequential event observations. Their earlier unspent right inventories remain separately established originals. A second transition or disproof cannot rewrite the designated event.

For a residual event with multiple applicable descriptions, retain the earliest applicable class in this list and preserve every consequence in the corresponding ordinary or independent failure original. Two independently occurring acts consume two events.

Use state bytes 1–5 in the field dictionary order. Flags 0–3 denote effective sequence known, observation sequence known, independently established time and prior-right association. Spare bits are zero. Unknown inactive quantities are zero. A principal consumption with no independently authenticated earlier right fails.

Allocate residual events strictly in the independently protected observation sequence, then established origin and source-local order for genuine ties. An actual unresolved ordering dispute blocks dependent positive uses.

For tag 150 select

`revision:u16=4, controlKind:u8, state:u8, eventOrdinal:u16, flags:u16, controlGeneration:F, eventD:D, affected:r, prior:r, authority:R, observed:T, K, Z[2]`.

`eventD` is `H("d8-control",controlGenerationF || u16(eventOrdinal) || exact128ByteEvent)`.

The ordinal is zero-based within the independent allocation. `prior` is the actual earlier assessment if one exists. The earlier control event must itself be independently available. The ledger mirror cannot supply its own earlier control.

### Independent control catalogue

Use the [Independent inventory and events](control-and-recovery.md#independent-inventory-and-events) 128-byte control encoding and state values.

Each independently exercisable selected right has a separate earlier unspent original and one immutable effective transition position. The earlier record and its consumption are different independently protected records.

Define the ordinal $e$ of the right by this complete order.

| Ordinal | Quantity | Purpose |
| --- | --- | --- |
| `8j+t`, `j=0…874`, `t=0…7` | 7,000 | Transport |
| `7000+i`, `i=0…31` | 32 | Principal controls |
| `7032+i`, `i=0…81` | 82 | Additional and continuing observations |
| `7114+i`, `i=0…1023` | 1,024 | Residual independent controls |

There are 8,138 independently selectable entries.

The unspent original occupies independent event ordinal `e`. Its actual transition occupies `8138+e`. The final used event position is 16,275. Positions 16,276–16,383 are disabled.

The unspent original contains the exact subject, right, independent authority, generation, original scope, applicable ordering and effective time. A right incapable of independent establishment cannot be exercised.

The eight transport transition meanings are ticket reservation, offer closure, admission, exposure, reception, validation, ownership assessment and final transport disposition.

The principal controls retain [Independent inventory and events](control-and-recovery.md#independent-inventory-and-events) exact 32-entry order.

| One-based numbers | Consequential events |
| --- | --- |
| 1–8 | Initial protection, complete reservation, verifier acquisition, installation, release acquisition, installed set, exact host, registry |
| 9–16 | Reader, operation, attempt, contracts, Profile, decision reservation, source custody, scanner closure |
| 17–24 | Planner, assignment, recovery activation, execution activation, registration, migration, session, creator |
| 25–32 | Payload release, leaf retirement, enclosing retirement, evaluation, judgement, publication, consumer grant, consumer exercise |

The first sixteen additional observation rights concern pre-judgement observations. The next 64 cover ordinary continuing reliance. The last two cover emergency observations.

Residual controls have the eight classes, in order:

1. Prevention.
2. Interruption or uncertain append.
3. Retrospective disproof.
4. Newly discovered exposure.
5. Permanent exclusion.
6. Recovery action.
7. Previously unrecorded consumption or uncertainty.
8. Exhaustion or lost recording continuity.

An act having several applicable descriptions takes the first applicable class, retaining all its consequences. Distinct acts require distinct records.

Each record's event kind is [Independent inventory and events](control-and-recovery.md#independent-inventory-and-events) registered kind, using 41 for ordinary continuing, 42 for emergency, 43–50 for residual and 51 for additional pre-judgement observations. Unspent originals use the same kind as the intended event and state 1. Effective transitions use the actual 2–5 disposition. Unknown inactive time and sequence fields are zero.

Every actually exercised principal control has its own C23 `A(32)` tag-150 transition mirror. In particular:

| Event | Transition event ordinal | C23 principal ordinal |
| --- | --- | --- |
| Evaluation | 15,165 | 27 |
| Judgement | 15,166 | 28 |
| Publication | 15,167 | 29 |
| Consumer grant | 15,168 | 30 |
| Consumer exercise | 15,169 | 31 |

The remaining C23 constructors select:

- `A(82)` for those additional and continuing transitions.
- `B(1,4)` for stop authority, tag 31, independent verification and disposition.
- `B(16,4)` for delayed original, tag 152 where applicable, independent verification and effect.
- `B(32,2)` for sixteen obligation and sixteen exposure originals with independent checks.
- `F(1)` for the post-final intervention under [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery).
- `B(16,4)` for emergency original, authority, verification and permanent consequence.
- `A(1024)` for the actual residual transition mirrors in protected occurrence order.

Use [Independent inventory and events](control-and-recovery.md#independent-inventory-and-events) 84-byte tag-150 body. The actual event ordinal is the transition position, and the event identity binds the independent control generation, ordinal and exact original 128 bytes.

Earlier controlling acts already effective before ledger construction have their independently protected original event and directory records. They are mirrored later without acquiring a later effective origin. A mirror cannot prove an unavailable earlier event.

This allocation distinguishes every principal transition and removes the former multi-event C23 ambiguity.

### Append and interruption

The independent append record retains the 16-byte storage bound.

The first twelve bytes contain chronological `R`, physical position and populated length. The last four bytes hold state, domain and two zero bytes.

Select this protocol.

1. Establish the applicable earlier entitlements and independently effective exclusion.
2. Irrevocably claim the designated position, chronological ordinal and related external extents.
3. Establish the twelve-byte claim, independently protected against reuse.
4. Preserve the original or achieved partial material, canonical descriptor, relationships and physical correspondence.
5. Independently establish actual completion and publish the final independently irreversible state.
6. Only then allow a dependent record or act to rely on the committed occurrence.

An incomplete claim is permanently unavailable for reuse. A torn claim or uncertain final transition cannot count as a committed append.

The effective independent transition must either establish one committed prefix or preserve exclusion of the uncertain suffix. This is an explicit supplier obligation. No filesystem atomicity assumption is made.

A separate additional preliminary durable event for every successful append is excluded by the selected supplier contract. A supplier that requires such an event exceeds the independent event budget and cannot run the restricted catalogue.

At interruption preserve the original charge, achieved bytes, outstanding powers, possible action and last independently established prefix. Consume the appropriate residual interruption event and failure position. Do not backfill, replay or reuse.

The 1,024 failure positions are a separate protected namespace. They retain a bounded original, applicable prior prefix and original control event. They cannot grant ordinary authority. The eight emergency slabs reserve four outstanding staged exposures and four independent recovery captures.

If both recording paths fail, the earlier independent owner must continue the permanent affected exclusion. Earlier successful evidence cannot prove non-exercise during the unexplained period.

- 0–7 earlier owner, capacity, installation, clock and verifier protection.
- 8–15 source and ordinary construction.
- 16–23 activated service and creator control.
- 24–31 material, capture and four staging generations.
- 32–39 independent object, writer and holder disposition.
- 40–47 evidence, delivery and correction recovery.
- 48–55 evaluation, judgement, publication and acknowledgement.
- 56–63 continuing veto, terminal, emergency and exclusion.

For each group reserve the common ordinary sixteen-position convention and its sixteen independent adverse relationships. Recovery does not need an ordinary transport slot to exercise its earlier effective control.

## Controls, contingency and exposure

### Specialised controls, recovery and continuation

For the T14–17 positions use exactly the following subjects.

| Reservation | Four original relationships |
| --- | --- |
| Correction | Earlier right, proposal 120, replacement original, effective correction 30 or verified non-effect |
| Publication | Actual consumption or prevention, issued-product association, publication observation, delivery association |
| Refused/adverse offer | Actual offer association, refusal observation, affected relationship, continuing consequence |
| Shadow | Actual discovery, original association, historical challenge, affected generation |

Other reservations have no positive entitlement to these four fields.

The genuine protected direct observations use the C26 auxiliary constructor and the independent X positions specified by the catalogue. A direct observation cannot stand in for a separately required message.

C17–19 retain [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) ordered 192 G subjects and specific principal tags, subject to these exclusive substitutions.

* C17 G8 and G29 own the separate 82 retirements. G45 owns 83. G48–55 own the closure observations of the eight individually selected correction rights. G56 and G58 own the respective producer and correction collections. G62 owns the independently established complete no-stop. The actual first stop 31 belongs to C23.
* C18 G8 owns 121. G10, G25 and G44 own the three 108 checkpoints. G11 owns prospective 88. G12 and G13 distinguish the actual invocation observation and 25. G14 owns the actual 105 consumption observation. G15–18 own 59, 130, 72 and 26. G27–28 own the two post-checkpoint 32 assessments. G37 and G45 own 89 and 35. G51–53 own the actual judgement observation, 36 and independent consumption 105. G55 owns 125.
* C19 G0 owns 92. G5–7 own 126, 130 and 37. G9 owns the actual independently observed publication consumption. G11–14 own delivery 50, receipt 51 and the two terminal 52 originals. G24 owns 127 and G28 owns 38. G29 records acknowledgement or its loss. An effective eligibility change, cancellation or exposure is 53, 84 or 128 at its registered actual subject.

A true cancellation is owned by C0 G21 if it is the original operation cancellation. A subsequent separately attributable eligibility change is owned by C19 G38–44 as applicable. The subsequent observation cannot replace the earlier occurrence.

C20–21 use the exact [Fields, tables and semantic incidence](settlement.md#fields-tables-and-semantic-incidence) account grammar.

C22's eight original G subjects issue their earlier restriction and reserved right before the corresponding subject can acquire correction exposure. G2 binds the actual earlier AD when available. G5 is the valid bound correction-right body of [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody), or its adverse original. G6 independently checks that binding.

For the useful selection the eight original target controls are respectively 80, 81, 70, 45, 83, 93, 39 and 27. These are eight different actual ADs. They identify worker position, host position, release disposition, material acquisition, workload retirement, enclosing retirement, transport delivery and original authority observation.

An actual correction proposal can follow only the established applicable AD, authority, absence of earlier consumption and still-open interval.

The C22 adverse claim and gap F groups use the adaptation of the receipt observation order. The principal is field 6 for a separately typed adverse release original under [Attribution, verification and numerical eligibility](scanner-accounts.md#attribution-verification-and-numerical-eligibility). Other claim originals use their original account type or an actual adverse observation. Preserve the independently issued absence, assessment, effect and closure.

C23's A constructors own mirrors only. Its subsequent B and F constructors retain [Independent inventory and events](control-and-recovery.md#independent-inventory-and-events) exact meanings. The first effective stop is field 1 of its stop B group. The post-final F group uses the [sixteen post-final intervention subjects](judgement-and-publication.md#evaluation-intervention-and-recovery) in their printed order. The actual effective veto belongs to the independent event, with its mirror and intervention observations separately charged.

C24 has eight classes of eight recovery subjects in the [recovery register](control-and-recovery.md#independent-inventory-and-events). Use these U fields.

| Offset | Meaning |
| --- | --- |
| 0–3 | Earlier subject, recovery authority, original control custody, ordered recovery prerequisites |
| 4–5 | Actual recovery observation and independent verification |
| 6 | Recovery 90 |
| 7 | Establishment of continued lock 91 when required, otherwise genuine non-lock disposition |
| 8–11 | Actual recovery receipt, applicability, continuing authority, discrepancy directory |
| 12–15 | Closure, surviving rights, charged exposure, independent recheck |
| 16–31 | Corresponding separately reached adverse relationships |

The lock is a first typed original at 7 or 23 according to the actual recovery occurrence. An earlier retained lock is referenced on subsequent recovery. It cannot be issued a second time to replace the prior identity.

Use the first available permitted subject within the applicable class in protected requirement order, with the stable original identity retained in the relationship record. Each separately required recovery subject or separately necessary second recovery occurrence must already have a funded group. No automatic recovery act follows from the existence of an unused group.

C26 F fields follow [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) sixteen intervention relationships with the actual observation's affected original substituted. Its four auxiliary fields are actual original, authority and custody association, exposure or obligation, and closure or outstanding disposition. The failed-ingress group uses rejected original, failure, prevention or uncertainty, and continuing custody.

### Independent control bindings

Retain the catalogue grant and transition addresses.

```math
e=0\ldots8137,\qquad e_{\rm transition}=8138+e.
```

Use the 128-byte body, the association dictionary flags and the existing kinds with the following amendment for an unbound residual grant.

* Kinds 1–8 are the eight transport controls.
* Kinds 9–40 are the 32 principal controls.
* Kind 41 is ordinary continuation.
* Kind 42 is emergency continuation.
* Kinds 43–50 are the eight actual residual event classes.
* Kind 51 is an additional pre-judgement observation.
* Kind 52 is an unspent residual intervention grant with the closed permitted class set 43–50.

Kind 52 cannot be the effective transition kind.

Every pre-existing unspent record uses state 1 and its exact ordinal, generation, independently effective authority and unique right F.

The original identity identifies the earliest authorised subject. For a contingent grant this is the independently established occurrence namespace, its ordinal and permitted parent envelope. Its scope binds the approved finite subject class, authorised actor set, intervention class, bounded generation, lifetime, original-order rule and maximum one effective transition.

It cannot assert that a future specific event already occurred.

Define

```text
grantD =
 H("d10-grant",
   controlGenerationF || e:u16 || exact128ByteGrant)
bindingD =
 H("d10-binding",
   grantD || actualSubjectD || actualOccurrenceF ||
   permittedEventKind:u16 || actualAuthorityD ||
   applicableEarlierOriginalD ||
   effectiveSequence:u64 || discoverySequence:u64)
```

The transition retains the same original right F and generation, actual event kind, actual state, actual eligible subject ordinal and effective timing. Its `originalD` is the actual original observation. Its `scopeD` is `bindingD`.

When a favourable act needs a separately established binding before exercise, that binding must already exist at the corresponding C0, C8, C9, C19, C22, C30 or T position. The event independently verifies it.

For a newly discovered protective intervention, actual subject binding and effective independent prevention or observation are one event where that supplier genuinely supports an indivisible independently effective transition. It is forbidden to infer a prior binding from a later mirror.

A separate independently durable binding act, when required by an actual supplier, uses its own funded original and event before dependent exposure. The stipulated supplier does not need a preliminary event for each ordinary append or protective binding.

The event mirror resolves the actual 128-byte event and earlier grant. Its digest remains the independently protected control-generation construction with its precise ordinal and bytes. The protected original survives loss of the ordinary mirror.

The C30 G27.2 inventory crosswalk, supported by the independently available grant inventory, resolves the grant ordinals for subsequent use. It does not issue 8,138 new rights.

### Enforceable exposure cut

A reservation of physical space is insufficient to permit an act.

Before the first platform-specific commitment and again before each act or transfer of an independently actionable right, establish a cumulative liability inventory containing the following, per pool and applicable subpool.

* Already committed and permanently failed positions.
* Earlier irreversible acts and unresolved rights, including delayed and restored capabilities.
* Every independent additional consequence still possible from those acts.
* The proposed grant's own favourable and adverse consequences.
* The independent observation, recovery, continuing veto, disclosure and exclusion suffix.
* Every necessary original, verification, table, dependency page and additional settlement view.

For each pool $b$, let $U_b$ be its immutable assignments, $K_b$ outstanding independently possible liabilities, $N_b$ the proposed act's additional liabilities and $E_b$ still indispensable protective liabilities.

The acceptance condition is

```math
U_b+K_b+N_b+E_b\le C_b
```

for every independently constrained class, including its restricted purpose and per-subject limits.

Use addition for simultaneously possible liabilities. Mutually exclusive alternatives may use their maximum only when effective earlier exclusion independently establishes the exclusivity. A time-serial favourable schedule cannot establish that exclusion.

Perform the same condition over the independent controls, raw extents, declared field incidence, working headroom and actual resource vectors.

The enforceable cut is the **last earlier point at which an independent owner can still prevent every newly unfunded effect**. Examples include granting a sender access to a receptor, giving a manager an actionable creation request, enabling a writer, accepting a correction, releasing a child and handing off an actionable consumer instruction.

No dispatch, receptor exposure, queue transfer or grant may cross that cut first.

If existing exposure already exceeds a previously established bound, preserve actual and possible effects, the independently effective stop, remaining custody and prior commitments. Suspend further affected authority, retain L or H with V as applicable, and enforce permanent affected exclusion on indispensable loss.

This last rule is emergency handling. It cannot justify earlier exposure known to exceed the contract.

### Finite opportunity schedule

The following are cumulative ceilings, in addition to the instantaneous D/E/S limits.

| Pool | Earlier required exclusion |
| --- | --- |
| C28 receiver | Sixteen distinct selected earlier transfers with continuing later-episode capability, at most one later episode each |
| C28 receipts | Sixteen selected transfer identities, each with at most two independently necessary later receipt occurrences |
| C28 sources | Sixteen collections requiring additional earlier original sources, up to sixteen sources each |
| C28 comparisons | Sixteen adverse comparator supports and sixteen distinct additional comparator groups |
| C29 | 128 additional holders, 32 separate delayed assessments and sixteen adverse acquisitions |
| C14 | Twenty primary plus twelve actual second effects, at most two per operation |
| C15 | Two independently possible hazardous installations |
| C22 | Eight correction rights, sixteen additional claims and sixteen gaps or predecessor reassessments |
| C24 | Eight subjects in each of eight classes, with their separately funded adverse halves |
| C23 | 1,024 residual events, sixteen delayed consequences, sixteen obligations, sixteen exposures, sixteen emergency groups and one post-final intervention |
| C26 and C20 | Sixteen additional pre-judgement views, 64 ordinary continuing views and two emergencies |
| C32 | 2,016 cumulative additional originals |
| C33 | 4,096 cumulative collection records |
| Failure recording | 1,024 permanently charged recording failures, with independently protected earlier controls |
| Emergency slabs | Four outstanding staged exposures and four independent recovery captures |

For C28 maintain the identity of the transfer capable of requiring the later event. An exposure with ordinary staging released may still consume the entire corresponding contingent opportunity.

A seventeenth transfer can pass the earlier exposure cut only if:

1. Its circumstances exclude the additional liability independently before exposure, or
2. An earlier contingent opportunity was never exercised and every capability to generate its corresponding consequence has been independently extinguished.

An already spent product cannot be reassigned even after physical disposal.

Use the same distinction for additional-holder, comparator, source, recovery, residual and view opportunities.

**Selected supplier restriction for the worked history.** The ordinary delivery boundary provides one independently retained receiver occurrence and its original observation. Further material observation by that protected receptor is possible only through one of sixteen separately enabled continuation subjects. A second actual reception requires one of the sixteen separately controlled shadow rights.

The same protection independently limits further receipt and comparator issuances. It must cover queued and previously authorised senders, restored capabilities, manager and receiver rights, and later observations of already completed transfers. A claim that ordinary completion closes these possibilities without such control fails admission.

An independently arriving new disclosure still receives the applicable continuing-observation and emergency treatment. The operational supplier would have to demonstrate these exclusions. The construction does not establish that any current host can do so.

### Independent controls and interruptions

All 8,138 grant positions were independently funded before the ordinary commitments they protect. The 1,490 remaining effective-transition positions include

* 392 transport transitions for the unused 49 transport reservations,
* sixteen pre-judgement observation rights,
* 56 ordinary continuing rights,
* two emergency rights,
* 1,024 residual intervention rights.

The remaining control and failure positions cannot be used interchangeably.

For the bounded supplier, a torn ordinary record permanently invalidates its claimed position and terminates the affected ordinary suffix. It consumes its applicable residual event and separate failure record. Neither the partially achieved bytes nor the original active debt is released.

One potential failed append does not leave an unrestricted right to perform a further ordinary append. Protected recovery continues through its independent original control and authorised subsequent acquisition positions.

Each further independently possible interruption, repeated exposure, prevention, discovery or recovery act must survive the cumulative test in [Controls, contingency and exposure](control-and-recovery.md#controls-contingency-and-exposure). A 1,025th residual liability cannot be accepted under an earlier right.

The original independent protection continues to exclude the affected scope if both recording mechanisms become unavailable. An inability to prove intervention prevents claiming the resulting history complete.

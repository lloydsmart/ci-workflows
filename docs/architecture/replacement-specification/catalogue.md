# Physical catalogue

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Logical tags and table schemas identify operands. They confer no physical allocation. Use the expansion for positions, the registry for possible variants and [first owners](#exclusive-first-owners) for which actual original can occupy each. Ordinary lists and publication parameters, dependency pages, substantive directory conversions and special original orders below control their respective exceptions. Apply [delivery](delivery.md), [control](control-and-recovery.md) and [settlement](settlement.md) for the corresponding specialised bodies.

The only indexed image here uses pairs, 8,192 bytes per physical position and separate X and Y. A logical limit, historical tag or field order does not reintroduce an earlier layout. Prefixes retain their independent placement and effective-control evidence.

- [Primitive types, clocks and digest frame](#primitive-types-clocks-and-digest-frame)
- [Logical record register](#logical-record-register)
- [Storage, membership and binding](#storage-membership-and-binding)
- [Original identity and placement](#original-identity-and-placement)
- [Expansion, physical addressing and retained field orders](#expansion-physical-addressing-and-retained-field-orders)
- [Record registry and masks](#record-registry-and-masks)
- [Exclusive first owners](#exclusive-first-owners)
- [Ordinary lists and publication parameters](#ordinary-lists-and-publication-parameters)
- [Dependency pages and collection order](#dependency-pages-and-collection-order)
- [Directory and ledger originals](#directory-and-ledger-originals)
- [Substantive directory conversions](#substantive-directory-conversions)
- [External regions and exact subdivisions](#external-regions-and-exact-subdivisions)

## Primitive types, clocks and digest frame

### Canonical primitives

All private integers are big-endian.

| Symbol | Encoding |
| --- | --- |
| u8, u16, u32, u64 | Unsigned integer of stated width |
| i32, i64 | Two's-complement signed integer |
| B | One byte, zero or one |
| D | 32 digest bytes |
| F | 16 non-zero independently issued identity bytes |
| R | u32 populated earlier ledger ordinal, beginning at one |
| r | u32 zero for absence, otherwise R |
| P | u16 acting-binding slot, beginning at one |
| K | u16 diagnostic, 1–64, zero only where optional |
| V[n] | u16 byte length and exact bytes, capped at n |
| Bytes[n] | u32 byte length and exact bytes, capped at n |
| Text[n] | V[n], strict UTF-8, no NUL |
| ?X | u8 presence followed by X when present |
| [X]n | u16 count followed by that many X |
| ⟦X⟧n | u32 count followed by that many X |
| Z[n] | Exactly n zero bytes |
| OID | Algorithm 1 with 20 bytes, or 2 with 32 bytes |
| T | Earlier clock R, u64 nanoseconds |
| Interval | Start T and end T, common origin, start less than end |
| Range | First r and count u32 |
| Slice | Region u16, generation F, offset u64, length u64, digest D |
| Member | Enclosing R, kind u16, ordinal u32, generation F, identity D |

A Slice occupies 66 bytes. A Member occupies 58 bytes.

Range is permitted only for contiguous homogeneous indexed records. A zero count has zero first reference. A positive count requires an exact populated extent.

An ordered collection preserves its original order and occurrence multiplicity.

A set is sorted by unsigned complete canonical element bytes with duplicates refused.

Every length, addition, multiplication, offset, conversion, extent and ordinal is checked before use.

No implicit rounding, wraparound, truncation, trailing bytes or non-zero reserved fields are permitted.

For the logical record declarations below:

- Unqualified identity names represent D.
- Names ending in Ref represent R.
- Nullable indexed references are explicitly r.
- Enumerations use u8 unless a wider field is specified.
- Counts and local ordinals use u32 unless explicitly narrowed.
- A reference to a collection resolves its typed, bounded collection record.
- A reference to a physical original resolves the actual verified original-object record and applicable custody.
- Every successful optional absence must be permitted by the selected variant.

Common enumeration rules

Enumeration values start at one in displayed order, except the phase and observation-state domains.

| Domain | Ordered values |
| --- | --- |
| Operation | Validate, pre-push, hosted-validation |
| Candidate | Committed, staged, working-tree |
| Assignment | Scanner, ordinary, support |
| Account | Worker, host |
| Truth | False, true, unknown, contradictory |
| Presence | Present, proven-absent, unavailable, contradictory |
| Transition | Create, delete, replace, unchanged |
| Ancestry | Fast-forward, divergent, inapplicable, unknown |
| Lease | None, expected-value, expected-absence |
| Lease result | Satisfied, rejected, inapplicable, unavailable |
| Filter | Included, excluded, rejected, unavailable |
| Stage result | Completed, prevented, failed, partial, unknown, inapplicable |
| Admission | Ordinary, correction, recovery, adverse, post-judgement |
| Receipt | Valid-positive, valid-negative, missing, invalid, unsubstantiated |
| Correction | Affirm, narrow, contradict, withdraw |
| Release | Prevented, committed, uncertain |
| Processing | Processed, verified-empty, skipped, excluded, unsupported, incomplete, malformed, unavailable |
| Witness | Read-EOF, verified-size, directory-EOF |
| Native outcome | Never-created, prevented, exec-failed, exited, signalled, killed, timed-out, output-exhausted, cancelled, unobserved, disputed |
| Count | Unavailable, checked-zero, positive, disputed, frozen-overflow |
| Decision | Success, refusal, compact-refusal |
| Reservation | Reserved, evaluation-locked, closure-locked, committed, uncertain, permanently-locked |
| Applicability | Eligible, suspended, withdrawn, expired, superseded, invalidated |
| Terminal | Success, failure, cancelled, skipped, incomplete, contradictory, unavailable |
| Clock | Continuous, suspended, discontinuous, failed |
| Exercise | Unspent, prevented, consumed, possibly-consumed |

Use the [physical phase register](catalogue.md#actual-issuer-authority-verifier-and-phase) for codes 0–16. Apply each code to its own subject and event.

Observation states 0–13 are established, denied, unavailable, pending, failed, incomplete, rejected, cancelled, uncertain, withdrawn, superseded, disputed, closed and committed.

A phase describes legality. It cannot grant transition authority.

### Clock and deadline contract

One protected monotonic origin is established for each independently controlled local lifetime.

```text
ClockOrigin =
(
 issuance:F,
 owner:P,
 clockKind:u8,
 generation:u64,
 hostLifetime:D,
 resolutionNs:u64,
 openedNs:u64,
 state:u8
)
```

Clock kinds are local monotonic and independently qualified external control time.

A process restart cannot create continuity by reusing an earlier numeric origin.

For cross-domain conversion:

```text
TimeRelation =
(
 first:R, second:R,
 offset:i64, uncertainty:u64,
 valid:Interval
)
```

The signed offset has the direction:

```math
t_{\text{second}}=t_{\text{first}}+\text{offset}.
```

The mapped observation interval is the resulting value plus or minus uncertainty.

Require the latest possible observation time to precede the earliest possible expiry. Equality is expired.

No cross-domain comparison is authorised without an applicable original relation, valid simultaneously for the compared observations.

A suspended, restarted, discontinuous or uncertain clock suspends consequential action. Establish trustworthy elapsed time, remaining authority and continuing protection before resuming.

Analytical schedule

| Activity | Maximum deadline |
| --- | --- |
| Ordinary admission | Attempt origin + 900 s |
| Snapshot acquisition | Capture opening + 30 s |
| Historical acquisition | Capture opening + 15 s |
| Projection preparation | Projection opening + 3 s |
| History assignment | First history-assignment admission + 120 s across its operands |
| Individual native exchange | Exchange opening + 30 s |
| Scanner payload | Actual commitment + 2 s |
| Scanner local observation | Actual commitment + 8 s |
| Assignment preparation and hold | Assignment admission + 30 s |
| Evaluation and reconciliation | Attempt origin + 960 s |
| Judgement | Attempt origin + 990 s |
| Publication and terminal observation | Attempt origin + 1,050 s |
| Initial reliance | Attempt origin + 1,080 s |
| Ordinary evidence custody period | Attempt origin + 1,200 s |

The proposed correction deadline is the earliest of:

- Attempt origin + 930 seconds.
- Thirty seconds after the final originally expected ordinary disposition, if independently established.
- Thirty seconds after independent closure of the applicable scanner or support-only collection where no ordinary disposition is due.
- Thirty seconds after a definitive planning failure or interruption disposition where that ends the applicable issuing activity.
- The actual earlier closure or expiry of the correction authority.

A missing final report does not extend the correction period indefinitely.

Only correction subjects already eligible before the applicable cutoff may be used.

All deadlines are intersected with actual authority, release, role, recovery, installation and enclosing deadlines.

The sum of individual maximum durations does not enlarge an enclosing period. An attempt unable to fit an authorised schedule must refuse affected admission.

The custody deadline ends ordinary reliance availability. It does not permit disposal of unresolved obligations.

### Hash domains and identity construction

For new binary identities define:

`H(d,b) = SHA256(ASCII("CIW-S3") || u16(|d|) || ASCII(d) || u64(|b|) || b)`

The prefix is six bytes. Count domain and payload bytes separately and encode both lengths unsigned, big-endian.

Domain strings are exact lower-case ASCII.

A logical dependency uses its exact verified logical D. Nullable logical dependencies use ?D.

The canonical preimage of a typed logical object is its ordered declared field encoding, with authenticated earlier reference fields replaced by their logical identities. The implementation must retain the original local binding separately.

Collection domains are lower-case. The thirteen applicable inventory names are:

```text
source-generations
candidate
scanner-policy
refs
graph
events
proposals
hook
edges
mapping
rejections
eligibility
constraints
```

A collection identity is:

```math
H("collection/"\mathbin\Vert name,\ u32(count)\parallel D_1\ldots D_n).
```

An empty applicable collection still has a typed identity. Applicability is independently established.

### Primitive and equality rules

Retain [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) scalar widths and big-endian order.

| Type | Occupied bytes |
| --- | --- |
| `u8`, `B` | 1 |
| `u16`, `P`, `K` | 2 |
| `u32`, `i32`, `R`, `r` | 4 |
| `u64`, `i64` | 8 |
| `F` | 16 |
| `D` | 32 |
| `T` | 12 |
| `Range` | 8 |
| `Slice` | 66 |
| `Member` | 58 |
| SHA-1 OID | 21 |
| SHA-256 OID | 33 |

`R` begins at one and identifies a populated earlier indexed original. `r=0` denotes absence.

Every local ordinal begins at zero except the explicitly one-based inventory edge and parent ordinals, indexed record references, binding slots and direction sequences.

`?X` has exactly one presence byte, zero or one, and no value when absent. Zero-length lists still contain their count. An empty established collection has its own positive identity.

Apply [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) enumeration order. The shared contract additionally assigns:

- Construction 1 full duplication, 2 verified sharing.
- Comparison 1 compound earlier observation, 2 separate comparison.
- Original source kind 1 candidate, 2 trusted policy, 3 comparison endpoint, 4 event snapshot, 5 current ref acquisition, 6 outgoing operation.
- Authority variant 1 bootstrap, 2 verified activation, 3 independent recovery, 4 continuing custody.
- Prefix kind 1 evaluation, 2 seal, 3 final, 4 commitment.
- Unknown or absent state zero only where expressly permitted by the enclosing field.

An applicable missing fact is unavailable. A fact independently shown to be inapplicable has a distinct original and disposition.

Unsigned comparisons apply to canonical byte strings. Lists retain occurrence multiplicity. Sets are strictly ordered by complete canonical element bytes and reject duplicates.

Perform checked arithmetic before allocation, offset formation, multiplication, narrowing or dereference. Use global `u64` charge quantities. Reject a local conversion that exceeds its actual restricted range.

### Primitive conventions

Retain [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame)–[Storage, membership and binding](catalogue.md#storage-membership-and-binding), with the following explicit field rules.

- Private integers are big-endian.
- All local record, subject and array ordinals are zero-based unless expressly one-based.
- `R` is a one-based `u32` chronological record reference. `r` admits zero for absence.
- `P` and `K` use `u16`. A successful observation may use `K=0`. An adverse mandatory observation uses a non-zero applicable diagnostic.
- `D` is exactly 32 bytes. `F` is 16 bytes, non-zero and independently issued.
- `T` is an earlier clock `R` and `u64` tick. A logical time resolves the clock to its independently established `D`.
- `Slice` remains 66 bytes. `Member` remains 58 bytes.
- Use checked unsigned arithmetic for every resource quantity, bound, offset and narrowing.
- A present empty extent has an actual backing, generation and authenticated empty content. An absent extent has no locator.
- A zero count has its actual collection header and established membership disposition.
- No non-zero spare bits, unknown union variants, implicit alignment, unrecognised trailing bytes or non-zero unused storage are accepted.

Retain observation states 0–13, the [physical phase register](catalogue.md#actual-issuer-authority-verifier-and-phase) and the 64-code diagnostic dictionary.

The extension has its own selected compatibility identity. It does not make the older private readers compatible with its storage.

### Primitive and identity rules

Use the preceding primitive types, the [logical register](#logical-record-register) and [member amendments](original-inventory.md#member-amendments-proposals-and-order) with the following refinements.

- Private multibyte integers are unsigned big-endian unless explicitly signed.
- A physical ordinal is zero-based. An `R` is a one-based chronological `u32`. A nullable `r` has zero for absence.
- A directory-local `d` is one-based `u16`, zero for absence.
- `P` and `K` are `u16`. `D` is 32 bytes. `F` is a genuine non-zero 16-byte issuance.
- `T` resolves an earlier clock `R` and `u64` tick.
- `Slice` and `Member` retain their 66-byte and 58-byte forms.
- Use the existing observation states, phases and diagnostic dictionary.
- Every unused byte, spare bit and inactive quantity is zero.
- Check every addition, multiplication, range end, conversion and allocation before use.
- A present empty extent has actual backing and the identity of its empty content.

Every substantive original has the logical key

```math
(\text{namespace},\text{source generation},\text{subject},
\text{occurrence},\text{issuer},\text{original issuance or observed act},
\text{original local sequence}).
```

An independently observed act without an externally issued identifier uses the observing authority's authentic original observation and its actual occurrence relationship. Two observations of one act retain one occurrence and distinct observation issuances.

A repeated immutable reference retains the earlier original. A newly issued observation consumes a new entitlement even when all supplied bytes agree.

Use [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) `H` frame and the [logical conversion](catalogue.md#storage-membership-and-binding) with the original [`TableOpen` and `Member`](original-inventory.md#member-amendments-proposals-and-order) definitions. Every active `R`, `Member`, `Slice`, time relation and original directory relationship must be resolved through the actual earlier original.

## Logical record register

The logical register gives the operands for each tag. Where an amendment changes a tag, use the amended operands, the actual issuing authority and the applicable body maximum. A logical opening uses the physical tag-156 form. Retired tag 134 has no active coordinate.

In the tables, fields representing original proof, collection, observation or authority relationships use R unless explicitly marked as a digest, scalar, embedded member or optional reference. Compound logical bodies are the exact records defined in the indicated provision.

Tags 1–26

| Tag | Record | Ordered logical body |
| --- | --- | --- |
| 1 | ProfileSelection | Attempt, contracts, constraints, publication template, policy, host D, limits, storage kind, selection T, expiry T |
| 2 | Operation | Use the ordered [O operands](identity-and-selection.md#identity-dependency-schedule), from principal through issuance, with the specified repository encoding and nullable destination. |
| 3 | Attempt | Operation, ordinal, enclosing D, authority, backing, generation F, deadline T |
| 4 | ContractSet | [Selection and reading order](README.md#selection-and-reading-order) version tuple, compatibility D, release |
| 5 | DecisionReservation | Attempt, contracts, profile, backing, owner P, gate P, evaluation F, judgement F, expiry T |
| 6 | InvocationIntent | Operation, attempt, contracts, profile, caller D, repository Text[256], mode, release, registry, scanner policy |
| 7 | SourceGeneration | Opening, generation F, membership, checks, order, terminal, custody |
| 8 | Candidate | Intent, source, repository, candidate kind, exact candidate body |
| 9 | InventoryHeader | Candidate, policy, inventory body, rejection collection, mapping, constraints, edge count u16, occurrence count u16, bytes u32 |
| 10 | Occurrence | Inventory, canonical ordinal u16, raw ordinal u16 |
| 11 | Rejection | Stage, predecessor r, source r, ordinal, declared u64, retained r, K |
| 12 | ScannerExpectation | Intent, candidate, inventory, authority, policy, tool, runtime, processing, constraints |
| 13 | ScanScope | Expectation, inventory, mode, [R]12 occurrences |
| 14 | ScanIdentity | Scope, ordinal u16, occurrence |
| 15 | ProducerConstraint | Attempt, binding P, principal D, role, route collection, allowance u32, correction allowance u8, expiry T |
| 16 | Activation | Constraint, service r, process, endpoint, executable, host, issuance F, start T, expiry T |
| 17 | LogicalAssignment | Subject, kind, intent, scope, contract, route, predicate mask u16, requirement, dispatch F |
| 18 | ReleaseDisposition | Right, actual event, original, disposition, observed T |
| 19 | WorkerReport | Assignment, occurrence, release, original, parser, processed u64, findings ?u16, processing state, capture |
| 20 | WorkerTerminal | Report, native terminal, summary, native value i32, complete B, stop r |
| 21 | HostReport | Assignment, occurrence, release, original, presentation, consumption, observed u64, EOF B, empty witness r |
| 22 | HostTerminal | Report, exec, stdout, stderr, wait, native value i32, leaf, interruption r |
| 23 | SelectionReference | Selection body, logical identity D, direct receipt, provenance state, verifier |
| 24 | SupportReference | Selection, partition, support ordinal, basis, predicates, assignment r, proof r, disposition, reason |
| 25 | EvaluatorCall | Basis, lock, original invocation r, selection r, four channels, evaluator, actual call issuance F |
| 26 | EvaluatorResult | Call, evaluator version u16, aggregate Slice, issuance observation, result D, disposition |

Tags 27–58

| Tag | Record | Ordered logical body |
| --- | --- | --- |
| 27 | Admission | Constraint, activation, route, global ordinal, subject, offered original, length u32, digest D, admitted T |
| 28 | Delivery | Admission, actual recipient P, received original r, actual length u32, digest D, disposition, observed T |
| 29 | Receipt | Admission, delivery r, validator P, sequence, disposition, reason, validated T |
| 30 | Correction | Proposal, original admission, correction admission, receipt, replacement, relation, effective T |
| 31 | Stop | Subject r, route r, last admitted ordinal, sequence u64, outstanding collection, reason, effective T |
| 32 | Seal | Variant, prefix, scope, settlement, closure claims, seal D |
| 33 | Debt | Original/reconstructed variant, admission count, receipt count, table Slice, unpaid collection, contradictions |
| 34 | LifecycleReceipt | Subject, kind, original, disposition, observation, remaining rights |
| 35 | DecisionClosure | Reservation, final prefix, evaluation r, reconciliation, producer closure, both debts, both seals r, retirement, exposure, authority |
| 36 | Judgement | Reservation, closure, disposition, reasons, diagnostics, settlement, template, decision Slice, committed T |
| 37 | PublicationIssued | Judgement, template, publisher P, product, authority, issued T |
| 38 | Exercise | Publication, receipt, gate terminal, enclosing terminal, eligibility, grant, actuator P, disposition, observed T |
| 39 | Invocation | Intent, candidate, comparison r, binding, scanner, provenance r, issuance F |
| 40 | SelectionOperation | Intent, invocation r, planner, authority, predicate permissions, acquisition trace, deadline T, issuance F |
| 41 | SelectionBody | Operation, planned/failed variant, canonical shared body Slice, semantic references, issuance F |
| 42 | SessionProposal | Execution activation, recovery activation, attempt, compatibility, budget, expiry, role, issuance F |
| 43 | SessionAccepted | Proposal, registration, recovery acknowledgement, migration, membership, bootstrap closure |
| 44 | Reservation | Assignment, session, backing, budget, expiry, capacity proof, issuance F |
| 45 | ProspectiveWorkload | Assignment, session, reservation, profile, mode, issuance F |
| 46 | PhysicalBinding | Assignment, execution and recovery activations, session, reservation, prospective workload, dispatcher, issuance F |
| 47 | Generation | Reservation, material, originals, generation F, transfers, writer closure, custody |
| 48 | Held | Prospective workload, generation, domain, process, guest, child r, materialisation, restrictions, observation |
| 49 | ReleaseRight | W, held, actuator P, authority, original, expiry T, right F |
| 50 | PublicationDelivery | Publication, recipient P, product, actual delivery, observed T |
| 51 | PublicationReceipt | Delivery, recipient P, authentication, verified B, observed T |
| 52 | Terminal | Subject, terminal role, original, outcome, native value i32, observer P, observed T |
| 53 | EligibilityChange | Subject, disposition, authority, effective T, known T, basis, affected collection |
| 54 | PromotedEdge | Raw member, canonical ordinal, commit, parent?, parent ordinal, tree, previous tree?, delta range, first and count u16 |
| 55 | AccountHeader | Role, expectation, scope, inventory, producer, expected u16, original order |
| 56 | AccountEnd | Header, rows u16, bytes u64, findings ?u16, complete B, terminal, stop r, order |
| 57 | ProducerClosed | Constraint, activation r, final sequence u64, admissions, rights, closure T |
| 58 | NonCreationProved | Subject, original requests, creator rights, queued rights, independent observation |

Tags 59–87

| Tag | Record | Ordered logical body |
| --- | --- | --- |
| 59 | RawOriginal | Kind, owner P, source r, length u32, digest D, immutable Slice or historical receipt token under [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) |
| 60 | InventoryBody | [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) |
| 61 | SelectedLimits | Contract set, immutable limit-schedule D, ordered canonical limit table |
| 62 | SnapshotManifest | Opening, variant, membership table, original capture, root checks, custody |
| 63 | RefManifest | Opening, object format, tested OIDs, named refs, completeness, namespace |
| 64 | HistoryManifest | Sources, object table, commit table, root table, raw edges, raw contributions, traversal |
| 65 | UpdateManifest | Destination, request, settings, proposals, displacements, expected hook, observed hook, EOF, sender |
| 66 | DeltaManifest | Raw edge ordinal, first delta, count, ordered delta table |
| 67 | OrderMapping | Raw count, canonical count, ordered (u16,u16) pairs, checked bijection |
| 68 | GitObject | Algorithm, type, OID, original body Slice, verification disposition |
| 69 | SourceCheck | Subject, check, expected r, observed r, disposition, observer P, T |
| 70 | Comparison | Intent, candidate, exact RevisionSelection projection, acquisition receipt |
| 71 | OrdinarySet | Kind, count, canonical Slice, digest D |
| 72 | DirectReceipt | Kind, subject, issuer P, instance F, recipient P, exercise disposition, T |
| 73 | PredicateSet | Subject, ordered descriptors or proofs, mask |
| 74 | TaskBinding | Selection, partition, task ordinal, subject D, requirement, intent r, assessment, assignment r |
| 75 | Registration | Proposal, main, parent, domain, monitor, kill, events, membership, deadline T, recovery |
| 76 | WorkloadAuthority | Physical binding, held, predicates, M, K, I, recovery, charges, expiry T |
| 77 | OriginalObject | Object, acquisition, verification, custody |
| 78 | LiveProof | Predicate descriptor, actual proof, disposition, K |
| 79 | NativeEvent | Subject, class u16, actor P, original r, T, native observation |
| 80 | Capture | Workload, release, stream, reserved u32, retained Slice, observed u64, digest D, EOF B, stop r, frozen T |
| 81 | SupportComplete | Assignment, preparation r, predicates, guest r, non-creation r, terminal |
| 82 | Retirement | Subject, parent r, original, kind, execution closed B, creation closed B, empty B, removed B, external relationships, T |
| 83 | Settlement | Subject, charge vector, rights, disposal, closure |
| 84 | Cancellation | Subject, requester P, requested T, deadline T, prevention disposition, observation r |
| 85 | ParserObservation | Capture, parser D, expected u32, processed ?u32, findings ?u16, disposition, exit i32 |
| 86 | ReleaseList | [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) |
| 87 | Consumption | Original, witness kind, witness span, first u64, last u64, bytes u64, EOF B, disposition |

Tags 88–110

| Tag | Record | Ordered logical body |
| --- | --- | --- |
| 88 | EvaluationLock | Reservation, basis, right F, deadline T, actual consumption |
| 89 | Reconciliation | Evaluation basis r, sealed prefix, effective basis r, differences, affected collection, covered B, disputed B |
| 90 | Recovery | Reservation, lock r, final checkpoint r, commitment checkpoint r, judgement r, continuity, reconstructed prefix, settlement, authority, disposition, T |
| 91 | ReservationLock | Reservation, last prefix, cause, debt, retained originals, recovery owner r, uncertainty B |
| 92 | PublicationTemplate | Operation, attempt, recipient D, purpose, publisher D, payload class, authority, terminal constraints, expiry T, grant template r |
| 93 | AdverseObservation | Subject r, kind, original r, related r, declared u64, retained u64, observed T |
| 94 | ReceiptRecheck | Admission, receipt r, actual r, substantiation state, reason, T |
| 95 | Authority | Principal D, role, approval D, generation u64, scope D, validity, revocation u64 |
| 96 | Clock | [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) ClockOrigin |
| 97 | Route | Attempt, sender P, receiver P, observer P, class u16, subject, generation u64, allowance, expiry T |
| 98 | Collection | Member kind u16, count, storage variant, ordered list or typed table locator, logical collection D |
| 99 | Rights | Subject, kind, holder P, copy collection, disposition, expiry T, actual consumption r |
| 100 | Backing | Generation F, owner P, resource vector, recovery P, expiry T |
| 101 | SnapshotObservation | Subject, path Slice, mode u32, device/inode/size u64, modified/changed i64, pass, content r |
| 102 | ReleaseDependency | Kind, inventory D, member V[256], length u64, content D, source D, licence D, approval, actual |
| 103 | Custody | Subject, from P, to P, transfer r, verified B, writers, originals, start T, end ?T |
| 104 | Failure | Stage, last valid r, operation r, assignment r, K, original r, uncertainty B |
| 105 | OriginalClaim | Kind, actor P, subject r, ordered basis, disposition, T |
| 106 | Diagnostic | K, subject u16, occurrence ?u16, count ?u32, basis r |
| 107 | NativeFrame | Direction, connection, sequence u64, exchange u64, class u16, bytes, ancillary r, credentials r |
| 108 | Checkpoint | Prefix kind, generation F, last ordinal, last sequence u64, root D, owner P, observed T |
| 109 | LiveAuthority | Authority, actor P, subject, original, permitted B, observed T, expiry T |
| 110 | TimeRelation | [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) |

Tags 111–132

| Tag | Record | Ordered logical body |
| --- | --- | --- |
| 111 | SourceOpen | Intent, owner, generation F, limits, custody, opened T |
| 112 | RawMember | Opening, ordinal, path Slice, kind, mode, size, content ?Slice, original observation, state, K |
| 113 | SourceTerminal | Opening, observations, membership, checks, custody, result, end T |
| 114 | RawEdge | [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies), 147 bytes maximum |
| 115 | RawContribution | Edge r, ordinal u16, path Slice, mode u32, start u32, fragment u16, content Slice, witness, state, K |
| 116 | RootOccurrence | Generation, kind, source ordinal u16, direct OID, peel [OID]12, commit OID, authority |
| 117 | Proposal | [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) |
| 118 | ProposalObservation | Proposal member, stage, result, actual ordinal ?u16, original r, T, K |
| 119 | PeerAssociation | Activation, endpoint, other activation, creator, sender, credentials, ownership, observed T |
| 120 | CorrectionProposal | Original admission, issuer, relation, original D, replacement Slice, right, proposed T |
| 121 | EvaluationBasis | [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) and [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) |
| 122 | ReleaseCollection | [Eligible material, interpretation and release](scanner-accounts.md#eligible-material-interpretation-and-release) |
| 123 | WitnessSpan | [Packed evidence and witness atoms](scanner-accounts.md#packed-evidence-and-witness-atoms) |
| 124 | Correspondence | [109-byte layout](delivery.md#exact-tag-124-and-tag-131) with [comparison precedence](delivery.md#comparison-precedence) |
| 125 | CommitmentCheckpoint | Existing judgement, actual exercise observation, consumed-right history and protected prefix |
| 126 | PublicationProduct | [Publication and independent reliance](judgement-and-publication.md#publication-and-independent-reliance), exactly 512 bytes |
| 127 | ConsumerGrant | [Publication and independent reliance](judgement-and-publication.md#publication-and-independent-reliance) |
| 128 | Exposure | Subject, applicable use r, defect, earliest affected T, observed T, known/possible disposition, scope |
| 129 | PostLimitStop | Scope, last admitted observation, K, retained r, surviving rights, T |
| 130 | IssuanceObservation | Issued product, issuer P, recipient P, original F, purpose, observation state, T |
| 131 | ReceiptStorageDisposition | [59-byte layout](delivery.md#exact-tag-124-and-tag-131) and [physical disposition](delivery.md#physical-disposition) |
| 132 | EmergencyObservation | Stop, original r, prefix r, declaration, observation kind, exposure r, retained rights, T |

For extensions beyond 132 use only the [registered production types](#production-types). Tag 134 is retired. Tags 158–65535 are unavailable.

Common resource and object types

The original object record preserves kind, unique F, parent r, holder P, device, inode, mount, mode, size, generation r and observation T.

Object kinds are process, directory, file, namespace, control group, service, socket, manager request, mounted view, executable, configuration, stream, capture, reservation, retained generation, start object, kill control, event control, writing right, creation right, release right, transport endpoint, recovery control and external reference.

The resource order is retained bytes, active bytes, recovery bytes, filesystem bytes, inodes, descriptors, queued rights, processes, threads, control groups, attempts, service requests, connections, clocks and publication rights.

A resource charge contains owner P, resource u8, then primary, recovery, retained, disputed and released quantities as u64.

The native budget contains CPU duration, quota period, quota allowance, memory, swap, tasks, scratch bytes, scratch inodes, stdout, stderr, combined output and observation bytes, all u64 in their declared units.

Expiry contains release, execution, cleanup and authority T values.

The native observation variants retain the following ordered fields. Each variant has a one-byte discriminant in table order.

| Variant | Fields |
| --- | --- |
| Authority | Grant, current B, expiry T, observed T |
| Service | Service, manager, request, activation, executable, peer |
| Endpoint | Local, remote, creator, actual, credentials, copies |
| Membership | Process, domain, parent, present B, exclusive B |
| Descriptor | Endpoint, exchange u64, roles [u8]26, originals [R]26, control Slice, flags u32, accepted B |
| Generation | Generation, members, writers, complete B, verified B |
| Mount | Object, parent, source, mode u32, flags u64, read-only B |
| Runtime | Executable, closure, mappings, argv, environment, cwd, root |
| Restriction | Profile, filter, credentials, namespaces, labels, capabilities, descriptors, network |
| Process | Process, parent, executable, domain, state, observed T |
| Execution | Process, release, executable, context, outcome, value i32 |
| Stream | Stream, offset u64, length u32, EOF B, stop r, digest D |
| File witness | Object, process, thread, start u64, requested u64, result i64, end u64, same-original B |
| Directory witness | Object, process, thread, requested u32, result i32, data r, dot u16, dotdot u16, EOF B |
| Limit | Subject, resource, permitted u64, observed u64, first stop r |
| Native terminal | Subject, cause, native outcome, native value i32, stop r, T, original |
| Disposal | Object, writer/reader/queued/mapped/external counts u32, proved B |
| Time | Clock, before u64, after u64, discontinuity B, fresh B |
| Recovery | Subject, controller, original, cause, fenced B, collected B, remaining rights |

A Boolean disposition always depends on its actual original evidence.

The following type convention removes a substantial source of ambiguity.

- A named original product is an earlier `R` to its supplying tag.
- A named collection is an earlier `R` to tag 98, with its declared member kind and exact subject.
- An external original is an earlier tag 59, 77, 95, 102, 103 or 105 according to its named role.
- A named custody, authority, activation, route, clock or observed act resolves respectively to 103, 95 or 109, 16, 97, 96, or 79 and 105 where the observation type applies.
- A table member always uses `Member` or a specifically declared table-local coordinate.
- A direct role slot uses `P`. It is never accepted as an original proof.
- Ambiguous unions require a preceding one-byte discriminant in declared order.
- An unavailable earlier original has a separate absence or adverse observation. It cannot be represented by an unqualified positive reference.

An applicable absence uses `r` only where permitted by the following register. Otherwise establish a variant with a different required body or retain the uncertainty outside the successful product.

| Tags | Required amendment |
| --- | --- |
| 1–6 | Apply [Descriptor, compatibility and approval](README.md#descriptor-compatibility-and-approval). Tag 3 includes the namespace and ledger generation. Tag 5 reserves evaluation, judgement and publication independently. |
| 7–14 | Tag 7 follows opening, table verification and terminal. Tag 9 follows the actual inventory body. Tags 10, 13 and 14 use canonical ordinals and exact earlier inventory membership. |
| 15–18 | Separate reserved producer constraint from activation. Tag 17 follows actual dispatch. Tag 18 has a prior right when one existed and an independent actual transition or adverse observation. |
| 19–22 | Worker and host reports require their individual assignments, occurrences and release relationships. Terminal records begin with the assignment and optional report `r`. Missing reports cannot remove actual terminals. |
| 23–26 | Tag 23 follows the selected body and direct receipt. Tag 24 carries complete support ordinal, proof basis and nullable actual assignment. Tag 25 follows the prospective lock. Tag 26 follows actual issue and recognition. |
| 27–31 | Apply [Admission and independent comparison](delivery.md#admission-and-independent-comparison) authority variant, receiver token, actual independent receipt and correction rules. Tag 31 is the first effective stop with its original prefix. |
| 32–36 | Apply [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) acyclic prefix and commitment order. Tag 35 follows the final checkpoint. Tag 36 follows the exact image and independent exercise. |
| 37–41 | Tag 37 refers to an earlier publication product. Tag 38 follows actual exercise. Tag 39 requires a genuine established invocation. Tag 40 excludes the subsequent acquisition trace. Tag 41 identifies the pre-identity product and reserved issuance. |
| 42–49 | Read the tag bodies above with the [identity order from activation to release](identity-and-selection.md#shared-order-and-exact-scanner-binding), [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) and [compact references](judgement-and-publication.md#lifecycle-component). Registration precedes acceptance. Failed preparation and prevented release retain the achieved prefix. |
| 50–58 | Separate publication delivery, independent authentication, terminal and eligibility changes. Tag 54 resolves a genuine RawEdge Member. Tags 55–56 identify the original account header and issued end. Tag 58 requires independent non-creation proof. |
| 59–61 | Tag 59 distinguishes actual immutable extent, partial extent, historical receipt token and proven absence. Tag 60 follows actual collection construction. Tag 61 binds the exact selected limits. |
| 62–67 | Typed manifests use [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources). Tag 66 precedes the raw-edge cell that references it. Tag 67 verifies every original and canonical occurrence. |
| 68–74 | Table objects use typed member coordinates. Tag 70 binds both comparison endpoints. Tag 71 binds the actual canonical shared extent. Tag 72 is the actual direct receipt. Tag 74 may reference only an already issued assignment. |
| 75–79 | Original registration precedes migration. Tag 76 contains the actual held proofs. Tag 77 uses the full original-object record. Tag 78 binds the exact descriptor and actual observation. Tag 79 uses [Logical record register](catalogue.md#logical-record-register) native variants. |
| 80–87 | Capture and parser records distinguish zero-length observed data, absence, interruption and refusal. Tag 81 requires support-only authority. Tag 82 distinguishes leaf and enclosing retirement. Tag 86 is one release list. |
| 88–94 | Tag 88 is a prospective exclusive lock with no future consumption field. Tag 89 independently reconciles actual bases. Tag 90 cannot create an earlier act. Tag 91 retains lock and uncertainty. Tag 94 is the later receipt recheck. |
| 95–100 | Authority, clock, route, collection, residual rights and backing precede dependent activity. Keep the [ordinary list](#ordinary-lists-and-publication-parameters), [table](original-inventory.md#typed-tables-and-original-sources), [extent](delivery.md#extent-and-progress-encoding) and [dependency pages](#dependency-pages-and-collection-order) distinct. |
| 101–105 | Use actual original acquisition observations, release dependencies, custody, failure and original-claim forms. The custody end is absent while the duty continues. |
| 106–110 | Diagnostic, native frame, checkpoint, current authority and time relation retain identified earlier originals. A checkpoint excludes itself. |
| 111–118 | Use [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources). Tags 112 and 114–117 may be subordinate members under the selected table grammar. A member does not acquire an indexed reference by sharing a tag number. |
| 119–123 | Confirm the actual peer through earlier bootstrap evidence. A correction proposal requires an earlier admitted subject. The evaluation-basis core excludes the lock. Release collection and witness spans resolve only their actual populations. |
| 124 | Exactly 109 bytes, [Admission and independent comparison](delivery.md#admission-and-independent-comparison). |
| 125 | Commitment checkpoint follows commitment and independent consumption. |
| 126–127 | Publication product and consumer grant follow [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery). |
| 128–130 | Exposure, post-limit stop and issuance observation follow the actual applicable original. An issuance observation cannot enter the body of the product being issued. |
| 131 | Exactly 59 bytes, [Admission and independent comparison](delivery.md#admission-and-independent-comparison). |
| 132 | Emergency observation follows independently established emergency authority and its actual original receipt. |

### Production types

Retain tags 1–132 with the specific amendments above and the [exclusive first owners](#exclusive-first-owners).

Retain the following later registered bodies with the revisions selected here.

| Tag | Product |
| --- | --- |
| 133 | Allocation registration, [descriptor](#directory-and-ledger-originals) and [first imports](#first-records-and-imports). The profile field holds earlier compatibility. |
| 135 | Actual construction failure, [Physical first failure and deadline crossing](identity-and-selection.md#physical-first-failure-and-deadline-crossing) |
| 136–138 | Schedule opening, segment and closure, [Segmented material and stream schedules](protocol.md#segmented-material-and-stream-schedules) |
| 139–142 | [Adverse delivery, comparison, correspondence and adjudication](delivery.md#delivery-comparison-and-correspondence) |
| 143 | Stable physical association, [Settlement history and cell states](settlement.md#settlement-history-and-cell-states) |
| 144 | [Settlement membership](settlement.md#settlement-membership) |
| 145–146 | [Semantic table descriptor and root](settlement.md#fields-tables-and-semantic-incidence) |
| 147 | Receiver extent observation, [Extent and progress encoding](delivery.md#extent-and-progress-encoding) |
| 148 | Later receiver episode, [revision 2 variants and receipt histories](delivery.md#later-observation-and-original-receipt-histories) |
| 149 | Later receipt or assessment, [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories) |
| 150 | [Independent control mirror](control-and-recovery.md#independent-inventory-and-events) |
| 151 | [Protected supplier directory](#directory-and-ledger-originals) and [first imports](#first-records-and-imports) |
| 152 | Unmatched or unresolved source, [Association and mapping](settlement.md#association-and-mapping) |
| 153 | named factual relationship |
| 154 | independent physical verification receipt |
| 155 | ordered reference collection |
| 156 | table opening |
| 157 | imported pre-ledger relationship |

Tag 134 is retired. Its discretionary supporting masks and variant selection do not survive.

The named factual relationship (153) has this exact body in displayed order.

`revision:u16=4, family:u16, group:u16, facet:u16, role:u8, variant:u8, state:u8, flags:u8, issuer:P, subject:D, occurrence:F, generation:F, original:r, authority:r, custody:r, access:r, basis:r, previous:r, effective:T, discovered:T, originalSequence:u64, discoverySequence:u64, valueKind:u8, Z[3], valueLength:u32, valueD:D, actual:Slice-or-Z[66], K, Z[2]`.

The body occupies 252 bytes. The scalar `valueLength` records the actual canonical or raw value length.

The role is the ordered [Storage, membership and binding](catalogue.md#storage-membership-and-binding) occurrence role, 1–8. The variants are actual, verified import, original association, established absence, inapplicability, adverse observation, disputed relationship and continuing assessment, values 1–8.

The value kinds are no separate scalar, canonical unsigned integer, signed integer, boolean, original identity, registered ordered collection, actual raw extent and tagged earlier product, values 1–8. Integer payloads use eight bytes and booleans one. Actual externally supplied bytes retain their exact original form. Physical absence of a scalar has no independent evidentiary meaning.

Flags in ascending bit order indicate effective time, effective sequence, actual original, previous assessment, presence of actual raw extent, earlier independently established absence, unresolved source and independently established inapplicability.

The relevant substantive field dictionary determines the value kind. A collection uses its earlier collection reference. An authority, activation, native event, original object, custody or specific issued product uses the corresponding original tag. Tag 153 records only its separately identified association or factual check where one exists.

Tag 154 has this exact body.

`revision:u16=4, product:R, position:u32, verifier:P, authority:r, access:r, originalD:D, physicalD:D, logicalD:D, observed:T, checked:u16, outcome:u8, Z[1], K, Z[2]`.

`checked` uses bits 0–9 for position, product type, original, authority, custody, access, time, dependencies, content and generation. Higher bits are zero. A successful receipt requires all ten checks.

An adverse V preserves the actual failed checks and corresponding observation. It cannot authorise a subsequent positive dependency.

Tag 155 has

`revision:u16=4, collectionKind:u16, owner:D, count:u16, Z[2], R[count], orderedD:D`.

The maximum count is 64. The body occupies `72+4count` bytes. The collection kind is the one-based ordinal of the originating registered collection field, within its production's field dictionary. Its `owner` binds the parent family, subject, selected field and purpose. A collection cannot be substituted between owners.

Tag 156 uses the exact [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) `TableOpen` operands in order, with the parent-opening directory and actual authority resolved earlier.

Tag 157 has

`revision:u16=4, entry:d, relation:u8, Z[1], originalD:D, authorityD:D, custodyD:D, accessD:D, directory:R, observed:T, K`.

The relation discriminates original, authority, custody and independent access, values 1–4.

Use revision 4 in the extension tags unless an explicit inner discriminator is retained.

### Corrected lengths

Use the displayed fields for 153 and 155 without adding padding.

| Tag | Canonical body | Maximum body | Maximum populated inline descriptor |
| --- | --- | --- | --- |
| 153 | 252 | 252 | 316 |
| 154 | 136 | 136 | 200 |
| 155 | $72+4n$ | 328 | 392 |
| 156 | 138 | 138 | 202 |
| 157 | 152 | 152 | 216 |

For 153 the cumulative lengths are

```math
8,12,14,46,78,102,126,142,150,182,248,252.
```

For 155 they are

```math
2,4,36,38,40,40+4n,72+4n.
```

| Tag 155 direct count | Body | Populated descriptor |
| --- | --- | --- |
| 0 | 72 | 136 |
| 1 | 76 | 140 |
| 16 | 136 | 200 |
| 64 | 328 | 392 |

The indexed slot still occupies 8,192 bytes. Its inactive allocation is zero. No inactive remainder belongs to the canonical body.

Canonical body length, populated descriptor length, index, dependency traversal, record identity, placement checkpoint, tag-154 verification and applicable maximum all use the corrected lengths.

A 258-byte 153, a 76-byte empty 155 or a 332-byte full 155 is invalid under this selection.

## Storage, membership and binding

A private ledger reference resolves only an independently indexed original.

An embedded member resolves through its earlier enclosing record, exact kind, populated ordinal, generation and logical member identity. A general R cannot resolve an embedded member.

A portable reference is:

(

 namespace:F,

 generation:F,

 ordinal:u32,

 recordId:D,

 checkpoint:D,

 authority:D

)

Verify the populated ordinal, exact type, logical identities, complete transitive relationships, protected checkpoint extent, original storage ownership and current authority.

The header's encoding revision remains a proposal applicable only under the exact descriptor selected in [Descriptor, compatibility and approval](README.md#descriptor-compatibility-and-approval).

Use this discriminator for the 960-byte body area.

| Canonical body length | Required storage |
| --- | --- |
| 0–960 | Inline, exact logical length, remaining descriptor extent zero |
| 961–applicable permitted maximum | Wide descriptor with marker 1, schema `u16`, actual Slice, logical length `u32`, `Z[887]` |
| Outside the selected bound | Prevent acquisition or lock on indispensable loss |

An inline value beginning with byte 1 remains inline. The logical length determines the representation.

The physical index stores `u32` descriptor offset and populated length. The inline populated length is `64+bodyLength`. A wide descriptor has populated length 1,024.

Define the ledger's initial domain as the independently issued namespace, ledger generation and original backing relationship. It must predate the first indexed record in that generation.

A deletion, mutation or change of generation invalidates a formerly valid locator.

A portable original reference retains [Storage, membership and binding](catalogue.md#storage-membership-and-binding) namespace, generation, ordinal, record digest, checkpoint digest and authority digest. It occupies 132 bytes.

Require complete transitive verification against the same protected history and latest independently established denial, supersession and consumption state.

An `R` cannot name an embedded table member.

An embedded member uses its enclosing earlier record, member kind, populated zero-based ordinal, generation and logical identity.

Where a collection contains its own members, establish a separate earlier table namespace. Use the table namespace in the member identity. The later table digest then binds the ordered member identities.

This prevents a member from requiring the digest of a table whose construction requires that member.

The original backing and authority precede the ledger generation. A ledger record cannot supply its own prior guarantee of protection.

References participate literally in the canonical body. The dependency list contains the independently resolved earlier physical record identities in field traversal order, including repeated references. An absent reference contributes no dependency. Each Member contributes its enclosing record dependency.

A Slice contributes its physical locator to the body and its authenticated earlier backing dependency to the dependency list.

For a logical semantic identity use the declared logical preimage with R replaced by its verified logical D, nullable absence represented explicitly, Member by its member D, and a Slice by its independently established logical content identity and exact length. Physical custody remains a separate necessary check.

A wide record hashes the actual logical body bytes. It additionally requires the literal wide descriptor, original Slice, zero padding and separately protected index relationship. A reader must validate both.

| Offset | Field |
| --- | --- |
| 0 | Signature, four bytes |
| 4 | Encoding revision `u16` |
| 6 | Record tag `u16` |
| 8 | Canonical body length `u32` |
| 12 | Phase `u8` |
| 13 | Observation state `u8` |
| 14 | Actual issuer `P` |
| 16 | Subject class `u16` |
| 18 | Subject ordinal `u16` |
| 20 | Chronological ordinal `u32` |
| 24 | Protected observation sequence `u64` |
| 32 | Namespace `F` |
| 48 | Actual record issuance `F` |

For canonical lengths 0–960, retain the inline body and zero the remainder of the 1,024-byte descriptor.

For lengths 961–4,096, retain [Storage, membership and binding](catalogue.md#storage-membership-and-binding) wide form, marker 1, schema `u16`, actual `Slice`, length `u32` and 887 zero bytes. The target is the position's own supplementary extent.

A larger explicit product uses its separately named X or Y backing and a bounded descriptor. A canonical body exceeding 4,096 cannot silently become an untyped external value.

### Relationship record

Every indexed position has the following separate 1,024-byte relationship record. The same grammar applies to the original and reconstruction populations.

| Offset | Bytes | Contents |
| --- | --- | --- |
| 0 | 8 | Revision `u16=4`, tag `u16`, physical position `u32` |
| 8 | 32 | Actual stable subject identity |
| 40 | 16 | Occurrence identity `F` |
| 56 | 16 | Original source generation `F` |
| 72 | 24 | Effective sequence, discovery sequence and authenticated source-local sequence, three `u64` |
| 96 | 24 | Effective time and discovery time, two `T` |
| 120 | 8 | Source `P`, verifier `P`, selected origin ordinal `u16`, diagnostic `K` |
| 128 | 16 | Authority, custody, independent access and preceding assessment, four `r` |
| 144 | 66 | Local raw `Slice` or all zero when absent |
| 210 | 6 | Raw presence `u8`, occurrence role `u8`, dependency count `u16`, flags `u16` |
| 216 | 16 | Original issuance `F` or explicitly absent external issuance |
| 232 | 24 | Act, earlier basis, right, scope, original source and supporting observation, six `r` |
| 256 | 512 | First 64 eight-byte dependency entries |
| 768 | 256 | The extent collection alone may continue with 16 entries through byte 895. Zero every unused byte |

Each dependency entry has `field:u16, mask:u8, Z[1], R`.

Mask bits 0, 1 and 2 mean occurrence, authority and credit dependencies respectively. One or more bits must be set. Other bits are zero.

The field number is the one-based position in the selected body's ordered dependency traversal, including dependencies of a typed collection. The list preserves repeated dependencies and actual field order.

Use up to 64 direct occurrences, up to 80 for the extent collection only. For any other larger expansion use the earlier ordered directory described under original identity and placement. Preserve the original body and each independent operation.

Occurrence roles are:

1. Original act.
2. Original observation.
3. Original supplied assertion.
4. Independent verification.
5. Interpretation or assessment.
6. Adverse evidence or established absence.
7. Closure or disposition.
8. Continuing reassessment.

Flags 0–7 respectively indicate effective time present, effective sequence present, source sequence present, original issuance present, actual act association present, selected right present, actual raw original present and independently established inapplicability.

Other flags are zero.

Discovery sequence and time are mandatory after clock establishment. For externally supplied antecedents predating the ledger clock, use the earlier independently authenticated time relationship in the control allocation. A missing effective time or sequence has zero-filled inactive fields and cannot establish timely exercise.

For a record's first direct observation of a new occurrence, the occurrence identity is fresh. Further observations of that same independently established occurrence retain its identity and receive fresh record issuances.

A genuine external original with its own issuance retains that issuance. A raw operating-system observation without an external issuer uses explicit absence and the actual independent observer's record issuance.

The earlier authority, original, custody and access relationships must exist wherever their substantive roles require them. A nullable physical field permits only independently established inapplicability, an earlier recorded adverse absence, or an external antecedent identified in the protected bootstrap directory.

### One production and its two physical records

A **catalogue production** is one independently attributable factual product at a key.

Each production has two dedicated physical positions.

| Position | Meaning |
| --- | --- |
| `2q` | Actual product P, including an applicable adverse product |
| `2q+1` | Independent physical receipt and verification V for that exact product |

P is the substantive record. V verifies its identity, earlier authority, custody, access, generation, position, content and dependency correspondence.

A substantively independent observation, assessment or act is always a P in its own production. It cannot be hidden in the physical verification receipt.

V is the terminal recording receipt. Its independently protected commit is verified by access to the earlier reserved control mechanism. It does not require a recursively issued verification of the verification. An actual later re-examination is a new P at the corresponding later production.

There are exactly 98,304 production pairs per retained population.

```math
N=196,608,\qquad q\in[0,98,304).
```

### Physical representation

For each image concatenate the following six arrays in order. The chronological arrays use `R−1`. The remaining arrays use physical position `p`.

| Array | Width | Address within its array |
| --- | --- | --- |
| Chronological index | 8 | `8(R−1)` |
| Physical digest | 32 | `32(R−1)` |
| Header and inline descriptor | 1,024 | `1024p` |
| Relationship | 1,024 | `1024p` |
| Supplementary canonical body | 4,096 | `4096p` |
| Retained local raw original | 2,008 | `2008p` |

Each physical position costs 8,192 bytes. The indexed population costs 1,610,612,736 bytes.

Use `C1DA` with revision 4 at the header and relationship offsets above.

A body up to 960 bytes is inline. A body from 961 through 4,096 bytes uses its exclusive supplementary extent and the registered wide-form descriptor.

The chronological index records the actual descriptor offset and populated length. Physical numbering conveys no chronology.

The original relationship retains subject, occurrence, source generation, effective and discovery sequences and times, actor, verifier, original authority, custody, access, previous assessment, raw original, issuance and supporting relationships.

The direct dependency entries begin at byte 256. Each is eight bytes and contains one-based field occurrence, mask, zero and earlier `R`.

The ordinary maximum is 64 occurrences. Only the [extent collections](delivery.md#extent-and-progress-encoding) at T65 and [C28 receiver field 32](delivery.md#later-receiver-and-receipt-populations) permit 80. Retain repeated references in field order.

The physical record identity is [Original identity and placement](catalogue.md#original-identity-and-placement) ordered construction under `d10-record`, including the actual relationship, raw identity, declared dependency count and independently resolved dependency identities. Bind the chronological placement and actual wide backing separately through the placement checkpoint.

## Original identity and placement

Allocate chronological ordinals `R=1…196,608` only on actual independent commitment.

The index is addressed by chronological ordinal. Entry `R−1` contains:

`descriptorOffset:u32, populatedLength:u32`

The descriptor offset equals `1,024p`, relative to the dedicated descriptor region.

The digest directory is also addressed by chronological ordinal. The descriptor's header contains that same ordinal and its protected observation sequence.

Require:

- Contiguous chronological population.
- Unique physical placement of each populated record within a generation.
- A permitted reservation and role for the physical position.
- Equality of the chronological ordinal, actual original, physical position and index relationship.
- Strictly earlier populated R for all earlier-reference fields.
- Zero for unpopulated storage.
- No implicit allocation or replacement of an earlier populated record.

The index and digest directories advance together under independent append protection. A torn or uncertain mapping cannot be interpreted as a committed earlier original.

For an inline record the populated length is `64+bodyLength`. For a wide record it is 1,024, with [Storage, membership and binding](catalogue.md#storage-membership-and-binding) exact earlier wide descriptor, separately funded original, identity and custody.

Bind each prefix’s physical index separately in its protected custody observation under `placement` over namespace, generation, count and ordered `(R,p,populatedLength,recordId)` tuples.

The placement identity excludes its own subsequent checkpoint record.

For the physical record identity use domain `d10-record` over the following operands in order.

1. `G₀`.
2. The exact header.
3. The actual canonical body.
4. The complete relationship record.
5. The raw-original identity or explicit absence.
6. `u32` dependency count.
7. Ordered independently verified physical dependency identities.

The physical relationship and body references are literal. Resolve all earlier dependencies in the declared traversal order. A wide descriptor, actual supplementary backing and index mapping are protected independently by the placement checkpoint.

For semantic identity retain the [logical conversion](catalogue.md#storage-membership-and-binding), resolving references to their independently verified logical identities, Member to its member identity and Slice to its independently established content identity and length.

Exclude its physical position, recording namespace and record-wrapper issuance. Preserve actual original issuances, including independently issued contradictory assertions.

A later verification has an identity of its own. It cannot become an earlier occurrence.

For placement use [Admission and independent comparison](delivery.md#admission-and-independent-comparison) chronological traversal, augmented by the relationship-record identity and registry identity. Stream the existing protected arrays in order. Each placement tuple identifies the actual chronological ordinal, physical ordinal, populated descriptor length and record identity.

No separate expanded placement list is presumed.

### Physical and substantive identity

Retain [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) `H` framing, unsigned checked arithmetic and the typed [logical conversion](catalogue.md#storage-membership-and-binding).

Use `d10-rules`, `d10-template`, `d10-templates`, `d10-registry`, `d10-ledger-origin`, `d10-record`, `d10-view-prefix`, `d10-view-associations`, `d10-view-order`, `d10-view-interpretation`, `d10-directory` and `d10-directory-prefix` for their respective constructions.

Use [Original identity and placement](catalogue.md#original-identity-and-placement) exact physical operand order with the actual canonical body and complete 1,024-byte relationship.

The physical verification receipt contains the actual prior product's physical and logical identities. Its own physical record has its own genuine issuer, issuance, position, authority and access.

For an original supporting assertion use

```text
H("d10-fact",
  registeredRelationD ||
  originalKeyD ||
  state:u8 || variant:u8 ||
  authority:?D || custody:?D || access:?D ||
  effectiveTime:?LogicalTime ||
  effectiveSequence:?u64 ||
  discoveryTime:LogicalTime ||
  discoverySequence:u64 ||
  previous:?D ||
  substantiveValueD)
```

`LogicalTime` is clock logical identity and `u64` tick.

The original key uses [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) ordered components. Encode namespace and subject by their authenticated original identities, generation and occurrence by F, issuer by the authentic binding identity, original issuance by `?F`, observed-act identity by `?D` and source-local sequence by `u64`. Require the actual identifying issuance or observation relationship. Use `H("d10-original",…)`.

The registered relation is specified in [Record registry and masks](catalogue.md#record-registry-and-masks).

Neither recording population's namespace, wrapper issuance, physical ordinal, discovery-dependent pool address or local R enters this substantive preimage.

A genuine original's discovery and effective histories do enter it. Two separately issued observations with equal content consequently remain distinct.

### References and dependency overflow

Traverse each canonical body's fields in declared order. Retain every active reference occurrence, including repetitions.

An R contributes its earlier authenticated record. A Member contributes its earlier enclosing descriptor. A Slice contributes its independently established backing. A time contributes its earlier clock. A physical locator never supplies its own original authority.

The separate relationship record's fixed earlier-authority references are checked as such. They are not additional entries of the canonical body's direct dependency array.

The ordinary direct dependency limit remains 64. The 80-occurrence exception remains exclusive to the original and later extent collections.

For an otherwise valid registered body whose ordered dependency expansion exceeds 64, require the following normal form.

* Retain the exact canonical body, including every embedded R.
* Establish the complete ordered dependency directory using [Dependency pages and collection order](catalogue.md#dependency-pages-and-collection-order) before committing the body.
* Use the previously reserved relationship `basis` slot for that directory root. Where that slot also has a substantive earlier basis, make the original basis the first separately designated element of the directory.
* Set one direct dependency entry for the directory root, with the mask identifying the directory's required correspondence.
* Independently traverse the complete directory and compare it occurrence-for-occurrence with the expanded body. Bind its root and the ordered expanded dependencies in the physical and substantive verification.
* The declaration and directory must agree about the presence of the preceding substantive basis.

The chosen mode is direct for at most 64 and directory mode thereafter. The body schema determines the expanded count. There is no optional conversion.

This matters to the retained adverse tag-86 form. Thirteen embedded release positions contribute 78 R occurrences. With scope, issuer and order the ordinary body has 81. They require an earlier ordered directory, comprising two leaves and a root if no preceding additional basis is necessary.

The release-list body itself remains at most 354 bytes. Its embedded facts are not converted to a successful smaller claim or a new type of release.

## Expansion, physical addressing and retained field orders

Number constructors and groups from zero. G group notation attached to a constructor is local to it. For example C30 G27.2 is constructor 2, group 27, facet 2. Its cumulative family group is 107. Do not use cumulative group 27.

### Selected population

The restricted catalogue is a deliberately restricted architectural construction.

| Dimension | Selected restriction |
| --- | --- |
| Operation | One local staged operation, one attempt, one approved release and one compatibility selection |
| Actual source scope | One complete accepted staged regular-file contribution, or independently established empty membership with its own directory obligation |
| Selected non-empty literal | One byte of pathname and 1–4,096 eligible literal bytes |
| Ordinary work | Zero executable ordinary tasks and zero support obligations, genuine discovery and coverage still required |
| Scanner | One independent expectation, one contribution, one logical and physical workload assignment |
| Session | One fresh session, one leaf, one restricted payload release |
| Streams | Frozen scanner limits, including zero stdout and at most 256 stderr bytes |
| Physical history | Two fully duplicated, independently protected populations |
| Decision | One evaluation opportunity, one judgement, one publication opportunity and at most one independent consumer exercise |
| Corrections | Eight selected rights |
| Normal controls | 107 directed controls |
| Additional transfers | Nine containment, sixteen adverse offers, sixteen shadow occurrences |
| Material schedules | Five individually identified transfers, at most two segments each |
| Reconciliation | 87 independently backed settlement pairs |
| Continuing reliance | 64 ordinary observation opportunities and two separate emergencies |
| Extra earlier observations | Sixteen pre-judgement views |
| Native hazards | Two independently funded excessive installation populations, 32 native effects, at most two per applicable native operation |
| Recovery | 64 separately identifiable recovery subjects |

The narrower physical population demonstrates constructibility. It does not remove the broader obligations from the successor contracts or qualify larger historical scanning.

The same catalogue grammar can be selected with different reviewed population bounds and a new compatibility identity. No such wider selection is made here.

### Expansion and physical addressing

The authoritative grammar has the following constructors.

| Constructor | Generated keys |
| --- | --- |
| `A(n)` | One product per ordinal `0…n−1` |
| `B(n,w)` | `n` groups of `w` specifically ordered independent fields |
| `G(n)` | `B(n,8)` using the eight roles below |
| `F(n)` | `B(n,16)` using [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) sixteen ordered roles |
| `O(n)` | `B(n,8)` using the eight [object roles](native-lifecycle.md#object-holder-and-effect-orders) |
| `H(n)` | `B(n,4)` using the four [holder roles](native-lifecycle.md#object-holder-and-effect-orders) |
| `U(n)` | `B(n,32)` containing an F group and its corresponding adverse F group. Use the specific [recovery fields](control-and-recovery.md#controls-contingency-and-exposure) for C24. |

The generated order is family order below, then constructor order within the family, then group ordinal, then field ordinal.

For a constructor beginning after `b` earlier generated products,

```math
q=b+wi+k.
```

The first transport production is zero. The first central production is 70,000. All other bases follow by the prefix sum of generated lengths. There is no second choice of placement.

Every G has exactly these facets.

| Facet | Mandatory meaning where applicable |
| --- | --- |
| 0 | Authorised requirement, earlier opening or scope |
| 1 | Earlier effective authority and validity |
| 2 | Genuine original acquisition or authenticated original association |
| 3 | Ordered dependency collection |
| 4 | Custody and independently available access |
| 5 | Principal product |
| 6 | Separate substantive verification or actual issue observation |
| 7 | Disposition, remaining rights and charge |

The earlier five imports have a specific exception in [Directory and ledger originals](catalogue.md#directory-and-ledger-originals). A named G fact that is inapplicable requires the applicable earlier exclusion. Never create a fictitious original to populate a reserved facet.

The following is the complete central expansion.

| Family | Constructor | Principal subject dictionary | P products |
| --- | --- | --- | --- |
| C0 | G(32) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) C0, 0–31 | 256 |
| C1 | G(32) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) compatibility subjects | 256 |
| C2 | G(32) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) supplier subjects | 256 |
| C3 | G(64) | Two [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) C3 captures | 512 |
| C4 | G(48) | [Inventory and source subjects](original-inventory.md#original-suppliers-and-success-boundary) and first-owner assignments | 384 |
| C5 | B(64,16) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) construction fields | 1,024 |
| C6 | B(64,8), A(256), G(16) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) failure support, partial members and trace subjects | 896 |
| C7 | G(48) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) C7 selection and channel dictionary | 384 |
| C8 | B(46,20) | Acting bindings, [Producers, responsibilities and direct observations](protocol.md#producers-responsibilities-and-direct-observations) | 920 |
| C9 | G(64) | [48 lifecycle references](judgement-and-publication.md#lifecycle-component), [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects), five transfers and eleven [remaining subjects](catalogue.md#expansion-physical-addressing-and-retained-field-orders) | 512 |
| C10 | B(5,4), B(3,2) | Schedule records and exclusion checks | 26 |
| C11 | B(64,32) | Predicate groups | 2,048 |
| C13 | O(64), H(128) | [Object, holder and effect orders](native-lifecycle.md#object-holder-and-effect-orders) and [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) | 1,024 |
| C14 | B(16,8), B(32,8), B(32,8) | [Native observations, effects and delayed assessments](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) | 640 |
| C15 | Two occurrences of O(26), H(52), F(4) | [Hazardous installations](native-lifecycle.md#object-holder-and-effect-orders) | 960 |
| C16 | G(64) | Scanner [account subjects and principals](scanner-accounts.md#attribution-verification-and-numerical-eligibility) | 512 |
| C17 | G(64) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) retirement dictionary | 512 |
| C18 | G(64) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) evaluation and judgement dictionary | 512 |
| C19 | G(64) | [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) publication and consumer dictionary | 512 |
| C20 | B(87,8) | Two settlement accounts per view | 696 |
| C21 | B(2,46) | Two semantic populations | 92 |
| C22 | G(8), F(16), F(16) | Correction rights, claims and gaps | 576 |
| C24 | U(64) | [Eight recovery classes](control-and-recovery.md#independent-inventory-and-events) and [control and recovery fields](control-and-recovery.md#controls-contingency-and-exposure) | 2,048 |
| C26 | F(82), B(66,4), B(1,4) | Additional and direct continuing observations, failed ingress | 1,580 |
| C28 | B(16,33), B(16,32), B(16,16), F(16), F(16) | Later receivers, receipts, extent sources and adverse comparison | 1,808 |
| C29 | H(128), B(32,8), F(16) | Additional holders, assessments and failed acquisitions | 1,024 |
| C30 | B(56,4), A(24), G(32) | Directory imports, inventory openings and early product roots | 504 |
| C31 | B(46,8) | Original authority and independent actor prerequisites | 368 |
| C23 | A(32), A(82), B(1,4), B(16,4), B(32,2), F(1), B(16,4), A(1024) | [Independent controls, stop and adverse continuation](control-and-recovery.md#independent-inventory-and-events) | 1,350 |
| C32 | A(2016) | Additional independently required earlier typed originals | 2,016 |
| C33 | A(4096) | Additional typed ordered collections | 4,096 |

C12, C25 and C27 no longer denote physical continuation banks. Their earlier field meanings are contained in C11, C24 and C26 respectively. Higher central family numbers have no productions.

The central constructors through C29, excluding C23 and the new families, generate 19,970 products. The complete expansion is

```math
19,970+504+368+1,350+2,016+4,096=28,304.
```

The transport expansion is `B(875,80)`, giving 70,000 products. Therefore

```math
70,000+28,304=98,304.
```

Every generated product has its own P and V. The last V occupies physical ordinal 196,607.

For each production apply the following selection order once.

1. A specifically named tag or selected union in this specification controls.
2. A named original in [Logical record register](catalogue.md#logical-record-register) amended typed dictionary uses that tag.
3. A required original collection uses its named typed table, registered specific collection, or tag 155 in that order.
4. A named earlier product already established is referenced. A distinct required association uses tag 153.
5. A named factual observation with no more specific tag uses tag 153.
6. An unavailable earlier mandatory original selects the applicable specific adverse form. Where no specific adverse form exists, retain the actual failure as tag 153, withhold the positive product and prohibit its dependent positive use.

No unspecified tag alternative is available.

The following specialisations complete the selection.

- C0–C10 retain the specific principal numbers of [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders). C0 subjects 0, 1, 4, 5, 8, 11 and 16 select 151, 95, 96, 100, 2, 3 and 5 respectively. C0 subject 21 selects genuine cancellation 84 when it occurs.
- C1 subjects 21–31 select 98, 98, 98, 59, 95, 59, 105, 102, 4, 133, 105.
- C2 subjects 0–7 select 102. Subjects 8–31 select the applicable provenance and release relationship, with the particular projection in facet 3.
- C3 subjects 0, 3, 4, 5–26, 28, 29 and 30 per capture select 111, 98, 98, 69, 113, 7 and 103. For each check facets 0, 2 and 6 retain the original expected input, actual observed input and independent verification separately.
- C4's source opening and kind-10 contribution rules are in [Original suppliers and success boundary](original-inventory.md#original-suppliers-and-success-boundary).
- C5 field 9 selects 135. C6 uses [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) exact failure support fields and printed sixteen trace subjects.
- C8 follows the twenty-field actor dictionary, including 15, 95, 105, 16 or 104, 98, 98, 57 and 99 for its first eight products. Its actual process and endpoint originals use 77, the peer association uses 119, independent live authority uses 109 and custody uses 103.
- C9 subjects 0–47 correspond one-to-one to [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) numbered references 1–48. Apply the presence conditions there and the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) for the target tags and associations. Subjects 48–52 are the five logical transfer originals. Subjects 53–63 are the separately selected session and assignment permissions, material root, data-only authority, object directory, activation constraint, M, K, I, control-vector closure and release conditions.
- C10 uses 136, 137, 137, 138. A zero-entry schedule has opening and closure only.
- C11 uses [Targets and boundary observations](native-lifecycle.md#targets-and-boundary-observations) descriptor, authority, target, boundary directory, eight triples and four adverse fields. Each genuine independent live verification selects 78.
- C13 and C15 use tag 77 at each complete object facet 5. An actual installation or effect follows the earlier independently observed object acquisition.
- C14 actual operations and effects select 79 with the matching native variant in the [logical record register](catalogue.md#logical-record-register). Apply the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) for effects and delayed assessments.
- C16 uses the [account subjects and principals](scanner-accounts.md#attribution-verification-and-numerical-eligibility) with the [predecessor rules](scanner-accounts.md#predecessors-terminals-and-traversal).
- C17–C19 retain the 192 ordered subjects below with the specific [principal substitutions](control-and-recovery.md#specialised-controls-recovery-and-continuation). Actual eligibility changes, cancellation and exposure use 53, 84 and 128 respectively.
- C20 uses the [settlement sides](settlement.md#separate-physical-settlement) and C21 the [semantic populations](settlement.md#fields-tables-and-semantic-incidence).
- C22 retains [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) actual original right and [Attribution, verification and numerical eligibility](scanner-accounts.md#attribution-verification-and-numerical-eligibility) claims and gaps.
- C23 uses the [independent event dictionary](control-and-recovery.md#independent-inventory-and-events) and [control and recovery fields](control-and-recovery.md#controls-contingency-and-exposure).
- C24's recovery principal is 90. An actual retained lock is 91.
- C26 uses the [sixteen intervention relationships](judgement-and-publication.md#evaluation-intervention-and-recovery) adapted to the observed subject. Use the [continuing group order](control-and-recovery.md#continuing-protection-and-custody) and [control and recovery fields](control-and-recovery.md#controls-contingency-and-exposure) for direct auxiliaries and failed ingress.
- C28 follows the [later episode, receipt and comparator orders](delivery.md#later-observation-and-original-receipt-histories) with the separate [additional source constructor](delivery.md#additional-extent-sources). C29 uses the [object, holder and effect orders](native-lifecycle.md#object-holder-and-effect-orders), [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) and [failed acquisition order](delivery.md#later-observation-and-original-receipt-histories).

The family is the listed C number, with transport family 64. The subject class is `family+1`. The semantic ordinal is the generated local group ordinal, including the preceding constructor-group counts within that family. The facet is zero-based and includes the P/V distinction in the template digest.

Apply the [permitted body alternatives](#permitted-body-alternatives) and their canonical maxima, including the specific list and extent limits. Raw maximum is 2,008 for P and zero for V. Use the named external rules there, including rule 10 for predeclared alternatives, with the [exclusive external regions](#external-regions-and-exact-subdivisions). Earlier references have no extra backing entitlement.

Lifetimes are:

1. Ordinary immutable evidence through independent end-of-reliance disposal.
2. Continuing authority, publication, consumer and external custody.
3. Recovery and independent control through final settlement.
4. Permanent affected quarantine where indispensable evidence or authority is lost.

Use the [specific lifetime assignments](#permitted-body-alternatives), including lifetime 3 for independent controls and pooled positions spanning lifetimes. A surviving unresolved duty extends actual retention to 4 without changing the earlier row.

Use this bounded supporting-original convention for a named subject.

| Field | Independently indexed original |
| --- | --- |
| 0 | Actual original subject, raw input or earlier typed opening |
| 1 | Applicable issuer authority |
| 2 | Original custody or original-object relationship |
| 3 | Ordered earlier dependency collection |
| 4 | Actual substantive observation |
| 5 | Independent verification observation |
| 6 | Principal typed product |
| 7 | Actual issue or separately established non-issue |
| 8 | Direct receipt or actual recipient observation |
| 9 | Applicability and validity observation |
| 10 | Actual independent check of continuing authority |
| 11 | Supplemental membership or discrepancy collection |
| 12 | Actual closure or adverse termination |
| 13 | Actual remaining rights |
| 14 | Actual resource or exposure relationship |
| 15 | Independent subsequent recheck |

Use only genuinely reached roles. Where one named subject is itself a single independent observation, its principal location is field 6. Its earlier supporting references point to their separately allocated original positions. A reference to an existing genuine original does not require duplication into the unused fields of the new group.

Use the responsible issuer named for the subject. Apply the [role bindings](protocol.md#producers-responsibilities-and-direct-observations) and [issuer and verifier rules](catalogue.md#actual-issuer-authority-verifier-and-phase) independently to verification, receipt, closure and recheck. The reporting actor cannot establish its own independent verification.

A subject requiring two distinct originals for a single such field must use a separately named subordinate group, an expressly permitted typed embedded collection or an earlier selected individual location. Unallocated surplus requirements are adverse. The sixteen-slot convention cannot merge distinct independently required acts.

Every central indexed location has its own exclusive 4,096-byte supplementary extent. The independently indexed original is inline where it fits. A wider logical body uses its own backing. Embedded members have their own selected physical extents and do not thereby become independently indexed actors.

| Family | Subject ranges | Originals and responsible issuers |
| --- | --- | --- |
| C0 | 0–7 | Earlier protection, capacity owner, independent recovery, exclusion, initial clock, backing, namespace and generation. Earlier independent owners |
| C0 | 8–15 | Operation, principal/caller, original authority, attempt, installation applicability, independent deadlines, reserved operation and attempt rights. Operation and attempt owners |
| C0 | 16–23 | Decision reservation, evaluation, judgement and publication rights, consumer exclusion, cancellation, supersession and custody authorities. Independent reservation owners |
| C0 | 24–31 | Intake declaration, actual acquired request, verifier prerequisites, independently observed effects, adverse admission rule, prior protection audit, early refusal and initial retention. Intake and recovery owners |

For C3 reserve subjects 0–31 for the candidate and 32–63 for the trusted source.

Within each capture:

- 0 original source opening.
- 1 initial capture authority.
- 2 actual capture and index relationship.
- 3 membership descriptor.
- 4 acquisition-observation descriptor.
- 5–26 the 22 ordered checks from [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies).
- 27 completed membership observation.
- 28 actual source terminal.
- 29 accepted source-generation wrapper.
- 30 independent custody continuation.
- 31 independent recheck.

| Family | Subjects | Original relationships |
| --- | --- | --- |
| C7 | Subjects 0–11 | Binding, invocation, planner authority, Q, genuine pre-identity body, issued planner original, direct receipt, checked selection, protected policy, discovery, impact and resolved work |
| C7 | 12–15 | Four actual submitted channel roots in [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels) order |
| C7 | 16–31 | Actual delivery associations, independent producer and host relationships, entitlements, eligibility, container and channel checks, original findings and coverage observations |
| C7 | 32–47 | Empty task, support and ordinary obligation collections, independently selected scanner requirement, submission observations and applicable generic recognition |

For C5 each of the 64 construction occurrences has this specific sixteen-field order.

| Field | Original |
| --- | --- |
| 0 | Actual opening |
| 1 | Earlier opening authority |
| 2 | Ordered predecessors |
| 3 | Original subject |
| 4 | Actual acquired directory |
| 5 | Acquired raw original or verified import |
| 6 | Independently established prefix |
| 7 | Verified absence, where applicable |
| 8 | Actual completion or interruption |
| 9 | Original failure, where applicable |
| 10 | Actual continuing custody |
| 11 | Closed occurrence |
| 12 | Trace membership association |
| 13 | Independent verification |
| 14 | Residual authority or prevention |
| 15 | Recheck |

For C1 use the ten [families](README.md#exact-specification-and-approval) followed by the eleven [interpretation names](README.md#descriptor-compatibility-and-approval). The final eleven subjects are source register, extent selection, precedence, prospective descriptor, genuine approval, approved descriptor, compatibility, release relationship, contract set, selected storage and reader selection.

C2's 32 selected supplier subjects are:

| Ordinals | Original subjects |
| --- | --- |
| 0–1 | Scanner executable and scanner configuration |
| 2–7 | Bundled coordinator, independent verifier, `ci-prepare`, `ci-exec`, `ci-recover`, `ci-guest` |
| 8–15 | Release inventory, signature and authority, signed source revision, target inventory, independently established source correspondence, installation inventory, effective installed-set verification and current release status |
| 16–23 | Distribution crun, system manager, host loader, host library closure, kernel and configuration, policy attachments, execution configuration and effective profile |
| 24–31 | Tool origin and catalogue, member inventory, writer-domain evidence, approved runtime closure, transitive build-input inventory, licence and notices inventory, independently established provenance and withdrawal status |

The actual earlier material and original-byte backing are in Y0.

C3 retains the 32 per-capture relationships of [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders), including all 22 [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) checks. For capture `a∈{0,1}` and relationship `i`, use G ordinal `32a+i`.

For construction ordinal `i`, reserve its additional eight-position group starting at `C6:8i`.

| Local offset | Original |
| --- | --- |
| 0 | Attempted operation |
| 1 | Independently selected original basis |
| 2 | Actual crossing, refusal or other supporting observation |
| 3 | Effective clock relationship |
| 4 | Discovery clock relationship |
| 5 | Applicable earlier expenditure |
| 6 | Independent assessment |
| 7 | Subsequent adverse custody or recovery |

The opening remains at C5 field 0. The failure body is C5 field 9, tag 135. Its four earlier operands are genuine opening, attempted operation, basis and supporting observation.

C6 positions 512–767 identify up to 256 distinct earlier partial members.

The final constructor of C6 supplies sixteen G groups in this order.

1. Construction commissioning directory.
2. Trace membership.
3. Applicability directory.
4. Stage vector.
5. Acquired-member directory.
6. Completed occurrence directory.
7. Final trace assessment.
8. Selection association.
9. First-failure observation.
10. Cut.
11. Outstanding openings.
12. Prefix.
13. Continuation.
14. Final partial directory.
15. Failure-envelope construction and issuance.
16. Subsequent direct-selection or retained failure disposition.

Retain [Physical first failure and deadline crossing](identity-and-selection.md#physical-first-failure-and-deadline-crossing) 88-byte failure body, [Original openings, continuation and closure](identity-and-selection.md#original-openings-continuation-and-closure) 192-byte PFV2 and its encoding precedence.

The two independently retained physical partial directories each occupy up to

```math
4+256(33)=8,452.
```

Their placement is Y4 subdivision 8, offsets `[0,8452)` and `[8452,16904)`.

The logical member replaces its two four-byte references with independently verified logical identities, giving 89 bytes. The maximum logical traversal is

```math
4+256(89)=22,788.
```

Use independent streaming traversal. The separate 32 MiB planner working allocation funds this traversal and the bounded encoder, subject to the simultaneous work limit.

A subsequent acquisition enters the continuation and final directory. It cannot amend the cut. A later failure while constructing PFV2 does not recursively issue another failure envelope.

The [published planning encoder](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/plan-digest.ts#L6-L74) remains the authority for its existing structural and cumulative limits.

- C0 inherits [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) C0, subjects 0–31. Subjects 0,1,4,5,8,11,16,21 and 25 select respectively 151,95,96,100,2,3,5,84 and 59 where the original cancellation exists. Subject 21 otherwise retains its independently established cancellation authority and absence basis.
- C1 uses [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) ten families, eleven interpretations and eleven final subjects. Subjects 21–31 select respectively 98,98,98,59,95,59,105,102,4,133,105. The core and approved descriptor have separate original extents. The approval and register imports are those of [Directory and ledger originals](catalogue.md#directory-and-ledger-originals).
- C2 subjects use [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) ordered 32-item dictionary. Facets 1,2,4 are respectively the authority import, actual original and custody where newly established. Subjects 0–7 select the actual release-dependency product 102 at facet 5. Subjects 8–31 use [Directory and ledger originals](catalogue.md#directory-and-ledger-originals) projection at facet 3 and the corresponding verified release/provenance relationship at facet 5.
- C3 inherits the exact 32-subject source dictionary of [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) per capture. Subjects 0,3,4,5–26,28,29,30 respectively select 111,98,98,69,113,7,103. The actual source checks retain their distinct original expected, observed and verification facts.

- C5 uses [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) construction fields in their exact sixteen-field order. Field 9 is 135. Fields 2,4,12 use the applicable ordered collection, with field 5 retaining the actual acquired original or verified import. The commissioning, opening and closure identities remain [Original openings, continuation and closure](identity-and-selection.md#original-openings-continuation-and-closure).

- C7 subjects 0–15 use [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) C7. Subjects 1,3,4,5,6,7,11–15 select 39,40,59,41,72,23,71,98,98,98,98. Subjects 16–31 are four successive channel groups in [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels) order, each containing actual delivery association, independent provenance, historical entitlement and applicable channel verification. Subjects 32–47 are respectively task collection, support collection, ordinary obligation collection, independent scanner expectation association, original coverage, settings, ordinary eligibility, container validity, four actual submission observations, and four independent channel recognition observations.

- C9 subjects 0–47 are the 48 [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) references in their original order. Use the target tags in the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects). The local principal is the assignment-specific association when its target already exists. Subjects 48–52 bind the five [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases) LT originals, in the field dictionary order. Subjects 53–63 are session permission, assignment permission, material root, data-only scanner authority, original-object directory, activation constraint, M, K, I, control-vector closure and release conditions.

**C17–C19. Ordered subject dictionaries**

Each row supplies sixteen successive subjects. Parentheses give the principal tag. An unnumbered entry uses its separately observed 153 relationship. An ordinary collection uses tag 98. A named checkpoint uses 108 unless specifically amended.

| Family and start | Sixteen subjects in order |
| --- | --- |
| C17:0 | Workload, descendants, creator, admission closure, pending requests, creation rights, leaf empty, leaf removal, leaf retirement (82), external copies, mappings, queued holders, retained writers, teardown, independent retirement check, remaining leaf rights |
| C17:16 | Material, private material disposition, shared material disposition, session admission closure, execution terminal, recovery terminal, manager requests, manager disposition, controller custody, service teardown, endpoint closure, session empty, parent removal, enclosing retirement (82), continuing recovery, retirement collection |
| C17:32 | Initial capacity, active charges, original backing, retained evidence, released amount, disputed amount, queued creation, external rights, surviving holders, disposal proof, recovery headroom, outstanding obligations, harmless custody, actual capacity settlement (83), independent capacity check, residual collection |
| C17:48 | Eight correction-right closures in selected order, producer closure collection, outstanding submission powers, correction collection, original settlement basis, reconstruction basis, closure scope, independently established first-stop absence or its adverse relationship, final obligation collection |
| C18:0 | Four channel associations, ordinary entitlement, scanner entitlement, support assessment, integrity assessment, original basis (121), evaluation placement, evaluation checkpoint (108), lock (88), actual evaluation observation, call (25), consumption (105), issued original (59) |
| C18:16 | Aggregate issue (130), recognition (72), result (26), original settlement association, covered boundary, original obligations, supplied claim, supplied claim verification, seal placement, seal checkpoint (108), reconstructed settlement association, original assessment (32), reconstructed assessment (32), comparison, differences collection, affected-subject collection |
| C18:32 | Effective basis, original coverage, effective coverage, historical integrity, materiality, reconciliation (89), continuing authority, retirement association, capacity association, exposure association, outstanding duties, final placement, final checkpoint (108), closure (35), ordinary decision construction, independent retained image |
| C18:48 | Decision verification, mandatory-component assessment, whole-decision assessment, actual judgement observation, judgement (36), consumption (105), commitment placement, commitment checkpoint (125), retained judgement access, continuity, custody, independent verification, lock disposition, recovery association, remaining authority, retained settlement |
| C19:0 | Template (92), initial authority, reservation, publication eligibility, current authority, original product (126), issue observation (130), publication issue (37), product recognition, actual consumption, transport association, delivery (50), authentication (51), gate terminal (52), enclosing terminal (52), current eligibility |
| C19:16 | Consumer, exact operation, target, recipient, approval, applicability, custody, unspent right, grant (127), veto authority, veto observation, earliest irreversible use, actual exercise (38), acknowledgement, closure, surviving rights |
| C19:32 | Original custody, sender custody, receiver custody, publication expiry, grant expiry, policy change, withdrawal, supersession, cancellation, exposure, observed reliance, historical reassessment, effective eligibility, independent disclosure authority, retained use history, outstanding exposure |
| C19:48 | Eight continuing-observation associations in the [continuing-use order](analytical-reference.md#conditional-construction-and-causal-order), original terminal order, continuing scope, continuing backing, residual veto, remaining consumer rights, closure verification, independent exclusion, final continuing inventory |

Numerical subjects in these dictionaries are the group ordinal, not the physical group base.

Use 53 for issued eligibility change, 84 for actual cancellation and 128 for actual exposure. Use a scoped 153 relationship to establish absence independently. Do not manufacture an act to fill a position.

For C18, the supplied claim is the actual earlier claim. The two tag-32 products follow `P_seal` and its checkpoint. The supplied and reconstructed membership roots in C21 have distinct issuance and are associated through the relevant C18 fields.

The commitment checkpoint follows the genuine judgement and independent consumption.

C30's first two constructors and C31 have their own rules below. C30's final G(32) has this ordered dictionary.

| Ordinals | Ordered subjects |
| --- | --- |
| 0–7 | Selected limits 61, constraint list 98, route templates 98, correction policy 98, producer-constraints identity, publication constraints, Profile **1**, invocation intent **6** |
| 8–15 | Caller, operation approval, principal, candidate authority, trusted-source authority, host restriction, scanner-policy selector, registry release association |
| 16–23 | Independent admission capacity, evaluation right, judgement right, publication right, terminal constraints, grant constraints, exercise exclusion, emergency authority |
| 24–31 | Original table-parent directory, read authority, observation authority, independent backing, original-numbering authority, publication recipient, adverse acquisition policy, continuing-control policy |

The actual publication template remains C19 subject 0, tag 92. C30's publication constraints precede it. C30 does not issue another template.

C31's eight ordered fields for each binding are principal origin, authority original, generation, permitted role, endpoint prerequisite, permitted delivery relationship, independent verification authority and pre-activation custody.

These distinguish the earlier actor constraints from the actual subsequent activation. They are available without a future route instance or completed session.

## Record registry and masks

Determine each subject’s phase from the [physical phase register](catalogue.md#actual-issuer-authority-verifier-and-phase) and apply the [ticket conditions](protocol.md#phase-ownership).

An earlier scope, authority or backing uses the phase in which it was actually established. A later verification inherits the phase of that verification. A transport route uses the actual authorised source-subject phase.

Unauthorised phase progression cannot produce a valid ticket.

For each physical position generate the following 32-byte row prefix.

`p:u32, q:u32, family:u16, group:u16, facet:u16, schema:u16, issuerRule:u16, authorityRule:u16, verifierRule:u16, phaseRule:u16, canonicalMaximum:u16, rawMaximum:u16, externalRule:u16, lifetime:u16`.

The final 32 bytes are the template digest. The schema for V is 154. For P it identifies the uniquely selected product body or the ordered alternatives at that production.

### Generation domain

Use precisely the [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) family and constructor expansion. It remains 70,000 transport products and 28,304 central products per population, with two physical positions per product.

The immutable inputs are the complete approved family and interpretation selections, governing interpretation-rule original, construction values and this fixed expansion. No actual operation identity, ledger, later subject, actual role exercise, discovery order, achieved supporting value, settlement result or Profile is a registry input.

Let `W` be

```text
H("d10-rules",
  u16(10) || orderedFamilyEntries ||
  u16(11) || orderedInterpretationEntries ||
  u8(1) || u8(2) ||
  interpretationRuleD)
```

An entry is `Text[32](registeredName),u16(revision),D`, with its [Sources, extents and rule precedence](README.md#sources-extents-and-rule-precedence) specification identity.

Number constructors within each family starting at zero. Number their groups consecutively across constructors as the catalogue requires. Denote the family, constructor, constructor-local group and facet by $f,c,i,k$, the family-local cumulative group by $g$, and the product by $q$.

For transport, $f=64,c=0,g=i=j,k=s-1$.

The subject class is $f+1$. The indexed header's semantic ordinal is $g$. The body or relationship identifies the complete actual subject. All selected group ordinals fit `u16`.

### Closed rule dictionary

The following constructor codes are selected once.

| Code | Constructor |
| --- | --- |
| 1 | A |
| 2 | B with its explicitly named order |
| 3 | G |
| 4 | F |
| 5 | O |
| 6 | H |
| 7 | U |
| 8 | Transport |
| 9 | C32 original |
| 10 | C33 collection |
| 11 | Terminal physical verification |

For a U constructor, local fields 0–15 have ordinary scope and 16–31 have corresponding adverse scope. The latter cannot retrospectively replace the former.

Define the dictionary key

```text
J = f:u16 || c:u16 || i:u16 || g:u16 || k:u16 ||
    constructorCode:u8 || side:u8
```

Here `side=0` for P and `1` for V.

For V use code 11 with the same underlying $f,c,i,g,k$. Its paired P key is obtained by restoring the actual constructor code and side zero.

Define

```text
dictionaryD = H("d10-dictionary", W || J)
```

This is a selector into the following **one** approved dictionary. It is not a second list of placements.

Use these fixed numerical rules.

| Rule | Ordinary P | C32 | C33 | V |
| --- | --- | --- | --- | --- |
| Schema | $256+f$ | 3200 | 3300 | 154 |
| Issuer | $512+f$ | 3201 | 3301 | 4001 |
| Authority | $768+f$ | 3202 | 3302 | 4002 |
| Verifier | $1024+f$ | 3203 | 3303 | 4003 |
| Phase | $1280+f$ | 3204 | 3304 | 4004 |
| Applicability | $1536+f$ | 3205 | 3305 | 4005 |
| Dependency | $1792+f$ | 3206 | 3306 | 4006 |
| Backing | $2048+f$ | 3207 | 3307 | 4007 |
| Continuation | $2304+f$ | 3208 | 3308 | 4008 |
| Variant | $2560+f$ | 3209 | 3309 | 4009 |

These are instructions selected by the earlier dictionary. They are distinct from actual acting-binding numbers.

The schema identifies a coordinate-dependent tagged union. The selected coordinate, tag and body discriminator identify exactly one decoding production.

### Permitted body alternatives

The following order determines the earlier union.

1. Use the expressly named tag or ordered list in [Exclusive first owners](catalogue.md#exclusive-first-owners) for the coordinate.
2. For an unchanged coordinate use the expressly named principal or specialised body in the [subject dictionaries](catalogue.md#expansion-physical-addressing-and-retained-field-orders). For an unnumbered supporting observation without a more specific tag, use [153](#logical-record-register). Tag 134 is retired.
3. For an ordinary G use the general facet rule in [Exclusive first owners](catalogue.md#exclusive-first-owners) subject to those substitutions.
4. An expressly named typed table uses its registered table body. An expressly named specific list, span or other original keeps its specific tag.
5. An original association to an already owned product uses 153.
6. Append 153 as the failure, absence, inapplicability or dispute alternative where the coordinate has no applicable specific adverse form. The presence of this syntactic alternative never establishes an alternative affirmative route.
7. Deduplicate tag numbers and encode them in ascending numerical order. Distinct variants of one tag remain differentiated by the coordinate, the registered variant rule and its body discriminator.

No arbitrary acquisition tag is permitted at a general supporting position.

Special unions are fixed as follows.

| Purpose | Ordered eligible tag set before applicable adverse 153 |
| --- | --- |
| Original acquisition | 59, 77, 101, 102 according to the field's original type |
| Original authority | 95 or live authority 109 as specified |
| Original custody | 103 |
| Original verification | 105 or the specifically required 78 |
| Native observation | 79 |
| Native registered original | 107 or an earlier typed source association |
| Actual issue | 130 |
| Ordered collection | 98 or the specifically registered tag |
| Ordinary table opening | 156 |
| C32 | 59, 77, 79, 95, 96, 100, 101, 102, 103, 104, 105, 107, 109, 110, 119, 128, 130, 152, 153 |
| C33 | 155 |
| V | 154 |

Number the C32 classes in the order of the supplementary original dictionary, starting at one. The class is part of the registered relationship.

A typed principal whose positive original has already been issued in its designated owner position admits the reference-only association variant. It cannot issue the original a second time.

A reserved position with no reached subject is inactive. It has its complete earlier row and template, zero unclaimed physical content, no R and no issuance. An independently required finding of non-applicability is a reached factual product. Inactivity alone cannot supply that finding.

### Maximum and backing rules

For each fixed body use its exact selected length. The maximum for a union is the largest permitted body length. Use 4,096 for registered variable bodies without a smaller specific bound.

The following selected maxima take precedence over the generic variable bound.

| Body | Maximum bytes |
| --- | --- |
| Ordinary table descriptor | 152 |
| Extent subtype 8001 | 812 |
| Release list 86 | 354 |
| Release collection 122 | 67 |
| Witness span 123 | 62 |
| Correspondence 124 | 109 |
| Publication product 126 | 512 |
| Storage disposition 131 | 59 |
| Allocation 133 | 174 |
| Construction failure 135 | 88 |
| Schedule 136, 137, 138 | 64, 4,096, 44 |
| Adverse delivery 139 | 64 |
| Adverse comparison 140 | 128 |
| Adverse correspondence 141 | 68 |
| Adjudication 142 | 108 |
| Association 143 | 120 |
| Membership 144 | 3,072 |
| Semantic descriptor 145 | 168 |
| Semantic root 146 | 164 |
| Extent observation 147 | 52 |
| Later episode 148 | 64 |
| Control mirror 150 | 84 |
| Supplier directory 151 | 82 |
| Unmatched original 152 | 96 |
| 153–157 | [Logical record register](catalogue.md#logical-record-register) |

A 153-only position has maximum 252. A 155-only position has maximum 328. A position admitting a 138-byte opening and a separate adverse 153 alternative has maximum 252. Its positive opening remains exactly 138.

The raw maxima remain 2,008 for P and zero for V.

Use external rule zero and no new external entitlement for V, C33, C32 and a supporting reference to an earlier original. For direct original owners select the exclusive [External regions and exact subdivisions](catalogue.md#external-regions-and-exact-subdivisions) region.

| Rule | Original ownership |
| --- | --- |
| 1 | C2 supplier material and projections, Y0 |
| 2 | C3 original capture and C4 source material, Y1 |
| 3 | C14 native observation originals, Y2 |
| 4 | C4 witness span, Y3 |
| 5 | Named Y4 specialised originals and directories |
| 6 | C1 normative source selection, Y5 |
| 7 | C21 semantic populations and their designated contrary originals, Y6 |
| 8 | Registry, settlement, selected intake and bootstrap owners, Y7 |
| 9 | Transport and the applicable direct C26 originals, X |
| 10 | Predeclared alternatives of two or more of the preceding rules |

Rule 10's exact permitted set is the union arising from the expressly named owner alternatives at that coordinate. Encode it as bits 0–8 for rules 1–9. A reference to an earlier external original has no new backing bit.

For multiple Y4 subtypes, use the [large-product](#y4--large-products) subdivision and fixed slot order. The listed owning products take the original in their order of occurrence within their respective named subdivision. A subordinate item shares only its correctly bounded original directory. It obtains no separate unpriced slot.

C32 additional originals have their local bounded raw and canonical extents. An original requiring independent additional X or Y backing must have its specified earlier external owner. C32 cannot assign itself external storage.

Use the [lifetime numbers](#expansion-physical-addressing-and-retained-field-orders). Select 3 for independent-control and C24 recovery products, 2 for C19, C26 and publication, reliance or continuing-custody positions, and 1 otherwise. A pooled position capable of serving different lifetimes selects 3 in its row and retains the later of all applicable actual duties. An unresolved duty changes the actual disposal permission to 4. No earlier row is rewritten.

### Actual issuer, authority, verifier and phase

Use the [46 binding numbers](protocol.md#producers-responsibilities-and-direct-observations).

For transport roles the following mapping is fixed.

| Symbol | Binding |
| --- | --- |
| T, P, E, R, G, M | 33, 34, 36, 40, 41, 7 |
| Controlled creator, create, runtime start | 37, 38, 39 |
| Worker, host, gate, consumer | 43, 44, 23, 25 |
| Central worker and host issuers | 12, 13 |
| Publisher, disposal, capacity | 24, 46, 17 |

The actual child is 42. Its observation does not turn the guest into the child's issuer.

For a binding $b$, the actual authority for its act is the earlier established authority for that binding and exact subject. When the named original is a grant, its grant issuer governs it. The permitted role cannot substitute for the actual issuer.

Select the following default principal issuers by subject. The more specific actual role in the specialised dictionaries below takes precedence.

| Family | Selected issuer |
| --- | --- |
| C0 | G0,2–4,6–7,20–24,26–31 use 18, G1 and G5 use 17, G8–10 and G14 use 1, G11–13 and G15 use 3, G16–19 use 4, G25 uses 2 |
| C1 | 5, with release G28 by 6 |
| C2 | 16 for operational acquisition, 6 for the original release relationship |
| C3 | 9 |
| C4 | 9 for source and acquisition, 11 for inventory, expectation and scope, 44 for actual consumption and witness verification |
| C5–6 | 14, with independent acquisition and trace checks by 10 |
| C7 | 14 for selection, 23 for recognition, genuine channel issuer for each channel |
| C8 | $i+1$ for the binding's actual acts, 5 for the earlier constraint |
| C9–10 | 33 for assignment, original material supplier for LT, 36 for execution and capture, 40 for recovery |
| C11 | Specific predicate owner below |
| C13–15 | Actual acquiring actor for acquisition, named custodian for custody, 44 for independently established native observation, 46 for disposal |
| C16 | 36 for native capture, 43 for interpretation, 12 for central worker, 44 for host observation, 13 for central host, 21 for reconciliation |
| C17 | 40 for retirement, 17 for capacity, 22 for continuing custody |
| C18 | 23 for gate acts, 21 for reconstruction, 18 for independent consumption and prevention |
| C19 | 24 for publication, 25–32 for their named actual roles |
| C20–21 | 23 for original, 21 for reconstruction |
| C22 | The selected correction issuer or actual independent observing authority |
| C23 | 18 |
| C24 | 40 |
| C26 | The separately identified continuing observer, 22 for subsequent custody |
| C28–29 | The corresponding original actor or independent observation role of [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories) |
| C30 | 18 for protection, 5 for compatibility, 1 for operation and intent, 4 for decision rights, 11 for scanner control, 24 for publication constraints |
| C31 | 5 for constraints, actual original verifier for its prerequisite |
| C32–33 | Inherit the registered parent-field issuer rule, subject to the supplementary-original rule |

For C11 use the following predicate owners in class order. Class 1 uses 6 for release and 18 for admission and continuing eligibility. Class 2 uses 16 for provenance and 45 for actual material. Classes 3–5 use 36, with original input authority 9 and actual independently observed held object 44. Class 6 uses 8. Class 7 uses 36 for capture, 43 for parser, 12 and 13 for the two entitlements. Class 8 uses 40. Class 9 uses 17 for capacity and 46 for actual disposal. Class 10 uses 14 for the applicable support determination.

For general G supporting facets in numerical order use the named scope owner, authority issuer, actual acquisition observer, original collection issuer, custodian, principal, independent substantive checker and disposition owner.

A substantive check's issuer is the first independent binding in the following ordered selection for the checked original.

| Subject | First independent binding |
| --- | --- |
| Capacity, protection, independent control, recovery | 21 |
| Acquisition, release, selection, source, inventory | 10 |
| Activation, registration, endpoint | 35 |
| Execution, native witness | 44 |
| Material, correspondence and custody | 45 |
| Termination, disposal and continuing release | 46 |
| Receipt or delivery | 20 |
| Settlement, correction, interpretation and comparison | 21 |
| Gate, publication, grant and actuation | 18 |

For a verifier selection take that first binding, then 18, then 21, then 10, removing subsequent repetitions and excluding the actual issuer and every actor whose own independent assertion is being verified. Select the first remaining binding **by number in that sequence**. Failure to demonstrate its competence, actual prior authority, original access or independence defeats the affirmative product. The existence of another competent alternative does not permit substitution.

In particular, a capacity original by 17 uses 21. An independent-control original by 18 uses 21. A substantive acquisition check by 10 cannot verify itself.

For V apply this same selection to P, excluding P's substantive checking actor where P itself embodies that check. V's authority is the selected verifier's earlier authority. The verifier-rule number in the row identifies terminal verification, 4003. Actual V retains its selected verifier binding. The terminal independently committed protection attests the receipt's placement without generating another V.

For actual phases use the following rule.

1. The earlier original retains its own authentic phase.
2. A subsequently issued association, observation or assessment has the subject-specific phase of the event being established by that issuance.
3. Earlier scope, authority, custody and access retain the phase of their actual establishment.
4. An actual verification follows its verified subject and uses the phase of that verification.
5. An inactive coordinate has no actual phase.
6. A pool inherits the phase rule of the selected parent field. Recovery establishment uses phase 16 when it is a genuinely subsequent recovery event.

For a newly issued factual product use the code for its actual event. Protection 0, selection 1, operation admission 2, acquisition 3, scanner establishment 4, planning 5, activation 6, preparation 7, hold 8, release 9, retirement 10, evidence establishment or correction 11, evaluation 12, judgement 13, publication 14, reliance 15 or recovery 16.

An association made during recovery to an actual earlier release therefore has phase 16 and a separately resolved phase-9 occurrence. A transport uses the phase of its authenticated directed source subject. Phase 11 or 12 for a correction is determined by whether the evaluation boundary has actually intervened. An active class 78 uses 15 for continuing reliance and 16 for protective recovery.

### Stable relation and masks

Number fields one-based in the respective displayed dictionaries after the specialised substitutions. For the ordinary family use the original subject class and the facet $k+1$. For the adverse half of a U group retain the actual adverse facet.

For a supplementary occurrence use its originating parent's registered field, class and multiplicity ordinal. For a control use its original independent right ordinal and transition discriminator.

Form

```text
registeredRelationD =
 H("d10-relation",
   W || originFamily:u16 ||
   originConstructor:u16 ||
   originSubjectD ||
   originFacet:u16 ||
   orderedField:u16 ||
   purpose:u16 ||
   multiplicity:u16)
```

`purpose` is zero for an ordinary directly owned product, C32 class 1–10 for supplementary originals, 11 for a collection, 12 for a control grant and 13 for its transition. The recognised origin is the substantive declaration before any pooled placement.

An original observed through two later associations has the same original relation. Each separately issued association has its own registered relation and issuance.

In a tag-153 body use occurrence role 1–8 in [Storage, membership and binding](catalogue.md#storage-membership-and-binding) order. Apply the following one-of-eight variant order, first applicable.

1. Actual newly supplied fact.
2. Verified import of an earlier external original.
3. Newly issued association to a separately existing original.
4. Independently established absence.
5. Independently established inapplicability.
6. Actual adverse observation.
7. Substantively disputed observation.
8. Subsequent continuing assessment.

For disjoint selection, apply 8, 7, 6, 5, 4, 2, 3, 1 in priority order. Preserve the underlying fact and simultaneous adverse states.

The value alternatives are [Logical record register](catalogue.md#logical-record-register) ordered values. Use 7 for actual retained raw, 6 for an ordered collection, 8 for a specifically typed earlier product, 5 for an original identity without a separately typed product, 4 for boolean, 3 for signed and 2 for unsigned scalar. Otherwise use 1. A field with several independently required values uses its declared earlier typed original or ordered directory. It cannot select a single convenient scalar.

Use the active flags exactly when their corresponding fields are present and independently established. Zero all inactive quantities.

The body-dependency masks are determined by the following complete rule.

* Start with `01`.
* Add `02` for a named authority, permission, validity, custody, original access, clock, expiry, independent backing or applicable right.
* Add `04` exactly when an independently established favourable assessment of that particular relationship contributes to the asserted processing, correspondence, exercise, settlement or disposal credit.
* An unsupported assertion, adverse fact, discrepancy or purely historical relationship cannot receive bit `04`.
* For an extent collection use [Extent and progress encoding](delivery.md#extent-and-progress-encoding) five occurrences and their selected meanings. For a tag-155 internal node retain occurrence and the necessary directory-correspondence dependency. At the leaf apply the original element's registered mask.
* For V use occurrence for P, authority for its own authority, access and clock, and favourable correspondence credit only after the applicable ten checks succeed.

A disputed relationship retains its occurrence even where the credit bit is absent. No mask changes the underlying indispensable conditions.

### Exact row and template

Retain [Record registry and masks](catalogue.md#record-registry-and-masks) first 32 bytes in its exact order. Use the rule numbers above, the actual physical coordinate, the earlier union maximum and the reserved external and lifetime rule.

The following is the complete template preimage.

```text
u16(4)
W
J
rowPrefix[32]
u16(f+1)
u16(g)
u16(schemaRule)
u16(issuerRule)
u16(authorityRule)
u16(verifierRule)
u16(phaseRule)
u16(applicabilityRule)
u16(dependencyRule)
u16(backingRule)
u16(continuationRule)
u16(variantRule)
dictionaryD
u16(externalAlternativeMask)
u16(lifetime)
u16(tagCount)
tagCount × u16(allowedTag)
u16(ordinaryDependencyMaximum)
u16(exceptionalDependencyMaximum)
```

The ordinary maximum is 64. The exceptional maximum is 80 only for T65 and C28's later extent collection, zero otherwise.

For V the tag count is one and the sole tag is 154. Its external mask and raw maximum are zero.

Use

```text
H("d10-template", templatePreimage)
H("d10-templates", u32(196608) || orderedTemplateDs)
H("d10-registry", u32(196608) || ordered64ByteRows)
```

The complete registry remains 12,582,912 bytes.

No runtime predicate result, authority number selected by a later observation, or later actual tag is inserted into this preimage.

**Indistinguishable-prefix check.** Consider two releases with identical approved interpretation, construction, bootstrap selection and earlier rule inputs.

In one lawful continuation the first supplementary original is a source-custody 103. In the other it is a new time relation 110. The C32 first row has schema 3200, rules 3201–3209, the same permitted alphabet, maximum, lifetime, dictionary identity and template in both. The first actual P differs by class, originating relationship, tag, actor and phase. The corresponding V differs in its actual verification.

The earlier registry and its verification original remain byte-identical.

The same argument applies to the first C33 list being an actor-admission directory in one history and a custody directory in the other, and to a C28 group being reserved but never reached. They are earlier approved contingent constructors.

### Earlier registry consequences

The register retains [Record registry and masks](catalogue.md#record-registry-and-masks) exact template, including its leading `u16(4)`. The revised interpretation is bound by `W`.

| Coordinate | Earlier P tag set | Maximum | Raw maximum | External rule | Ordinary / exceptional dependencies |
| --- | --- | --- | --- | --- | --- |
| Ordinary 98 list, including G5.3 | 98, 153 | 295 | 2,008 | 0 | 64 / 0 |
| Ordinary table descriptor with general adverse alternative | 98, 153 | 252 | 2,008 | Existing named owner | 64 / 0 |
| T65 and C28 receiver extent collection | 98, 153 | 812 | 2,008 | Existing named owner | 64 / 80 |
| C28 extent source | 59, 104, 105, 153 | 252 | 2,008 | 0 | 64 / 0 |
| C33 directory | 155 | 328 | 2,008 | 0 | 64 / 0 |
| Each V | 154 | 136 | 0 | 0 | 64 / 0 |

The ordinary 295-byte maximum is the structural list bound. G5.3's positive eleven-element obligation remains exact. A structurally decodable false population cannot become a correct parameter population through the larger structural bound.

Where another expressly selected alternative shares an originating coordinate, retain the construction union and take its maximum. No table or extent form is introduced at an ordinary-list-only coordinate.

The affected concrete row keys include the following.

- C30 G5.3 has $f=30,c=2,i=5,g=85,k=3$, constructor code 3, $q=90,261$, $p=180,522$. Its schema is 286, raw maximum 2,008, lifetime 2 and tag count two.
- C28 extent source $i,k$ has $f=28,c=2,g=32+i$, constructor code 2 and $q=88,178+16i+k$. Its schema is 284. Select lifetime 3 for the pooled continuing and recovery alternatives. Tag count is four.
- The corresponding V restores the same coordinates with constructor code 11, side 1 and the construction V rules.

All other rule numbers follow [Record registry and masks](catalogue.md#record-registry-and-masks). External alternative masks for these two P examples are zero. Their template preimages occupy respectively 148 and 152 bytes under [Record registry and masks](catalogue.md#record-registry-and-masks). The raw and canonical allocations remain separately bounded.

**Two continuations.** At the first C28 source coordinate one continuation requires an independent reported raw extent 59 followed by a separately issued measurement 105. Another requires a failed acquisition 104 and no measurement. A third never reaches that group.

All three start with the identical four-tag row, 252-byte maximum, earlier dictionary, template and registry. The first continuation consumes two source positions, the second one and the third zero. Their actual P, V, provenance, dependencies and acquired contents differ.

The registry remains 196,608 rows and 12,582,912 bytes. No second catalogue, future predicate or achieved tag enters its construction.

## Exclusive first owners

### Total constructor

Use the following forward construction. The unit of assignment is the required original issuance or independently required factual observation. A named reference is not itself another original.

For each requirement establish

```math
(\text{registered subject},\text{purpose},\text{necessary predecessor type},
\text{actual issuance or act},\text{multiplicity}).
```

Choose its owner by the following order.

1. Earlier independent control or original bootstrap evidence.
2. Specifically named transport, native, table, scanner, lifecycle, evaluation or publication original in this section.
3. Its dedicated principal in the retained subject dictionary.
4. Its explicitly specialised supporting facet.
5. The uniquely selected supplementary class for an independently required additional original.
6. The uniquely selected collection constructor for an independently required list.

The first applicable owner is exclusive. Subsequent uses resolve to it. A newly issued crosswalk, independent assessment, acknowledgement, continuing check, discovery or custody transition obtains its own original.

A matching immutable original is recognised using [Original identity and placement](catalogue.md#original-identity-and-placement) complete original key. Content equality, an equal declared subject or the same process name is insufficient.

For a normal G use these selected roles.

| Facet | Product |
| --- | --- |
| 0 | Original requirement or scope observation 105, subject to named opening substitutions |
| 1 | Earlier original authority 95, or 109 for an actual live validity assessment |
| 2 | Original acquisition 59 or an actual verified source association 153 |
| 3 | Earlier ordered dependency collection 98 |
| 4 | Actual new custody 103 where a new custody relationship is specified, otherwise independent current custody and access association 153 |
| 5 | The registered principal |
| 6 | Independently issued substantive verification 105, or the specifically selected observation |
| 7 | Independently observed disposition and surviving charge 153 |

For general F use [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) sixteen roles in order. The corresponding tag defaults are

```text
153, 95, 153, 98, 105, 105, principal, 130,
105, 105, 109, 98, 153, 99, 153, 105
```

Replace 130 by the genuine established non-issue observation where applicable. Replace a named custody or acquired object by its specific typed original. The principal is 153 unless specifically selected below.

A reserved G or F group is selected by actual applicability. The fields do not authorise invented acts.

For the stipulated useful supplier in [Conditional construction and causal order](analytical-reference.md#conditional-construction-and-causal-order), every selected G has separate real eight-role evidence, including its own disposition and independent checks. Its named reference facets are separately issued associations. This is an original-supplier assumption, not permission to count a bare reference as an issuance.

The initial five products use the specific bootstrap exception. Their later supporting associations concern already established imports. They cannot be their own prerequisites.

### Earlier population and operational openings

Use C0, C1, C2, C30 and C31 as follows.

| Required original | First owner |
| --- | --- |
| Prior protection and capacity | Independent earlier originals, directory 0–15 and corresponding control grants |
| Actual clock | C0 G4.5, tag 96 |
| Imported protection authority | C0 G1.5, tag 95 |
| Supplier directory | C0 G0.5, tag 151 |
| Approval original and authority | Earlier directory evidence, imported at C1 G25.5, tag 95 |
| Allocation registration | C1 G30.5, tag 133 |
| Direct, authority, custody and access directory crosswalk | C30 B(56,4), one tag 157 per entry and relation |
| C1 families and interpretations | G0–20 in descriptor order |
| Specification register, extents, precedence | C1 G21–23, tag 98 |
| Core and approved descriptor | C1 G24 and G26, tag 59 |
| Authentic compatibility observation | C1 G27, tag 105 |
| Release connection | C1 G28, tag 102 |
| Contract set | C1 G29, tag 4 |
| Reader selection | C1 G31, tag 105 |
| Actual 32 supplier originals | C2 G0–31 in [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) order |
| Operational limits | C30 G0, tag 61 |
| Constraint collection, route templates and correction policy | C30 G1–3, tag 98 |
| Producer-constraints identity | C30 G4, tag 105 |
| Earlier publication-parameter register | C30 G5.3, tag 98 |
| Independent publication-constraint assessment | C30 G5.5, tag 105 |
| Profile and invocation intent | C30 G6 and G7, tags 1 and 6 |
| Operation and attempt | C0 G8 and G11, tags 2 and 3 |
| Decision reservation | C0 G16, tag 5 |
| Actual request | C0 G25, tag 59 |
| Actor prerequisite relationships | C31's eight fields per binding |

C30 G8–15 and G24–31 are the exact earlier subjects in [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders). Their principal is 105 for an independently issued factual approval or verification, 95 for a newly issued authority, 98 for G24's parent-opening directory and 153 for a genuine association. G27.2 is the authenticated original control-inventory relationship.

The earlier publication-parameter register contains, in order, the original recipient, publisher, purpose, payload class, authentication authority, disclosure policy, terminal constraints, grant constraints, clock interpretation, deadline and selected generation.

The recipient resolves to G29, the terminal and grant constraints to G20 and G21. The actual time relation is 110. The actual publisher, purpose, payload, authentication, disclosure, deadline, generation and independently verified time applicability are eight separate earlier parameter observations under G5.2.

The publication template is issued once at C19 G0.5, tag 92. Its earlier PT operands resolve to this register and the relevant operation, attempt and contracts.

The independently reserved evaluation, judgement and publication rights have three distinct layers.

| Layer | Evaluation | Judgement | Publication |
| --- | --- | --- | --- |
| Independent grant ordinal | 7027 | 7028 | 7029 |
| Earlier operational binding | C30 G17 | C30 G18 | C30 G19 |
| Decision-reservation association | C0 G17 | C0 G18 | C0 G19 |
| Effective transition ordinal | 15165 | 15166 | 15167 |
| Transition mirror | C23 principal 27 | 28 | 29 |
| Actual substantive consequence | C18 G12–18 | C18 G51–53 | C19 G5–10 |

The grants are earlier protection rights. The C30 bindings identify the particular permitted operation and decision subject before the DR. C0 G17–19 are independently verified DR associations. They do not grant another opportunity.

The preliminary operation and attempt rights at C0 G14–15 and the consumer exclusion at G20 similarly resolve their actual independent grants.

### Supplementary originals

C32 admits only independently necessary additional originals having no already registered specific first supplier.

The ten classes retain [Record registry and masks](catalogue.md#record-registry-and-masks) order. Narrow them as follows.

| Class | Exact discriminator |
| --- | --- |
| 1 | 95 for original grant, 109 for independently observed live validity |
| 2 | 103 for new custody, 105 for independent access |
| 3 | 59 for immutable raw, 77 for acquired object, 101 for a separate snapshot observation, 102 for a release dependency |
| 4 | 105 independent original verification |
| 5 | 79 actual native observation, 107 original native frame, 119 peer association |
| 6 | 96 clock origin, 110 time relation |
| 7 | 100 independent backing |
| 8 | 130 actual issue, 105 independently established non-issue |
| 9 | 153 independently established absence or inapplicability |
| 10 | 104 failure, 105 observation, 128 exposure, 152 unmatched source, 153 continuing association or dispute |

A newly required 123, 87, 86, 122, 156, 143, 144, 145 or 146 cannot be generated through this class list.

The operand key is the original parent relation, field occurrence, selected class, actual original key and independently established multiplicity ordinal.

Number actual C32 products by the authenticated instant the particular original becomes required, then original subject selection order, family, constructor, group, facet, field, class, source order and multiplicity.

When simultaneously established requirements have the same original key, assign the owner once to the earliest registered relation. Retain every independently issued observation.

An earlier C32 ordinal is immutable. A later discovery never acquires the original's effective chronology by acquiring an earlier physical number.

A C32 original may depend only on actual earlier roots and its own supplied original. It cannot recursively demand a new class of supplementary supplier.

This completes the general ownership rule. Nothing in it grants an additional operation because an unused position exists.

## Ordinary lists and publication parameters

Use this ordered body exclusively for ordinary lists.

| Field | Type and meaning |
| --- | --- |
| `memberKind` | `u16`, as selected below |
| `count` | `u32`, total original element occurrences |
| `storage` | `u8`, 1 direct or 2 earlier tree |
| `members` | For 1, exactly `count` ordered earlier `R` operands. For 2, exactly one earlier `R` to the complete tag-155 root |
| `collectionD` | `D`, defined below |

There is no second count, padding, terminator or optional root.

The declared homogeneous kind is the single registered original tag required throughout that field's earlier element schema, including when empty. Its permitted values are the active original P tags in [Record registry and masks](catalogue.md#record-registry-and-masks), excluding retired 134, terminal 154 and grouping 155.

Use zero for a registered heterogeneous element schema. Its individual elements retain their actual tags and originating relations. A heterogeneous schema remains heterogeneous when its actual elements happen to have equal tags.

The following rules determine applicability before inspecting the population.

1. A specifically designated ordinary typed table retains [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) 152-byte descriptor and its registered table kind.
2. T65 and the applicable C28 receiver field 32 retain `8001` hexadecimal, storage 3 and [Extent and progress encoding](delivery.md#extent-and-progress-encoding) extent format.
3. A specifically registered original list such as 86 or 122 retains its own body.
4. An ordinary tag-98 ordered-list coordinate uses the body above.
5. A parent requiring an earlier reference-only directory retains the directly owned tag-155 construction.

There is no storage-format inference from coincident bytes. The approved coordinate determines the applicable production. Within the ordinary list, the two storage values are disjoint. `8001` cannot be an ordinary member kind.

### Partition, dependencies and identity

The selected ordinary maximum is 65,536 original occurrences, subject to the originating field's narrower membership requirement.

| Original count | Storage | Body bytes | Direct dependencies |
| --- | --- | --- | --- |
| 0 | 1 | 39 | 0 |
| 11 | 1 | 83 | 11 |
| 64 | 1 | 295 | 64 |
| 65–65,536 | 2 | 43 | 1 |

Direct storage is mandatory through 64. Earlier-tree storage is mandatory above 64. An ordinary list exceeding its semantic maximum cannot acquire a valid positive interpretation by changing storage.

Use [Dependency pages and collection order](catalogue.md#dependency-pages-and-collection-order) declaration `E` with the original field, registered element kind, authoritative scope, genuine collection issuance and flattened count. Use its registered purpose according to the originating field. A G dependency list uses purpose 2, a specifically asserted original parameter membership uses 1, T25 uses 3 and T26 uses 5.

For direct storage calculate the [leaf construction](#dependency-pages-and-collection-order) for `ownerD` and `orderedD` for level zero, page zero, first original ordinal zero and descendant count equal to `count`. This calculation creates no C33 product. Use those two values as the root operands in the construction `d10-list` preimage.

For earlier-tree storage reproduce the complete [tag-155 hierarchy](#dependency-pages-and-collection-order) and use its actual root operands in the same preimage.

In both cases `collectionD` is exactly that `d10-list` identity. The ordered original triples retain each actual tag, originating `registeredRelationD` and authenticated original logical identity.

For the tag-98 logical body retain `memberKind`, `count` and `storage`. Replace direct operands by their original logical identities. Replace the tree operand by

```math
H(\text{"d11-list-root"},
 E\Vert rootLevel:u8\Vert rootOwnerD\Vert rootOrderedD).
```

Retain `collectionD` as the terminal field. The physical body and relationship authenticate the literal local operands independently.

Direct dependency traversal follows the original list order, preserving repetitions. The tree form has one direct dependency on its earlier root, with the required directory-correspondence mask. Apply the original element masks at its leaves. Independently verify the entire hierarchy, its partition and original multiplicity. No ordinary 98 obtains the extent exception.

**Boundary checks.**

- An established empty ordinary list occupies 39 bytes and has its own authenticated scope, issuance and empty identity. An absent list has no affirmative 98. A required absence observation retains its proper adverse original.
- A directly owned empty 155 remains 72 bytes. It is a different registered construction.
- At 64, the ordinary 98 occupies 295 bytes and requires no C33 page.
- At 65, the earlier pages occupy $328+76+80=484$ bytes. The 43-byte 98 references the two-child root. Total canonical occupation is 527 bytes across four products.
- At 65,536, the earlier 1,041 pages occupy 341,256 bytes. The root has sixteen children. The 98 count remains 65,536 and total canonical occupation is 341,299 bytes.

A root cannot replace an individual original member, and an individual member cannot supply the tree operand.

### Publication-parameter register

C30 G5.3 is a heterogeneous ordinary 98, purpose 1. Its successful population has exactly eleven direct operands in this order.

| Position | Original parameter | Earlier owner in the selected witness |
| --- | --- | --- |
| 1 | Recipient | C30 G29.5, original recipient approval 105 |
| 2 | Publisher | G5.2 supplementary observation 1, 105 |
| 3 | Purpose | Supplementary observation 2, 105 |
| 4 | Payload class | Supplementary observation 3, 105 |
| 5 | Authentication authority | Supplementary observation 4, 105, resolving the actual earlier authority |
| 6 | Disclosure policy | Supplementary observation 5, 105 |
| 7 | Terminal constraints | C30 G20.5, original constraint observation 105 |
| 8 | Grant constraints | C30 G21.5, original constraint observation 105 |
| 9 | Clock interpretation | Actual earlier time relation 110 |
| 10 | Deadline | Supplementary observation 6, 105 |
| 11 | Selected generation | Supplementary observation 7, 105 |

The G20 and G21 principals select 105 for their original factual constraint assertion and 153 for an independently issued association to an already owned assertion or the applicable general adverse finding. Neither establishes terminal completion or a consumer grant.

The eighth additional 105 is the independent applicability check of the actual 110. It is mandatory before G5.3 and is not a twelfth parameter. G5.2 owns the verified source association 153, resolving the earlier time relation as its original and that check as its basis. Retain all seven other actual parameter observations as separately issued originals.

The seven parameter observations use C32 class 10. The applicability check uses class 4 and the 110 uses class 6. Their originating field is G5.2. Use the displayed parameter order for their field occurrences and the applicability check after those seven observations for equal requirement times. Actual allocation follows [Exclusive first owners](catalogue.md#exclusive-first-owners).

The 105 concerning authentication must retain its independently established authority original. The recipient, publisher, clock, deadline, disclosure and generation cannot be established by the subsequent template's assertion of them.

G5.3 has `memberKind=0`, `count=11`, `storage=1`, an 83-byte body and a 147-byte populated descriptor. Its eleven direct references must all be earlier. The applicability observation is traversed through the earlier G5.2 relationship and independently verified.

G5.5 checks the complete register and its original conditions. C19 G0.5 then issues the single 92. Apply [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) PT operand order, retaining `O,A,CS`, the actual parameter projections, purpose `u8`, logical deadline and generation `F`. The authentication and disclosure constraints remain expressly bound through the verified register, template authority and publication-route relationships. They cannot be inferred from recipient identity.

The actual PT precedes Profile, the bound rights, DR and invocation intent. No additional table opening or C33 allocation follows.

The ordinary 98 now has an unambiguous heterogeneous kind zero, flattened `u32` count and mandatory storage selection.

| Elements | Storage | Body bytes |
| --- | --- | --- |
| 0 | Direct | 39 |
| 11 | Direct | 83 |
| 64 | Direct | 295 |
| 65–65,536 | Earlier tree | 43 |

At 65, three earlier pages occupy 484 bytes, giving 527 including the 98. At 65,536, 1,041 pages and the 98 occupy 341,299 bytes.

The direct and tree constructions preserve the original declaration, authority, issuance, ordered element identities and multiplicity. The 152-byte table and 812-byte extent forms remain exclusive.

Both readers obtain the same eleven parameters. The seven supplementary parameter observations, separate time-applicability check and actual 110 account for the nine additional originals. The check cannot become a twelfth parameter. The verified register precedes PT, Profile, bound rights, DR and invocation intent.

## Dependency pages and collection order

An ordinary registered collection requiring additional ordered R membership uses C33. A specifically registered 98 remains the typed collection owner where required. It binds the earlier C33 root as its ordered-list representation. A G3 collection with its complete bounded inline membership uses its existing 98 position without C33.

Select the inline 98 list where the designated existing collection product has at most 64 direct occurrences and its body fits its fixed canonical maximum. Use the separately required directory where the parent only has a reference, or the dependencies cannot fit directly. This is determined by the registered parent schema.

Define the collection declaration

```text
E =
  registeredRelationD ||
  originatingCollectionField:u16 ||
  elementKind:u16 ||
  purpose:u16 ||
  authoritativeScopeD ||
  actualCollectionIssuance:F ||
  total:u32
```

`elementKind` is the specifically registered homogeneous tag, or zero for the registered heterogeneous collection. In the latter case every element's actual tag remains separately bound.

The originating field is the one-based field occurrence in the named parent's dictionary. Purpose takes values

1. original membership,
2. dependency traversal,
3. writer/copy inventory,
4. custody originals,
5. authorised rights,
6. producer history,
7. settlement categories,
8. capacity or disposal,
9. seal-summary relationships,
10. route or authority dependencies,
11. discrepancy or diagnostic membership,
12. independently issued original order.

Use the original owner and purpose. A computational grouping does not receive another collection issuance.

Let $n$ be the original element count. Select level zero as the consecutive leaves. Each contains 64 original references except the final group. An empty list has exactly one leaf with zero references.

For level $l>0$, group the complete preceding level in consecutive runs of 64. Stop at the first level containing one record. There is no additional single-child root.

For level $l$, page $b$, first original ordinal $a$ and original descendant count $m$, use

```text
ownerD = H("d10-list-owner",
           E || level:u8 || page:u32 || a:u32 || m:u32)
```

Encode `collectionKind` as the originating field in bits 0–13, and the level in bits 14–15. Original field numbers must fit the low fourteen bits. Level zero refers to original elements, a positive level exclusively to the immediately preceding level's 155 children.

At a leaf use

```text
orderedD =
 H("d10-list-leaf",
   ownerD || directCount:u16 ||
   ordered(originalOrdinal:u32 || actualTag:u16 ||
           registeredRelationD || originalLogicalD))
```

For an internal page use

```text
orderedD =
 H("d10-list-node",
   ownerD || directCount:u16 ||
   ordered(childLevel:u8 || childPage:u32 ||
           childFirst:u32 || childTotal:u32 ||
           childOwnerD || childOrderedD))
```

All direct R operands address earlier actual P products. The logical construction replaces each by the corresponding authenticated substantive identity and checks the indicated original ordinal or child coordinates.

The collection identity is

```text
H("d10-list",
  E || rootLevel:u8 || rootOwnerD || rootOrderedD ||
  total:u32 || ordered(originalTag:u16 ||
                       registeredRelationD || originalLogicalD))
```

A reader must complete the full traversal and independently verify the original inclusive population, order, multiplicity and exact partition. The root's direct `u16` count never encodes the flattened count.

A 155 leaf does not accept another 155 as an original element merely because it is an earlier reference. A separately authoritative nested collection is addressed through its genuine typed owner. There is no implicit flattening of its own authority.

**Empty.** The authorised scope must establish zero required elements. Use level 0, page 0, first 0, total 0, descendant count 0 and the empty ordered preimage. The 72-byte product remains mandatory. Substituting another owner's empty list changes its identity.

**65 references.** Use leaves `(0,0,0,64)` and `(0,1,64,1)`, followed by root `(1,0,0,65)` with two children. Their bodies occupy 328, 76 and 80 bytes, respectively. Total 484 bytes in three independent production pairs.

**65,536 references.** Use 1,024 leaves of 64, sixteen level-1 lists of 64 children, and a level-2 root of sixteen children. The root's total is 65,536 in the authenticated `u32` operands. Its own body is 136 bytes. Total 1,041 records and 341,256 canonical body bytes.

At all levels retain the corresponding P and V independently.

### Global C33 order

For each independently required list establish its parent's earlier collection requirement and reserve the maximum number of pages capable of becoming necessary before granting the dependent exposure.

Actual allocation order is authenticated collection-requirement sequence, then the C32 tie-break applied to the originating collection field, purpose, original collection issuance and multiplicity.

Within a collection allocate consecutive leaves first, followed by consecutive parents at increasing levels.

For selected collections numbered $h$, the first actual C33 ordinal is

```math
b_h=\sum_{u<h}L(n_u),
```

where $L(0)=1$, and positive counts use the [Dependency pages and collection order](catalogue.md#dependency-pages-and-collection-order) levels.

The next collection cannot interleave pages with the current collection. Its earlier reservation may exist without a populated group. An unfinished claimed group retains its charge, and dependent publication cannot pass it.

For example a 65-member collection, a genuine empty collection and the maximum collection in that order use ordinals 0–2, 3 and 4–1,044. Reverse the genuine originating requirement order and the corresponding physical allocation changes. The substantive identities of the unchanged original lists do not.

Check cumulative pages, including all contingently required pages, against 4,096.

## Directory and ledger originals

The register descriptor, tag 133, contains:

`revision:u16=4, profile:D, templateDirectory:D, registry:Slice, rowCount:u32, rowWidth:u16, owner:P, verifier:P, generation:F, approval:R, verified:T`.

Use a fixed bootstrap directory outside the retained image, independently held in each control allocation.

Its one-MiB region comprises 64 separately bounded 16 KiB entries.

Each entry begins with:

`kind:u16, revision:u16, issuer:P, verifier:P, generation:F, originalLength:u32, flags:u32, originalD:D, authorityD:D, custodyD:D, dependencyCount:u16, Z[2], 64×u16 earlierEntry`.

Unused dependency entries are zero. The dependency count specifies the populated prefix. The original bytes follow, with the rest of the entry zero.

The leading group occupies 260 bytes. The maximum directly contained original is therefore 16,124 bytes.

### Directory-local original representation

Retain the 64 directory positions and their 16,384-byte independent allocations.

Use the 260-byte [directory header](#directory-and-ledger-originals) with `revision=4`. Fix `kind` to the entry ordinal plus one. Use the entry order below.

Select the following initial locator discriminator in the low two bits of `flags`.

| Value | Representation |
| --- | --- |
| 1 | Direct original immediately following the header |
| 2 | Precisely located independently held original |
| 3 | Ordered directory of independently held originals |

All other locator flags are zero. Zero means unpopulated storage.

For direct originals the maximum remains 16,124 bytes.

For an indirect original use exactly

`region:u16, kind:u16, ordinal:u32, generation:F, offset:u64, length:u64, content:D, authority:d, custody:d, access:d, Z[2]`.

This occupies 80 bytes. The offset is relative to the named region, with checked exclusive end. `length` equals the directory header's `originalLength`. `content` identifies the actual original.

An ordered directory contains `u16(count), Z[2]` followed by the indirect locators in selected ordinal order. A maximum of 201 locators fits one direct directory payload.

Use region numbers 1–8 for Y0–Y7 respectively. A locator's kind selects raw blob, original inventory, specification source, selection directory, allocation registry or independent verification original, values 1–6.

The directory itself has no ledger locator, no `R`, no future clock reference and no claim to result authority.

The directory header's earlier-entry list contains, in field order, the distinct required original authority, custody, access and other direct dependency relationships. For an indirect directory, subordinate locator dependencies remain in its members and are verified in member order. The 64-entry limit applies to the header's own direct relationships.

Every populated `d` is strictly earlier than the directory record containing it. Establish the first independently effective owner through its authentic external original, authority and custody identities in entry 0. Its absence of earlier directory references expresses the existing trust boundary. It does not constitute self-authorisation.

Require independent establishment of the original authority before relying on that earliest entry.

### Placement and precedence

Use the following specialisations of the field dictionary directory order.

| Entry | Required material |
| --- | --- |
| 0–15 | Existing protection, recovery, capacity, exclusion, clock and initial generation originals in the field dictionary order |
| 16–23 | Earlier independently authorised acquisition and interpretation constraints |
| 24 | Verifier prerequisite directory and approved acquisition envelope |
| 25 | Actual independently retained verifier original, using its Y0 locator |
| 26–30 | Installation, independent access, process, endpoint and manager originals |
| 31 | Original acquisition catalogue in C2 order, including actual Y0 container locators |
| 32–39 | Release, exact admission, applicable policies and original source authorities |
| 40 | Allocation-selection original in Y7 bootstrap container zero |
| 41 | Indirect registry original in Y7 `[0,12582912)` |
| 42 | Independent verification original in Y7 bootstrap container one |
| 43–47 | Reader correspondence, backing, effect limits, remaining rights and refusal |
| 48–55 | Continuing control and final-owner-loss constraints |
| 56–63 | Eight separate adverse antecedents, as actually reached |

Entry 31 refers to the same established verifier original as entry 25. It does not allocate it twice. An acquired replacement or another independent verifier is a different original and cannot use that relationship.

The selection original in entry 40 resolves the selected Y5 source extents and their actual independently authorised original interpretation directories. The two Y7 bootstrap containers retain their respective complete originals, within their individual 1 MiB limits.

For Y5 antecedent directories use the [original inventory form](#y0-inventory-split) with directory-local references. Preserve independent access to each protected original. Later interpretation cannot supply a missing source.

The registry in entry 41 is exactly 12,582,912 bytes. Its indirect locator identifies the Y7 registry region, selected generation, offset zero and exact original digest. Its authority, custody and independent access must already exist. Its independent verification follows in entry 42.

The first 24 antecedents must exist before acquiring any platform-specific verifier prerequisite. The verifier cannot retrospectively establish its own acquisition guarantee.

### Y0 inventory split

For C2 subjects 8–31 retain each 2 MiB allocation.

| Relative interval | Bytes | Purpose |
| --- | --- | --- |
| `[0,22532)` | 22,532 | Subsequent authenticated ledger projection |
| `[22532,2097152)` | 2,074,620 | Immutable original material |

These are separately reserved from the outset.

For an original inventory, the immutable material contains its actual ordered inventory and original member extents. Select this bounded directory-local inventory description:

`count:u32`, followed by entries

`kind:u16, flags:u16, ordinal:u32, offset:u32, length:u32, originalD:D, subjectD:D, authority:d, custody:d`.

An entry is 84 bytes. Offsets are absolute within the 2 MiB allocation. Dependencies resolve through the earlier directory relationships. Preserve additional actual signed manifests, provenance or acquisition originals in their own selected original extents.

The later projection contains the inherited `u32` count and the field dictionary 88-byte members, substituting authenticated ledger `authority:R` and `custody:R` for the two earlier directory-local references.

The projection retains original offsets. It cannot relocate, synthesise, re-encode or replace the original members.

**Selected bounded comparison form.** Use the embedded 84-byte directory for all 24 original inventories. This fixes the comparison's material budget without requiring an alternative description.

The resulting bound is

```math
4+84n+\sum_i b_i\le2,074,620,\quad 0\le n\le256.
```

The projection independently satisfies

```math
4+88n\le22,532.
```

For `n=1` and one one-byte member, the original consumes 89 bytes and the projection 92. The member's earliest offset is 22,620. Neither of its two ledger references is required at initial acquisition.

For `n=256`, original metadata consumes 21,508 bytes, allowing at most 2,053,112 additional original member bytes. The projection consumes exactly 22,532.

The maximum original inventory therefore still occupies the assigned 2 MiB container.

One further byte above the applicable original bound prevents acquisition. Spare space in another inventory cannot satisfy it.

Establish the initial domain before the first ledger record.

`H("d10-ledger-origin", namespaceF || ledgerGenerationF || backingD || originalOwnerD || authorityD || clockD || selectedLimitsD || directoryD || registryD || controlGenerationF)`.

All operands are earlier protected originals.

The clock record retains [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) `ClockOrigin`. For this record alone the relationship record's physical effective and discovery `T` fields are zero, with the opening tick, original clock identity and independently authenticated prior observation supplied by directory entry 6. Both physical time flags are inactive. Its protected chronology and genuine issue remain mandatory.

Records 2–5 use the actual imported clock. Earlier protection validity is checked against its original independently authenticated interval.

The import exception applies solely to these five designated products. Their indispensable pre-ledger authority, custody and access resolve through the earlier directory. It does not license an ordinary null authority.

For tag 151 select:

`revision:u16=4, count:u16, directoryD:D, owner:P, verifier:P, protection:R, controlGeneration:F, acquisition:d, verification:d, remainingAuthority:d, clock:R, observed:T`.

Use `count=56`, `protection=2`, acquisition entry 31, verification entry 42, remaining-authority entry 46 and `clock=1`. Encode those directory ordinals as 32, 43 and 47. `observed` resolves to clock 1.

The tag-151 body occupies 82 bytes.

For tag 133 retain [Directory and ledger originals](catalogue.md#directory-and-ledger-originals) 174-byte body with revision 4. Its `profile` is the actual earlier compatibility identity, `templateDirectory` is [Record registry and masks](catalogue.md#record-registry-and-masks) independently selected template-directory identity, the Slice addresses the exact registry, `approval=4` and `verified` uses clock 1.

Its relationship record resolves the earlier directory through record 3 and the actual backing through record 2 and the earlier directory backing original. It cannot depend on a subsequent operational Profile, attempt or selection.

The mandatory first import order takes precedence over the generic G facet order. Later facets record genuine subject-specific checks and associations. They cannot acquire earlier effective dates by being attached to an imported principal.

### Subsequent projection and traversal

After the five imports, each C2 inventory group establishes its actual earlier authority and custody imports before issuing its projection descriptor. The descriptor is a tag-98 typed inventory collection at facet 3, with the earlier authority at facet 1, original material at facet 2 and custody/access at facet 4.

Here the custody facet precedes the descriptor in chronological order.

Every projected member is checked against the immutable original, ordinal, content, exact range, original subject, earlier authority and current independently available access.

The descriptor records its direct dependencies. The member stream has its own complete traversal.

At 256 members, each inventory supplies 512 authority/custody reference occurrences, even if all members use the same two earlier records. Each projected member expands logically to 144 bytes, giving a 36,868-byte logical traversal including its count.

The 24 full inventories require 12,288 member-reference checks per image. These are streaming verification obligations within the existing verification working allowance. They are not additional retained arrays.

Two different directory custody originals cannot be projected onto one ledger custody reference merely because their holder names match. Where a group requires separately issued additional ledger imports beyond its entitlements, refuse the affected route.

### Earlier directory

Each retained population has a separate 16 MiB independent control allocation.

| Interval in MiB | Exclusive use |
| --- | --- |
| `[0,1)` | 64 bootstrap entries, 16,384 bytes each |
| `[1,4)` | 196,608 independent 16-byte append commitments |
| `[4,6)` | 16,384 independent 128-byte right/event positions |
| `[6,8)` | Eight 262,144-byte emergency slabs |
| `[8,16)` | 1,024 independent failure positions of 8,192 bytes |

Retain [Directory and ledger originals](catalogue.md#directory-and-ledger-originals) 260-byte directory header and exact direct, indirect and ordered-locator representations.

The direct maximum is 16,124 bytes. The indirect locator occupies 80 bytes. A directory of 201 locators uses 16,084 bytes. A 202nd locator is outside the allocation.

All directory operands are earlier `d` references. The actual external authority, custody, identity and independent establishment of entry zero are premises of the route.

Use this order with the [earlier locator and entry specialisations](#directory-local-original-representation).

| Entry | Earlier responsibility |
| --- | --- |
| 0–7 | Existing owner, independent recovery, authority, backing, ancestor limits, exclusion, clock, lifetime |
| 8–15 | Complete reservation, recovery, adverse recording, working and retained images, continuing protection, disposal, generation |
| 16–23 | Authorised acquisition constraints, release and source authority, reader, rule and issuer constraints, revocation, validity |
| 24–30 | Verifier prerequisites, actual verifier, installation, independent access, process, endpoint and manager originals |
| 31 | Actual 32-item acquired supplier catalogue |
| 32–39 | Approved release, exact admission, catalogue, runtime, scanner, configuration, original inventory and operation authorities |
| 40–47 | Selected allocation, registry, independent registry verification, reader correspondence, backing, effect limits, remaining rights, refusal |
| 48–55 | Independent exclusion, rollback, consumption, emergency access, acknowledgement loss, external powers, continuing custody, final-owner loss |
| 56–63 | Eight independently reached adverse bootstrap observations |

Entries 0–23 precede every platform-specific verifier prerequisite.

Entry 24 specifies the permitted acquisition envelope for the verifier. Entry 25 points to its actual original. The independent owner has already provided the capacity and exclusions. Entry 31 is established after the bounded supplier acquisitions, using earlier acquisition and access authority. It cannot take authority retroactively from entries 32–39.

The verifier in entry 31 must be the same original as entry 25.

Entry 40 identifies the actual selected specification sources and allocation selection in the first Y7 bootstrap container. Entry 41 is the indirect locator of the registry. Entry 42 holds independent verification in the second bootstrap container.

The ordered completed directory digest binds all 56 originals and locators. An adverse prefix has a separate digest and no positive implication for unavailable later entries.

### First records and imports

The ledger-origin domain `d10-ledger-origin` includes the actual earlier namespace, generation, backing, owner, authority, clock, selected limits, directory, registry and control generation in [Directory and ledger originals](catalogue.md#directory-and-ledger-originals) order.

The initial ledger records have the following fixed chronological order.

| R | Production | Tag | Required earlier basis |
| --- | --- | --- | --- |
| 1 | C0 G4 facet 5 | 96 | Directory clock entry 6 |
| 2 | C0 G1 facet 5 | 95 | Earlier capacity and protection authority |
| 3 | C0 G0 facet 5 | 151 | Records 1 and 2, completed directory |
| 4 | C1 G25 facet 5 | 95 | Earlier actual approval and observation |
| 5 | C1 G30 facet 5 | 133 | Earlier approval, directory, backing, clock and compatibility |

These five P records use the pre-existing independently protected directory directly for their original access and verification. Commit their five V receipts in the same order immediately afterwards. No other record may intervene.

For R1 clear effective-time presence and both physical `T` values. Preserve the original opening tick and any authentic sequence presence. This is the sole clock-opening exception.

Tag 151 uses `count=56`, protection 2, acquisition 32, verification 43 and remaining authority 47 in encoded directory references, with clock 1. Tag 133 uses compatibility and the actual earlier registry. It cannot reference the subsequent operational Profile.

Next C30's `B(56,4)` imports each directory entry's distinct original, authority, custody and access relationships as tag 157. Order by original directory ordinal and relation. The earlier already issued 96, 95, 151 and 133 remain their actual products. These imports create the separately attributable crosswalk to directory evidence.

The crosswalk stores the actual earlier relationship. An entry's genuine custody differing from its authority receives its own reference. An identically held original can be referenced repeatedly after verification.

The first five are the only exception to normal earlier-ledger authority resolution. Subsequent products must use the imported originals, actual live authorities and applicable earlier relationships.

### Projected inventories

Select new fixed table kind **19** for the Y0 projected inventory.

All 24 inventory containers retain [Directory and ledger originals](catalogue.md#directory-and-ledger-originals) split.

| Relative extent | Bytes | Use |
| --- | --- | --- |
| `[0,22532)` | 22,532 | Authenticated projection |
| `[22532,2097152)` | 2,074,620 | Immutable original inventory |

The immutable original is a `u32` count followed by 84-byte members with `d` authority and custody. Each member has kind, flags, ordinal, offset, length, content identity, subject identity, authority and custody in the association dictionary order.

The projection is a `u32` count followed by 88-byte members with the same material fields and authenticated `R` authority and custody substitutions.

Each C2 inventory G establishes its original effective authority, actual original and custody/access before the projection. Its corresponding C30 `A(24)` opening is tag 156 and precedes the projection descriptor.

The opening selects:

- Actual earlier owner and original directory.
- Fresh namespace and generation.
- Kind 19, width 88, maximum 256.
- Earlier original authority.
- Earlier parent-opening directory.
- The exact authorised original material and projection charge.

Use the 152-byte tag-98 table descriptor of [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources). Its fixed `Slice` is the 22,528-byte member extent at offset 4. The preceding count is separately authenticated and must equal the populated count.

Unused cells are zero. Member offsets point into the immutable original region. No member can relocate the original or turn a projection into the source.

For $n$ original members,

```math
4+84n+\sum b_i\le2,074,620,\qquad 4+88n\le22,532.
```

At 256 members the residual original content allowance is 2,053,112 bytes. Each projected member expands to 144 logical bytes. The maximum logical population is 36,868 bytes including count.

The 512 authority and custody traversals per inventory remain separately required. Across the 24 full inventories there are 12,288 such traversals in each image. A repeated original can satisfy repeated reference occurrences, while a distinct custody original consumes its own genuine import.

This resolves the projected-member discriminator, its earlier opening, the previously missing earlier relationships and the different physical and logical widths.

### Earlier Profile and intent

After acquisition, compatibility, original constraints and authority:

1. Construct the authentic operation and attempt.
2. Establish the C30 limits, producer constraints, route templates and correction policy.
3. Establish the C19 publication template and its actual earlier constraints.
4. Issue C30 G6 facet 5, **tag 1**, with the complete operation-specific Profile and earlier authority.
5. Verify that Profile independently.
6. Only then issue C0 G16 facet 5, tag 5, the decision reservation.
7. Establish C30 G7 facet 5, **tag 6**, the actual invocation intent.
8. Verify the intent before either source opening.

The operational Profile depends on the attempt, contracts, producer constraints, publication template, host selector, scanner selector, limits and storage/comparison constructions. The decision reservation has separate evaluation, judgement and publication rights.

The invocation intent identifies the actual operation, attempt, contracts, Profile, caller, repository, mode, release, registry and scanner policy.

Neither missing original is replaced by a generic supporting observation. Both have an independently funded eight-product group.

## Substantive directory conversions

### Substantive supplier-directory original

Retain the complete physical bootstrap directory, `d10-directory`, adverse `d10-directory-prefix`, ledger origin, record identities, placement commitments and independent verification on each side.

Define `Fact(x,V)` as [Original identity and placement](catalogue.md#original-identity-and-placement) exact `d10-fact` preimage for the actual originating assertion $x$, with substantive value identity $V$. Use its authentic original key, relation, authority, custody, access, state, variant, effective and discovery history and predecessor.

For each completed directory entry $i$ independently resolve:

- `Oᵢ`, the authentic original assertion identity.
- `Aᵢ`, `Cᵢ`, `Xᵢ`, its original authority, custody and independently established access identities.
- `Eᵢ`, its ordered earlier dependency identities.
- `Mᵢ`, its ordered substantive material population.

Use the actual earlier external authority and original custody for entry zero. Absence of a directory-local predecessor supplies no self-authorisation.

For each material item use the ordered tuple

```math
kind:u16\Vert originalOrdinal:u32\Vert
length:u64\Vert contentD\Vert authorityD\Vert custodyD\Vert accessD.
```

The kind and ordinal are the original selected material purpose and ordinal. For a single direct original use its registered directory kind and ordinal zero. An ordered original catalogue retains every selected member in its original order.

`contentD` is the verified original content identity. For an opaque original use `H("d11-material",u64(length) || exactBytes)`. For a typed original use its registered logical content identity with its exact original length. Resolve directory-local references, ledger projections and substantive nested collections before deriving that identity.

For the [original](#y0-inventory-split) 84-byte inventory members and 88-byte projections use the same verified 144-byte logical member traversal. Retain original member offsets, lengths, content, subject and original authority and custody. Physical backing offsets, locator generations and storage-region choices remain separately authenticated.

Define

```math
\begin{aligned}
V_i=H(&\text{"d11-supplier-entry"},\\
 &u16(i)\Vert u16(i+1)\Vert O_i\Vert A_i\Vert C_i\Vert X_i\\
 &\Vert u16(|E_i|)\Vert E_i\\
 &\Vert u16(|M_i|)\Vert M_i).
\end{aligned}
```

Here `Eᵢ` contains the earlier original relationship identities in declared dependency order. `Mᵢ` contains the tuples above. `Oᵢ` is the original assertion's independent identity prior to local directory packaging. It cannot be a digest of the completed directory or of the entry's own derived `Vᵢ`.

For an independently issued entry assertion use $D_i=Fact(i,V_i)$. Where the entry records an existing assertion without another original issuance, use its original fact with that same substantive material projection, without manufacturing a second observation.

The complete substantive supplier-directory identity is

```math
D_{\rm sup}=H(\text{"d11-supplier-directory"},
 W\Vert u16(56)\Vert D_0\ldots D_{55}).
```

Use the separate domain `d11-supplier-prefix` with the actual completed count and identities for an adverse prefix.

The verifier original in entries 25 and 31 must resolve identically. Their separate entry relationships and material positions remain distinguishable.

### Specific conversions

The following are the substantive value preimages for the affected assertions. Apply `Fact` to each genuine original assertion.

| Original | Substantive value |
| --- | --- |
| 151 | `H("d11-151", u16(4) ‖ u16(56) ‖ Dsup ‖ owner:P ‖ verifier:P ‖ L(protection) ‖ originalControlGeneration:F ‖ D31 ‖ D42 ‖ D46 ‖ L(clock) ‖ logicalObservedTime)` |
| 157, entry $i$, relation $r$ | `H("d11-157", u16(4) ‖ u16(i+1) ‖ u8(r) ‖ Oᵢ ‖ Aᵢ ‖ Cᵢ ‖ Xᵢ ‖ L(151) ‖ logicalObservedTime ‖ K)` |
| C30 G27.2 | `H("d11-grant-inventory", originalControlGeneration:F ‖ u16(8138) ‖ ordered(grantD ‖ Sₑ ‖ Oₑ))` |
| Imported 96, 95, 133 and other typed bootstrap associations | `H("d11-import", tag:u16 ‖ originatingRelationD ‖ u16(n) ‖ ordered(directoryOrdinal:u16 ‖ relation:u8 ‖ originalRelationshipD) ‖ typedLogicalValueD)` |

For 157, relation values 1–4 mean original, authority, custody and access. For other imports use the actual earlier directory ordinals and relations in declared operand order, including repeats. Their `typedLogicalValueD` uses the existing logical conversion, including the substantive directory identity wherever the literal physical directory digest occurs. An allocation import retains the original selected registry, verification, compatibility, template-directory and approval identities.

Use the authentic original observation times and actor bindings in common preimages. The local authentication act has its separately preserved actual time, issuer, issuance, physical control and verification.

For independent grants and events retain [Grant membership and total order](settlement.md#grant-membership-and-total-order) original control generation and exact original control bodies. Verify the original generation's correspondence to each physical control allocation. A different storage generation cannot substitute a different original right or exercise.

A local 150 resolves the actual effective event identity. A local crosswalk cannot confer authority on a missing original event.

Every physical 151 still contains its own actual directory digest. Every 157 still addresses its own earlier 151. Every local locator, header, literal digest, projection, relationship, import, receipt and checkpoint must pass its own verification. Common equivalence grants no exemption from that verification.

### Incidence and change checks

For [Conditional construction and causal order](analytical-reference.md#conditional-construction-and-causal-order) witness, expressly retain the substantive directory constitution assertion, the 224 individually attributable original relationship assertions and the original control-inventory association. The witness requires their authentic original provenance on both sides, as distinct from each side's subsequent recording and verification acts.

An original relationship concerning a directory entry's access is distinct from its authority assertion. Equal material does not combine them. A purely local re-verification is excluded from common incidence.

No additional P, AD, independent right or C33 product is required by this clarification.

**Physical-only change.** Change one population's Y0 verifier locator storage generation, with valid independently established custody and correspondence to the same original verifier. Re-establish the affected local entry 25 and entry 31 locators, local directory authentication, ledger origin, 151, imports, dependent records and verification.

The local physical digests can differ. The original content, authority, custody, accessed verifier identity and actual original assertion histories remain unchanged. Therefore $D_{25},D_{31},D_{\rm sup}$ and the corresponding substantive observations agree. Invalid local verification still defeats correspondence.

**Genuine original change.** A newly issued verifier access assertion with different original issuance or observed occurrence changes its original key and corresponding fact. A genuine replacement verifier changes its original material identity and the relevant catalogue relationships. Propagate either change through the affected substantive preimages. A replacement in entry 31 alone also violates the entry-25 correspondence condition.

Preserve the prior originals and the new assertions. An independently changed original cannot disappear through recomputation of local wrappers.

If a supplier has only physical 157 wrappers and lacks the stipulated original assertions, it cannot claim the stated witness. Excluding 224 physical-only wrappers would reduce the counted central incidences to 8,504 and fields 1, 9 and 10 respectively to 12,488, 22,323 and 39,169. Those figures confer no authority to omit a mandatory original relationship. Missing indispensable provenance prevents affirmative closure.

The selected positive witness retains all the stipulated genuine assertions. Its incidence changes are zero.

## External regions and exact subdivisions

### External storage

The retained image has X and Y, each 256 MiB, following its indexed population.

X contains 1,024 exclusive slabs of 262,144 bytes.

| Slab ordinal | Purpose |
| --- | --- |
| 0–874 | Actual transport entitlement identified by `j` |
| 875–938 | Ordinary continuing direct observation raw material |
| 939–940 | Two emergency direct observations |
| 941 | Failed evaluator ingress |
| 942–1023 | Disabled |

Each transport slab has these exact byte intervals.

| Interval | Exclusive purpose |
| --- | --- |
| `[0,65568)` | Offered original |
| `[65568,131136)` | Actual receiver original |
| `[131136,196704)` | Separate exceptional or later evidence |
| `[196704,197360)` | Ancillary and credential originals |
| `[197360,199408)` | Two 26-member vectors and two descriptors |
| `[199408,199416)` | Zero |
| `[199416,226040)` | 52 independent 512-byte holder/object subrecords |
| `[226040,258808)` | 32 separate 1,024-byte supporting raw extents |
| `[258808,262144)` | Zero |

The supporting raw extent for position $s=1…32$ begins at `226040+1024(s−1)`. T23 therefore has `[248568,249592)`.

The two vector populations use separate actual openings and 152-byte descriptors. Their 1,968-byte combined consumption leaves 80 zero bytes. Their embedded records preserve identity, provenance/custody, effect and disposition as the four [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) sections.

The direct observation and failed-ingress slabs supply one bounded original per selected actual relationship. They cannot be converted into messages.

Use the following exclusive Y subdivisions.

| Region | MiB | Selected use |
| --- | --- | --- |
| Y0 | 0–128 | Supplier catalogue and projected inventories |
| Y1 | 128–144 | Two source captures of 3,840,256 bytes plus actual raw extents |
| Y2 | 144–160 | Sixteen 1 MiB native observation subjects |
| Y3 | 160–176 | Up to 100,000 independently attributed 128-byte witness atoms |
| Y4 | 176–192 | Sixteen exclusive original-product subdivisions |
| Y5 | 192–208 | Selected original specifications and interpretation directories |
| Y6 | 208–240 | 22 semantic tables and separate adverse originals |
| Y7 | 240–256 | Registry, settlement, intake and bootstrap |

Y0 has the 32 MiB executable/configuration container, six 8 MiB programme/verifier containers and twenty-four 2 MiB inventory containers. The first 4,096 bytes of the first container belong to configuration.

Y4 uses the [sixteen ordered](#y4--large-products) 1 MiB purposes. Preserve its four 256 KiB slots where specified, two 8,452-byte partial directories, two independently retained decision images, compact refusal and observation positions. Subdivision 7 retains the fixed 31,645-byte subtotal for source obligation, contribution, descriptors, inventory, accounts and reconciliation.

For the non-empty branch its 96-byte directory-obligation reservation remains unpopulated. The actual earlier snapshot member supplies the contribution source. The directory variant cannot appear simultaneously for that contribution.

The ordinary material and literal retain their Y1 and independent material backing. No duplicate pathname or material entitlement is created by the fixed inventory body.

Y5 retains 32 source extents of 256 KiB and eight 1 MiB directories. Original sources exceeding one extent require actual ordered contiguous selection within that count.

Y6 contains the 22 fixed 1 MiB tables, two separate 1 MiB contrary-claim originals and sixteen adverse 512 KiB originals.

Y7 has the registry at `[0,12582912)`, settlement `[12582912,13631488)`, four intake extents at `[13631488,14680064)` and the two bootstrap containers at `[14680064,16777216)`.

Earlier external allocation is not permission to overwrite an unpopulated reservation.

In each transport slab the 32 supporting raw extents belong to T1–T32. The [transport fields](delivery.md#transport-fields-and-preconditions) use `B(875,80)`. Each reservation has 80 product pairs, T1–T80. For field `s`, `q=80j+s−1` identifies P at `2q` and V at `2q+1`. Only P has the separate 2,008-byte local raw allowance. V has none. Neither may overwrite earlier evidence.

For the two 26-element kind-15 vectors:

```math
2(26)(32)+2(152)=1,968.
```

The remaining 80 bytes are zero.

For each of the 52 embedded subrecords retain the four [Transport fields and preconditions](delivery.md#transport-fields-and-preconditions) 128-byte sections for identity, provenance and custody, effect and disposition.

A newly discovered actual receiver original may use the exceptional extent only under [Later observation and original receipt histories](delivery.md#later-observation-and-original-receipt-histories). That extent cannot be concatenated to the ordinary extent to conceal an over-capacity occurrence.

### Y0 — Release supplier

Reserve the following original containers in C2 subject order.

| C2 subjects | Allocation |
| --- | --- |
| 0–1 | One 32 MiB container, first 4,096 bytes for configuration, remaining 33,550,336 for the scanner executable |
| 2–7 | Six separate 8 MiB containers |
| 8–31 | Twenty-four separate 2 MiB containers |

Total 128 MiB.

Each container has a genuine earlier directory record. For a single raw blob the directory supplies its exact length, identity, original authority, custody and selected extent. The earlier supplied inventory record is in the applicable C2 group.

A supplier inventory has at most 256 original members. Use the 84-byte originals and the separate 88-byte projections specified under directory and ledger originals.

The inputs allow a concrete finite original-source challenge. Whether a real bundled distribution, executable, toolchain record or source projection can meet these bounds is unestablished.

The first extra byte of a single programme beyond 8,388,608 requires refusal before its acquisition.

### Y1 — Source originals

- `[0,3840256)` for the candidate.
- `[3840256,7680512)` for trusted policy.
- Remaining `[7680512,16777216)` for the authenticated raw capture extents.

The worked input has two distinct 32-byte raw index originals.

The remaining raw capture capacity after these is 9,096,640 bytes. The synthetic index sizes are explicit premises. They are not claims about natural Git-index encoding.

An independent 9,096,705-byte index requirement exceeds the original 9,096,704-byte residual before even the second index is admitted.

### Y2 and Y3 — Native observations and witness

Retain sixteen raw 1 MiB groups in the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) order from registration through disposal. Retain original native operations separately through their transport backing.

Y3 has one selected 100,000-member bank of 128-byte [Packed evidence and witness atoms](scanner-accounts.md#packed-evidence-and-witness-atoms) witness atoms.

The bank occupies 12,800,000 bytes. Its unused tail remains inaccessible to other obligations.

The earlier raw observation groups, actual held-object identities, independent access, span owner, span generation and independently established interpretation remain separately necessary.

### Y4 — Large products

Retain the following sixteen 1 MiB subdivisions.

| No. | Exclusive product |
| --- | --- |
| 1 | Selected specification and approval directory |
| 2 | Resolved work and planner construction originals |
| 3 | Four independently retained 256 KiB pre-identity and issued encodings |
| 4 | Actual selected envelope, direct receipt and verification |
| 5 | Four original generic channels, 256 KiB each |
| 6 | Actual evaluator call, issued aggregate and recognition |
| 7 | Directory obligation, contribution, inventory, account and reconciliation products |
| 8 | Acquisition trace, two physical partial directories and applicability products |
| 9 | Original decision construction and actual irreversible image |
| 10 | Independent reconstruction, discrepancies and final reconciliation |
| 11 | Reserved staging exclusion, no retained-original reuse |
| 12 | Frozen captures, parser originals and interpretation |
| 13 | Rejected and interrupted ingress originals |
| 14 | Emergency directory and its prior supporting originals |
| 15 | Original custody, placement and generation assessments |
| 16 | Actual disposition, exposure and independently retained consequences |

Subdivisions 2, 4, 6, 8, 9, 10, 12, 13, 14, 15 and 16 use four fixed 256 KiB slots in the listed product order, with multiple related subordinate components contained through a counted directory of the Y0 format when required.

An explicitly named independently issued act retains its own indexed position.

For subdivision 8, the two partial directories take the first 16,904 bytes of slot zero. The remaining bytes in that slot are reserved for their earlier membership and observation directory.

For subdivision 9, the first and second slots contain the separately constructed 131,072-byte maximum ordinary decision image and independent retained decision image, respectively. The third contains the 64-byte compact envelope and its actual independently established refusal relationship. The fourth contains the relevant image-construction observations.

For subdivision 7 the fixed physical subtotal is:

```math
96+24,576+304+493+2,080+4,096=31,645.
```

The supporting directory in its remaining extent follows the finite Y0 format, with at most 256 earlier original relationships.

The favourable selection uses complete protected Y4 containers 1–10, 12, 15 and 16. Keep 11, 13 and 14 reserved for their own purposes.

The individual 256 KiB limits are narrower than the shared planning encoder’s 32 MiB ceiling. Prevent an oversized original at the applicable retention boundary without attributing it to the encoder.

### Y5 — Specification originals

Y5 contains 32 ordered 256 KiB source extents, then four 1 MiB specification-register and interpretation directories and four 1 MiB independent verification and precedence directories.

The original source selection supports up to 32 independently identified source items. An item exceeding 256 KiB must be selected through separately declared, individually identified contiguous source extents within that count, with an immutable original-length and ordering relationship.

The exact unaltered source bytes remain necessary. The division cannot change normative precedence or supply an omitted input.

Use the [original Y0 inventory form](#y0-inventory-split) separately in each of the eight directories, with earlier directory-local references, at most 256 members and offsets within that 1 MiB container. Require authoritative original bytes and the complete applicable selections before use.

The worked favourable assumption charges the full 16 MiB.

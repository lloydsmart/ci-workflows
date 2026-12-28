# Original inventory

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Acquire before filtering. Preserve original orders, original and effective settings, independently established absence and every mapping. Start from the [inventory producer contract](../git-inventory-producers.md). The member amendments and specific supplier rules below govern the general logical bodies. [Physical storage](catalogue.md) narrows what the restricted example can admit.

- [Acquisition, sender custody and inventory bodies](#acquisition-sender-custody-and-inventory-bodies)
- [Typed tables and original sources](#typed-tables-and-original-sources)
- [Member amendments, proposals and order](#member-amendments-proposals-and-order)
- [Directory obligations and adverse coordinates](#directory-obligations-and-adverse-coordinates)
- [Original suppliers and success boundary](#original-suppliers-and-success-boundary)

## Acquisition, sender custody and inventory bodies

These are logical input limits. Apply the typed table widths and opening rules below for their representation. The physical example accepts a strictly smaller source domain. No other case borrows its slots.

### Original acquisition and sender authority

Source generations

The restricted profile reserves distinct generations for:

- Candidate.
- Trusted policy capture.
- Up to three comparison-history captures.
- Up to sixteen independent event snapshots.

This gives 21 source-generation positions.

The corresponding current and event-time historical ref envelopes have a maximum population of 17.

Individual source identities remain distinct where bytes happen to agree. Physical immutable storage sharing requires a separately established correspondence and lifetime relationship.

Snapshot acquisition

Staged acquisition requires the actual index identity, exact acquired index, object format, stage-zero membership, mode, object identity and retained content.

Working acquisition requires tracked and eligible untracked membership, applicable ignore rules and inputs, directory observations, file types, before-and-after observations and retained bytes.

Both require the actual index and unfiltered working-root checks for.gitleaks.toml and.gitleaksignore, including relevant descendants and dangling root links.

Raw member kinds are directory, regular, symbolic link, gitlink, other and unavailable.

Original paths use Slices with an individual upper bound of 2 MiB, subject to the cumulative acquisition allowance. The later projected path limit is 256 bytes.

A 257-byte acquired path must survive as a rejected original.

Source checks

The exact check order is:

1. Namespace completeness.
2. Object format.
3. Index integrity.
4. Stage-zero completeness.
5. Working selection completeness.
6. Ignore selection completeness.
7. Root-policy absence.
8. Tested identity.
9. Ref coverage.
10. Tag peel.
11. Object correspondence.
12. Graph completeness.
13. Event completeness.
14. Destination.
15. Expansion.
16. Proposal disposition.
17. Hook correspondence.
18. Hook EOF.
19. Capture immutability.
20. Transfer.
21. Continuing custody.
22. Canonical mapping.

Each check binds the applicable subject, original expected fact, observed fact, verifier, disposition and time.

A mode-inapplicable check is explicitly inapplicable. Missing applicable evidence is unavailable.

Outgoing operations

The source owner must control the original intended sender operation before Git filtering.

```text
Proposal =
(
 ordinal:u16,
 request:R,
 destinationAuthority:R,
 selector:Slice,
 localName:Slice,
 destinationName:Slice,
 transition:u8,
 proposed:?OID,
 observedDestination:u8,
 previous:?OID,
 forceRequested:B,
 forceEffective:B,
 lease:u8,
 expected:?OID,
 ancestry:u8,
 leaseResult:u8,
 gitClassification:u8,
 classificationReason:K,
 hookExpectation:u8,
 filterReason:K,
 authority:R
)
```

Git classifications in order are create, delete, fast-forward, forced-replacement, unchanged, stale-lease, rejected and unavailable.

A displacement occurrence carries original event ordinal, proposal member, destination name Slice, previous direct OID, complete peel, applicable displaced commit, source generation, requirement and original authority.

Repeated displacement is an occurrence collection.

The four subsequent stages are hook, pack-input, transmission and remote-acceptance.

Actual observations retain stage, result, original stage ordinal where applicable, actual bytes or other original, time and reason.

For every proposal preserve:

- Intended request and selectors.
- Actual destination and effective settings.
- Direct and peeled old and new values.
- Actual destination presence or proved absence.
- Effective force and lease decisions.
- Ancestry where required.
- Classification and reason.
- Expected hook disposition.
- Actual hook observation.

A deletion preserves its previous value and displacement obligation. It creates no invented new contribution.

A creation requires independently established destination absence.

An annotated tag preserves its direct object and complete peel.

The raw hook stream retains exact bytes, separators, actual order, EOF, partial final lines, surplus rows, omissions and relevant diagnostics.

The Git 2.43.0 transport implementation applies proposal and status handling before hook selection. Its pack construction has its own input relationships.

Consequently hook observation alone cannot establish the complete intended operation.

The scanner decision establishes coverage of the protected intended operation and applicable observed hook. Subsequent pack input, transmission and remote acceptance remain separate observations.

Remote acceptance is never an antecedent of the pre-push decision.

The actual sender must retain a final effective veto through the earliest irreversible permitted transmission. Any loss or substitution of the sender relationship suspends affected authority.

See the governing inventory authority, binding, producer limitations and operation custody records.

### Graph, inventory and bounds

Acquisition limits

| Dimension | Limit |
| --- | --- |
| Snapshot entries per capture | 10,000 |
| Cumulative acquisition pathname bytes per snapshot | 2 MiB |
| Index | 16 MiB |
| Individual snapshot content | 8 MiB |
| Simultaneously retained snapshot content | 32 MiB |
| Projected files | 64 |
| Projected inodes including root | 129 |
| Projected content per applicable projection | 1 MiB |
| Unique projected prefix bytes | 8,192 |
| Projected pathname | 256 bytes |
| Component | 100 bytes |
| Depth | 12 |
| Named refs per current or event collection | 32 |
| Updates | 16 |
| Ref bytes | 256 |
| Hook bytes | 12,288 |
| Commits | 64 |
| Git objects | 256 |
| Acquisition edges | 128 |
| Expanded tree occurrences | 1,024 |
| Expanded pathname bytes | 8,192 |
| Tag depth | 12 |
| Individual Git object | 100,000 bytes |
| Retained Git bodies | 1 MiB |
| Individual diff reply | 512 KiB |
| Retained diff originals | 64 MiB |
| Acquisition contributions | 64 |
| Proposed updates | 16 |
| Displacement occurrences | 16 |
| Event snapshots | 16 |

The retained content and original backing ceilings additionally apply across coexisting generations. Administrative reservation of more manifests does not create additional content capacity.

The applicable historical guard source is git-history.ts.

Root relationships

The bound is:

```math
1+32+16+16+16(1+32)=593.
```

The terms are the tested commit, current named refs, proposed tips, displaced roots, and one independent event anchor with up to 32 named roots at each of sixteen events.

This is an occurrence bound. It does not enlarge the 64-commit or 256-object limits.

Raw graph

Preserve the committed raw traversal order independently of the canonical order.

The committed reader inserts a commit before recursively visiting its parents. Therefore its original traversal cannot be relabelled parent-first.

For each commit retain original object bytes, tree, ordered parents, acquisition ordinal and verified object relationships.

For each tree occurrence retain original parent and path, original Git mode, OID and kind.

For each edge retain every original delta. A deletion and a mode-only change remain observable even if they create no added-text contribution.

The SHA-256 maximum RawEdge is:

```text
source:R                  4
ordinal:u16               2
commit:OID               33
parent:?OID              34
parentOrdinal:u16         2
tree:OID                 33
previousTree:?OID        34
delta:R                   4
state:u8                  1
                         147
```

The corrected 128-cell allocation is 18,816 bytes. The increase is 2,432 bytes per retained population.

Modified pairs and deltas

Let f_i be the number of regular-file occurrences associated with commit i.

```math
\sum f_i\le1,024.
```

For each positive integer k, let v_k count commits with at least k regular files.

The number of relevant edges among those commits is bounded by:

```math
\min(128,v_k(v_k-1)/2)\le8v_k.
```

Consequently:

```math
\sum_{(i,j)}\min(f_i,f_j)\le8\sum f_i\le8,192.
```

Reserve 8,192 modified-pair response descriptors.

Each file occurrence can participate in at most 63 other commit relationships and one root relationship. Therefore the conservative delta bound is:

```math
64(1,024)=65,536.
```

The individual diff cap and the cumulative 64 MiB retained-original cap apply independently. The latter is an owner-accepted additional availability restriction. It does not follow from the pair bound.

The original diff request, exact response and independently reconstructed hunk boundaries must survive. Preserve pathname, mode, starting line, fragment ordinal, literal added bytes and their original association.

The committed patch verifier is the historical reference for checking hunks against both original blobs.

Canonical ordering

For history:

1. Establish the complete required graph.
2. Select a commit whose parents have all been emitted.
3. Resolve simultaneous eligibility by smallest original acquisition ordinal.
4. Emit its root or stored parent comparisons in stored parent order.
5. Sort changed new pathname bytes unsigned and lexicographically.
6. Retain hunk order within each path.
7. Assign consecutive global occurrence ordinals.

For snapshot mode, order by unsigned original pathname bytes.

Retain the checked raw-to-canonical bijection. Repeated content remains repeated.

The proposed acquisition-ordinal tie-break is deterministic. Exact historical correspondence remains a protected comparison question.

Canonical inventory

```text
Fragment =
(
 rawOrdinal:u16,
 canonicalOrdinal:u16,
 edge:u16,
 parent:u16,
 path:V[256],
 mode:u32,
 startLine:u32,
 fragment:u16,
 length:u32,
 digest:D,
 sourceOrdinal:u32,
 disposition:u8,
 reason:K
)
```

```text
InventoryBody =
(
 mode:u8,
 sourceGenerations:D,
 candidate:D,
 scannerPolicy:D,
 refCollection:D,
 graphCollection:D,
 eventCollection:D,
 proposalCollection:D,
 hookCollection:D,
 edgeCollection:D,
 mappingCollection:D,
 rejectionCollection:D,
 eligibilityCollection:D,
 constraints:D,
 edgeCount:u16,
 fragments:[Fragment]13,
 pathBytes:u32,
 projectedBytes:u32
)
```

The fixed length is 429 bytes. Fragment length is 63 plus actual path bytes.

Snapshot edge and parent ordinals are zero. Historical edge ordinals start at one. Root parent ordinal is zero. Stored parent ordinals start at one.

Original source lines start at one. An empty-directory witness uses mode 040000, pathname., start line zero, zero content length and its own established witness identity.

The source ordinal selects the original acquisition member through the verified source-generation and mapping relationships.

Disposition codes are required, refusal-only and rejected.

| Domain | Edges | Contributions | Maximum literal bytes each | Executable assignments |
| --- | --- | --- | --- | --- |
| Successful | 12 | 12 | 4,096 | One per eligible occurrence |
| Complete refusal-only | 12 | 13 | 4,097 | None |
| Excessive declaration | Outside either bound | Outside either bound | Outside either bound | None |

The complete refusal-only domain includes simultaneous count and size excess.

An early, independently established excessive declaration can produce an intake refusal while retaining the declaration and actual prior prefix.

An indispensable original already acquired beyond its mandatory representable domain requires a lock if the original cannot be completely retained.

The published R4 restrictions govern the twelve-edge restriction, including refusal.

### Displacement

The literal maximum contains at least the following.

| Field | Bytes |
| --- | --- |
| Proposal member | 58 |
| Destination slice | 66 |
| Previous SHA-256 OID | 33 |
| Twelve SHA-256 peel OIDs with count | 398 |
| Displaced commit OID | 33 |
| Subtotal | 588 |

This exceeds a 512-byte cell by 76 bytes before the other required relationships.

Removing one duplicate endpoint would leave 555 bytes.

The combination is plausible within the existing depth guard. the history inventory and limits, graph and additions, independent coverage contract permits up to twelve tag-processing iterations before the required commit.

Earlier-root construction

| Offset | Field | Width |
| --- | --- | --- |
| 0 | Event ordinal | 2 |
| 2 | Proposal Member | 58 |
| 60 | Destination Slice | 66 |
| 126 | Previous OID | 33 |
| 159 | Displaced-root Member | 58 |
| 217 | Source opening R | 4 |
| 221 | Required B | 1 |
| 222 | Authority R | 4 |

```math
2+58+66+33+58+4+1+4=\boxed{226}.
```

The 226-byte form is a successful SHA-256 body. The SHA-1 equivalent occupies 214 bytes.

The referenced earlier root must contain the original direct target, ordered peel, applicable commit, verified source-opening relationship and original authority.

The source opening or independently issued namespace must already exist. A source-terminal identity containing the displacement cannot be used as its antecedent.

The shared model proposed bounded alternative: place a mandatory one-byte variant discriminator outside the normal body.

| Variant | Occupancy before any fixed-cell padding |
| --- | --- |
| Successful applicable SHA-256 root | 227 |
| Successful applicable SHA-1 root | 215 |
| Adverse SHA-256 form with absent root, independent failure R and K | 175 |
| Adverse SHA-1 equivalent | 163 |

The adverse form replaces the 58-byte root member with a four-byte earlier failure reference and two-byte diagnostic.

All fit within 512 bytes.

Non-applicability must be distinguished from failed required acquisition by its variant and authority evidence. A required displacement with no applicable original root cannot support success.

The 226-byte body alone does not establish the size of a complete variant. Use the typed source, proposal and displacement rules below.

## Typed tables and original sources

### Typed table contract

Use one canonical table descriptor for each separately charged table. The following fields are ordered.

| Field | Type |
| --- | --- |
| Table namespace | `F` |
| Source opening or earlier owner | `R` |
| Member kind | `u16` |
| Cell width | `u32` |
| Maximum count | `u32` |
| Populated count | `u32` |
| Generation | `F` |
| Storage | `Slice` |
| Ordered member identity collection | `D` |
| Applicable original authority | `R` |

Total descriptor body **152 bytes**.

The table locator's length must equal the selected cell width multiplied by the reserved count when a complete fixed allocation is used. Populated members are precisely `0` through `count−1`.

An unused cell is entirely zero. The table descriptor binds the selected physical width even where the logical member is shorter.

Use the following table-kind order. The maximum physical widths retain [Packed evidence and witness atoms](scanner-accounts.md#packed-evidence-and-witness-atoms).

| Kind | Table | Maximum members | Cell bytes |
| --- | --- | --- | --- |
| 1 | Snapshot | 10,000 per capture | 256 |
| 2 | Named ref | 32 per envelope | 768 |
| 3 | Root occurrence | 593 | 768 |
| 4 | Delta | 65,536 | 384 |
| 5 | Diff descriptor | 8,192 | 64 |
| 6 | Commit | 64 | 2,304 |
| 7 | Git object | 256 | 128 |
| 8 | Expanded tree | 1,024 | 384 |
| 9 | Raw edge | 128 | 147 |
| 10 | Raw contribution | 64 | 384 |
| 11 | Proposal | 16 | 1,536 |
| 12 | Displacement | 16 | 512 |
| 13 | Hook observation | 16 | 128 |
| 14 | Acquisition observation | Two per snapshot member | 64 |
| 15 | Delivery vector | At most 26 per applicable actual transfer | 32 |
| 16 | Receipt settlement | One per funded transfer position per account | 4 |

For unqualified table fields in the following amendments, modes are `u32`, local counts and ordinals are `u32`, states are `u8`, clocks are `T`, collection links are earlier typed `R` values, and reasons are `K`.

A successful original without a diagnostic has `K=0` only where its enclosing state explicitly permits success. An adverse required observation has a non-zero applicable reason.

The physical cell is the concatenation of its logical fields and enough zero bytes to reach the fixed width. Reject any non-zero unused byte.

### Original acquisition and sender custody

### Snapshot tables

Preserve 21 source-generation positions for one candidate, one trusted policy, three comparison-history captures and sixteen event snapshots.

Each snapshot has a 256-byte header and 10,000 256-byte member cells, as in the logical register.

A shared contract snapshot cell contains, in order:

- Raw ordinal.
- Original pathname Slice.
- Member kind.
- Mode.
- Size `u64`.
- Optional OID.
- Optional content Slice.
- First and final acquisition-observation ordinals.
- Original capture `R`.
- State and reason.

The largest logical form is 199 bytes. Physical padding fills the remainder.

An acquisition-observation cell contains device, inode, mount, size, modified time and changed time, each eight bytes, then mode `u32`, pass `u8`, state `u8`, reason `u16` and tick `u64`. The owning capture supplies the common clock.

This is 64 bytes. The before and after observations occupy separate cells. The physical pair is charged independently in [Controls, contingency and exposure](control-and-recovery.md#controls-contingency-and-exposure).

The snapshot header binds the opening, actual index original, mode, object format, membership, capture authority, clock, applicable ignore evidence, original checks, terminal and custody. Represent the header through its fixed fields and earlier typed original references. No capture receives a successful terminal before those relationships exist.

The historical bounds remain:

- 10,000 entries including applicable directory observations.
- 2 MiB cumulative acquired pathname bytes.
- 16 MiB index.
- 8 MiB individual input.
- 32 MiB simultaneous retained snapshot content.
- 64 projected files, 129 projected inodes including the root.
- 1 MiB applicable projected content.
- 8,192 unique projected prefix bytes.
- 256 projected pathname bytes, 100 per component, depth 12.

A 257-byte acquired path requires retention through its original Slice. It cannot be truncated into the projected grammar.

Require the actual index identity, stage-zero integrity and object correspondence for staged capture. Require tracked and applicable untracked selection, actual ignore rules, directory membership and file observations for working capture.

Retain the independent index and unfiltered working-root checks for scanner configuration and ignore overrides, including invalid and dangling root relationships.

Use [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) 22 ordered checks. Distinguish inapplicable checks from absent applicable evidence.

### History, objects and ordering

Preserve the committed reader's original acquisition behaviour, subject to additional original-authority requirements.

The [history acquisition implementation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/git-history.ts#L329-L522) establishes the raw insertion order, tag peeling, ordered parent relationships, deltas and separate empty-edge operands.

Retain the following bounds:

| Quantity | Limit |
| --- | --- |
| Current or event ref envelopes | 17 |
| Named refs per envelope | 32 |
| Updates, proposals, displacements, event snapshots | 16 each |
| Ref bytes | 256 |
| Hook bytes | 12,288 |
| Commits | 64 |
| Git objects | 256 |
| Acquisition edges | 128 |
| Expanded tree occurrences | 1,024 |
| Expanded pathname bytes | 8,192 |
| Tag peel depth | 12 |
| Individual Git object | 100,000 bytes |
| Retained Git bodies | 1 MiB |
| Individual diff reply | 524,288 bytes |
| Cumulative retained diff originals | 67,108,864 bytes |
| Acquisition contributions | 64 |

Retain distinct original acquisition and canonical orders.

The raw commit order follows acquisition, including insertion before recursive parent traversal. Canonical comparison order emits a commit only after its parents. Break simultaneous eligibility by smallest original acquisition ordinal. Emit stored parents in their original order. Order changed new pathnames by unsigned bytes and retain hunk order within each pathname.

A snapshot orders by unsigned original pathname bytes.

Every mapping is a checked bijection over its applicable population. A zero contribution, skipped entry or repeated byte sequence cannot replace a missing member.

Proposed member amendments:

| Member | Ordered logical content |
| --- | --- |
| Ref | Opening, raw ordinal, original name Slice, direct OID, root Member, authority, disposition, reason |
| Root | Opening, root kind, source ordinal `u16`, direct OID, `[OID]12` peel, `?OID` commit, `?OID` tree, authority, state, reason, failure `r` |
| Delta | Earlier edge namespace, raw ordinal, original old and new pathname relationships, optional old and new member coordinates, modes, optional OIDs, disposition, diff-descriptor ordinal or absent, reason |
| Commit | Original object coordinate, commit OID, tree OID, `[OID]63` parents, traversal ordinal, original header observation, state, reason |
| Object | Algorithm, type, OID, original body Slice, correspondence `R`, state and reason |
| Tree member | Opening, raw ordinal, parent ordinal or absent, original path Slice, mode, OID, kind, original object coordinate, state, reason |
| Contribution | Earlier raw-edge Member or explicit snapshot variant, raw ordinal `u16`, path Slice, mode, start line, fragment ordinal `u16`, content Slice, original source coordinate, witness kind, state, reason |
| Hook observation | Opening, raw ordinal, proposal ordinal or absent, actual-byte Slice, result, original stage ordinal, EOF disposition, observation time, reason |

The earlier edge namespace in the delta table identifies the independently reserved raw-edge ordinal. It cannot require an already constructed RawEdge containing that delta table.

Use the 64-byte diff descriptor in [Packed evidence and witness atoms](scanner-accounts.md#packed-evidence-and-witness-atoms) line 2121. Bind every request ordinal to an earlier retained request original. Preserve the response and independently reconstructed added hunks against both original blobs. The [patch verifier](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/git-history-patch.ts#L27-L76) remains a historical reference.

The commit's 63 maximum SHA-256 parent OIDs occupy `2+63×33=2,081` bytes. Its remaining metadata must fit the remaining 223 bytes. Use compact earlier coordinates rather than inline original bodies.

The 64-byte ref envelope cannot inline two maximum SHA-256 OIDs. Charge the independently obtained tested-root relationship in the earlier root table. The envelope uses its opening, namespace, object format, populated count, tested-root coordinate, membership identity and explicit completeness disposition.

The root occurrence bound is:

```math
1+32+16+16+16(1+32)=593.
```

This is an occurrence allowance. The 64-commit and 256-object safeguards independently remain in force.

The 8,192 modified-pair and 65,536 delta bounds remain [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) analytical upper bounds. The cumulative diff-original restriction applies independently. At 128 maximum-sized replies it is exhausted exactly.

### Outgoing operations

The authoritative source owner must establish the approved request and effective sender operation before Git filtering.

The Git 2.43.0 transport source establishes the relevant ordering. It applies force and lease-related status processing before invoking the pre-push hook, and the hook writer omits several classified updates. [Status processing and hook invocation](https://github.com/git/git/blob/564d0252ca632e0264ed670534a51d18a689ef5d/transport.c#L1379-L1391) · [Hook filtering and record production](https://github.com/git/git/blob/564d0252ca632e0264ed670534a51d18a689ef5d/transport.c#L1293-L1312).

Preserve the original approved sender, destination, effective settings and complete selector expansion. The original proposal collection includes filtered and rejected proposals.

Retain [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) Proposal field order, with the following additions.

- Explicit previous and proposed peel collections, each at most twelve OIDs.
- Separate original observations of source resolution, effective force, lease evaluation and destination state.
- Original expected hook disposition distinct from actual hook observation.
- Separate pack-input, transmission and remote-disposition stage relationships.

The additional peel arrays occupy at most 796 bytes together. Their backing and all associated original references must fit the selected 1,536-byte cell before accepting the proposal.

A creation requires proved absence of the destination. A deletion retains the previous direct value, applicable lease and displacement obligation. A forced replacement retains both the requested and effective force decisions. A rejected lease cannot become an authorised replacement.

A prior destination value does not automatically select a historical root or end traversal. The independently established event authority determines the required displaced roots and event snapshots.

Multiple destinations, mirror mode, implicit matching and any ambiguous expansion remain unavailable in the initial restricted direction.

The hook observation consists of the actual original bytes, separators, order, EOF, partial extent, diagnostics and proposal correspondence. An empty stream can establish an empty hook delivery only against an independently established expected stream. An empty operation requires its own proof.

A successful pre-push judgement precedes any separately authorised irreversible sender use. Pack inputs and the effective sender must remain under custody and final veto to that boundary. Remote acceptance is a subsequent outcome.

### Displacement

Replace an inline peel with the earlier-root construction from [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies).

| Variant | Meaning | SHA-256 bytes | SHA-1 bytes |
| --- | --- | --- | --- |
| 1 | Required, verified displaced root | 227 | 215 |
| 2 | Required root absent | 175 | 163 |
| 3 | Peel failed | 175 | 163 |
| 4 | Direct target unverified | 175 | 163 |
| 5 | Independently established non-applicability | 175 | 163 |

Use the one-byte variant followed by the [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) successful body. In variants 2–5 replace the 58-byte root Member with an earlier observation `R` and diagnosis `K`.

For variant 5, `required=false` and an independently established non-applicability observation are mandatory. Variant 5 cannot represent a missing required acquisition.

The earlier root must have its own `SO`, table namespace, actual direct target, peel, applicable commit, authority and original observation. It must precede the displacement. The subsequent source terminal and source-generation digest may incorporate both.

The full literal inline maximum is 588 bytes. The displacement cell is 512 bytes. The earlier-root substitution therefore resolves a real representational overflow.

A change of an earlier root, its opening, generation, peel or proposal relationship invalidates the displacement despite unchanged destination text.

Repeated displacements of the same name retain their different event ordinals, original proposals and authorities.

### Canonical scanner inventory

Retain [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) InventoryBody and Fragment order.

Thirteen typed digest fields are mandatory, including explicitly empty applicable collections. For an inapplicable collection use a distinct typed inapplicable original identifying the authority and reason. An inapplicable collection cannot be substituted for a verified empty applicable one.

The fixed inventory body is:

```math
1+13(32)+2+2+4+4=429.
```

Each fragment occupies 63 bytes plus its actual pathname.

The `Fragment` representation retains:

- Raw and canonical ordinals.
- One-based history edge and parent ordinals where applicable.
- Exact pathname and mode.
- Start line and fragment ordinal.
- Literal length and digest.
- Original acquisition ordinal.
- Disposition and reason.

Snapshot edge and parent fields are zero. A historical root comparison has parent ordinal zero. A real source line begins at one.

The empty-directory occurrence uses pathname `.`, directory mode `040000`, start zero, zero literal content and its own independently established empty-directory witness identity.

For successful required fragments use disposition 1 and reason zero. Use disposition 2 for a complete refusal-only product and 3 for a rejected member, with the corresponding non-zero reason.

The restricted domain remains:

| Domain | Edges | Contributions | Maximum individual literal | Exercise |
| --- | --- | --- | --- | --- |
| Successful-size | ≤12 | ≤12 | 4,096 | One fresh eligible exercise per occurrence |
| Complete refusal-only | ≤12 | ≤13 | 4,097 | None |
| Excessive declaration | Beyond either complete domain |  |  | Prevent further unsupported intake |

A genuine empty snapshot contains one required directory occurrence. Each historical edge without additions receives a separate directory occurrence.

A 13th edge is outside the complete restricted domain even with a small contribution count.

The complete refusal inventory maximum is:

```math
429+13(63+256)=4,576.
```

The successful-size maximum is 4,257 bytes. The physical 16,384-byte inventory allowance remains a defensive bound. It does not authorise a 4,577-byte canonical inventory under this grammar.

The 13-by-4,097 refusal case contains 53,261 literal bytes. Retain its input relationships without creating executable positions.

A pre-acquisition declaration exceeding the selected domain can produce a definitive intake refusal where the actual declaration and complete earlier prefix survive. An indispensable acquired original which cannot be retained produces L.

## Member amendments, proposals and order

### Table namespaces

Reserve a table opening before any member can depend on its identity.

`TableOpen = H("table-open",ownerD || namespaceF || generationF || kind:u16 || width:u32 || maximum:u32 || authorityD || parentDirectoryD)`

The parent directory is an earlier typed ordered list of authorised parent table openings and generations. It can be an established empty list.

Member identity:

`H("member",TableOpen || kind:u16 || ordinal:u32 || logicalMemberBody)`

The complete 152-byte descriptor follows construction of the members. Its member collection digest binds the ordered member identities.

Use all [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) maximum counts and fixed widths. A table-local coordinate means a `u32` zero-based ordinal in the single earlier declared parent table for that field. Only explicitly nullable coordinates accept `ffffffff`. No coordinate can identify its own future terminal.

In an adverse positive-shaped cell, missing mandatory information must use an earlier independently indexed adverse original. Define an earlier exception directory containing:

`tableOpenD, ordinal:u32, variant:u8, adverseOriginal:R, validPrefix:r, acquiredExtent:r, K`

Variant 1 unavailable, 2 partial, 3 contradictory, 4 independently proved inapplicable.

It is established before final member construction. A member using this escape has exactly `adverseOriginal:R` followed by zero padding to the selected cell width. The exception directory determines interpretation. An unlisted cell cannot use the escape. The adverse original retains the entire actually acquired extent and every earlier achieved relationship.

Use this escape for kinds 1–15 only. Kind 16 has its own fixed settlement states.

This prevents the invention of a positive OID, completion or complete object solely to populate a fixed cell.

### Exact member amendments

The following replaces the ambiguous coordinates in [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources). Fields are listed in encoding order. Primitive widths and names retain the logical register. `o` means `u32` local coordinate, `o?` uses the absent sentinel. `state,K` is the actual state and applicable diagnostic.

| Kind | Required body and resolution |
| --- | --- |
| 1 Snapshot | [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources), first/final observation `o?` in kind 14 of this capture. Capture R is the earlier raw immutable capture, never the completed snapshot table. Maximum 199. |
| 2 Named ref | Opening R, raw `u32`, name Slice, direct OID, root Member, authority R, state, K. Maximum 172. |
| 3 Root | Opening R, root kind `u8`, source ordinal `u16`, direct OID, ordered peel `[OID]12`, nullable commit and tree OIDs, authority R, state, K, failure `r`. Maximum 517. |
| 4 Delta | Earlier edge namespace F, raw `u32`, old and new `?Slice` paths, old and new `o?` in the declared previous/current expanded tree, old and new `u32` modes, old and new `?OID`, disposition `u8`, diff `o?` in kind 5, K. |
| 5 Diff | [Packed evidence and witness atoms](scanner-accounts.md#packed-evidence-and-witness-atoms) 64-byte descriptor. Request ordinal resolves the earlier request collection. Edge and delta ordinals identify pre-reserved relationships, never a subsequent completed edge digest. |
| 6 Commit | Original kind-7 Member, commit OID, tree OID, `[OID]63` ordered parents, traversal `u32`, header observation R, state, K. Maximum 2,216. |
| 7 Git object | Algorithm `u8`, object type `u8`, OID, original body Slice, correspondence R, state, K. Maximum 108. Algorithm must agree with OID and source format. |
| 8 Tree | Opening R, raw `u32`, parent `o?` in the same earlier-opened tree namespace, path Slice, mode `u32`, OID, kind `u8`, object `o` in kind 7, state, K. |
| 9 Raw edge | [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies). Source R resolves the earlier opening. Delta R resolves the earlier kind-4 manifest, with independently pre-reserved edge ordinal. Maximum 147. |
| 10 Contribution | Variant `u8`, source Member, raw `u16`, path Slice, mode `u32`, start `u32`, fragment `u16`, content Slice, source `o`, witness `u8`, state, K. |
| 11 Proposal | [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) below. |
| 12 Displacement | [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) below. |
| 13 Hook | Opening R, raw `u32`, proposal `o?` in kind 11, original bytes Slice, stage result `u8`, stage ordinal `u32`, EOF disposition `u8`, T, K. |
| 14 Acquisition | [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) 64-byte before/after observation with signed modification and change times. |
| 15 Delivered vector | Original object F, kind `u16`, holder P, effect flags `u32`, actual sequence `u64`. Exactly 32 bytes. |
| 16 Settlement | Admission, receipt, ownership and dispute bits, one byte each, under [Admission and independent comparison](delivery.md#admission-and-independent-comparison). |

Contribution variants are snapshot file 1, snapshot directory 2, historical hunk 3 and historical directory 4. File sources resolve kind 1, directory sources resolve the earlier snapshot manifest or edge relationship, and historical sources resolve kind 9. For a directory without a natural table member, source Member is the independently established one-element typed directory-witness table under tag 98. It cannot be substituted by a nonexistent file member.

A directory's source ordinal is the actual directory-witness ordinal.

An absent previous tree on a root edge requires absent parent OID, parent ordinal zero, absent previous-tree OID and no old member. A real parent requires its stored ordinal and old tree identity.

An addition has no old pathname, member or OID, with absent mode zero. A deletion has the analogous new absence. An actual modification requires both. A mode-only change retains both sides. Diff absence is permitted only where no original diff was required.

A tree root has absent parent ordinal. Every subordinate parent must be an earlier established directory in its namespace. Reject cycles and references outside populated membership.

### Snapshot header

Within the 256-byte snapshot-header allocation, use:

- Opening R, original index `r`, actual mode `u8`, object format `u8`.
- Membership table R, acquisition table R, authority R, clock R.
- Ignore evidence `r`, check collection R, terminal R, custody R.
- Generation F, member count `u32`, acquired pathname bytes `u64`, retained content bytes `u64`.
- Membership D, observation D, checks D, custody D.
- Zero padding to 256.

An absent index is permissible only on an explicitly inapplicable or independently adverse route. Stage-zero staged membership requires it.

The favourable terminal follows all required source checks, including the 22 checks of [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies). The header follows that terminal and cannot serve as an antecedent of its own membership.

### Ref envelope

Use precisely:

`opening:R, namespace:F, format:u8, namedCount:u32, testedRoot:o, membership:D, completeness:u8, Z[2]`

Total 64 bytes. The tested-root coordinate addresses the earlier kind-3 table. A missing required tested root uses the adverse exception construction. No fabricated tested root is permitted.

### Boundary cases

- Valid empty Slice has its real region, generation, extent and content identity.
- Absent nullable Slice has presence zero and no Slice body.
- A raw member outside its generation is rejected before dereference.
- An embedded original supplied as a ledger R fails target-kind verification.
- Non-zero padding or a populated cell beyond the declared count invalidates the representation.
- A 257-byte acquired pathname remains in its original capture and fails the 256-byte projection guard.

An earlier table allocation is a hard upper bound on physical occupancy. It does not confer permission to acquire an unsupported member.

### Proposal and displacement

Retain the complete [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) Proposal body through its final authority R.

Append:

`previousPeel:[OID]12, proposedPeel:[OID]12, sourceResolution:R, effectiveForce:R, leaseObservation:R, destinationObservation:R, senderAuthority:R, settings:R, hookF:F, packF:F, transmissionF:F, remoteF:F`

The four F values are independently reserved stage identities. No actual future outcome belongs in the proposal.

The earlier actual classification and expected hook fields are present only following independent establishment of the pre-filter original proposal and applicable status processing.

Actual stage records follow the proposal:

`proposal:Member, stage:u8, reservation:F, actualOrdinal:?u16, result:u8, actualOriginal:r, observed:T, reason:K`

Stages are hook 1, pack-input 2, transmission 3 and remote disposition 4.

Classify a changed effective proposal or destination as requiring new operation authority. A submitted substitute inventory does not change the original operation.

The [repository's independent inventory requirements](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/git-inventory-producers.md#decision-a--minimum-information-guarantees) remain governing. The historical review recorded the pinned Git [selection and status processing](https://github.com/git/git/blob/564d0252ca632e0264ed670534a51d18a689ef5d/transport.c#L1374-L1398) and [hook filtering](https://github.com/git/git/blob/564d0252ca632e0264ed670534a51d18a689ef5d/transport.c#L1290-L1318). The hook omits applicable classified proposals. Its output cannot establish the complete original proposal set.

### Destination and displacement

Apply the following total distinction.

| Destination fact | Proposal previous OID | Displacement |
| --- | --- | --- |
| Proved absent | Absent | No displacement member. Retain explicit non-applicability in the proposal's destination observation. |
| Known direct previous value, displacement required | Present | Variant 1 if established, 2 or 3 for an adverse root. |
| Known direct previous value, displacement independently inapplicable | Present | Variant 5 with independent non-applicability observation. |
| Claimed direct value whose authenticity is unverified | Present only as the observed claim | Variant 4, no positive displacement credit. |
| No trustworthy direct value, target unresolved | Absent | Earlier adverse destination original. No positive displacement member. |

Use [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) earlier-root successful body, with the shared contract one-byte discriminator. The successful form occupies 227 or 215 bytes. The adverse form occupies 175 or 163 bytes when a direct OID exists.

An unknown direct target cannot use an all-zero Git OID. A protocol deletion or absence representation must first be interpreted into its logical variant.

A deletion creates no invented new tip. A forced replacement preserves requested force, actual effective force, old direct value, new direct value and the independent displaced-root requirement. A stale lease rejects the affected proposal. A filtered proposal remains a genuine earlier proposal. Equal destinations at different event ordinals retain distinct displacements.

A failed tag peel retains the complete observed peel prefix and original failure.

Every pack-input change after validation prevents sender use until independently authorised reassessment under the applicable operation. The veto persists through the earliest independently actionable transmission. A later remote refusal cannot reverse an earlier actual transmission.

### Inventory and ordering

Retain [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) exact 429-byte fixed structure and Fragment layout. The thirteen digest operands in their original order remain mandatory.

For an applicable empty collection use its established typed empty collection identity. For an inapplicable collection use:

`H("inapplicable",Text[32](collectionName) || authorityD || basisD)`

An unknown applicable collection has no favourable identity.

Use the acquisition order established from the original authoritative capture. A history's canonical order is:

1. Emit only commits whose parents have already been emitted.
2. Choose the smallest raw acquisition ordinal among eligible commits.
3. Preserve stored parent order.
4. Order changed new paths by unsigned bytes.
5. Preserve hunk order within a path.
6. Assign consecutive global canonical occurrence ordinals.

The [published reader](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/git-history.ts#L415-L522) records acquisition before recursively visiting parents. The typed contract preserves that relationship separately.

`rawOrdinal` is the acquisition-contribution ordinal. `sourceOrdinal` resolves its earlier original source coordinate. `canonicalOrdinal` begins at zero.

The canonical Fragment digest for an ordinary literal is SHA-256 of the exact literal bytes. For the empty-directory occurrence retain the independently established dedicated empty-directory identity using the existing `empty-directory-v1` byte domain. Its physical zero-length literal Slice separately retains the actual empty-byte digest.

The historical [directory construction](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/git-history.ts#L448-L475) distinguishes those identities.

| Domain | Inventory | Exercise |
| --- | --- | --- |
| Empty directory | 493 bytes | One genuine directory occurrence |
| Twelve maximum paths | 4,257 | At most twelve if otherwise eligible |
| Thirteen maximum paths | 4,576 | Refusal only |
| Thirteen literals of 4,097 | 53,261 literal bytes | Refusal only |
| Fourteenth contribution | Outside grammar | Prevent declared excess |
| Thirteenth edge | Outside grammar | Prevent declared excess |
| Literal of 4,098 | Outside grammar | Prevent declared excess |

The existing ten-thousand-entry snapshot, 64-commit, 256-object, 128-edge acquisition, 1,024 expanded-tree, 8,192 modified-pair, 65,536 delta and 64 MiB retained-diff limits remain individually applicable. The 593-root allowance is an occurrence bound.

No favourable interpretation follows from an oversized physical inventory allocation.

## Directory obligations and adverse coordinates

### An earlier empty-directory obligation

### Directory witness table

Add proposed table kind **17**, `directory-obligation`, under the existing tag-98 collection carrier.

This is an explicitly selected extension to [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) table-kind register. It requires its own approved interpretation. No existing v1 or earlier private reader implicitly understands it.

Use one table per accepted source relationship requiring an empty-directory exercise.

- Maximum members per such table is one.
- Fixed physical cell width is 96 bytes.
- Its only populated ordinal is zero.
- The source owner is an earlier completed snapshot manifest or an earlier completed raw-edge relationship.
- The source relationship has already established the applicable absence of file or hunk contributions.
- Each independently required empty edge receives its own obligation.

The exact cell is:

| Offset | Width | Field |
| --- | --- | --- |
| 0 | 1 | Version 1 |
| 1 | 1 | Variant, snapshot 1 or edge 2 |
| 2 | 2 | Earlier raw edge coordinate, `ffff` for snapshot |
| 4 | 4 | Earlier source manifest or raw-edge table R |
| 8 | 4 | Independent empty-membership or no-addition observation R |
| 12 | 4 | Applicable projection and policy authority R |
| 16 | 4 | Custody relationship R |
| 20 | 4 | Directory mode, octal `040000` |
| 24 | 1 | Path byte, ASCII `.` |
| 25 | 1 | Witness kind 3, directory EOF |
| 26 | 2 | Fragment ordinal zero |
| 28 | 4 | Start line zero |
| 32 | 32 | Source relationship D |
| 64 | 32 | Dedicated empty-directory content identity D |

Literal length is implicitly zero for this kind. The actual zero-length literal extent has its own Slice and ordinary empty-byte digest.

Use [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) `TableOpen`, member construction and the shared contract 152-byte descriptor. The directory table requires a distinct earlier opening, source generation and namespace. Its parent directory names the earlier relevant source table. The logical member preimage resolves the four R relationships to their original logical identities.

The dedicated empty-directory content identity retains the existing `empty-directory-v1` byte domain.

A kind-10 directory contribution now uses this actual kind-17 Member and source ordinal zero. It cannot use the missing snapshot member zero or its own subsequently constructed inventory.

For an originally empty source use the following history.

1. Establish the actual staged index, complete raw membership and root checks.
2. Establish the genuine zero-member snapshot table and completed snapshot manifest.
3. Establish the independent empty-membership observation.
4. Establish the one-member directory-obligation table.
5. Establish the kind-10 contribution and earlier source mapping.
6. Establish canonical inventory and occurrence.
7. Establish scanner expectation, assignment, held original and release.
8. Observe the actual runtime directory and consumption independently.

The runtime witness must resolve the originally held mounted directory, independently established initial and final emptiness, exactly one dot and dot-dot, enumeration and the correct zero-return EOF.

The source obligation cannot prove step 8.

### Original discovery and filtering

Use the following precedence.

| Earlier facts | Required treatment |
| --- | --- |
| Genuine complete empty staged membership and consistent discovery | Eligible for the earlier directory obligation |
| Missing actual index, original membership or required root check | No successful empty source |
| Candidate or trusted configuration independently verified absent | Preserve positive absence |
| Acquisition exception | Preserve acquisition failure at the actual stage |
| Acquired loader result invalid or unavailable | Fail applicable stage 8 verification |
| Missing or inconsistent discovery at initial policy verification | Stage 8 where first detected |
| Mandatory independent target lost after successful earlier verification | Stage 11 where scope resolution first requires it |
| Original non-empty source filtered to zero | Reconcile the original source. Refuse the false empty interpretation |
| Material incompatibility between the originals | Preserve the contradiction and withhold affected credit |
| Known originally empty change set | Preserve established emptiness |
| Failed comparison acquisition | Preserve the failure and applicable widening with unknown change set |

A genuine empty task selection still requires the independently discovered unconditional repository scanner target.

Retain [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) 22 ordered source checks, including the actual index, working root relationships, descendants, dangling links, ignore evidence where applicable, source custody and mapping.

Use separate local capture membership mapping at the source terminal and final contribution mapping after kind-17 and kind-10 construction. The source terminal cannot require the later scanner inventory whose creation depends on that terminal.

The [published planner](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/planning/index.ts#L134-L248) and [coverage rules](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/policy/coverage.ts#L86-L124) remain relevant to the earlier distinctions.

### Adverse typed coordinates

**Supplement [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order).**

Retain the typed contract earlier exception directory for kinds 1–15. Extend it to kind 17 where an actual attempted obligation member requires an adverse carrier. Such a carrier grants no successful directory exercise.

For the ref envelope, select the following explicit alternative.

- A required missing tested root reserves the applicable original root occurrence position.
- Populate that position with a kind-3 adverse cell under the earlier exception directory.
- Bind the genuine original observation of the missing tested root.
- The envelope's tested-root coordinate addresses that populated adverse cell.
- Set completeness to false and retain the adverse source check.
- Neither a fabricated OID nor a positive tested-root relationship is permitted.

If there is no independently established attempted root relationship and no adverse original, the mandatory envelope cannot be completed. Use actual earlier failure or L according to custody.

Use these coordinate rules.

| Coordinate | Permitted target |
| --- | --- |
| Snapshot observation | Earlier populated kind-14 member of the same capture |
| Tree parent | Earlier populated directory member of the same kind-8 table opening and generation |
| Tree object | Earlier populated kind-7 member in the declared object table |
| Delta old/new | Declared earlier previous/current tree membership respectively |
| Diff | Earlier populated kind-5 member, when required |
| Contribution source | Declared earlier source Member of the required variant |
| Snapshot directory | Kind 17, snapshot variant |
| Historical directory | Kind 17, corresponding edge variant |

For same-tree parents require strict earlier population within the open table. The closing table digest cannot serve as the member's parent authority.

A reserved but unpopulated cell, wrong generation, later parent, unknown mandatory coordinate or closing-manifest dependency invalidates positive resolution.

Retain [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) 199-byte maximum snapshot member, 172-byte named ref, 517-byte root, 2,216-byte 63-parent SHA-256 commit, 108-byte Git object and 64-byte ref envelope.

For the exact kind-10 field sequence in [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order), the required body occupies 211 bytes, within its 384-byte cell. The directory source addition does not change that body width.

Preserve a raw 257-byte path in its independently authorised original acquisition. Refuse its 256-byte projection.

### Original outgoing inventory and actual sender

Retain [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) prospective hook, pack, transmission and remote identifiers and its five displacement variants.

The earlier proposal must bind pre-filter selection, destination, applicable direct value, full original proposal, lease, requested and effective force, source resolution and actual sender authority.

Actual filtering, hook delivery, pack input, earliest actionable transmission and remote result are subsequent distinct originals.

The historical review recorded the pinned Git source's [pre-hook matching and status processing](https://github.com/git/git/blob/564d0252ca632e0264ed670534a51d18a689ef5d/transport.c#L1374-L1398) and [hook filtering](https://github.com/git/git/blob/564d0252ca632e0264ed670534a51d18a689ef5d/transport.c#L1290-L1318). The hook can omit classified proposals.

Consequently:

- Empty hook delivery cannot establish an empty operation.
- A deletion retains its applicable old direct value and displacement.
- Each separate repeated displacement retains its own original ordinal.
- A failed tag peel retains the direct value and actual peel prefix.
- A stale lease rejects the corresponding proposal.
- A changed effective proposal or destination requires new operation authority.
- A changed pack input prevents reliance on the old validation.
- The actual sender must remain controlled through the earliest independently actionable transmission.
- Remote refusal cannot recall an earlier irreversible transmission.

These obligations follow the [independent inventory producer contract](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/git-inventory-producers.md#decision-a--minimum-information-guarantees).

### Coordinate conversion

Retain [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame), [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) and the proposed earlier kind-17 member from [Directory obligations and adverse coordinates](original-inventory.md#directory-obligations-and-adverse-coordinates).

Use the following exact mappings.

| Field | Coordinate rule |
| --- | --- |
| Table member | Zero-based populated ordinal within its independently identified earlier opening and generation |
| Kind-9 raw edge member | Local ordinal $e$ |
| Historical edge relationship | $e+1$, after verifying the corresponding raw edge and actual relationship |
| Kind-17 edge variant | Earlier raw kind-9 **local** ordinal $e$, `u16` |
| Kind-17 snapshot variant | `ffff` in its earlier-edge field |
| Canonical Fragment historical edge | One-based relationship $e+1$ |
| Fragment snapshot edge | Zero |
| Stored parent relationship | One-based original stored-parent position |
| Root comparison parent | Zero, with absent parent OID and previous tree |
| Fragment snapshot parent | Zero |
| Kind-10 source ordinal | Earlier local source member ordinal, including zero for the single kind-17 member |
| Canonical contribution ordinal | Zero-based traversal position |
| Original contribution ordinal | Zero-based acquisition position |

The historical edge relationship here identifies the original corresponding edge. A parent-first permutation changes its traversal position, preserving the underlying original edge relationship and mapping.

A kind-17 edge coordinate is meaningful only with the independently established edge variant and original table relationship. For the restricted source domain it must be below the populated count and cannot equal the snapshot sentinel.

Tree-parent coordinates resolve within the same earlier opened kind-8 table and generation, with an earlier populated directory member. The scalar ordinal alone cannot establish generation identity.

Preserve the typed contract exception-directory construction. A genuinely adverse attempted member has an earlier adverse original, the specific table opening and ordinal, its adverse variant, applicable earlier prefix and acquired extent, and non-zero reason. Its physical cell carries the adverse reference and zero padding. It does not become positive membership.

Use source-terminal membership before derivative inventory construction. Final contribution mapping comes later. A runtime witness can establish actual consumption only after the independent earlier source and assignment relationships exist.

## Original suppliers and success boundary

### Original inventories and sender custody

The governing [operation custody contract](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/operation-custody.md#L7-L21) requires a genuine operation authority and original scope before filtering.

| Source | Authoritative original |
| --- | --- |
| Staged snapshot | Actual protected index, its original membership, root and relevant configuration relationships |
| Working tree | Actual authorised working-tree root, relevant index and inclusion/ignore relationships, original entries and capture observations |
| Committed snapshot | Tested object identity, independently established acquisition and source correspondence |
| Complete history | Original tested refs, roots, objects, commit topology, parent order, trees and edge scope |
| Outgoing update | Actual authorised sender request, destination, update settings, proposed changes and independently observed hook/update correspondence |

Select the complete candidate and trusted-policy captures separately. C3 retains the 22 [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) checks per capture, including actual original authority, index/root, descendants, links, ignores, membership, mapping and custody.

A positive empty capture requires affirmative original evidence. Filtering a non-empty original to zero does not establish empty input.

For history, preserve the original named-ref set, tested OIDs, root occurrences, stored parent order, object closure, complete tree relationship, acquisition order and actual diff responses. Unsupported object formats, unverified alternates, replacement semantics, ambiguous history or partial acquisition cannot obtain full-history credit.

For outgoing updates, retain every ordered proposal and displacement with actual old and new object identities, destination identity, matching settings, deletions, force decisions, applicable lease values and actual tag relationships.

A repeated displacement remains a distinct operation occurrence. A tag requires its actual object and required resolution under the selected policy. Invented branch-only equivalence is unavailable.

A deletion retains the original update authority even where it supplies no new executable contribution. A conditional lease requires the actual authorised expected original and enforcement through last use. Force, lease, destination or update changes invalidate the affected earlier authority unless independently authorised as a fresh operation.

The sender must retain the actual request and material under exclusive applicable custody through the last actionable use. Match the independently observed update stream, multiplicity, order and termination against the original. Refuse ambiguous, unsupported or unobservable sender routes.

A hook observation cannot recover an earlier unknown request.

### Inventory construction

Keep [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) kinds 1–16, [Directory obligations and adverse coordinates](original-inventory.md#directory-obligations-and-adverse-coordinates) kind 17, the association dictionary kind 18 and the catalogue kind 19.

Every table has a separate earlier tag-156 opening with actual owner, namespace, generation, kind, width, maximum, authority and earlier parent-directory identity.

A member's identity is the [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) `member` construction over its actual opening, kind, ordinal and resolved logical body. A future table descriptor cannot establish its opening.

C4's amended source subjects are:

- 0 candidate, 1 accepted source generations, 2 completed snapshot manifest.
- 3 actual positive file-membership or independently proved empty-membership observation.
- 4–5 empty-directory opening and descriptor, applicable only to an originally empty source.
- 6–7 projection authority and path/literal custody.
- 8–10 kind-10 opening, original contribution collection and descriptor.
- 11–15 mapping, eligibility, rejection, original ordering and independent comparison.
- 16–28 the thirteen [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) inventory fields in declared order.
- 29–34 the inventory body 60, header 9, occurrence 10, expectation 12, scope 13 and identity 14.
- 35–39 scanner manifest, generic work, generic scope, intent and dispatch permission.
- 40–47 the selected actual operand obligation, held original, initial membership or extent, actual read/enumeration, EOF, final membership or extent, witness check and coverage.

For a non-empty regular file, kind 10 resolves the actual earlier kind-1 snapshot member. Its original pathname, mode, literal and processing relationships survive.

For an originally empty source, issue kind 17 with its actual 96-byte cell, earlier snapshot or raw-edge source, original absence observation, projection authority, custody, directory mode, `.` pathname and directory-EOF witness. The later actual mounted directory must independently establish initial and final emptiness, dot entries and subsequent EOF.

The original source terminal contains local source membership mapping. Final contribution mapping follows the contribution and source obligations. This avoids a source-generation cycle.

### Larger scope and numerical semantics

Retain the earlier restricted logical direction:

- At most twelve executable contributions in its successful domain with the reviewed 4,096-byte per-contribution restriction.
- A separate complete refusal-only domain through thirteen contributions and 4,097 bytes on its stated facts.
- At most twelve original edges in that restricted comparison.
- A conditional 64 MiB cumulative retained-diff obligation.

Thirteen contributions of 4,097 bytes produce 53,261 literal bytes. This can be a complete refusal history. It cannot become thirteen successful execution positions.

The restricted catalogue's selected physical population is narrower. The larger logical direction remains a future separately costed population, including independently paid physical observations, history graph, complete negative domain and cumulative evidence. Scale-1 remains unadopted.

Preserve acquisition order and canonical contribution order as two verified bijections over the same original population.

For the current compatibility reference select the historical acquisition order for consequential interpretation. Retain parent-first canonical ordering as the separately identified comparison projection. A successor change in consequential order requires owner approval.

For counts `255,2,1` the first excess occurs at ordinal one with attempted sum 257 and retained subtotal 255. Under `1,2,255` it occurs at ordinal two, attempted 258, retained 3.

Preserve same-edge pathname insertion differences independently of commit order. Stop cumulative addition at the first attempted sum above 256. Continue classifying every remaining position.

A unique independently attributable positive can contribute once through a dispute under the accepted numerical rules. Conflicting individually valid amounts have no unique quantity. A disputed zero cannot establish a checked negative. A positive numerical contribution cannot establish complete processing.

### Table openings

There is one tag-156 owner for every selected ordinary table.

| Table kind | Owner of opening | Owner of descriptor |
| --- | --- | --- |
| 19, supplier projection $i$ | C30 A(24) $i$ | C2 G$8+i$.3 |
| 14, capture $a$ | C3 G$32a+4$.0 | Same G.5 |
| 1, capture $a$ | C3 G$32a+3$.0 | Same G.5 |
| 17, originally empty source | C4 G4.5 | C4 G5.5 |
| 10, contributions | C4 G8.5 | C4 G10.5 |
| 15, sender and receiver | T69, T70 | T71, T72 |
| 16, settlement | C20 $4a$ | C20 $4a+1$ |
| 18, semantic field | C21 $4(f-1)$ | C21 $4(f-1)+1$ |
| 15, newly necessary later receiver vector | C28 receiver field 0 | C28 receiver field 21 |

The side and group are those of the applicable C20/C21 constructor. The last row is conditional on newly acquired vector evidence. It does not duplicate an established original.

For non-vector ordinary tables establish three independently funded supplementary originals, in this order.

1. Exact earlier table scope, class 4, tag 105.
2. Actual table authority, class 1, tag 95.
3. Independent access observation, class 2, tag 105.

The earlier protected custody must already resolve to its actual 103 or authenticated bootstrap crosswalk. A distinct additional custody consumes class 2, tag 103.

The three positions are required where their separately issued originals exist. If an earlier identical scope, authority or access original already covers the exact table, reference it. The positive construction below stipulates separate issuance for all three per selected table.

An ordinary opening cannot swallow an independently required scope or authority.

For transport vectors, the earlier scope is the applicable original route-template and authorised vector selection at T33, the actual authority is T37, the independent access is T39 and the receptor/custodian is T67. Sender and receiver remain separately identified under the exact corresponding scope. An additional distinct earlier original uses C32 before exposure.

For each semantic table independently obtain the earlier authorised scope, then the opening, then the actual complete enumeration observation, before issuing its 145. That enumeration observation is an additionally issued C32 class-4 original. The descriptor's `completeness` reference resolves to it. The opening remains independently present.

Use [Member amendments, proposals and order](original-inventory.md#member-amendments-proposals-and-order) owner, namespace F, generation F, kind, width, maximum, original authority and parent-directory identity in that exact order for the 138-byte tag 156.

Parent selection is deterministic.

* Kind 19 uses the established bootstrap material directory.
* Kind 14 uses the earlier source-opening directory.
* Kind 1 uses that capture's earlier kind-14 opening.
* Kind 17 uses the completed original snapshot relationship.
* Kind 10 uses the actual applicable kind-1 or kind-17 opening and source generation.
* Kind 15 uses the original route and vector authority.
* Kind 16 uses the actual earlier account scope and previous applicable view directory.
* Kind 18 uses the covered boundary and independently authorised enumeration scope.

A required empty parent list has an earlier authenticated zero-count directory. C30 G24 supplies its root. Named subject-specific G3 directories supply the subsequent selections.

A table descriptor can never supply its own opening. The completed snapshot header follows its terminal and cannot establish earlier membership.

The inherited physical table geometries remain in effect, including the two distinct Y1 captures, original 84-byte supplier members, 88-byte projected members and 144-byte logical projected members.

### Capture, scanner and planning

For each C3 capture use the [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) 32-subject order with the following explicit assignments.

* G0.4 is the earlier actual opening-custody 103. G0.5 is 111.
* G1 supplies independent initial capture-authority verification.
* G2.2 holds the actual raw index 59. G2.5 holds the completed immutable captured original 59.
* G4 precedes G3 under [Original suppliers and success boundary](original-inventory.md#original-suppliers-and-success-boundary).
* G5–26 have separate expected input at facet 0, actual observed input at 2, check 69 at 5 and separate verification at 6. An actual independent source observation with the specific snapshot form uses 101. The two table-local acquisition observations per member remain typed members.
* G27 is the operational membership observation, G28.3 the check collection and G28.5 the actual terminal 113.
* G29.3 is the source-local order and mapping directory. G29.5 is 7.
* G30.5 is continuing source custody 103, G31.5 the independent recheck 105.

Use [Original suppliers and success boundary](original-inventory.md#original-suppliers-and-success-boundary) revised C4 dictionary. The following numbers settle the overlapping claims.

| C4 G | First principal |
| --- | --- |
| 0, 1, 2 | 8, 98, 62 |
| 3 | Actual membership or original emptiness observation 105 |
| 4, 5 | Conditional 156 and 98, kind 17 |
| 6, 7 | Projection authority 95, original pathname and material custody 103 |
| 8–10 | 156, original contribution collection 98, kind-10 descriptor 98 |
| 11–15 | Mapping 67, eligibility 105, rejection collection 98, original order 98, independent comparison 105 |
| 16–28 | Thirteen inventory relationships in [Acquisition, sender custody and inventory bodies](original-inventory.md#acquisition-sender-custody-and-inventory-bodies) order |
| 29–34 | 60, 9, 10, 12, 13, 14 |
| 35–39 | Actual scanner manifest, generic work, generic scope, intent and dispatch permission |
| 40–47 | Operand requirement, held object association, initial extent, actual read relationship, EOF, final extent, span 123 and independent coverage assessment |

For 16–28 use the actual earlier typed collection or specifically named originating product. The corresponding G5 supplies the independently issued inventory-field association when the substantive original already exists. An inapplicable inventory field requires its separately established inapplicability original. A genuine empty applicable list has a typed zero-count identity.

C4 G40–45 contain the actual held-object and witnessed-operation relationships. The six resulting witness observations resolve to the original packed atoms where applicable. G46.5 alone issues 123.

The consumption and release owners are in [Attribution, verification and numerical eligibility](scanner-accounts.md#attribution-verification-and-numerical-eligibility).

C5 uses the sixteen [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) construction fields, with 135 at 9. Use 98 at fields 2, 4 and 12, the earlier acquired 59 or verified import at 5, actual absence at 7 and independent checks at 13 and 15.

C6 uses [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) opening-related eight failure originals, its separately retained 33-byte partial members and its sixteen ordered trace G subjects. Its first eight G subjects are mandatory on the favourable route. Construction failures retain the actual first failure and separately acquired continuation. Failed PFV2 processing cannot recursively commission another PFV2.

C7 retains [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) subject order, with the four [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels) channel roots in `taskDeliveries`, `taskHosts`, `scannerDeliveries`, `scannerHosts` order. Each root has its own original collection. The ordinary roots may be affirmatively empty. The scanner roots cannot be derived from the ordinary plan.

Use the actual earlier invocation, original instance, direct receipt and independently selected planner return. A byte-equivalent reconstructed planner result receives no direct-selection authority.

### Scanner intersection

The successful staged-file population is precisely the intersection of

* the single accepted regular-file membership, one-byte path and frozen scanner eligibility;
* non-empty literal length at most 65,488 for the indicated transport;
* the reviewed successful contribution restriction of at most 4,096 literal bytes;
* the actual independent pre-filter inventory, original witness, complete processing and remaining scanner conditions.

Thus the selected successful regular-file literal is **1–4,096 bytes**, further restricted by actual eligibility.

The originally empty directory case is its separately established existing branch.

A 4,097-byte file cannot obtain successful execution under this construction. Retain the complete refusal-only direction where its actual original population has separately funded support. Otherwise prevent unbacked acquisition before the relevant exposure.

The broader twelve-contribution direction, complete thirteen-contribution refusal direction, edge restrictions, larger history dependency and conditional 64 MiB retained-diff restriction remain separate. The 65,488-byte transport maximum does not enlarge scanner success.

Retain the two independently established scanner orders. Historical acquisition order remains consequential in this comparison, with the separately identified canonical comparison order.

Preserve the reviewed numerical interpretation including the different first excesses for `255,2,1` and `1,2,255`, agreeing positive attribution once through a permitted dispute, conflicting quantities, withdrawal, genuine supersession, predecessor and terminal-only rules. Zero and success require their complete favourable bases.

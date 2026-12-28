# Directed protocol

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Use [the lifecycle](native-lifecycle.md) to establish the actor and earlier protected endpoint. The directed register identifies the class. Direction, phase, actual authority, handle list and permitted body further narrow it. The specific publication sequence overrides generic transfer timing. The restricted reference selects the sequenced-packet route. Stream parsing rules apply only to their own underlying stream obligations and confer no additional route.

- [Endpoint and descriptor custody](#endpoint-and-descriptor-custody)
- [Producers, responsibilities and direct observations](#producers-responsibilities-and-direct-observations)
- [Directed classes and handle vectors](#directed-classes-and-handle-vectors)
- [Directed opening, exercise and closure](#directed-opening-exercise-and-closure)
- [Transfer identities, tickets and phases](#transfer-identities-tickets-and-phases)
- [Segmented material and stream schedules](#segmented-material-and-stream-schedules)
- [Publication precedence](#publication-precedence)

## Endpoint and descriptor custody

Use the narrower directed class where it requires fewer handles. A 120-byte nominal buffer, semantic maximum of sixteen and physical installation exposure of 26 have separate effects. The independent cleanup route must account for the full possible delivered population before acceptance or rejection.

### Transport selection

The following alternatives are historical. The byte-stream proposal and its establishment example are excluded from the restricted comparison. Use [one sequenced packet per registered CIWP message](#directed-classes-and-handle-vectors). Native operations keep their own forms.

| Interface | Preferred candidate | Reason |
| --- | --- | --- |
| TypeScript to native coordinator | Private connected Unix byte stream | Straightforward bounded framing through Node's existing stream interfaces |
| Native control transfer | Private Unix sequenced-packet socket | Message boundaries and original descriptor transfer |
| Guest observation | Narrow, separately versioned native exchange | Small fixed vocabulary and precise handle roles |
| Bulk material and private output | Bounded stream exchange with explicit credit | Avoid unbounded decoding and privileged handle exposure |
| Hosted distribution between jobs | Unresolved independently authenticated delivery | Local IPC properties cannot be extended across jobs by assertion |

A native Node addon would add ABI, distribution and trusted implementation obligations. General-purpose brokers and persistent daemons would increase the failure surface. JSON, CBOR and generated binary schemas are credible alternatives, but the small closed vocabulary makes a fixed binary representation defensible.

The cost is a requirement for exact cross-language parsing and independent conformance evidence.

### Endpoint establishment

The design phrase protected launch context describes an unsupplied responsibility.

The excluded byte-stream example assumed this sequence. Its custody questions still apply to the selected transport.

1. The prior authority admits the exact release and protected launcher.
2. The launcher establishes the initial endpoints and records every copy.
3. It starts or connects the protected TypeScript adapter with only its assigned byte-stream capability.
4. Preparation establishes the services through narrowly scoped bootstrap channels.
5. Actual service activations authenticate their final native channel after activation.
6. Verify original process identities, service memberships, roles, endpoint provenance and expected channel types.
7. Disable inherited or bootstrap paths that could substitute for an independent live peer.
8. Bind the full operation, attempt, release and contract set before consequential requests.
9. Preserve every retained manager, launcher and sender copy until independent disposal.

The Node net.Socket interface supports adopting an existing descriptor. Node's child-process stdio behaviour does not make arbitrary process pipes equivalent to a verified native control exchange.

A protected rendezvous in an independently controlled original directory is another possible design. It still requires actual native peer verification, exclusivity, original activation binding and one-use connection admission.

Neither the ordinary hosted action invocation nor an ordinary local shell currently establishes the complete arrangement.

### Peer and descriptor validation

The Unix socket interface supports credentials and original descriptor transfer. Its semantics require care.

- Creation-time peer credentials can describe the creator of a socketpair.
- Per-message credentials must be interpreted under the relevant namespace and capability rules.
- A matching UID alone cannot identify the intended activation.
- Transferring a descriptor does not extinguish the sender's reference.
- Socket ownership does not establish continuing release authority.

The Linux credential and ancillary implementation also supports verifying the kernel-returned representation rather than relying on an assumption about the exact grouping of sender control messages.

The historical observer transfers:

- Seven namespace descriptors.
- Eight additional original observation descriptors.

The total is fifteen. The historical descriptor declaration and receive checks supply an exact reference.

A maximum of sixteen is a reasonable candidate envelope. Each legal message still requires its exact permitted count and role order.

On the stated Linux x86-64 layout, fifteen descriptors occupy 60 bytes before ancillary alignment. An accompanying credential record requires its own space. The receive design must accommodate the permitted record and a detectable surplus while retaining enough resources to account for every received descriptor.

A sixteen-descriptor application ceiling is not a ceiling on all sender copies, in-flight references, receiver duplicates or kernel backing.

Require:

- Initial close-on-exec treatment.
- Exact socket type, direction and expected peer.
- Full returned ancillary validation.
- Rejection of truncation, incomplete descriptor data and unexpected credentials.
- Prompt accounting for all received handles, including those on rejected packets.
- Original-object identity, access-mode and authority checks.
- Explicit acknowledgement of verified transfer.
- No automatic replay after uncertainty.

The reviewed rustix ancillary implementation contains convenience iteration behaviour which must be assessed against the stricter protocol. Where a high-level iterator cannot expose malformed or unexpected ancillary structure adequately, use a narrowly reviewed lower-level boundary.

JavaScript should receive no native control handles. The native sender and protected establishment arrangement must enforce this property.

1. AF_UNIX/SOCK_SEQPACKET; one application record per packet.
2. SO_PASSCRED and MSG_CMSG_CLOEXEC.
3. Data capacity for the full framed record; ancillary capacity for credentials and seventeen descriptors, allowing a sixteen-descriptor maximum to be detected rather than silently accepted.
4. Immediately move every complete delivered FD into an owned clean-up bag before checking meaning.
5. Reject MSG_TRUNC, MSG_CTRUNC, malformed/alignment-overflowing headers, partial integer payloads, unknown level/type, duplicate credentials, missing credentials and empty unexpected packets.
6. Validate the aggregate delivered descriptor count. Do not claim to recover the sender’s pre-kernel grouping.
7. Match SO_PEERCRED, kernel-supplied credentials, protected activation and expected sender.
8. Validate each descriptor’s role, kind, access mode, original identity, membership, liveness and prohibited aliases.
9. Convert to typed wrappers only after raw validation.
10. On every refusal, close all owned delivered descriptors and retain charge until queued/kernel/sender copies are settled.

A controlled sender must issue one sendmsg with exactly one ordered rights vector and one application record. The receiver can prove only the delivered aggregate and ordering.

Rustix remains appropriate for maintained ordinary syscall wrappers, but not for this lossy ancillary interpretation.

### Raw descriptor boundary

The typed rustix ancillary iterator has the following limitation.

At the reviewed rustix revision, unknown ancillary messages can be filtered and partial rights payloads rounded down to complete descriptors.

[msg.rs](https://github.com/bytecodealliance/rustix/blob/643f13e6173ddcc439a5cd732c09088be1d1915a/src/net/send_recv/msg.rs#L556-L618)

That iterator is unsuitable as the only evidence of exact raw ancillary structure.

Linux also processes supplied controls before delivery. The examined WSL kernel source demonstrates collection of rights into a common file list, validation and delivery of the aggregate.

- [scm.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/core/scm.c#L69-L130)
- [scm.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/core/scm.c#L166-L237)
- [scm.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/core/scm.c#L349-L406)
- [scm.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/core/scm.c#L467-L553)

These sources establish why the sender's original control grouping cannot generally be recovered. They do not establish admission of that WSL kernel or any other runtime.

Exact ancillary arithmetic

On the selected native x86-64 Linux LP64 ABI, use a 16-byte cmsghdr, eight-byte alignment, four-byte descriptors and twelve-byte credentials.

| Payload | CMSG_LEN | CMSG_SPACE |
| --- | --- | --- |
| Credentials | 28 | 32 |
| 14 descriptors | 72 | 72 |
| 15 descriptors | 76 | 80 |
| 16 descriptors | 80 | 80 |
| 17 descriptors | 84 | 88 |
| 18 descriptors | 88 | 88 |

The native design proposed allocation is therefore 120 bytes in total.

After an aligned credentials record, the remaining 88 bytes can accommodate 18, not just 17, complete rights descriptors.

Without the expected credentials record, the same raw allocation can accommodate as many as 26 rights descriptors in a single rights control.

The proposal still permits discrimination of a valid sixteen-descriptor maximum from delivered surplus. It requires validation of actual lengths, exact cardinality and truncation flags. A cleanup owner sized to seventeen would be insufficient.

See the Linux interfaces for ancillary alignment, message reception and Unix-domain descriptor transfer.

Required ownership rule

Use the following normative procedure.

1. Establish the precise ABI and supported socket options. Exclude unsupported credential, security-label, timestamp and descriptor-bearing ancillary options.
2. Use preallocated, correctly aligned and valid writable message, data, address and control storage throughout reception.
3. Prevent concurrent mutation, cancellation or descriptor-table interference across acquisition and ownership registration.
4. Receive exactly one sequenced packet with close-on-exec acquisition. Prohibit peeking on descriptor-transfer channels.
5. Perform checked structural traversal and immediately assume unique cleanup ownership of every complete descriptor identifiable from valid delivered structures, including any separately supported descriptor-bearing control.
6. Complete safe ownership registration before rejecting the packet for semantic reasons, surplus, wrong class, unexpected credentials or excess data.
7. Reject truncation, unsupported controls, invalid alignment, malformed lengths, partial rights, duplicate credentials, missing mandatory credentials, incorrect vector counts and unexpected empty packets.
8. Validate original identity, type, access mode, membership, liveness, alias restrictions and the authorised transfer relationship.
9. Dispose of all acquired references on failure. Continue accounting for sender, manager and kernel-queued references independently.

Do not infer ownership of arbitrary integers in malformed bytes. If safe enumeration of installed descriptors cannot be established, stop the receiving authority and reconcile the affected descriptor table through independently controlled teardown.

This last case matters because the kernel's descriptor installation and subsequent message-header or output copy operations are distinct.

[socket.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/socket.c#L2842-L2877)

The GNU and musl C interfaces require separate ABI review. In particular, musl represents several socket lengths with narrower fields and explicit padding on supported 64-bit layouts. Remain within the selected C ABI, initialise required padding and verify the actual compiled layout rather than sharing an assumed C structure.

An illustrative upstream source is:

[socket.h](https://github.com/ifduyue/musl/blob/0784374d561435f7c787a555aeab8ede699ed298/include/sys/socket.h#L22-L54)

The freestanding guest cannot depend on libc's recvmsg. Any guest-side receive requirement needs the independently reviewed direct Linux ABI implementation consistent with its restricted dependency set.

Continuing peer identity

The native design instruction to match SO_PEERCRED, message credentials and the expected sender needs qualification.

A launcher-created socket pair can preserve the launcher's connection credentials while a later inheriting process legitimately sends the message.

The verified kernel source distinguishes pair establishment from message transmission.

- [af_unix.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/unix/af_unix.c#L1826-L1848)
- [af_unix.c](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/net/unix/af_unix.c#L2040-L2059)

Require the connection credentials to match the authorised creation or connection event. Require actual message credentials to match the authorised exercising process, with appropriate namespace translation, capability restrictions and independently held process identity.

Then establish exclusive endpoint custody, actual activation, original process membership and the absence of surviving unauthorised writers.

Neither credentials observation alone proves continuing authority. The controlled sender must use one ordered rights vector. The receiver can establish the delivered aggregate and its ordering within the admitted ABI.

B04 remains a genuine implementation and qualification dependency.

### Establishment, descriptor custody and activation

Protection must precede the first attributable commitment, including acquisition, installation, update and the verifier's own acquisition.

Establish protected capacity, continuing recovery authority, original backing, namespace, clock, installation and service constraints before P acts.

P establishes recovery first and execution second. Manager requests become chargeable at submission when the manager may exercise them independently.

Require an original activation relationship among:

- Exact manager and job.
- Service instance.
- Actual executable.
- Kernel-supported process identity.
- Original endpoint creator.
- Effective peer and actual sender.
- Relevant namespaces and credentials.
- Surviving inherited or queued copies.

A peer association follows the initial binding exchange and actual independent verification.

The initial service or guest message cannot depend on a peer association that the message itself is needed to establish.

The conservative manager reference retains Type=exec, ExitType=main, KillMode=process, Restart=no, no main substitution, no arbitrary control hooks and explicitly reconciled ancestor behaviour. Its effectiveness remains conditional.

Descriptor receipt

For the selected x86-64 Linux LP64 candidate, the nominal ancillary allocation is 120 bytes.

| Payload | CMSG_LEN | CMSG_SPACE |
| --- | --- | --- |
| Credentials | 28 | 32 |
| 14 descriptors | 72 | 72 |
| 15 descriptors | 76 | 80 |
| 16 descriptors | 80 | 80 |
| 17 descriptors | 84 | 88 |
| 18 descriptors | 88 | 88 |

Without credentials, a single rights control within 120 bytes can contain 26 complete descriptors.

The application accepts no more than sixteen handles in any approved vector. The cleanup owner must accommodate all 26 potentially installed handles.

The exact guest order is mount, user, network, PID, cgroup, UTS and IPC namespaces, root, current executable, payload, mount information, network information, security label, memory maps and executable-format registry.

The support variant removes the payload entry.

Attempt registration carries the original main pidfd, attempt directory, held parent, attempt kill, events, monitor directory and verified membership observation handles. Leaf registration carries the original leaf directory, parent, kill, events and membership handles.

The restricted-child observation uses its independently established process identity and approved read-only observation vector. It cannot rely on a guest-parent observation to establish the child's effective final filters.

The precise physical acquisition mechanism for that child is a remaining native supplier detail. An enlarged vector requires a new reviewed route.

On receipt:

1. Establish the exact ABI and socket-option boundary.
2. Use valid, aligned, preallocated storage throughout reception.
3. Exclude interfering cancellation and descriptor-table mutation.
4. Receive one packet with close-on-exec acquisition and without peeking.
5. Traverse the actual delivered ancillary structures.
6. Assume unique cleanup ownership of every safely identifiable installed descriptor.
7. Only then perform semantic rejection.
8. Reject truncation, unsupported controls, invalid lengths or alignment, partial rights, wrong credentials, incorrect cardinality and incorrect roles.
9. Verify original object identity, access, membership, liveness and authorised aliases.
10. Dispose of all rejected references and reconcile retained sender, manager and queued references independently.

Malformed bytes do not authorise arbitrary integer closure.

If installed references cannot be safely enumerated, stop that receiving authority and reconcile its table through independently controlled teardown.

Linux distinguishes connection credentials from per-message credential evidence, and descriptor transfer conveys references to open file descriptions. See the primary Unix domain sockets interface and recvmsg interface.

## Producers, responsibilities and direct observations

### Accounting groups and actual authorities

Accounting rows summarise actors. They do not create actors.

The 16 central groups are retained.

| Group | Accounting responsibility | Reserved actual binding roles |
| --- | --- | --- |
| 0 | Operation and actual sender | 2 |
| 1 | Attempt and decision reservation | 2 |
| 2 | Contract, installation, release and manager | 3 |
| 3 | Policy and configuration | 1 |
| 4 | Original source custody | 1 |
| 5 | Independent acquisition verification | 1 |
| 6 | Scanner expectation and central worker/host account issuers | 3 |
| 7 | Ordinary planner | 1 |
| 8 | Dispatcher | 1 |
| 9 | Provisioning | 1 |
| 10 | Capacity and independent protective owner | 2 |
| 11 | Admission observation | 1 |
| 12 | Delivery and validation observation | 1 |
| 13 | Closure reconstruction and continuing custody | 2 |
| 14 | Gate and publisher | 2 |
| 15 | Terminal and reliance functions | 8 |
|  | Central total | 32 |

Group 15 distinguishes actual receiver, authentication verifier, gate terminal observer, enclosing-attempt terminal observer, applicability authority, grant issuer, actuator and exposure observer.

Each represented assignment has the following binding reservation.

| Group | Roles | Maximum |
| --- | --- | --- |
| 0 | Requester and coordinator | 1 |
| 1 | Preparer and activation verifier | 2 |
| 2 | Execution, controlled creator, crun create and crun start | 4 |
| 3 | Independent recovery | 1 |
| 4 | Guest and restricted child | 2 |
| 5 | Worker interpreter | 1 |
| 6 | Independent host witness | 1 |
| 7 | Material and disposal verifiers | 2 |
|  | Per assignment | 14 |

Thus:

```math
32+14(14)=228.
```

This replaces the unsupported 160-binding reservation.

The reservation allows a protected coordinator to hold several compatible logical roles. All role bindings remain independently identified.

It does not permit a reporting actor to become the sole independent verifier of its own act. The manager, independent owner, actual receiver, terminal authorities and consumer actuator must retain their required separation.

A physical process shared by several roles must be assessed for common failure, mutation and credential authority. Distinct labels cannot establish independence.

Each binding reserves six indexed records for constraint, authority, actual activation, route collection, producer closure and surviving rights. Its peer and native observations are separately charged.

### Protected direct observations

The restricted reference assumes an existing independently protected observation boundary. Its physical existence remains unestablished.

| Direct observation | Necessary independent access | Effect of relevant loss |
| --- | --- | --- |
| Admission | Actual offered immutable bytes, route, permission and effective exposure gate | Prevent exposure or treat as uncertain |
| Delivery | Actual recipient bytes, endpoint, installed effects and receipt time | Unpaid or disputed delivery |
| Validation | Actual validating authority and its decision on the acquired original | Receipt cannot settle debt |
| Planner issuance | Actual protected object and selection operation | Missing original selection |
| Evaluation | Actual input, original evaluator invocation and issued object | Lock if exercise uncertain |
| Commitment | Actual irreversible operation and right consumption | No reissue |
| Migration | Original task, parent, domain and effective membership | Prevent creator authority |
| Exec and wait | Actual original process relationships and terminal kernel observations | Incomplete execution evidence |
| Consumption | Original descriptor, matching kernel operation and process | No affected consumption credit |
| Resource release | Original allocation, references and effective disposal | Capacity remains charged |
| Recovery | Original lock or act and continuous protected ownership | Lock or quarantine |
| Consumer use | Earliest irreversible exercise and continuously effective veto | Possible exposure and no retry |

An ordinary report about one of these acts is evidence of the reporting act. It cannot itself establish independent observation of the underlying act.

If the necessary independent access requires a message, that message is a charged transmission.

If it requires a new trusted daemon, privilege or enduring external principal, owner approval of that facility is required before relying upon it.

This is a decisive supplier dependency.

### Binding numbers and responsibility

Expand [Producers, responsibilities and direct observations](protocol.md#producers-responsibilities-and-direct-observations) in its existing displayed order. The central bindings are:

| P | Role |
| --- | --- |
| 1–4 | Operation, actual sender, attempt, reservation |
| 5–7 | Contract and installation, release, manager |
| 8–10 | Policy, source custody, acquisition verification |
| 11–13 | Scanner expectation, central worker issuer, central host issuer |
| 14–16 | Planner, dispatcher, provisioning |
| 17–18 | Capacity owner, independent protective owner |
| 19–20 | Admission observation, delivery and validation observation |
| 21–22 | Reconstruction, continuing custody |
| 23–24 | Gate, publisher |
| 25–32 | Receiver, authentication, gate terminal, enclosing terminal, eligibility, grant, actuator, exposure observation |
| 33–35 | Assignment coordinator, preparer, activation verifier |
| 36–39 | Execution, controlled creator, crun create, crun start |
| 40–42 | Independent recovery, guest, restricted child |
| 43–46 | Worker interpreter, host witness, material verifier, disposal verifier |

For C8 use `i=P−1`, base `20i`.

Binding 46 occupies local fields 900–919 of C8.

These are acting-binding numbers. A role whose genuine independent relationship does not exist cannot issue an affirmative record merely because its position exists.

For each act use the narrower role where the [class and handle rules](#directed-classes-and-handle-vectors) or [directed exchange](#directed-opening-exercise-and-closure) specifies one.

For independent checks of originals, use the named verifier in the relevant dictionary. Otherwise select acquisition verifier 10 for source and release evidence, activation verifier 35 for activation, host 44 for independent workload observation, disposal verifier 46 for disposal, receipt observer 20 for actual receipt verification, reconstructor 21 for settlement and gate-independent checks, and protection owner 18 for independent control.

Require actual competence, authority and independence. Where the proposed binding would verify its own act, require the earlier independently selected protection observer 18, or reconstructor 21 when 18 is itself responsible. If that relationship is unavailable or shares the prohibited failure domain, withhold the independent claim.

### Authorities

Retain the four roles.

| Programme | Responsibility |
| --- | --- |
| `ci-prepare` | Separately authorised fixed installation, identities, service establishment and teardown |
| `ci-exec` | Generic materialisation, enforcement, creation, release transition, supervision and capture |
| `ci-recover` | Independently executing original control, containment, retirement and recovery |
| `ci-guest` | Restricted startup, guest observations, held-child establishment and controlled transition |

Strict TypeScript retains policy, planning, orchestration, provisioning decisions, scanner and validator interpretation, aggregation and reporting.

Keep [Producers, responsibilities and direct observations](protocol.md#producers-responsibilities-and-direct-observations) sixteen central groups and eight per-assignment groups. Retain the 32 central and fourteen per-assignment actual binding allowance, giving at most 228.

The shared contract proposes eight independently indexed supporting records per reserved acting binding:

1. Producer constraint.
2. Authority.
3. Bootstrap relationship.
4. Actual activation or original failure.
5. Peer and endpoint collection.
6. Route collection.
7. Producer closure.
8. Remaining rights and custody.

An absent-by-design actor has no invented activation.

A shared process may hold compatible roles only under independently assessed common-failure and mutation assumptions. No actor may establish its own independent verification through a second label.

### Earlier bootstrap authority

Tag 27 uses an authority union in place of a mandatory activation field.

`AdmissionAuthority = variant:u8, original:R, activation:r`.

For bootstrap, the original identifies:

- Earlier attempt, operation and backing.
- Reserved role and actor constraints.
- Protected endpoint and creator.
- Intended peer and permitted bootstrap direction.
- Exact maximum exchange and handle vector.
- Actual independent observer.
- Expiry and remaining capability.

Activation is absent until the original exchange and independent verification have completed.

Ordinary admissions require a verified activation. Independent recovery and continuing custody require their own earlier applicable authorities.

A failed bootstrap retains the original endpoint, acquired references and pending manager obligations. It cannot establish ordinary execution authority.

Protection must precede the first affected commitment, including verification acquisition, installation, service activation and the acquisition of the protective mechanism itself.

The shared contract does not assume a new trusted daemon or privileged observer.

C7 uses [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) C7 subjects 0–47, retaining the actual `taskDeliveries`, `taskHosts`, `scannerDeliveries` and `scannerHosts` inputs in that order.

Require the original selected in-process planner return, the actual earlier invocation, independent policy provenance, exact applicable comparison fields and both endpoint relationships. Inapplicable endpoint fields require their selected, authenticated absence. An absent endpoint in a comparison that requires it cannot be represented by the staged-mode absence convention.

C8 reserves the 32 central and fourteen per-assignment roles specified in [Producers, responsibilities and direct observations](protocol.md#producers-responsibilities-and-direct-observations). Number the acting bindings through 46 in that order.

For zero-based binding index `i=P−1`, the twenty positions starting at `20i` are:

- Eight [Producers, responsibilities and direct observations](protocol.md#producers-responsibilities-and-direct-observations) positions for constraint, authority, bootstrap, activation, endpoint collection, route collection, producer closure and remaining rights.
- Four for actual process identity, executable identity, original control and independent verification.
- Four for original endpoint, creator, actual sender and independent verification.
- Four for effective authority association, issuance or receipt observation, continuing custody and independently established expiry or termination.

An absent actor has no invented activation. The worked positive input stipulates that all 46 selected roles have these genuine independently recoverable relationships, including the roles that act only after judgement.

C9 uses the 48 [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) assignment relationships in their specified order, followed by the five LT subjects and the eleven additional [C9 subjects](catalogue.md#expansion-physical-addressing-and-retained-field-orders) under the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects).

An inapplicable assignment field retains its earlier independent applicability basis. Its success-only compact reference remains zero.

The 48 compact references select the actual earlier products. The supporting subject groups do not manufacture additional workload assignments.

Keep independently established activation, original registration, migration, accepted session, physical reservation, held workload, actual authority, single-use release, execution, stream capture, original retirement, enclosure retirement and resource disposition distinct.

## Directed classes and handle vectors

### Original IPC and framing

The proposed private native framing remains version 2.

| Offset | Width | Field |
| --- | --- | --- |
| 0 | 4 | CIWP |
| 4 | 2 | Version 2 |
| 6 | 2 | Message class |
| 8 | 4 | Body length, at most 65,536 |
| 12 | 2 | Zero flags |
| 14 | 2 | Handle count |
| 16 | 8 | Direction sequence |
| 24 | 8 | Exchange identity |

Direction sequences start at one and increment exactly. Exchange identities are non-zero and unique in the initiating direction.

For the excluded stream example alone, EOF after partial delivery interrupts the original. A stream cannot supply the selected packet boundary.

A sequenced packet contains exactly one complete message. Truncation and unexpected ancillary data are adverse.

The class 16 body is:

```text
transfer:D, ordinal:u32, offset:u64,
length:u32, data[length]
```

Its maximum data length is 65,488.

The class 17 credit is:

`transfer:D, nextOffset:u64, returnedCredits:u8`

returnedCredits is exactly one in this topology.

The complete framed credit occupies 73 bytes.

A control body that carries an earlier protected product uses an ordered typed product reference consisting of record identity D, authority identity D, subject identity D and original issuance F. The receiver must already possess the original under protected custody.

A reference is prohibited where the receiver would have to infer or reacquire an unavailable original.

The upstream manager and crun operations retain their actual native wire or operation forms. Their entries in the register identify the corresponding protected operation and captured original. They do not require those programmes to implement CIWP.

### Directed control register

Use these role names:

- T — coordinator.
- P — preparer.
- E — execution authority.
- R — independent recovery.
- G — guest or designated held child.
- M — original systemd manager.
- C — controlled runtime operation.
- W — trusted worker interpreter.
- H — independent host witness.
- J — gate.
- U — consumer.

Every route binds the attempt, central or assignment subject, both actual binding identities, authorised direction, class, phase, multiplicity, expiry and independent observer.

The ordinary transfer rule in [Continuing protection and custody](control-and-recovery.md#continuing-protection-and-custody) applies individually.

Establishment and assignment

| Class | Direction | Body and permitted event |
| --- | --- | --- |
| 1 | T→P/E/R, E→R/G | Bootstrap authority, contract set, release, original endpoint, expected role, origin, expiry, issuance |
| 2 | Reverse | Original binding request, actual process and executable observations, endpoint, verification disposition |
| 3 | P/E/R→T | Endpoint inventory, constrained surviving copies, bootstrap closure |
| 4 | E→R | Session proposal, original main, parent, attempt and monitor, complete approved control vector |
| 5 | R→E and T | Registration, holder, original controls, recovery capacity and deadline |
| 6 | T→E | Session proposal, role, compatibility, budget and deadlines |
| 7 | E/R→T | Proposal, actual migration, membership, recovery and closure evidence |
| 8 | T→E | Role, selected ordinary/support/scanner counts, absence or selection basis |
| 9 | — | Reserved |
| 10 | T→E | Ordinary assignment, selection, task, scope, intent, projection, profile, mask, requirement |
| 11 | T→E | Scanner assignment, expectation, scope, inventory, occurrence, policy, intent, projection, mask |
| 12 | T→E | Support assignment, selection, obligation, applicable proof specification, mask |
| 13 | T→E/R | Assignment, accepted session, original reservation, budget, deadlines and backing |
| 14 | E/R→T | Reservation, original allocation and disposition |
| 15 | T→E | Transfer, assignment, material kind, ordinal, total length and expected digest |
| 16 | Authorised material or capture route | Exact contiguous data |
| 17 | Reverse | Exact one-frame credit |
| 18 | T→E | Transfer, final total and digest |
| 19 | E→T | Transfer, actual acquisition, protected generation and verified destination |

Class 1 contains no dependency on a future verified activation. It uses the earlier bootstrap endpoint authority.

Class 2's observed activation is verified independently before ordinary authority is enabled.

Creation, hold and release

| Class | Direction | Body and permitted event |
| --- | --- | --- |
| 20 | E→R | Original leaf, parent and approved control vector |
| 21 | R→E/T | Original leaf controls, creator exclusion and applicable deadline |
| 22 | E→R | Controlled creator, original domain and held identity |
| 23 | E→T | Wp, original OCI init, bundle, start object and observations |
| 24 | E→C | Approved guest startup request against original start object |
| 25 | G→E | Payload guest identity, observation and exactly fifteen handles |
| 26 | E→T | Verified original guest, restrictions and effective view |
| 27 | E→G | Approved inert-child specification and prior creator authority |
| 28 | G→E | Actual original child, membership and declared observation vector |
| 29 | E→T/R | PB, Wp, held original, materialisation, restrictions and live proofs |
| 30 | E→T | Support assignment, proven conditions and disposition |
| 31 | T→E | W, reservation, held original, authority, right F and expiry |
| 32 | E→T/R | Request, right, original commitment or prevention observation, disposition and T |
| 33 | E→T | Actual executable and context, original event and time |
| 34 | E→T | Verified failed exec, fixed failure reason and original event |
| 35 | E→W | Frozen capture, stream, assignment, transfer, actual total and digest |
| 36 | E→W | Transfer, actual total, digest, EOF and immutable stop disposition |
| 37 | E→H | Assignment, exercise, occurrence, consumption witness, original and proof |
| 38 | E→H | Native terminal, exec, exit/signal, streams, descendants, limits, usage and observed proof |

Class 30 has no payload meaning.

Safety and closure

| Class | Direction | Body and event |
| --- | --- | --- |
| 39 | Authorised cancellation owner→E/R | Subject, reason, request F and prevention deadline |
| 40 | E/R→T | Prevention or possible commitment disposition and independent evidence |
| 41 | E/R→T | Session admission closure and continuing obligations |
| 42 | R→T | Original leaf retirement and disposition |
| 43 | R→T | Enclosing original session domain retirement |
| 44 | Disposal authority→T | Original protected generation, references and disposal evidence |
| 45 | R→T | Complete session retirement or adverse disposition |
| 46 | Capacity verifier→T | Exact established release and remaining charges |
| 47 | Protected admission observer | Actual original admission record |
| 48 | Protected recipient observation | Actual delivery record |
| 49 | Protected validator observation | Receipt disposition |
| 50 | E/R→T | Producer's final submission sequence, admissions and residual rights |
| 51 | Protected sealer and reconstructor | Independently established seal or applicable stop observation |
| 52 | Applicable actor→designated recipient | Fixed refusal disposition with original evidence |
| 53 | Native receiver→native sender | Exchange, original subject, accepted handle roles and disposition |
| 54 | T→E/R | Session end request and terminal basis |
| 55 | E→T | Frozen capture identities, counts, digests, EOFs, first stop and native terminal |
| 56 | G→E | Support-only guest observation with exactly fourteen handles |

Classes 47–49 and 51 describe direct protected observations in this selected analytical route. They are separately indexed. Additional messages for these observations would invalidate the selected transfer calculation.

Explicit establishment and guest extensions

| Class | Direction | Ordered required body |
| --- | --- | --- |
| 57 | T→P | Installation authority, role template, service pair F, prior protection, endpoint plan, expiry |
| 58 | P→M | Manager identity, fixed operation, exact service template, original request F, activation constraint, deadline |
| 59 | M→P | Request identity, original manager response, job identity, outcome and surviving obligations |
| 60 | P→T | Original service pair, teardown disposition, manager closure and remaining copies |
| 61 | E→C | Approved create operation, original domain, bundle, controlled creator, runtime, invocation F |
| 62 | C→E | Create request, actual init, pidfd relationship, start object and result |
| 63 | C→E | Start request, actual started guest identity and result |
| 64 | E→G | Release right, W, held identity, actual actuator, commitment bound, generation and expiry |
| 65 | G→E | Original transition observation, right, held child, disposition, observed T |
| 66 | T→P | Fixed teardown authority, service pair, closure basis and deadline |

The logical register makes class 65 a charged positive payload-path observation.

It is an observation of the prescribed transition. It cannot move the actual commitment boundary later.

Reports, correction and central closure

The worker and host position packages each bind their respective original report and terminal, original release and occurrence, admission and original predicate evidence.

They are individually sent W→J and H→J.

The release-list submission is E→J.

Each central account issuer sends one header and one end to J. The worker aggregate and host aggregate are two further independent transmissions to J.

Thus the central scanner account allowance is six.

A correction is sent by the preselected correction issuer to the original authorised recipient or dedicated reconciliation authority. An enduring correction authority must have been explicitly preselected when the original service can retire earlier.

The actual producer closure requires both the last permitted submission and independent verification that no surviving sender, queued copy or delayed operation retains exercise authority.

Class 50 alone cannot establish this fact.

### Route classification

Retain the four-programme architecture, [producer roles](#producers-responsibilities-and-direct-observations) and [assignment and capture requirements](native-lifecycle.md#assignments-protected-reuse-and-capture).

The following classification is mandatory for the restricted comparison.

| Relationship | Treatment |
| --- | --- |
| CIWP control | Exact 32-byte header plus 112-byte registered earlier-product reference, unless an explicit alternative follows |
| CIWP data | Class 16, actual header, 48-byte transfer prefix and literal data |
| CIWP credit | Class 17, actual 73-byte frame |
| Native manager, runtime or creator relationship | Independently charged native relationship with its actual original operation |
| Direct observation | Independently protected original append or indivisible consumption, no fabricated message |
| Indirect observation | An earlier explicitly charged message and actual receipt |

The original reference is exactly `recordD,authorityD,subjectD,issuanceF`.

A reference cannot deliver an unavailable original. The receiver must already have independently established access and lawful custody.

The analytical native relationship uses a separately supplied typed original containing the native operation kind, initiating actor, recipient or controlled object, relevant actual native original, applicable prior authority, actual effect, time and outstanding rights.

The typed contract does not specify a synthetic native operation as an actual systemd or crun message.

### Existing classes

Retain [Directed classes and handle vectors](protocol.md#directed-classes-and-handle-vectors) ordered fields and the shared contract exact 31-opening order.

- Classes 1–3 establish bootstrap evidence. Class 1 relies on an earlier endpoint authority. Class 2 supplies the actual observed association. Class 3 closes the bootstrap prefix.
- Classes 4–8 require earlier activation, proposal and independent registration as applicable.
- Class 9 remains reserved.
- Classes 10–19 use the actual scanner, ordinary or support subject and the separate reservation authority.
- Classes 20–38 preserve original creator, guest, release, stream and host observation relationships.
- Classes 39–46 retain separately funded containment and retirement authority.
- Classes 47–49 and 51 are direct observations in the selected comparison.
- Classes 50 and 52–57 retain their earlier product meanings with the closure restriction below.
- Classes 58–59, 61–63 and the actual creator transition are native relationships.
- Class 60 is the protected preparer result.
- Class 64 is the release transition request.
- Class 65 is the independently identified transition controller's actual observation. It cannot establish payload execution by itself.
- Class 66 is the earlier authorised teardown request.

For each route, the immutable ticket specified below also identifies the initiating exchange, expected response class or no response, maximum multiplicity, connection generation and relevant phase. Acknowledgements use the exact initiating exchange. An independently observed receipt does not authorise a discretionary extra message.

Use the [Endpoint and descriptor custody](protocol.md#endpoint-and-descriptor-custody) attempt controls, leaf controls and ordered guest vectors. Require the actual applicable cardinality, at most sixteen accepted handles.

The restricted child comparison supplies its independently observed process control, namespace, root, executable, effective restriction and descriptor evidence through the earlier original. Physical acquisition of that evidence remains B04.

### Added classes

The following is the complete added CIWP register for this comparison. All have zero handles. Their bodies are the 112-byte earlier-product reference except class 77.

| Class | Sender → receiver | Underlying earlier original | Phase and maximum |
| --- | --- | --- | --- |
| 67 | W → J | Worker package | 11, one per issued payload assignment |
| 68 | H → J | Host package | 11, one per issued payload assignment |
| 69 | E → J | Original scanner release list | 11, one per scanner assignment |
| 70 | Central worker issuer → J | Worker header | 4–11, once |
| 71 | Central worker issuer → J | Worker end | 11, once |
| 72 | Central host issuer → J | Host header | 4–11, once |
| 73 | Central host issuer → J | Host end | 11, once |
| 74 | Central worker issuer → J | Scanner aggregate delivery | 11, once |
| 75 | Central host issuer → J | Scanner aggregate host observation | 11, once |
| 76 | Preselected correction issuer → original recipient or designated reconciler | Correction proposal | 11–12, eight globally |
| 77 | Authorised publisher → U | Actual 512-byte publication | 14, once |
| 78 | Preselected continuing authority → original recipient | Retirement, exclusion or emergency original | 15–16, separately funded |

Classes 67–77 have no positive application-level reply in this comparison. They require independent receipt and validation observations. An adverse report, invalid package or failed transfer retains its actual original disposition.

Class 78 is only available where the selected route explicitly requires communication. A direct observation does not consume an actual class 78 admission.

Class 50 closes the identified actor's earlier ordinary evidential submissions. Its declared prefix excludes its own admission. It lists all subsequently permitted restricted closure routes, including the applicable classes 43–46, teardown controls and any independently preselected continuing-custody authority. Ordinary evidence cannot be submitted through those routes.

The final independent actor-closure original follows actual extinction of these residual rights or independently verified containment.

The eighteen remaining class numbers through 96 have no implied permission. Unselected classes, including any further class, are unavailable.

### Directed IPC

Select [Directed classes and handle vectors](protocol.md#directed-classes-and-handle-vectors) CIWP version 2 with the exact 32-byte header.

| Byte offset | Field |
| --- | --- |
| 0 | ASCII `CIWP` |
| 4 | Version `u16=2` |
| 6 | Message class `u16` |
| 8 | Body length `u32`, maximum 65,536 |
| 12 | Flags `u16=0` |
| 14 | Handle count `u16` |
| 16 | Direction sequence `u64` |
| 24 | Exchange identity `u64` |

Sequence starts at one for each directed connection generation and advances exactly. Initiating exchange identities are non-zero and unique within that direction. A reply uses its genuine initiating exchange.

The selected private endpoint is a sequenced-packet endpoint. One packet is one candidate receiver occurrence. Actual native operations retain their original forms.

For compatibility analysis, a stream reader must delimit one header and precisely its declared body. A subsequent stream byte belongs to the next framing obligation unless independent original evidence establishes that the preceding occurrence was itself malformed, overlong or otherwise bounded differently.

This scope grants no additional stream transport route.

Retain the following body forms:

- Class 16 uses LT `D`, ordinal `u32`, offset `u64`, length `u32` and a non-empty literal of at most 65,488.
- Class 17 uses LT `D`, next offset `u64` and returned credit `u8=1`.
- A registered control uses `recordD, authorityD, subjectD, issuanceF`, exactly 112 bytes.
- Class 77 carries the actual 512-byte publication.
- All other class and direction meanings remain [Directed opening, exercise and closure](protocol.md#directed-opening-exercise-and-closure) and [Directed classes and handle vectors](protocol.md#directed-classes-and-handle-vectors), amended by [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases).

The maximum class-16 frame is 65,568. Class 17 occupies 73 bytes. The ordinary registered control occupies 144 bytes. Publication occupies 544 bytes.

Class 9 and unselected classes remain unavailable.

Preserve distinct LT, MT, AD and PG identities and their original preimages from [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases).

A class-17 credit uses its own MT, direction, admission, delivery and receipt, with a protected association to the initiating data MT. No additional identifier is inserted in its 41-byte body.

For native control, preserve the actual earlier proposed request or response under [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases). Actual submission, consequential effect, manager disposition, surviving capability and subsequent response are later, independently attributable observations.

Class 9, unselected classes and unselected transports are unavailable.

The LT, MT, AD and PG use [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases) different identities.

- LT identifies the original logical material or frozen capture and its actual chunk schedule.
- MT identifies one authorised prospective directed message.
- AD identifies the actual admitted immutable offer and authentic admission ordinal.
- PG identifies exclusive physical receipt backing and its actual lifetime.

The registered route entry, earlier authority, phase, backing and original product precede MT and offer as applicable. The specific class-77 rule controls prospective MT. Actual AD follows the complete immutable offer.

A reverse credit has its own MT, AD, exposure, receipt and original custody. It references the actual initiating data ticket without changing the 41-byte credit body.

## Directed opening, exercise and closure

The control number names a relationship. Its number does not set admission time. In particular control 83 precedes authoritative transfers 76–79, and the actual account headers precede the position submissions. Use the chronological admission table below.

### Directed exchange convention

Retain [Directed classes and handle vectors](protocol.md#directed-classes-and-handle-vectors) 32-byte native framing.

Use the [class 16 and class 17 bodies](protocol.md#directed-classes-and-handle-vectors). A normal control conveying one earlier protected product uses the 112-byte typed reference:

```math
(recordD,authorityD,subjectD,issuanceF).
```

A proposed reference-control message therefore occupies 144 framed bytes.

The referenced product must already be available under independently established shared custody. The receiver verifies that exact original before relying on the reference.

For the analytical route, select one earlier protected control product per reference-control transmission. Its fields and permissible event are the corresponding [Directed classes and handle vectors](protocol.md#directed-classes-and-handle-vectors) row. The referenced product's actual original and dependency graph remain charged separately.

A receiver lacking the original requires a separately funded transfer or refusal. A reference cannot distribute unavailable evidence.

The manager and crun retain their actual native operations. Their listed classes designate the protected relationships for accounting. A 144-byte logical control reference does not establish the size or number of actual manager or runtime messages.

Direction sequences start at one per unidirectional connection. Exchange identities are non-zero and unique in each initiating direction. An acknowledgement identifies its exact initiating exchange.

Reject unknown class, wrong direction, wrong phase, invalid length or handle count, duplicate sequence, gap, replay, unsupported role, stale generation or expired authority.

An independently observable actual effect remains accountable even if its request was invalid.

### Explicit reference opening

The following is a proposed bounded analytical construction using the logical register amended 31-opening allowance.

Use the logical register role letters. A numeric entry is a class number. Native association subkinds are separately named below.

| Admission | Direction and class | Required earlier effect |
| --- | --- | --- |
| 1 | T→P 1 | Pre-existing protected preparer endpoint and authority |
| 2 | P→T 2 | Actual preparer identity and endpoint observation |
| 3 | P→T 3 | Verified preparer association and bootstrap copy inventory |
| 4 | T→P 57 | Fixed service-pair authority |
| 5 | P→M 58 | Association request |
| 6 | M→P 59 | Association result |
| 7 | P→M 58 | Descriptor-negotiation request |
| 8 | M→P 59 | Negotiation result |
| 9 | P→M 58 | Completed protected association |
| 10 | P→M 58 | Recovery-service establishment |
| 11 | M→P 59 | Original recovery job and disposition |
| 12 | M→R 58 | Original recovery-service startup |
| 13–15 | T→R 1, R→T 2, R→T 3 | Actual recovery bootstrap and endpoint closure |
| 16 | P→M 58 | Execution-service establishment under earlier protection |
| 17 | M→P 59 | Original execution job and disposition |
| 18 | M→E 58 | Original execution-service startup |
| 19–21 | T→E 1, E→T 2, E→T 3 | Execution bootstrap and endpoint closure |
| 22–23 | E→R 1, R→E 2 | Direct E/R association |
| 24 | T→E 6 | Exact session proposal |
| 25 | E→R 4 | Original attempt registration vector |
| 26 | R→E 53 | Actual installed-vector acceptance |
| 27 | R→E 5 | Recovery acknowledgement and independent control |
| 28 | R→T 5 | Independently attributable corresponding acknowledgement |
| 29 | E→T 7 | Actual migration and membership observation |
| 30 | R→T 7 | Independent membership and continuing-control observation |
| 31 | T→E 8 | Role admission after accepted session |

The manager's establishment submission consumes its permissible queued creation capability at the earliest point when the manager may act independently.

The migration between admissions 28 and 29 requires the protected original registration, accepted vector, continuing independent control and one-use migration authority. Observation 29 does not retrospectively grant migration permission.

### Assignment and material route

After the opening:

| Population | Directed events | Count |
| --- | --- | --- |
| Description | T→E 10, 11 or 12 | 1 |
| Reservation | T→E 13, T→R 13 | 2 |
| Actual reservation acknowledgements | E→T 14, R→T 14 | 2 |
| Per material | T→E 15, T→E 18, E→T 19 | 3 |
| Per non-empty chunk | Authorised direction 16 and reverse 17 | 2 |

A material declaration precedes every applicable data admission and specifies the earlier original, total, transfer identity, relevant digest, count, ordered offsets and permissible recipient.

A zero-length material has declaration and closure controls, with no data or credit frame.

Successful material recognition requires all actual chunks, correct total, correspondence, original destination and verified protection through use.

The scanner reference has executable, scanner configuration and operand material. The formatter reference has executable and source. A support-only material schedule uses its independently selected non-releasing requirements.

### Domain, guest and payload

The sixteen common domain and guest controls are:

| Stage | Directed relationships | Count |
| --- | --- | --- |
| Leaf registration | E→R 20, R→E 53, R→E 21, R→T 21 | 4 |
| Controlled creation | E→controlled creator, E→R 22 | 2 |
| Create and verify | E→C 61, C→E 62, E→T 23 | 3 |
| Guest startup | E→C 24, C→E 63 | 2 |
| Guest association | E→G 1, G→E 2 | 2 |
| Guest observation | G→E 25 or 56, E→G 53, E→T 26 | 3 |

The creator transition is an independently charged native event under tag 79. It is bounded to the approved original domain and controlled creator.

For the normal payload route:

| Stage | Directed relationships | Count |
| --- | --- | --- |
| Restricted child | E→G 27, G→E 28, E→G 53 | 3 |
| Held boundary | E→T 29, E→R 29 | 2 |
| Release request | T→E 31 | 1 |
| Actual authority transition | E→G 64, G→E 65 | 2 |
| Release disposition | E→T 32, E→R 32 | 2 |
| Exec or failed exec | E→T 33 or 34 | 1 |
| Capture and host observation | E→T 55, E→H 37, E→H 38 | 3 |
| Two parser streams | Two E→W 35 and two E→W 36 | 4 |
| Worker and host packages | W→J, H→J | 2 |
| Scanner release-list submission | E→J | 1 scanner only |

Total **21 scanner controls**, **20 ordinary payload controls**.

For ordinary work class 37 carries only the selected original presentation and processing-observation relationship applicable to that validator. This amendment does not impose scanner-specific syscall observation on ordinary validators.

A support-only route has one class 30 disposition in place of the payload route.

The child-vector analytical candidate is a held child process control plus independently observed original namespace, root, executable, restriction and descriptor relationships. A positive held-child assessment requires direct verification of the actual child and effective final restrictions.

The class 28 reference route assumes those originals are already accessible to the independent observer.

**B04 remains open** because the actual child-observation acquisition and exact native vector have not been demonstrated. A guest-parent report by itself is insufficient.

The class 65 issuer is the independently identified guest transition controller for the applicable held child. It must retain the earlier observed transition and its immutable association with class 64. The controller cannot report successful payload execution merely from receiving the command.

Class 65 is susceptible to loss. Its absence requires the independently retained actual transition evidence or uncertain commitment.

### Effective release

The release right becomes spent at the earliest point at which the held guest, child or surviving intermediate holder can cause the payload action without another effective veto.

If a delayed class 64 transfer remains independently preventable, an attempted transfer can still result in proved prevention.

If a queued transfer can subsequently become effective despite cancellation, classify possible commitment from the earliest loss of effective veto.

At the commitment boundary require simultaneously:

- Exact live assignment, session, original held child and effective specification.
- Current approved authority and no effective cancellation.
- Every mandatory condition established.
- Original immutable material and input view.
- Armed independent execution observation.
- Independent recovery and continuing capacity.
- Validity before every applicable deadline.
- Actual unspent release right.
- Effective control of every competing or delayed capability.

The actual transition and consumption must have one indivisible effective boundary.

A failed exec consumes an actual committed right. Preserve the failed native event. It cannot produce a fabricated payload exit or a second release.

### Retirement and closing

Two assignment retirement controls are:

1. R→T class 42, original leaf retirement.
2. Disposal authority→T class 44, individual private material and workload backing disposition.

The parser transfer requires completed applicable native disposition and independently established leaf retirement. The assignments' original validation inputs remain protected outside the disposable leaf.

The proposed seventeen closing controls are:

| Relationships | Count |
| --- | --- |
| T→E and T→R class 54 | 2 |
| E→T and R→T class 41 | 2 |
| E→T and R→T class 50 | 2 |
| R→T class 43 | 1 |
| Disposal authority→T class 44 for common runtime material | 1 |
| R→T class 45 | 1 |
| T→P class 66 | 1 |
| P→M class 58 and M→P class 59 for each service teardown | 4 |
| P→T class 60 | 1 |
| Disposal authority→T class 44 for surviving service and endpoint relationships | 1 |
| Capacity verifier→T class 46 | 1 |
| **Total** | **17** |

Class 50 fixes the actor's last permitted ordinary submission. Independent closure also requires extinction or independently authorised containment of all remaining copies, queued sends and delayed writers.

A leaf retirement cannot establish enclosing retirement. An enclosing-domain removal cannot establish every earlier workload outcome.

Every resource disposal requires original backing, parent and applicable holder evidence. Empty descendants alone cannot establish extinction of surviving external creation rights.

Retain [Directed opening, exercise and closure](protocol.md#directed-opening-exercise-and-closure) exact directions and class-specific original requirements.

| Control range | Count | Directed relationships |
| --- | --- | --- |
| 1–31 | 31 | Exact [Directed opening, exercise and closure](protocol.md#directed-opening-exercise-and-closure) opening |
| 32–36 | 5 | Scanner description 11, reservations 13 twice, acknowledgements 14 twice |
| 37–39 | 3 | Executable 15,18,19 |
| 40–42 | 3 | Configuration 15,18,19 |
| 43–45 | 3 | Selected literal or original empty directory material 15,18,19 |
| 46–49 | 4 | Leaf 20,53,21,21 |
| 50–51 | 2 | Actual creator transition, 22 |
| 52–54 | 3 | Native 61,62, then 23 |
| 55–56 | 2 | Native 24,63 |
| 57–58 | 2 | Guest 1,2 |
| 59–61 | 3 | Guest observation 25,53,26 |
| 62–64 | 3 | Child 27,28,53 |
| 65–66 | 2 | Held boundary 29 twice |
| 67 | 1 | Release request 31 |
| 68–69 | 2 | Transition 64,65 |
| 70–71 | 2 | Release disposition 32 twice |
| 72 | 1 | Exec observation 33 |
| 73–75 | 3 | Capture and host observations 55,37,38 |
| 76–77 | 2 | Empty stdout 35,36 |
| 78–79 | 2 | Stderr 35,36 |
| 80–82 | 3 | Worker 67, host 68, release list 69 |
| 83 | 1 | Leaf retirement 42 |
| 84 | 1 | Individual backing disposition 44 |
| 85–101 | 17 | Exact [Directed opening, exercise and closure](protocol.md#directed-opening-exercise-and-closure) closing |
| 102–107 | 6 | Central 70,72,71,73,74,75 |

This table gives reservation identities. It is not an assertion that those physical position numbers are invocation order.

Where a central header is issued before account completion it declares the independently selected original account scope. Actual subsequently observed totals remain bound in the final account representation and end.

A required earlier header assertion about an unavailable future count is inadmissible.

The selected setup has twenty native relationships, eleven opening, five domain and four teardown. The remaining 87 controls are CIWP reference controls.

## Transfer identities, tickets and phases

A ticket identifies a possible future transfer. It does not establish admission, transmission or delivery.

The corresponding irreversible order is:

1. Earlier authority, backing, original and applicable endpoint capability.
2. Prospective ticket and issuance F.
3. Immutable referenced product.
4. Actual immutable offer T1.
5. Independent admission T2 against T1.
6. Actual exposure or independently observed prevention.
7. Actual receiver observation and validation.
8. Subsequent association of the ticket, product and actual admission.

A worker or host package binds its own ticket, actual earlier assignment, report, terminal, release, applicable admission of the earlier exercise and original predicate evidence. The package never contains its own later T2.

A release list binds the earlier observed release collection and its own ticket. A class 50 declaration binds the preceding closed submission sequence, its ticket and permitted remaining rights.

A correction proposal binds its earlier original admission and correction right. The actual correction admission follows the immutable offer.

A publication binds its reserved issue and independently established earlier commitment. It cannot depend on its own later delivery receipt.

Reject a proposed circular dependency before favourable admission. Preserve an actual unsolicited transmission separately.

### Bootstrap

Admission authority retains the shared contract union:

`variant:u8, original:R, activation:r`

Variant 1 bootstrap permits absent activation only for the listed bootstrap direction, exact endpoint, creator, earlier independent protection and maximum exchange. Variant 2 verified activation requires its actual prior binding. Variants 3 and 4 require the separately established recovery or continuing-custody authority.

No opening message may create the protective authority necessary to admit itself.

Before admission 1, and before acquisition of any prerequisite verifier, require the independently effective capacity and recovery original specified by [B.5's first-commitment requirement](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#who-protects-the-first-commitment).

### Four different identities

### Separate material and message identities

| Identity | Original owner | Purpose |
| --- | --- | --- |
| Logical transfer `LT` | Material or capture issuer | One original transferred material or frozen stream |
| Message ticket `MT` | Applicable route authority | One permitted prospective directed message |
| Actual admission `AD` | Independent admission observer | One actual admitted offer |
| Physical generation `PG` | Independent backing owner | One exclusive reservation and actual storage lifetime |

Use this proposed logical transfer preimage under `logical-transfer`:

`attemptD, assignmentD, subjectD, materialKind:u8, localOrdinal:u32, sourceOriginalD, senderConstraintD, recipientConstraintD, total:u64, contentD, chunkScheduleD, routeTemplateD, rightsD, expiry, transferF`

The chunk schedule is an ordered collection of `ordinal:u32, offset:u64, length:u32`. A zero-length material has a genuine empty schedule.

For capture, the earlier source is the frozen capture. Its prerequisites include actual stream identity, EOF, retained length, applicable stop and applicable leaf retirement before authoritative parser transfer.

Use the ticket preimage under `message-ticket`:

`ticketF, attemptD, subjectD, logicalTransfer:?D, routeInstanceD, class:u16, directionSequence:u64, exchange:u64, initiatingTicket:?D, componentOrdinal:?u32, maximumLength:u32, maximumHandles:u16, backingD, expiry, authorityVariant:u8, permittedReply:u16`

The route instance uses the typed contract tag-97 relationships and these additional earlier fields:

`routeTemplateD, ownerSubjectD, phase:u8, phaseEntryD, connectionGeneration:u64, permittedMultiplicity:u32, exactDirection, responseRuleD, authorityGeneration:u64`

`exactDirection` is the sender and receiver binding pair in that order.

The route template permits the operation. The ticket reserves a particular prospective message. The immutable offer follows. Actual T2 follows that offer and binds the ticket, offer, actual route, admission ordinal, authority, admission time and backing.

A ticket is neither an admission nor proof that its original was actually issued.

The physical storage identity uses [Admission and independent comparison](delivery.md#admission-and-independent-comparison) token. Bind its earlier backing, slot, generation F, capacity, actual owner, expiry and reservation F. It is fresh on every authorised reuse.

### Message relationships

Preserve [endpoint custody](#endpoint-and-descriptor-custody), [class and handle restrictions](#directed-classes-and-handle-vectors) and the [directed opening and closure order](#directed-opening-exercise-and-closure).

| Class | Required identity relationship |
| --- | --- |
| 15, 18, 19 | The same LT for the material declaration, closure and actual acquisition |
| 16 | Same LT, distinct MT, consecutive data ordinal and exact contiguous literal offset |
| 17 | Same LT, distinct reverse MT, exact initiating data MT, one returned credit and next literal offset |
| 35, 36 | Same LT for that particular frozen stream, distinct opening and closing MT |
| 53 | Actual initiating exchange and installed-vector subject |
| 64, 65 | Actual release request and independently identified applicable transition observation |
| 67–69 | Original worker, host or release-list product, earlier exercise and own prospective MT |
| 70–75 | Actual earlier account or aggregate product and corresponding central MT |
| 76 | Earlier correction right and immutable proposal, own independent MT |
| 77 | Actual earlier publication original and its own MT |
| 78 | Independently permitted continuing communication only |

The earlier issuing actor and route authority are separately verified. A product cannot contain its own future AD.

T1 and T3 retain complete original framing and actual observed extents. The 32-byte header remains separate from the control body, data prefix or credit body.

Class 16 literal capacity remains 65,488 bytes. Class 17 remains a 73-byte frame. The control reference remains 112 bytes, giving 144 framed bytes when applicable.

An empty operand retains its declaration and closure controls. An empty stdout retains its own classes 35 and 36 and its own LT. Neither requires a fabricated data frame or credit.

Class 24 is explicitly a native runtime-start relationship in the serial reference comparison, alongside the controlled creator transition and classes 61–63. Preserve the actual native form behind each relationship.

### Phase ownership

Use the [physical phase register](catalogue.md#actual-issuer-authority-verifier-and-phase) per independently identified subject and authorised role transition. The ticket binds the directed source phase. Preserve the actual event and verification phases separately.

There is no single global phase counter that advances every actor simultaneously.

| Subject | Applicable owner and phase |
| --- | --- |
| Operation and admission | Protection 0, selection 1, operation admission 2 and acquisition 3, each under its own authority |
| Scanner expectation | Independent scanner authority, 4 |
| Planner return | Planner and selection verifier, 5 |
| Activation | Applicable activation authority, 6 |
| Session and preparation | Session or workload controller, 7 |
| Hold | Original held-workload controller and independent verifier, 8 |
| Release | Single-use controller, 9 |
| Retirement | Independent recovery and disposal authorities, 10 |
| Evidence subject | Its authenticated issuer and recipient settlement relationship, 11 |
| Evaluation | Exclusive gate and applicable still-open correction subjects, 12 |
| Judgement | Independent decision authority, 13 |
| Publication | Separately authorised publisher, 14 |
| Reliance | Consumer and continuing veto authorities, 15 |
| Recovery | Independently authorised containment and recovery, 16 |

A previously completed observation may enter its own settlement phase while a different material subject remains in preparation.

Require original subject entry into the relevant phase before issuing the ticket. The phase does not itself grant authority.

Parent and enclosing deadlines, actual closure, global stop, supersession and loss of authority remain effective across subjects. Extinction of the underlying issuer's role requires a previously selected surviving correction authority.

### Exact identity bindings

Retain [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases) separate LT, MT, AD and PG identities.

| Relationship | Required earlier identity |
| --- | --- |
| Classes 15, 18, 19 | Same material LT, actual earlier material original and its full selected schedule |
| Classes 35, 36 | Same particular frozen-stream LT and its applicable earlier capture prerequisites |
| Class 16 `transfer` | LT, exact scheduled ordinal, offset and non-empty length |
| Class 17 `transfer` | Same LT, authorised reverse route, initiating data MT, next literal offset and one credit |
| T1 | Actual original offered bytes, own MT and applicable original issue |
| T2 | Own MT, earlier T1, actual AD ordinal, effective route, phase, authority, actual backing and applicable PG |
| T3 | Actual earlier raw receiver observation, receiver and applicable PG |
| Comparison | Same LT and data AD, actual T1, T3, T4, sender evidence, complete-frame extents and progress |
| Tag 124 | Same LT, T2 and original data schedule, actual sender, receiver, framing, credentials, ancillary and earlier comparison |
| Tag 131 | Actual T2/T3 or authorised adverse occurrence, PG, slot, original backing, custody and disposal |
| Credit recognition | Actual initiating data admission and its still-outstanding directional exposure, acknowledged once |

Every directed message has its own sequence, exchange, ticket and admission. Class 17 reverses the direction under an expressly selected permission. A forward-direction restriction on the material cannot silently reject the authorised reverse route.

An LT alone creates no message. An MT alone creates no admission. An AD cannot establish successful correspondence. A PG cannot prove any of the other three.

### Native operations

**Earlier native request.** Record the actual immutable proposed operation or response, original form, earlier authority, target, actor, recipient, limits, prospective identity and independently registered custody. Exclude the future effect and resulting rights.

**Later native effect.** Record the independently observed actual submission or irreversible effect, original request, relevant actual actor, target, effective time, manager or creator disposition, outstanding creation rights and supporting observation. A response corroborates only the outcome it actually establishes.

An independently actionable manager submission consumes the relevant creation opportunity when the manager may act. A later job response cannot supply retrospective authority.

A subsequent native result is its own original message under its own applicable MT. No synthetic CIWP header is charged to an actual native operation.

### Native transfer identity

Keep LT for the immutable material and schedule, MT for a prospective directed ticket, AD for an actual admission and PG for independently owned physical backing and generation.

A class-17 credit has its own reverse authority, MT and AD. Its 41-byte body retains the LT, next offset and one credit. The earlier association identifies the initiating data MT. No extra transmitted identity is added.

Use the twenty primary and twelve further effect groups of C14. A thirty-third effect has no position.

An actionable manager submission can consume creation authority before a response. Retain the actual native request, observation and effect separately, including later creation rights. A later result requires its own authorised relationship. Native activity does not acquire synthetic CIWP framing.

Use specific original products at non-G positions. Supporting observations without a more specific tag use 153 under their coordinate-specific rules.

The T18 ticket is a distinct subtype of tag 97, containing [Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases) exact ticket operands. T20 is the earlier distinct route instance under tag 97. Discriminate these subtypes by their fixed positions, with subtype byte 1 for route and 2 for ticket.

Use the immutable schedule to determine the original sender, recipient, phase and class. Data additionally requires slots 11–13 and 49–56. Publication, corrections, direct continuing observations, adverse offers, shadows and failed ingress use only their designated auxiliaries.

A direct observation receives no invented AD or full message history.

A data, credit or reference-control occurrence cannot use an unallocated auxiliary position merely because its own observation needs more supporting facts.

## Segmented material and stream schedules

[Transfer identities, tickets and phases](protocol.md#transfer-identities-tickets-and-phases) requires the immutable ordered chunk schedule before dependent T1. Its logical body is a four-byte count and ordered `u32 ordinal, u64 offset, u32 length` entries.

The 356-entry executable schedule therefore occupies 5,700 bytes. With the count at the start, ordinal 255 crosses the original 4,096-byte extent. A later stream of T1 observations cannot establish this earlier authority.

### Recommended two-segment construction

The 64-byte opening body contains revision `u16`, material kind `u8`, segment count `u8`, schedule issuance `F`, eight earlier `R` operands, total length `u64` and global entry count `u32`. The eight relationships identify attempt, assignment, subject, source original, authority, custody, backing and route template.

A segment contains a 16-byte lead-in followed by its ordered entries.

`opening:R, segmentOrdinal:u16, segmentCount:u16, firstOrdinal:u32, entryCount:u32`

Give every segment its own genuine 64-byte ledger header, issuance, earlier opening, indexed identity, chronological membership and custody. The actual segment contents occupy their own supplementary extent when wide. No ledger header is squeezed into that extent.

The 44-byte schedule closure contains opening `R`, two segment `r` values and the logical schedule `D`. Its logical identity uses the exact inherited order of the global count followed by the literal entries, excluding physical segmentation. The protected physical identity separately binds the segment originals and lead-ins.

The independent verifier must establish correct scope, generation, original content, count, segment order, contiguous offsets, unique zero-based ordinals, each non-final length of 65,488, final length, total, custody and exact independently permitted route. Empty material requires a genuinely issued zero-entry schedule. It has zero segments and no data or credit message.

The physical executable segments have the following exact occupation.

| Segment | Ordinals | Entry bytes | Lead-in | Occupied |
| --- | --- | --- | --- | --- |
| 0 | 0–254 | 4,080 | 16 | 4,096 |
| 1 | 255–355 | 1,616 | 16 | 1,632 |

The first covers literal offsets `[0,16699440)`. The second begins at 16,699,440. Ordinal 355 begins at 23,248,240 and has length 45,997, ending at 23,294,237.

The capture LTs still require their actual earlier frozen streams, EOF, applicable stop and leaf retirement before authoritative parser transfer. The material schedules do not authorise release.

**Discriminator.** A second segment beginning at ordinal 256, or at an offset differing by one, fails before the dependent LT can authorise its first T1. The final T1 population cannot cure that failure.

### Material and transfer chronology

The executable subdivision is

```math
355(65,488)+45,997=23,294,237.
```

Its physical schedule segments contain 255 and 101 entries. The other non-empty materials each have one segment.

| Material | Entries | Schedule records |
| --- | --- | --- |
| Executable | 356 | 4 |
| Configuration | 1 | 3 |
| File literal | 1 | 3 |
| Stdout | 0 | 2 |
| Stderr | 1 | 3 |
| **Total** | **359** | **15** |

Use the [Segmented material and stream schedules](protocol.md#segmented-material-and-stream-schedules) registered opening, segment and closure bodies. The executable segment bodies remain 4,096 and 1,632 bytes. The earlier full schedule identities, definitive source originals and LT authorisations are separate.

The chronological admissions are:

| Real directed population | Cumulative AD |
| --- | --- |
| Controls 1–37 | 37 |
| Executable, 356 data and 356 reverse credits | 749 |
| Controls 38–40 | 752 |
| Configuration data and credit | 754 |
| Controls 41–43 | 757 |
| File literal data and credit | 759 |
| Controls 44–75 | 791 |
| Control 83, independent leaf retirement | 792 |
| Controls 76–78 | 795 |
| Stderr data | 796 |
| Stderr reverse credit | 797 |
| Control 79 | 798 |
| Actual account headers 102–103 | 800 |
| Position products and release list 80–82 | 803 |
| Ends and aggregate submissions 104–107 | 807 |
| Control 84 | 808 |
| Enclosing closure 85–101 | 825 |
| Publication | 826 |

The 87 registered controls, twenty native relationships, 359 data occurrences and 359 credits are distinct.

Each data transfer in this favourable history is fully settled before the next. This permits one active staging generation at a time, with four independently reserved. Neither receipt nor credit permits premature physical reuse.

The framed CIWP amount, excluding the actual native originals, is

```math
\begin{aligned}
&23,294,237+27+6+73\\
&+359(80)+359(73)+87(144)+544\\
&=\boxed{23,362,342}.
\end{aligned}
```

The two separately preserved offered and received framed populations total 46,724,684 bytes. The native originals retain independently measured lengths.

## Publication precedence

### Class 77

For class 77 the [publication and reliance rules](judgement-and-publication.md#publication-and-independent-reliance) and the following sequence qualify the general earlier-product rule for [transfer tickets](protocol.md#transfer-identities-tickets-and-phases).

The selected sequence is

1. Actual judgement, consumption and `P_commit` checkpoint 125.
2. Independently current publication authority and unspent earlier grant.
3. Reserve the publication issuance F and prospective message opportunity, including actual route and backing.
4. Establish immutable intended publication fields under the applicable authority.
5. At the independently controlled consequential boundary consume and issue, or establish non-issue or uncertainty.
6. Record actual product 126, actual issuance observation 130 and effective publication 37 where reached.
7. Establish the actual class-77 544-byte offer T1 under its prospective MT.
8. Independently admit, expose, deliver, validate and settle.
9. Establish the actual 50 and 51, then the successful gate and enclosing terminal observations.
10. Independently check current eligibility, separate grant and earliest irreversible consumer exercise.

The prospective MT binds the separately reserved intended issuance and pre-existing permitted template. Its later original-product association must resolve the exact actual issue. The proposed fields cannot satisfy that association.

The public product is still 512 bytes. No other actual publication right exists.

An earlier actionable queue is the consequential boundary whenever subsequent independent prevention is unavailable.

The public quantity remains checked zero only on genuine complete successful evidence and the accepted empty generic findings array. A positive public count requires its definitive authorised adverse basis. CR has unavailable quantity.

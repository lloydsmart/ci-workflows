# Native lifecycle

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Read the [trust and host requirements](../host-admission.md) before assigning a role. Establish actual lifetime, prior recovery authority, capacity and headroom before any platform commitment. Recheck them at each subsequent commitment. An unproved route refuses. Later specific release, object, capture and reuse conditions below govern general role responsibilities. The [build reference](build-and-release.md) fixes role-specific dependencies for qualification.

- [Authority before commitment](#authority-before-commitment)
- [Native interfaces and prior control](#native-interfaces-and-prior-control)
- [Session, activation and retirement](#session-activation-and-retirement)
- [Assignments, protected reuse and capture](#assignments-protected-reuse-and-capture)
- [Object, holder and effect orders](#object-holder-and-effect-orders)
- [Targets and boundary observations](#targets-and-boundary-observations)

## Authority before commitment

Existing infrastructure must protect verifier acquisition, upgrades and generation transfer before their first commitment, through partial failure, suspension and restart. An independently bounded disposable Linux lifetime per protected role is the conditional reference. Minimality is unproved. An unsupported route cannot proceed. Distinguish a fixed effect already committed from any surviving choice to act again.

The historical systemd 255.4 review traced `StartTransientUnit` in `src/core/dbus-manager.c` (1087–1123) and `bus_unit_queue_job` in `src/core/dbus-unit.c` (1911–1919). The latter allocates the reply before calling `bus_unit_queue_job_one` (1825–1855). Job insertion precedes successful tracking, path construction and population of the reply. Transmission follows successful return. Loss of the reply cannot prove absence of the job.

4. Independent per-route assessment

The first-commitment rule

Protection must already cover the first platform-directed reservation, consumption or actionable obligation, including any attributable effect that can survive interruption or proceed without another effective admission decision.

An existing independently bounded authority may cover a whole class of earlier operations. The design must identify that coverage and demonstrate its limits.

Generic infrastructure provision, ordinary functioning of an approved host facility and application-specific use of that facility need separate treatment.

Route findings

| Route | Earliest relevant commitment | Independent finding |
| --- | --- | --- |
| Hosted repository action | The first attributable reservation or actionable acquisition request, potentially before the runner invokes the action. | Unavailable. The action cannot protect its own preceding delivery. |
| Hosted shell delivery | Earlier attributable workflow preparation, command-file creation, script materialisation, acquisition or interpreter activity. | Unavailable. Removing repository actions reduces work but leaves earlier commitments. |
| Preinstallation | The earliest platform-specific image preparation, acquisition, staging, identity allocation or installation request. | Conditional. A genuinely existing installation can help only with independent evidence of its preparation and continuing protection. |
| Initial account and recovery service establishment | Reservation or creation of identities, files, sockets, manager requests or associated resources. | Unavailable as self-bootstrap. The new recovery service cannot retrospectively cover its own incomplete establishment. |
| Update | First acquisition or staging of replacement material while earlier obligations remain. | Conditional. A still-qualified authority may cover both generations. |
| Repair | First repair operation requiring resources or creating rights. | Conditional. The failed generation cannot establish its own continuing eligibility. |
| Generation specification | First replacement commitment, including any concurrently retained authority, backing or material. | Blocked pending design. Demonstrate exclusive control or complete settlement before transfer. |
| Ordinary Linux | First platform-directed acquisition or invocation, including prerequisite work and service requests. | Unavailable from the ordinary login evidence alone. Existing independently authorised host facilities remain a conditional possibility. |
| Suitable WSL | Equivalent Linux commitments and relevant distribution, utility VM, Windows storage or backing obligations. | Unavailable on demonstrated configurations. Newer versions remain qualification candidates. |
| Selection, inventory and gate | First attributable authority lookup, acquisition, capture, enumeration, reconstruction or communication. | Included. These roles incur obligations even when ordinary execution is empty. |

Hosted delivery

The historical review recorded the important source ordering in runner 2.338.2.

- JobRunner.cs initialises temporary storage and the job before executing steps.
- JobExtension.cs prepares the workflow directory and actions before registering the job-started hook.
- ActionManager.cs can create temporary storage, reuse cached material, acquire archives, extract them and populate the action destination.
- ActionRunner.cs initialises command files before invoking the selected handler. FileCommandManager.cs shows actual file creation.
- ScriptHandler.cs can materialise a script before launching its interpreter.

A further detail deserves preservation. The action manager also contains a conditional path that links an already unpacked cached directory into the destination. Consequently, a qualification argument covering only download and extraction would be incomplete. It must cover the effective cache writer and remaining aliases, or establish that this path is unavailable.

GitHub documents some workflow processing before routing to a runner, as well as the called-workflow reference mechanism. The precise resource attribution of service-side processing is unresolved. A platform-specific actionable allocation there would move the relevant boundary earlier. Ordinary service-side workflow processing alone does not establish that additional allocation. GitHub contexts · Workflow syntax

The documented startup scripting facility concerns self-hosted runners, outside the initial supported architecture.

What the provider assumption actually supplies

GitHub documents a fresh VM per applicable job, automatic decommissioning and published hardware specifications. Single-CPU runners use containers and remain excluded under the scanner investigation. Hosted runner lifecycle · Hosted runner specifications

This is useful existing infrastructure evidence. It can support reasoning about a finite role lifetime and separation from later jobs.

It does not establish all of the following.

- A platform-controlled reservation before the runner starts platform-specific acquisition.
- Protected recovery resources under worst-case pressure.
- Exclusive control of every pending creator.
- Physical backing available to a particular operation after other demands.
- Independently observed destruction of the exact environment before reliance.
- Disposal of external allocations or extinguishment of external rights.

Any reliance on GitHub to supply those additional properties would need evidence and, where it enlarges the accepted provider boundary, owner approval.

An individual VM destruction receipt is necessary only where destruction supplies an indispensable guarantee. The owner has already allowed continuing, independently controlled harmless reservations and enforceable permanent quarantine within the restricted lifetime.

Local Linux and WSL

The existing ordinary Linux trust assumptions permit consideration of established host mechanisms. They do not establish their configured availability.

Systemd's delegation contract leaves control above the delegated hierarchy with the manager. The service identity rules also prevent an ordinary non-root user manager from simply selecting a different execution identity.

The ordinary WSL evidence established useful prerequisites and failed the executable-format requirement. It did not demonstrate an OCI workload. Published host observations

The historical review recorded the relevant upstream change from 6.6.87.2 global registry construction to 6.18.58.1 namespace-aware lookup. The WSL 3.0.5 release identifies the newer kernel package. Its initialisation source also demonstrates why apparent registry status cannot establish effective behaviour.

Microsoft separately documents that systemd services do not keep WSL alive, that distribution termination, VM shutdown and export differ, and that guest disk capacity can exceed Windows backing.

The practical host finding remains negative.

1. An existing trusted infrastructure authority establishes an exclusive finite allocation before any attributable platform work.
2. The allocation covers the entire permitted preparation and execution envelope, including interrupted installation and separately protected recovery.
3. Existing host controls restrict the set of creators and prevent expenditure outside the allocation.
4. Initial qualification prohibits reuse of uncertain capacity and prevents further affected admission after authority loss.
5. Independently executing recovery controls partial work and acquires original workload controls before admitting a creator.
6. Only an exclusively controlled, current, single-use decision can enable a workload.
7. All external commitments are either prohibited, independently bounded or separately settled.

6. Final independent authority loss

Independent challenge to the indistinguishable histories

Consider two executions with the same observations available to the creator.

| Event | History A | History B |
| --- | --- | --- |
| Creator verifies current authority | Valid | Valid |
| Creator retains a discretionary right | Yes | Yes |
| Final independent authority | Survives | Disappears |
| Loss notification before exercise | None | Delayed |
| Creator exercises the right | Permitted | Prohibited |

If the creator's decision depends only on the observations shown, it cannot both allow A and reliably prevent B.

This establishes a limitation of arrangements with independently surviving discretion and delayed visibility. It establishes no universal impossibility result for structural enforcement.

The existing the scanner investigation model is particularly relevant. Its successful candidate assumed immediate visibility and indivisible consumption. Independent challenges showed why the assumption matters. Operation custody

Required distinctions

| Event | Actor capable of making the commitment | Required treatment |
| --- | --- | --- |
| Resource reservation | Capacity authority or authorised allocator | Charge before exposure. |
| Request submission | Sender | Cover any actionable consequences that can survive its disappearance. |
| Queued creation | Manager or other recipient | Determine whether the queue contains an already committed bounded effect or an unspent activation right. |
| Discretionary release | Holder, supervisor, helper or other actuator | Require current effective authority at exercise. |
| Irrevocable commitment | Actor that finally consumes the exact right | Subsequent effects remain accountable even if authority later disappears. |
| Actual execution | Original held workload | Observe independently and reconcile against the committed identity. |
| Acknowledgement | Reporting participant | Supplies evidence about an event. Its absence authorises no retry. |

Structural exclusivity can be sufficient

Retain structural removal of authority as the preferred first line of protection.

A credible arrangement could make the final independent holder the only actor capable of initiating a particular bounded commitment. The supervisor could request it without receiving a transferable decision to execute later. If the holder disappears before consumption, no alternative path could act.

That could satisfy the prevention property for that commitment, subject to four conditions.

- No copied or inherited discretionary ability survives.
- No already queued request can independently make a fresh discretionary decision.
- Restored and replacement actors cannot reproduce the right.
- The exact authority check, single consumption and effect are inseparably ordered.

The argument must cover preparation and creation as well as payload release.

It does not permit merging the independent recovery lifetime into the execution supervisor or abandoning ADR-0011's original-object requirements.

A surviving enforcement boundary can also be sufficient

Enforcement may instead remain with an existing trusted facility that independently denies exercise when the requisite authority disappears.

This arrangement needs a precise failure boundary.

If the facility fails, affected discretionary exercise must become impossible by construction, or the arrangement remains inadmissible. Requiring yet another observer that receives delayed notification merely repeats the original problem.

The accepted architecture does not require demonstrating successful recovery after arbitrary simultaneous destruction of the entire trusted infrastructure. It requires withholding dependent success and enforceably preventing further affected use when the final independent proof or authority is lost.

Loss cases that must remain distinct

| Failure | Required disposition |
| --- | --- |
| Authority disappears before commitment | Prevent the commitment. |
| Authority disappears after a valid irrevocable commitment | Preserve possible execution and contain remaining effects. Do not require recall of the committed act. |
| Ordering cannot be established | Assume possible exercise, prohibit reissue, retain charges and withhold dependent success. |
| Recovery owner disappears while the supervisor survives | The supervisor must lack usable affected rights, or a surviving control must prevent their exercise. |
| Coordinator or supervisor disappears while recovery survives | Independent recovery fences admission and controls the original objects on its own deadline. |
| Communication fails while the owner remains alive | Suspend dependent progress where current authority cannot be established. Preserve the possibility of independently continuing recovery. Channel loss alone does not establish owner death. |
| Cancellation is requested but remains ineffective | Suspend affected acts. Retain outstanding rights and exposure until effective withdrawal or settlement is established. |
| A stale generation resumes | Reject generation-only continuity claims and prevent reuse of consumed or expired authority. |

GitHub's own workflow cancellation description illustrates the distinction between cancellation requests, subsequent signalling and eventual termination.

Manager queues and historical controls

The historical review recorded that systemd can initialise transient units and auxiliary units, including opening transient files, before queuing activation. Its job timeout can leave unit state unchanged. Its dependency processing can enqueue a later stop, and waiting jobs can return to the run queue after manager state restoration.

Sources include transient unit creation, transient file construction, job timeout semantics, dependency stop processing and job restoration.

The important distinction is whether queued work is a bounded prior commitment whose effects remain contained, or a surviving ability to authorise further work.

A manager request starting an inert, confined preparer could conceivably belong to the former category. A preparer able to release subsequent work on cached authority belongs to the latter.

Judgement on proposition 2: supported. No reviewed implementation establishes the complete prevention property. A structurally exclusive authority remains a credible conditional alternative.

7. Physical capacity and recovery

### Interpretation of the inequality

The proposed expression is useful.

```math
D_r + N_r + H_r + X_r \le B_r
```

Its strongest defensible interpretation is an admission rule for each additive resource and applicable shared ancestor, using conservative simultaneous exposure.

The terms require compatible units, scope, ownership and time.

| Term | Required interpretation |
| --- | --- |
| $D_r$ | Prior commitments, unresolved consumption, outstanding rights and credible surviving allocations. |
| $N_r$ | Additional exposure introduced by the proposed commitment, including its failure paths. |
| $H_r$ | Protected recovery resources that ordinary work cannot consume. |
| $X_r$ | Remaining competing demand, including relevant external consumers. |
| $B_r$ | Independently established usable backing under the effective constraints. |

The proposed inequality should be qualified in two respects.

First, if the terms are independently maximised, their sum can overstate simultaneous exposure. For example, two demands of six units may be subject to a proven mutual exclusion that bounds their joint demand to six. With an independently reserved two units for recovery, eight units could be sufficient despite a sum of fourteen independently calculated maxima.

Second, configured limits establish only some aspects of the bound. An admitted operating state must also preserve the ability to enforce the limit and perform recovery.

A more general statement for additive resources is that every permitted simultaneous state, including credible partial and failure states, must fit independently established backing. Summing conservative upper bounds is an acceptable way to establish that claim.

No current authority permits using speculative mutual exclusion to increase admission.

### Recovery requires independently demonstrated progress

| Resource | Additional reasoning required |
| --- | --- |
| CPU | Establish a lower bound on required service under admitted contention and scheduling delay. A maximum CPU budget supplies no corresponding minimum service. |
| Time | Identify the clock, applicable deadline, suspension treatment, authority freshness and latest acceptable recovery completion independently. |
| Memory and swap | Include transient allocation, kernel overhead, captures, page-backed storage, ancestor pressure, reclaim and observer survival. |
| Storage | Establish usable bytes, inodes, temporary copies, metadata and retained backing, including simultaneously existing generations. |
| Descriptors and tasks | Protect slots needed for recovery, observations, communication, manager operations and partial creation. Include in-flight transfers. |
| Manager operations | Bound queued work, auxiliary objects, delayed starts, retained activation rights and operations whose replies are missing. |
| External backing | Identify attributable retained copies, recipients, remote allocations and, for WSL, Windows storage and shared VM limits. |

Linux explicitly distinguishes resource limits, protections and exclusive allocations. Limits can be overcommitted, and memory protection depends on ancestor conditions. CPU bandwidth limits constrain consumption. They do not establish the scheduling progress required by a recovery deadline. Linux 7.0 cgroup v2 documentation

The recovered historical evidence of independent CPU quotas, memory ceilings and task limits is valuable. It does not establish a general worst-case recovery guarantee. Historical ownership and limits

### Common admission authority

A common independent accounting authority is necessary wherever different actors can commit the same finite resource.

That authority need not be a persistent platform service.

A proven static partition can establish the relevant exclusion in advance, provided it covers every shared bottleneck, surviving allocation, recovery dependency and applicable ancestor. Merely using different sessions, unit names or cgroups does not establish independence.

For repeated use on persistent backing, the design must retain an authoritative account of earlier exposure or keep the affected allocation unavailable.

The [scanner feasibility analysis](../scanner-feasibility.md) records an illustrative 224,621,372 bytes against a 134,217,728-byte working reservation and 48 of 57 matched controls, with qualifications on both. These are accounting exposures. No actual physical exhaustion follows.

### Retirement and reclamation

The following evidence can establish different properties.

1. Original workload retirement.
2. Enclosing session retirement.
3. Irreversible disposal of a specified allocation.
4. Settlement of surviving obligations.
5. Fresh eligibility for another admission.

An optimistic return of capacity after retirement remains unsafe where that evidence is reversible or omits external references.

The historical review recorded the upstream grounds for the proposed concern. An unlinked file may remain allocated, a mapping can outlive descriptor closure, namespace references can prolong lifetime, and deferred unmounting separates detachment from reclamation.

Linux also supports queued descriptor transfers and permits cgroup name reuse before final reclamation.

| Arrangement | Independent disposition | Practical consequence |
| --- | --- | --- |
| A. Existing delivered environment | Insufficient under demonstrated conditions. | A conventional action or shell invocation cannot currently establish complete prior protection. |
| B. Independently prepared disposable environment | Retain as the logical comparison reference. Practical supply and minimality remain unproved. | Potentially avoids durable accounting for genuinely exclusive resources, with substantial bootstrap and qualification dependencies. |
| C. Existing separately authorised facility | Retain as a credible alternative wherever such a facility can be identified. | Could support repeated local use and could also supply the protection contemplated by B. |
| D. New trusted prerequisite or persistent authority | Unapproved counterfactual. No universal necessity established. | Introduces additional deployment, maintenance, failure and trust obligations. |
| E. Route unavailability | Required default when an indispensable property is absent. | Required validation blocks and the affected product route remains unavailable. |

An independently prepared environment becomes an implementable candidate only when the design identifies:

- The authority existing before any platform-specific preparation.
- The finite allocation and protected recovery it already supplies.
- The mechanism covering installation failure and outstanding manager operations.
- The means by which unspent authority becomes unusable on loss.
- The point at which those guarantees terminate in accepted infrastructure assumptions.

Until then, B is a useful description of the required starting conditions.

It is insufficient evidence that such an environment can be delivered under the product's current constraints.

Product implications

These constraints matter because the intended product supplies one pinned reusable GitHub workflow and a comparable ordinary local CLI, with automatic capability discovery across mixed repositories.

ADR-0006 retains standard hosted jobs and existing credential restrictions. ADR-0014 requires verified bundled JavaScript and precompiled native components without consumer compilation or dependency installation.

A mandatory additional administrative service, special runner image, persistent local installation or new provider agreement would materially affect those objectives. It requires explicit consideration of availability, installation, maintenance and consumer burden.

No such prerequisite has been established as necessary or approved here.

A. Valid irrevocable commitment followed by owner loss

The exact right is consumed under current authority. The owner disappears immediately afterwards. The bounded effect becomes observable later.

Preventing that effect is no longer the requirement. Prevent further discretionary acts, contain the existing exposure, preserve observations and withhold affected success where assurance is lost.

An arrangement that demands recall of every previously committed effect introduces a stronger failure model.

B. Inert queued creation followed by a new discretionary action

An already authorised manager request starts a confined preparer after owner loss. The preparer then attempts to enable a workload using a retained instruction.

The first effect may be covered by the prior commitment. The second requires an effective veto. An arrangement that classifies the whole chain as previously committed fails this distinction.

C. Communication loss with a healthy independent owner

The coordinator loses its channel. The original independent holder remains alive and retains its controls.

Affected progress must stop where current assurance is unavailable. The holder can still independently recover the originals and establish disposal. Treating every communication failure as proof of permanent owner loss could unnecessarily strand capacity and obscure the actual evidence.

D. Attributed denial versus malformed or unrelated adverse evidence

An authenticated holder denies original workload retirement. Separately, a malformed message from an unrelated sender claims the same failure.

Both can block acceptance. Only the genuine attributable denial establishes that the particular earlier retirement claim is disputed.

E. Harmless outstanding reservation versus harmful residual authority

Two attempts both have an outstanding resource charge after complete retirement.

In the first, a protected reservation remains independently controlled and cannot affect any assurance claim. In the second, an external recipient still holds a right to recreate affected material.

The first can be compatible with success under the scanner investigation. The second prevents closure. Requiring complete physical reclamation before every successful judgement would exceed the existing decision.

F. An earlier correction remains in transit

Every expected producer reports completion. A previously authorised correction remains undelivered. Its admission was independently recorded.

The gate must refuse success before closure. If the outstanding harmful obligation is discovered after commitment, the affected success is immediately invalidated. A second judgement cannot be issued through recovery.

G. Publication followed by terminal failure

The designated gate publishes an apparently correct result and subsequently fails. Alternatively, the gate completes successfully while the enclosing attempt fails.

Neither history establishes consumer eligibility. Terminal failure must remain recorded. An apparently successful parent also cannot override contradictory mandatory job evidence.

H. Prospective supersession versus earlier unsoundness

An unauthenticated retry request cannot supersede a sound result. Authoritative admission of a replacement attempt for the same operation ends earlier eligibility. Failure of the replacement cannot revive it.

A newly disclosed defect that was already present when the earlier result was issued instead requires retrospective invalidation.

Historical decisions, findings and prior consumer uses remain observable in both cases.

8. Corrected logical contract

### Minimum authoritative relationships

The proposed 13 record families are a useful way to organise the design. They do not establish a minimum number of messages, services, databases or persisted records.

Several families can share an immutable representation. Some, particularly observations, expenditure of rights and independent settlement, must preserve separate authority even if physically co-located.

Use the following logical decomposition.

| Family | Authoritative production and verification | Lifetime and refusal |
| --- | --- | --- |
| 1. Release and contract set | Approved release authority identifies exact components, source, catalogue, compatible versions and profiles. Installer and relying coordinators independently verify correspondence. | Establish before intake. Bind to attempt. Refuse unknown combinations, installation disagreement or unapproved change. |
| 2. Invocation and decision reservation | Protected invoker and independent owner establish the attempt, principal, applicable authority, permitted gate and one decision opportunity. | Reserve before dependent commitment. No replacement by a matching copy or reused identifier. |
| 3. Original operation and inventory | Source, event, request and destination authorities supply original facts. Trusted acquisition constructs the inventory. Independent verification checks completeness and held material. | Protect from first reliance through verified transfer and all continuing uses. Refuse incomplete or ambiguous originals. |
| 4. Policy and comparisons | Independent policy issuer and trusted resolver establish approvals, capture provenance, effective settings, comparison endpoints and applicable grants. | Freeze the effective basis for selection. Later withdrawal remains independently enforceable. |
| 5. Scanner expectation | Independent scanner authority fixes original inventory, scope, eligibility, policy, tool, runtime, contribution order and routes. | Establish before ordinary planning. Remains due through ordinary failure. Refuse substituted or incomplete scope. |
| 6. Ordinary selection | Trusted selector consumes its authorised opportunity and issues the direct result. Gate and workers verify binding and complete construction. | Immutable through judgement. Preserve missing and failed-selection dispositions. |
| 7. Effective specification | Trusted TypeScript coordinator derives the exact permitted workload or support preparation from the authorised assignment. | Verify before preparation and against actual held controls. Refuse any unapproved variance. |
| 8. Admission and reservation | Independent capacity owner, recovery owner and host authority establish effective protection, actual activation, finite reservation and applicable deadlines. | Cover the earliest relevant commitment through verified disposal. Unknown protection blocks and retains charge. |
| 9. Held controls and release | Native supervisor observes original controls. Coordinator establishes authority. Actuator consumes the exact right at the irreversible point. | Single use. A support-only preparation has no payload release right. Uncertainty prevents reissue. |
| 10. Execution and retirement observations | Native supervisor, trusted interpreter, independent holder and capacity owner establish their respective facts. | Retain original attribution, first failure, disputes, distinct leaf and enclosing retirement, and residual exposure. |
| 11. Delivery and closure | Independent admission observer, actual receiver and closure witness account for all producers and rights, admission, delivery, receipts, corrections, stopping and settlement. | Continue through evidenced cessation. Missing or contradictory closure prevents success. |
| 12. Evaluation, judgement and recovery | Designated gate evaluates the authorised basis. Independent ownership protects the sole judgement opportunity and retained history. | One success, blocking decision, permitted compact refusal or closed uncertainty. Recovery cannot create a fresh opportunity. |
| 13. Publication and reliance | Gate publishes under its separate authority. Independent observer verifies terminals. Consumer verifies applicability and separate action authority. | Each right has its own expiry and consumption state. Failure or uncertainty blocks affected reliance. |

The table supplies the logical responsibilities. It does not prescribe additional components.

### Corrected dependency order

The proposed [Session, activation and retirement](native-lifecycle.md#session-activation-and-retirement) begins with release and invocation identity. This needs one qualification.

An independently protected operation and finite enclosing allocation must exist before the first attributable acquisition or installation. The final invocation identity may depend on a candidate capture which has yet to be acquired.

Use a protected attempt identity and reserved authority first. Bind the complete verified invocation after relevant original acquisition. A final identity cannot retrospectively establish protection for an earlier acquisition.

### Tasks, assignments and workload cardinality

The existing source grouping rules require the following conservation relationship.

- Every non-scanner target source belongs to exactly one applicable partition for that target.
- Every selected partition creates exactly one logical task.
- Omitted partitions retain explicit dispositions and applicable support obligations.
- Every executable task must have a complete authorised route to its evidence.
- Every actual workload, execution permission and result must be attributable to exactly the applicable original duty.

The simplest initial execution profile can require one independently reviewed single-operand workload per eligible task.

A multi-source partition is a different case. It may be supported by one reviewed whole-partition invocation. If multiple workloads are proposed, the selection must fix a complete decomposition and a deterministic reduction to the original single task expectation. Coverage, context, findings and requiredness must be conserved.

Until such a decomposition is reviewed, refuse an unsupported partition. Do not split a whole-target review opportunistically.

The current schema's selected task expectation contains one primary task ID and scope. Issuing several ordinary deliveries to that same expected ID would currently encounter duplicate-evidence handling.

### Planning dispositions at judgement

Replace the unconditional requirement for an actual selected return in assessment [Assignments, protected reuse and capture](native-lifecycle.md#assignments-protected-reuse-and-capture) with a tagged planning basis.

| Basis | Evidence retained |
| --- | --- |
| Selected successful plan | Exact authorised return and verified selection association |
| Selected planning failure | Exact failure return, associated receipt and verified reason where valid |
| Missing selection | Established invocation, evidence of failed or absent selection, applicable original obligations and no invented return |
| Missing selected delivery | Original selection evidence where known, missing delivery and corresponding failure |
| Invalid selection or envelope | Actual presented evidence, independently known authoritative basis where available and verification faults |
| Invalid invocation | Failure to establish the required invocation, with no invented scanner or ordinary scope |

A genuine evaluation call may produce a blocking result with missing planning. It can still account for independently valid scanning.

Where a valid evaluation call or decision cannot be represented or safely made, retain a refusal or closed uncertainty according to the selected profile. Never fabricate an issued aggregate merely to complete the record.

| Adverse case | Required treatment |
| --- | --- |
| A. Valid commitment before owner loss | Preserve the valid exact commitment, prevent additional discretionary actions and account for its possible later effect. |
| B. Inert queued creation | Preserve earlier authorisation for the exact inert creation where justified. Maintain an effective veto over subsequent workload release. |
| C. Communication loss with healthy recovery | Withhold uncertain new authority. Allow established independent recovery to progress against original controls. Do not classify healthy recovery as lost merely because communication failed. |
| D. Authentic retirement denial | A verified original-object denial removes affected credit. Malformed or unrelated adverse evidence creates an integrity problem without fabricating a specific physical denial. |
| E. Harmless outstanding reservation | Permit success only where independent control and established harmlessness cover every claim. A surviving harmful right prevents closure. Both remain charged until independently disposed of. Required pair-material disposal remains compulsory. |
| F. Admitted correction in transit | Retain its exact obligation through validated receipt and reconciliation. Producer completion cannot extinguish it. |
| G. Publication followed by failure | Publication cannot establish consumer eligibility without subsequent successful gate and applicable enclosing completion. |
| H. Prospective and retrospective change | Prospective supersession ends eligibility while preserving sound history. Earlier defects invalidate affected success. Preserve prior actions and exposure in either case. |

6. Corrected authority and identity ordering

This dependency sketch is conditional. Use the [identity schedule](identity-and-selection.md#identity-dependency-schedule) and [activation through release](identity-and-selection.md#shared-order-and-exact-scanner-binding) for the exact preimages. Arrows show dependencies and grant no authority.

```text
Operation O → Attempt A
Earlier selected CS and A → constraints, template and Profile → decision reservation DR and invocation intent I₀
I₀ → independently opened sources → SG, original inventory N and candidate C
Independent scanner authority, I₀, C and N → X → XS → positions Xᵢ
I₀ and applicable source and binding facts → V where established
Actual planner operation Q and issuance → genuine selection and direct receipt where achieved
Selection → partition Sᵢ → task Tᵢ or complete support obligation Hᵢ
Eligible subject and dispatch authority → logical assignment LA
Activations Z → proposal SP → registration, migration and acceptance S
LA, S and capacity authority → reservation Rₐ → prospective Wp → physical binding PB
PB and accepted materials → generation MG → actual held boundary Held
PB, Held, proofs, M/K/I, recovery, charges and expiry → complete W → right RR → exercise RX or prevention
Closed evidence and locked DR → one judgement → separately authorised publication
Publication, terminal facts and current consumer authority → independent reliance decision
```

A direct selected return consists of the immutable issued body, its identity and the private original-return receipt. A reconstructed or copied body remains semantically checkable but cannot acquire the issuance right.

Corrected conditional positive staged history

This remains hypothetical because B01–B11 suppliers are unavailable.

7. Corrected lifecycle, session and private IPC relationships

Lifecycle corrections

| Condition | Required transition |
| --- | --- |
| Native exec failure | Committed → ExecFailed → Draining → WorkComplete(failed) → LeafRetired |
| Proven pre-commit denial | ReleaseDenied → Withdrawn/Fenced → LeafRetired after all release routes are proven closed |
| Uncertain release | Mark possible commitment, fence, observe/recover and prohibit reissue; do not call it withdrawn unless non-commit is independently proved |
| Support completion | SupportComplete → SupportBoundaryRetired/SupportObjectsDisposed → CapacitySettled |
| Preparation with no creation | Prepared → NonCreationProved → applicable disposal/settlement; no fictitious leaf receipt |
| First workload completion | terminal and both EOFs → leaf retirement → parser/delivery |
| Second reservation | Settle first use and recheck authority → acknowledge fresh R2 and prospective W2p → `NextReserved` → prepare and hold → establish complete W2 under the [serial ordering](#session-activation-and-retirement) |
| Final workload | leaf retirement → admission closure → session-domain retirement and generation disposal → session retirement → capacity settlement |

A LeafRetired record cannot prove session retirement; a session receipt cannot repair missing leaf evidence. The repository already distinguishes workload and session retirement in its experimental model. Lifecycle source.

Binding records

- BootstrapBinding: release, installation, host lifetime, role, original endpoint, service request, fresh peer identity and time domain.
- AttemptBinding: activation/session/attempt domain, original main, parent, kill/events/membership controls.
- LeafBinding: assignment, reservation, workload, parent/original leaf and applicable generation.
- MaterialBinding: assignment, transfer, material role, intended destination and protected generation.

Later relationships are one-time joins. Earlier records are never rewritten retrospectively.

Incremental output protocol

StreamOpen(transfer, assignment, stream-role, cumulative-cap)

StreamChunk(transfer, ordinal, contiguous-offset, data)

StreamCredit(transfer, next-offset, credits)

StreamEnd(transfer, actual-total, digest, EOF, first-stop)

Requirements:

- separate stdout and stderr identities;
- per-stream and combined cumulative enforcement;
- contiguous offsets with no overlap, omission or post-terminal data;
- both EOFs independently required;

## Native interfaces and prior control

### Workspace

The proposal uses a single Cargo workspace with four binary packages and a small collection of internal libraries.

| Package | Responsibility | Permitted dependencies |
| --- | --- | --- |
| ci-contract | Fixed-width types, bounded encoding, constant definitions, checked identifiers and protocol state vocabulary | core, with narrowly selected allocation support outside the guest |
| ci-linux | Owned descriptor abstractions, syscall wrappers, process identities, bounded polling and kernel observations | ci-contract, rustix and narrow libc interfaces |
| ci-material | Generic material verification, sealing, projection and custody checks | ci-contract, necessary ci-linux operations, SHA-256 |
| ci-supervision | Lifecycle, stream accounting, limits, event handling and generic consumption observations | ci-linux, ci-contract, material references |
| ci-manager | Fixed systemd requests and effective-unit verification | ci-linux, audited distribution libsystemd interface |
| ci-prepare | Restricted verified installation, account and service establishment, teardown | ci-manager, bounded release verification and fixed bootstrap types |
| ci-exec | Unprivileged execution, materialisation, original-object registration, supervision and observation | Generic execution libraries, no manager control API |
| ci-recover | Independent original-object control, deadline handling, collection and retirement evidence | Restricted recovery subset of ci-linux and ci-contract |
| ci-guest | Minimal observation and inert child establishment | Freestanding subset of ci-contract and individually justified ABI operations |

Internal library boundaries need not all become independently versioned packages. A library is justified where it reduces the privilege or unsafe-code surface, isolates the guest or provides a genuinely shared contract.

The dependency graph MUST exclude:

- Validator implementations in Rust.
- Cargo or npm resolution at consumer runtime.
- A general command runner in privileged preparation.
- Recovery dependence on the availability of execution, orchestration, reporting or the network.
- Guest linkage to the host management stack.

### Native API strategy

Prefer owned descriptor APIs and checked rustix wrappers.

Use narrow reviewed unsafe modules for operations that cannot otherwise preserve the necessary ownership or ABI:

- clone3 with stable process and cgroup association where supported.
- Ancillary message handling and exact credential/control layouts.
- pidfd signalling, observation and appropriate wait operations.
- Tracing and syscall-stop interpretation where specifically qualified.
- Namespace, mount and filter interfaces.
- Restricted systemd bindings.
- Freestanding startup and syscall transitions.

Unsafe interfaces MUST document ownership before and after success, partial failure, interruption and descriptor exhaustion. They must reject unexpected return variants.

Avoid a general asynchronous runtime, general RPC framework, embedded scripting language, container-management daemon and arbitrary OCI configuration parser initially. Bounded polling across a small fixed number of sessions is sufficient for the proposed qualification scope.

### Roles and privilege

ci-prepare is privileged only on routes where privileged preparation has separately been authorised.

Its accepted inputs are fixed installation and service requests with:

- Approved release and component identities.
- Target and profile identity.
- Fixed account-management operation.
- Fresh activation identifier.
- Pre-authorised bounded service parameters.
- Designated bootstrap endpoints.
- Independent reservation reference and expiry.

It MUST reject arbitrary paths, executable names, commands, repository data, tool download instructions and payload descriptors.

Tool acquisition, configuration processing, repository capture and argument construction remain outside root.

The preparer should terminate after verified establishment or teardown. A permanent privileged service is neither assumed nor proposed.

The following effective access matrix is required.

| Object or capability | Preparer | Execution | Recovery | Guest/payload | TypeScript adapter |
| --- | --- | --- | --- | --- | --- |
| System manager administrative interface | Fixed authorised operations | None | None under proposed reference | None | None |
| Verified release installation | Controlled creation and verification | Read/execute authorised generation | Read/execute own generation | Only projected guest and runtime | Verified coordinator generation |
| Repository bytes | None | Exact authorised private hand-off | No content interpretation | Exact projection only | Trusted acquisition |
| Delegated cgroup creation | Establish enclosing service | Sole subordinate creator | No general creation | None | None |
| Original cgroup kill rights | No ordinary payload control | Restricted normal control | Independent retained control | None | None |
| Original directory removal | Manager teardown where applicable | Held-parent normal removal | Independently authorised removal or verified manager trimming | None | None |
| Recovery headroom | Establish and protect | Cannot consume | Independent use | Cannot consume | Cannot consume |
| Policy and evaluation | None | None | None | None | Authorised TypeScript roles |
| Raw streams | None | Bounded capture | Fixed lifecycle evidence only where necessary | Own output write ends | Reviewed parser only |
| Publication | None | None | None | None | Designated gate only |

### Guest design

The proposed ci-guest is a minimal freestanding Linux x86-64 Rust programme.

It should:

1. Begin under the exact restricted OCI setup.
2. Establish its identity and expected bootstrap descriptor.
3. Collect the bounded original-object observation set.
4. Deliver it through the native packet protocol.
5. Remain under host control.
6. Establish a separately controlled inert child on an explicit preparatory instruction.
7. Close unnecessary inherited handles.
8. Apply the reviewed final restricted-child operations.
9. Await the actual irreversible release mechanism.
10. Preserve PID 1 reaping responsibility and bounded termination behaviour.

The proposal deliberately moves final restricted-child observation before payload commitment. A preliminary guest observation cannot establish facts first created in the child.

Assembly is justified only for the freestanding process entry where compiler-generated startup cannot provide the required guarantees, exact syscall ABI transitions and independently justified fault or format fixtures.

No complete handwritten assembly supervisor is proposed.

### Consequential release

The strongest justified initial candidate is:

- A host-controlled original restricted child.
- An unprivileged trusted observer with independently verified ownership.
- Kernel-mediated stops and stable process relationships.
- No usable payload transition before the final decision.
- Separate registration of the original process and execution target.
- An independently controlled commitment authority that can still veto the consequential operation.
- A single consequential transition followed by independently observed actual exec or failure.

Tracing may help establish the child stop, exec event and original-object observations. PTRACE_O_EXITKILL may assist containment under its actual loss conditions. Neither establishes the required indivisible release guarantee independently. Linux tracing interface

Consider a tracer that successfully rechecks authority, subsequently loses its independent owner and then resumes the child. The check and resume are separate operations. An earlier permission cannot establish continuing eligibility at resume.

A credible solution must establish one of the following under demonstrated failure assumptions:

- The final actuator itself is the independently controlled authority, with all relevant withdrawal and expiry transitions ordered at its irreversible act and no surviving discretion after loss.
- A structural enforcement mechanism denies exercise without a contemporaneous valid condition.
- An earlier atomic commitment irrevocably fixes the exact effect, with no subsequent discretionary choice and all resulting exposure accounted for.

The last option cannot be used merely to rename a previously issued discretionary right.

Blocked finding B03. No presently established mechanism proves all of the necessary properties for the supported host, including simultaneous owner loss, suspension, delayed execution and surviving rights.

A ReleaseCommitted message reports an event. It does not constitute its physical enforcement.

### Proposed conditional topology

The following is the corrected design reference for consolidation. Every boundary marked unestablished remains a blocker.

```text
Existing independently controlled enclosing allocation
Finite backing, protected recovery progress, current authority,
final-loss enforcement and original bootstrap custody
[SUPPLIER UNESTABLISHED]
│
├── Protected TypeScript roles
│   │
│   ├── Invocation, policy and original-source authorities
│   ├── Planner and exact selection publisher
│   ├── Independent scanner coordinator
│   ├── Static validation coordinator
│   ├── Separately authorised project coordinator
│   └── Aggregate evaluator and designated gate
│
│   Protected launcher or authenticated rendezvous
│   [SUPPLIER UNESTABLISHED]
│
├── ci-prepare
│   Separately authorised, narrowly privileged preparation
│   Fixed installation and manager operations only
│   No candidate data or validator policy
│
├── systemd system manager
│   │
│   └── system.slice
│       │
│       ├── E.service   execution service, delegated
│       │   │           empty distributing domain
│       │   │
│       │   ├── monitor
│       │   │   Execution service main during bootstrap
│       │   │
│       │   └── attempt
│       │       │       empty distributing domain
│       │       │
│       │       ├── monitor
│       │       │   Execution main after protected migration
│       │       │   Sole external admission owner
│       │       │
│       │       ├── W1
│       │       │   Fresh limited workload domain
│       │       │   ├── ci-exec subordinate supervisor
│       │       │   ├── approved distribution crun processes
│       │       │   └── ci-guest, namespace PID 1
│       │       │       └── one restricted payload child
│       │       │           └── permitted descendants
│       │       │
│       │       └── W2
│       │           Fresh limited workload domain
│       │           Created only after W1 retirement
│       │
│       └── R.service   independent recovery service
│           No workload delegation
│           Independently protected resources and deadline
│           ci-recover retains original controls
│
├── Independent evidence delivery and terminal observations
│   Durable single-decision ownership
│   [PRODUCTION SUPPLIERS UNESTABLISHED]
│
└── Independent consumer authority and final veto
    [SUPPLIER UNESTABLISHED]
```

Each protected execution role has its own applicable lifetime and authority. The diagram does not authorise the static coordinator, scanner and project executor to share a compromised workload environment.

### Cgroup establishment

The historical implementation already supplies a useful basis for this arrangement. Its independent recovery record describes the original attempt domain, self-migration and independent holder.

The replacement design must make the ordering explicit.

1. The enclosing authority covers the pending manager requests and initial service processes.
2. The manager creates E.service with the necessary delegation and startup subgroup.
3. The execution main begins in E/monitor.
4. The execution main establishes an empty E/attempt and its monitor child.
5. Independently verify the applicable controller availability, distribution, subtree settings and effective limits.
6. The recovery holder acquires and verifies the original controls for the accepting domain and sole admission owner.
7. Only after readiness may the execution main move itself into E/attempt/monitor.
8. Establish each workload domain empty, apply its limits and register the originals before permitting its creator to act.
9. Place the subordinate supervisor and runtime processes inside the protected workload domain.
10. Prevent competing outside migration or creation authority throughout the lifetime.

The Linux cgroup v2 documentation supports the required no-internal-process and top-down controller discipline.

The startup monitor subgroup and the attempt's monitor subgroup serve different establishment stages. The design must avoid an accidental additional manager control process in either distributing interior. The systemd delegation documentation also requires careful treatment of which processes receive subgroup placement.

The manager owns the hierarchy above the delegated execution subtree. The execution service manages only its approved descendants. Recovery requires original observation and kill authority without a general right to admit workloads.

### Original-handle ownership

| Original or right | Initial owner | Independent control required | Termination condition |
| --- | --- | --- | --- |
| Enclosing allocation | Existing prior authority | Independent backing and failure control | All affected commitments, rights and backing settled |
| Installation generation | Approved installer and custodian | Independently verified exact generation | Last activation, mapping, writer and replacement right extinguished |
| Execution activation | Manager and protected preparation | Boot, invocation, original process and service binding | Original activation terminal and collection established |
| Admission main | Execution service | Recovery holds independently verified pidfd | Original exit observed and later admission excluded |
| Attempt domain | Execution main | Original parent, directory, events and kill controls retained independently | Original emptiness and removal established |
| Workload domain | Execution main | Same original controls for the leaf before creator admission | Independent leaf retirement and private disposal |
| Pending creator | Sole authorised admission owner | Prior control over the creator and enclosing domain | Positive registration or independently established non-creation/collection |
| Guest and child | Generic supervisor | Exact original process relationships and held observations | Actual native status, complete observation and independent retirement |
| Runtime material | Protected material custodian | Continuous writer exclusion, retained-member and reference accounting | Mandatory disposal where required |
| Evidence and corrections | Designated producer and delivery authority | Independent admission and actual validated receipt | All relevant rights closed and debt reconciled |
| Decision reservation | Protected decision owner | Independent continuing custody | One disposition or closed uncertainty |
| Consumer use | Independent consumer authority | Current veto through exercise | Single irreversible use or definitive refusal |

A pidfd for a process cannot exist before the process does. A requirement to hold that future pidfd before creation would be impossible. The appropriate ordering is prior control over the permitted creator and original domain, followed by acquisition and verification of the newly created object while it remains incapable of payload exercise.

The clone3 interface supports examination of direct cgroup placement and pidfd creation as a combined acquisition candidate. That does not supply the enclosing admission authority. A gated fallback needs equivalent protection throughout its registration interval.

### Same-UID recovery

The historical use of a dedicated shared identity is an important qualification reference. It is conditional on exclusive use of the identity and the particular disposable environment.

Same UID does not independently establish separation of authority. Consolidation must account for:

- Effective process signalling and observation permissions.
- Access through /proc and inherited descriptors.
- Ability to interfere with, suspend or exhaust the recovery process.
- Filesystem ownership, scratch mutation and alternative access to writable controls.
- Namespace, capability and tracing restrictions.
- Manager interfaces and service control rights.
- Authority retained by bootstrap processes or unrelated occupants of the same identity.

Linux's signal permission rules, pidfd signalling interface and ptrace access rules are relevant. Stable targeting and permission to act are separate questions.

A different recovery identity may reduce competing access. It can also remove legitimate signalling, directory and observation permissions. Obtaining them back through wide capabilities could increase the trusted surface.

Recommendation: retain the historical dedicated-identity arrangement as a conditional qualification reference. Require an effective permissions matrix. Introduce a different recovery identity only where the proposed arrangement cannot demonstrate the required isolation or a narrower grant is demonstrably preferable.

### Privileged preparation and manager interface

The preferred privileged interface is a small fixed release-installation and service-establishment interface. No arbitrary paths, unit names, executable arguments, environment definitions, cgroup operations or candidate bytes should cross into it.

The historical preparation implementation is useful behavioural evidence. The replacement may use a narrower typed sd-bus client if the dependency and lifecycle obligations are accepted.

- Transient unit construction can establish state before the job request completes.
- In the [reviewed manager path](#authority-before-commitment), reply allocation precedes job insertion. Successful reply population and transmission follow insertion.
- Job creation and subsequent processing show why silence does not establish non-creation.

The minimum design must use fixed transient service requests, fail on conflicting units, exclude auxiliary unit creation and register all pending exposure before the request.

Bind the actual manager, boot, invocation, main process and effective configuration. A service name is a lookup aid whose safety depends on continuing exclusive control. It cannot independently identify a historical destruction target after continuity breaks.

The historical property combination is a defensible starting point:

- Type=exec, ExitType=main.
- Restart=no, RemainAfterExit=no.
- No unreviewed control hooks or notification-based process replacement.
- Fixed user and group, empty ambient and bounding capability sets, no-new-privileges.
- Controlled execution delegation and no recovery workload delegation.
- Protected filesystem, private network and restricted runtime areas.
- Finite start, runtime and stop limits with an independent holder deadline.
- Historical KillMode=process and OOMPolicy=continue subject to exact effective qualification.

KillMode=process is a deliberate historical choice. The systemd kill documentation generally discourages it. The independent original-domain control is essential to its suitability here.

The implementation must also account for signal masks. A supervisor using synchronous signal consumption must preserve the termination semantics being qualified, including the specified TERM disposition of the service main.

A static check of the service binary pathname remains insufficient. The manager may retain descriptors and use an executor. Relevant upstream examples include service descriptor duplication, manager executor retention and crun's binary re-execution handling.

Retain the historical reference builds as evidence of the previous experiment, including crun 1.14.1-1, systemd 255.4-1ubuntu8.19 and glibc 2.39-0ubuntu8.12. None is automatically an approved replacement host pin.

F. Corrected lifecycle and irreversible-transition matrix

### Corrected guest and release lifecycle

Use child mediation for the conditional release boundary.

Intervening operations must be incapable of independently enabling the payload.

```text
Original workload domain independently controlled
        │
        ▼
Approved crun create and inert guest establishment
        │
        ▼
Original guest observations and preliminary boundary checks
        │
        ▼
Separately authorised inert child creation
        │
        ▼
Exact child registered and restricted
        │
        ▼
Final executable transition held before exercise
        │
        ▼
Verify effective restrictions, original executable,
arguments, ambient state, authority, custody and deadline
        │
        ├── Denied or withdrawn ───────► Retirement
        │
        ├── Uncertain ordering ────────► Recovery, no reissue
        │
        ▼
Single irreversible release commitment
        │
        ▼
Actual executable transition or observed failure
        │
        ▼
Attributable processing, native wait and bounded streams
        │
        ▼
Independent workload retirement
```

The state before final commitment requires the following properties.

- The guest's preliminary launch permission authorises only the bounded inert preparation.
- The child has no independent ability to exercise the payload entitlement.
- The actual intended executable, argument vector, environment, working directory, descriptors and credentials are bound.
- The final restrictions apply to the actual child.
- No alternative actor retains an uncontrolled route to authorise execution.
- The current owner, withdrawal status, deadline, capacity, recovery and M/K/I/W conditions are checked at the consequential act.
- Authority cannot be spent twice through retry, restart or restoration.

If a surviving actor can already choose to enable execution later, the earlier transfer is the consequential transition and must independently meet the same requirements.

### What tracing can establish

The proposed seccomp and tracing approach is technically credible as a candidate for pre-exercise mediation and subsequent retrospective observation.

The upstream seccomp implementation distinguishes the absence of a suitable tracer, a tracing event and subsequent syscall processing. The ptrace documentation describes tracing events and tracer-lifetime controls.

These support the design questions being asked. They do not establish the following claimed properties on their own:

- The tracer's current authority at the instant of resumption.
- Indivisibility between a prior authority check and the resumption.
- A live veto after the final independent owner has disappeared.
- Automatic protection of every related thread, later descendant and alternate execution route.
- Immutability of user-controlled parameters observed earlier.
- Actual processing merely because execution began.

The strongest counterexample is a paused tracer between its final authority check and exercise. An independent holder can subsequently die or withdraw permission. The original tracer may then remain able to continue the operation.

A tracer-lifetime feature such as PTRACE_O_EXITKILL addresses a specific tracer failure. It does not supply the missing authority-generation guarantee.

The proposed final commitment should therefore be described as an independently enforced, single-use acceptance of the exact held transition, with a demonstrated ordering against withdrawal and loss. No ordinary message, receipt or tracing command currently establishes the complete property.

Once such a commitment is effective, a subsequent actual exec failure still consumes the entitlement. An uncertain acknowledgement cannot authorise a repeat.

A simpler structural restriction preventing all additional executable transitions after an approved initial transition would be attractive if it can be demonstrated for the required profiles. Keep that as a legitimate competing approach.

The design treats a general seccomp user-notification continuation broker cautiously. The documented interface identifies significant limitations when decisions depend on mutable userspace state.

### Guest implementation and native completion

The proposal uses the small freestanding Rust guest direction.

Use a fixed-storage, bounded and independently inspectable guest with an explicit entry contract, restricted dependencies, no unwinding and a defined failure disposition. Require evidence of the resulting ELF, loader requirements, startup sequence, compiler helpers, imports, relocations and memory permissions.

A small assembly entry sequence may be justified if the selected target and reviewed toolchain cannot adequately supply the necessary startup.

The proposal for first-party syscall assembly is premature. Review maintained no-standard-library interfaces first. Any retained assembly must identify its exact requirement, architecture-specific ABI, compiler constraints, register effects and separate correspondence evidence.

The guest must continue to perform the PID 1 responsibilities necessary for the approved workload. The external supervisor should establish the relevant subreaper and observation arrangements before runtime launch.

The subreaper interface and native wait interface support distinct responsibilities. A pidfd does not make every observed process a waitable child.

Native completion must preserve:

- Failed process creation.
- Guest refusal.
- Failed executable transition.
- Actual successful executable transition.
- Exit by status.
- Exit by signal.
- Tracing-stop and signal-delivery distinctions.
- Descendant completion and reaping.
- Bounded concurrent stream collection and independently established endings.
- Resource use, deadlines, cancellation, termination and escalation.

An ordinary exit status of 143 must remain distinguishable from actual SIGTERM termination. An illegal instruction or other native fault must retain its native disposition.

No parser, controller or human-readable shell status should collapse these distinctions.

### Runtime closures and executable material

The B.4 runtime decision remains appropriate.

| Runtime shape | Required positive evidence | Principal unresolved question |
| --- | --- | --- |
| Static native validator | Exact entry image, effective executable restrictions, arguments and material consumption | Can every other executable transition and unapproved executable backing be excluded continuously? |
| Dynamic native validator | Actual loader, provider selection, mapping, dependencies, ordering and required absences | Can legitimate resolution and mapping proceed while all unintended executable providers remain excluded? |
| Interpreted validator | Interpreter build, modules, imports, environment, configuration, native extensions and helper behaviour | Can the entire executable and interpreted closure remain bounded and correctly classified? |

An executable descriptor alone does not settle dynamic linking. The Linux ELF loader handles interpreter resolution separately. The glibc loader implementation shows why ordered provider resolution is material.

Similarly, file sealing can protect relevant byte properties without establishing the complete namespace, mount, writer and mapping guarantees.

Require separate evidence for:

1. Approved material — the independently reviewed distribution and closure.
2. Visible material — everything the effective workload can observe.
3. Reachable material — everything accessible through its actual resolution mechanisms.
4. Selected material — the objects actually chosen by those mechanisms.
5. Processed material — the inputs actually consumed for the required validation.

These sets may differ substantially.

A digest set with two providers assigned to the wrong logical positions must fail material equivalence even when every individual digest is recognised.

The current runtime manifest implementation and provisioning evidence use different digest meanings. Preserve their original interpretation. Add separately versioned identities for distribution closure, protected generation, resolution, effective mapping and per-use observations.

For static tools such as the reviewed formatter and scanner, the initial design can be narrower. The dynamic and interpreted requirements remain in force. An interpreter using restrictive startup options still requires positive evidence for its actual module, import and configuration behaviour.

The positive dynamic-linking requirement in #36 and reconciliation in #40 must remain explicit even if the selected ordinary native validator is static.

### Session topology and material reuse

The accepted B.4 definitions should be retained substantially unchanged.

| Decision | Required scope |
| --- | --- |
| M — Material equivalence | Exact approved closure, member associations, origin, build, metadata, layout, target, entry roots and resolution rules. |
| K — Sharing compatibility | M, release and installation, acquisition authority, writer domain, effective runtime visibility, resolver, profile, observation, caller, operation, repository, mode, candidate, comparisons, policy and approval generation, role, trust domain, invocation, attempt, host, activation, session, owners and protection contract. |
| I — Continuing instance eligibility | Same original generation, uninterrupted custody, effective owner and recovery control, available capacity, current eligibility, applicable time, open admission and no relevant unsettled workload or conflicting right. |
| W — Fresh workload authority | Exact task or scanner assignment, independent authority, current grants, inputs, configuration, fresh reservation, limits, original workload controls, held observations and one expiring release. |

M, K and I are required to share preparation. Recheck all four at irreversible release.

Permitted variation is limited to the approved workload slot. A changed import provider, resolver, permission, observation requirement or visible runtime cannot be treated as an ordinary argument variation.

An incompatible prospective request can be routed to a separately permitted fresh preparation within the original selection. A discrepancy in an already relied-upon fact requires retrospective reconciliation.

Comparison

| Property | Fresh reference | Infrastructure-only serial pair | Protected-runtime serial pair |
| --- | --- | --- | --- |
| Session establishment | Every workload | Once per pair | Once per pair |
| Protected material preparation | Every workload | Every workload | Once per pair |
| Fresh workload and invocation checks | Every workload | Every workload | Every workload |
| Fresh release | Every workload | Every workload | Every workload |
| Independent leaf retirement | Every workload | Every workload | Every workload |
| Shared material exposure | Minimal | Limited to continuing infrastructure | Both workloads depend on protected generation |
| Recovery complexity | Lowest | Intermediate | Highest |
| Opportunity for savings | Reference | Service establishment | Service establishment and some preparation and transfer |
| Eligibility | Correctness reference | Conditional comparison | Initial optimisation candidate |

The infrastructure-only pair should remain an optional comparison. B.4 permits it only if independent disposal and replacement of each material instance are possible without changing service admission.

It should not become a second mandatory product optimisation.

Overlap remains excluded. Concurrent execution introduces a materially different accounting, interference and recovery problem.

### Retirement, disposal and failure propagation

The proposed SessionRetired needs the following decomposition.

| Fact | Minimum independent evidence |
| --- | --- |
| AdmissionClosed | All applicable new creation and discretionary release routes are irreversibly closed |
| LeafRetired | Original leaf no longer has live tasks, required original removal is established, private state is disposed of and applicable creation rights have ended |
| SessionDomainRetired | Original enclosing domain is empty and removed after the admission owner can no longer create |
| GenerationDisposed | Protected pair material, backing, aliases, relevant copies, mappings, external references and recreation rights have been discharged |
| SessionRetired | Every required leaf retired, admission closed, original enclosing domain retired and mandatory shared material disposal complete |
| CapacitySettled | Independent proof that the particular physical backing and remaining rights are irreversibly discharged or otherwise controlled under an approved equivalence |

The session main cannot establish its own future exit. The recovery holder cannot establish its own future successful completion. Outer observation must establish each terminal fact for which it is required.

On the historical read-only recovery cgroup mount, the holder can observe original objects and exercise its transferred kill control. It cannot be presumed able to remove directories through that mount. Normal removal and manager trimming need separately identified owners.

The historical retirement proof permits controlled ordering differences between an events read and manager removal. Continue requiring the original directory observation, disappearance of the relevant entry and independently held-parent evidence, with replacement excluded.

The kernel's cgroup kill semantics address concurrent activity during the operation. They do not independently prevent all future admissions through surviving rights.

Failure propagation

| Event | Required disposition |
| --- | --- |
| Partial preparation | Charge the maximum possible exposure and preserve each pending action |
| Unknown creation or release | Assume possible exercise, contain and collect, prohibit reissue |
| Recovery channel lost while holder remains healthy | Fence dependent work and allow independently authorised recovery to continue |
| Final owner lost | Prevent affected new commitments and unspent rights throughout the surviving system. Refuse the route from the outset if this cannot be guaranteed |
| First workload retirement pending | Wait within bounds. No second preparation |
| First retirement denied or irrecoverably missing | Fence immediately. A later cleanup observation cannot repair the original validation failure |
| Authority lost between uses | Refuse the second use and reassess the first against continuing dependencies |
| Shared material compromised before pair settlement | Invalidate both potentially affected provisional results |
| Second workload fails independently | Preserve demonstrably sound separate facts. Apply the failed workload and enclosing-session rules to aggregate acceptance |
| Shared material disposal interrupted | Withhold pair completion and retain associated capacity |
| Previously settled work later shown unsound | Invalidate affected historical claims and preserve prior exposure |
| Independently supported unrelated canary | Preserve its evidence when actual separation is demonstrated |
| Harmless residual reservation | May survive success only if independently controlled, completely charged and harmless to every applicable assurance claim |

A timely first positive proof can settle a pending condition. A later positive receipt cannot erase a definitive denial or prior contradictory observation.

### Capacity and time

The capacity model must be a simultaneous multidimensional model.

Include at least CPU, memory, swap, processes, descriptors, filesystem space, inodes, kernel allocations, socket and pipe buffers, evidence copies, persistent caches, manager requests and external allocations.

For every relevant resource and ancestor, the intended inequality is broadly:

```math
\text{existing exposure}
+\text{new peak}
+\text{partial and failure exposure}
+\text{protected recovery demand}
\leq\text{independently established backing}
```

Satisfying the inequality is necessary. It cannot establish progress by itself.

The design must also establish scheduling access, isolation from ordinary pressure, usable storage, bounded observation and reaction, and independent control over the relevant ancestors.

A recovery unit with its own CPU limit can still lack progress under a constrained ancestor. An inactive generation can retain charged files. A suspended VM can resume after an authority deadline.

Use appropriate monotonic and suspension-aware clocks with explicit authority-time semantics. The timerfd interface distinguishes the available clock behaviours. Deadline equality is expiry. Loss of clock continuity across restart requires independent re-establishment or refusal.

A persistent resource pool indefinitely losing capacity to uncertain historical reservations would be an operational product decision. It is outside the existing disposable qualification assumption.

## Session, activation and retirement

A serial pair can proceed only after the first workload’s release, creation and transfer rights are settled, its private state disposed of, retirement independently established and interpretation complete. Re-establish compatibility, material and instance eligibility for the new reservation and prospective identity. Require fresh W and indivisible M/K/I/W recheck at commitment. Shared failure still vetoes both results where affected. Support-only authority never enables a payload.

5. Lifecycle, session, support, release and retirement

Payload lifecycle

BootstrapBound

→ AttemptRegistered

→ SessionAccepted

→ ReservationAccepted

→ ProspectiveWorkload

→ Prepared

→ GuestStarted

→ GuestVerified

→ ChildHeld

→ FinalHeld

→ ReleasePending

→ {Committed | ReleaseDenied | ReleaseUncertain}

After commitment:

Committed

→ {ExecObserved | ExecFailed}

→ Draining

→ WorkComplete

→ LeafRetired

→ ParseAndDeliver

ExecFailed still drains both streams, establishes terminal disposition and retires the original leaf.

A proven pre-commit denial closes every release route before withdrawal. An uncertain release is treated as possible commitment: fence it, prohibit reissue, observe/recover it and retain its maximum charge.

Definitive serial ordering

1. Complete workload one with terminal evidence, both EOFs, original leaf retirement and disposal of first-use private state.
2. Interpret and deliver its output after retirement; retain provisional status against shared-session failure.
3. Re-establish current authority, custody, capacity, recovery and M/K/I eligibility.
4. Create and acknowledge fresh reservation R2 and prospective workload identity W2p against remaining capacity and authority.
5. Prepare workload two and establish its actual original controls, materialisation, confinement and final held boundary.
6. Establish complete W2; recheck M/K/I/W in the indivisible release commitment.
7. Complete workload two, close admission, retire its leaf and session domain, dispose of the protected generation, establish SessionRetired and settle capacity.

No first leaf receipt proves session retirement. No later session receipt repairs missing leaf evidence.

Binding types

- BootstrapBinding: release, installation, host lifetime, role, original endpoint, service request, peer identity and time domain.
- AttemptBinding: activation, session, attempt, original main, parent, kill/events/membership controls.
- LeafBinding: assignment, reservation, prospective workload, original parent/leaf and generation.
- MaterialBinding: assignment, transfer, material role, destination and protected generation.

Later facts are immutable joins; earlier records are not rewritten.

Support-only preparation

Support may test the continued availability of an already approved contract, grant, runtime or enforcement facility. It cannot grant payload authority.

Its preparatory guest has fourteen handles, in order:

1. mount namespace;
2. user namespace;
3. network namespace;
4. PID namespace;
5. cgroup namespace;
6. UTS namespace;
7. IPC namespace;
8. root;
9. current executable;
10. mount information;
11. network information;
12. security label;
13. memory maps;
14. executable-format registry.

There is no payload handle, release slot or payload-only message class. Completion requires SupportComplete, disposal or retirement of every created object, admission closure and capacity settlement. If nothing was created, use NonCreationProved.

### Component architecture

Retain the four Rust programmes and the portable TypeScript control plane.

| Component | Permitted responsibility |
| --- | --- |
| ci-prepare | Separately authorised fixed installation, dedicated execution identity, fixed service establishment and teardown. |
| ci-exec | Generic execution, materialisation, verification, bounded supervision, native observation and enforcement. |
| ci-recover | Independently executing recovery, original-object control, admission fencing, retirement and resource evidence. |
| ci-guest | Restricted guest startup, original observation, controlled child creation, final restrictions and authorised transition. |
| TypeScript | Policy, comparison, planning, tool verification, orchestration, reviewed validator semantics, parsing, reconciliation and judgement. |

The preparer receives no candidate data, arbitrary command, repository-specified executable, payload descriptor or general manager instruction.

An exclusively controlled dedicated shared UID for execution and recovery can remain a qualification candidate. Approval requires effective evidence against same-identity signals, tracing, descriptor duplication, filesystem interference and recovery starvation. Different service units alone do not establish that separation.

### Authoritative positive lifecycle

Replace [Session, activation and retirement](native-lifecycle.md#session-activation-and-retirement) abbreviated lifecycle with the following mandatory order.

| Stage | Required transition and evidence |
| --- | --- |
| 1. Prior protection | Establish independently backed finite capacity, protected recovery headroom, ownership of partial work and surviving creation rights before the earliest attributable commitment. |
| 2. Acquisition and installation | Verify the applicable release and current authority. Protect verifier acquisition, staging, installation, update and partial generations. |
| 3. Service submission | Establish the recovery service, then the restricted execution service. Charge manager requests as potentially effective from submission. |
| 4. Activation and bootstrap | Verify original service activations, manager relationships, executable instances, endpoints, identities and permissions. Close or constrain all retained bootstrap copies. |
| 5. Original attempt registration | Create the empty attempt domain and monitor subgroup. Independently retain original main, parent, domain, kill, events and membership evidence, deadlines and recovery resources. |
| 6. Session admission | Permit the single authorised main migration. Verify placement and the closure of alternative migration rights. Issue SessionAccepted only afterwards. |
| 7. Reservation | Establish the exact assignment, R and Wp. Reserve protection, execution, observation, capture, disposal and recovery resources. |
| 8. Preparation | Verify fresh or restored material identically, establish the protected generation and actual input projection, reconcile writers and partial allocations. |
| 9. Domain registration | Establish the original limited workload domain and exclusive creator controls. Independent recovery acknowledges them before creation. |
| 10. Controlled creation | Create the subordinate supervisor under the controlled domain. Independently establish its original identity while inert. Account for all subsequent setup and crun processes. |
| 11. OCI creation | Invoke the approved crun create operation. Verify original init identity, pidfd, membership, bundle, state and controlled start object. |
| 12. Guest start | Exercise a separately controlled startup right for the approved guest. Assume possible startup if the outcome is uncertain. |
| 13. Guest verification | Verify the complete original guest observation, effective root, mounts, mappings, credentials, labels, registry, descriptors, network and cumulative restrictions. |
| 14. Inert child | Under prior creator control, establish a distinct child incapable of exercising payload authority independently. Verify its original identity and membership. |
| 15. Final hold | Establish effective final filters, descriptor inventory, credentials, input/runtime view, observations, live recovery and held material correspondence. |
| 16. Complete W | Establish all required fresh workload authority against the exact selected intent, physical binding and held originals. |
| 17. Consequential commitment | Recheck applicable M/K/I/W, cancellation, time, custody and authority in the same indivisible step as consuming the release right. |
| 18. Actual execution | Independently establish native exec and actual executable/context, or a separately verified failed-exec disposition. |
| 19. Native completion | Continually drain both streams, preserve first stop, observe native wait, descendants, limits, EOFs and consumption evidence. |
| 20. Leaf retirement | Close creation routes, collect descendants, prove original emptiness and removal, and dispose of first-use private workload state. |
| 21. Trusted interpretation | Transfer the complete protected capture after retirement. Invoke the reviewed parser only with sufficient native evidence. Deliver independent worker and host evidence. |
| 22. Enclosing retirement | Close session admission, retire the original enclosing domain, dispose of shared protected material, settle owners and issue SessionRetired. |
| 23. Capacity settlement | Reconcile backing, copies, mappings, external references and unspent rights. Release only independently established reclaimed capacity. |

The monitoring process and workload leaves remain distinct. An initial fresh session uses one execution/recovery activation pair for one session. The execution main enters the attempt monitor subgroup, avoiding internal processes in a domain that distributes controllers.

The earlier positive evidence supports the need for these distinctions. It does not qualify the replacement implementation.

- [oci-independent-recovery.md](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/oci-independent-recovery.md#L19-L28)
- [oci-supervision.md](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/oci-supervision.md#L5-L16)
- [oci-workload-lifecycle.md](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/oci-workload-lifecycle.md#L79-L103)

### Fresh and serial execution

The correctness reference remains fresh protected preparation and fresh single-operand execution.

For the conditional pair, preserve the B.4 distinctions.

| Requirement | Meaning |
| --- | --- |
| M | Approved material equivalence, including actual member-to-content relationships, layout, provenance, resolver and closure. |
| K | Exact sharing compatibility across the invocation, candidate, policy, authority, release, role, trust domain, session, activation and effective profile. |
| I | Continuing eligibility of the same protected instance, including uninterrupted protection, independent recovery, current time, remaining resources and absence of unsettled prior use. |
| W | Complete fresh authority for this exact actual workload. |

Authoritative reference:

[runtime-reuse.md](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/runtime-reuse.md#L21-L30)

The first assignment must reach stages 18–21 above. Its release, creation and transfer rights must be settled. Its leaf and private state must be independently retired. Parser transfer and required first-use evidence must be complete.

Only then may the authority re-establish M/K/I and reserve R2 and W2p. The second workload receives a new confinement, original controls, materialisation, held observation, W2, release, output and retirement.

Apply both serial requirements in order. Prospective W2p cannot authorise release.

- Before second preparation, establish and acknowledge R2 and W2p against remaining capacity and authority.
- Before second release, establish complete W2 against the actual second workload and recheck M/K/I/W2 at commitment.

The first result remains provisional against shared-generation failure, enclosing retirement failure and other applicable unresolved obligations. A later independently established interruption in protection invalidates dependent credit from the earliest affected point.

An incompatible proposed second use may be declined without invalidating independently sound earlier work. Evidence of actual drift in a relied-on fact has the stronger consequence of fencing and reconciliation.

No overlap, persistent validator, shared writable guest, cross-attempt reuse, project-workload pairing or cached verdict is admitted.

### Support-only preparation

The native design fourteen-handle layout follows correctly by removing the payload from the historical fifteen-handle observation.

The fixed order is:

1. Mount namespace.
2. User namespace.
3. Network namespace.
4. PID namespace.
5. Cgroup namespace.
6. UTS namespace.
7. IPC namespace.
8. Root.
9. Current executable.
10. Mount information.
11. Network information.
12. Security label.
13. Memory maps.
14. Executable-format registry.

Support may verify an existing grant, contract, runtime, material or effective technical facility. It cannot supply a missing grant, expand an approval or establish a condition whose proof inherently requires an actual payload.

Use a distinct support description and observation variant. No payload operand, executable target, release slot, inert payload child or execution right exists.

The permitted terminal path is:

```text
Support reserved
    -> necessary preparation or approved preparatory guest
    -> verified non-releasing observations
    -> SupportComplete
    -> disposal and retirement of all created originals
    -> enclosing closure and capacity settlement
```

If nothing was created, require positive NonCreationProved evidence, including extinction of any queued creation requests. The absence of a workload record supplies no such proof.

Support retains class 30 SupportComplete. Classes 27–29 and 31–38 are prohibited for payload use on support routes. Output and consumption messages associated with a payload cannot occur.

### Fault dispositions

| Fault | Mandatory disposition |
| --- | --- |
| Failure before registration | Prevent creation, account for pending manager and storage effects, obtain positive non-creation or collect actual originals. |
| Partial registration or missed acknowledgement | Withhold migration and creator admission. Retain charges and potentially effective rights until resolved. |
| Creator loss | Independent recovery prevents further creation and collects the original domain. |
| Proven release denial | Close every effective release route before confirming withdrawal. |
| Uncertain release | Assume possible commitment, fence, prohibit reissue, preserve maximum exposure and collect observations. |
| Failed exec | Preserve committed right and failed native transition. No payload exit status or successful processing credit. Drain and retire. |
| Missing EOF, wait, consumption or retirement | Withhold the corresponding evidence. Preserve reliable observations and failures. |
| Cancellation | Suspend affected commitment and reliance immediately. Establish effective withdrawal independently. Continue containment. |
| Suspension or clock discontinuity | Require current authority before the first resumed commitment, including preparation. |
| First retirement denial | Fence the affected session immediately. Do not prepare or release the second workload. |
| Later shared-material loss | Invalidate affected provisional results. Retain independently proven disposal facts where still sound. |
| Recovery loss | Block dependent validation and prevent surviving actors from exercising new rights. Quarantine disputed resources. |
| Final independent owner loss | A surviving effective fence is indispensable. Without it, initial admission is unavailable. |
| Independent canary | May proceed only when original control, backing, observation and recovery are demonstrably independent of the affected scope. |

The historical recovery cases remain required, including main loss, loss before release, manager stop, runtime expiry, channel loss, independent deadline and interrupted cleanup.

The exact distinction between pending proof, denial, final omission and disputed control is important. A timely outstanding proof can be awaited within an independently protected bound. A denial cannot be converted into a delayed success.

[host-admission.md](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#L61-L109)

### Full-capture output

Select bounded full capture with independent native drain for initial qualification. Retain both streams in protected custody.

The frozen workloads have small output limits.

| Profile | Stdout | Stderr | Combined |
| --- | --- | --- | --- |
| shfmt | 512 | 256 | 512 |
| Gitleaks | 0 | 256 | 256 |
| Gitleaks output-exhaustion control | 0 | 1 | 1 |
| Proposed generic maximum | 261,952 | 261,952 | 261,952 |

All values are bytes. Individual validator ceilings remain controlling.

Relevant implementation:

- [shfmt.ts](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/shfmt.ts#L47-L81)
- [execution-observation.ts](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/execution-observation.ts#L94-L157)
- [gitleaks-snapshot.ts](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/gitleaks-snapshot.ts#L63-L80)
- [oci_internal_service.py](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/scripts/oci_internal_service.py#L163-L190)

The essential correction is separate capture ownership.

Reserve protected capture and parser-input storage outside the original workload leaf, under the trusted native execution authority and the independent attempt's accounting. Establish its identity, exclusive writer and reader permissions, release association, maximum size and disposal obligation before release.

The retained authoritative formatter source must also survive leaf disposal. It can remain with the trusted immutable source custodian. Retaining a mutable workload scratch directory for this purpose would violate the serial barrier.

During execution:

- Drain stdout and stderr independently from creation.
- Maintain independent cumulative counts and hashes.
- Enforce stream and combined limits before retaining additional bytes.
- Record the first effective stop permanently.
- Continue controlled draining or discard during termination so a full pipe cannot prevent recovery.
- Establish both EOFs separately, including for empty streams.
- Preserve failed-exec, signal, limit, cancellation and incomplete-observation dispositions independently.

After complete native disposition and independent leaf retirement, freeze the capture and transfer it once to the reviewed parser.

A blocked or lost receiver cannot delay independent collection. Receiver loss, digest mismatch, incomplete transfer, stalled credit or parser refusal prevents successful interpreted evidence. Protected storage and copies remain charged until independently disposed of.

No second authoritative parser delivery may be elected after uncertain transfer.

### Architectural boundary

The controlling repository sources include the [ADR index](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/adr/README.md), [ADR-0011](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/adr/0011-execution-isolation.md), [ADR-0012](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/adr/0012-typescript-and-rust.md), [ADR-0013](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/adr/0013-execution-sessions.md), [ADR-0014](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/adr/0014-native-distribution.md) and [ADR-0015](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/adr/0015-scanner-coverage.md).

The replacement has four native programmes and a protected TypeScript coordinator.

| Component | Responsibility and permitted boundary |
| --- | --- |
| Portable TypeScript core | Discovery, impact, policy, authoritative obligation selection, contract interpretation, capability and settings resolution, evaluator semantics, scanner reduction, reconciliation and public projection |
| Local and Actions adapters | Source acquisition interfaces, trusted host-specific observations, GitHub caller and job interpretation, protected coordination and transport integration |
| `ci-prepare` | Narrow authorised installation, dedicated account and service establishment or teardown, fixed manager operations, release/profile correspondence |
| `ci-exec` | Generic enforcement, controlled creation, effective configuration, held-object inspection, resource and stream supervision, observation and restricted actuation |
| `ci-recover` | Independent original-control ownership, deadline enforcement, admission fencing, containment, retirement and unresolved-charge preservation |
| `ci-guest` | Minimal in-container startup, independently checkable observation, child restriction and held transition |

The coordinator retains validator semantics. A validator-specific path, option or output parser does not enter a privileged native role. A native descriptor conveys an identified generic operation, original material, restrictions and authority. It cannot convey an arbitrary executable programme, root shell command, manager method or policy override.

The preparer has no repository intake, tool downloader, scanner parser or arbitrary deployment function. Provisioning and installation remain separate. Native roles cannot promote candidate-supplied settings into execution authority.

Keep the strict TypeScript core independent of Node, Linux, Rust and GitHub. Keep direct upstream integration, the capability registry, checked planning and existing secret-safe reporting.

### Prior protection and trust

Prior independent capacity, recovery and continuing authority govern every delivery route.

| Finding | Requirement |
| --- | --- |
| F1 | Treat the logical minimum as a contract. Establish actual physical and temporal capacity before commitment |
| F2 | Include inherited process, queue, manager, storage and earlier-authority exposure |
| F3 | Distinguish a transferable discretionary right from an independently committed exact action |
| F4 | Count physical generations, partial establishment, shared backing, surviving rights and independent recovery together |
| F5 | Separate Strategy C migration from unchanged v1 behaviour |
| F6 | Preserve adverse distinctions, uncertainty and harmless charged residue |
| F7 | Preserve [reply allocation, job insertion, successful reply population and transmission](#authority-before-commitment) in that order. Account for lost replies. |

The reference protection is an independently bounded disposable Linux lifetime per protected role, implemented only where existing admitted infrastructure provides it.

Before the first platform-specific verifier prerequisite, release acquisition, account, service request or controlled creation, establish all of the following through existing independent authority.

- Original owner, effective exclusion and continuing control.
- Actual reservation and headroom across every permitted simultaneous state.
- Independent protection and recovery of partial establishment.
- Authentic original controls over deferred manager actions, creators, writers, recipients, queued capabilities and prior generations.
- A surviving effective barrier against new discretionary exercise after final-owner loss.
- Visibility of actual earlier commitments and possible late effects.
- Capability to retain indispensable failure evidence or permanently exclude the affected scope.

No locally started verifier, peer, service or recovery programme can prove its own indispensable establishment precondition. No new trusted facility, routine administrator dependency or automatic privilege escalation is assumed.

Use the eight corrected adverse distinctions as acceptance obligations.

1. Preserve an exact valid commitment made before owner loss. Prevent additional discretionary action.
2. An authorised queued inert creation may remain possible. Its eventual payload release still needs an effective veto.
3. Communication loss with independently healthy recovery suspends new uncertain action. It does not establish recovery loss.
4. Authentic original-object retirement denial removes credit. Malformed or unrelated adverse evidence establishes its own integrity defect.
5. Harmless protected residual capacity can coexist with success only when permitted and completely accounted for. Required disposal remains compulsory.
6. An admitted correction in transit remains an obligation.
7. A publication followed by failed gate or enclosing completion cannot authorise reliance.
8. Prospective supersession ends future eligibility. A retrospective defect removes affected historical credit while preserving actual exposure.

These apply through restart, suspension, restored actors, late creation, delayed receipt and surviving rights.

### Lifecycle and original authority

The proposed programmes use the following native interfaces.

- Linux cgroup v2 and delegated systemd service management.
- The approved distribution `crun` and reviewed OCI specification.
- Original directory and object descriptors, process descriptors, verified membership and original kill controls.
- Narrow direct `libsystemd.so.0` access in preparation.
- Reviewed Rust wrappers where they preserve complete semantics.
- Explicit raw ABI boundaries for facilities such as exact ancillary inspection, controlled process creation, native observation and freestanding guest startup.
- Generic, bounded private local communication.
- Independent monotonic deadlines and cancellation.
- No general-purpose privileged execution interface.

The causal sequence is mandatory.

| Stage | Earlier protection and resulting fact |
| --- | --- |
| Establishment | Existing enclosing owner covers pending manager requests and initial service processes |
| Execution service | Establish approved delegation and execution main in its startup monitor subgroup |
| Empty attempt | Establish the attempt domain and its monitor child, controller distribution and limits |
| Independent registration | Recovery obtains and verifies the original main, attempt, parent, kill, events, monitor and membership controls |
| Migration | Execution main may move into the registered monitor only after independent protection is effective |
| Accepted session | Verify actual activations, accepted proposal, registration, migration, membership and absence of competing migration authority |
| Reservation | Bind the selected logical assignment, prospective workload, independent backing, deadlines and physical binding |
| Material | Establish exact contents, layout, runtime, settings, rights and immutable generation |
| Empty leaf | Establish limits and original leaf controls before the controlled creator acts |
| Creation | Put supervisor/runtime and all relevant descendants inside the protected domain |
| OCI create | Verify actual init process, bundle, original start object, state and membership |
| Guest start | Use the approved OCI start transition. Verify the guest's actual execution environment |
| Restricted child | Establish and observe the child's own original controls and restrictions independently |
| Final hold | Verify the effective runtime, mappings, executable, credentials, descriptors, configuration lookup, environment and cumulative restrictions |
| Workload authority | Construct final fresh `W` only after all applicable current predicates and independent recovery are established |
| Release | Reserve and exercise one actual payload right under independent veto |
| Supervision | Observe real native exec, exits/signals, EOFs, limits, cancellation, descendants and witness data |
| Leaf retirement | Close creation, retain original controls, prove terminal emptiness and independent retirement |
| Interpretation | Transfer preserved capture to the approved parser after the required retirement |
| Enclosing retirement | Settle material, pending requests, service processes, endpoints, external rights, session and original controls independently |
| Capacity | Release only independently disposed backing. Keep all other charges |

The execution, recovery and guest actors are distinct logical bindings. Sharing an operating-system UID requires specific proof against signalling, tracing, descriptor acquisition, filesystem substitution and recovery starvation. It cannot follow from separate service names.

The proposal uses the more conservative qualification route of separately protected roles. An exclusively controlled shared UID remains an alternative requiring the complete B04 proof.

### Session topology

Fresh establishment is the correctness reference.

The optional successor comparison permits a protected serial pair. The second assignment must satisfy new independent eligibility after the first workload has retired and its interpretation and relevant outstanding obligations are known.

Preserve three distinct tests.

- **M** establishes actual material equivalence, including content, layout, provenance, resolver and closure.
- **K** establishes compatibility across invocation, candidate, role, trust domain, policy, authority, release, activation, session and effective profile.
- **I** establishes continuing eligibility of that same protected instance, including time, remaining resources, uninterrupted protection, recovery and prior-use disposition.

All three are necessary. A cache hit or a content digest cannot establish I.

Each workload receives its own reservation, leaf, controlled creator, held identity, output accounting, release right, witness and retirement. A serial successor cannot reuse the preceding workload authority or inherit its successful disposition.

Cumulative immutable records remain charged across the pair. A shared protection failure can withdraw both assignments' affected credit. Capacity released by one workload is reusable only following actual independent disposal and a fresh generation.

The analytical comparison covers fresh preparation, protected retained material and, where independently separable, infrastructure reuse with fresh material. Concurrent overlapping workloads are excluded from this profile.

### Capture and timing

Select protected full capture, with independent native drain from creation.

| Profile | Stdout | Stderr | Combined |
| --- | --- | --- | --- |
| Frozen shfmt comparison | 512 | 256 | 512 |
| Frozen Gitleaks comparison | 0 | 256 | 256 |
| Gitleaks exhaustion control | 0 | 1 | 1 |
| Proposed generic upper reference | 261,952 | 261,952 | 261,952 |

All quantities are bytes. The selected tool limit governs.

The generic combined maximum can require five chunks across two streams. Four directional credits do not authorise retaining only four chunks. Freeze and protect each complete stream, its observed length, overflow disposition, EOF and native context independently. Serialise its subsequent transfer under the directional credit and receipt-storage limits.

The scanner example below selects the narrower actual scanner limits. Its transport reservation has one stderr data position and zero stdout data positions. An additional stream chunk is outside that selection.

Use [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) deadlines and independently established time relations.

| Boundary | Maximum |
| --- | --- |
| Ordinary admission | Attempt +900 s |
| Snapshot acquisition | Opening +30 s |
| Historical acquisition | Opening +15 s |
| Projection | Opening +3 s |
| History assignment | First admission +120 s |
| Native exchange | Opening +30 s |
| Preparation and hold | Admission +30 s |
| Scanner payload | Commitment +2 s |
| Scanner observation | Commitment +8 s |
| Correction | Applicable earliest cutoff, at most attempt +930 s |
| Evaluation and reconciliation | Attempt +960 s |
| Judgement | Attempt +990 s |
| Publication and terminals | Attempt +1,050 s |
| Initial reliance | Attempt +1,080 s |
| Ordinary custody | Attempt +1,200 s |

Intersect every bound with applicable enclosing and earlier authority limits. Equality is expired. The latest possible observation must precede the earliest possible expiry.

A discontinuous clock, restart or suspension prevents consequential progression until independently re-established. Expiry cannot discharge unresolved duties.

## Assignments, protected reuse and capture

### Creation, hold, enforcement and consequential release

The mandatory sequence is:

1. Establish original independent protection.
2. Verify applicable installation, release and activation.
3. Establish the recovery service.
4. Establish the execution service.
5. Verify endpoints and extinguish improper bootstrap copies.
6. Create the empty original attempt domain and separate monitor subgroup.
7. Register the original main, parent, domain, kill, events and membership controls with R.
8. Obtain successful original vector acceptance and recovery acknowledgement.
9. Permit the single authorised main migration.
10. Verify placement and extinction of alternative migration rights.
11. Admit the accepted session.
12. Reserve the assignment and issue Wp.
13. Establish protected material, writer closure and original input projection.
14. Register the empty original workload domain and controls.
15. Establish the controlled creator.
16. Perform the approved crun create operation.
17. Verify actual original init identity, bundle, start object and placement.
18. Exercise the separately authorised guest startup.
19. Verify effective guest observations.
20. Establish the applicable restricted child under prior containment.
21. Verify the final held boundary.
22. Establish complete W.
23. Recheck effective authority and consume the single release right.
24. Independently establish exec or failed exec.
25. Supervise, capture and observe.
26. Independently retire the leaf.
27. Perform the authoritative parser transfer.
28. Close the enclosing session and settle capacity.

The controlled creation boundary must cover the creator and any setup or runtime children from their first effective instruction.

The earlier historical OCI lifecycle and independent recovery arrangement establish relevant original-object requirements.

Effective commitment

Class 64 is the final authority-bearing transition under this proposed route.

The release right is consumed at the earliest point at which the original held guest or child can actually exercise payload authority without another effective veto.

Where delivery of class 64 makes execution independently possible, commitment occurs at effective delivery or an earlier irreversible exposure of that delivery.

A later class 65 report or class 32 observation cannot move commitment later.

If a queued class 64 can survive cancellation and later become effective, the release must be treated as possibly committed from the earliest point at which that queue can no longer be prevented.

The protected owner must establish effective exclusion of stale queued commands or classify the operation as uncertain.

Successful execution requires actual correspondence between the release, original child, image, context and native event.

A failed exec retains a consumed release and actual failed native transition. It has no invented payload exit.

### Capture, retirement and interpretation

Capture is protected outside the original workload leaf.

Reserve both capture streams and their observation capacity before release. Retain the authoritative formatter source independently of the disposable leaf.

Drain stdout and stderr independently from creation through termination.

Record:

- Actual cumulative byte counts.
- Exact retained bytes up to the applicable ceilings.
- Individual stream hashes.
- Combined charge.
- First effective stop.
- Both EOF observations.
- Actual wait and exec relationship.
- Applicable termination, cancellation, limit and descendant outcomes.

The limits are:

| Profile | Stdout | Stderr | Combined |
| --- | --- | --- | --- |
| Gitleaks | 0 | 256 | 256 |
| Gitleaks exhaustion control | 0 | 1 | 1 |
| shfmt | 512 | 256 | 512 |
| Generic proposed capture | 261,952 | 261,952 | 261,952 |

A limit breach prevents successful processing. Controlled draining or discard during termination must still allow independent recovery.

Class 55 can establish capture completion before leaf retirement.

Classes 35 and 36 for authoritative parser transfer require completed native disposition and applicable independent leaf retirement.

Two separate transfers exist for the streams, even where a stream is empty.

An interrupted authoritative delivery is never resumed by choosing a new preferred parser result.

The formatter reference is shfmt 3.12.0, exact reviewed dialect, -i=0, -- and the exact approved operand. A successful zero-exit render requires non-empty stdout and empty stderr, with comparison against the retained source. The frozen adapter presently fixes inputs/-check file.

### Session reuse and recovery

Fresh reference and serial candidate

Fresh protected preparation and fresh single-operand execution are the correctness references.

The only initial reuse candidate is a bounded pair of fresh workloads under one invocation, attempt, activation, applicable role, trust domain and compatible session.

Require:

| Predicate | Meaning |
| --- | --- |
| M | Exact material equivalence, provenance, member relationships, layout, resolver and closure |
| K | Exact sharing compatibility across invocation, candidate, policy, release, authority, trust, role and effective profile |
| I | Continuing eligibility of the same protected instance, uninterrupted protection, recovery, capacity and absence of unresolved prior use |
| W | Fresh complete authority for the actual intended workload |

Before the second reservation require:

- First release and creation rights settled.
- Actual first native disposition.
- Complete first captures.
- First leaf independently retired.
- First private workload generations disposed of or otherwise settled.
- Authoritative parser transfer and required first-use evidence complete.
- All applicable first-use transfer and correction obligations accounted for.
- Independent surviving recovery.
- M, K and I re-established.
- Sufficient remaining capacity and lifetime.

Then establish R₂, Wp₂ and its physical binding.

Before the second release establish its actual fresh held boundary and complete W₂, and recheck M/K/I/W₂ indivisibly at release.

A harmless compatibility difference can prevent the proposed second use while leaving independently sound first-use evidence intact.

An interruption in relied-on common protection invalidates dependent evidence from the earliest affected point. The first result remains provisional until shared-generation and enclosing retirement obligations close.

No overlap, persistent validator, cross-attempt reuse, shared writable guest, project execution pairing or cached verdict is permitted.

The approved reuse analysis remains controlling.

Independent recovery

R must have effective independent original control before the applicable creation.

The protected owner must retain the ability to prevent or contain delayed effective commitments after ordinary authority has failed.

| Fault | Required independent response |
| --- | --- |
| Partial original registration | Prevent migration, retain received handles and unresolved rights |
| Manager request pending | Treat creation as possible until independently cancelled or settled |
| Main loss before release | Fence migration and release, collect actual descendants |
| Creator loss | Prevent additional creation, collect the original domain |
| Execution service loss | R acts using prior original authority |
| Recovery service loss | Prevent new affected commitments, invoke independently protected lifetime containment |
| Stalled or lost channel | Preserve delivered prefix and outstanding rights, contain independently |
| Original deadline expires | Enforce containment using the independent clock and reserved headroom |
| Interrupted hand-off | Preserve both original ownership possibilities and charges |
| External mapping or queued descriptor survives | Retain capacity and prevent disposal credit |
| First retirement denied | Fence the session and refuse second preparation |
| Final independent owner lost | Permanent affected fence and quarantine |

Kernel subtree termination is insufficient to prove that a surviving manager, creator or delayed migration cannot subsequently introduce work. The kernel cgroup v2 documentation establishes the available cgroup control semantics. Effective exclusion of independent later creation remains an additional requirement.

A preserved original directory and parent relationship is required for removal. A kill handle or read-only cgroup view does not confer removal authority.

Where original manager trimming is relied upon, prove original offlining or disappearance, parent-entry absence and absence of substitution. A missing removal proof retains the affected retirement obligation.

### Session reuse

Retain [Assignments, protected reuse and capture](native-lifecycle.md#assignments-protected-reuse-and-capture) and the [B.4 runtime reuse requirements](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/runtime-reuse.md).

The fresh reference remains mandatory.

The only proposed initial reuse is a bounded pair of fresh serial workloads within one eligible trust domain and attempt.

Before the second reservation independently establish:

- First workload disposition, captures and interpretation.
- First leaf retirement.
- Applicable transfer settlement and correction accountability.
- First private material disposal or an explicitly harmless surviving charge.
- Continuing independent recovery.
- Material equivalence M.
- Sharing compatibility K.
- Continuing instance eligibility I.
- Remaining capacity and lifetime.

Then issue a fresh reservation, prospective workload, physical binding, held boundary, workload authority W and release.

At the second release recheck M, K, I and W indivisibly.

A harmless incompatible second proposal fences the second workload without invalidating independently sound earlier work.

A lapse in common protection reaches back to the earliest possible affected point. Reassess every dependent original, including the first workload. Matching digest samples before and after the lapse cannot repair it.

Retain independently supplied first-use evidence and actual exposure even when the shared result becomes invalid.

The shared contract credits no automatic reuse saving.

### Lifecycle and adverse routes

Use the 48 relationships and flag definitions of the [lifecycle component](judgement-and-publication.md#lifecycle-component) with the [directory and presence amendments](judgement-and-publication.md#lifecycle-and-directory).

`m` counts issued, represented logical live assignments. A selection without dispatch has no assignment row. Its selected obligation and absence of dispatch remain recoverable in ordinary or scanner authority.

A failed pre-assignment bootstrap has the earlier attempt, reserved service role, bootstrap authority and original failure, represented through central producer, adverse and custody records. It cannot create a fictitious assignment.

For an issued assignment the following rule is cumulative.

| Event | New required relationships | Prohibited inference |
| --- | --- | --- |
| Actual dispatch | 1–4, 48 | Physical reservation |
| Activation and session proposal | Applicable 5–9 | Accepted session |
| Registration and migration | 10–12 as actually achieved | Membership from a request |
| Reservation and binding | 13–15 | Material generation |
| Material preparation | 16–17 as achieved | Successful verification following interrupted creation |
| Domain and creator | 18–20 | Guest established |
| Guest | 21–22 | Payload child |
| Held payload | 23–25 | Release |
| Complete authority | 26–27 | Consumption |
| Actual prevention or exercise | 28 | Successful exec |
| Exec | 29–30 where actual | Successful exit |
| Capture | 31–35 independently as reached | Complete parser input |
| Applicable stop | 36 | Subsequent ordinary progress |
| Leaf retirement | 37 | Session retirement |
| Parser and result | 38–40 independently as reached | Missing partner report |
| Support | 41–42 as applicable | Payload relationships 23, 26–35, 38–40 |
| Enclosing retirement | 43–44 | External disposal |
| Disposal and settlement | 45–48 | Release of disputed resources |

A missing required predecessor forbids subsequent **positive credit**. Actual later prohibited events remain adverse evidence.

Before successful parsing require verified complete attributed capture and applicable leaf retirement. Failed exec retains spent release, original failed-exec observation, no invented payload exit, actual captures where established and genuine retirement.

Support without preparation uses its earlier proof and non-creation evidence without a logical live assignment. Preparatory support uses its actual row. A support guest may exist without a payload child.

For assignment rows, count the actual non-zero references, keep the ten-bit class mask distinct from the original descriptor collection and preserve issued assignment F. The four D values and charge quantities retain [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) meanings.

Use fixed central producer rows even when an independently inapplicable actor never activated. Mark absent-by-design, preserve its earlier constraint and actual absence basis, with no activation or invented closure.

Retain directory indices 0–530, zero entries 531–1023, canonical component order and non-overlapping sibling extents.

For diagnostic selection use [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions) 64-code vocabulary. Apply the shared contract effective-sequence ordering, then code, subject class, subject ordinal and discovery sequence. Use 57 for mandatory-sum overflow, 58 for individual component overflow, 59 for whole-decision overflow. The first 63 plus continuation rule requires the full independently retained collection.

### Lifecycle references

Explicitly supersede the selected-undispatched assignment row in [Decision components, lifecycle and dispositions](judgement-and-publication.md#decision-components-lifecycle-and-dispositions).

`m` counts genuine issued represented logical assignments.

A selected subject without issued LA has no assignment row. Its expectation, non-dispatch and any attempted prohibited activity remain independently represented.

For issued assignments use [Assignments, protected reuse and capture](native-lifecycle.md#assignments-protected-reuse-and-capture) cumulative milestone rule and all [48 lifecycle relationships](judgement-and-publication.md#lifecycle-component). Preserve the following distinction for each reference.

| State | Representation |
| --- | --- |
| Required and actually established | Earlier typed R |
| Required but absent | Zero relationship and independent adverse original |
| Independently inapplicable | Zero relationship and genuine inapplicability basis |
| Prohibited but actually observed | Actual adverse original and independently identified prohibited relationship |
| Not reached | Zero relationship without a fabricated later observation |

When a later prohibited event cannot occupy its positive reference, the independently indexed adverse observation names its actual event, missing predecessor, reason and surviving effects. The supplementary adverse collection retains it.

Preserve release consumption following failed exec. Preserve an actual terminal where its report is absent. Preserve leaf retirement and enclosing retirement independently.

An actual support-only preparation cannot gain payload relationships from a later prohibited action.

The compact row reference count is the number of populated references. The predicate class mask remains independent of that count.

The proposal uses **serial prior exclusion of competing hazardous effects** for the bounded comparison.

Before the earliest act capable of transferring an independently actionable installation or malformed-delivery capability, require the independent controller to establish all of the following.

1. The exact applicable sender, receiver, endpoint, activation, ticket, backing, receptor and protected installation allowance.
2. Complete outstanding capability membership, including queued work, retained copies, external recipients, replacement or restored actors and delayed native effects.
3. Effective exclusion of another independently actionable hazardous transfer requiring the same capacity.
4. Reserved independent observation, enumeration, containment, terminal and recovery capacity before exposure.
5. A current eligibility, cancellation, stop and authority check indivisible from making the act actionable.
6. Continuing exclusion of new exposure until every relevant earlier capability is irreversibly extinguished or safely controlled within separate earlier funding.

If a prospective instruction itself gives another actor discretion to act without a further enforceable check, that transfer is the controlling boundary. An admission-time check alone is insufficient. Refuse the route before that earlier transfer where these guarantees cannot be established.

Bind the earlier route restriction at T20, backing and token at T24, exposure or prevention at T7, observed holders and writers at T9 and T25, remaining rights at T26 and independent closure at T10. The installation and adverse groups in C15 must cover all actual enumeration, credential, installation, vector and cleanup duties. Refuse if any independent original lacks capacity.

### Delayed malformed arrivals and late creation

A nominal 73-byte credit capable of receiving a maximum malformed frame retains its own separately protected receptor and generation through actual extinction. A separate ticket cannot borrow that receptor. A second independently possible arrival against an occupied exclusive allowance requires earlier additional funding or effective prior exclusion.

The same rule applies to a manager operation that can create a later object after a nominal retirement, an outstanding installation request and a sender retaining a usable grant. Before any refund or reuse, independently establish terminal disposition of every creation right, absence of reopened routes and irreversible disposal of identified backing, copies, mappings and external references.

Preserve separate workload and session retirement. Retain charges through restart, suspension, replacement, uncertain clock mapping or controller loss. A negative receipt, observed emptiness, successful stop or surviving summary cannot establish these barriers.

This follows the published [operation-custody requirements and late-creation counterexamples](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/operation-custody.md#recovery-capacity-and-retirement) and [continuing eligibility](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#before-another-client-commits).

**Disposition.** The [delayed-arrival exclusion](#delayed-malformed-arrivals-and-late-creation) requires prior funding or effective prevention. Its effective supplier remains unproved. Serialisation may increase latency and complicate dependent exchanges. The competing alternative must fund every simultaneously actionable effect, including delayed adverse effects. Neither alternative presently establishes operational feasibility.

[Assignments, protected reuse and capture](native-lifecycle.md#assignments-protected-reuse-and-capture) moves the control boundary to the earliest independently actionable capability. This agrees with the [operation-custody decision](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/operation-custody.md#decision-a--conditional-release-specification).

### Additional finding — Serial physical disposal does not restore immutable evidence capacity

An equally important adverse history needs no concurrent installation.

Suppose the first installation is independently contained and its physical objects disposed. Their genuine original observations, 416 earlier indexed records and historical custody evidence still belong to the protected retained population.

A subsequent separately authorised hazardous containment operation cannot overwrite those 416 records merely because the original objects disappeared. [Admission and independent comparison](delivery.md#admission-and-independent-comparison) prohibits reusing a populated location within the retained generation. [Assignments, protected reuse and capture](native-lifecycle.md#assignments-protected-reuse-and-capture) also makes the reservations exclusive.

This distinction survives even if no ordinary progress is permitted after the original stop.

Apply the serial exclusion to both currently actionable effects and the remaining independently available original-record capacity. Release of a physical generation must never replenish its consumed historical evidence positions. Require a distinct earlier funded retained population for any subsequent independent installation, or refuse before its earliest actionable boundary.

A validated negative receipt can settle the transport debt to `(0,0,0)` while installation custody remains outstanding. It establishes neither accepted registration nor migration, release, retirement or cleanup.

The repository's [late-creation counterexamples](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/operation-custody.md#recovery-capacity-and-retirement) reinforce the distinction.

### First commitment and effective protection

**Severity — Critical qualification. Held.**

The earliest unresolved operational act remains the first request, prerequisite, reservation, acquisition or installation capable of committing platform-specific resources.

The verifier cannot retrospectively establish the protection of its own acquisition. Neither a ledger opening nor a surviving summary can supply an earlier independent owner.

The published [first-commitment requirement](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#who-protects-the-first-commitment) and [continuing eligibility requirements](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/host-admission.md#before-another-client-commits) remain controlling.

Even stipulating pre-existing protection for analytical purposes, the earliest complete occupation gap remains the independently necessary authority, release, verifier, provenance, prerequisite and supporting-original population, including their actual widths and lifetimes.

The later predicate and adverse-placement counterexamples are additional independent reasons to withhold the complete profile.

### Selection, migration and remaining native choices

**Strategy C and aggregate migration.** Retain the [owner-approved separation of selection and readiness](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/hosted-trust.md#smallest-proposed-shared-change).

Version the shared selection, invocation, evaluation and aggregate together. Preserve the exact selected in-process planner return, both comparison endpoints, independent policy provenance, applicable settings, inventory, obligations, immutable intents, logical assignments and selected live requirements.

Authoritative selection cannot assert a future held workload. Live establishment cannot upgrade an earlier denial. Required support remains due on omitted or empty ordinary work. Scanning remains independent on planner failure.

Preserve [historical paired entitlement](evaluation.md#support-readiness-and-original-evidence). Both channels must genuinely overlap for the same applicable relationship. Disproof preserves the historical obligation and every actual submitted original. The consequential integrity veto applies before delivery, before evaluation, before invocation, before issue, before judgement and after judgement as applicable.

The four generic channels remain the actual supplied inputs. No preferable filtered reconstruction may replace them. Retain the unchanged v1 evaluator, its ten errors, independent scanner expectation, host suppression and all existing blocks. The successor readiness and integrity relationships are separate additions requiring approval. The published [ordinary expectation selection](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L122-L148) and [aggregate evaluation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L154-L227) remain the existing behaviour.

Retain [Support, readiness and original evidence](evaluation.md#support-readiness-and-original-evidence) distinct support priority and scanner withdrawal/supersession interpretation. Actual admission of a replacement ends previous eligibility. An unsuccessful or unauthenticated replacement cannot revive or create it.

**Scanner migration.** Select the complete private scanner evidence profile before intake, separately from generic schema versions. Preserve written R4, sealed R5, the original-object witness and unchanged evaluator. Retain authenticated acquisition order as the historical reference. Parent-first remains a comparative proposal requiring separate adjudication. No dual consequential evaluation or fallback follows.

A protected migration requires independent correspondence of actual original populations, order, numerical interpretation, conflicts, withholding, aggregate results, recovery and public fields. Preserve actual historical single-hunk consumption and EOF. The published [history witness](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/execution-runtime.ts#L125-L139) retains that distinction.

## Object, holder and effect orders

The ordered roles below are logical fields. Use C13 for the observed objects and initial holders, C14 for effects, C15 for the two separately reserved hazardous installations and C29 for additional holders and adverse observations. A previously spent group stays charged after disposal.

Each original-object group has independently accountable earlier relationships in this order.

1. Actual raw object identification.
2. Actual acquisition.
3. Original provenance.
4. Initial custody.
5. Independent verifier observation.
6. Tag 77 containing the complete actual original-object relationship.
7. Actual applicability or installed-effect association.
8. Final object disposition or continuing obligation.

Use the original acquisition observer, actual custodian, independent original-object verifier and independent disposal authority respectively.

Each holder group contains actual holder identity, observed possession or installation, independently established surviving rights and actual disposal or continued charge.

Use the sixteen C14 groups in the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects). Group 13 observes the selected operand. The file case uses file observation and the directory case uses directory observation.

Each group permits an original enclosing descriptor, actual independently captured observation, independent verification, relevant original relationship, observed disposition, rights, closure and recheck.

The underlying native operation original associated with a charged native transfer remains in its own transport position. The corresponding group binds the actual applicable native effects. It does not require the programme to emit a fabricated 144-byte CIWP control.

Before semantic acceptance, preserve the actual receiver control extent, adverse ancillary and credential observations, the complete installed set and independently identified holder population. The T8 original resolves its 26-element ordered R collection to the actual prior tag-77 records.

Tag-77 population cannot depend on the subsequently issued T8. It follows the raw receiver observation and independently observed acquisitions.

The role acceptance maximum remains sixteen. The 26-installation case fails semantic acceptance even with every actual object independently enumerated.

The 52 per-transfer embedded object subrecords consume 26,624 bytes independently of the indexed records above.

A valid negative receipt can settle the failed admission. It does not prove cleanup. The genuine seven-handle registration has not occurred, so migration and subsequent exercise are unavailable.

Use the object and holder orders above for C13. The complete object uses tag 77 at facet 5.

Select the object ordinals completely:

| Ordinals | Ordered originals |
| --- | --- |
| 0–6 | Main process control, attempt directory, parent, kill, events, monitor directory, membership observation |
| 7–11 | Leaf directory, parent, kill, events, membership observation |
| 12–26 | Mount, user, network, PID, cgroup, UTS and IPC namespaces, root, current executable, payload, mount information, network information, security label, memory maps, executable-format registry |
| 27 | Actual restricted-child process control |
| 28–42 | The fifteen preceding guest-vector observation subjects, independently obtained for the actual restricted child in the same order |
| 43–47 | Executable, configuration, held file or directory, stdout, stderr |
| 48–55 | Session, original parent, control domain, creator, manager, recovery activation, execution activation, original service-pair relationship |
| 56–63 | External transmission, external mapping, external writer, recovery control, recovery endpoint, independent holder, disposal authority, continuing backing |

These are prescribed analytical subject roles. The actual processes, native handles, independently observable restrictions and custody are supplier facts. In particular, a guest-vector observation cannot establish the corresponding child observation.

For object `i`, holders `2i` and `2i+1` are the designated recipient or operating custodian and independently surviving sender, queued holder or continuing custodian respectively. Their four fields are identity, possession, surviving rights and disposal or charged continuation.

A distinct additional holder consumes the next C29 holder group in authenticated discovery order. The 129th additional holder is unsupported.

Apply the [lifecycle owners and native fields](native-lifecycle.md#acting-bindings-lifecycle-and-native-objects) to C14 observations, primary effects, second effects and delayed assessments. Use tag 79 with the matching native variant in the [logical record register](catalogue.md#logical-record-register). Independent rechecks remain separate.

For each C15 installation use the following positions. The 26 complete object products are at `480h+8i+5`. The two holder groups for each installed original begin at `480h+208+4i` and `480h+312+4i`. Use the [sixteen supporting fields](catalogue.md#expansion-physical-addressing-and-retained-field-orders) for each of the four additional groups in the order below.

C15 contains two disjoint 480-position groups, beginning at 0 and 480.

For installation `h=0,1`, let `a=480h`.

| Interval relative to `a` | Population |
| --- | --- |
| 0–207 | 26 independent eight-position object groups |
| 208–311 | 26 independently identified receiving holders |
| 312–415 | 26 independently identified surviving holders |
| 416–479 | Four sixteen-position groups for acquisition and installation, credentials and ancillary observations, independent enumeration and verification, containment and disposal |

The first 416 positions preserve the object and holder requirements above. The remaining 64 fund supporting originals.

### Acting bindings, lifecycle and native objects

C31 establishes the eight prerequisites of [Expansion, physical addressing and retained field orders](catalogue.md#expansion-physical-addressing-and-retained-field-orders) before dependent activation. Field 1 holds the permitted-role authority, field 5 the earlier delivery template population and field 6 its independent verification authority.

C8's twenty fields retain the [Producers, responsibilities and direct observations](protocol.md#producers-responsibilities-and-direct-observations) meanings. Their exact order is

```text
15, 95, 105, (16 or 104), 98, 98, 57, 99,
77, 77, 77, 105, 77, 105, 119, 105,
109, (130 or 105), 103, 105
```

An earlier identical object is referenced by a separately issued binding association at that coordinate. A process sharing a machine with another actor is not automatically a shared original.

C8.5 holds the earlier authorised route-template collection, with C31.5 as its prerequisite. It precedes the constraint 15. Actual instantiated routes are T20. C8.4 supplies the actual endpoint and peer collection after the applicable observations.

C8.7 supplies the binding's earlier remaining-rights original for closure. C8.6 follows actual validation-route closure. Its independently retained post-judgement-only rights remain specifically excluded from the closed ordinary route.

Use the following owner resolution for C9's 48 lifecycle references. The numbers in the first column are the logical register one-based reference numbers. The corresponding C9 group is one less.

| References | Actual owner |
| --- | --- |
| 1 | C9 G0.5, tag 17 |
| 2–4 | Earlier C4 subject, C4 intent and C1 contract |
| 5–8 | Applicable C8 activations |
| 9–16 | C9 G8–15 principals, tags 42, 75, 79, 43, 44, 45, 46, 47 |
| 17 | C9 G16.5, actual input-projection relationship |
| 18–23 | C13 actual domain, creator, original init, guest, guest vector and separately observed child relationships, with the named actual C14 native observations |
| 24–28 | C9 G23–27, tags 48, 73, 76, 49, 18 |
| 29 | C13 object 43, actual executable 77 |
| 30 | C14 native observation group 10, execution 79 |
| 31–32 | C16 G0 and G1, tag 80 |
| 33 | C16 G7 protected capture relationship |
| 34 | C16 G16.5, tag 87 |
| 35 | C14 native observation group 12, actual terminal 79 |
| 36 | C23 stop principal, tag 31, only when effective |
| 37 | C17 G8.5, tag 82 |
| 38 | C16 G8.5, parser transfer collection |
| 39–40 | C16 worker and host results |
| 41–42 | Specific 81 or 58 only on their achieved support or non-creation branches |
| 43–46 | C17 G19, G29, G17 and G45 respectively |
| 47–48 | C17 G58 and G63, correction and outstanding-rights collections |

The C9 group associated with an earlier original issues the distinct lifecycle association where actually required. The compact row points to the substantive target. An independently issued association cannot replace the target type.

For references 18–23 use C13 objects 7, 51, the actual controlled init relationship at C14 group 4, guest startup at C14 group 5, C13 objects 12–26 with the C14 group-6 check, and C13 object 27 with the separately verified 28–42 vector. Preserve the actual creator and controlled domain even if no init ultimately exists.

C9 G48–52 own the five LT identities. C10 alone owns the schedule 136, 137 and 138 records. C9 G53–63 supply the independently selected permissions, material root, data-only authority, object directory, activation constraint, M, K, I, control-vector closure and final release conditions.

The earlier predicate selection is the descriptor directory under the assignment's G3 and G63 scope. The later live proof collection at C9 G24.5 incorporates the actual required boundary observations and cannot rely on future use or disposal.

C11 retains its descriptor, authority, target, boundary directory, eight triples and four adverse roles. The first six triples are I, H, R, U, L and F. The additional two are separately justified later observations in actual discovery order. New descriptor identities consume separate groups.

C13 and C15 O subjects use original identity, acquisition, provenance, custody 103, independent verification, complete object 77, installed or applicable relationship and disposition in that order. The H fields are actual holder identity, observed possession, surviving rights and disposition.

Each C13 original has its two selected holder groups. C15's acquisition of newly installed originals precedes the T8 relying on them. A sender's possession and a recipient's installed-object custody cannot be merged by equal object content.

C14's first sixteen groups retain the original evidence model native meanings in order, substituting the selected file for the directory observation.

```text
registration, migration, leaf, creator, create, guest start,
guest verification, child, final hold, release, execution,
streams, terminal wait, operand observation, retirement, disposal
```

Use eight fields for each

```text
original descriptor, actual independent observation 79,
independent verification, original relationship,
observed disposition, rights, closure, subsequent recheck
```

The primary effect groups correspond in order to the [twenty native controls](delivery.md#transport-fields-and-preconditions). Their eight fields are request association, actual effect 79, authority, verification, surviving rights, continuing control, disposition and recheck.

The additional twelve effect groups follow actual protected second-effect order. The delayed assessment groups retain the same field meanings concerning their actual earlier effect. Their second field is the new assessment 105 or separately observed later native fact 79. It cannot become an additional effect by changing its description.

C15's four F subjects retain acquisition, ancillary and credential evidence, installed enumeration, and containment/disposal respectively.

## Targets and boundary observations

Retain [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch) seventeen-element descriptor and exact permission-pair dictionary.

The following is the complete selected target population for this witness. Each listed target obtains its own descriptor.

| Condition | Target population, in order | Count |
| --- | --- | --- |
| 1.1–1.3 | Selected release, exact host admission, continuing host eligibility | 3 |
| 2.1–2.3 | Catalogue and origin, received executable, actual exposed executable | 3 |
| 3.1 | Effective execution closure | 1 |
| 3.2 | Guest resolution, payload resolution | 2 |
| 3.3 | Guest mapping/provider, payload mapping/provider | 2 |
| 4.1–4.4 | Scope membership, empty literal, selected ancillary context, held read-only directory | 4 |
| 5.1–5.3 | Network, credential boundary, permitted-service set with independently established exclusions | 3 |
| 5.4 | Guest, executable, configuration and directory write exclusion | 4 |
| 5.5 | Data-only boundary | 1 |
| 6.1–6.3 | Lookup and absence, configuration interpretation, independent scanner warning threshold | 3 |
| 7.1 | Process and native terminal | 1 |
| 7.2 | Stdout, stderr, combined capture limit | 3 |
| 7.3–7.5 | Authoritative parser, worker entitlement, independent host entitlement | 3 |
| 8.1 | Original attempt controls, original leaf controls | 2 |
| 8.2–8.3 | Independent executing recovery, continuing recovery ownership | 2 |
| 9.1–9.3 | Prior reservation, recovery headroom, outstanding-obligation inventory | 3 |
| 9.4 | Assignment reservation, leaf, enclosing session, guest material, executable, configuration, directory, independently controlled external effects | 8 |
|  | **Total** | **48** |

The class counts are `3,3,5,4,8,3,7,4,11`.

Descriptor 25 is scanner threshold 6.3, using zero-based indexing.

The three separately proved exclusions are 5.6, 6.4 and class 10. Preserve the independent project-code exclusion, absence of a formatter-specific line-length contract and actual absence of support obligations.

Each descriptor has these six selected boundaries.

| Boundary | Required assessment |
| --- | --- |
| I | Original selection and applicable establishment |
| H | Effective held-boundary verification |
| R | Final independently current assessment at irreversible release |
| U | Actual exercise, observation or applicable use |
| L | Last dependent use, terminal observation or actual disposition |
| F | Independent assessment of the achieved history for closure |

The selected proof is an observation, independent verification and applicability triple at each boundary.

An early examination of a future effect establishes arming, control and applicable authority only. Actual execution, both EOFs, processing, disposal and recovery completion require the later genuine observations.

For recovery and disposal, `L` is the actual last applicable ownership boundary. `F` assesses that earlier achieved history. Where a later independent right persists, its target remains explicitly outstanding and separately charged.

For this witness the selected origin supplies no renewals. Renewal of any authority that changes descriptor identity requires a new descriptor. A further observation under the same independently established authority uses a further boundary.

The actual restriction is at most 64 descriptors, at most eight boundaries each, with a maximum of sixteen additional descriptor identities and at most two extra boundaries on each of the original 48. Neither reserve constitutes automatic permission to renew.

| Offset | Meaning |
| --- | --- |
| 0 | Descriptor |
| 1 | Authority |
| 2 | Target and condition |
| 3 | Ordered boundary directory |
| 4–27 | Eight triples, starting at `4+3b` |
| 28–31 | Adverse applicability, renewal relationship, additional evidence access and final discrepancy |

The eight 9.4 targets require the actual subordinate original inventories. Individual PG disposals, independent holder relinquishment and outstanding manager effects retain their separate original positions. For this analytical input they are individually identified constituent obligations under the earlier selected target and authority. A distinct independently applicable disposal authority or condition outside those eight targets consumes another descriptor.

This distinction is essential. The 48-descriptor selection is a stated finite supplier premise. It does not establish that an actual native installation, closure or host has this population.

The published scanner expectation selects `warning`, and the evaluator applies it independently of ordinary assignments. [Expectation and error vocabulary](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L55-L93) · [Threshold application](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L262-L279) · [Warning control](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/result-evidence.test.ts#L346-L354)

### Actual selected predicates

Preserve [Targets and boundary observations](native-lifecycle.md#targets-and-boundary-observations) 48-target order with the selected file replacing the empty-directory variant.

| Conditions | Actual target count |
| --- | --- |
| 1.1–1.3 release and host | 3 |
| 2.1–2.3 original executable correspondence | 3 |
| 3.1–3.3 runtime and effective providers | 5 |
| 4.1–4.4 actual membership, literal, context and held operand | 4 |
| 5.1–5.5 network, credentials, services, four writer exclusions and data-only boundary | 8 |
| 6.1–6.3 lookup, configuration and scanner threshold | 3 |
| 7.1–7.5 terminal, three capture limits, interpretation and both entitlements | 7 |
| 8.1–8.3 attempt, leaf, independent recovery and continuing ownership | 4 |
| 9.1–9.4 capacity, headroom, obligations and eight disposal targets | 11 |
| **Total** | **48** |

The independently selected exclusion bases and checks cover project code 5.6, formatter line-length 6.4 and absent support class 10.

Scanner threshold 6.3 is descriptor 25, at local C11 group base 800. Its first observation triple begins at 804. The independent warning threshold remains binding.

Every descriptor has I, H, R, U, L and F observations, each with independent verification and applicability.

```math
48(4+6\cdot3)+6=1,062
```

actual predicate-related products, including the three exclusion pairs.

I establishes selection and applicable initial conditions. H establishes actual hold. R establishes the final live basis. U observes actual use. L establishes the applicable last use or disposition. F independently assesses the achieved history for closure.

An early check of a future effect establishes only the actual armed control and authority. Future EOF, execution, processing and disposal require their later observations.

The remaining sixteen descriptor groups provide only separately authorised additional identities. A genuinely different condition or authority needs its own group. The two remaining boundary triples per target permit only selected additional observations.

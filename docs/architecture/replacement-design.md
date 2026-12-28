# Replacement execution design

**Engineering reference selected on 28 December 2026.** [Decisions A and E](redevelopment-qualification.md#owner-decisions) set the scope for subsequent qualification. The [accepted isolation decision](../adr/0011-execution-isolation.md), [TypeScript and Rust boundary](../adr/0012-typescript-and-rust.md), [session requirements](../adr/0013-execution-sessions.md), [distribution requirements](../adr/0014-native-distribution.md), [scanner requirements](../adr/0015-scanner-coverage.md) and [security model](../security.md) continue to govern.

Production execution is unavailable. The [qualification plan](redevelopment-qualification.md) identifies the outstanding supplier and qualification evidence. Implementation and admission require separate authority.

## 1. Components and authority

The portable strict TypeScript core owns discovery, impact, trusted policy, capability and settings resolution, planning, selection, evidence interpretation and reporting. It remains independent of Node.js, Linux, Rust and GitHub.

Protected adapters acquire original inputs, establish host-specific facts and coordinate the native roles. The Actions adapter owns GitHub-specific caller, job, attempt and delivery interpretation.

Keep provisioning, validator invocation semantics, parsing and qualification coordination in TypeScript wherever practical. Retain direct upstream integrations and capability-driven discovery. No repository-wide language profile is required for ordinary supported checks.

| Native programme | Permitted responsibility |
| --- | --- |
| `ci-prepare` | Separately authorised verified installation, dedicated account and service establishment, fixed manager operations and teardown. |
| `ci-exec` | Generic materialisation, controlled creation, held-object verification, enforcement, observation, stream supervision and restricted actuation. |
| `ci-recover` | Independently executing recovery, original-control custody, admission fencing, deadlines, containment, retirement and preservation of unresolved charges. |
| `ci-guest` | Minimal protected guest entry, observation, restricted child establishment, held transition and bounded PID 1 duties. |

Use a cohesive workspace with separately reviewable role entry points and narrowly shared primitives. A role dependency must be justified by an actual facility required by that role.

Preparation receives no repository content, validator configuration, arbitrary command, general manager request, downloader or scanner parser. The execution interface accepts identified generic operations with approved material, restrictions and authority. It cannot grant project execution or weaken a boundary.

Privileged preparation remains limited to separately authorised disposable hosted synthetic work. Ordinary local operation cannot elevate automatically.

Use separately protected role identities as the reference. Sharing an operating-system identity requires independent proof against signalling, tracing, descriptor acquisition, filesystem substitution, service interference and recovery starvation.

Recovery cannot decide whether a validation result is favourable.

## 2. Before the first commitment

Use one independently bounded disposable Linux lifetime per protected role where existing admitted infrastructure supplies the required protection.

Before the first platform-specific commitment on each route, establish all of the following.

- An applicable original owner, its authority and its independently effective exclusion controls.
- Physical reservation and recovery headroom for every permitted simultaneous, partial and adverse state.
- Independent recovery of interrupted preparation and earlier commitments.
- Control of original objects, managers, queues, creators, writers, surviving capabilities and earlier generations.
- Continuing exclusion of new discretionary exercise following loss of the final effective owner.
- Independent observation of earlier commitments, late effects and actual disposal.
- Protected failure evidence or permanent exclusion of the affected scope.

This boundary includes acquisition of the verifier and its prerequisites, release acquisition, installation, upgrades, service establishment, handover, restoration and retirement. Account for inherited commitments and actions that can occur before a successful response is constructed or delivered.

A newly acquired verifier, peer or service cannot establish its own indispensable earlier protection. Assume no new trusted facility, service, routine administrator dependency or automatic privilege escalation.

Distinguish a transferable discretionary right from an exact action already irrevocably committed under valid authority. Prevent new discretionary action after loss. Continue to account for the effects of valid earlier commitments.

For each independently constrained resource, include immutable charges, all remaining possible effects of outstanding rights, the proposed act and indispensable protection, recovery, observation and disclosure costs. Add liabilities that can coexist. Use the maximum of alternatives only when effective earlier exclusion establishes that they cannot coexist.

A sum of independent maxima can establish a sufficient reservation. Endpoint measurements and favourable serial schedules cannot establish a general bound.

After uncertainty, preserve earlier exposures and charges. Refuse new affected admission until independent evidence establishes the applicable disposition. Indispensable loss requires permanent affected exclusion.

### Adverse distinctions

1. Preserve an exact valid earlier commitment through owner loss and prevent additional discretionary action.
2. A queued inert creation may still occur. Its later payload release requires effective independent control.
3. Communication loss with independently healthy recovery suspends uncertain action. Establish recovery loss separately.
4. Authentic denial of original-object retirement removes credit. Malformed or unrelated adverse evidence retains its own integrity consequence.
5. Harmless protected residue can coexist with success only where expressly permitted, fully charged and consistent with all required disposal.
6. An admitted correction in transit remains an obligation.
7. Publication followed by failed gate or enclosing completion cannot authorise reliance.
8. Prospective supersession ends future eligibility. Retrospective disproof removes affected historical credit and preserves actual exposure.

Apply these distinctions through restart, suspension, late creation, restored actors, delayed delivery and loss of acknowledgement.

## 3. Host routes

Retain the six [host identity dimensions](../adr/0014-native-distribution.md#host-admission-requirements) and the [host admission findings](host-admission.md).

Verify the actual platform release, tool identity, execution profile, runtime builds, kernel capabilities and applicable image identity separately. Include the effective manager and executor, loaded security policy, actual crun implementation, relevant dependency builds, writer domains and continuing enforcement.

| Route | Required treatment |
| --- | --- |
| Ordinary Linux | Exact qualified environment, effective delegation, original controls and existing independent protection before acquisition or preparation. |
| WSL | Separate qualification of the kernel, manager, delegation, backing filesystem, suspend and resume behaviour, object semantics and independent lifetimes. |
| Hosted Ubuntu | Exact admitted environment and continuing original controls, including preparatory, queued and late effects. |
| Local invocation | Explicit protected invocation with authenticated operation, original inventories and applicable sender custody. |
| Changed or unknown mandatory control | Refuse affected work and preserve prior commitments, recovery and exclusion. |

The practical host admission result remains negative. Host observation candidate C is distinct from readiness strategy C. No image range, successful probe, Ubuntu userspace or provider lifetime assertion replaces the applicable evidence.

## 4. Service and workload lifecycle

Retain distribution crun, a reviewed OCI specification, delegated unprivileged systemd execution and independent recovery outside the workload domain.

The service reference uses fixed user and group identities, no ambient or bounding capabilities, no-new-privileges, protected filesystem and network boundaries, bounded runtime areas and finite start, runtime and stop limits.

Use the historical `Type=exec`, `ExitType=main`, `Restart=no`, `RemainAfterExit=no`, `KillMode=process` and `OOMPolicy=continue` combination only under exact qualification. Independent original-domain control is indispensable. Exclude unreviewed hooks and process replacement.

Bind the actual manager, boot, invocation, service main, effective properties, delegated hierarchy and retained executor. A service name or path cannot independently identify an earlier destruction target.

### Establishment and recovery

1. The existing enclosing authority covers all preparatory processes, manager requests, queued jobs and partial effects.
2. Establish recovery and its original independent controls before execution can create protected work.
3. Establish the execution service and its main in the approved startup monitor subgroup.
4. Create an empty attempt domain and monitor child. Establish controller distribution, limits and independent protection before migration.
5. Recovery obtains and verifies the original main process descriptor, attempt directory, parent, kill control, events, monitor and membership controls in that order.
6. Require actual installation acknowledgement and independent recovery acknowledgement before the single authorised migration into the attempt monitor.
7. Verify migration, original membership, activation, endpoint custody, bootstrap closure and absence of competing migration authority.
8. Accept the session only after all required observations agree.

The authority to transfer a manager request is consumed at the earliest point at which the manager can act independently. A lost reply leaves the original request and possible effects accountable.

### Assignment and creation

Bind the selected logical assignment to the accepted session and a fresh reservation. Establish the prospective workload identity before materialisation. Bind the actual execution and recovery activations, backing, expiry and dispatcher separately.

Create each empty leaf with its limits. Register its original directory, parent, kill control, events and membership control with recovery. Require independent effective control and acknowledgement before the controlled creator can act.

Prefer a reviewed `clone3` boundary using `CLONE_INTO_CGROUP` and `CLONE_PIDFD` where qualified. A gated child already inside an independently controlled original domain is conditional on equivalent proof. There must be no interval in which an unregistered child can exercise payload authority.

Retain supervisor, runtime and relevant descendants within their approved domains. Establish original membership and surviving creation rights throughout the lifecycle.

### OCI and guest

Use OCI create, verify the actual init process, original bundle, state, membership and original start relationship, then use the approved OCI start transition.

The guest establishes its own protected observation vector. Verify, in order, the mount, user, network, PID, cgroup, UTS and IPC namespaces, root, current executable, payload where applicable, mount information, network information, security label, memory maps and executable-format registry.

The payload-bearing vector has fifteen handles. The support-only vector omits the payload and has fourteen.

Where a payload is authorised, establish an inert restricted child under host control. Independently acquire that child's original process control, effective namespace, executable, restriction and descriptor relationships. A guest-parent report alone cannot establish the child's state.

The guest retains bounded PID 1 reaping and termination duties. It has no policy, validator or parser authority.

### Effective hold and release

Verify the actual held executable, mappings, credentials, capabilities, namespaces, mounts, devices, filesystem, descriptors, working directory, arguments, environment, configuration lookup, security policy, cumulative filters, network denial and resource limits.

Establish final workload authority from the physical assignment, held originals, effective specification, material equivalence, compatibility, continuing eligibility, recovery, remaining charges and expiry.

The earlier prospective workload identity cannot establish this final authority.

At the earliest point at which the payload action can occur without another effective veto, independently establish the exact current authority and consume the single-use right in the same consequential step.

A release request, observation, receipt or later acknowledgement cannot supply that guarantee. Preserve attempted, prevented, possible, lawful and unauthorised exercise separately. A failed exec consumes an actual committed right.

The preferred qualification direction is an independently controlled final actuator over the original restricted child. A structural contemporaneous enforcement condition or an earlier irrevocable commitment to one exact effect requires corresponding proof. Tracing and kernel-mediated stops remain conditional facilities. A separate authority check followed by a resumable action leaves an unresolved race.

No available mechanism is claimed to satisfy this requirement on a current host.

### Supervision and retirement

Observe actual exec or failed exec, wait disposition, signals, descendants, capture, EOFs, resource enforcement, cancellation and deadlines independently of payload claims.

Close creation rights and prove terminal emptiness using original controls. Establish independent leaf retirement before parser transfer. Preserve validation material and captures outside the disposable leaf under continuing custody.

Establish enclosing retirement separately, including the attempt, service processes, pending requests, endpoints, external holders, common material and original controls.

Separate retirement, physical disposal and capacity settlement. Release a charge only after independent evidence of the corresponding disposal and revocation. Retain unresolved or surviving charges across recovery and restart.

## 5. Runtime identity and serial admission

Apply the [runtime closure requirements](runtime-closures.md) and [reuse contract](runtime-reuse.md).

Preserve distinct identities for the signed distribution, acquired artefact, selected tool, logical runtime closure, invocation, effective execution profile, activation, protected material generation and final workload authority.

Do not repurpose historical execution-manifest or synthetic runtime digests. The existing provisioner's `runtimeDigest: null` supplies no transitive closure evidence.

For each member bind origin, destination, role, content, mode, aliases, target, resolution and actual protection. Retain independent verification of fresh and restored bytes. Require complete correspondence, including empty data, loaders, interpreters, modules, configuration, libraries, helpers and applicable generated material.

Prefer verified upstream artefacts for simple closures and curated immutable distributions for complex closures. Host capture remains conditional on equivalent provenance, effective identity, immutable custody and update control.

Select reviewed whole combinations of entry, mappings, interpreter, imports, threads, enumeration, helpers, project-code authority and observation requirements. Restrict further executable transitions, executable mapping origins, writable aliases and changes of protection. Denying simultaneous write and execute alone cannot establish the required property.

A visible loader, immutable pathname or numeric descriptor cannot independently prove permitted execution.

### Sharing decisions

Fresh preparation is the correctness reference.

For a protected serial pair establish all three conditions independently.

| Condition | Required evidence |
| --- | --- |
| Material equivalence | Exact content, layout, provenance, resolver, entry and closure. |
| Compatibility | Invocation, candidate, role, trust domain, policy, authority, release, activation, session and effective profile. |
| Continuing instance eligibility | Same protected generation, uninterrupted custody, time, remaining resources, recovery, previous use and exposure disposition. |

Before preparing the second workload, settle the first use’s release, creation and transfer rights and obligations, dispose of first-use private state, establish independent retirement and finish interpreting the first result. Unsettled workload rights block reuse even when funded. Establish a new reservation and prospective identity before preparation. Recheck material equivalence (M), compatibility (K), continuing instance eligibility (I) and fresh held workload authority (W) at commitment.

Each assignment has its own reservation, leaf, controlled creator, held identity, release right, independent observations, capture and retirement.

Preserve cumulative immutable evidence across both assignments. Shared failures can withdraw both assignments' affected credit. Physical reuse requires actual independent disposal and a fresh generation where applicable.

Keep infrastructure-only reuse as a separate comparison where it can be isolated. Overlap requires a separately reviewed authority, failure-domain and capacity model.

### Support-only work

A support-only assignment may establish a selected technical proof. It has no payload operand, actionable target, payload child, release slot, validator result or validator capture.

Require verified non-creation, including extinction of queued creator rights, or actual disposal and retirement of every created original. Preparation cannot establish a missing grant or a condition requiring actual payload execution.

## 6. Private communication

The selected local protocol uses authenticated Linux `AF_UNIX` `SOCK_SEQPACKET` endpoints, one complete registered message per packet.

Use a protected launcher, registered role and activation, bounded endpoint distribution and verified closure of launcher, manager and inherited copies. Account for all surviving writers and delayed sends.

Verify connection credentials against the actual creation or connection event. Verify message credentials against the authorised exercising process, including namespace translation, capability restrictions, original process identity and membership. A launcher-created pair can retain different connection credentials from its eventual authorised sender.

Use `SO_PASSCRED`, appropriate peer observations and `recvmsg` with close-on-receipt semantics. Inspect raw ancillary boundaries and truncation before semantic acceptance.

The reviewed LP64 reference uses 16-byte ancillary headers, eight-byte alignment, twelve-byte credentials and four-byte descriptors. A 120-byte receive allocation can install eighteen complete descriptors with the expected credentials layout and twenty-six without the credentials record.

Accept at most sixteen semantic handles. Establish cleanup ownership of every actually installed handle before semantic parsing, including surplus and malformed cases. Verify order, access, identity, aliases, custody and exact required membership. Reject truncation, unsupported ancillary types and unqualified control-bearing options. Never close an unverified numerical target as a recovery shortcut.

The actual protected TypeScript transport integration and native activation boundary remain qualification obligations.

### CIWP version 2

Use unsigned big-endian fields. Reject unknown versions, surplus bytes, non-zero reserved fields, unregistered directions, unsupported classes, missing handles and malformed transitions.

| Offset | Width | Field |
| ---: | ---: | --- |
| 0 | 4 | ASCII `CIWP` |
| 4 | 2 | Version 2 |
| 6 | 2 | Class |
| 8 | 4 | Body length, maximum 65,536 |
| 12 | 2 | Zero flags |
| 14 | 2 | Handle count |
| 16 | 8 | Direction sequence |
| 24 | 8 | Exchange identity |

Sequences begin at one in each directed connection generation and advance exactly. Initiating exchanges have unique non-zero identities. Responses identify the actual initiating exchange.

The maximum frame is 65,568 bytes.

| Form | Body |
| --- | --- |
| Registered reference control | Record, authority and subject identities of 32 bytes each, then a 16-byte issuance. |
| Data, class 16 | Logical transfer identity of 32 bytes, ordinal `u32`, offset `u64`, length `u32` and 1–65,488 literal bytes. |
| Credit, class 17 | Logical transfer identity of 32 bytes, next offset `u64` and one returned credit `u8`. |
| Publication, class 77 | The separately defined 512-byte publication. |

Class 9 is unavailable. No class implies permission outside its registered direction, phase, role, subject and handle selection.

Keep the logical transfer, prospective message ticket, actual immutable admission and physical receipt generation separately identifiable. Establish the issuer, original product, selected route, applicable authority, backing and permitted phase before admission.

Native manager, creation, OCI and other native operations retain their actual request, effect and response originals. They cannot be represented by fabricated protocol messages.

### Material and capture

Establish the original source, custody, recipient, total and immutable ordered chunk schedule before dependent data admission. Use consecutive zero-based ordinals, contiguous offsets and full non-final chunks.

The logical schedule is a `u32` count and ordered `u32` ordinal, `u64` offset and `u32` length entries. The restricted reference permits two segments, each with a sixteen-byte opening reference and range header. Verify the complete logical schedule independently of segmentation.

An empty material has a real opening and closure with zero chunks. It produces no data or credit message.

Use protected full capture with independent native draining from creation.

| Reference | Stdout bytes | Stderr bytes | Combined bytes |
| --- | ---: | ---: | ---: |
| shfmt | 512 | 256 | 512 |
| Gitleaks | 0 | 256 | 256 |
| Gitleaks exhaustion control | 0 | 1 | 1 |
| Generic upper comparison | 261,952 | 261,952 | 261,952 |

The selected tool limit governs. The generic combined maximum can require five chunks across the two streams. Four directional credits do not limit protected retention to four chunks.

Retain actual lengths, overflow, separate EOFs, terminal evidence and protected capture independently. Transfer to the authorised parser only after the required native completion and independent leaf retirement. Keep raw bytes inside the reviewed confidential boundary.

## 7. Native dependencies and build reference

The owner selected these inputs and targets conditionally under B16. Actual distribution authentication, archive verification, resolution, licensing and build correspondence remain required.

Use generic x86-64 code generation, one Cargo workspace, edition 2024, resolver 3, one reviewed root lockfile and one immutable registry selection. Build each intended role and target in a distinct invocation with separate output directories and independently reviewed effective features.

| Programme | Target and link reference | `rustix` feature selection |
| --- | --- | --- |
| `ci-prepare` | `x86_64-unknown-linux-gnu`, dynamic PIE, selected Noble glibc ABI, narrow `libsystemd.so.0`, exact GCC driver and GNU `ld.bfd` | `std`, `event`, `fs`, `net`, `process`, `time` |
| `ci-exec` | `x86_64-unknown-linux-musl`, self-contained static CRT, PIC and static PIE `ET_DYN`, pinned Rust-distributed `rust-lld` in GNU flavour | Prepare set plus `thread`, `pipe`, `mount` |
| `ci-recover` | Same target and linkage as execution, separately built and verified | Prepare set plus `pipe`, `mount`, subject to actual original-control requirements |
| `ci-guest` | Supported musl target's reviewed `core` and indispensable compiler-builtins, freestanding `no_std`, `no_main`, controlled direct link, custom script and `_start`, static `ET_EXEC` | None |

For preparation disable implicit LLD preference where applicable. Fix the sysroot, headers, startup objects and library resolution. Use a narrow header-correspondent sd-bus interface with opaque handles, checked ownership and explicit basic-value and container operations. Qualify the actual patched implementation, loader, libraries, symbols and installed mappings.

For execution and recovery select the ordered startup and termination sequence `rcrt1.o`, `crti.o`, `crtbeginS.o`, approved Rust objects and static closure, `crtendS.o`, `crtn.o`. Verify static PIE, the actual linker, architecture and absence of an unintended interpreter or dynamic dependency.

The guest has no libc or CRT. Review its initial stack, alignment, frame state, Rust entry, termination, panic behaviour, memory operations and indispensable compiler support. Exclude unreviewed TLS, unwinding, constructors, dynamic dependencies and implicit runtime interfaces.

Justify each assembly fragment individually. Limit the proposed boundary to freestanding entry and indispensable ABI transitions.

### Toolchain and packages

| Input | Conditional selection |
| --- | --- |
| Rust | 1.100.1 |
| Cargo command-line tool | Expected 1.100.1 from the matching authenticated distribution |
| `rustix` | `=1.1.7`, default features disabled |
| `libc` | `=0.2.192`, justified ABI use only, excluded from guest |
| `sha2` | `=0.11.3`, default features disabled |
| `linux-raw-sys` | Candidate lock selection 0.12.1 |
| `bitflags` | Candidate lock selection 2.13.2 |

The Cargo library package version 0.101.0 does not select the command-line tool.

Prefer reviewed maintained wrappers where they preserve complete semantics. Isolate unsafe code for original kernel handles, raw ancillary inspection, process creation, native observation, C ownership and guest startup. Exclude a general syscall abstraction, general D-Bus framework, async runtime, container library, general serialisation framework and validator-specific dependencies unless separately justified.

Review exact conditional and transitive dependencies, effective backends, native searches, generated inputs, build dependencies, scripts and host features. Remove unused features through reviewed closure changes.

Historical source references include the [Rust CRT selection](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/crt_objects.rs#L65-L83), [GNU linker selection](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/base/linux_gnu.rs#L3-L17), [registry snapshot](https://github.com/rust-lang/crates.io-index/tree/258efbcf93180af2331a1c35dd6143b81d0f4800), [rustix manifest](https://github.com/bytecodealliance/rustix/blob/643f13e6173ddcc439a5cd732c09088be1d1915a/Cargo.toml#L29-L66), [ancillary interface](https://github.com/bytecodealliance/rustix/blob/643f13e6173ddcc439a5cd732c09088be1d1915a/src/net/send_recv/msg.rs#L556-L618) and [sd-bus declarations](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/systemd/sd-bus.h#L203-L207).

### Builder

The selected amd64 Noble builder is `ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a`. The nominated archive snapshot is `20261214T000000Z`.

The [historical image record](https://github.com/docker-library/repo-info/blob/5bb3f8cad9add4bcbe9b39daf1600d4ffd3379a2/repos/ubuntu/remote/noble-20261214.md#L22-L52) places image construction later than the snapshot. Establish the authenticated image manifest, configuration, layers, effective filesystem and preinstalled package database independently of the archive.

Select `noble`, `noble-updates` and `noble-security`, component `main`, architecture `amd64` and applicable architecture-independent packages.

Include GCC, binutils, `libc6-dev`, `libsystemd-dev`, `dpkg`, `dpkg-query`, `dpkg-deb`, the actual APT selection implementation and metadata and signature verifier. Review exact identities, archive trust, expiry, priorities, dependency alternatives, maintainer scripts and the complete resulting transaction.

Reconcile every material preinstalled package newer than or absent from the snapshot. Reject silent replacement, downgrade, upgrade, alternate mirror or uncontrolled dependency resolution.

Independently authenticate the Rust distribution manifest, compiler, Cargo, target libraries, linker, startup objects, compiler-builtins and dependency archives.

After controlled resolution use frozen, locked, offline builds. Fix paths, remapping, locale, time, source order, environment, linking, panic, overflow, incremental and target settings. Record every material generated intermediate and executed build input.

The exact builder transaction and authenticated toolchain closure remain outstanding.

## 8. Distribution and correspondence

Retain the existing [JavaScript package selection](../../package.json) and [bundle restrictions](../../scripts/bundle.ts) as the baseline.

The historical selections are Node.js 24.24.0, npm 11.21.3, TypeScript 7.0.2, esbuild 0.28.2, Biome 2.6.10, `@types/node` 24.19.4, `smol-toml` 1.9.1 and `yaml` 2.9.1, with Node 24 ESM targets.

Establish the actual dependency graph of each distributed bundle. Preserve the existing input restrictions until an expressly reviewed expansion.

Use a hybrid release.

1. Freeze the sorted repository-relative build-input projection, including Git modes and exact bytes of every consumed source, lock, recipe, schema, catalogue, configuration and generated input.
2. Establish the product version from `package.json`.
3. Build without embedding a future final commit or inventory identity.
4. Independently reproduce the complete output set byte-for-byte.
5. Construct `release/release-inventory-v1.json`, excluding its own digest and the future final commit.
6. Establish the separately authorised final commit and tree.
7. Verify their input projection and generated outputs against the approved build.
8. Issue an external statement binding repository, final commit, tree, inventory path and digest, version, generation, targets, correspondence and signing-policy generation.
9. Select exactly one currently applicable independently authorised statement.

Include JavaScript bundles, all native components, guest and assembly, source and dependency inventories, exact target and runtime requirements, build provenance, correspondence evidence, licences and notices.

Review rights and compatibility with the project's AGPL-3.0-only distribution, including static and dynamic components, musl, glibc, systemd, Linux interfaces, compiler support, generated code, upstream tools and applicable source and redistribution obligations. Keep identical verification requirements for fresh and restored artefacts.

The selected release-signing mechanism uses a dedicated OpenSSH policy and namespace `ci-workflows-release-v1`. Supply signer authority, canonical statement interpretation, current status, revocation, protected highest accepted generation and withdrawal history independently.

An authentic signature alone cannot establish freshness, uniqueness or rollback protection. A mirror supplies verified bytes without becoming a release authority.

The verifier must already be independently available under earlier trusted protection. The release cannot authenticate its own indispensable verifier.

Retain the owner's existing GPG Git signing process separately.

Consumers receive corresponding verified components without Rust, Cargo, native development packages, npm dependency installation, a JavaScript build environment or first-party Python.

## 9. Migration and limits

Retain the [frozen Python reference](internal-execution.md#pr-27-hosted-completion), original controlled evidence and all outstanding requirements. No extension, further Python-specific qualification, mechanical port or automatic fallback is authorised.

Preserve the capability catalogue, policy provenance, local and hosted comparability, conventional bootstrap CI, independent secret scanning, consumer Python support, reviewed upstream runtimes and existing consumer and homelab adoption direction.

The [selection and evidence contract](selection-and-evidence.md) defines the shared migration. The [restricted comparison](restricted-comparison.md) defines the bounded analytical catalogue.

See the [supporting specification](replacement-specification/README.md), especially the [native lifecycle](replacement-specification/native-lifecycle.md), [directed protocol](replacement-specification/protocol.md) and [build and release inputs](replacement-specification/build-and-release.md). Actual inputs still require independent verification. No current host, execution profile, release or performance budget is admitted by this record.

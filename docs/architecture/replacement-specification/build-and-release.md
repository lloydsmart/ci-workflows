# Build and release

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

These historical reference inputs need release-specific authentication and review. The role-specific requirements below govern any general dependency suggestions. The candidate release signature is separate from Git commit signing. No build, release or licence determination is made here.

- [Role-specific inputs and interfaces](#role-specific-inputs-and-interfaces)
- [Provenance and release continuity](#provenance-and-release-continuity)

## Role-specific inputs and interfaces

10. Per-role native qualification reference

Rust 1.100.1, edition 2024 and resolver 3 are selected. Resolver 3 is the Rust-2024, Rust-version-aware resolver, but a lockfile remains mandatory. Cargo resolver 3

| Programme | Qualification reference |
| --- | --- |
| ci-prepare | x86_64-unknown-linux-gnu; dynamic PIE; Noble glibc ABI; direct libsystemd.so.0; GNU gcc/ld.bfd driver from the immutable builder; no static systemd |
| ci-exec | x86_64-unknown-linux-musl; static PIE ET_DYN; no interpreter/DT_NEEDED; Rust-distributed self-contained musl 1.2.5 CRT and rust-lld |
| ci-recover | Same target/link model as ci-exec, built separately with a smaller API surface and independent executable |
| ci-guest | x86_64-unknown-linux-musl core support, but freestanding no_std/no_main; no libc, musl, CRT or allocator linked; custom linker script; static ET_EXEC |

The supported musl target is Tier 2, supplies std, defaults static CRT linkage and identifies musl 1.2.5. Rust target declaration Rust distributes libc.a, rcrt1.o, crti.o, crtn.o and LLVM CRT begin/end objects for self-contained musl linking. Rust musl CRT construction

Dependencies

Direct pins:

- rustix =1.1.7, defaults disabled;
- libc =0.2.192;
- sha2 =0.11.3, defaults disabled;
- locked linux-raw-sys 0.12.1;
- locked bitflags 2.13.2.

Rustix 1.1.7 declares Rust 1.65, uses linux-raw-sys by default on x86-64 Linux and permits explicit per-API features. rustix manifest

| Role | Allowed crate/API features |
| --- | --- |
| prepare | rustix std,event,fs,net,process,time; libc raw ancillary and narrow C ABI; sha2; handwritten libsystemd declarations |
| exec | rustix std,event,fs,net,process,thread,time,pipe,mount; libc raw ancillary; sha2 |
| recover | rustix std,event,fs,net,process,time,pipe,mount; libc raw ancillary; sha2 only for protected record/component verification |
| guest | core and compiler-builtins only; reviewed inline syscall ABI and one start-up assembly object |

The unstable rustix runtime feature, serde, async runtimes, general D-Bus crates, container libraries, OpenSSL and validator-specific dependencies are prohibited initially.

Start-up and ABI

ci-exec and ci-recover use:

rcrt1.o, crti.o, crtbeginS.o,

Rust objects and static libraries,

crtendS.o, crtn.o

The actual link trace must prove that exact order and absence of builder-host CRTs.

ci-guest uses one individually reviewed assembly start stub solely to:

- capture the Linux initial stack pointer;
- clear the frame pointer;
- establish SysV stack alignment;
- call a Rust guest_entry;
- invoke exit_group if it returns.

All other logic remains Rust. The guest has no PT_INTERP, dynamic section, relocations, TLS, unwinder, constructors or executable stack. Its linker script permits only RX, R and RW load segments with no W+X segment.

x86_64-unknown-linux-none is rejected because it is Tier 3 and has no precompiled core; x86_64-unknown-none is rejected because it is a bare-metal/kernel-oriented ABI with no Linux contract. Linux-none target · bare-metal target

Preparer system ABI

ci-prepare links dynamically against Noble’s glibc and libsystemd.so.0. Only the reviewed sd-bus subset needed for fixed manager requests and property verification is exposed through handwritten header-correspondent declarations.

No generated binding is admitted without separately pinning and reviewing its generator. Libsystemd’s public API/ABI is strictly backwards-compatible with symbol versioning, but exact installed packages, mappings and manager behaviour remain host-admission facts. libsystemd stability

The upstream Rust release exists. The Rust 1.100.1 announcement records the point release on 27 November 2026.

Immutable source:

[RELEASES.md](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/RELEASES.md#L1-L12)

### Per-role target and linkage matrix

| Programme | Corrected normative qualification reference |
| --- | --- |
| ci-prepare | x86_64-unknown-linux-gnu, dynamic PIE, selected Noble glibc ABI, reviewed direct libsystemd.so.0 interface, exact GNU GCC driver and ld.bfd from the builder. |
| ci-exec | x86_64-unknown-linux-musl, explicit static CRT, PIC/PIE relocation model, static PIE ET_DYN, direct pinned Rust-distributed rust-lld in GNU flavour, approved self-contained musl start and end objects. |
| ci-recover | Same target and linkage model as execution, separately built and verified with its smaller feature/API set. |
| ci-guest | Supported musl target's core and indispensable reviewed compiler-builtins, freestanding no_std and no_main, direct controlled link, custom script, approved _start, static ET_EXEC, no libc or CRT. |

Use generic x86-64 settings throughout. Any additional CPU feature or implicit runtime dispatch remains subject to the exact build and effective-host review.

### Musl target and static PIE

The inspected Rust target explicitly declares:

- x86-64 Linux musl ABI.
- Tier 2 status.
- Host tools and standard library support.
- Musl 1.2.5 in the target metadata.
- Static CRT linkage by default.
- Support for static position-independent executables.

[x86_64_unknown_linux_musl.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/targets/x86_64_unknown_linux_musl.rs#L5-L35)

The target inherits inferred self-contained musl behaviour.

[linux_musl.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/base/linux_musl.rs#L3-L10)

The compiler distinguishes static PIC from static non-PIC executables using both CRT selection and relocation model.

[link.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_codegen_ssa/src/back/link.rs#L2268-L2293)

The selected static-PIE startup sequence is correct.

rcrt1.o

crti.o

crtbeginS.o

approved Rust objects and static library closure

crtendS.o

crtn.o

The target source identifies those exact variants.

[crt_objects.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/crt_objects.rs#L65-L83)

Rust bootstrap copies the musl archive and startup files, LLVM CRT begin/end objects and applicable LLVM unwind material into the target's self-contained distribution.

[compile.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/src/bootstrap/src/core/build_steps/compile.rs#L390-L432)

However, the musl target does not guarantee use of direct rust-lld. The compiler's linker selection can involve a C compiler driver.

[link.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_codegen_ssa/src/back/link.rs#L1851-L1908)

The qualification recipe must explicitly select the reviewed linker executable, flavour, self-contained CRT and output kind, and verify the actual link trace.

Rust's direct GNU-style static-PIE logic requests static linking, PIE, no dynamic linker and text-relocation rejection.

[linker.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_codegen_ssa/src/back/linker.rs#L519-L553)

Require:

- Exact startup and termination object order.
- Absence of unapproved host CRTs and library directories.
- Inventory of every archive or object actually admitted into the link.
- Verification of the resulting ELF type, interpreter absence, DT_NEEDED absence, segment permissions, relocation and startup behaviour.
- Qualification of the static-PIE self-relocation, TLS, compiler runtime and any retained unwind material.

Static linkage alone does not establish that all runtime dependencies, configuration or host powers have been excluded.

### GNU preparer and system ABI

Dynamic linking is justified for the dedicated preparer. Replacing the narrow systemd interface with a first-party implementation of a larger system protocol would increase the review burden.

Rust's GNU Linux target can select LLD through the compiler-driver path. The compiler configuration and documented linker-features behaviour make an explicit selection necessary.

[linux_gnu.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/base/linux_gnu.rs#L3-L17)

For the selected GNU reference:

- Select the immutable GCC driver and actual ld.bfd.
- Disable Rust's default LLD preference for this target where applicable.
- Fix the sysroot, startup objects, include and library search paths.
- Refuse silent linker fallback.
- Record every dynamic dependency, loader, symbol version and transitive library.
- Verify actual installed mappings and effective manager behaviour independently.

The handwritten sd-bus boundary is defensible if it uses a fixed allowlist of header-correspondent declarations, opaque handles and checked ownership.

Prefer the specific basic-value and container interfaces over general variadic calls. Review message construction, container balance, result types, error lifetimes, timeouts and teardown.

The project source illustrates the narrow interfaces available.

[sd-bus.h](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/systemd/sd-bus.h#L203-L207)

[sd-bus.h](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/systemd/sd-bus.h#L315-L341)

The systemd stability promise supports relying on a reviewed public ABI. It does not establish exact equivalence of different installed builds, service property semantics, manager policy or effective host control.

Use the actual selected Noble development headers and corresponding patched implementation for qualification.

### Freestanding guest

The use of the supported musl target's precompiled core avoids introducing a separate custom-target or compiler-source build dependency.

The native design rejection of x86_64-unknown-linux-none is justified for this initial reference. The inspected declaration is Tier 3 without standard library support.

[x86_64_unknown_linux_none.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/targets/x86_64_unknown_linux_none.rs#L14-L24)

The bare-metal target would introduce a different ABI and runtime assumption inappropriate for treating a Linux process as an ordinary target.

The musl guest remains a custom freestanding link on a supported target. It does not inherit a guarantee that the generated binary satisfies the restricted guest contract.

The Linux base target enables TLS support and normally requests unwind tables.

[linux.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/compiler/rustc_target/src/spec/base/linux.rs#L5-L17)

Rust core explicitly identifies possible runtime dependencies including memory operations, strlen, panic handling and personality support.

[lib.rs](https://github.com/rust-lang/rust/blob/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/library/core/src/lib.rs#L21-L44)

Therefore freeze the guest contract as follows.

1. Use the approved musl target's core support and explicitly suppress normal executable CRT and self-contained startup injection.
2. Select direct controlled linking with static relocation and a fixed linker script.
3. Admit one reviewed startup assembly object, the guest Rust objects and individually justified compiler-builtins only.
4. Require an explicit non-returning panic path without unwinding, formatting, allocation or hidden runtime initialisation.
5. Reject unresolved or unapproved helper symbols. Review any retained memory helpers and their implementations.
6. Verify stack assumptions, integer helpers, atomic operations, compiler-generated stack probes, red-zone usage and syscall clobbers.
7. Exclude interpreter, dynamic dependency, runtime relocations, TLS, constructors, unwinder, allocator, executable stack and W+X mappings.
8. Require a reviewed entry point and exactly permitted loadable segments.

The minimal assembly justification is limited to initial stack capture, frame-pointer initialisation, SysV stack alignment, controlled call into Rust and exit_group on return.

The guest's Linux syscall ABI still needs individual review. A supported compiler target does not make inline syscall logic safe automatically.

If the approved compiler closure cannot satisfy the guest restrictions, stop and refer the exact offending dependency to the owner. Do not silently select libc, a different CRT, an additional assembly runtime or an alternate target.

### Cargo workspace and dependencies

Direct selections

| Package | Proposed selection | Independent disposition |
| --- | --- | --- |
| rustix | =1.1.7, defaults disabled | Accept conditional on explicit role features and backend selection. |
| libc | =0.2.192 | Accept for justified C ABI and raw ancillary interaction. Exclude from guest. |
| sha2 | =0.11.3, defaults disabled | Accept for generic bounded integrity verification. |
| linux-raw-sys | 0.12.1 | Suitable candidate lock selection under the reviewed rustix backend. |
| bitflags | 2.13.2 | Suitable candidate lock selection. |

The historical review recorded the corresponding published entries at the nominated crates.io index snapshot.

- [rustix](https://github.com/rust-lang/crates.io-index/blob/258efbcf93180af2331a1c35dd6143b81d0f4800/ru/st/rustix#L172)
- [libc](https://github.com/rust-lang/crates.io-index/blob/258efbcf93180af2331a1c35dd6143b81d0f4800/li/bc/libc#L210)
- [sha2](https://github.com/rust-lang/crates.io-index/blob/258efbcf93180af2331a1c35dd6143b81d0f4800/sh/a2/sha2#L53)
- [linux-raw-sys](https://github.com/rust-lang/crates.io-index/blob/258efbcf93180af2331a1c35dd6143b81d0f4800/li/nu/linux-raw-sys#L107)
- [bitflags](https://github.com/rust-lang/crates.io-index/blob/258efbcf93180af2331a1c35dd6143b81d0f4800/bi/tf/bitflags#L64)

These entries establish candidate availability and the reviewed index facts. They do not establish a completed resolution or archive verification.

The rustix manifest confirms its explicit backend and feature relationships.

[Cargo.toml](https://github.com/bytecodealliance/rustix/blob/643f13e6173ddcc439a5cd732c09088be1d1915a/Cargo.toml#L29-L66)

[Cargo.toml](https://github.com/bytecodealliance/rustix/blob/643f13e6173ddcc439a5cd732c09088be1d1915a/Cargo.toml#L113-L175)

Its std feature also enables allocation support and applicable dependency features. Networking and process features activate additional raw-system interfaces. A list of the requested top-level features does not describe the complete effective graph.

Conditional transitive candidates require verification, including digest, crypto-common, block-buffer, hybrid-array, typenum, cfg-if, cpufeatures and conditional errno. Their exact versions and conditional build relationships remain unverified.

Workspace correction

The assertion that separate target directories prevent feature unification is false.

Cargo documents both the shared workspace lockfile and the need for separate Cargo invocations to avoid feature unification across selected workspace members.

Adopt:

- One cohesive workspace.
- Explicit edition 2024 and resolver 3.
- One reviewed workspace-root Cargo.lock.
- One reviewed, immutable registry snapshot for lock generation.
- Separate Cargo build invocations selecting exactly one intended programme and target at a time.
- Separate target directories for cleanliness and artefact separation.
- Independently reviewed effective dependency, feature and target graphs for each invocation.
- No workspace-wide or multi-package invocation for producing the role-separated release artefacts.
- No unreviewed dev dependency, test feature, host build dependency, proc macro, build script or native library search.
- Explicit control of Cargo configuration, environment, profiles, target-specific dependencies and backend-selection flags.

Resolver 3 does not provide arbitrary isolation of dependencies within a single package's effective graph. Feature unification still needs examination in each invocation.

The compiler release and Cargo package versions should be recorded separately. The inspected Cargo 0.101.0 source identifies that package version.

[Cargo.toml](https://github.com/rust-lang/cargo/blob/3acc79c0c841844675bc53a605922dbfc441e750/Cargo.toml#L146-L155)

The archive digests and compiler pairing remain unverified. Authenticate the release channel manifest before reliance.

Role features and unsafe code

The native design initial feature sets are reasonable upper selections.

| Role | rustix features |
| --- | --- |
| Prepare | std, event, fs, net, process, time |
| Exec | std, event, fs, net, process, thread, time, pipe, mount |
| Recover | std, event, fs, net, process, time, pipe, mount |
| Guest | None |

Remove any feature subsequently shown to be unused. Recovery's mount or hashing facilities require a specific original-control or protected-record requirement.

Keep the unstable runtime feature, general D-Bus framework, async runtime, container library, general serialisation framework and validator-specific crates outside the initial closure.

Review unsafe code by facility, particularly raw reception, C-ABI ownership, process creation and observation, original kernel handles and guest startup. Avoid a general-purpose first-party syscall layer when a maintained reviewed wrapper supplies the necessary semantics.

### Builder digest and archive snapshot

The selected historical amd64 image manifest follows.

ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a

The nominated immutable record identifies the Linux amd64 manifest, image configuration, compressed layer and construction timestamps.

[noble-20261214.md](https://github.com/docker-library/repo-info/blob/5bb3f8cad9add4bcbe9b39daf1600d4ffd3379a2/repos/ubuntu/remote/noble-20261214.md#L22-L52)

The recorded image construction runs from approximately 21:28:33 to 21:28:37 UTC on 14 December 2026. The recorded layer modification time is 22:15:57 UTC.

The selected archive snapshot is 20261214T000000Z.

The image therefore postdates the snapshot by more than twenty-one hours.

This establishes a potential membership difference. It does not establish that any particular package actually differs.

The Ubuntu Snapshot Service and Ubuntu server snapshot documentation support timestamped archive selection. A timestamp does not independently identify the contents already installed in an OCI image.

Corrected builder authority

The proposal uses the specified image and timestamp, with two explicitly independent original authorities.

| Authority | Controls |
| --- | --- |
| Immutable image manifest | Complete original filesystem, installed package database, existing tools, configuration, architecture, layer and file inventory. |
| Authenticated archive snapshot | Approved additional and replacement package versions, signed archive metadata, source and binary package identities and checksums. |

Require #35 to establish the actual inventory relationship.

1. Verify the architecture-specific manifest and selected distribution provenance.
2. Inventory the full preinstalled filesystem and package state, including locally modified or non-package files material to the build.
3. Select only noble, noble-updates and noble-security, main, amd64 and applicable architecture-independent packages, at the fixed timestamp.
4. Fix archive trust, metadata validation, expiry policy, package priorities, dependency alternatives and recommended-package treatment.
5. Specify the exact package-management and metadata tools used, including their own origins and versions.
6. Record the complete proposed transaction, including all retained, installed, replaced or removed packages.
7. Require explicit review of every preinstalled package newer than or absent from the selected snapshot where it can affect the build.
8. Prohibit silent downgrade, upgrade, alternate mirror or uncontrolled dependency search.
9. Establish the exact resulting builder filesystem and independently replayable package inventory.

The direct starting package set can remain GCC, binutils, libc6-dev and libsystemd-dev, plus explicitly identified metadata tools.

“Package metadata tools” alone is not a reproducible selection. Use the reviewed builder's dpkg, dpkg-query, dpkg-deb, apt selection implementation and approved metadata/signature verifier, with exact package identities. Add pkgconf or another metadata tool only if the actual recipe needs it.

Package acquisition and builder construction are separate from the offline build. Their effects and executed maintainer scripts belong in the builder closure.

A mismatch must stop this reference. Changing the timestamp, image, suite, distribution or compiler toolchain is an owner decision.

The selected roots therefore suffice for a conditional architectural choice. They do not yet establish an instantiable or reproducible builder.

### Toolchain and offline source model

The selected release authority should include the authenticated Rust release manifest, compiler, matching Cargo, appropriate GNU and musl standard library archives, distributed linker, compiler-builtins and startup material.

The Rust project documents its release-channel layout.

For every dependency, retain the registry source identity, archive SHA-256, selected version, target conditions, effective features and licensing evidence.

Use a reviewed local registry or vendor projection of the approved originals for the isolated build. Cargo source replacement assumes identical source packages. A modified dependency is a separate source decision.

Require:

- Frozen, locked and offline build operation after separately controlled resolution.
- Fixed build paths and remapping.
- Controlled locale, timezone, timestamps, environment and source order.
- No implicit network access, host package lookup or external search path.
- Enumerated executed build scripts, generated files and host-side dependencies.
- Controlled startup, code generation, panic, overflow, incremental and linker settings.
- Independent rebuilds from independently authenticated original inputs.

The absence of a new trusted mirror is achievable at design scope. A mirror can supply bytes under end-to-end verification against existing authorities. It must not become an unapproved authority for version selection, replacements or current status.

### JavaScript distribution

The committed package declares:

| Component | Current selection |
| --- | --- |
| Product version | 0.0.0 |
| Package manager | npm 11.21.3 |
| TypeScript | 7.0.2 |
| esbuild | 0.28.2 |
| Biome | 2.6.10 |
| @types/node | 24.19.4 |
| smol-toml | 1.9.1 |
| yaml | 2.9.1 |
| Node builder reference | 24.24.0 |
| Bundle target | Node 24 ESM |

[package.json](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/package.json#L1-L33)

The current build entry points are the CLI and Actions adapters. The bundler requires every included input to originate under src/ and every remaining external import to be a Node built-in. It also verifies the exact output set and bytes.

[bundle.ts](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/scripts/bundle.ts#L11-L62)

Keep those restrictions until a separately reviewed replacement is necessary.

Where third-party code becomes bundled, use an exact approved input inventory including package, archive, file, provenance, generated code and licence identity. Unlisted external imports must refuse.

Do not assume that a declared dependency is already present in either distributed bundle. Establish the actual bundle graph.

### Release construction and circularity

The hybrid construction is defensible.

Use the following order.

1. Establish a sorted build-input projection of exact repository-relative paths, Git modes and bytes.
2. Include all source, manifests, locks, recipes, assembly, schemas, linker scripts, catalogue, profile and metadata inputs capable of affecting output.
3. Establish the product version from package.json.
4. Build the independently reproducible components without embedding the final commit, final inventory digest or external signature.
5. Verify the complete output set and independent correspondence.
6. Construct the in-tree inventory at release/release-inventory-v1.json, excluding its own digest and the future final commit.
7. Establish the final repository commit and tree through the owner's separately authorised process.
8. Verify that the final tree has the identical selected input projection and the exact approved generated outputs and inventory.
9. Issue the external release statement over the final repository, commit, tree, inventory path and digest, product version, assembly generation, targets, correspondence and signing-policy generation.
10. Select the one independently authorised current statement and activation status.

A generated output that becomes a second-stage input must have its own prior-stage identity in the build graph. The blanket exclusion of dist/ or generated material applies only where it is genuinely an output of the relevant stage.

Require byte-identical independently reproduced distributed components for this initial profile. If a reproducible byte difference cannot be removed, a revised equivalence contract requires separate owner review. Merely explaining a difference does not satisfy a byte-identity requirement.

The release construction uses no self-referential final commit literal. An application's displayed product version can remain distinct from its independently verified activation metadata.

### OpenSSH signing candidate

The proposed namespace ci-workflows-release-v1 is suitable as a dedicated qualification namespace.

The OpenBSD ssh-keygen documentation describes signing and verification with a namespace, claimed signer identity, allowed-signers material and optional revocation information.

Select:

- A dedicated release-signing identity.
- An independently provided exact allowed-signers policy.
- The explicit namespace and canonical statement bytes.
- Authenticated revocation and current-status inputs.
- An independently approved verifier implementation and its complete runtime closure.
- Protection of highest accepted generations and irreversible withdrawal information.
- Exactly one applicable statement for the selected release interpretation.

A valid detached signature cannot establish freshness, global uniqueness or absence of competing valid statements. B11 must provide the missing independent authority against rollback and equivocation.

The verifier must itself be established under prior trusted acquisition, capacity and recovery arrangements. A verifier delivered only by the unverified release cannot bootstrap that release.

Git commit signing remains independent. Preserve the owner’s existing GPG configuration, signature verification and exact intended signer checks.

### Licensing and corresponding source

The repository remains AGPL-3.0-only.

The source and object-code provisions, applicable System Libraries definition, distribution obligations and remote network interaction provision require explicit review.

[LICENSE](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/LICENSE#L100-L139)

[LICENSE](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/LICENSE#L233-L325)

[LICENSE](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/LICENSE#L540-L552)

The inspected upstream package manifests support the proposed predominantly MIT/Apache dependency selection, including the LLVM-exception alternative for rustix and linux-raw-sys.

- [Cargo.toml](https://github.com/bytecodealliance/rustix/blob/643f13e6173ddcc439a5cd732c09088be1d1915a/Cargo.toml#L1-L18)
- [Cargo.toml](https://github.com/RustCrypto/hashes/blob/9efc7ca3478f4618751e7ad3391f86e774d753f1/sha2/Cargo.toml#L1-L32)
- [Cargo.toml](https://github.com/rust-lang/libc/blob/898887761a5cc756e40aedf055397feb7a77adce/Cargo.toml#L1-L20)

The musl distribution has multiple copyright and licence notices. Its overarching MIT treatment is insufficient as a complete member-by-member inventory.

[COPYRIGHT](https://github.com/ifduyue/musl/blob/0784374d561435f7c787a555aeab8ede699ed298/COPYRIGHT)

The systemd sd-bus header identifies LGPL-2.1-or-later. Glibc also requires an actual component and distribution review.

[sd-bus.h](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/systemd/sd-bus.h#L1-L20)

[LICENSES](https://github.com/bminor/glibc/blob/ef321e23c20eebc6d6fb4044425c00e6df27b05f/LICENSES#L1-L16)

#35 must cover bundled JavaScript, static libraries, startup objects, compiler-builtins, unavoidable generated material, Linux UAPI-derived material, assembly, build recipes, required installation information and corresponding source.

Upstream validators remain separately acquired and verified unless their redistribution is independently approved.

No completed legal clearance can be inferred from this architectural review.

### Consumer outcome

The intended result remains compliant with ADR-0014 in design:

- One immutable signed platform release pinned by full commit.
- Bundled JavaScript and precompiled native artefacts.
- Independent component and source correspondence.
- Exact target and profile compatibility.
- No consumer compilation, Cargo, npm dependency installation or first-party Python runtime.

No actual released or cleanly installed instance has yet demonstrated those properties.

## Provenance and release continuity

### Corrected release-selection rule

The release inventory needs to establish which generation is eligible for selection.

Use the following rule.

1. Establish a canonical component inventory

Bind the exact:

- Repository and source identity.
- Logical release generation.
- Workflow and action metadata.
- JavaScript bundles and entry points.
- Native components, targets, sizes and digests.
- Guest and embedded components.
- Runtime profile and catalogue identities.
- Compatible contract versions.
- Build recipes and provenance.
- Host admission policy and applicable exact approvals.
- Corresponding source and notices.

A canonical inventory core may be committed within the reviewed source tree. Exclude values which would create a circular dependency on the enclosing commit.

2. Bind source and inventory independently

Require a signed external statement binding the full repository identity, commit, tree and exact canonical inventory identity.

Where the complete signed inventory resides externally, the independently protected consumer adoption record must select one authorised digest for that repository and full revision.

The consumer's ordinary public interface can continue to select one revision. The protected approval record supplies the unique release relationship behind it.

3. Reject ambiguous selection

Two different otherwise valid inventories for the same adopted source and target must not compete through discovery order, release timestamp or a latest-release rule.

An authenticated conflicting inventory requires refusal and investigation of the affected release relationship.

The design must identify how uniqueness is established independently of a verifier merely retrieving the first signed object it encounters.

4. Preserve monotonic restrictions

A current authority may withdraw an existing approval or prevent new use.

It cannot silently expand a release's immutable component set, grant broader host compatibility or authorise previously unsupported components.

An expanded approval requires the applicable reviewed release and consumer adoption process.

5. Install one exact generation

Stage into an independently protected fresh generation. Verify the full required component set before enabling it. Bind actual running services to that generation.

An interrupted update must leave old and partial new ownership separately accountable. A missing artefact, mixed generation or unavailable required status causes refusal.

Rollback establishes a newly reviewed current use of an eligible historical set. It does not restore an earlier attempt, decision, release entitlement or approval.

GitHub's immutable release facility may support parts of the storage model. Repository hosting immutability cannot independently supply the complete release-selection and current-eligibility authority.

### JavaScript and workflow bootstrap

The current repository contains real build and distribution obligations before the new Rust workspace exists.

The pinned development environment includes Node 24.24.0, npm 11.21.3 and esbuild 0.28.2. The repository build declarations and bundle construction require corresponding review.

The esbuild package declaration includes installation behaviour relevant to native build-tool provenance. Preserve the repository's controlled bootstrap approach and verify the actual selected platform-specific executable.

The node24 action runtime designation alone cannot establish correspondence to a particular development patch release.

Require independent protection of the workflow, action metadata, JavaScript entry point and verifier before relying on any of them.

The reusable workflow's source relationship must be exact. GitHub documents workflow and action reference semantics, including relevant revision binding. Platform-specific resolution must be qualified on the actual supported hosted product.

A verifier delivered inside an already interpreted action cannot retrospectively authenticate the action's earlier interpretation.

### Pinning and correspondence matrix

The distinction between the responsibilities of #34 and #35 needs tightening.

| Input | Required #34 design selection | Permissible #35 instantiation | Later evidence |
| --- | --- | --- | --- |
| Toolchain | Exact approved release, edition, resolver, target components and acquisition verification rule | Capture approved archives, immutable identities and lock representation | Independent toolchain and rebuild correspondence |
| Direct crates | Exact selections, necessary features, role restrictions and update policy | Resolve and commit the approved platform lock | Actual per-target dependencies, generated and linked output |
| Transitive crates | Deterministic resolution constraints, permitted families and approval treatment | Produce complete checksums, vendor inventory and feature graph | Independent source, licence and binary inspection |
| Build image | Identified immutable environment specification and approved pin-selection process | Instantiate the selected image and complete package manifest | Clean independent rebuilds |
| GNU sysroot | Exact ABI, approved package inputs, startup and symbol expectations | Capture headers, libraries, loader, driver and linker identities | Actual link map and installed dynamic correspondence |
| Static host roles | Chosen musl inputs, linkage and intended ELF properties | Fixed linker invocation and actual toolchain components | Verify static PIE, imports, dependencies and runtime behaviour |
| Guest | Explicit ABI, startup design, permitted helpers, linkage and restrictions | Implement reviewed linker and entry arrangement | ELF, machine instruction and execution evidence |
| Native external services | Required manager, crun and host interface contract with exact approval rules | Instantiate explicitly authorised qualification builds | Effective installed generation and host admission |
| JavaScript | Build pins, bundle recipe, action and CLI roots, runtime policy | Rebuild and reproduce distributed artefacts | Independent bundle and entry-point comparison |
| Signing | Approved mechanism, canonical bytes, release root, namespace, unique selection and revocation semantics | Produce signing and verification integration under separate authority | Real release verification and failure cases |
| Bootstrap verifier | Identified route, required pre-existing trust and exact dependency policy | Package or integrate the approved mechanism | Clean supported-host verification before first reliance |
| Licence and sources | Distribution obligations, source inventory and servicing policy | Produce complete notices and corresponding-source materials | Final legal and redistribution review |
| Correspondence | Define exact comparison method and acceptable variance, if any | Rebuild independently in controlled environments | Verify distributed bytes and actual installation against the approved set |

Cargo's frozen build behaviour is useful for controlling resolution. It does not establish package origin, approval or correspondence.

### Provenance, licences and redistribution

CI Workflows is distributed under AGPL-3.0-only. The actual repository licence and AGPL-3.0-only text should govern the release review.

The replacement distribution must account for:

- First-party Rust source and JavaScript source.
- Distributed bundles and precompiled binaries.
- Compiler runtime and startup objects.
- Statically incorporated library material and patches.
- Generated declarations, embedded bytes and fixtures.
- Build and installation scripts necessary to reproduce the distributed work.
- Direct and transitive third-party attribution.
- Required source offers, notices and relevant modification information.
- Separate acquisition and redistribution obligations for upstream validators.

The actual roles of glibc, libsystemd and other distribution libraries require examination under their respective licences, including relevant LGPL obligations, applicable linking and replacement conditions and any justified treatment as system libraries.

The systemd project itself records multiple licensing categories. Review the precise linked material. Distribution crun as an independently installed external programme has a different relationship from incorporating its code into the Rust backend.

Review the exact shfmt and Gitleaks distributions separately, including their embedded dependencies and notices.

### Source-to-artefact correspondence

Require the following release evidence.

1. Exact reviewed source revision and approved component inventory.
2. Independently acquired and authenticated compiler, linker, dependency and generated-input closure.
3. Two controlled clean rebuilds with recorded provenance.
4. Comparison of the exact distributed JavaScript and native bytes.
5. Inspection of any nondeterminism and explicit approval of narrowly defined equivalence if byte equality is genuinely unavailable.
6. Guest instructions, startup and native imports reconciled to source.
7. Workflow metadata and installed service configuration reconciled to the release.
8. Verification of fresh, restored, preinstalled and updated generations through equivalent integrity checks.
9. Evidence that the actual installer selects only the authorised compatible generation.

An unresolved correspondence difference prevents a claim of verified distribution.

### Conditional B16 build reference

Retain the following reference.

| Programme | Qualification target |
| --- | --- |
| ci-prepare | x86_64-unknown-linux-gnu, dynamic PIE, reviewed Noble glibc ABI, narrow direct libsystemd.so.0 interface, selected GNU GCC driver and ld.bfd |
| ci-exec | x86_64-unknown-linux-musl, explicit static CRT, PIC/static PIE, ET_DYN, pinned Rust-distributed rust-lld in GNU flavour |
| ci-recover | Same target and linkage as execution, independently built with the smaller justified feature and API closure |
| ci-guest | Supported musl target's core, indispensable reviewed compiler-builtins, freestanding no_std, no_main, controlled direct link and approved _start, static ET_EXEC |

Use a generic x86-64 CPU baseline unless additional features are explicitly qualified.

The Rust 1.100.1 release source, musl target specification and CRT selection support the conditional reference.

For E and R require the exact approved sequence:

rcrt1.o

crti.o

crtbeginS.o

approved Rust objects and static closure

crtendS.o

crtn.o

Require no interpreter and no unapproved dynamic dependency.

For P disable unintended linker selection, including unintended LLD substitution. Retain the actual GNU driver, linker, startup objects, ABI, sysroot, search paths and selected dynamic libraries.

For G require:

- No libc or CRT.
- Explicit initial stack and calling convention.
- Approved direct Linux syscall boundary.
- Terminal exit_group behaviour.
- No TLS, unreviewed unwind, dynamic relocation, interpreter, constructors, hidden loader or unexplained memory helper.
- Complete inspection of compiler-generated dependencies.

An additional compiler support routine must be justified individually. Failure to satisfy these restrictions returns the exact issue to the owner.

Workspace and dependency reference

Retain one cohesive workspace, edition 2024, resolver 3, one reviewed root lockfile and separate build invocations selecting one role and target each.

The Cargo feature resolver documentation supports the distinction between separate invocations and separate output directories.

The proposed dependency starting points remain:

| Package | Reference |
| --- | --- |
| rustix | =1.1.7, defaults disabled |
| libc | =0.2.192, justified ABI use |
| sha2 | =0.11.3, defaults disabled |
| linux-raw-sys | 0.12.1 conditional lock selection |
| bitflags | 2.13.2 conditional lock selection |

These entries were checked against the identified crates.io index snapshot.

Use rustix only for applicable generic native interfaces. The P starting set is standard support, event, filesystem, networking, process and time. E additionally requires justified thread, pipe and mount operations. R requires its independently justified pipe and mount subset. G receives none of these application dependencies.

Require explicit review of the selected backend, actual effective feature graph, transitive packages, build scripts, proc macros, target-specific dependencies and native search behaviour.

Pin Rust 1.100.1 and the exact authenticated Cargo component distributed with it. Record Cargo's actual independently established package version and build identity.

Select the exact builder image and authenticated package closure. The conditional amd64 Noble reference is:

ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a

The published image record identifies that immutable image. Its build time requires reconciliation against the separately selected archive snapshot. Matching calendar dates alone cannot establish a consistent package closure.

Require the actual installed package inventory, signed repository metadata, approved Noble pockets, package hashes, compiler, binutils, libc and systemd development material, metadata tools and all transitive dependencies before build qualification.

Release

Retain immutable signed JavaScript and precompiled native inventory from the same release.

The candidate structure is:

1. Fixed source projection.
2. Authenticated complete builder inputs.
3. Independent clean builds.
4. Byte comparison of the required artefacts.
5. In-tree inventory at release/release-inventory-v1.json.
6. Exclusion of its own digest and prospective final commit from the inventory's self-hash.
7. Verification of the actual final commit and tree against the approved input projection.
8. External signed statement binding final commit, inventory, artefacts, source correspondence and approval.
9. Independent status, withdrawal, generation, rollback and equivocation controls.

The qualification namespace ci-workflows-release-v1 remains a credible OpenSSH signing candidate.

This is independent of the owner's existing Git commit signing arrangement.

The public repository remains AGPL-3.0-only. Require component-specific licence, source, attribution and distribution review for Rust, compiler-builtins, static dependencies, glibc, systemd and every redistributed artefact.

No consumer Rust compiler, Cargo, native linker or native build dependency is permitted.

B11 and B13 retain the actual evidence burden.

### B16 conditional build resolution

The proposed reference remains defensible.

| Programme | Retained conditional target |
| --- | --- |
| ci-prepare | GNU x86-64 Linux, dynamic PIE, reviewed Noble ABI and constrained systemd interface |
| ci-exec | musl x86-64, explicit static CRT, PIC/static PIE and pinned Rust LLD |
| ci-recover | Corresponding independently built minimal closure |
| ci-guest | Freestanding reviewed core and necessary compiler support, explicit entry, static executable |

The historical review recorded the Rust 1.100.1 source version, musl target and CRT object selection.

For static PIC musl executables, the proposed startup and termination objects agree with the cited source.

rcrt1.o

crti.o

crtbeginS.o

approved Rust objects and static closure

crtendS.o

crtn.o

For the GNU preparer, preserve explicit linker selection. The GNU target source supports the earlier qualification concerning compiler-build-dependent linker selection.

For the guest, retain the explicit exclusions of unintended CRT, libc, TLS, dynamic loader, unexplained relocation, constructors and unreviewed compiler support.

The actual generated dependencies, startup, effective ABI and terminal behaviour remain B13 matters.

Workspace and dependencies

Separate role-specific Cargo invocations are justified by the upstream Cargo resolver documentation.

Merely using different output directories does not establish independent dependency-feature selection.

The historical review recorded the nominated immutable crates.io index entries.

| Package | Proposed reference |
| --- | --- |
| rustix | 1.1.7 |
| libc | 0.2.192 |
| sha2 | 0.11.3 |
| linux-raw-sys | 0.12.1 |
| bitflags | 2.13.2 |

Their presence in the identified source snapshot does not establish the actual resolved graph, licence compatibility, generated native dependencies or build suitability.

Builder

The nominated immutable Noble amd64 record identifies:

ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a

Its construction occurred around 21:28 UTC on 14 December 2026. The earlier selected archive snapshot was midnight on that date.

The difference exceeds 21 hours.

The actual package membership must therefore be reconciled. The timestamp difference alone does not establish a particular mismatched package.

Release and distribution

Retain ADR-0014.

Require:

- An immutable signed release containing corresponding JavaScript and native artefacts.
- Reviewed source projection.
- Complete authenticated builder inputs.
- Independent clean builds.
- Actual artefact byte comparison where required.
- An in-tree inventory without self-referential digest or prospective final commit.
- Independently signed external source and release correspondence.
- Independent current status, withdrawal, rollback and equivocation controls.
- Component-specific provenance, source and redistribution review.
- No consumer native build dependencies.

The release signing candidate remains separate from the owner's Git commit signing arrangement.

No release mechanism has been adopted or qualified.

| Programme | Qualification reference |
| --- | --- |
| `ci-prepare` | `x86_64-unknown-linux-gnu`, dynamic PIE, selected Noble glibc ABI, narrow reviewed `libsystemd.so.0`, exact GCC driver and GNU `ld.bfd` |
| `ci-exec` | `x86_64-unknown-linux-musl`, explicit static CRT, PIC/PIE, static PIE `ET_DYN`, approved self-contained musl startup and termination objects, directly pinned Rust-distributed GNU-flavour `rust-lld` |
| `ci-recover` | Same target/linkage model, separately built and verified with the narrower recovery features |
| `ci-guest` | Supported musl target's reviewed `core` and necessary compiler-builtins, freestanding `no_std`, `no_main`, reviewed `_start` and linker script, static `ET_EXEC`, no libc/CRT |

Use generic x86-64 code generation. Additional features, dispatch paths, startup objects, implicit platform libraries and linker defaults enter the actual build and effective-host inventory.

The guest assembly boundary is limited to the justified freestanding startup and required ABI transitions. Each assembly fragment needs its own review.

Use one Cargo workspace and one root lockfile, with distinct role invocations, features, target artifacts and independent output verification.

| Dependency | Selection |
| --- | --- |
| Rust | 1.100.1 authenticated distribution |
| Cargo CLI | Expected 1.100.1 matching the selected distribution, independently verified from that manifest |
| `rustix` | `=1.1.7`, defaults disabled |
| `libc` | `=0.2.192`, limited to justified ABI use |
| `sha2` | `=0.11.3`, defaults disabled |
| `linux-raw-sys` | Candidate lock selection 0.12.1 |
| `bitflags` | Candidate lock selection 2.13.2 |

The Cargo library version does not determine the Cargo CLI version.

Retain the reviewed role features.

- Prepare uses `std`, `event`, `fs`, `net`, `process`, `time`.
- Exec additionally uses `thread`, `pipe`, `mount`.
- Recover has the separately justified `pipe` and applicable `mount` requirements.
- Guest has no such dependency set.

Remove unused features only through reviewed closure amendment. The guest cannot rely on a hidden libc transport routine. Retain narrow reviewed ABI ownership and exact raw ancillary handling.

### Builder and dependency closure

The historical candidate builder uses the amd64 Noble image below.

`ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a`

with the nominated archive snapshot `20261214T000000Z`.

The historically inspected image was constructed later on that date. The snapshot cannot silently determine every preinstalled package.

Require the original authenticated image manifest, configuration and layer identities, complete effective filesystem and package inventory, archive trust, selected suite and architecture, priorities, dependency alternatives, signature and expiry interpretation, exact package tools, and complete reviewed resulting transaction.

Include the actual GCC, binutils, libc development inputs, systemd development inputs, `dpkg`, `dpkg-query`, `dpkg-deb`, applicable APT implementation and selected metadata/signature verifier.

Every material preinstalled package newer than or unavailable from the nominated snapshot requires explicit reconciliation. Silent downgrade, alternate mirror, uncontrolled suite selection and unreviewed upgrade are prohibited.

Rust distribution manifests, archives, target libraries, linker, startup objects and required compiler-builtins require independent authentication.

After controlled resolution use frozen, locked offline builds. Record paths, remapping, locale, timezone, timestamps, source order, environment, executed build scripts, generated code, target and host features, panic and overflow policy, startup, linker and incremental settings.

Mirrors supply verified bytes only. They cannot become additional release or freshness authorities.

These are historical selections. Authenticate the entire toolchain, package and archive inventory again before use.

### JavaScript and hybrid release

Retain the existing [package selection](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/package.json#L1-L33) and [bundle correspondence checks](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/scripts/bundle.ts#L11-L62) as the baseline.

The reviewed engineering reference includes Node 24.24.0, npm 11.21.3, TypeScript 7.0.2, esbuild 0.28.2, Biome 2.6.10, `@types/node` 24.19.4, `smol-toml` 1.9.1 and `yaml` 2.9.1 with Node 24 ESM targets.

Preserve the present bundle-input restrictions until an explicitly reviewed expansion. Establish the actual dependency graph of each distributed bundle. A declared package cannot be assumed to have been included.

Select the hybrid release order:

1. Freeze the sorted repository-relative build-input projection with paths, Git modes and exact bytes.
2. Include every material source, lock, recipe, linker script, schema, catalogue, configuration and generated intermediate actually consumed.
3. Establish product version from `package.json`.
4. Build without embedding future final commit or inventory identity.
5. Independently reproduce and compare the complete output set byte-for-byte.
6. Construct the proposed in-tree `release/release-inventory-v1.json`, excluding its own digest and future final commit.
7. Establish the final owner-authorised commit and tree.
8. Prove its input projection and generated outputs correspond to the approved build.
9. Issue an external statement over repository, final commit, tree, inventory path and digest, version, generation, targets, correspondence and signing-policy generation.
10. Select exactly one currently applicable independently authorised statement.

The release inventory includes the JavaScript bundles, prebuilt native components, assembly, dependency and source inventories, licences, notices, relevant environment and runtime requirements, build provenance and correspondence evidence.

Admit no unexplained reproducibility difference under this initial reference.

Select the dedicated OpenSSH release-signing candidate with namespace `ci-workflows-release-v1`. Require its independently supplied signer policy, canonical statement, authentication, revocation and status inputs, protected highest accepted generation and irreversible withdrawal records.

An authentic signature cannot alone establish uniqueness, freshness, absence of competing statements or protection against rollback.

The verifier must already be independently available under earlier trusted protection. The distributed release cannot bootstrap its own authenticity.

Git commit signing remains the owner's independent existing GPG process. No change to that configuration is proposed.

Consumers obtain the corresponding verified release components. No Rust compiler, Cargo, native development packages, JavaScript build environment or release assembler becomes a consumer requirement.

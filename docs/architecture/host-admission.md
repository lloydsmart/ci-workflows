# Phase B.5 — Host admission and continuing eligibility

The [selected route contract](replacement-design.md#2-before-the-first-commitment) retains the negative practical finding and requires prior independent protection through acquisition, installation, operation, handover and retirement. No route is newly admitted.

**No replacement host qualified.** Sustainable admission across live hosted image updates remains unproved. Neither hosted replacement nor an ordinary Linux or WSL login alone established independent protection before the first resource commitment, even to acquire the verifier.

The owner accepted all six [#33 criteria](https://github.com/lloydsmart/ci-workflows/issues/33) for Phase B contracts and feasibility. **Criterion 3 covers analytical, observation-only comparison.** The maintenance and withdrawal principles below are requirements for subsequent design. Exact admission remains in force. Unsupported required work blocks. Production execution remains unavailable. No mechanism, extra trust, permission, trial or operating budget follows.

## What must match?

These six [ADR-0014 dimensions](../adr/0014-native-distribution.md) answer criterion 1.

| Dimension | Evidence required |
| --- | --- |
| Platform | Pin one immutable signed release by full commit SHA. Before distribution verify the target, inventory and source correspondence of bundled JavaScript and precompiled native components. Reject partial, substituted or mixed installations before use. |
| Tool | Exact catalogue choice, origin, artefact and members. Verify fresh and restored bytes identically and bind them to the protected files actually supplied. |
| Execution profile | Exact [reviewed cumulative combination](runtime-closures.md#reviewed-execution-profiles) of ABI, permissions, restrictions, limits and observations. Verify the held helper, inputs and effective boundary at each hold and release. |
| Runtime builds | Initially exact for every material host and guest implementation, including bootstrap, loaders, conditional providers, helpers, manager, distribution crun and policy. |
| Kernel | Qualify the implementation, configuration and behaviour. Check live delegation, isolation, targeting, enforcement under pressure, observation and recovery against positive and adverse controls. |
| Environment | Keep the exact hosted image restriction. Always record actual image or installation, architecture, provider variant and relevant lifetimes. Qualify Linux and WSL separately. |

Bind each fact to its trusted producer, original object or prevented event, release, role, profile, host lifetime, activation, job and attempt as applicable. Record observation time, validity interval and last dependent use. Recheck freshness before acting and maintain protection between checks. Refuse unknown, missing, stale, contradictory or insufficient mandatory evidence.

## Hosted alternatives

**A** records the [frozen synthetic profile](internal-execution.md#host-profiles-for-the-synthetic-experiment). B and C differ only on image equality. Both require exact material, live enforcement, independent recovery, protected capacity from first commitment and [closed evidence](evidence-closure.md). These letters are independent of [strategy C for selection](hosted-trust.md#when-can-a-task-be-ready).

- **B, exact image.** The conservative reference requires an exact approved image, limiting exposure to overlooked dependencies. Even an irrelevant update can interrupt service and require consumer adoption of a new release.
- **C, exact material.** This observation-only candidate could avoid some interruptions. Only the image revision could vary under a pre-authorised rule. Prove that no change outside the exact set can affect a required guarantee.
- **D, selective material variation.** Deferred because no material variation has been qualified together with its interactions.

### Two successive inventory changes

Two investigations compared the software bill of materials (SBOM) archives for consecutive Ubuntu 24.04 x64 images. The independent assessor checked release metadata, advertised changes and published digests, without hashing or unpacking the ZIPs. Each row assesses the earlier image against the later one, using only evidence available to the rule.

| Published images | Archive comparison | Prospective decision |
| --- | --- | --- |
| [20261116.376.1](https://github.com/actions/runner-images/releases/tag/ubuntu24/20261116.376) → [20261122.23.1](https://github.com/actions/runner-images/releases/tag/ubuntu24/20261122.23) | crun and its packaged AppArmor profile matched. The Azure kernel package, manager, executor and libsystemd changed. | B refuses image and material differences. C also refuses the material changes pending requalification. |
| 20261122.23.1 → [20261129.29.1](https://github.com/actions/runner-images/releases/tag/ubuntu24/20261129.29) | The [13 historical files](https://github.com/lloydsmart/ci-workflows/blob/018b6b58eac7d847a6ee1b46a52d43f232638681/scripts/oci_fixture_candidate.py#L19-L37), five additional manager files and executor matched. libssh, GSSAPI and SQLite changed. | B refuses the image difference. C refuses for insufficient evidence. Equivalence is genuinely unknown. |

Ubuntu's [curl](https://packages.ubuntu.com/noble/curl) depends on [libcurl4t64](https://packages.ubuntu.com/noble/libcurl4t64), which depends on libssh and GSSAPI. The inventory cannot establish which libraries an HTTPS transfer actually used. Host `libsqlite3-0` could be excluded for [static shfmt with explicit settings](shell-format.md#selection-and-formatting-policy) only with proof that the confined root, inherited objects, services, mappings and execution rules exclude its use throughout. That exclusion says nothing about the installer, verifier, recovery, evidence store or publisher.

Check the running manager and its libraries. Upstream systemd 255.4 can [retain an executor](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/core/manager.c#L1015-L1022) and [launch it by descriptor](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/core/execute.c#L437-L453) after pathname replacement. Establish actual mappings, any [crun self-copy](https://github.com/containers/crun/blob/de537a7965bfbe9992e2cfae0baeb56a08128171/src/libcrun/cloned_binary.c#L514-L542), attachments and [loaded policy](https://ubuntu.com/server/docs/how-to/security/apparmor/). Upstream source and inventory alone cannot identify the effective distribution build or running kernel. Azure package evidence cannot identify an AWS kernel.

### Two kernels on one image

All 16 retained lifecycle attempts reviewed used Ubuntu 24.04 image `20261129.29.1`. No live successive-image pair was available. With systemd `255.4-1ubuntu8.19`, [#25 on AWS](gitleaks-history.md#pr-25-partial-hosted-evidence) (`7.0.0-1018-aws`) failed after eight history cases. Six remain uncredited.

The [three #26 Azure attempts](internal-execution.md#azure-attempts-after-pr-26) passed preliminary controls and stopped before coordinator setup. The [later AWS-only check](https://github.com/lloydsmart/ci-workflows/blob/6485a4d8df8ba7821bbaea241a2460c1d5435d70/.github/workflows/oci-workload-lifecycle.yml#L132-L135) likely stopped them. The workflow did not log that kernel read. Full Azure eligibility at #26 remains unknown.

[#27](internal-execution.md#pr-27-hosted-completion) succeeded on `7.0.0-1020-azure` only for the synthetic probe, six formatter cases and withdrawal, nine snapshot controls and [14 history and outgoing scenarios](gitleaks-history.md#pr-27-hosted-completion). Keep the experimental Python backend frozen at `018b6b58eac7d847a6ee1b46a52d43f232638681` without reruns, pin changes, extension, mechanical port or fallback.

After preparation and recovery, the [workflow](https://github.com/lloydsmart/ci-workflows/blob/018b6b58eac7d847a6ee1b46a52d43f232638681/.github/workflows/oci-workload-lifecycle.yml#L132-L149) resamples the kernel and manager and reports `internal_profile=admitted` on agreement. The [B.5 baseline](https://github.com/lloydsmart/ci-workflows/commit/2f572df51ae849f4380693eb1a5cdaf2adb27114) has a different coordinator digest from the #27 pin. The later manifest check would refuse it if reached, too late to protect earlier setup.

Separately, the [Bootstrap documentation job](https://github.com/lloydsmart/ci-workflows/actions/runs/51063264993/job/157664784769) showed `in_progress` alongside success, a finish time and six successful steps. Parent success cannot settle that contradiction. This supplies no replacement evidence.

### Check decisions against independent facts

- **Hypothetical false refusal.** Suppose only the image revision differs and independent evidence establishes equivalent material and behaviour. Given justified exclusions, live controls and continuity, C could satisfy a pre-existing rule while B refuses. No cross-image false refusal, behavioural equivalence or operating benefit was demonstrated. No false-refusal rate was measured.
- **Failed controls.** B and C refuse an unapproved library change, prohibited manager setting or lost controller even in isolation. A status-only rule would accept [successful stop with live work](oci-independent-recovery.md#pr-21-hosted-completion). The independent holder saw the original target alive. Similarly, correct limit readback can conceal failed enforcement.
- **Indistinguishable cases.** The same endpoint hashes can describe uninterrupted custody or a writer changing and restoring material during use. B and C must refuse both histories on those samples alone. Qualify the producer and prevent forbidden changes. A false assurance can [conceal facts from every observer](evidence-closure.md#facts-absent-from-every-observation).

## Who protects the first commitment?

Before **any** platform-specific resource commitment, establish independent ownership of finite capacity. Protect recovery headroom and ensure separately executing recovery controls partial work and surviving rights. Hold [original workload controls](oci-independent-recovery.md#admission-and-descriptor-lifetime) before admitting a creator. Neither B nor C establishes the prior authority.

- A repository action may deliver the first verifier. Runner 2.338.2 [initialises before steps](https://github.com/actions/runner/blob/d1eb12d4b115c301201de27d667284e1a80f2ab5/src/Runner.Worker/JobRunner.cs#L190-L240) and can [prepare actions](https://github.com/actions/runner/blob/d1eb12d4b115c301201de27d667284e1a80f2ab5/src/Runner.Worker/JobExtension.cs#L297-L305) in [temporary storage](https://github.com/actions/runner/blob/d1eb12d4b115c301201de27d667284e1a80f2ab5/src/Runner.Worker/ActionManager.cs#L1195-L1223). The verifier arrives too late to fund or recover its own acquisition.
- For shell delivery, selection or inventory, include the first prerequisite, reservation, actionable request or transfer, even while pending. For preinstallation include account creation, staging and installation. An installer may disappear after allocating space but before registration. An empty register cannot show that the space was freed.
- For update, repair or handover protect both generations against gaps, double spending and rollback of consumption. Justify the prior authority, dependencies and continuity of each relied-on facility.

Initial qualification assumes a [fresh VM and automatic decommissioning](https://docs.github.com/en/actions/how-tos/manage-runners/github-hosted-runners/use-github-hosted-runners#using-a-github-hosted-runner) only for [standard multi-CPU GitHub-hosted Linux runners](native-enforcement-feasibility.md#decision-b--provider-owned-infrastructure). It supplies no per-attempt destruction receipt, platform accounting or recovery proof.

## Ordinary Linux and WSL

A [non-root user manager](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/man/systemd.exec.xml#L603-L610) cannot simply switch identities. Delegation alone cannot supply the [dedicated unprivileged identity, delegated systemd service, distribution crun and independent recovery](../adr/0011-execution-isolation.md). Existing separately authorised facilities remain conditional on proven installation authority, narrow unprivileged access, isolation and continuing control. No new trusted prerequisite, local privileged preparation, automatic elevation or unrestricted fallback is authorised.

- The [managed WSL caller](execution-isolation-hosts.md#managed-wsl-observations) had neither manager access nor a writable delegated subtree. The [ordinary login](execution-isolation-hosts.md#phase-3c2a-prerequisite-results) demonstrated delegation and namespace prerequisites. Global handler selection in [6.6.87.2](isolation-executable-formats.md#wsl-66872) still prevents private executable-format isolation.
- Prospective [WSL 3.0.5](https://github.com/microsoft/WSL/releases/tag/3.0.5) names kernel package `6.18.58.1-1`. Kernel source [6.18.58.1](https://github.com/microsoft/WSL2-Linux-Kernel/blob/a989171929bed4ea681be8d77333845ce1c1732a/fs/binfmt_misc.c#L180-L217) selects the nearest allocated namespace registry. A [shadow file](https://github.com/microsoft/WSL/blob/e7ef9a88db1e5e5745ed93bdce3eb9d8ee5f8aee/src/linux/init/init.cpp#L2990-L3030) can mask status. Verify installed correspondence, actual lineage, retained interpreters, ancestor and private-child behaviour, denied mutation and effective limits under shared pressure.

## Continuing eligibility

[Irreversible workload release](operation-custody.md#decision-a--conditional-release-specification) starts when a surviving actor can first enable execution without another enforceable check. Check current authority, cancellation, trusted time, exact held readiness, custody, capacity and recovery in the same indivisible step as consuming the right once. If an actor retains discretion to act later, that exercise still needs an enforceable veto. [Queued creation can precede a reply](https://github.com/systemd/systemd/blob/387a14a7b67b8b76adaed4175e14bb7e39b2f738/src/core/dbus-unit.c#L1825-L1838). Silence or successful stop cannot prove non-execution.

### Before another client commits

A common independent authority must account for all clients against shared physical backing and ancestor limits. Include pending transfers, maximum possible prior consumption, the new peak and protected recovery. Even proven non-creation leaves earlier preparation to settle and actionable routes to extinguish.

- **Timely proof still pending.** Consider a fresh request only if earlier work remains controlled, fully charged and within bounds. Require separate scheduling authority, fresh eligibility, unaffected assurance and sufficient simultaneous backing. No overlap is authorised. In the [serial pair](runtime-reuse.md#custody-and-release), settle the first leaf before preparing the second.
- **Dispute or lost control.** Charge maximum possible exposure without arbitrary expiry. Quarantine all potentially affected preparation, admission and release, including queued work. Neither full charging nor spare capacity lifts quarantine. Widen quarantine unless independent evidence separates authority, backing, recovery and observation.
- **First retirement denial or irrecoverable omission.** Fence immediately at either workload or enclosing level. Preserve the failure. [Further release after workload denial was reproduced](scanner-feasibility.md#independent-reproduction-and-admission). The enclosing case was an unexecuted review finding.
- **Loss of the final independent owner.** Block affected validation. A surviving control must prevent new affected commitments and any exercise of unspent rights by existing clients, queued creators, replacements and restored copies. Without that control, refuse from the outset. If valid commitment came first, contain, observe, recover and retain charges for later effects. If ordering is uncertain, assume possible execution, withhold success, preserve observations and prohibit reissue.

On coordinator or supervisor loss, block dependent release and acceptance. A surviving independent holder must stop further creation and recover the originals on its own deadline. Prove retirement of the workload and its enclosing session separately. Before [reclaiming capacity](runtime-reuse.md#failure-recovery-and-disposal), independently prove irreversible disposal of original backing, copies, mappings and external references. Prove that all rights to use or recreate them have ended. Any equivalent needs explicit approval. Reassess eligibility before readmission. Collection cannot supply missing execution or processing evidence or reverse failure.

Only a fully accounted, independently controlled reservation harmless to every assurance claim may survive success. The serial pair requires protected material disposal. Permanent quarantine is acceptable within the [restricted disposable lifetime](native-enforcement-feasibility.md#decision-a--restricted-initial-qualification). Missing proof can strand persistent capacity indefinitely. Accepting that as operating policy needs a separate owner decision.

### Restart and time

- After logout, manager restart or re-execution, re-establish activation, manager, retained executor, policy, jobs, owners and original controls. After Linux reboot, establish which kernel lifetime ended. A fresh client seeing an empty replacement group cannot tell whether a permitted external capture recipient retained a reference. Account for persistent files and deferred work.
- Separate WSL distribution, utility VM, Windows and storage lifetimes through shutdown, sleep and restoration. Verify host-side powers and rights. Identical restored guest files can hide an earlier detached virtual disk still consuming the same [Windows volume](https://learn.microsoft.com/en-us/windows/wsl/disk-space#how-to-check-your-available-disk-space). Neither the Linux nor the WSL client can clear disputed capacity on these observations alone. Guest free space cannot establish physical headroom. The payload gains no Windows authority.
- After suspension require current authority **before the first resumed commitment**, including preparation. Later synchronisation is too late. Separate [monotonic budgets and suspension-aware elapsed time](https://github.com/torvalds/linux/blob/028ef9c96e96197026887c0f092424679298aae8/Documentation/core-api/timekeeping.rst#L16-L41) from external freshness. Track reservation, workload, session, recovery and approval deadlines separately. Rights expire at the deadline. Clock changes grant no refund or revival. Refuse ambiguous timing while preserving independently authorised containment and collection.

## Maintenance and withdrawal

1. Track releases, advisories, policy, host and control changes. Record provenance, digests, actual deployment, scope and time. Compare dependencies and exclusions through last use, singly and together. Keep prospective decisions separate from enforcement. Requalify affected combinations with positive and adverse controls and verify installed and live instances.
2. Fresh evidence can establish an existing condition or a previously authorised bounded variation. Expanding an exact pin requires owner approval, a new reviewed signed release and a consumer decision. Allowing an external authority to broaden a pinned release's meaning requires a separate architectural decision.
3. On loss of assurance, expiry or withdrawal, immediately prevent affected preparation, queued creation, admission, release, publication and reliance. Suspend affected acts, acceptance and reliance during credible disputes or pending cancellation. Establish effective withdrawal across every route. Trace exposure from the earliest credible onset and immediately invalidate affected success on credible retrospective contradiction. Preserve adverse evidence, findings, omissions, prior decisions and uses.
4. Prospective supersession preserves sound history. Only authoritative admission of a replacement attempt for the same operation supersedes previous eligibility. Replacement failure cannot restore it.
5. Settle operations, deliveries and correction rights before one [authoritative judgement](evidence-closure.md#decision-a--evidence-closure-and-authoritative-judgement). Recovery cannot reopen it. Independently verify authorised publication, terminal gate success and enclosing attempt success in that order for the same attempt. Enforce current applicability, the actor's separate authority and the [consumer veto](evidence-closure.md#decision-b--continuing-applicability-and-consumer-reliance) at the earliest irreversible transfer or use.
6. Restore only independently reconciled scope after correction, settlement of exposure and rights, affected requalification and fresh authority.

Release publication preceded SBOM ZIP creation by about 69.5–97.5 hours. These intervals measure neither deployment nor outage. Availability depends on that delay only if indispensable evidence has no other permitted source. Compare common enforcement costs separately from compatibility checks, requalification, consumer updates, refusal frequency and duration, recovery and stranded capacity. Comparative costs remain unknown.

## Design blockers

The [engineering reference](replacement-design.md#2-before-the-first-commitment) for [#34](https://github.com/lloydsmart/ci-workflows/issues/34) requires prior independent protection on each delivery route. Verify the actual owner and minimum authority before the first commitment. The [blocker register](redevelopment-qualification.md#blocker-register) retains the outstanding proof for signed distribution, effective dependencies and exclusions, writer custody, persistent ownership and handover, physical headroom for recovery, clocks, withdrawal after loss, disposal and the final consumer veto. Where existing authority falls short, keep the route unavailable and refer the gap to the owner. No additional service or trust is assumed.

The versioned migration to strategy C must separate authoritative selection from live worker readiness and single-use release. Preserve [original inventory and sender custody](operation-custody.md), [separately versioned scanner evidence](scanner-evidence-contract.md) with two independently attributable accounts per contribution and [all six assurance claims](../security.md#assurance-for-a-validation-result). Automatic discovery, independent modules and scanning, portable strict TypeScript judgement and generic Rust enforcement and observation remain unchanged. Scanning survives planning failure. The [gate](aggregate-results.md) still requires the exact selected in-process planner return, both endpoints, independent policy provenance, per-source settings and independent scanner and host evidence for one attempt. Missing required support blocks even for omitted work or empty comparisons.

[#31 criterion 5](https://github.com/lloydsmart/ci-workflows/issues/31#issuecomment-7917823030) remains partially satisfied under its approved deferral. For this deferral, [#32](https://github.com/lloydsmart/ci-workflows/issues/32#issuecomment-7955133174) settled the measurement design only. Retain fresh protected preparation and fresh single-operand execution as references. The only initial reuse candidate is [two fresh serial workloads](runtime-reuse.md#four-decisions-before-sharing) within one invocation, attempt, activation, role, trust domain and compatible session.

Keep the [downstream obligations](runtime-reuse.md#remaining-qualification), including dynamic linking in #36 and #40, [matched measurements and practical qualification](redevelopment-qualification.md#scale-and-performance) in #37, #39 and #41, [live host qualification](redevelopment-qualification.md#release-and-host-qualification) in #42 and [authenticated consumer reliance](https://github.com/lloydsmart/ci-workflows/issues/44). Preserve pinned scanner policy, the original-object witness pending approved equivalence and all frozen controls.

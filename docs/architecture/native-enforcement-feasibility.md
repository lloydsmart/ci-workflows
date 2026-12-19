# Phase B.3.8 — Native enforcement feasibility

**The owner approved the restricted qualification model and the provider trust boundary on 18 December 2026.** This assessment follows the [B.3.7 review](scanner-feasibility.md#proposed-owner-decision). Retain [ADR-0011](../adr/0011-execution-isolation.md) isolation with crun, delegated systemd services, held original control objects and independent recovery. The replacement still needs to demonstrate safe reclamation, enforceable quarantine after authority loss and finality of published results.

These decisions set qualification direction only. They approve no production mechanism, service topology, privileged execution, host admission, group size, resource limit, protocol, persistence mechanism or further experiment. Production execution remains unavailable.

## Requirements already approved by the owner

1. A protected authority independent of the coordinator owns capacity accounting and admission.
2. Reclaim physical resources only to the extent that independent evidence establishes irreversible disposal of the original allocation, including surviving references, external resources and outstanding rights to use or recreate it.
3. Reclamation can never turn an unsuccessful validation into a successful one.
4. Keep uncertain resources charged and quarantine the affected admission domain until independently resolved.
5. On a credible retrospective contradiction, immediately fence affected admission, preserve safe diagnostics and invalidate affected success. Disputes have no arbitrary expiry.
6. Withhold authoritative success until every required observation reconciles and an enforceable closure condition excludes credible outstanding contradictions.
7. Keep fresh single-operand execution as the reference. Bounded serial reuse of protected preparation remains an unapproved optimisation candidate.

## Decision A — Restricted initial qualification

Use one independently bounded disposable Linux execution lifetime per protected execution role. There is no requirement for a VM per file, hunk or validator. Establish a finite protected budget before the earliest material commitment, including installation, preparation and independent recovery. Require separate proofs of original workload and enclosing [session retirement](../adr/0013-execution-sessions.md#execution-and-evidence-contract).

Loss of the final independent authority blocks affected validation and further affected admission. Permanent quarantine of that lifetime is acceptable for initial qualification. The fence must still prevent surviving actors from admitting work after authority loss.

A terminal native observation can settle only the specific property it independently and irreversibly establishes under the agreed trust and failure assumptions. Successful validation may become authoritative with reservations outstanding only if they remain independently controlled, fully accounted for and unable to undermine any required assurance claim. Require independently witnessed environment destruction wherever it supplies an indispensable disposal or evidence closure guarantee.

## Decision B — Provider-owned infrastructure

For initial qualification on standard GitHub-hosted multi-CPU Linux runners, accept GitHub's documented [fresh VM per job and automatic decommissioning](https://docs.github.com/en/actions/how-tos/manage-runners/github-hosted-runners/use-github-hosted-runners#using-a-github-hosted-runner) as a provider trust assumption. Exclude [single-CPU containers on shared VMs](https://docs.github.com/en/actions/reference/runners/github-hosted-runners#supported-runners-and-hardware-resources). GitHub owns the underlying infrastructure and its physical lifecycle. CI Workflows retains responsibility for execution authority, capacity accounting, confinement, native evidence, independent recovery, resource obligations and validation acceptance.

We found no independent receipt in the reviewed [attempt](https://docs.github.com/en/rest/actions/workflow-runs#get-a-workflow-run-attempt) and [job](https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run-attempt) interfaces establishing when a particular VM was destroyed relative to publication. Never infer native retirement, complete physical reclamation or validation correctness from job status. Unresolved local allocations remain charged after job completion. Consumers must independently verify the authoritative gate and terminal workflow attempt.

Provider trust cannot replace an indispensable destruction or closure proof under Decision A. If the standard hosted model cannot supply a required guarantee, affected execution remains unavailable pending a further owner decision.

## Evidence and limits

### Demonstrated on controlled hosted fixtures

| Record | Observation | Limit |
| --- | --- | --- |
| [PR #20](oci-supervision.md#pr-20-hosted-completion) | Native exec and wait status, separate bounded streams, resource enforcement and sibling completion after primary owner loss. | The execution service survived. |
| [PR #21](oci-independent-recovery.md#pr-21-hosted-completion) | A separate holder with original descriptors and its own deadline established recursive emptiness and retirement in all seven live faults. Explicit stop reported success while the workload was still alive. | The final holder survived even when cleanup was interrupted. |
| [PR #27](internal-execution.md#pr-27-hosted-completion) | The Azure profile repeated the recovery controls and covered the probe, formatter, snapshot and [14 history and outgoing scenarios](gitleaks-history.md#pr-27-hosted-completion). | Fresh service pairs for fixed assignments. AWS history evidence remains partial. |

The [historical holder](oci-independent-recovery.md#admission-and-descriptor-lifetime) controlled the original domain before admission and could fence the sole admitting process. These trials did not establish safe sharing, physical reclamation of every allocation or enforcement after loss of the last holder.

Keep the experimental Python implementation frozen at `018b6b58eac7d847a6ee1b46a52d43f232638681`. No extension, requalification, mechanical port or fallback. Retain [exact host admission](../adr/0014-native-distribution.md#host-admission-requirements). B.3.8 could not independently repeat the [patched Ubuntu systemd 255.4-1ubuntu8.19 source review](oci-independent-recovery.md#shutdown-contract-on-the-reviewed-manager) or verify the exact vendor kernel builds. Upstream semantics alone cannot qualify a host.

### Documented semantics

A [pidfd](https://man7.org/linux/man-pages/man2/pidfd_send_signal.2.html) targets the original process. After closing admission, the holder can use the original [cgroup v2 controls](https://docs.kernel.org/7.0/admin-guide/cgroup-v2.html#core-interface-files) to kill the subtree via `cgroup.kill` and separately observe recursive emptiness via `populated 0` in `cgroup.events`. Removal prevents repopulation of that object. A [dying cgroup](https://github.com/torvalds/linux/blob/v7.0/kernel/cgroup/cgroup.c#L6130-L6154) can still consume resources while a new object takes the same name.

systemd can [queue activation](https://www.freedesktop.org/software/systemd/man/255/org.freedesktop.systemd1.html). A [job timeout](https://www.freedesktop.org/software/systemd/man/255/systemd.unit.html#JobTimeoutSec=) can leave the unit state unchanged. The reviewed [`KillMode=process`](https://www.freedesktop.org/software/systemd/man/255/systemd.kill.html) targets the main process. Neither client loss nor service exit settles every outstanding creation right.

## Resource lifetimes and admission

**Engineering inference.** The accounting boundary must include every actor able to commit the same capacity. A reservation covers possible consumption. [B.3.7](scanner-feasibility.md#disposal-and-retrospective-exposure) found different contractual exposures compatible with identical visible histories. Physical occupancy was unmeasured. Restoring a disputed charge cannot undo an intervening double commitment.

| Scope | What qualification must account for |
| --- | --- |
| Workload | Original leaf, inputs, scratch, streams and release. [Unlinked files](https://man7.org/linux/man-pages/man2/unlink.2.html) and [mappings](https://man7.org/linux/man-pages/man2/mmap.2.html) can outlive removal of a name or closure of a descriptor. |
| Session | Close admission, settle each workload and independently retire the enclosing domain. Prove continuous protection and disposal of shared runtime material. Account for [namespace pins](https://man7.org/linux/man-pages/man7/namespaces.7.html) and [deferred unmounts](https://man7.org/linux/man-pages/man2/umount.2.html). |
| Environment | Historical [staging](../../scripts/oci_internal_prepare.py#L178-L194) and [execution service submission](../../scripts/oci_fixture_prepare.py#L184-L220) preceded holder establishment. The [dedicated account](oci-workload-lifecycle.md#dedicated-hosted-execution-identity) remained reserved through VM destruction. |
| External resources | Account separately for [descriptors passed over sockets](https://man7.org/linux/man-pages/man7/unix.7.html), host captures, storage and remote allocations. The [scanner parser](../../src/adapters/gitleaks-execution.ts#L282-L304) still handled buffers after the retirement response. |

**Outstanding qualification.** Protect recovery CPU time, memory, tasks, descriptors and communication under pressure. Separate [service ceilings](https://www.freedesktop.org/software/systemd/man/255/systemd.resource-control.html) alone cannot guarantee headroom. Cover uncertain dispatch and delayed starts until every activation is accounted for and unused rights are independently revoked or proven expired.

On coordinator loss, prevent further release and let the independent holder recover the original domain on its own deadline. Recovery after supervisor loss cannot supply missing exec, wait or stream evidence. Preserve observations even when execution races withdrawal.

A pending proof may still arrive. At either workload or session level, the first retirement denial or irrecoverable omission blocks affected validation and immediately fences further preparation and admission, even with spare capacity. [B.3.7](scanner-feasibility.md#independent-reproduction-and-admission) reproduced a second release after a workload denial. The enclosing case was an unexecuted review finding. A later contradiction also invalidates earlier dependent successes. Independent disposal may resolve the resource charge while the failed validation stays blocked.

## Evidence closure and external acceptance

In [B.3.7](scanner-feasibility.md#aggregate-acceptance-and-publication), 44 provisional aggregate passes fell to 34 after the third release. Six retirement denials invalidated workload evidence. Four disposal contradictions blocked acceptance despite passing scans. No result was published externally.

Keep attributable diagnostics and findings separate from [scanner reconciliation](scanner-reconciliation.md) and provisional [aggregate evaluation](aggregate-results.md). Preserve all [six assurance obligations](../security.md#assurance-for-a-validation-result) for inputs, presentation, consumption, validator semantics, execution and results. Independent scanning must continue on planner failure. Required support still counts on an empty comparison.

Before accepting success, the protected evaluator needs evidence that every authorised producer has settled its outstanding operations and deliveries and that no legitimate later observation can contradict the result. Removing the original cgroup settles future membership of that object alone. A quiet period cannot close an evidence channel. [B.2b cancellation](hosted-evidence-results.md#independent-scanning-and-finality) shows why the consumer must check [terminal acceptance](hosted-trust.md#from-selection-to-acceptance) after the gate exits.

Closure relies on explicit [trusted guarantees](execution-isolation.md#trust-and-admission). No finite chain of observers can exclude arbitrary future compromise of every trusted authority. If a guarantee proves unreliable, fence affected admission and invalidate dependent results. Earlier consumer actions may be irreversible.

## Remaining qualification

The independent holder could manage a finite budget if earlier setup is already independently bounded and holder loss leaves admission closed. A single disposable lifetime can forgo restart and reuse of uncertain capacity at the cost of permanently stranding it. Under those assumptions, defer decisions on persistent capacity allocators, external accounting journals, additional destruction services, sharing execution material across invocations and distributed recovery coordination. A stronger authority remains necessary wherever the existing boundary cannot establish an indispensable guarantee.

[Persistent Linux and WSL](hosted-trust.md#recovery-accounting) require separate qualification across repeated admissions, loss and restart. Preserve outstanding charges and enforce quarantine on uncertain resources. [Systemd services do not keep WSL running](https://learn.microsoft.com/en-us/windows/wsl/systemd) and [distribution storage persists on Windows](https://learn.microsoft.com/en-us/windows/wsl/disk-space).

**Proposed native investigation.** Specify one execution role, one workload and one enclosing session. Map each commitment, reference, creation right and evidence source to its owner and closure condition. Cover normal completion, withdrawal with delayed activation, a surviving capture reference, supervisor or holder loss and contradiction during closure. Preparing a specification grants no authority for live trials.

**Subsequent result.** [B.3.13](operation-custody.md#decision-b--native-qualification-in-phase-c) modelled a single-use release under these restrictions. Phase C must still demonstrate atomic commitment, immediate enforcement of authority loss, independent recovery of the original objects, exclusion of surviving rights, enforceable quarantine and irreversible disposal.

Under [ADR-0012](../adr/0012-typescript-and-rust.md), keep policy, planning, provisioning, orchestration, validator logic, parsing, qualification coordination and reporting in TypeScript wherever practical. Rust enforces generic native controls, supervises workloads and returns bounded observations over a private versioned protocol. Scanner semantics stay outside Rust. Recovery executes separately.

**Recommended next scanner investigation.** [Issue #31](https://github.com/lloydsmart/ci-workflows/issues/31) remains open. Investigate [bounded persistent Git acquisition](redevelopment-qualification.md#scanner-equivalence) next, subject to separate authorisation. Processing equivalence, within-attempt reuse of verified objects, exclusion review and [component performance measurements](redevelopment-qualification.md#scale-and-performance) can also progress independently of native enforcement. Preserve [every logical contribution](../adr/0015-scanner-coverage.md) when sharing reads. Live preparation reuse and end-to-end qualification still need native evidence.

**Subsequent result.** The [B.3.9 experiment and independent review](git-acquisition-feasibility.md) support further qualification of a sequential persistent Git reader. The local synthetic captures leave the native enforcement and evidence closure requirements above unchanged.

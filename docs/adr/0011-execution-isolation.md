# ADR-0011 — Linux x64 execution isolation

**Proposed** · 2026-12-10 · Pending owner approval

## Context

Phase 3A could bound output and exercise a controlled child, but the host could not safely target the original workload after its process-group number had been recycled. Phase 3B merged through PR #10. It transfers verified private files and leaves runtime identity open. The host now needs a way to confine the exact inputs and executable, account for descendants after leader exit, and establish completion independently of the validator. [Process execution](../architecture/process-execution.md) · [Verified provisioning](../architecture/tool-provisioning.md)

## Alternatives considered

Bubblewrap offers a smaller namespace launcher, but its inspected release would need additional machinery for a positive start barrier, direct native exec and aggregate limits. Podman and rootless Docker add image storage and control interfaces. Direct crun fits the OCI boundary and would require separate qualification. A transient service or delegated cgroup alone cannot confine file and network access. Writing a complete native sandbox would duplicate runtime security and maintenance work. [Mechanisms, security history and licensing](../architecture/execution-isolation-mechanisms.md)

## Proposed decision

Qualify **one rootless runc backend** for Linux x64 inside a delegated, deadline-bounded transient systemd user service. Use a platform-generated OCI bundle containing the read-only identified inputs and a verified minimal runtime. Require offline, credential-free execution and bounded scratch, CPU, memory, tasks, wall time and output. Keep acquisition in trusted host code.

Use `create` to hold the native workload before execution. Verify membership, limits, runtime and scope before `start`. Retain the init pidfd for graceful stop and the original cgroup descriptors for forced termination and proof of emptiness. Require a trusted host observer to distinguish final exec, native exit or signal, pipe closure and cleanup. Qualify owner-loss recovery on the deployed package. A missing condition leaves the task unavailable. The coordinator establishes scanner coverage independently of ordinary tasks. [Invocation, observations and acceptance criteria](../architecture/execution-isolation.md)

The owner authorised a fixture-only variation with distribution crun after the hosted runtime screen. PR #16 encountered an access denial on the waiting init’s mount namespace link. The revised experiment places a pinned platform helper between OCI start and a separate host-controlled payload release. The host must establish the effective boundary of the live init before that release. PR #17 stopped on the held init’s combined credential check. The owner authorised trusted privileged preparation of one dedicated unprivileged identity and a delegated system service on disposable owner-dispatched hosted VMs. The variation applies to the synthetic experiment. A production backend and acceptance of this ADR require subsequent owner review. [Hosted evidence and revised trust boundary](../architecture/oci-workload-lifecycle.md#trusted-code-between-oci-start-and-payload-release)

## Rationale

The OCI split gives the host a defined point to refuse release. The kernel supplies descendant containment and resource controls. An existing user manager can delegate those controls and outlive a disconnected caller. Together these avoid a permanent project daemon, a privileged container socket and a mandatory image distribution. The managed WSL session demonstrated read-only input, namespace separation and bounded scratch. It lacked writable delegation and access to the manager. The subsequent PR #12 screen established delegation on standard GitHub-hosted Ubuntu and in an ordinary WSL login. The runtime-specific barrier, executable-format boundary and cleanup of a live workload still require direct evidence. [Host evidence and hosted probe](../architecture/execution-isolation-hosts.md)

## Consequences

Approval would select a direction for qualification. Phase 3C.2 needs separate authorisation for fixture-only host tests, including the smallest maintainable monitor and identity-safe shutdown under faults. Phase 3C.3 would integrate a qualified backend and produce run-bound evidence after review. Validator contracts, authenticated hosted results and Homelab adoption remain later decisions. Required work blocks when its assigned host lacks an enforceable control. Production `runProcess` continues to fail closed, and all ten modules remain declarations. [Roadmap](../roadmap.md) · [Capability feasibility](../architecture/execution-isolation-capabilities.md)

# ADR-0011 — Linux x64 execution isolation

**Accepted** · 2026-12-10 · Owner decision after PR #21

[ADR-0012](0012-typescript-and-rust.md) freezes the experimental implementation and retains this isolation decision. [ADR-0013](0013-execution-sessions.md) adds requirements for any future sharing of preparation and recovery across workloads. That change in lifetime needs separate qualification. [ADR-0014](0014-native-distribution.md) preserves exact host admission pending further evidence.

## Context

Phase 3A could bound output and exercise a controlled child, but the host could not safely target the original workload after its process-group number had been recycled. Phase 3B merged through PR #10. It transfers verified private files and leaves runtime identity open. The host now needs a way to confine the exact inputs and executable, account for descendants after leader exit, and establish completion independently of the validator. [Process execution](../architecture/process-execution.md) · [Verified provisioning](../architecture/tool-provisioning.md)

## Decision

Use the qualified Ubuntu distribution build of **crun** as the Linux x64 OCI runtime. On a disposable GitHub-hosted VM, trusted preparation reserves a dedicated account and submits a delegated system service under that unprivileged identity. The service binds each creator to a fresh, limited cgroup before allowing it to launch crun. An independent process holds the original directory, kill and events descriptors outside the workload. [Runtime admission](../architecture/isolation-runtime-policy.md) · [Service and cleanup ownership](../architecture/oci-workload-lifecycle.md)

Use a platform-generated, read-only root. OCI start admits a pinned observation helper. The host authenticates its live kernel objects and effective credentials, namespaces, mounts, devices, network and registry before a separate, single-use payload release. Acquisition stays in trusted host code. PR #19 demonstrated both withheld decisions and both released executable-format controls on the identified hosted image. [Hosted lifecycle evidence](../architecture/oci-workload-lifecycle.md#pr-19-hosted-completion)

PR #20 demonstrated the unprivileged subreaper, kernel exec observation, native wait status, bounded streams, resource limits and sibling completion after loss of a primary owner. Place the final unprivileged descriptor holder in a separate transient service. Use a single verified admission into its held attempt domain, an independent monotonic deadline and the reviewed manager's main-process shutdown mode. Require same-activation evidence of the fault, a still-live workload and original-object retirement. PR #21 established all seven live-fault dispositions, independently observed recursive emptiness and retirement on the identified hosted profile. [PR #20 measurements](../architecture/oci-supervision.md#pr-20-hosted-completion) · [Shutdown policy and fault contract](../architecture/oci-independent-recovery.md)

## Alternatives considered

The original runc and user-service proposal established useful delegation evidence. On the hosted image the installed runc path missed the distribution profile. The owner selected distribution crun and later authorised dedicated-account preparation for the synthetic hosted experiment. Bubblewrap needs additional release and resource-control machinery. Podman and Docker introduce image storage and control interfaces. Implementing a native sandbox would duplicate kernel integration already supplied by crun. [Runtime selection and package evidence](../architecture/isolation-runtime-feasibility.md) · [Mechanism comparison](../architecture/execution-isolation-mechanisms.md)

## Consequences

Privileged preparation is scoped to owner-dispatched synthetic experiments on disposable hosted VMs. An ordinary local login requires its own evidence. Production admission, runtime attestation, scanner and validator contracts, authenticated evidence delivery and consumer execution require subsequent decisions. Required work blocks on an unqualified host. The owner authorised internal Phase 3C.3 integration. Production admission requires qualification of that implementation. [Architecture questions](../architecture/README.md#open-implementation-questions) · [Roadmap](../roadmap.md)

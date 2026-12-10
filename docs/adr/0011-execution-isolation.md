# ADR-0011 — Linux x64 execution isolation

**Proposed** · 2026-12-10 · Pending owner approval

## Context

Phase 3A could bound output and exercise a controlled child, but the host could not safely target the original workload after its process-group number had been recycled. Phase 3B merged through PR #10. It transfers verified private files and leaves runtime identity open. The host now needs a way to confine the exact inputs and executable, account for descendants after leader exit, and establish completion independently of the validator. [Process execution](../architecture/process-execution.md) · [Verified provisioning](../architecture/tool-provisioning.md)

## Proposed decision

Qualify the Ubuntu distribution build of **crun** as the Linux x64 OCI runtime. On a disposable GitHub-hosted VM, trusted preparation reserves a dedicated account and submits a delegated system service under that unprivileged identity. The service binds each creator to a fresh, limited cgroup before allowing it to launch crun. An independent process holds the original directory, kill and events descriptors outside the workload. [Runtime admission](../architecture/isolation-runtime-policy.md) · [Service and cleanup ownership](../architecture/oci-workload-lifecycle.md)

Use a platform-generated, read-only root. OCI start admits a pinned observation helper. The host authenticates its live kernel objects and effective credentials, namespaces, mounts, devices, network and registry before a separate, single-use payload release. Acquisition stays in trusted host code. PR #19 demonstrated both withheld decisions and both released executable-format controls on the identified hosted image. [Hosted lifecycle evidence](../architecture/oci-workload-lifecycle.md#pr-19-hosted-completion)

For Phase 3C.2c, trial an unprivileged host subreaper observing the helper's fork and the child's kernel exec event. The namespace init reaps descendants. Completion requires the identified executable, native wait outcome, both bounded streams and independently confirmed original-cgroup cleanup. The fixture also trials a second holder of the cleanup descriptors across loss of the primary owner. Acceptance requires evidence on the deployed host and a resolution for abrupt loss of the outer service. [Supervision and recovery contract](../architecture/oci-supervision.md)

## Alternatives considered

The original runc and user-service proposal established useful delegation evidence. On the hosted image the installed runc path missed the distribution profile. The owner selected distribution crun and later authorised dedicated-account preparation for the synthetic hosted experiment. Bubblewrap needs additional release and resource-control machinery. Podman and Docker introduce image storage and control interfaces. Implementing a native sandbox would duplicate kernel integration already supplied by crun. [Runtime selection and package evidence](../architecture/isolation-runtime-feasibility.md) · [Mechanism comparison](../architecture/execution-isolation-mechanisms.md)

## Consequences

Privileged preparation is scoped to owner-dispatched synthetic experiments on disposable hosted VMs. An ordinary local login requires its own evidence. Production admission, runtime attestation, scanner and validator contracts, authenticated evidence delivery and consumer execution require subsequent decisions. Required work blocks on an unqualified host. ADR-0011 remains proposed. [Architecture questions](../architecture/README.md#open-implementation-questions) · [Roadmap](../roadmap.md)

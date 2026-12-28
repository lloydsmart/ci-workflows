# ADR-0013 — Execution sessions, contracts and native evidence

**Owner-approved requirements** · 2026-12-12 · **Engineering reference selected** · 2026-12-28

## Context

The [frozen integration](../architecture/internal-execution.md#pr-27-hosted-completion) prepares service pairs for individual assignments. Repeating protected setup for each file or hunk is expensive. A shared mutable guest would let one workload influence another. Retain [ADR-0011](0011-execution-isolation.md), including the dedicated unprivileged identity, delegated systemd service, distribution crun, verified guest boundary, held original objects and independent recovery service.

## Required identities and lifetimes

Bounded sessions are the target, subject to qualification. A session should amortise protected runtime preparation and recovery infrastructure within a compatible trust domain. Keep independent scanning, static validation and authorised project execution in separate sessions. Planning and evaluation stay protected from all workloads.

| Object | Identity, authority and expiry |
| --- | --- |
| Platform release | Immutable reviewed revision and verified component set. Can serve many invocations. Grants no permission to run a task. |
| Verified tool cache entry | Exact approved artefact and writer domain. May outlive a run. Recheck bytes and provenance on every use. |
| Protected runtime material | Verified closure, layout and protected instance. Keep immutable while referenced. Recheck protection and identity before reuse and prove safe disposal. A cache path cannot supply this evidence. |
| Execution session | Fresh admission bound to a host profile, trust domain, execution and recovery identities, limits and deadline. Close admission before independently establishing retirement. |
| Isolated workload | Fresh confined instance for one assignment within a session. Own stable control objects, input view, scratch, resource limits, deadline, streams and retirement. |
| Payload release | Single-use decision for this held workload, specification and final authority. Expires on withdrawal, loss of readiness or deadline. Starting the observation helper conveys no payload authority. |
| Native observations and retirement evidence | Attribute observed state, exec, native status, output completion and original-object retirement to the issuing actors and exact instances. Valid for reconciliation of this attempt only. Keep workload and session proofs distinct. |
| Validation invocation | Repository, tested input, comparisons, policy provenance, release and one attempt. Encompasses independent scanner obligations, selected planning outcome, assignments across jobs and the gate, even when no ordinary workload runs. |

## Execution and evidence contract

Use one authoritative effective specification per workload. Bind the reviewed contract, selected scope, source settings, exact input and runtime manifests, executable, arguments, environment, working directory, descriptor and lookup rules, confinement and budgets. Cover multi-file native and interpreted runtimes, including loaders, dynamic libraries, modules, helpers and data. Resolve every permitted dependency from verified material. Unreviewed implicit lookup makes the invocation unavailable.

TypeScript owns intent. The backend checks what it can enforce, verifies the actual held boundary against the specification and reports observations independently of the payload. A provisional reservation grants no release. Bind release to the selected final plan and assignment or the independently established scanner expectation, with the same specification, attempt, host and session identities. Reject drift before release. Require private, authenticated, bounded and versioned exchanges with freshness and legal state transitions in both directions.

Recovery must hold independent control of the original domain before admission, remain outside workload authority and retain its own deadline. Establish each workload's retirement and the enclosing session's retirement independently. Never infer one from the other. A shared supervisor, recovery channel or protected store can now affect several workloads, including previously completed ones. Fence further admission on lost assurance, reconcile all affected evidence and block success on uncertain containment or retirement. Preserve isolation of unrelated sessions. Earlier per-workload service qualification cannot prove these properties.

Apply the [six assurance questions](../security.md#assurance-for-a-validation-result) separately. The reviewed validator supplies validation semantics. Require a specific demonstrated gap before introducing additional native observation. Authenticate hosted producers and actual job status separately from local native peers. Preserve [ADR-0002](0002-aggregate-result.md) and [ADR-0006](0006-actions-orchestration.md) across that boundary.

## Proposals for Phase B

The investigation compared a serial, attempt-scoped session with fresh preparation for each workload. The [contract tests and fault trials](../architecture/redevelopment-qualification.md) must establish whether a service pair can protect separate leaves and read-only runtime material. Test admission and reuse keys, lifetime limits, fault propagation, recovery ownership and protocol behaviour. Model concurrent work separately before proposing overlap. Cross-job authentication still needs independent proof.

## Phase B session and evidence reference

The owner selected the lifecycle, Strategy C migration and judgement boundaries under [decisions A, B and F](../architecture/redevelopment-qualification.md#owner-decisions). The existing reader remains in force.

The [replacement lifecycle](../architecture/replacement-design.md#4-service-and-workload-lifecycle) requires independently effective protection before the first commitment and verified original-control registration before controlled creation.

Fresh preparation is the reference. A [protected serial pair](../architecture/replacement-design.md#5-runtime-identity-and-serial-admission) remains conditional on separate workload identity, retirement, interpretation, continuing eligibility and cumulative accounting. Overlap needs a separate decision.

The [CIWP v2 protocol](../architecture/replacement-design.md#6-private-communication) distinguishes original material, message authority, actual admission, receipt generation and native effects.

Apply the [selection migration](../architecture/selection-and-evidence.md#4-strategy-c) and [judgement requirements](../architecture/selection-and-evidence.md#8-closure-and-judgement) only under an approved complete version selection.

The [restricted comparison](../architecture/restricted-comparison.md) supplies an analytical population and adverse accounting reference. Real interception, peer protection, independent recovery, continuing exclusion and physical backing remain unqualified.

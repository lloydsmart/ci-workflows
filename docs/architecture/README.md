# Architecture

The local CLI and reusable workflow will share the same planner, module registry and result evaluator. A run answers three questions in order. What can be validated in this repository? What could this change affect? Which of those checks can run under the effective policy? The gate then accounts for the work the plan required.

## Phase A architectural reset

The owner accepted the [PR #27 hosted result](internal-execution.md#pr-27-hosted-completion) as the final controlled synthetic Python baseline. The implementation is frozen. The production catalogue still contains ten declarations and execution remains unavailable. [Phase B.1](synthetic-sessions.md) models the execution specification, serial sessions and evidence hand-off in TypeScript. Further validator expansion is deferred.

[ADR-0012](../adr/0012-typescript-and-rust.md) keeps the portable strict TypeScript core and coordinator, with host operations in adapters. The planned Rust backend will enforce one effective execution specification and return bounded observations through a private versioned protocol. TypeScript selects validators and interprets results. Recovery runs independently of both coordinator and execution service. [ADR-0011](../adr/0011-execution-isolation.md) continues to govern Linux isolation.

[Bounded sessions](../adr/0013-execution-sessions.md) aim to share protected setup within a trust domain. Each workload retains its own confinement, release, output and retirement evidence. A lost supervisor can now affect several workloads. Session safety and independent retirement require new evidence. [Release and host admission](../adr/0014-native-distribution.md) and [scanner coverage](../adr/0015-scanner-coverage.md) also require separate proofs.

For [Phase B.4](https://github.com/lloydsmart/ci-workflows/issues/32) the owner accepted the logical requirements for [runtime closures and execution profiles](runtime-closures.md). The specification must bind each approved member to its contents and distinguish what an invocation can see, resolve and actually use. The [serial reuse candidate](runtime-reuse.md) retains one protected runtime for two fresh workloads. Qualification must compare it with fresh preparation under equivalent controls. The private synthetic evidence establishes neither live enforcement nor a performance benefit.

The owner accepted the [Phase B.5 host admission findings](host-admission.md) at feasibility scope. No replacement host qualified. Exact admission remains in force.

## Hosted data flow

```mermaid
flowchart TD
    event["Event and tested revision"] --> plan["Discovery and planning"]
    event --> scan["Independent secret scan"]
    release["Pinned platform release"] --> plan
    policy["Trusted consumer policy"] --> plan
    plan --> static["Static validation"]
    plan --> project["Isolated, authorised tests and builds"]
    plan --> gate["Aggregate evaluation"]
    scan --> gate
    static --> gate
    project --> gate
    status["GitHub execution status"] --> gate
    gate --> summary["Aggregate check, summary and versioned results"]
```

The diagram shows the intended job and evidence flow. [Phase B.2](hosted-trust.md) compares [GitHub evidence](github-evidence.md) and models protected deliveries and worker readiness for [#30](https://github.com/lloydsmart/ci-workflows/issues/30). The [completed B.2b feasibility series](hosted-evidence-results.md) demonstrates bounded synthetic cross-job delivery and attempt reconciliation in the tested configurations. The owner-approved readiness direction separates authoritative planning from actual live worker admission. Production producer protection and caller authority remain unqualified. The release supplies the trusted implementation across all jobs. The scanner uses trusted scanner policy and starts independently of planning and path selection. The plan must still account for the scan. A missing plan, failed scanner or interrupted required task cannot produce a passing aggregate.

| Component | Responsibility and hand-off |
| --- | --- |
| Input adapter | The Actions adapter identifies the event, tested revision and comparison inputs. The CLI selects working-tree or index content. Each hands an identified input set to the core. |
| Inventory and detectors | Read Git paths, metadata and relevant content as data. Independent detectors associate files with capabilities, project roots and workspaces. Phase 2B.2 records the basis for each classification and the limits of inferred membership. [Implemented discovery](capability-discovery.md) |
| Module registry and impact analyser | Phase 2C maps both sides of every comparison to declared capability inputs and dependants. It returns candidate targets, reasons for affected or unaffected scopes, and unresolved coverage. [Internal contracts and examples](module-registry-and-impact.md) |
| Policy resolution | Phase 2D.1 reads the selected configuration, checks its binding to an independently supplied policy revision and resolves each field and standing grant. Returns affected and unaffected scopes alongside explicit requirements and gaps. [Schema, precedence and trust sources](configuration.md) |
| Planner | Phase 2D.2 partitions targets by source policy and authority, checks the invocation's requirements and binds the expected tasks and outstanding obligations to the run. [Plan contract and gate hand-off](validation-planning.md) |
| Tool provisioning | Phase 3B merged through PR #10. The Linux x64 service verifies selected release bytes and cache restores, checks selected files and returns a private copy for trusted hand-off. [Service and identities](tool-provisioning.md) · [Catalogue](tool-catalogue.md) · [Local cache](tool-cache.md) |
| Process execution | The frozen Linux x64 experiment prepares a retained assignment, selects the final plan and reconciles native completion with independent retirement. [Internal backend](internal-execution.md) · [Process contract](process-execution.md) |
| Evaluator | Phase 2E reconciles the selected planner return, eligible reports, independent host status and scanner coverage for the same attempt. Returns a versioned decision, coverage references and a safe summary. [Aggregate results](aggregate-results.md) |

For example, a change to a shared lint configuration can affect two projects even when neither project's source files changed. Their lint tasks belong in the plan. A Makefile in the same change may identify build targets, but running one requires a separate execution contract. [Discovery](../adr/0003-capability-discovery.md) · [Impact analysis](../adr/0004-change-impact.md) · [Authority](../adr/0001-execution-authority.md)

## Trust boundaries

The pinned platform supplies code and tool identities. Trusted consumer policy supplies grants within platform limits. The tested tree supplies candidate data, including proposed policy changes. Project-executing jobs consume only their permitted inputs and cannot set the plan, scanner rules or aggregate verdict. Job results cross back into the evaluator as evidence to validate. The local CLI shares these distinctions and also requires the operator to opt in to project execution. [Security and trust model](../security.md)

## Phase B replacement design

On 28 December 2026 the owner selected these engineering references for qualification. The [owner decisions](redevelopment-qualification.md#owner-decisions) and [staged progression exception](../roadmap.md#phase-b-progression-exception) define the limits of that selection.

| Record | Responsibility |
| --- | --- |
| [Replacement execution design](replacement-design.md) | First-commitment protection, host routes, components, lifecycle, runtime, communication, build and distribution. |
| [Selection, scanner evidence and judgement](selection-and-evidence.md) | Strategy C, compatibility, original scanner authority, processing, reconciliation, publication and irreversible use. |
| [Restricted evidence comparison](restricted-comparison.md) | Comparison versions, original evidence, bounded physical population, independent funding, settlement and analytical construction. |
| [Qualification and decisions](redevelopment-qualification.md#phase-b-consolidation) | Feasibility status, missing proof, blockers and later qualification. |

The [supporting specification](replacement-specification/README.md) preserves the reviewed chapter bytes, including their original proposal labels. Read those labels in the context of the [restricted selection](restricted-comparison.md#specification-and-review). Current contracts and admission rules remain in force.

## Open implementation questions

The [blocker register](redevelopment-qualification.md#blocker-register) identifies the proof still required for each selected mechanism. Implementation, operational use and any change of authority require separate owner decisions.

| Area | Question to resolve and evidence needed |
| --- | --- |
| Trusted policy and caller | Design in B and verify in G how to apply the [event-specific authority rules](configuration.md#trusted-policy-selection), bind the release and checkout to the trusted caller, and identify the check producer. Establish review, bypass and freshness evidence for each authority source, including consumers without protected-branch enforcement. [ADR-0001](../adr/0001-execution-authority.md) |
| Session and protocol | Can the [selected lifecycle and private protocol](replacement-design.md#4-service-and-workload-lifecycle) establish original controls, actual sender identities, Strategy C readiness, release, retirement and capacity through queueing and loss? Qualify the fresh reference and [serial pair](runtime-reuse.md#four-decisions-before-sharing). Assess overlap separately. |
| Runtime identity and supply | Verify the [versioned closure](runtime-closures.md#one-specification-and-distinct-lifetimes), actual providers, material equivalence and continuing instance eligibility. Establish per-target provenance, withdrawal, licensing and protected hand-off under the [selected distribution](replacement-design.md#8-distribution-and-correspondence). |
| Native implementation | Qualify the [four roles and build reference](replacement-design.md#7-native-dependencies-and-build-reference), minimum privileges, effective API and assembly boundaries, executable-transition controls, lookup and accumulated restrictions. |
| Host compatibility | Establish the [prior protection and exact route requirements](replacement-design.md#2-before-the-first-commitment) for hosted Ubuntu, ordinary Linux and WSL. Demonstrate actual manager and executor identity, policy, dependency exclusions, continuing enforcement and sustainable requalification. |
| Scanner | Assess bounded preparation reuse, processing evidence, exclusions and batching against the fresh single-operand reference. [B.3.1 reconciliation](scanner-reconciliation.md) · [B.3.2–B.3.4 feasibility and assurance](scanner-feasibility.md) · [B.3.5 preparation reuse](scanner-feasibility.md#b35--protected-preparation-reuse) · [B.3.16 global path exclusions](gitleaks-exclusions.md) · [Equivalence tests](redevelopment-qualification.md#scanner-equivalence) |
| History acquisition | [B.3.9](git-acquisition-feasibility.md) favours a sequential persistent Git reader. [B.3.10](git-inventory-authority.md) covers inventory authority and source protection. [B.3.11](git-inventory-binding.md) specifies scope and acceptance guarantees. [B.3.12](git-inventory-producers.md) identifies the original information needed to establish completeness. How will the coordinator maintain [custody of the authorised operation](operation-custody.md#decision-a--conditional-release-specification) through the actual sender's last use? |
| Performance | [B.3.17](scanner-scalability.md) measured scanner acquisition and evidence costs separately. [B.3.18](bounded-scanner-acquisition.md) tested persistent acquisition and comparison reuse. [B.3.19](scalable-scanner-evidence.md) preserved one closed judgement for 1,038 synthetic contributions under a separate model policy. The inline scale-1 profile is a candidate. B.3.15 remains the adopted private compatibility target. Do [matched measurements](runtime-reuse.md#matched-measurement-programme) justify reuse after per-use checks, recovery and shared failures? Which workloads fit and which charged refusals are acceptable? Propose local and hosted budgets, safe batch sizes and session limits from [representative measurements](redevelopment-qualification.md#scale-and-performance) starting in B. |
| Hosted tool cache | Design writer and release isolation in B. In G verify cache namespaces, bounded restoration and storage, and re-verification of every selected artefact. Define retention and licence obligations across jobs or consumers. [Cache contract](tool-cache.md) |
| Release components and bundles | Prove source correspondence, signing, packaging, installation and verification for the [selected release design](replacement-design.md#8-distribution-and-correspondence). Exercise a pinned reusable workflow calling its own action via `$/…` from a separate consumer. Verify the exact component revision. Phase 1 uses Node.js 24, esbuild and byte-for-byte bundle comparison. [Development guide](../development.md) · [ADR-0006](../adr/0006-actions-orchestration.md) · [ADR-0007](../adr/0007-typescript.md) |
| Inventory and revision identity | Phase 2B.1 binds [local snapshot identities](repository-snapshots.md) to captured bytes and modes. Measure acquisition cost on larger repositories before raising the limits. Other hosts, sparse checkouts and submodule interiors need separate acquisition designs. Future hosted integration must bind the supplied checkout root and run context to the intended repository. The [committed-snapshot measurements](capability-discovery.md#local-acquisition-and-discovery-measurements) cover ten local siblings within current ceilings. [Git input model](git-inputs.md) · [ADR-0003](../adr/0003-capability-discovery.md) · [ADR-0004](../adr/0004-change-impact.md) |
| Discovery | How should additional evidence resolve non-standard project layouts, ambiguous shell headers, custom Compose filenames and implicit Cargo workspace members? An on-demand reader must also reconcile asynchronous acquisition with the synchronous prefix and post-close lifetime contracts. [Current evidence and limits](capability-discovery.md) |
| Planning inputs | Local selective planning needs identified comparison endpoints for the captured index or working tree. Hosted selectivity needs independently verified endpoint policy and implementation evidence. A reviewed validator also needs a complete model of its invocation inputs before its work can be skipped on a disjoint change. [Current conservative rules](validation-planning.md#impact-and-formatter-adoption) |
| Validator contracts | The [internal shfmt contract](shell-format.md) uses explicit settings and one exact source. Consumer style parity and support for applicable EditorConfig remain open. Other checks need individual configuration, severity, scope and isolation review. Exercise the limits before enabling execution. [Native configuration](configuration.md#native-validator-configuration) · [ADR-0005](../adr/0005-capability-modules.md) |
| Aggregate evidence | The [B.2b results](hosted-evidence-results.md) support bounded direct outputs and independent attempt reconciliation in controlled public and private consumers. Retained executions may acquire new service job identities. Service success alone cannot establish freshness. [B.3.14](evidence-closure.md) sets the requirements for closure, independent terminal verification and current approval at reliance. [B.3.15](scanner-evidence-contract.md) sets the private compatibility target for scanner evidence and the complete judgement. How will the gate exclude [late contradictions](scanner-feasibility.md#aggregate-acceptance-and-publication) and the consumer enforce its last veto? Qualify producer protection, fork events, availability and [consumer-owned authority and final check provenance](hosted-trust.md#consumer-owned-authority) separately from merge rules. Partial reruns and cross-run reuse remain inadmissible. [Aggregate rules](aggregate-results.md) · [ADR-0002](../adr/0002-aggregate-result.md) |
| Outstanding resources | In [B.3.6](scanner-feasibility.md#b36--bounded-serial-reuse-and-recovery-accounting), even fresh sessions could overcommit a shared pool. Which authority can independently prove disposal of the original and external allocations and revocation of all creation rights before [reuse after failed validation](scanner-feasibility.md#b37--capacity-ownership-and-independent-reclamation)? Establish how durable ownership, original-object recovery and independent admission fences survive [restart or authority loss](hosted-trust.md#recovery-accounting). |
| Native enforcement | [B.3.13](operation-custody.md) assigns native qualification to Phase C within the [B.3.8 disposable lifetime and provider boundary](native-enforcement-feasibility.md). How will the actuator order single-use commitment against withdrawal, expiry and authority loss? How will recovery exclude surviving release and creation rights, prove retirement and disposal, and leave admission closed even after loss of the final independent authority? |
| Adoption and release | Verify upstream suitability, specialist toolchain and target contracts, signing and distribution checks, and parity with each consumer's existing controls. Track gaps against releases in the [coverage matrix](../coverage.md). |

# Architecture

The local CLI and reusable workflow will share the same planner, module registry and result evaluator. A run answers three questions in order. What can be validated in this repository? What could this change affect? Which of those checks can run under the effective policy? The gate then accounts for the work the plan required.

## Phase A architectural reset

The owner accepted the [PR #27 hosted result](internal-execution.md#pr-27-hosted-completion) as the final controlled synthetic Python baseline. The implementation is frozen. The production catalogue still contains ten declarations and execution remains unavailable. [Phase B.1](synthetic-sessions.md) models the execution specification, serial sessions and evidence hand-off in TypeScript. Further validator expansion is deferred.

[ADR-0012](../adr/0012-typescript-and-rust.md) keeps the portable strict TypeScript core and coordinator, with host operations in adapters. The planned Rust backend will enforce one effective execution specification and return bounded observations through a private versioned protocol. TypeScript selects validators and interprets results. Recovery runs independently of both coordinator and execution service. [ADR-0011](../adr/0011-execution-isolation.md) continues to govern Linux isolation.

[Bounded sessions](../adr/0013-execution-sessions.md) aim to share protected setup within a trust domain. Each workload retains its own confinement, release, output and retirement evidence. A lost supervisor can now affect several workloads. Session safety and independent retirement require new evidence. [Release and host admission](../adr/0014-native-distribution.md) and [scanner coverage](../adr/0015-scanner-coverage.md) also require separate proofs.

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

## Open implementation questions

The following choices need feasibility evidence and owner review. The [qualification plan](redevelopment-qualification.md) defines acceptance tests. No proposed mechanism changes current admission or grants authority to deploy it.

| Area | Question to resolve and evidence needed |
| --- | --- |
| Trusted policy and caller | Design in B and verify in G how to apply the [event-specific authority rules](configuration.md#trusted-policy-selection), bind the release and checkout to the trusted caller, and identify the check producer. Establish review, bypass and freshness evidence for each authority source, including consumers without protected-branch enforcement. [ADR-0001](../adr/0001-execution-authority.md) |
| Session and protocol | How will the shared contract distinguish [selected authority from live readiness](hosted-trust.md#when-can-a-task-be-ready) and account for omitted support, activation binding, expiry and uncertain capacity through queueing and loss? Determine peer authentication, admission and reuse keys, overlap and protocol encoding. [Proposed tests](redevelopment-qualification.md#changed-session-failure-domain) |
| Native implementation | Determine the minimal privileged interface, guest mechanism, Rust crate structure, dependencies, linkage and any assembly requirement from measured needs. How will a single specification bind actual argument, environment, interpreter, helper, dependency and configuration lookup to a verified multi-file closure? |
| Host compatibility | Which properties require exact identity, which allow qualified live checks and when must qualification be repeated? Retain the [exact hosted baseline](internal-execution.md#host-profiles-for-the-synthetic-experiment). Ordinary Linux and suitable WSL logins need independent evidence. |
| Scanner | Assess bounded preparation reuse, processing evidence, exclusions and batching against the fresh single-operand reference. [B.3.1 reconciliation](scanner-reconciliation.md) · [B.3.2–B.3.4 feasibility and assurance](scanner-feasibility.md) · [B.3.5 preparation reuse](scanner-feasibility.md#b35--protected-preparation-reuse) · [Equivalence tests](redevelopment-qualification.md#scanner-equivalence) |
| History acquisition | [B.3.9](git-acquisition-feasibility.md) favours a sequential persistent Git reader. [B.3.10](git-inventory-authority.md) covers inventory authority and source protection. [B.3.11](git-inventory-binding.md) specifies scope and acceptance guarantees. [B.3.12](git-inventory-producers.md) identifies the original information needed to establish completeness. How will the coordinator maintain [custody of the authorised operation](operation-custody.md#decision-a--conditional-release-specification) through the actual sender's last use? |
| Performance | Propose local and hosted budgets, safe batch sizes and session limits from [representative measurements](redevelopment-qualification.md#scale-and-performance) starting in B. |
| Hosted tool cache | Design writer and release isolation in B. In G verify cache namespaces, bounded restoration and storage, and re-verification of every selected artefact. Define retention and licence obligations across jobs or consumers. [Cache contract](tool-cache.md) |
| Release components and bundles | Choose how to prove source correspondence, sign, package, install and verify the complete native and JavaScript release. Exercise a pinned reusable workflow calling its own action via `$/…` from a separate consumer. Verify the exact component revision. Phase 1 uses Node.js 24, esbuild and byte-for-byte bundle comparison. [Development guide](../development.md) · [ADR-0006](../adr/0006-actions-orchestration.md) · [ADR-0007](../adr/0007-typescript.md) |
| Inventory and revision identity | Phase 2B.1 binds [local snapshot identities](repository-snapshots.md) to captured bytes and modes. Measure acquisition cost on larger repositories before raising the limits. Other hosts, sparse checkouts and submodule interiors need separate acquisition designs. Future hosted integration must bind the supplied checkout root and run context to the intended repository. The [committed-snapshot measurements](capability-discovery.md#local-acquisition-and-discovery-measurements) cover ten local siblings within current ceilings. [Git input model](git-inputs.md) · [ADR-0003](../adr/0003-capability-discovery.md) · [ADR-0004](../adr/0004-change-impact.md) |
| Discovery | How should additional evidence resolve non-standard project layouts, ambiguous shell headers, custom Compose filenames and implicit Cargo workspace members? An on-demand reader must also reconcile asynchronous acquisition with the synchronous prefix and post-close lifetime contracts. [Current evidence and limits](capability-discovery.md) |
| Planning inputs | Local selective planning needs identified comparison endpoints for the captured index or working tree. Hosted selectivity needs independently verified endpoint policy and implementation evidence. A reviewed validator also needs a complete model of its invocation inputs before its work can be skipped on a disjoint change. [Current conservative rules](validation-planning.md#impact-and-formatter-adoption) |
| Validator contracts | The [internal shfmt contract](shell-format.md) uses explicit settings and one exact source. Consumer style parity and support for applicable EditorConfig remain open. Other checks need individual configuration, severity, scope and isolation review. Exercise the limits before enabling execution. [Native configuration](configuration.md#native-validator-configuration) · [ADR-0005](../adr/0005-capability-modules.md) |
| Aggregate evidence | The [B.2b results](hosted-evidence-results.md) support bounded direct outputs and independent attempt reconciliation in controlled public and private consumers. Retained executions may acquire new service job identities. Service success alone cannot establish freshness. [B.3.14](evidence-closure.md) sets the requirements for closure, independent terminal verification and current approval at reliance. How will the gate exclude [late contradictions](scanner-feasibility.md#aggregate-acceptance-and-publication) and the consumer enforce its last veto? Qualify producer protection, fork events, availability and [consumer-owned authority and final check provenance](hosted-trust.md#consumer-owned-authority) separately from merge rules. Partial reruns and cross-run reuse remain inadmissible. [Aggregate rules](aggregate-results.md) · [ADR-0002](../adr/0002-aggregate-result.md) |
| Outstanding resources | In [B.3.6](scanner-feasibility.md#b36--bounded-serial-reuse-and-recovery-accounting), even fresh sessions could overcommit a shared pool. Which authority can independently prove disposal of the original and external allocations and revocation of all creation rights before [reuse after failed validation](scanner-feasibility.md#b37--capacity-ownership-and-independent-reclamation)? Establish how durable ownership, original-object recovery and independent admission fences survive [restart or authority loss](hosted-trust.md#recovery-accounting). |
| Native enforcement | [B.3.13](operation-custody.md) assigns native qualification to Phase C within the [B.3.8 disposable lifetime and provider boundary](native-enforcement-feasibility.md). How will the actuator order single-use commitment against withdrawal, expiry and authority loss? How will recovery exclude surviving release and creation rights, prove retirement and disposal, and leave admission closed even after loss of the final independent authority? |
| Adoption and release | Verify upstream suitability, specialist toolchain and target contracts, signing and distribution checks, and parity with each consumer's existing controls. Track gaps against releases in the [coverage matrix](../coverage.md). |

# Architecture

The local CLI and reusable workflow will share the same planner, module registry and result evaluator. A run answers three questions in order. What can be validated in this repository? What could this change affect? Which of those checks can run under the effective policy? The gate then accounts for the work the plan required.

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

The diagram shows job and evidence flow. The release supplies the trusted implementation across all jobs. The scanner uses trusted scanner policy and starts independently of planning and path selection. The plan must still account for the scan. A missing plan, failed scanner or interrupted required task cannot produce a passing aggregate.

| Component | Responsibility and hand-off |
| --- | --- |
| Input adapter | The Actions adapter identifies the event, tested revision and comparison inputs. The CLI selects working-tree or index content. Each hands an identified input set to the core. |
| Inventory and detectors | Read Git paths, metadata and relevant content as data. Independent detectors associate files with capabilities, project roots and workspaces. Phase 2B.2 records the basis for each classification and the limits of inferred membership. [Implemented discovery](capability-discovery.md) |
| Module registry and impact analyser | Phase 2C maps both sides of every comparison to declared capability inputs and dependants. It returns candidate targets, reasons for affected or unaffected scopes, and unresolved coverage. [Internal contracts and examples](module-registry-and-impact.md) |
| Policy resolution | Phase 2D.1 reads the selected configuration, checks its binding to an independently supplied policy revision and resolves each field and standing grant. Returns affected and unaffected scopes alongside explicit requirements and gaps. [Schema, precedence and trust sources](configuration.md) |
| Planner | Phase 2D.2 partitions targets by source policy and authority, checks the invocation's requirements and binds the expected tasks and outstanding obligations to the run. [Plan contract and gate hand-off](validation-planning.md) |
| Tool provisioning | Phase 3B merged through PR #10. The Linux x64 service verifies selected release bytes and cache restores, checks selected files and returns a private copy for trusted hand-off. [Service and identities](tool-provisioning.md) · [Catalogue](tool-catalogue.md) · [Local cache](tool-cache.md) |
| Process execution | The internal Linux x64 backend prepares a retained assignment, selects its final plan and reconciles native completion with independent retirement. Production admission remains closed. [Internal backend](internal-execution.md) [Process contract](process-execution.md) |
| Evaluator | Phase 2E reconciles the selected planner return, eligible reports, independent host status and scanner coverage for the same attempt. Returns a versioned decision, coverage references and a safe summary. [Aggregate results](aggregate-results.md) |

For example, a change to a shared lint configuration can affect two projects even when neither project's source files changed. Their lint tasks belong in the plan. A Makefile in the same change may identify build targets, but running one requires a separate execution contract. [Discovery](../adr/0003-capability-discovery.md) · [Impact analysis](../adr/0004-change-impact.md) · [Authority](../adr/0001-execution-authority.md)

## Trust boundaries

The pinned platform supplies code and tool identities. Trusted consumer policy supplies grants within platform limits. The tested tree supplies candidate data, including proposed policy changes. Project-executing jobs consume only their permitted inputs and cannot set the plan, scanner rules or aggregate verdict. Job results cross back into the evaluator as evidence to validate. The local CLI shares these distinctions and also requires the operator to opt in to project execution. [Security and trust model](../security.md)

## Open implementation questions

| Area | Question to resolve and evidence needed |
| --- | --- |
| Trusted policy and caller | Phase 5 must implement and verify the [event-specific authority rules](configuration.md#trusted-policy-selection), bind the release and checkout to the trusted caller, and identify the check producer. Establish review, bypass and freshness evidence for each authority source, including consumers without protected-branch enforcement. [ADR-0001](../adr/0001-execution-authority.md) |
| Isolation and provisioning | PR #21 qualified independent recovery across seven outer-service faults. On AWS, PR #22 qualified the internal static assignment, PR #23 the [shfmt runtime](shell-format.md#pr-23-hosted-completion) and PR #24 [snapshot scanning and the combined gate](gitleaks-snapshot.md#pr-24-hosted-completion). The [Azure candidate](internal-execution.md#azure-attempts-after-pr-26) still needs internal qualification. [Phase 4.2b](gitleaks-history.md) needs complete hosted results on the actual profile used. Phase 5 must establish remote inventory authority. Future contracts must identify effective executable, context, argument and dependency lookup, plus exact files visible from the mounted root. Ordinary local login and consumer execution each require separate admission evidence. [PR #21 observations](oci-independent-recovery.md#pr-21-hosted-completion) · [Internal backend](internal-execution.md) · [Accepted ADR-0011](../adr/0011-execution-isolation.md) |
| Hosted tool cache | Phase 5 must bind cache namespaces and writers to their trust domain and release, bound restore and storage, and reverify every selected artefact before use. Define retention and licence obligations across jobs or consumers. [Cache contract](tool-cache.md) |
| Release components and bundles | Exercise a pinned reusable workflow calling its own action via `$/…` from a separate consumer. Verify the exact component revision. Phase 1 uses Node.js 24, esbuild and byte-for-byte bundle comparison. [Development guide](../development.md) · [ADR-0006](../adr/0006-actions-orchestration.md) · [ADR-0007](../adr/0007-typescript.md) |
| Inventory and revision identity | Phase 2B.1 binds [local snapshot identities](repository-snapshots.md) to captured bytes and modes. Measure acquisition cost on larger repositories before raising the limits. Other hosts, sparse checkouts and submodule interiors need separate acquisition designs. Future hosted integration must bind the supplied checkout root and run context to the intended repository. The [committed-snapshot measurements](capability-discovery.md#local-acquisition-and-discovery-measurements) cover ten local siblings within current ceilings. [Git input model](git-inputs.md) · [ADR-0003](../adr/0003-capability-discovery.md) · [ADR-0004](../adr/0004-change-impact.md) |
| Discovery | How should additional evidence resolve non-standard project layouts, ambiguous shell headers, custom Compose filenames and implicit Cargo workspace members? An on-demand reader must also reconcile asynchronous acquisition with the synchronous prefix and post-close lifetime contracts. [Current evidence and limits](capability-discovery.md) |
| Planning inputs | Local selective planning needs identified comparison endpoints for the captured index or working tree. Hosted selectivity needs independently verified endpoint policy and implementation evidence. A reviewed validator also needs a complete model of its invocation inputs before its work can be skipped on a disjoint change. [Current conservative rules](validation-planning.md#impact-and-formatter-adoption) |
| Validator contracts | The [internal shfmt contract](shell-format.md) uses explicit settings and one exact source. Consumer style parity and support for applicable EditorConfig remain open. Other checks need individual configuration, severity, scope and isolation review. Exercise the limits before enabling execution. [Native configuration](configuration.md#native-validator-configuration) · [ADR-0005](../adr/0005-capability-modules.md) |
| Aggregate evidence | The internal gate accepts a selected in-process planner return and independently attributed execution evidence for one complete attempt. Phase 5 must choose the public check name, authenticate the planner, authorised producer and delivering job for each scope, and verify scanner policy and coverage in a separate consumer. Design bounded authenticated transport, including duplicate-key rejection and verification of transported plans. Partial reruns and cross-run reuse need separate authorisation and proof. [Results and remaining integration work](aggregate-results.md) · [ADR-0002](../adr/0002-aggregate-result.md) |
| Adoption and release | Verify upstream suitability, specialist toolchain and target contracts, signing and distribution checks, and parity with each consumer's existing controls. Track gaps against releases in the [coverage matrix](../coverage.md). |

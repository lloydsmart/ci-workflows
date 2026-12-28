# Implementation and adoption roadmap

**Phase B closeout.** On 28 December 2026 the owner selected the [replacement architecture](architecture/replacement-design.md) for subsequent qualification and approved the [staged progression exception](#phase-b-progression-exception). Phase C entry requires a separate owner decision.

The [B.1 session model](architecture/synthetic-sessions.md), [B.2b hosted series](architecture/hosted-evidence-results.md), [scanner investigations](architecture/scalable-scanner-evidence.md), [runtime reuse assessment](architecture/runtime-reuse.md) and [host admission assessment](architecture/host-admission.md) support the design. The [shared migration](architecture/selection-and-evidence.md) follows [readiness strategy C](architecture/hosted-trust.md#when-can-a-task-be-ready), selected on 15 December 2026. The [evidence comparison](architecture/restricted-comparison.md) has restricted analytical scope.

Retain the [qualification and decision conditions](architecture/redevelopment-qualification.md#phase-b-consolidation), [accepted Phase A direction](adr/0012-typescript-and-rust.md), [ADR-0011 isolation](adr/0011-execution-isolation.md) and [PR #27 Python freeze](architecture/internal-execution.md#pr-27-hosted-completion). Further validator expansion remains deferred. Production execution and hosted acceptance remain unavailable.

## Phase B progression exception

The owner accepted the investigation as sufficient to conclude architectural design for [#34](https://github.com/lloydsmart/ci-workflows/issues/34). **The original Phase B completion criterion below remains unchanged and has not been demonstrated in full.** Once the approved records have been applied and independently verified, the project may proceed to the decision on Phase C entry. This exception does not close #34 or start Phase C.

The [six feasibility findings](architecture/redevelopment-qualification.md#feasibility-disposition) and [blocker register](architecture/redevelopment-qualification.md#blocker-register) retain the evidence due from the replacement. Sustainable host admission has a negative practical finding. Exact admission remains in force. Larger scanner histories, matched processing measurements and approved resource budgets remain outstanding. Preserve refusal on missing required evidence, independent recovery and the final consumer veto.

The owner must separately authorise each implementation or experiment. No host, release, workload, optimisation or production use gains approval through this exception.

## Implementation phases

These phases replace the remaining numbered implementation sequence. The [feasibility and qualification plan](architecture/redevelopment-qualification.md) defines the tests and evidence. Proposed mechanisms need owner approval. This sequence grants no authority to run experiments, expand host admission, execute consumer workloads or release software.

| Phase | Objective | Completion criteria |
| --- | --- | --- |
| A — Architectural reset | Record the direction and preserve the behavioural reference. | ADRs 0012–0015 distinguish requirements from proposals. Verify the baseline, define assurance claims and map each to measurable acceptance criteria. |
| B — Contracts and feasibility | [Model the execution contract](architecture/redevelopment-qualification.md#first-phase-b-task), then investigate the hardest assumptions with synthetic tests and targeted experiments. | Show feasible session isolation, protocol authentication, runtime closures, cross-job producer evidence, sustainable host admission and scanner scaling. Compare alternatives and costs. Bring unresolved risks and proposed mechanisms to the owner before full implementation. |
| C — Native foundation | Implement and qualify the Rust preparation, execution, guest observation, supervision and independent recovery components. | A generic lifecycle enforces the effective specification. Demonstrate bounded failure handling, workload and session retirement, minimum privilege and verified native builds on each proposed profile. |
| D — Representative vertical slices | Reintegrate shfmt and Gitleaks and exercise ordinary native and interpreted workloads. | Reproduce the original qualification requirements and gate outcomes on the replacement. Demonstrate that a conventional validator mainly needs TypeScript work and reuses the backend. Show that a new host adapter leaves the portable core intact. |
| E — Practical qualification | Demonstrate realistic local and hosted coverage, scanner scale and sustainable host updates. | Validate this repository completely within explicit, measured and owner-approved resource limits. Reconcile representative workloads and measured resource use against owner-approved budgets and host rules. |
| F — Cutover | Remove obsolete execution infrastructure and superseded experimental interfaces after replacement qualification. | Verify no first-party Python execution dependency remains across build, development, qualification, CI or distribution. No fallback. Preserve decisions, behavioural tests and historical evidence. |
| G — Consumer integration | Complete authenticated hosted orchestration, remaining initial validator integrations and Homelab adoption. | Demonstrate a separate pinned consumer, independent jobs, verified cache writers and restores, reliable aggregate and local parity. Record any validator suitability gaps. Meet the v0.1.0 criteria below before switching enforcement. |

Start [performance measurement](architecture/redevelopment-qualification.md#scale-and-performance) in B and repeat it throughout redevelopment. Propose budgets from local and hosted observations for owner review. Experimental ceilings are historical constraints.

## Product milestones

Consumer capability and adoption milestones remain open. The milestones below define intended outcomes. [Release strategy](adr/0010-release-adoption.md)

| Milestone | Evidence of readiness |
| --- | --- |
| v0.1.0 — First complete slice | Deliver discovery, impact analysis, policy, execution and the aggregate for Homelab. Target all ten modules, subject to upstream suitability and security review. Exercise the local CLI and a separate GitHub consumer pinned to a signed release. Preserve existing controls before replacing checks. [Candidate modules](capabilities.md#v010-candidates) |
| v0.2.0 — Estate coverage | Reconcile existing CI obligations across all eleven consumers against the [matrix](coverage.md). Cover the vast majority, ideally all, with verified capability and consumer evidence. Identify any remaining checks and retained repository-specific release orchestration, publishing or deployment. |
| v0.3.0 onwards — Refinement and expansion | Use adoption evidence to prioritise additional formats, toolchains, safe parallelism and cache improvements. Assess reusable release engineering separately from validation. |
| v1.0.0 — Stable platform | After proven adoption, publish compatibility guarantees covering the workflow, CLI, configuration, module identities, aggregate check, published schemas and default validation behaviour. |

## Historical implementation and qualification

Phase 0 established the documentation and ten accepted decisions. Phase 1 merged at `3319ce8572928d27ae581e0c7415327efe92e276` with passing bootstrap CI. Phase 2A merged through PR #2 at `a9d760778a032a34c088dd03d0e1d001bb5ec309`. Phase 2B.1 merged through PR #3 at `1b5c9ba878003f6b1797442818d7f28e29ed1c85` with committed, staged and working-tree snapshots. Phase 2B.2 merged through PR #4 at `ab644f3f4c7191c17090864fcfadcec24e0f98a4` with internal discovery, project relationships and read-only acquisition measurements for ten local consumer revisions. [Discovery evidence and measurements](architecture/capability-discovery.md) · [Development foundation](development.md)

Phase 2C merged through PR #5 at `c5d35a4c6c0726b402f721f658463b6314d0b008`. Phase 2D.1 merged through PR #6 at `b085894b8f96d49aa31a11596b1cd91efee81639` with configuration and trusted policy. Phase 2D.2 merged through PR #7 at `dd764c10e742afb1345f4142e6471b01e45a0abd` with authority-aware planning and independent scanner expectations. Phase 2E completed Phase 2 through PR #8 at `4bf829a375e6b6cb11fad1d9dee4125b5efabd03`. Its evaluator reconciles current-attempt task results, coverage and the independent scan. [Aggregate and integration hand-off](architecture/aggregate-results.md) · [Validation planning](architecture/validation-planning.md)

Phase 3A merged through PR #9 at `80979c70f09d37cbb16cc3cbcd478688fe9d25ea` and Phase 3B through PR #10 at `1708420e539a4fc5ece48d1def74742f8a648cb6`. Post-merge CI passed for both. The first two Linux x64 artefacts exercised controlled acquisition, verified cache restore and private file hand-off. [Phase 3B post-merge CI](https://github.com/lloydsmart/ci-workflows/actions/runs/48519182696) · [Provisioning and review evidence](architecture/tool-catalogue.md) · [Process execution](architecture/process-execution.md)

Phase 3C.1 merged through PR #11 at `c4e8914dc276b42b8ea4070c0a80d6a640ee12ca`. Phase 3C.2a merged through PR #12 at `a6b39d9981bc724c8a65b2c6ea7ac00df7ce06c5`. The [host prerequisite results](architecture/execution-isolation-hosts.md#phase-3c2a-prerequisite-results) establish cgroup delegation on both intended hosts and record the hosted generic namespace failures. Phase 3C.2b.1 merged through PR #13 at `dbd04db5214dcd7e49bb826ad56389597d5ce30f`. Its hosted run established the runc attachment mismatch on the AWS kernel. Phase 3C.2b.2 completed the synthetic crun lifecycle through PR #19 at `4a60f9e6d56647f852c3764bf8776965e45e9b9b`. The owner-dispatched job demonstrated the dedicated service, independent cleanup, both refusals, verified helper and effective boundary, ancestor and child releases, format controls and preparation teardown. Bootstrap CI passed on that revision. PR #20 merged at `9402140637c0a5aa3feab9982e434cc8c9ddfe6c` and demonstrated native supervision, resource enforcement and in-service primary-owner recovery. PR #21 completed the hosted qualification at `731f40c28b99ababf5e24e5acd759856025ec267`. The owner accepted ADR-0011 and authorised the internal Phase 3C.3 backend. PR #22 completed Phase 3 for the demonstrated internal hosted profile. The probe passed and the gate blocked on the missing independent scanner. [PR #22 completion](architecture/internal-execution.md#pr-22-hosted-completion) [Internal backend](architecture/internal-execution.md) [PR #20 measurements](architecture/oci-supervision.md#pr-20-hosted-completion) · [Independent recovery qualification](architecture/oci-independent-recovery.md) [PR #19 job](https://github.com/lloydsmart/ci-workflows/actions/runs/48622145208/job/149423031961) · [Post-merge CI](https://github.com/lloydsmart/ci-workflows/actions/runs/48622141847) · [Supervision evidence](architecture/oci-supervision.md)

The owner accepted [PR #23 shfmt](architecture/shell-format.md#pr-23-hosted-completion) and [PR #24 snapshot scanning](architecture/gitleaks-snapshot.md#pr-24-hosted-completion), including the combined gate, empty-directory enumeration and independent retirement. Phase 4.2b produced [partial AWS results](architecture/gitleaks-history.md#pr-25-partial-hosted-evidence). PR #26 corrected evidence assertions. PR #27 completed [synthetic history and outgoing qualification on Azure](architecture/gitleaks-history.md#pr-27-hosted-completion). Remaining obligations transfer to the replacement backend. The owner authorised no further Python-specific qualification.

## Bootstrap and test the platform

Begin with conventional CI that can test the candidate engine independently. Exercise positive and negative cases, including project code without a grant, a missing comparison base and an invalid tested revision. Demonstrate that a missing result, cancelled job or unavailable required check cannot produce a green gate.

Once a signed release exists, pin a previously released workflow to validate this repository alongside tests of the candidate implementation and its distributed bundle. Keep those results distinguishable so a candidate change cannot validate itself solely by redefining its checks.

## Homelab adoption criteria

| Existing control | Evidence needed before replacement |
| --- | --- |
| Full-history secret scanning | Exercise a harmless test finding present only in earlier history. Verify that a path-filtered change or insufficient history cannot produce a clean full-history verdict. |
| Staged and pre-push scanning | Compare local results on partially staged content and on outgoing commits with the existing checks. Preserve both invocation points. |
| Scanner policy override restrictions | Exercise a candidate change that tries to weaken scanner configuration or exclusions. Show that the trusted restrictions still apply. |
| Secret-safe diagnostics | Use synthetic test values to verify that findings and failures remain useful without disclosing values in logs, summaries or artefacts. |
| Verified tool acquisition | Demonstrate provenance and integrity checks for fresh acquisition and cached tools, including rejection of an invalid tool. |
| Defensive Compose validation | Compare valid, invalid and unsafe configuration inputs. Account for referenced files and environment resolution. Validate without revealing expanded secrets, starting services or reaching live infrastructure. Docker documents separate options for interpolation and environment-file resolution. [Compose configuration reference](https://docs.docker.com/reference/cli/docker/compose/config/) |

## Consumer migration and rollback

1. Inventory the existing checks, triggers, supported targets and security controls. Note which release or deployment operations the repository will retain.
2. Introduce a pinned release alongside the existing pipeline. Compare results on representative changes, including changes that should fail and changes to shared inputs. Keep existing enforcement in place.
3. Record parity per capability and consumer revision. Move enforcement for a check only when the replacement preserves the required control. Keep any uncovered work on its existing path.
4. Keep each migration independently reversible. Retain the prior workflow or revision and its required-check settings so the consumer can restore its previous validation and enforcement without changing other consumers.

Dependabot configuration for consumer version updates stays in the consuming repository. GitHub reads it from the default branch under `.github/dependabot.yml` or `.github/dependabot.yaml`. Platform-managed validator updates follow the platform's manual review policy. [GitHub Dependabot configuration](https://docs.github.com/en/code-security/concepts/supply-chain-security/about-the-dependabot-yml-file) · [Distribution and dependency review](adr/0009-compatibility-distribution-licensing.md)

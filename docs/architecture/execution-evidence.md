# Execution evidence

The [selected evidence contract](selection-and-evidence.md#7-processing-and-independent-accounts) retains the existing generic evidence boundary, independently attributable scanner accounts and original-object consumption requirements. No successor reader is active.

Phase 2E defines internal v1 evidence for a single attempt. Its tests exercise the evaluator with synthetic reports and independent host observations. The production catalogue contains declarations only. [Evidence schema](../../src/core/results/evidence-schema.ts) · [Reconciliation](../../src/core/results/evidence.ts) · [Aggregate decision](../adr/0002-aggregate-result.md)

## Identities and producers

A ready validator task takes its `id` from the verified plan. Its `scopeId` is the canonical SHA-256 digest of `["execution-scope-v1", task.id, task.invocation.contract, partition.scope, partition.sources]`. The ordered source list includes each file the invocation must cover. The task ID already binds the partition to the complete plan, including the reviewed contract, effective settings, repository, snapshot, attempt, registry and platform commit. A scope observation must describe the actual invocation in its original context. Blindly echoing a scheduled ID cannot establish coverage. [Canonical identities](validation-planning.md#canonical-identities)

The coordinator supplies four separate collections for task deliveries, task host observations, scanner deliveries and scanner host observations. A delivery has exactly `{id, producer, report}`. A trusted receiver establishes the outer work ID and the identity of the actual producer independently of the report body. The host observation binds that work ID and scope to its assigned producer. The producer is a case-sensitive identifier of 1–128 ASCII letters, digits or characters from `_.:@/-`. Equal strings are useful only after the receiver and host have independently established what they identify. A shared job must attest the assignment and execution of each task it hosts. [Security model](../security.md)

## Worker and host records

| Field | Worker report | Independent host observation |
| --- | --- | --- |
| `version`, `id`, `scopeId` | Integer `1`, current work ID, current scope digest. | Same three fields. |
| `producer` | Supplied in the outer delivery. | Assigned producer for this work. |
| `completion` | `completed`, `tool-error` or `execution-error`. | Recorded separately under `execution`. |
| `contract` | `satisfied` or `violated` on completion, otherwise null. | Supplied by the validator integration. |
| `findings` | Complete array on completion, otherwise null. | Supplied by the validator integration. |
| `status` | Supplied by the host. | `success`, `failure`, `skipped` or `cancelled`. |
| `execution` | Supplied by the host. | `completed` means the assigned invocation on the identified scope finished reliably. `incomplete` records observed interruption or failure. `unobserved` means the host lacks execution evidence. |
| `coverage` | Mode-specific scanner record on completion. Null for ordinary tasks or execution errors. | Mode-specific scanner record for observed complete scanner execution. Null otherwise. |

Each column describes a separate schema. In particular, the worker payload contains exactly `version`, `id`, `scopeId`, `completion`, `contract`, `findings` and `coverage`. The host observation contains exactly `version`, `id`, `scopeId`, `producer`, `status`, `execution` and `coverage`. Worker-supplied policy, applicability and exclusion fields fail validation.

A normalised finding has exactly `{severity, source, line}`. Severity is `warning` or `error`. For an ordinary task, `source` is the zero-based ordinal of the file in the planned partition, or null for an invocation-wide finding. `line` is null or a one-based integer up to 2,147,483,647. A line needs an identified source. Scanner findings use null for both location fields. Findings sort by source and line with null first, then by severity with errors first. Repeated observations retain their multiplicity. These fields allow the aggregate to associate ordinary findings with planned files without accepting free-text diagnostics.

The partition supplies the effective threshold. A `warning` threshold rejects warnings and errors. An `error` threshold rejects errors and retains warnings for reporting. A violated validation contract independently yields `failed`, including with an empty findings array. An advisory task retains the same verdict and findings as an equivalent required task. Requiredness determines its effect on the gate. [Effective policy](configuration.md#schema-and-loading)

## Host reconciliation

The evaluator starts from each expected ready task and the independent scanner. It requires one matching delivery and one matching host observation for a reliable verdict. A duplicate or malformed record, wrong identity, unexpected work or incompatible producer adds a blocking evidence error even for advisory work. An authenticated report with missing host evidence leaves its producer assignment unverified.

| Host evidence | Report | Reconciled outcome |
| --- | --- | --- |
| Absent | Absent | `missing`. |
| Absent | Present | `missing` with an `unverified-producer` integrity error. |
| Skipped | Any | `missing`, reason `host-skipped`. A report or a host execution value other than `unobserved` adds a conflict. |
| Cancelled | Any | `cancelled`. A completed report or host execution marked `completed` adds a conflict. |
| Success or failure | Absent | `missing` on success, `error` on failure. |
| Success or failure | Tool or execution error | `error` with null contract and findings. Independently observed completion adds a conflict. |
| Success or failure, execution unobserved or incomplete | Completed | `error`, reason `unconfirmed-execution`. Observed incomplete execution contradicts the report and adds a conflict. |
| Success or failure, execution completed | Completed with inconsistent or insufficient scan coverage | `error`. Conflicting coverage adds an integrity error. |
| Success or failure, execution completed | Completed with violated contract or findings at threshold | `failed`. A negative validator verdict is compatible with a failing job. |
| Failure, execution completed | Apparent pass | `error` with a host conflict. |
| Success, execution completed | Satisfied contract, findings below threshold, complete coverage | `passed`. |

A missing, failed, errored or cancelled required task blocks. An advisory execution problem remains visible. An evidence-integrity error blocks the aggregate independently of every task's requiredness. [Reconciliation tests](../../tests/result-evidence.test.ts)

## Independent scanner

The coordinator identifies the repository, attempt, snapshot, platform and registry before planning. The existing `independent-scan-v1` expectation supplies the scanner work ID. The coordinator also supplies the SHA-256 identity of the trusted scanner policy. The base scanner `scopeId` is the canonical digest of `["scanner-scope-v1", scanner.id, mode, policyDigest]`. The [history experiment](gitleaks-history.md) requires `["scanner-history-scope-v1", scanner.id, mode, policyDigest, historyManifest]` with the verified inventory, traversal and operands bound by that last digest. The gate reconstructs the scope independently. A pre-push invocation requires this digest and includes every update, even deletions. Committed runs require `full-history`, staged runs require `staged`, and working-tree runs require `working-tree`. A local capture includes its mode and content digest. The scanner has a required `warning` threshold and its own producer and host evidence. An absent, invalid or failed plan still leaves a scanner outcome to reconcile. [Independent expectation](../../src/core/results/planning.ts)

For a completed scan, the report and host each supply `mode` and `policyDigest` matching the independently established values, plus all fields for that mode. Each flag records an observed condition.

| Coverage field | Required evidence |
| --- | --- |
| `allRefs` | The history scan included the complete set of repository refs required by the trusted scanner policy. A changed-path filter cannot supply this coverage. |
| `testedCommit` | The scan explicitly covered the candidate commit identified for this attempt, including a tested commit outside the other refs. |
| `completeHistory` | The required history was available through its ancestors and fully scanned. A shallow or interrupted traversal leaves this condition unmet. |
| `rootPatches` | The scan included the initial patches at the roots of the required history. |
| `completeSnapshot` | For staged or working-tree mode, the scan covered the entire identified capture under the trusted scanner policy. Each mode attests its own snapshot. |

`full-history` requires the first four flags. Each local mode requires `completeSnapshot`. Exact agreement and all applicable flags set to true are necessary for a reliable clean verdict. Machine results retain both validated coverage records so a reviewer can see which facts were absent or differed. Scanner failure with null findings, incomplete coverage and a completed scan with a finding have distinct outcomes. [Scanner and host tests](../../tests/result-evidence.test.ts)

## Limits and integration hand-off

Each collection accepts up to 2,048 rows. A completed report accepts up to 256 findings. Array length and dense own data entries are checked before traversal. Records admit only their specified enumerable own data fields on plain or null-prototype objects. Accessors, hidden fields, symbols, extra properties, unknown versions, unsupported values and out-of-range source or line numbers fail validation. Diagnostics contain fixed reason codes. Raw match values, native messages, environment data, stdout and stderr have no field. Exceeding a limit cannot establish a successful truncated result. Separate scanner collections allow the gate to retain its observed outcome even if ordinary evidence exceeds its limits.

Phase 3A reports a native exit or execution problem and the observed state of cleanup. Its result has no work ID, scope digest, producer, findings or coverage. Each TypeScript validator integration must apply the reviewed contract for the pinned tool, interpret the exit status and both output streams, verify the effective scope and native configuration controls, and construct a normalised worker report. For example, a non-zero exit may mean a validation finding or a tool failure. A zero exit after the tool skipped its inputs cannot establish required coverage. Phase 3B identifies the verified private tool files. The replacement backend must establish the runtime identity, protect the files through launch and enforce the reviewed execution boundaries. [Provisioning evidence](tool-provisioning.md#native-format-and-runtime-evidence) · [Process execution](process-execution.md) · [Execution authority](../adr/0001-execution-authority.md)

[Phase B](redevelopment-qualification.md#hosted-producer-authentication) must establish how Phase G hosted orchestration will authenticate the planner, actual delivery producer, assignment and host observation outside worker control, and supply a complete current-attempt set to the protected evaluator. A future transport must cap input bytes and structure before materialising plain data, reject duplicate object names and send host metadata separately from worker bytes. The trusted receiver supplies inert in-memory data. JavaScript from a worker, including an object with executable proxy traps, belongs outside the evaluator process. The [frozen synthetic evidence](internal-execution.md#pr-27-hosted-completion) cannot qualify this transport or the [workload and session proofs](../adr/0013-execution-sessions.md) for the replacement. [Hosted orchestration decision](../adr/0006-actions-orchestration.md)

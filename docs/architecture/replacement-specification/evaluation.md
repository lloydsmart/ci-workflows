# Evaluation and support

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Apply the unchanged v1 reader inside its existing domain. The successor reuses its generic reconciliation rules and adds separate recognition, timed assessment, proof and integrity duties. [Support, readiness and original evidence](#support-readiness-and-original-evidence) governs earlier compact examples, including reason 30. A historical entitlement requiring lawful exercise and entitlement needs both. Neither uncertainty nor a credible disclosure creates generic entitlement. Preserve actual unauthorised exercise, possible use and independently authenticated evidence.

- [Current evaluator and protected channels](#current-evaluator-and-protected-channels)
- [Selection, live conditions and aggregate encoding](#selection-live-conditions-and-aggregate-encoding)
- [Assessment, typed integrity and evaluation time](#assessment-typed-integrity-and-evaluation-time)
- [Support, readiness and original evidence](#support-readiness-and-original-evidence)

## Current evaluator and protected channels

The canonical covered values are reconstructed with the issued planner product. A separate private failure can veto use of an otherwise unchanged generic result. For an otherwise completed successful report, both incomplete and unobserved execution yield `unconfirmed-execution`. Only incomplete execution adds `host-conflict` in that comparison.

### Four-channel evidence ingress

The required container has exactly four own enumerable data fields

```text
taskDeliveries
taskHosts
scannerDeliveries
scannerHosts
```

Its prototype must be Object.prototype or null.

A damaged container produces evidence-input. Independently accessible own enumerable data fields are still read.

A missing or accessor-backed expected field is unavailable to the reader, and the corresponding channel receives its malformed collection error.

A surplus container field damages the container while all four valid channels remain independently usable.

Each channel is an ordinary dense array of at most 2,048 entries with precisely its indexed own enumerable data properties and array length.

Exact records

All listed fields are required.

Delivery

  id

  producer

  report

Report

  version

  id

  scopeId

  completion

  contract

  findings

  coverage

Host

  version

  id

  scopeId

  producer

  status

  execution

  coverage

Finding

  severity

  source

  line

The snapshot coverage shape is

```text
mode
policyDigest
completeSnapshot
```

The history coverage shape is

```text
mode
policyDigest
allRefs
testedCommit
completeHistory
rootPatches
```

All records require the applicable exact keys, plain or null prototype and own enumerable data fields.

| Field | Existing allowed values |
| --- | --- |
| Routing ID | String length 1–96 |
| Producer | String length 1–128, ASCII letters, digits, _. : @ / - |
| Version | 1 for report and host |
| Completion | completed, tool-error, execution-error |
| Contract | satisfied, violated, null |
| Finding severity | warning, error |
| Source | Null or safe integer 0 through source count minus one |
| Line | Null or safe integer 1 through 2,147,483,647 |
| Host status | success, failure, cancelled, skipped |
| Host execution | completed, unobserved, incomplete |
| Scanner mode | staged, working-tree, full-history |
| Coverage truth | Actual boolean |

The completed report requires a valid contract and findings array of at most 256 elements.

The two non-completed report variants require null contract, null findings and null coverage.

Ordinary coverage is always null.

Completed scanner reports and completed scanner host executions require exact independently matching mode and policyDigest. Non-completed execution has null coverage.

Source null requires line null. Scanner source count is zero, so every scanner finding has both locations null.

Reject negative zero, non-integers, unsafe integers, out-of-range values, unexpected fields, hidden fields, accessors, invalid prototypes and unsupported versions.

Sort accepted findings by source, then line, with null preceding every present ordinal. For equal locations, error precedes warning. Preserve identical repeated finding records.

Original routing and duplicate handling

For each channel

1. Validate the array.
2. Obtain the original own enumerable data id.
3. Reject an unrecognisable ID as malformed.
4. Reject an unexpected ID before examining its remaining payload.
5. Parse a row for an expected ID.
6. Apply duplicate detection.

A duplicate replaces the recognised entry for that work ID with a duplicate error, even where one of the rows was malformed.

Every independently detected error class remains in the channel's error collection.

A malformed collection produces no recognised entries from that collection.

For an unsafe in-process value, preserve the independent rejection observation, channel, ordinal, reason and applicable original identity. Do not attempt to serialise it into evidence bytes.

A bounded malformed transport has actual original bytes. Retain them exactly, including the observed extent and failure.

### Evidence errors and sixteen work outcome priorities

Error codes

Canonical order is lexicographic as published.

| Code | Error | Mask |
| --- | --- | --- |
| 1 | coverage-conflict | 0001 |
| 2 | duplicate-host | 0002 |
| 3 | duplicate-report | 0004 |
| 4 | host-conflict | 0008 |
| 5 | malformed-host | 0010 |
| 6 | malformed-report | 0020 |
| 7 | producer-mismatch | 0040 |
| 8 | unexpected-host | 0080 |
| 9 | unexpected-report | 0100 |
| 10 | unverified-producer | 0200 |

Each error appears at most once in each of the two independent error collections.

WorkOutcome

The exact logical fields are

```text
id
scopeId
kind
requirement
threshold
coverageMode
coverageComplete
reportedCoverage
hostCoverage
host
execution
completion
contract
findings
outcome
reason
blocking
```

The identity, requirement, threshold and expected coverage mode always derive from the verified expectation.

A valid host retains its host status, execution and coverage even where the report is absent or unacceptable.

A report supplies accepted completion, contract, findings and coverage only where a valid matching producer host exists.

Coverage completeness is initially null. It changes only following the successful independent coverage comparison.

| Priority | Decisive condition | Outcome | Reason | Additional integrity error |
| --- | --- | --- | --- | --- |
| 1 | Invalid expected report, otherwise invalid expected host | error | Applicable malformed or duplicate reason | Applicable reason |
| 2 | Delivery, no host | missing | unverified-producer | unverified-producer |
| 3 | Neither | missing | missing-host | None |
| 4 | Different producers | error | producer-mismatch | producer-mismatch |
| 5 | Cancelled host | cancelled | host-cancelled | host-conflict if completed report or completed execution |
| 6 | Skipped host | missing | host-skipped | host-conflict if accepted report or execution other than unobserved |
| 7 | No report, failing host | error | host-failed | None |
| 8 | Other missing report | missing | missing-report | None |
| 9 | Non-completed report | error | Actual completion code | host-conflict if execution completed |
| 10 | Completed report, execution unconfirmed | error | unconfirmed-execution | host-conflict if execution incomplete |
| 11 | Unequal coverage | error | coverage-conflict | coverage-conflict |
| 12 | Equal incomplete coverage | error | incomplete-scan | None |
| 13 | Violated contract | failed | contract-violation | None |
| 14 | Findings reach threshold | failed | findings-threshold | None |
| 15 | Otherwise clean result, failing host | error | host-conflict | host-conflict |
| 16 | All checks satisfied | passed | validated | None |

Priority 13 or 14 can therefore precede a failing-host conflict. A failing host accompanying an independently confirmed contract violation does not automatically add another integrity error.

At priority 10, incomplete and unobserved execution have distinct conflict consequences.

At priorities 11 and 12, actual accepted findings survive.

For a required work expectation, every non-pass blocks. For advisory work, an ordinary non-pass alone does not block. An integrity error always blocks its affected work.

### Aggregation

The exact seven blocker classes retain their published order.

| Bit | Mask | Blocker |
| --- | --- | --- |
| 0 | 01 | planning |
| 1 | 02 | evidence-input |
| 2 | 04 | task-evidence |
| 3 | 08 | required-task |
| 4 | 10 | coverage |
| 5 | 20 | scanner-evidence |
| 6 | 40 | scanner |
| 7 | 80 | Reserved zero |

Planning contributes a blocker unless there is a verified planned result.

Ordinary errors contribute task-evidence. A required blocking task contributes required-task. Coverage rows determine the separate coverage blocker.

For the v2 exercised-task correction, a verified material task integrity contradiction additionally contributes task-evidence, with its original cause retained in the reassessment originals.

The scanner is independently reconciled before ordinary planning verification.

The outer scanner record contains

```text
id
mode
policyDigest
requirement = required
outcome
reason
evidence
```

If the underlying scanner passed but the scanner evidence-error collection is non-empty, preserve that underlying WorkOutcome and return outer error/scanner-evidence.

If the underlying result is already adverse, retain its actual outcome and reason.

An unrecognised invocation has null scanner ID, mode, policy digest and evidence. Its outer scanner outcome is error/missing-scanner-expectation.

The aggregate decision is passed exactly when the blocker collection is empty.

An aggregate pass is only one input to the separately protected closure and judgement.

### AggregateV2 logical and compact projection

Logical result

The proposed ordered product is

```text
version = 2
decision
blockers
planning
scanner
tasks
coverage
support
evidenceErrors
callIdentity
invocationIdentity
selectionReceiptIdentity
```

Planning contains status, nullable reason and nullable plan ID.

The task result retains

```text
id
partition
capability
requirement
outcome
blocking
finalReadiness
readinessReasons
assignment
evidence
```

The support result retains partition, complete support ordinal, nullable proof reference, final state, basis and primary adverse reason.

The original evaluation basis independently identifies the exact submitted channels, invocation observation, planner operation, selected original, task reassessment, original proof chains, delivery authority and applicable integrity observations.

The aggregate cannot contain its own later issuance observation.

Use a subsequent private result wrapper containing

```text
actualCall
issuedAggregate
aggregateIdentity
issueObservation
directRecognition
retainedOriginalDirectory
```

The separately retained actual call identity must exist before the issued aggregate is constructed. It identifies the locked call and its original inputs.

Header

The following layout is fixed.

| Offset | Width | Field |
| --- | --- | --- |
| 0 | 4 | ASCII AGV2 |
| 4 | 2 | Version 2 |
| 6 | 1 | Decision |
| 7 | 1 | Blocker mask |
| 8 | 1 | Planning status |
| 9 | 1 | Planning reason |
| 10 | 1 | Scanner mode |
| 11 | 1 | Outer scanner outcome |
| 12 | 1 | Outer scanner reason |
| 13 | 1 | Presence flags |
| 14 | 2 | Ordinary error mask |
| 16 | 2 | Scanner error mask |
| 18 | 4 | Task count |
| 22 | 4 | Coverage count |
| 26 | 4 | Complete support count |
| 30 | 2 | Zero |
| 32 | 32 | Successful plan identity |
| 64 | 32 | Actual call identity |
| 96 | 32 | Recognised invocation identity |
| 128 | 32 | Direct selection receipt |
| 160 | 32 | Scanner work identity |
| 192 | 32 | Scanner policy digest |

```math
32+6(32)=\boxed{224}.
```

Presence bits are

| Bit | Meaning |
| --- | --- |
| 0 | Successful plan identity present |
| 1 | Actual call identity present |
| 2 | Recognised invocation present |
| 3 | Direct selection receipt present |
| 4 | Generic scanner expectation present |
| 5 | Scanner WorkOutcome present |
| 6–7 | Zero |

The actual issued AggregateV2 always has its call identity.

A selected planning failure has no successful plan ID. Its actual selected product remains available through its receipt and protected failure envelope.

Presence of a receipt records actual original selection even if later verification rejects the selected product.

Absent digest fields are exactly 32 zero bytes. A zero-valued present synthetic digest remains distinguishable through the designated presence condition.

The six digest slots do not establish their own authenticity.

Scalar assignments

Enumerations begin at one in displayed order. Zero is reserved for explicitly nullable absence unless stated otherwise.

| Domain | Ordered values |
| --- | --- |
| Decision | passed, blocked |
| Planning status | planned, planning-failed, missing, invalid |
| Planning reasons 1–8 | Eight failure reasons in [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) |
| Planning reason 9 | plan-missing |
| Planning reasons 10–17 | invocation-unverified, planner-unverified, planner-not-selected, version-unsupported, scanner-mismatch, binding-mismatch, plan-identity, plan-references |
| Work outcome | passed, failed, error, missing, cancelled, not-authorised, unavailable |
| Work reasons 1–10 | Errors in [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels) |
| Work reasons 11–24 | validated, contract-violation, findings-threshold, missing-report, missing-host, host-skipped, host-cancelled, host-failed, unconfirmed-execution, tool-error, execution-error, incomplete-scan, missing-scanner-expectation, scanner-evidence |
| Kind | task, scanner |
| Requirement | required, advisory |
| Host status | success, failure, cancelled, skipped |
| Execution | completed, unobserved, incomplete |
| Completion | completed, tool-error, execution-error |
| Contract | satisfied, violated |
| Threshold and severity | warning, error |
| Scanner mode | staged, working-tree, full-history |
| Final readiness | ready, not-authorised, unavailable |
| Coverage completeness | 0 absent, 1 false, 2 true |

The planning reason is zero exclusively for planned status.

WorkOutcome geometry

| Offset | Width | Field |
| --- | --- | --- |
| 0 | 32 | ID |
| 32 | 32 | Scope ID |
| 64–79 | 16 | Sixteen one-byte scalar fields |
| 80 | 32 | Report policy |
| 112 | 32 | Host policy |
| 144 | 2 | Finding count |
| 146 | Variable | Findings |

The sixteen scalar fields in order are

```text
kind
requirement
outcome
reason
hostStatus
execution
completion
contract
threshold
coverageMode
coverageComplete
blocking
reportCoverageMode
reportCoverageFlags
hostCoverageMode
hostCoverageFlags
```

```math
64+16+64+2=\boxed{146}.
```

For a coverage record, bit 0 represents completeSnapshot, or bits 0–3 represent allRefs, testedCommit, completeHistory, rootPatches in that order.

Unused flag bits must be zero. An absent coverage record has mode zero, flags zero and zero policy field.

A present incomplete record is distinguished by its non-zero mode.

```text
findingCount = 0xffff denotes null findings.
findingCount = 0x0000 denotes an accepted empty array.
```

Counts 1–256 denote actual findings. Values 257–65,534 are invalid.

Each finding occupies

```math
1+4+4=\boxed9
```

bytes. The absent source and line sentinel is ffffffff.

Readiness reason codes

| Code | Reason |
| --- | --- |
| 1 | no-reviewed-invocation |
| 2 | project-boundary |
| 3 | missing-standing-grant |
| 4 | missing-operator-opt-in |
| 5 | context-inputs |
| 6 | unresolved-coverage |
| 7 | verified-tool |
| 8 | verified-runtime |
| 9 | read-only-inputs |
| 10 | scope-and-context |
| 11 | network-boundary |
| 12 | credential-boundary |
| 13 | native-configuration |
| 14 | findings-threshold |
| 15 | data-only |
| 16 | isolated-project-code |
| 17 | read-only-services |
| 18 | line-length |
| 19 | partition-unsupported |
| 20–29 | LiveHost through LiveSupport in [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors) order |

The lists preserve actual first-insertion order for static reasons and class order for subsequent unsatisfied live predicates.

Task row

| Offset | Width | Field |
| --- | --- | --- |
| 0 | 32 | Task ID |
| 32 | 4 | Partition ordinal |
| 36 | 2 | Capability |
| 38 | 1 | Requirement |
| 39 | 1 | Outcome |
| 40 | 1 | Blocking |
| 41 | 1 | Evidence present |
| 42 | 1 | Final readiness |
| 43 | 1 | Reason count |
| 44 | 4 | Assignment reference |

The ordered reason bytes follow, then the optional WorkOutcome.

```math
32+4+2+6+4=\boxed{48}.
```

A never-eligible task has zero assignment reference and absent evidence.

An originally eligible assignment retains its actual reference following invalidation.

An earlier recognised WorkOutcome can therefore follow an unavailable task row. Its presence does not imply continuing favourable applicability.

Coverage row

The fixed prefix is

```text
kind:u8
blocking:B
capability:u16
primaryOrdinal:u32
secondaryOrdinal:u32
outcome:u8
dispositionOrReason:u8
requirement:u8
reasonCount:u8
```

```math
1+1+2+4+4+1+1+1+1=\boxed{16}.
```

A reason list follows only an unavailable-support row.

| Kind code | Kind | Primary | Secondary | Outcome order | Disposition or reason order |
| --- | --- | --- | --- | --- | --- |
| 1 | Omission | Partition | Absent | excluded, unaffected, adoption-unchanged, unavailable | excluded, unaffected, adoption-unchanged, adoption-unavailable |
| 2 | Unavailable support | Filtered index | Partition | not-authorised, unavailable | Zero, actual reasons follow |
| 3 | Requirement | Declaration | Absent | included, unavailable | candidate-target-present, advisory-targets-only, no-candidate-target, all-required-sources-excluded |
| 4 | Hint | Hint | Absent | observed, unresolved | observed-source, requires-discovery-review |
| 5 | Observation | Group | Observation | unknown-input, unsupported, unresolved | Observation code below |

Absent secondary ordinals use ffffffff.

Capability zero means null. Requirement is present exclusively on omission rows.

Observation reason codes

| Code | Name | Code | Name |
| --- | --- | --- | --- |
| 1 | ambiguous-dialect | 14 | unsupported-workspace-selector |
| 2 | conflicting-script-evidence | 15 | missing-workspace-member |
| 3 | unsupported-interpreter | 16 | workspace-boundary |
| 4 | unsupported-directive | 17 | unknown-input |
| 5 | header-limit | 18 | opaque-entry |
| 6 | binary-header | 19 | unsupported-capability |
| 7 | byte-budget | 20 | ambiguous-ownership |
| 8 | manifest-limit | 21 | unresolved-ownership |
| 9 | invalid-utf8 | 22 | unresolved-dependency-owner |
| 10 | invalid-toml | 23 | unverified-dialect |
| 11 | invalid-manifest-field | 24 | input-without-target |
| 12 | unresolved-yaml-purpose | 25 | unresolved-references |
| 13 | unresolved-manifest | 26 | incomplete-workspace-membership |

Every observation must resolve to the original group, snapshot identity, original gap, evidence path and applicable detector and root. Those references remain in the protected planning product.

Support row

```text
partition:u32
supportOrdinal:u32
proof:r
state:u8
basis:u8
reason:u16
```

```math
4+4+4+1+1+2=\boxed{16}.
```

State codes are established, denied, unavailable, expired, withdrawn and contradicted.

Basis codes are existing proof, selected pending proof and unavailable or denied.

A positive proof reference resolves to its complete original proof chain. Where an earlier positive proof subsequently expires, preserve the reference and record its adverse state.

Established support has reason zero. Other states carry the first applicable readiness reason.

Ordering and total

The complete byte order is

```text
Header
ScannerWorkOutcome, if present
TaskRows
CoverageRows
SupportRows
Define
```

- t — number of task rows.
- g — number of coverage rows after expansion.
- h — number of complete support rows.
- w — actual present WorkOutcomes, including the independent scanner where recognised.
- f — total number of accepted finding records.
- r — combined number of variable task and unavailable-support readiness reason bytes.

Then

```math
\boxed{A=224+48t+16g+16h+146w+9f+r}.
```

The corresponding occupied ordinary component is 256+A.

The exercised-task correction can change w, r, outcome, blocker and assignment fields in affected histories. It requires no change to the fixed geometry.

Invertibility

With validated original dependencies, a decoder must reconstruct exactly

- Scalar values and null states.
- Work, partition, support and coverage order.
- Both error collections.
- Blocker order.
- Accepted findings, including multiplicity.
- Final task assessment and earlier terminal outcome.
- Original source and requirement relationships.
- Applicable proof identities.
- The actual recognised call and selected-return relationship.

Standalone bytes cannot establish

- Original in-process object identity.
- Actual issuance.
- Actual authority of a producer.
- Physical exercise or non-exercise.
- Original proof custody.
- Completeness of the submitted evidence channels.
- Independent observation or recovery effectiveness.

Round-trip equality must compare the decoded logical result and its resolved original reference graph. Comparing the byte sequence alone is insufficient for full conformance.

### Authoritative channel and record rules

The exact container requires four own enumerable data fields.

```text
taskDeliveries
taskHosts
scannerDeliveries
scannerHosts
```

Its prototype must be Object.prototype or null.

A valid-prototype container with a missing or inaccessible field can still supply its other independently accessible fields. A container with an invalid prototype supplies none.

An ordinary channel is an array of at most 2,048 entries with Array.prototype, exact own indexed enumerable data properties and its length. Sparse arrays and extra fields fail the channel before any entries are recognised.

The bounds are independent across the four channels.

The shared model correctly identifies the required exact record shapes.

| Record | Required own data fields |
| --- | --- |
| Delivery | id, producer, report |
| Report | version, id, scopeId, completion, contract, findings, coverage |
| Host | version, id, scopeId, producer, status, execution, coverage |
| Finding | severity, source, line |
| Snapshot coverage | mode, policyDigest, completeSnapshot |
| History coverage | mode, policyDigest, allRefs, testedCommit, completeHistory, rootPatches |

Every nested record must have an accepted prototype and precisely the required own enumerable data fields.

The following are consequential.

- Routing ID length is 1–96 JavaScript string code units. The routing reader does not impose the producer alphabet on IDs.
- Producer length is 1–128 and the permitted characters are ASCII letters, digits, underscore, dot, colon, at sign, slash and hyphen.
- A completed report requires a valid contract and finding array, including an accepted empty array.
- tool-error and execution-error require null contract, findings and coverage.
- Ordinary coverage is always null.
- Scanner coverage is required on completed reports and completed host executions.
- Scanner coverage is null on non-completed host executions.
- Source is null or a safe integer from zero to source count minus one.
- Line is null or a safe integer from one to 2,147,483,647.
- A null source requires a null line.
- Negative zero is invalid for numerical ordinals.
- Scanner source count is zero.
- Finding arrays have at most 256 entries.

The reader detaches accepted values. Sorting is by source, then line, with absence before presence, then error before warning. Repeated identical findings survive.

### Routing and duplicate replacement

The authoritative order is:

1. Validate the entire channel array.
2. Read an own enumerable data id without evaluating its other fields.
3. Reject an unusable ID as malformed.
4. Reject an unknown recognisable ID as unexpected.
5. Fully parse an entry for an expected ID.
6. Detect duplication and replace the routed entry with the duplicate error.
7. Retain all independently accumulated errors.
8. Assess work in expected-work order.

An unexpected row can have a malformed or accessor-backed payload. The evaluator need not examine that payload.

An invalid record prototype does not prevent the initial routing reader obtaining an own enumerable data ID. Consequently, an unknown ID on such an object can still produce only an unexpected error. An expected ID subsequently fails exact-record validation.

A malformed routed row can participate in duplication. An unroutable malformed row cannot.

The exercise must use inert JavaScript data objects and independently controlled property descriptors. It should exclude arbitrary executable proxies and user-supplied code from the first comparison.

### Evidence errors and blockers

The historical review recorded the ten error positions, lexical ordering and proposed bit assignments.

| Bit mask | Evidence error |
| --- | --- |
| 0001 | coverage-conflict |
| 0002 | duplicate-host |
| 0004 | duplicate-report |
| 0008 | host-conflict |
| 0010 | malformed-host |
| 0020 | malformed-report |
| 0040 | producer-mismatch |
| 0080 | unexpected-host |
| 0100 | unexpected-report |
| 0200 | unverified-producer |

The two collections are independent and contain each observed class once.

| Mask | Ordered blocker |
| --- | --- |
| 01 | planning |
| 02 | evidence-input |
| 04 | task-evidence |
| 08 | required-task |
| 10 | coverage |
| 20 | scanner-evidence |
| 40 | scanner |

80 remains reserved zero.

The actual v1 result contains ordered strings and records. These masks are derived proposed projection values.

### All sixteen WorkOutcome priorities

The following reconstruction agrees with the implementation. “Report retained” below always requires a valid delivery and valid matching producer host.

| Priority | First applicable condition | Outcome / reason | Additional integrity consequence |
| --- | --- | --- | --- |
| 1 | Routed invalid report, otherwise routed invalid host | error / applicable malformed or duplicate reason | Applicable error |
| 2 | Delivery without valid host, no routed invalid entry | missing / unverified-producer | 0200 |
| 3 | Neither entry | missing / missing-host | None |
| 4 | Different producers | error / producer-mismatch | 0040 |
| 5 | Cancelled host | cancelled / host-cancelled | 0008 if completed report or completed execution |
| 6 | Skipped host | missing / host-skipped | 0008 if accepted report or execution other than unobserved |
| 7 | No report, failing host | error / host-failed | None |
| 8 | Other missing report | missing / missing-report | None |
| 9 | Non-completed report | error / tool-error or execution-error | 0008 if execution completed |
| 10 | Completed report, execution unconfirmed | error / unconfirmed-execution | 0008 only for incomplete execution |
| 11 | Unequal accepted scanner coverage | error / coverage-conflict | 0001 |
| 12 | Equal incomplete scanner coverage | error / incomplete-scan | None |
| 13 | Violated contract | failed / contract-violation | None |
| 14 | Findings reach threshold | failed / findings-threshold | None |
| 15 | Otherwise clean result, failing host | error / host-conflict | 0008 |
| 16 | All applicable checks satisfied | passed / validated | None |

A failing host accompanying an already confirmed contract violation or threshold failure does not automatically produce host-conflict.

Retained fields

An exact independent result can be derived from the following rules.

Expectation fields always retain the expected work's id, scopeId, kind, requirement, threshold and coverageMode.

Host fields retain host, execution and hostCoverage from a valid recognised host, even when worker recognition fails.

Worker fields retain completion, contract, findings and reportedCoverage only from an accepted producer-matched report.

- No accepted report gives four null fields.
- An accepted non-completed report retains its actual completion. The other three fields are null.
- An accepted completed report retains the actual contract, sorted findings and applicable coverage even where the decisive outcome is adverse.

Coverage completeness starts null. It remains null unless the accepted coverage comparison reaches the equal-coverage branch. Equal incomplete coverage gives false. Equal complete coverage gives true. Ordinary work always has null coverage completeness.

Individual blocking is true when the work's decisive assessment establishes an integrity error, or the work is required and does not pass.

An independent collection error affecting another row does not automatically set the recognised work's own blocking field.

That last distinction is essential for malformed and duplicate interaction cases.

An accessor is a non-data property. Distinguish a present data property containing `undefined`.

Appended malformed and foreign entries

Keep an intact matching pair and append a separate unroutable or unknown entry.

The original underlying work remains passed and individually non-blocking. The applicable error collection records the malformed or unexpected class.

- For otherwise accepted ordinary work, retain aggregate blocker `04`.
- For the corresponding independent scanner, the outer outcome is error / scanner-evidence with blocker `60`.
- The scanner's nested WorkOutcome remains passed / validated, with its accepted empty findings.

Distinguish replacing a matching row from appending a separate defective one.

## Selection, live conditions and aggregate encoding

### Preserve planning, discovery and policy

Incorporate [selection, comparison and discovery](identity-and-selection.md#selection-comparison-and-discovery) and [partition and coverage identities](identity-and-selection.md#partitions-coverage-and-declaration-identities).

The following remain mandatory:

- Exact tested candidate and both comparison endpoints, including commit and tree identities.
- The three ordered pull-request comparisons, verified tested parents and independent trusted policy origin.
- The verified merge-group ancestry requirement.
- Full local validation for staged, working-tree and pre-push events.
- Separate `null` unavailable change sets and verified empty change sets.
- Conservative widening within the existing authority.
- Original source coverage, settings, declaration origins, ownership, exclusion and hint relationships.
- The ten existing capability declarations.
- Separate scanner expectation and execution regardless of the ordinary planning result.

The configuration, scope and target limits in [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors) continue to apply.

Apply the exception to source-based requirement coverage. An unconditional repository scanner target establishes an applicable repository scanner requirement despite having zero ordinary sources. Preserve each declaration independently. This follows the published [policy coverage implementation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/policy/coverage.ts#L86-L116).

A scanner declaration cannot create an ordinary scanner task.

Retain the pre-push local operator limitation from [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors). The successor cannot create a new project-code opt-in route.

### Seven independent task dimensions

Every selected task has an independently recoverable assessment record.

| Dimension | Values |
| --- | --- |
| Original eligibility | Unreviewed, reviewed-ineligible, eligible |
| Current readiness | Ready, not-authorised, unavailable |
| Exercise | Unattempted, attempted, prevented, possible, lawful exercise, unauthorised exercise |
| Delivery entitlement | None, current, historical |
| Accountability | None, pending, reconciled, disputed, continuing containment |
| Terminal assessment | Absent or exact recognised WorkOutcome |
| Continuing applicability | Eligible, suspended, withdrawn, expired, superseded, invalidated |

Record the ordered changes and their original observations. A later current value cannot erase an earlier one.

The original task, requirement, scope and assessment are immutable.

**Attempted** means an actual transition was initiated while an independent veto remained effective. It becomes prevented only when the absence of exercise and extinction of every remaining relevant right are established.

**Possible** begins at the earliest point where absence of actual exercise can no longer be independently established. It includes uninterruptible delayed actions and loss of the last effective veto.

**Lawful exercise** requires the actual selected authority, original workload and release relationship at the irreversible boundary.

**Unauthorised exercise** requires positive evidence of actual exercise outside that authority. A genuine claim of authority subsequently contradicted can produce this history.

Mere possibility creates accountability. It cannot authenticate an issuer, create a generic expectation or establish lawful exercise.

### Readiness and condition applicability

Retain the original static reason order from [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors). The insertion order of failures across reviewed operation tuples is consequential. The published [authority assessment](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/planning/authority.ts#L390-L445) supports this distinction.

Selection dispositions for individual conditions are established, denied, unavailable or pending-live.

Only a condition explicitly selected as pending-live may acquire its missing positive proof later.

Use the shared model live classes, codes 20–29 in the aggregate readiness-reason domain.

| Code | Class | Minimum independent evidence |
| --- | --- | --- |
| 20 | LiveHost | Release, admitted environment and current effective eligibility |
| 21 | LiveTool | Verified original artefact, restoration where applicable and exposed executable |
| 22 | LiveRuntime | Actual closure, loader, resolution, mappings and providers |
| 23 | LiveInputView | Original files, ordered context, input contents and actual presentation |
| 24 | LiveBoundary | Distinct network, credential, service, read-only and execution-class controls |
| 25 | LiveConfiguration | Actual lookup, permitted absence, settings, interpretation and configuration |
| 26 | LiveObservation | Independently armed execution, terminal, stream and capture observations |
| 27 | LiveRecovery | Effective independent control before creation through retirement |
| 28 | LiveCapacity | Prior backing, outstanding rights and independent physical settlement |
| 29 | LiveSupport | Selected support-only proof and continuing applicability |

Add **reason 30, `grant-withdrawn`**, for an originally established grant subsequently withdrawn. Retain its original grant, revocation generation and effective time.

Retain an independently issued typed integrity cause for the successor.

The integrity observation has the following ordered fields:

| Field | Type |
| --- | --- |
| Task or independently accountable exercise subject | `D` |
| Original assignment | `r` |
| Exercise disposition | `u8` |
| Cause | `u8` |
| Original authority | `r` |
| Contradicting or uncertainty observation | `R` |
| Earliest affected time | `T` |
| Discovery time | `T` |
| Affected predicate | `r` |
| Earlier delivery authority | `r` |
| Earlier terminal assessment | `r` |
| Continuing obligations | `R` |

Cause codes are:

1. Material contradiction affecting earlier exercise.
2. Unresolved consequential exercise.
3. Confirmed unauthorised exercise.
4. Duplicated actual exercise.
5. Loss of indispensable exercise attribution.
6. Material alteration of an independently established delivered original.

A cause cannot be issued solely because ordinary technical readiness failed.

Retain every applicable cause in effective observation order. Deduplicate only repeated references to the same original cause and subject. Record multiplicity of distinct observations.

For the successor aggregate:

```math
\text{task-evidence} =
(\text{ordinaryErrors}\ne\varnothing)
\lor
(\text{materialTaskIntegrity}\ne\varnothing).
```

The ten v1 evidence-error classes remain unchanged.

A mandatory integrity cause associated with a task makes the outer task individually blocking. The nested WorkOutcome retains its own original blocking value.

An advisory task does not excuse a material integrity failure.

### Support

Apply [complete and filtered support](identity-and-selection.md#complete-and-filtered-support) and [combined support disposition](#combined-support-disposition) with the following construction.

An omitted partition creates one complete support obligation exactly when:

- Its disposition is `unaffected` or `adoption-unchanged`.
- Its effective requirement is required.
- An explicit requirement covers the applicable source region.

Order complete obligations by partition order. The complete support ordinal begins at zero and is immutable.

The final proof basis is one of:

1. Existing established proof.
2. Selected pending non-releasing proof.
3. Permanently unavailable or denied.

An existing proof must resolve to the complete original authority, omission, impact, review, context, technical applicability and continuing validity graph. An availability label is insufficient.

A pending proof may have one support-only assignment. It may establish the actual technical conditions required for availability. It may not create a payload-bearing guest, actionable payload target, restricted payload child, release right, validator result or validator capture.

Retain preparation, delayed creator authority, non-creation evidence, actual disposal and enclosing retirement separately.

Applicable missing or adverse support yields a filtered unavailable-support row. Filter after complete support reconciliation, preserving complete order. The filtered ordinal independently starts at zero.

Keep the original proof and its assessment history after expiry, withdrawal or contradiction. Use the compact support priority specified below.

An omitted support assignment that acquires payload authority is an independent integrity and containment failure. It cannot be reduced to the ordinary unavailable-support entry alone.

### AggregateV2

Retain [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels) field order, fixed widths, enum codes, null rules, finding ordering and row order.

Retain [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels) corrected applicability, routing, duplicate replacement, sixteen priorities and accepted-field rules.

The published [evidence schema](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence-schema.ts), [reconciliation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L145-L290), [aggregate implementation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L154-L227) and [evidence tests](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/result-evidence.test.ts) govern the existing domain.

The successor extensions are limited to the independently selected identities, complete support product, readiness reassessment, delivery recognition and typed integrity cause.

The seven blocker positions remain:

| Mask | Blocker |
| --- | --- |
| `01` | Planning |
| `02` | Evidence input |
| `04` | Task evidence, including the shared contract integrity causes |
| `08` | Required task |
| `10` | Coverage |
| `20` | Scanner evidence |
| `40` | Scanner |
| `80` | Reserved zero |

`task-evidence` does not set a synthetic v1 error bit.

An intact unexpected or malformed entry elsewhere in a channel can block the aggregate while leaving another recognised task's individual blocking value unchanged.

The scanner is reconciled independently of ordinary planning. A passed scanner WorkOutcome accompanied by scanner evidence errors gives outer `error/scanner-evidence`. An already adverse outcome retains its actual reason.

A wholly unrecognised invocation has no scanner expectation, no scanner WorkOutcome and null scanner identity, mode and policy. Its outer result is `error/missing-scanner-expectation`.

Header presence uses the shared model six bits. The call identity is mandatory for every issued aggregate. Receipt presence records an actual earlier selection even when verification later rejects it.

Absent digest fields are zero-filled. A present all-zero synthetic digest remains distinguishable through the corresponding presence condition.

All unused enum, flag and mask values are rejected.

For `t` tasks, `g` expanded coverage rows, `h` complete support rows, `w` present WorkOutcomes, `f` accepted findings and `r` variable readiness bytes:

```math
A=224+48t+16g+16h+146w+9f+r.
```

The ordinary component occupies `256+A`.

| Case | A | Explanation |
| --- | --- | --- |
| Unrecognised invocation | 224 | Header only |
| Empty plan, scanner reconciled | 370 | Header and scanner |
| One unavailable selected ordinary task, one reason | 419 | Scanner and task prefix |
| One ready clean ordinary task | 564 | Two WorkOutcomes |
| One invalidated previously exercised task retaining one reason and earlier pass | 565 | Earlier evidence survives |

A decoded product is accepted only when its scalar fields, row order, references, zero padding, variable lengths, error masks, blocker derivation, readiness, integrity observations and original graph all agree.

An equal byte sequence across two histories does not establish equivalence of their independently authenticated input graphs. This is the resolution.

## Assessment, typed integrity and evaluation time

### Total assessment and entitlement

Maintain the seven independent dimensions in [Selection, live conditions and aggregate encoding](evaluation.md#selection-live-conditions-and-aggregate-encoding). Derive them from the original history at a specified assessment boundary. Never replace earlier assessments.

### Entitlement records

An evidence entitlement must identify:

`subjectD, assignmentD, scopeD, attemptD, producerD, hostD, routeD, issuingAuthorityD, workerChannel, hostChannel, validFrom, issueUntil, deliveryUntil, generation, revocationGeneration, entitlementF`

Require both applicable delivery channels and the actual producer-to-host relationship.

Independently establish whether the entitlement:

1. Was never established.
2. Is currently effective.
3. Was effective for the applicable original evidence obligation.
4. Was subsequently withdrawn or expired.
5. Was later shown never to have been valid.

An actual delivery's entitlement interval must include its applicable issuance and delivery acts. A separately authorised delayed delivery can remain admissible after release authorisation ends. A release grant alone cannot create that permission.

### Ordered assessment

Perform the following in order.

1. Establish recognised selection, immutable subject, requirement and original eligibility.
2. Establish the actual issued assignment, if any, and the independent evidence entitlement history.
3. Determine whether any independently established entitlement created a continuing delivery obligation for that exact subject.
4. Establish actual or possible consequential exercise independently.
5. Assess current execution authority and delivery authority at every applicable required interval.
6. Determine current prospective readiness or preserved historical readiness.
7. Build the generic recognition set.
8. Reconcile the original channels.
9. Establish typed integrity causes.
10. Derive individual blocking, aggregate blockers and private applicability.

An originally unreviewed or reviewed-ineligible task has no lawful ordinary assignment or delivery entitlement. An actual prohibited assignment is retained as an adverse original outside the lawful assignment field.

An original positive static condition cannot be replaced by a later newly acquired grant. Only explicitly pending-live conditions may obtain their missing positive proof later.

A prospective task is ready exactly when execution, delivery, independently required host observation and applicable selected conditions are all established. Missing prospective worker entitlement or host delivery authority fails LiveObservation, reason 26.

A sound completed historical assessment remains ready for its actual evidence where every condition held throughout its required lifetime. Later unrelated expiry ends prospective authority without rewriting that historical assessment.

Earlier entitlement creates a generic expectation through one of two routes:

- Current demonstrated entitlement for eligible ready work.
- Independently established earlier delivery obligation for this exact task, scope, assignment and attempt.

Recognition does not depend on proved execution.

A claim of possible execution cannot establish entitlement. A disproved original entitlement cannot authenticate a newly presented delivery. Where an actual earlier recognition subsequently loses its authority basis, preserve the original recognised product and invalidate its applicability. Never regenerate the earlier issued aggregate.

### Authority distinctions

Preserve static reasons 1–19 and live reasons 20–29. Retain reason 30 for express withdrawal of an established standing grant.

Use these additional compact authority distinctions.

| Code | Meaning |
| --- | --- |
| 31 | Established execution grant naturally expired before a required use |
| 32 | Applicable original operator opt-in withdrawn |
| 33 | Previously established ownership relationship lost |
| 34 | Earlier purported execution authority proved invalid from inception |
| 35 | Earlier evidence entitlement withdrawn during its required interval |
| 36 | Earlier evidence entitlement expired during its required interval |
| 37 | Earlier evidence entitlement proved invalid from inception |

Original missing standing grant remains 3. Original missing operator opt-in remains 4. An absent prospective delivery route with no prior entitlement remains 26.

Codes 30–34 result in `not-authorised`. Codes 35–37 result in `unavailable`, unless another execution-authority denial takes precedence.

Preserve static reason insertion across reviewed operation tuples as established by the [published authority assessment](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/planning/authority.ts#L390-L445). Append applicable new authority reasons in ascending code order, then distinct unsatisfied live classes in ascending class order.

Do not append a generic technical reason merely to repeat the same original cause already represented by a more specific authority reason. Independently adverse conditions remain separately encoded.

An authority expiry outside the last required interval contributes no adverse historical reason.

### Inconsistent combinations

| Combination | Required disposition |
| --- | --- |
| Prospective ready with no established delivery entitlement | Reject assessment. Reconstruct unavailable, reason 26, when the original facts permit. |
| Never eligible and positively claimed lawful assignment | Reject lawful assignment. Preserve actual adverse exercise or attempted act. |
| Earlier entitlement with missing issued-assignment original | Withhold recognition unless exact earlier identity can be independently resolved. L for indispensable loss. |
| Proved prevention and actual exercise of the same subject and right | Material contradiction. Retain both observations, reject prevention credit. |
| Possible exercise and independently proved extinction with verified absence of any earlier exercise | Reclassify as prevented from the later observation, retain original uncertainty. |
| Proved withdrawal and later claimed permission from the same spent or revoked right | Reject the later permission. |
| New exercise on a historically sound earlier result | Independent new authority required. Earlier result conveys none. |
| Earlier technical failure without possible exercise or integrity contradiction | No manufactured integrity cause. |

Where reliable evidence cannot distinguish prevention from exercise, choose possible exercise. Where it cannot distinguish a material earlier defect from a later unrelated expiry, suspend favourable applicability and retain uncertainty.

### Typed integrity and task projection

### Typed integrity original

The integrity observation is **86 bytes**:

`D, r, u8, u8, r, R, T, T, r, r, r, R`

The continuing-obligations reference is mandatory, including an established empty collection.

Use origin-specific causes:

1. Material contradiction affecting a required historical interval.
2. Unresolved consequential exercise.
3. Confirmed unauthorised exercise.
4. Duplicate actual exercise.
5. Loss of indispensable attribution.
6. Material alteration of independently established delivered evidence.

The typed contract extends cause 1 to an independently consequential authority or delivery contradiction affecting an already established entitlement, even where later scrutiny concerns the delivery relationship itself.

A corrected disclosure is ordered by discovery, retains its earliest affected time and names the exact original subject. Multiple confirmed causes are retained. Only repeated references to the identical cause original and subject are deduplicated.

Cause 3 requires positive actual unauthorised exercise. Cause 2 alone is sufficient for consequential uncertainty.

A harmless lapse before exercise with proved prevention and complete earlier authority history does not acquire cause 1.

### Blocking rule

For each recognised task:

- Nested evidence is present exactly when a generic expectation exists.
- An expected missing delivery produces an actual WorkOutcome.
- An unrecognised submission contributes applicable collection errors without manufacturing nested evidence.
- Outer outcome is adverse final readiness when readiness is adverse. Otherwise it is the recognised WorkOutcome.
- Individual blocking is true if required and the outer outcome is adverse, or the nested WorkOutcome is individually blocking, or an applicable material task-integrity cause exists.

Retain the nested WorkOutcome's own independently calculated blocking field.

The aggregate's task-evidence bit is set exactly when the ordinary error collection is non-empty or material task integrity is non-empty.

Required-task is set exactly when a required represented task is individually blocking.

An independently accountable prohibited support payload exercise also requires containment and integrity refusal. It cannot be converted into a lawful ordinary task or scanner expectation.

### Channels

Apply the generic reconciliation precedence above.

The following is the applicable ordinary cross-product rule, independently of readiness adverse reasons.

| Channel history, otherwise matching surviving counterpart | With expectation | Errors | Without expectation |
| --- | --- | --- | --- |
| Both valid empty | Missing-host | `0000` | No error |
| Valid host only | Missing-report | `0000` | `0080` |
| Valid delivery only | Unverified-producer | `0200` | `0100` |
| Matching valid pair | Normal WorkOutcome | `0000` | `0180` |
| Routed wrong delivery scope | Malformed-report | `0020` | Both readable IDs unexpected, `0180` |
| Routed wrong host scope | Malformed-host | `0010` | Both readable IDs unexpected, `0180` |
| Both routed wrong scopes | Malformed-report | `0030` | `0180` |
| Missing delivery property | Missing-report | `0020` plus input blocker | `00a0` plus input blocker with surviving host |
| Missing host property | Unverified-producer | `0210` plus input blocker | `0110` plus input blocker with surviving delivery |
| Malformed delivery array, property present | Missing-report | `0020` | `00a0` with surviving host |
| Malformed host array, property present | Unverified-producer | `0210` | `0110` with surviving delivery |
| Appended foreign delivery, intact pair | Existing outcome | `0100` | `0180` for all readable unexpected IDs |
| Duplicate expected delivery | Error/duplicate-report | `0004` | Readable unexpected IDs remain unexpected |

Unroutable rows independently add the applicable malformed error. A readable valid unknown identifier is unexpected before payload inspection. Preserve the published distinction between invalid container, invalid collection and routed invalid entry.

With a technically unavailable advisory task, a malformed collection can set `04` while individual blocking remains false. A routed invalid expected report makes individual blocking true. A material independent cause also makes it true.

The ten error classes retain their original bit values. A typed integrity cause does not invent an eleventh v1 error.

### Complete support proof

Retain the exact omission and coverage rules in [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors), [complete and filtered support](identity-and-selection.md#complete-and-filtered-support), [Support, readiness and original evidence](evaluation.md#support-readiness-and-original-evidence) and [Selection, live conditions and aggregate encoding](evaluation.md#selection-live-conditions-and-aggregate-encoding).

A pre-identity support descriptor consists of:

`[supportOrdinal,partitionOrdinal,requirement,omissionD,declarationOriginsD,assessmentD,basis,earlierMaterialD-or-null,proofSpecificationD,supportIntentD]`

Basis 1 existing evidence, 2 selected pending evidence, 3 unavailable or denied.

Require a distinct subsequent proof:

`HJ("support-proof-v2",[Selection,Hᵢ,partitionD,omissionD,declarationOriginsD,impactD,reviewD,assessmentD,basis,earlierMaterialD-or-null,proofSpecificationD,supportIntentD,LA-or-null,preparationD-or-null,nonCreationD,retirementD-or-null,proofObservationsD,issuerD,verifierD,validFrom,validUntil,authorityGeneration,revocationGeneration])`

The final proof must be genuinely issued and independently verified after selection. A proof based on earlier material can use those earlier original observations. Its binding to `Hᵢ` is necessarily subsequent.

An existing proof without preparation requires an independently established non-creation relationship. A pending preparation requires its actual assignment, reservation, achieved preparation, adverse facts, non-creation and retirement.

No proof can grant payload-bearing execution.

### Failure order

1. Missing required descriptor, duplicate complete ordinal or wrong omission association invalidates plan references.
2. Earlier material lacking its selected meaning prevents positive proof.
3. A proof referring to another complete ordinal is rejected as substitution.
4. A validly selected obligation whose proof never arrives remains unavailable.
5. An established proof later expiring, being withdrawn or contradicted retains its positive original and applicable adverse state.
6. Missing indispensable original proof after reliance yields L or H with V.
7. Actual payload authority on the support route requires containment and independent integrity assessment.

Cases 2–5 preserve the verified selection and its ordinary coverage obligations. An attempted cyclic or substituted submission cannot displace a genuine original.

Complete ordinals follow partition order. Filter unavailable rows afterwards.

### Evaluation time and subsequent reassessment

Freeze four different products.

| Product | Governing time |
| --- | --- |
| Original evaluation basis | Last observation admitted to the actual evaluation basis |
| Issued AggregateV2 | Actual consequential evaluation |
| Effective final assessment | Final reconciliation, before judgement |
| Continuing applicability | Each later relevant reliance boundary |

For each assessment retain a complete ordered change collection from its predecessor. Every change identifies the affected original, effective interval, discovery time, cause and independently authenticated replacement or adverse observation.

The issued AggregateV2 remains the original immutable result. A later assessment may establish its inapplicability. It cannot replace it.

Retain the 224-byte header, 146-byte WorkOutcome, 48-byte task prefix, 16-byte coverage and support prefixes and nine-byte finding under [Current evaluator and protected channels](evaluation.md#current-evaluator-and-protected-channels).

```math
A=224+48t+16g+16h+146w+9f+r.
```

Preserve the presence bits and null findings of the aggregate encoding. `ffff` identifies null findings, `0000` identifies accepted empty findings and counts 1–256 are valid. Reject non-zero absent digest storage, contradictory presence, missing mandatory call identity and reserved bits. A present all-zero digest remains distinct from absence.

| Material contradiction | Actual issued A | Issued mask | Effective private consequence |
| --- | --- | --- | --- |
| Before evaluation, one required task | 565 | `0c` | R with complete adverse evidence |
| Immediately after clean evaluation | 564 | `00` | Preserve issued aggregate, invalidate applicability and refuse |
| After established P | 564 | `00` | H with V and exposure reconciliation |
| Later unrelated expiry | 564 | `00` | Preserve historical assessment, end affected current authority |

The effective assessment is a separately retained original. A second consequential call is prohibited.

## Support, readiness and original evidence

Retain [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch) complete support intent, including its actual reviewed declaration, obligation, impact, preparation constraints, predicate descriptors, selected verifier path, deadlines, recovery and permission.

The selected intent must be constructible without `Selection`, `Hᵢ`, LA or any future proof.

Require the following relationship for both proof routes.

| Relationship | Existing material | Pending preparation |
| --- | --- | --- |
| Earlier selected descriptor and complete support ordinal | Required | Required |
| Exact support intent and proof specification | Required | Required |
| Applicable earlier evidence and assessment | Required | Required |
| Assignment | Absent | Actual support-only LA |
| Preparation and actual effective observations | Earlier applicable material | Actual preparation |
| Non-creation proof | Required | Required |
| Applicable retirement | Earlier actual relationship or independent inapplicability | Actual applicable retirement |
| Subsequent proof issue and independent verification | Required | Required |

The complete ordered predicate collection is the collection selected by the support intent. The ten-bit class mask has bit `classCode−1` set for each represented class. It cannot substitute for the ordered condition, target and original relationships.

A changed route, verifier, authority generation, recovery obligation, deadline or selected predicate changes the relevant intent. Earlier evidence can support a new proof only through an independently established permitted equivalence and a new genuine proof binding the exact new intent.

A proof which merely presents the earlier successful proof product under the changed selected route fails substitution checking.

### Combined support disposition

Preserve the selection verification boundary.

1. Missing mandatory selected descriptors, duplicate complete ordinals, cyclic selected proof dependencies and incorrect omission associations invalidate the applicable selection references.
2. A subsequent malformed or substituted attempted proof leaves an otherwise genuine selected obligation intact.
3. A selected obligation is evaluated against all its actually applicable earlier originals and subsequent proof events.
4. Preserve the first independently established positive proof reference, if any. A rejected later submission cannot displace it.
5. An indispensable earlier original lost after reliance gives L before judgement, or H with V afterwards.

For the compact support state, consider only applicable failures affecting the assessed interval. Retain this precedence, strongest first.

| Priority | State | the shared model state byte |
| --- | --- | --- |
| 1 | Contradicted | 6 |
| 2 | Withdrawn | 5 |
| 3 | Expired | 4 |
| 4 | Denied | 2 |
| 5 | Unavailable | 3 |
| 6 | Established | 1 |

`Contradicted` requires a materially incompatible original concerning the proof or a necessary premise. A later unsuccessful substitution alone cannot turn an intact genuine proof into a contradiction.

A genuine earlier proof expiring at 8, withdrawn at 9 and discovered at 10 to have been defective since 6 therefore has the following successive assessments when the proof is required throughout.

| Assessment | State | Earlier proof reference |
| --- | --- | --- |
| Before 8, before discovery | Established | Present |
| 8 | Expired | Present |
| 9 | Withdrawn | Present |
| 10 | Contradicted | Present |

Historical applicability is retrospectively invalid from 6 once that fact becomes established at 10.

For this LiveSupport-only adverse family, reason 29 remains the primary readiness reason. Preserve the complete ordered reason list for the filtered row. The complete row retains its first applicable reason.

Order complete support obligations by partition order, then produce the filtered unavailable collection in that same order, assigning separate zero-based filtered ordinals.

### Combined readiness applicability and reason order

### Multiple independent reasons

Retain [Selection, live conditions and aggregate encoding](evaluation.md#selection-live-conditions-and-aggregate-encoding) seven dimensions. Require every selected condition to identify its applicable interval and each required checking boundary. [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch) predicate descriptor is authoritative for those boundaries.

For a particular condition, distinguish:

- Independently inapplicable.
- Applicable but not yet due.
- Due and established.
- Due and expressly denied.
- Due and unavailable, including an omitted required check.
- Due and subsequently contradicted.
- Previously satisfied throughout the relevant lifetime and now expired outside that lifetime.

Only independently inapplicable or genuinely not-yet-due conditions escape assessment at the current boundary. A reader cannot infer inapplicability from a prior failure.

An attempted prospective release assessment requires both the selected execution conditions and the applicable evidence-delivery conditions. A failed credential condition does not suppress the separate assessment of delivery entitlement.

An originally unreviewed task has the sole static reason 1. It never reaches a lawful live route.

For a reviewed subject, construct the reason vector as follows.

1. Preserve static insertion order under [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors) and [Selection, live conditions and aggregate encoding](evaluation.md#selection-live-conditions-and-aggregate-encoding). Assess reviewed operation tuples in canonical order, inserting each first applicable failure once.
2. Append distinct applicable additional authority reasons in ascending numerical order, beginning at 30.
3. Append distinct independently unsatisfied live classes in ascending class order, 20–29.
4. Suppress a generic live reason only for the same condition and same original failure already represented by its more specific authority reason.
5. Preserve materially independent failures even when they arise at the same effective time.
6. Keep a separate ordered collection of original causes, including multiple causes collapsed to one compact reason.

Retain reason 30 for actual standing-grant withdrawal.

For this proposal, use the typed contract additional codes:

| Code | Exact qualifying fact |
| --- | --- |
| 31 | Previously established execution grant expires during its required lifetime |
| 32 | Effective operator opt-in withdrawn |
| 33 | Previously established ownership lost during its required lifetime |
| 34 | Earlier purported execution authority independently proved invalid from inception |
| 35 | Earlier independently established evidence entitlement withdrawn during its required lifetime |
| 36 | Earlier evidence entitlement expires before a required issue or delivery act |
| 37 | Earlier evidence entitlement independently proved invalid from inception |

Codes 31–37 remain proposals. An independently recoverable equivalent projection is an owner alternative.

Codes 30–34 and static effective authority denials give `not-authorised`. Other adverse conditions give `unavailable`. A technically absent prospective delivery relationship without an earlier entitlement contributes 26.

A prohibited actual exercise alone cannot prove the existence of a purported grant and does not automatically produce 34.

**Combined example.** Credential enforcement independently becomes unverifiable and prospective delivery authority independently fails. Both are due. Neither defect is an instance of the other. The vector is `[24,26]`.

One ordinary task without nested evidence occupies 420 bytes in the aggregate. With nested evidence it occupies 566 bytes.

Preserve the applicable single-failure 419- and 565-byte histories separately.

### Five evidence boundaries and the actual generic collection

### Exercise and recognition

For each of the four channels independently retain:

1. **Expected subject.** Its recognised original expectation and earlier delivery entitlement, where applicable.
2. **Attempted delivery.** The actual offer or independently established attempted effect.
3. **Admission.** The actual independent T2 or explicit absence and its reason.
4. **Authentication and admission to substantive use.** The actual sender, recipient, issue and delivery times, authority, generation, assignment, coherence, rejection and material discrepancies.
5. **Actual generic submission.** The exact original channel value and entry order that the evaluator actually received at its frozen input boundary.

An attempted delivery may never reach generic submission. A rejected original may nevertheless have been present in the actual generic input. These are independent facts.

The four channels remain precisely:

- `taskDeliveries`
- `taskHosts`
- `scannerDeliveries`
- `scannerHosts`

Preserve [four-channel ingress](#four-channel-evidence-ingress) and [channel and record rules](#authoritative-channel-and-record-rules), including malformed containers, missing properties, present undefined, malformed collections, unreadable IDs, unexpected IDs, duplicate replacement, damaged routed entries and independent surviving counterparts.

**Proposed generic rule.** Reconcile the actual generic input established at the basis. Do not remove a structurally accessible submitted entry merely because separate transport, timing or entitlement evidence disqualifies it.

A later reader may not construct a preferable filtered generic input in place of that original.

Preserve a rejected delivery attempt outside the generic collection if it never reached that boundary. Record an actual insertion by a compromised hand-off as an insertion.

A bounded comparison must therefore supply the actual channel membership, as well as attempted, admitted and authenticated delivery histories.

This is consistent with the [existing evidence reconciliation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L145-L307), [aggregate construction](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L122-L227) and [collection integrity controls](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/result-evidence.test.ts#L226-L266).

The v1 evaluator remains unchanged.

Retain the six [Selection, live conditions and aggregate encoding](evaluation.md#selection-live-conditions-and-aggregate-encoding) causes and [Assessment, typed integrity and evaluation time](evaluation.md#assessment-typed-integrity-and-evaluation-time) extension of cause 1 to consequential entitlement contradictions.

| Cause | Required observation |
| --- | --- |
| 1 | Material contradiction of an exercised or independently consequential historical relationship |
| 2 | Unresolved consequential exercise |
| 3 | Confirmed actual unauthorised exercise |
| 4 | Duplicate actual exercise |
| 5 | Loss of indispensable attribution |
| 6 | Material alteration of an independently established delivered original |

An observation of prevention and a genuine pair asserting completed exercise of the same right are materially contradictory. Preserve the generic reconciliation and add cause 1. If the actual exercise disposition cannot be established independently, also add cause 2. A positively established prohibited exercise requires cause 3.

A disputed assertion is insufficient by itself to establish two actual exercises.

Deduplicate only an identical original cause and subject. Order causes by earliest affected sequence, cause, subject class, subject ordinal and discovery sequence. Retain the exact effective and discovery times.

The integrity original is **86 bytes** under typed integrity, with the continuing-obligations reference mandatory even for an established empty collection.

The compact task projection is:

- Nested WorkOutcome present exactly when the applicable generic expectation exists.
- Active adverse readiness supersedes the nested outer outcome.
- Otherwise use the actual nested outcome.
- Preserve nested individual blocking independently.
- Outer individual blocking follows required adverse outcome, independently blocking nested outcome or material task integrity.
- Aggregate task-evidence `04` follows non-empty ordinary errors or material task integrity.
- Required-task `08` follows a required represented task with outer individual blocking.

No new generic evidence error is introduced.

An actual prohibited support payload exercise requires independent integrity and containment handling. It cannot manufacture a lawful ordinary invocation or scanner expectation.

The compact aggregate formula remains:

```math
A=224+48t+16g+16h+146w+9f+r.
```

Here `t` is represented task count, `g` expanded coverage row count, `h` complete support count, `w` present WorkOutcomes, `f` accepted findings and `r` variable reason bytes.

The unchanged published evaluation of the same supplied structural evidence remains a separate product.

Retain [Support, readiness and original evidence](evaluation.md#support-readiness-and-original-evidence) ten-element selected support descriptor and amended proof preimage.

The following order is mandatory:

1. Establish earlier material authority, original review, omission and impact.
2. Establish the selected support intent and descriptor.
3. Establish the actual selected planner return and complete support identity.
4. For pending support, establish the genuine non-releasing assignment and actual authorised preparation.
5. Establish all applicable material, non-creation, independent protection and retirement observations.
6. Issue the actual proof for this exact selected relationship.
7. Independently verify that original.
8. Assess its validity through each required interval and final reconciliation.

A changed intent cannot inherit any earlier proof as its selected positive proof. Genuine earlier evidence can remain an antecedent of an independently authorised new proof.

An earlier positive proof survives expiry, withdrawal, denial of further use and retrospective contradiction. The strongest applicable current state uses [Support, readiness and original evidence](evaluation.md#support-readiness-and-original-evidence) priority.

For simultaneous withdrawal and supersession, determine the valid effective authority event first. An independently established replacement admission permanently supersedes the old eligibility. A withdrawal applies to its exact subject and authority generation. Record both. Within the support state vocabulary, a superseded necessary proof with no permitted current replacement is withdrawn, retaining the separate supersession original. A material contradiction retains priority.

Conflicting claims over which authority actually acted give disputed entitlement and lock if indispensable. Neither latest arrival nor a later favourable substitute resolves that conflict.

A historical paired obligation exists only where both channels were independently and contemporaneously established for the same selected eligible subject, assignment, scope, attempt, applicable producer–host relationship and obligation.

Two independently sound channels established in disjoint applicable intervals do not establish that pair. Preserve each original channel, its actual attempted use, identity, authority, actual issue and receiver delivery times, consumption, present eligibility and authenticated history.

A subsequently disproved historical establishment survives as a historical event. Its independently consequential contradiction receives cause 1 at **every** discovery boundary, including before delivery. Apply reason 37 to independently disproved evidence entitlement from inception. Preserve any separately established execution-authority consequence.

| Discovery boundary | Required consequence |
| --- | --- |
| Before either delivery | Retain the genuine paired expectation, revoke prospective use, establish actual prevention or continuing exposure, apply the consequential integrity veto. |
| After either delivery, before `P_eval` | Preserve actual submissions and their times, including the intact channel. Apply disproof and integrity independently. |
| After `P_eval`, before consequential invocation | Preserve the basis. Prevent the call where possible. Close the right unconsumed only on proved prevention. Otherwise L on unresolved exercise. |
| After invocation, before issue | Retain consumption. Establish actual issue or genuine non-issue and preserve the affected applicability. No second evaluation. |
| After issue, before judgement | Preserve the actual issued return and direct recognition. R requires complete current adverse closure within the remaining permitted sequence, subject to [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery) below. |
| After judgement | H with V. Preserve publication, grants, attempted or actual use and every outstanding obligation. |

Apply the rows cumulatively where discovery affects multiple boundaries. Independent historical credit does not grant permission for a later act.

Preserve [Support, readiness and original evidence](evaluation.md#support-readiness-and-original-evidence) original static insertion order, distinct authority reasons in ascending order and then distinct live classes in ascending order. Suppress only the identical underlying failure. Standing-grant withdrawal, disproved entitlement, independent credential failure and independent observation failure therefore give `[30,37,24,26]` and `not-authorised`.

Retain the six separate [Support, readiness and original evidence](evaluation.md#support-readiness-and-original-evidence) causes and the 86-byte typed integrity original, including its mandatory continuing-obligations relationship. An authority disproof alone does not establish actual prohibited exercise, duplicated exercise or uncertainty about an otherwise proved prevention.

**Discriminator.** Take the otherwise favourable one-task advisory relationship, establish the pair, disprove one entitlement from inception before either delivery and establish prevention. Supply no generic entries. The nested result is `missing/missing-host`, with advisory nested blocking false and no generic evidence error. The effective outer state is `unavailable`, reason `[37]`, cause 1, individual blocking true, aggregate blocker `04`. With the corresponding single-task geometry, A is 565. A genuinely required completed pair with the same consequential disproof retains its successful nested assessment and gives `0c`.

Conversely, two separately sound channels without an established pair create no historical paired expectation. Actual generic submissions against an empty recognised set receive their existing unexpected-entry treatment.

The ordinary-task example is outside the restricted example’s zero-task population. Its independent entitlement, contradiction and 86-byte cause originals require a separately selected ordinary profile. No ordinary-task capacity is inferred inside S1.

This follows the existing [generic routing and assessment](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L145-L307) and preserves the [current aggregate](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L122-L227). Expanded recognition and the integrity veto remain successor proposals. The ten v1 error classes remain unchanged.

**Disposition.** Logical correction recommended. Deleting the historical expectation would simplify projection but lose an independently established obligation and could permit an advisory integrity failure to pass.

### Withdrawal and supersession

Retain the complete support chronology, including selection before proof, applicable independently assigned preparation, actual non-creation and retirement, genuine proof issue, independent verification and continuing assessment.

For scanner account states, use the following distinct compact ordering, strongest applicable state first.

`11 disputed > 8 uncertain > 6 rejected > 7 cancelled > 4 failed > 5 incomplete > 10 superseded > 9 withdrawn > 1 denied > 2 unavailable > 3 pending > applicable established or closed state`.

State 13 is confined to an independently established committed act. It cannot override an applicable adverse account state.

Where both withdrawal and independently authoritative replacement admission apply to the same account at the assessed boundary, use 10. Preserve the earlier withdrawal, actual first cessation of authority, both generations, effective order and discovery order. A failed replacement never revives the earlier entitlement. An unproved replacement request cannot supersede a genuine withdrawal.

Material disagreement about whether an indispensable authority acted gives 11 or 8 according to the original evidence and L where necessary.

**Discriminator.** An effective withdrawal followed by an admitted replacement retains the earlier withdrawal interval. Subsequent failure of the replacement leaves current eligibility superseded. A purported replacement without authenticated admission leaves the withdrawal effective.

**Disposition.** Conditional compact precedence resolved. Arrival-order selection would make the result depend on delivery delay.

The decisive condition is the genuine contemporaneous paired obligation for the complete assignment relationship. Two channel approvals whose effective intervals never overlap do not establish it.

The six periods now have defensible consequences.

| Discovery interval | Independent assessment |
| --- | --- |
| Before either delivery | Preserve the earlier genuine pair. Apply the consequential contradiction immediately. Prevent further use where possible. |
| After either delivery, before evaluation basis | Retain actual submissions, accurate times and the independently sound channel. |
| After basis, before invocation | Preserve the original basis. Close the unused opportunity only on proved prevention. |
| After invocation, before issue | Preserve consumption and establish actual issue or non-issue independently. |
| After issue, before judgement | Preserve the issued result and applicable recognition. An already fixed final basis is subject to [Evaluation, intervention and recovery](judgement-and-publication.md#evaluation-intervention-and-recovery). |
| After judgement | Preserve H and apply V where the defect affects reliance. Retain all earlier uses and outstanding obligations. |

For the proposed additional advisory discriminator, the expectation survives despite prevention of delivery. The nested outcome is `missing/missing-host`, with advisory nested blocking false. Reason 37 gives effective `unavailable`. The consequential contradiction independently blocks with `04`.

Its compact length is:

```math
224+48+2(146)+1=565.
```

Cause 1 independently occupies 86 bytes. Proved prevention supplies no additional uncertainty cause.

Genuinely distinct failures retain `[30,37,24,26]`. The observation defect survives only where independent of the entitlement disproof. The prevailing readiness state is `not-authorised`.

The [current evidence evaluator](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L189-L230) supports the nested assessment. The [current aggregate](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L122-L148) selects ready tasks for ordinary reconciliation. The historical-pair recognition and independent integrity veto consequently remain successor requirements.

**Severity — Major. Resolved logically, subject to interpretation approval.**

Keep the [combined support disposition](#combined-support-disposition) dependent on genuine earlier support selection, issue, verification, continuing assessment and retained positive proof.

The support priority remains `6 > 5 > 4 > 2 > 3 > 1`.

The scanner account ordering supplies a distinct resolution to the withdrawal and supersession tie. An independently authenticated replacement admission gives state 10 at the applicable later assessment. The earlier withdrawal remains in the history. An unsuccessful or unauthenticated proposed replacement cannot do this.

Three discriminators support that treatment.

- Withdrawal followed by authorised replacement admission gives 9 and then 10.
- Replacement failure leaves the old eligibility extinguished.
- A material conflict concerning the replacement authority takes precedence as 11. Unresolved indispensable authority gives 8 where appropriate.

State 13 records an independently established committed act. It cannot cancel the adverse assessment of the associated account.

This preserves [Position, end and account layouts](scanner-accounts.md#position-end-and-account-layouts) state vocabulary, [Predecessors, terminals and traversal](scanner-accounts.md#predecessors-terminals-and-traversal) higher adverse priorities and the published [continuing applicability rules](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/docs/architecture/evidence-closure.md#decision-b--continuing-applicability-and-consumer-reliance).

### Existing behaviour

The present [planner](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/planning/index.ts#L24-L85), [selection construction](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/planning/index.ts#L200-L326), [issued-plan recognition](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/planning.ts#L216-L252), [generic reconciliation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L145-L307) and [aggregate evaluator](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/index.ts#L122-L227) are controlling for v1.

In particular, retain genuine in-process planner-return identity, independent invocation matching, both applicable comparison endpoints, settings and policy provenance, coverage of missing support and the independent scanner requirement.

For an otherwise completed successful report, unobserved and incomplete execution use `unconfirmed-execution`. Only incomplete execution additionally establishes `host-conflict` on those facts.

Retain all ten generic error classes and the existing precedence. The v1 interpretation of unavailable support is unchanged.

The existing planning and evidence tests remain regression obligations, including [results planning](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/results-planning.test.ts#L26-L106), [coverage](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/results-coverage.test.ts#L26-L252) and [result evidence](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/result-evidence.test.ts#L79-L346).

### Readiness, entitlement and integrity

Logical assignment, present readiness, actual release, evidence entitlement, exercise, accountability and continuing eligibility remain separate.

Select actual predicate conditions and target identities under [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch). A condition class is insufficient to stand in for several independently applicable targets.

The compact reason order is original static reasons, distinct applicable authority reasons in ascending order, then distinct independent live classes 20–29 in ascending order. Suppress only the identical underlying failure.

| Reason | Meaning |
| --- | --- |
| 30 | Actual standing-grant withdrawal |
| 31 | Established execution authority expires during its required lifetime |
| 32 | Effective operator opt-in withdrawn |
| 33 | Required previously established ownership lost |
| 34 | Purported execution authority disproved from inception |
| 35 | Established evidence entitlement withdrawn |
| 36 | Earlier evidence entitlement expires before its required act |
| 37 | Earlier evidence entitlement disproved from inception |

Authority reasons 30–34 and effective static authority denial give `not-authorised`. Other adverse readiness conditions give `unavailable`.

Preserve the six typed integrity causes and the 86-byte typed integrity record.

1. Material contradiction of exercised or independently consequential historical evidence.
2. Unresolved consequential exercise.
3. Confirmed unauthorised exercise.
4. Duplicate exercise.
5. Indispensable attribution loss.
6. Material alteration of an established delivered original.

A historical paired obligation exists only where both applicable channels were independently established contemporaneously for the same assignment, subject, scope, attempt and producer–host relationship.

| Disproof discovery | Required treatment |
| --- | --- |
| Before either delivery | Preserve historical expectation, revoke future use, account for prevention or exposure, apply integrity veto |
| After delivery and before evaluation basis | Preserve every actual delivery and its times, including the intact channel |
| After evaluation basis and before invocation | Preserve the basis, prevent the call if possible, lock if consumption is uncertain |
| After invocation and before issue | Preserve consumption, establish actual issue or non-issue, forbid another call |
| After issue and before judgement | Preserve actual result and recognition, permit adverse disposition only through the remaining authorised closure |
| After judgement | Preserve H and apply V to affected reliance |

Thus a disproved advisory pair can give a nested missing outcome with no generic evidence error whilst still blocking the task and aggregate through integrity. An integrity failure is consequential regardless of advisory status.

The ordinary task evidence bit is `04` for applicable generic errors or material task integrity. A represented required task with outer individual blocking additionally contributes `08`.

### Support

A selected support obligation has a complete support ordinal, actual applicable intent and proof basis, even when the ordinary comparison is empty.

Support may require independent preparation, verified non-creation or actual retirement. No support-only assignment obtains a payload release right.

Retain compact priority

```math
6\;(\text{contradicted}) >
5\;(\text{withdrawn}) >
4\;(\text{expired}) >
2\;(\text{denied}) >
3\;(\text{unavailable}) >
1\;(\text{established}).
```

Keep the first genuine proof, actual issue and independent verification. A later unsuccessful substitution cannot erase an intact earlier proof. A missing required support descriptor invalidates applicable selection. A later missing proof leaves the selected obligation visible.

The [existing support and coverage seam](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/coverage.ts#L59-L120) remains part of #37's integration work.

# Identity and selection

**Proposed for review.** [Specification and precedence](README.md) · [Restricted comparison](../restricted-comparison.md)

Start from independently protected capacity. Distinguish a source opened by invocation intent from a later construction occurrence owned by the planner. Generic scanner work, scope and private inventory identities answer different questions. Use the [failure and continuation rules](#original-openings-continuation-and-closure) for the immutable cut and later accounting. The actual receipt follows successful issue, including issue of a genuine failure envelope.

- [Canonical values and encoder domain](#canonical-values-and-encoder-domain)
- [Acquisition and genuine failure](#acquisition-and-genuine-failure)
- [Comparison, discovery, settings and task descriptors](#comparison-discovery-settings-and-task-descriptors)
- [Shared order and exact scanner binding](#shared-order-and-exact-scanner-binding)
- [Shared and binary types, predicate dictionary and dispatch](#shared-and-binary-types-predicate-dictionary-and-dispatch)
- [Acquisition trace and partial operands](#acquisition-trace-and-partial-operands)
- [Encoding domains and occurrence identity](#encoding-domains-and-occurrence-identity)
- [Original openings, continuation and closure](#original-openings-continuation-and-closure)
- [Commissioning and stage membership](#commissioning-and-stage-membership)
- [Physical first failure and deadline crossing](#physical-first-failure-and-deadline-crossing)
- [Direct selection and recognition](#direct-selection-and-recognition)

## Canonical values and encoder domain

### Common logical types and canonicalisation

Types

| Type | Definition |
| --- | --- |
| D | SHA-256 identity, 32 binary bytes or 64 lower-case hexadecimal characters in shared JSON |
| F | Independently issued, non-zero 16-byte identity, 32 lower-case hexadecimal characters in shared JSON |
| OID | Full non-zero lower-case Git object identity of 40 or 64 hexadecimal characters |
| Identifier | 1–256 characters in the existing policy-run identifier alphabet |
| Path | Valid snapshot path under the snapshot limits and capture, historical acquisition contract and the applicable projection restrictions |
| Ordinal | Zero-based safe unsigned integer, subject to the applicable collection bound |
| Time | Exact record {origin,ns}, with original clock identity and canonical unsigned decimal nanoseconds |
| `Original<T>` | Independently retained original of logical type T with issuer and custody relationship |
| `Nullable<T>` | T or explicit null |
| List<T,n> | Ordered collection of at most n elements, preserving multiplicity |

An original reference is not satisfactory merely because a digest or a deserialised value matches.

Canonical JSON

Apply the canonical planning digest discipline to shared planning products.

- Compact JSON encoded in UTF-8.
- Object keys sorted by UTF-16 code units.
- Ordered arrays.
- Well-formed Unicode strings.
- Safe integers only.
- Negative zero prohibited.
- Exact own enumerable data fields.
- Plain or null-prototype records.
- No functions, symbols, accessors, hidden surplus fields or unsupported values.
- At most 33,554,432 encoded bytes per canonical value.
- At most 2,000,000 value nodes.
- Maximum depth 64, with the root at depth zero.

Property names do not independently consume value nodes.

The committed canonical encoder accepts arrays through its own density and field checks. The v1 evidence reader adds an exact ordinary-array-prototype requirement. Preserve that distinction.

For the shared model v2 shared products, require ordinary dense arrays as a construction rule.

String escaping follows the applicable ECMAScript JSON string quoting operation, after rejecting malformed Unicode input.

New large integer fields use canonical decimal strings. Zero is "0". Other unsigned values have no leading zero. Negative values use one leading minus where signedness permits it.

Small canonical example

The record with keys b, a and respective values true, 0 has canonical text

{"a":0,"b":true}

Its exact bytes are

7b 22 61 22 3a 30 2c 22 62 22 3a 74 72 75 65 7d

Length 16.

A key containing U+10000 sorts before U+E000 under UTF-16 ordering. Their UTF-8 byte order is irrelevant to that comparison.

An actual negative zero must be rejected before JSON conversion can erase the distinction.

### Identity relationships and causal construction

Earlier authoritative identities

Retain the logical register operation O, attempt A, contract set CS, producer constraints PC, publication template PT, selected profile, decision reservation DR, invocation intent I₀, accepted source generations and candidate C.

They are typed earlier originals in the limited exercise.

Independent requests for identical content receive different operation issuances. A replacement preserves the operation only where approval, caller, request, destination and purpose remain applicable. Its attempt identity and namespace are new.

The following ordering is required.

| Step | Product |
| --- | --- |
| 1 | Prior protection and independently exercisable recovery authority |
| 2 | Operation and attempt |
| 3 | Exact contract selection and decision reservation |
| 4 | Invocation intent and scanner acquisition authority |
| 5 | Original source observations and accepted generations |
| 6 | Candidate and inventory |
| 7 | Scanner expectation, scope and eligible assignments |
| 8 | Ordinary invocation establishment |
| 9 | Planner operation |
| 10 | Planner output construction and issue |
| 11 | Direct original receipt and selection |
| 12 | Derived ordinary task and support identities |
| 13 | Permitted live preparation and exercise |
| 14 | Evidence intake and evaluation |
| 15 | Closure and judgement |
| 16 | Independently authorised publication and reliance |

No prospective ordinary planning success, ordinary grant or interpreted candidate policy is necessary to establish an independently due scanner obligation.

The published generic scanner expectation is based on

{

  capability: "secrets.scan",

  scope: "repository",

  requirement: "required",

  findings: "warning",

  delivery: "independent",

  binding

}

The v1 work identifier is the canonical planning digest of the ordered array containing "independent-scan-v1" and this record.

The history manifest does not participate in this work identifier.

The v1 reader uses these two scope preimages.

| Condition | Ordered preimage |
| --- | --- |
| No history manifest | ["scanner-scope-v1",scannerId,mode,policyDigest] |
| History manifest supplied | ["scanner-history-scope-v1",scannerId,mode,policyDigest,historyManifest] |

The scanner expectation always has requirement required, threshold warning, source count zero and its exact coverage mode and policy digest.

For v2, scopeManifest is the independently accepted mode-specific original manifest identity. It must commit to the applicable candidate, inventory order and multiplicity. It cannot depend on the generic work scope that it helps create.

The private scope remains stronger. A generic match cannot substitute for the original private inventory, release and assignment relationships.

Issuance and selection

An issuance identity identifies the actual issue event. The selection content identity is constructed using the planner operation and its reserved product issuance, followed by the canonical pre-identity product.

For a successful plan the pre-identity product excludes its own plan ID, task IDs, support IDs, derived assignment IDs and later observations. Those are constructed after the underlying product has an identity.

The actual immutable return is registered independently.

A direct selection receipt binds

```text
selectionIdentity
originalInstance
plannerOperation
issuer
recipient
recognisedInvocation
purpose
selectionDisposition
observationTime
```

The receipt follows actual issue. It does not enter the earlier selection preimage.

Receipt custody, selected-object identity and the observed one-use transition remain mandatory even where every digest agrees.

## Acquisition and genuine failure

### Invocation, acquisition and genuine failures

InvocationV2

Required ordered logical fields are

```text
version = 2
binding
scannerMode
scannerPolicyDigest
historyManifest
scopeManifest
operationId
attemptId
contractSetId
invocationIssuance
```

historyManifest is nullable. Pre-push requires a history manifest. Staged and working-tree invocations prohibit one.

scopeManifest is the separately retained accepted scope original for the v2 exercise.

The binding retains

```text
run
implementation
registryVersion
```

The run contains repository, invocation, event and candidate. The implementation contains repository lloydsmart/ci-workflows and its exact platform commit. Registry version is one for the present fixtures.

A committed candidate contains kind, repository, commit and tree through its revision record. A local candidate contains kind and digest.

An attempted invocation that fails establishment receives an adverse original observation. It has no established invocation identity.

Corrected acquisition vocabulary

The following stage codes distinguish acquisition from later verification.

| Code | Stage |
| --- | --- |
| 1 | Request identity |
| 2 | Independent policy provenance |
| 3 | Candidate source capture and identity |
| 4 | Candidate configuration observation |
| 5 | Candidate discovery |
| 6 | Historical endpoint capture and discovery |
| 7 | Trusted configuration observation |
| 8 | Policy verification and resolution |
| 9 | Invocation authority and reviewed contracts |
| 10 | Planning context and impact verification |
| 11 | Scope, partition and support resolution |
| 12 | Resolved-work encoding |
| 13 | Plan encoding and immutable product construction |
| 14 | Planner product issue |
| 15 | Direct receipt and selection |

Codes identify stage types. The observed occurrence sequence is independently retained.

The actual adapter can observe trusted configuration during candidate or historical capture. Stage 7 can consequently precede completion of stages 5 or 6. A separate trusted capture occurs only where needed.

The core planner can also receive previously acquired inputs. In that route their original acquisitions precede entry to the core operation.

There is no requirement to invent a single universally linear acquisition order.

Each stage observation contains

```text
stageCode
occurrenceOrdinal
subjectIdentity
disposition
opened
completed
originalCapture
acquiredOriginals
retainedPrefix
absenceProof
failureObservation
```

All fields are present. The last seven fields use explicit nullable representations where absent, except acquiredOriginals, which is an ordered collection.

| Disposition | Required meaning |
| --- | --- |
| not-reached | No attempted occurrence or original acquisition |
| acquired | Original capture or completed operation retained |
| verified-absent | Successful observation proving absence |
| failed | Actual failure with the applicable earlier originals |
| interrupted | Actual attempt, partial extent and terminal uncertainty or interruption |
| inapplicable | Independent reason why the stage is unnecessary |
| shared | Exact earlier capture reused under independently established equivalence |

For the shared model the shared case is an explicit reference to an earlier acquired or verified-absent original. A later recomputation with equal bytes is a separate occurrence.

A captured invalid configuration is acquired with its loader disposition invalid. Its later rejection belongs to stage 8.

An actual read exception preventing acquisition belongs to the affected acquisition stage. A loader-produced unavailable value supplied to the core is retained and rejected at policy verification.

Historical endpoint failure can lead to incomplete history and widening under the snapshot limits and capture, historical acquisition contract. It must not automatically become a complete planner failure.

Planner product variants

Every successful v2 envelope contains

```text
version = 2
status = planned
scanner
plan
```

The successful inner plan contains

```text
version = 2
binding
scanner
policy
configuration
impact
projects
workspaces
invocations
partitions
coverage
taskDescriptors
supportDescriptors
id
```

The envelope and inner scanner retain the same original scanner object.

Every failed envelope contains

```text
version = 2
status = planning-failed
scanner
failureReceipt
```

The scanner is the existing exact expectation shape. It has null binding and null ID only in the genuine unbound case.

The independent failure receipt needs no successful-shaped plan.

Recognition precedence

Follow the existing direct selection and recognition order.

| Priority | Condition | Planning status | Reason |
| --- | --- | --- | --- |
| 1 | Invocation unrecognised | invalid | invocation-unverified |
| 2 | Envelope null or undefined | missing | plan-missing |
| 3 | Object unissued | invalid | planner-unverified |
| 4 | Genuine object differs from the selected original | invalid | planner-not-selected |
| 5 | Unsupported outer envelope version | invalid | version-unsupported |
| 6 | Scanner identity or binding fails | invalid | scanner-mismatch |
| 7 | Selected genuine failure | planning-failed | Actual failure reason |
| 8 | Unsupported successful inner-plan version | invalid | version-unsupported |
| 9 | Run, policy, platform, registry or inner scanner relationship fails | invalid | binding-mismatch |
| 10 | Canonical plan identity fails | invalid | plan-identity |
| 11 | Resolved-work or semantic reference checks fail | invalid | plan-references |

Exceptions during the checked verification after membership and selection produce plan-references.

This is an important distinction between original planner issue and subsequent acceptance.

A pending invocation and a consumed predecessor are both recognised invocation objects in the invocation recognition, direct selection and verification contract. Only a pending invocation can select. The consumed predecessor cannot select again, and it has no selected outcome to verify.

An issued failure or success from a different planner operation cannot replace the selected return.

## Comparison, discovery, settings and task descriptors

### Selection, comparison and discovery

Event matrix

| Event | Required ordinary comparison | Scanner mode | Policy provenance |
| --- | --- | --- | --- |
| push | Previous to tested, including force-shaped change | Full history | Host authority |
| pull_request | Ordered verified parents and three comparisons | Full history | Host authority |
| merge_group | Group base to tested with sole group-base ancestry proof | Full history | Host authority |
| workflow_dispatch | Full | Full history | Host authority |
| schedule | Full | Full history | Host authority |
| staged | Full local index | Staged | Operator pin |
| working-tree | Full local capture | Working-tree | Operator pin |
| pre-push | Full ordinary validation | Full history and outgoing inventory | Operator pin |

The tested checkout must identify the expected commit and tree before applicable fallback.

Pull-request comparison order is

1. Merge base to proposed head, proposal.
2. Base to tested integration, from-base.
3. Proposed head to tested integration, from-head.

The actual tested commit must have precisely two verified ordered parents. The proposed head cannot establish trusted policy.

A merge-group comparison requires exactly one merge base equal to the specified group base.

The permitted fallback classes are

| Event | Permitted reasons |
| --- | --- |
| Push | invalid-comparison-input, new-branch, new-ref, history-unavailable |
| Pull request | invalid-comparison-input, no-merge-base, ambiguous-merge-base, history-unavailable |
| Merge group | invalid-comparison-input, group-base-not-ancestor, history-unavailable |

A tested identity failure or invalid required parent relationship stops the applicable selection. Full validation cannot repair it.

changedPaths = null means the changed-path set cannot be established. changedPaths = [] means successful verification of an empty set.

These values remain distinct even when impact is separately widened.

Acquisition obligations

The existing upper limits relevant to shared selection are

| Quantity | Existing bound |
| --- | --- |
| Snapshot entries including implied directories | 10,000 |
| Aggregate snapshot pathname bytes | 2 MiB |
| Individual captured file | 8 MiB |
| Snapshot content | 32 MiB |
| Discovery inspection | 2 MiB |
| Historical endpoints | 3 |
| Comparisons | 3 |
| Changes per comparison | 20,000 |
| Path units per comparison verification | 4 MiB |
| Configuration bytes | 16 KiB |
| Configuration collection entries | 64 |

The hosted impact acquisition shares its content and inspection budgets across candidate and historical endpoints. Pre-existing independently justified captures can be reused through explicit original relationships.

The event, every comparison, each endpoint commit and tree and both sides of every applicable change remain part of the input evidence.

The change verification rules in the context, history and widening, complete change verification contract preserve additions, deletions, modifications and exact-content renames. A modification can change content, mode or type. A rename requires distinct paths and equal original object and mode relationships.

Unknown changes cannot be represented as an empty array.

Impact and widening

Retain the existing deterministic ordering and first applicable witness.

- Comparisons follow purpose order.
- Changes are considered by their original first applicable pathname.
- Before-side evidence precedes after-side evidence.
- Both endpoints and candidate relationships participate.
- The first applicable module and root witness is retained.
- Full unresolved discovery groups remain available independently.

An incomplete historical discovery broadens affected work conservatively. A changed or unavailable independently verified planning baseline also broadens work.

The planning baseline compares event, platform, registry, effective-policy digest, reviewed-contract digest and trusted policy provenance, including revision.

A changed candidate configuration takes precedence as the widening reason where the verified change set contains.github/ci-workflows.yml.

A reviewed capability can widen otherwise unaffected work through reviewed-inputs-unbounded.

Changed-only adoption still examines the independently verified path set after widening. Full impact does not invent changed paths.

Discovery and registry

Discovery uses the original bounded snapshot through the ordered conventions, script-header, manifest and file-role detectors. It preserves ownership, projects, workspaces, findings, issues, inspected bytes and original inventory association.

The frozen registry is version one.

| Code | Capability | Principal current applicability |
| --- | --- | --- |
| 1 | secrets.scan | Unconditional repository scanner |
| 2 | markdown.lint | Markdown language evidence |
| 3 | yaml.lint | YAML format evidence |
| 4 | actions.lint | Workflow definition |
| 5 | actions.security | Workflow or action definition |
| 6 | compose.validate | Compose definition |
| 7 | python.lint | Python language evidence |
| 8 | python.format | Python language evidence |
| 9 | shell.lint | Shell language evidence |
| 10 | shell.format | Shell language evidence |

All ten production modules remain declarations.

The Python scope uses a project where exactly one applicable evidenced Python project is available. Otherwise applicable file scope remains. Shell and the other ordinary declarations use their applicable file scopes.

Retain module-native dependencies, independent orchestration widening, project and workspace relationships, unresolved references, unsupported capabilities, opaque entries and uncovered files.

Targets are sorted by the canonical JSON string of [module,scope.kind,scope.path]. Sources are sorted by path. Dependencies are ordered by path, module, kind and root. Gaps are ordered by path, module, code, root and detector.

These orders differ from registry ordinal order. The latter supplies the numerical capability mapping.

### Configuration, provenance and grants

The configuration path is exactly.github/ci-workflows.yml.

An absent capture resolves to the empty version-one configuration only following verified absence.

An invalid, unavailable, substituted or unrecognised capture cannot establish an empty configuration.

The existing configuration structure is

```text
version = 1
defaults
projects
hints
grants
```

Each capability setting can supply the applicable subset of

```text
requirement
findings
exclusions
adoption
lineLength
```

The applicable schema restrictions include

- Only known capabilities.
- No scanner exclusions or project scanner override.
- Changed-only adoption only for Python and shell formatting.
- Line length only for Python formatting, from 40 through 200.
- Exact path selectors, maximum 1,024 characters and 255 per component.
- No overlapping project regions within one document.
- Independent trusted and candidate project regions.
- Grants for project code, network or credentials, each identifying capability, project, operation and target.
- No scanner grant through repository configuration.

Preserve the existing bounded YAML reader and schema restrictions. Its actual parser settings, duplicate-key refusal and structural limits are established by the policy adapter.

Effective selection

| Field | Platform default | Strongest applicable value |
| --- | --- | --- |
| Requirement | required | required |
| Findings | error | warning |
| Adoption | all | all |
| Exclusions | empty | No unauthorised additional exclusion |
| Line length | null | Trusted setting where present |

The scanner remains required with warning threshold and all applicable coverage.

Apply trusted repository fields, applicable independent trusted project fields and candidate fields under the existing per-field precedence.

A trusted repository minimum cannot be weakened by a trusted project override. A candidate can tighten the effective bound. Candidate exclusions intersect the permitted trusted exclusions. Conflicting candidate style settings cannot replace an existing trusted value.

Retain every effective field's origin and every rejected or deferred override.

Explicit requirements survive separately in trusted then candidate order, including equal-valued declarations. Applicability of one declaration cannot silently discharge an independently scoped obligation.

An additive candidate hint is evidence of requested discovery. It grants no executable entitlement.

Standing grants originate solely in the independent trusted policy. Operator opt-in is independently bound to the run and exact project-code tuple.

The configuration schema, policy resolution, policy coverage contract has a consequential existing distinction. Local project-code assessment includes pre-push, but the current local opt-in input is accepted only for staged and working-tree runs. the shared model must not create a new pre-push project-code permission. Such work remains unavailable without separately approved policy change.

### Partitions, coverage and declaration identities

Each target source is assigned exactly once to a partition of its original target.

The ordered logical partition is

```text
targetId
capability
scope
sources
wholeTarget
settings
disposition
authorityKey
requiresSupport
unresolved
witness
```

authorityKey and witness are nullable.

settings contains requirement, findings, adoption and nullable line length.

Source disposition precedence follows the scope and support selection contract.

1. Exact effective exclusion gives excluded.
2. Changed-only adoption with unknown changes gives adoption-unavailable.
3. Changed-only adoption with a verified unchanged path gives adoption-unchanged.
4. Affected remaining source gives selected.
5. Remaining source gives unaffected.

Group within the original target by

```text
settings
disposition
authorityKey
presence of unresolved witness
requiresSupport
```

Preserve first group occurrence and source order within each group.

A reviewed ownership boundary can split a contract into separately authorised and denied groups. The denied group retains its actual reviewed contract identity.

Only selected partitions produce task descriptors.

An omitted partition requires support exactly where

- Its disposition is unaffected or adoption-unchanged.
- Its effective requirement is required.
- An explicit requirement covers that source region.

An excluded or adoption-unavailable partition cannot acquire support credit through this rule.

Coverage rows retain the following order.

1. Omitted partitions.
2. Filtered unavailable support.
3. Explicit requirements.
4. Discovery hints.
5. Discovery observations by group and observation ordinal.

An omission blocks exactly when changed-only adoption is unavailable and the requirement is required.

The independent requirement outcome is included only if an applicable required non-excluded source exists. A discovered required source with all applicable sources excluded produces all-required-sources-excluded.

An observation without a blocking capability retains its original module or null. A blocking observation produces one result per applicable blocking capability, in the original applicable capability order.

### Task descriptors and Strategy C

The governing direction is B.2 Strategy C.

Descriptor variants

Every selected partition receives

```text
taskOrdinal
partitionOrdinal
requirement
declaration
assessment
variant
```

assessment contains the existing original contract, declaration, grant assessments, authority, readiness and ordered reasons, supplemented by the original settings and applicable review evidence.

| Variant | Required contents | Forbidden consequence |
| --- | --- | --- |
| unreviewed | Null contract, empty grants, unassessed, unavailable, sole reason no-reviewed-invocation | No executable identity or assignment |
| reviewed-ineligible | Exact reviewed contract and complete assessment, with adverse reasons | No assignment, attempted later entitlement or payload release |
| eligible | Reviewed contract, positive static authority, immutable executable intent, predicate descriptors, routes and deadlines | No exercise until all applicable live conditions hold |

The executable intent binds the precise contract, capability, original scope, ordered sources, permitted context, tool and runtime identities, interpretation rules, effective settings, applicable operations, execution classification, input projection and logical routes.

A declaration's candidate tool name is insufficient to create an executable intent.

Original reason ordering

The null-contract case has one reason.

For a reviewed invocation iterate reviewed operations in canonical tuple order. Insert each failed reason once, preserving first occurrence.

1. project-boundary
2. missing-standing-grant
3. missing-operator-opt-in

Then assess

4. context-inputs
5. unresolved-coverage
6. verified-tool
7. verified-runtime
8. read-only-inputs
9. scope-and-context
10. network-boundary
11. credential-boundary
12. native-configuration
13. findings-threshold
14. data-only or isolated-project-code
15. read-only-services, when applicable
16. line-length, when applicable
17. partition-unsupported

The grant loop is consequential. The order of first insertion across multiple operations must be preserved.

An effective authority denial takes precedence for not-authorised. Technical failures otherwise give unavailable.

Predicate original schema

Each selected live predicate has

```text
predicateClass
conditionCode
subjectKind
localSubjectOrdinal
contractId
producerConstraintId
verifierConstraintId
routeTemplateId
originalRequirementsId
earliestPhase
deadline
authorityGeneration
revocationGeneration
```

The explicit conditionCode is an shared model correction. It prevents a class-level proof from silently satisfying unrelated requirements.

An actual proof records

```text
descriptorIdentity
derivedSubjectIdentity
assignmentIdentity
issuer
verifier
originalObservations
observed
validFrom
validUntil
authorityGeneration
revocationGeneration
disposition
```

assignmentIdentity is nullable only where the established non-releasing proof has no assignment.

The issuer and verifier are distinct original roles where independence is required. A single supplied assertion cannot establish both roles through different names.

Live classes

| Code | Class | Permitted issuer and original | Verifier | Earliest establishment and last applicable use |
| --- | --- | --- | --- | --- |
| 1 | LiveHost | Existing host admission authority, original host and release evidence | Independent admission verifier | Before preparation through every dependent operation |
| 2 | LiveTool | Provisioning and protected material custodian, actual received artefact | Trusted material verifier | After receipt, before executable exposure, through last use |
| 3 | LiveRuntime | Native runtime observer, actual closure, resolution and mappings | Trusted runtime verifier | At materialisation, rechecked at hold and release, through use |
| 4 | LiveInputView | Original input custodian and native presentation observer | Independent scope verifier | After preparation, before final hold, through consumption |
| 5 | LiveBoundary | Native boundary observer, distinct effective restrictions and operation evidence | Independent boundary verifier | Before hold, through applicable retirement |
| 6 | LiveConfiguration | Reviewed configuration observer, actual lookup and absence originals | Trusted configuration verifier | Before release, through final lookup |
| 7 | LiveObservation | Process, terminal and capture observer | Independent evidence verifier | Observation route armed before release, through terminal and capture |
| 8 | LiveRecovery | Independently executing recovery authority | Independent admission verifier | Before every protected creation, through retirement and residual custody |
| 9 | LiveCapacity | Protected capacity owner | Independent admission and settlement verifier | Before every commitment, through proved disposal |
| 10 | LiveSupport | Designated existing non-releasing support verifier | Independent coverage verifier | Before evaluation, through final reconciliation |

These are typed supplier requirements. No additional independently trusted service is assumed to exist.

Condition-by-condition mapping

| Existing condition | Immutable selection requirement | Applicable live evidence |
| --- | --- | --- |
| Reviewed invocation | Original reviewed contract and exact binding | No later creation |
| Project boundary | Evidenced ownership and authorised project | Continued authority check, no new ownership entitlement |
| Standing grant | Exact trusted tuple | Current validity of that original grant |
| Operator opt-in | Applicable original run-specific opt-in | Continued applicability only |
| Context inputs | Complete approved context and regular ancillary membership | LiveInputView for the exact actual view |
| Unresolved coverage | Existing uncertainty must already be resolved | Cannot be waived by a live assertion |
| Verified tool | Approved descriptor, artefact and selected digest | LiveTool, plus LiveHost where applicable |
| Verified runtime | Approved closure and resolution requirements | LiveRuntime and applicable LiveHost |
| Read-only inputs | Immutable read-only obligation | LiveInputView and distinct LiveBoundary restriction |
| Scope and context | Exact selected sources and allowed context | LiveInputView |
| Network boundary | Approved permitted targets or offline condition | LiveBoundary/network |
| Credential boundary | Approved credential scope or complete exclusion | LiveBoundary/credential |
| Native configuration | Reviewed configuration and permitted lookup behaviour | LiveConfiguration |
| Findings threshold | Immutable threshold and parser interpretation | LiveConfiguration/settings and LiveObservation/parser binding |
| Data only | Reviewed classification excluding project execution | LiveBoundary/data-only |
| Isolated project code | Exact original operation authority | LiveBoundary/project-code |
| Read-only services | Approved operation, target and service restrictions | LiveBoundary/service, separately for each target |
| Line length | Approved effective style and supported range | LiveConfiguration/line-length |
| Partition support | Original reviewed selection permits this partition | No later expansion |
| Independent process observation | Preselected route and original observation requirements | LiveObservation |
| Recovery | Preselected independently effective recovery requirement | LiveRecovery |
| Capacity | Preselected limits, authority and required reserves | LiveCapacity |
| Omitted support | Existing explicit requirement and selected non-releasing proof | LiveSupport and its preselected technical dependencies |

An empty approved network set still requires actual offline enforcement. An empty credential set still requires actual credential exclusion.

Provisioning evidence can contain runtimeDigest:null under the provisioning evidence, historical held selection contract. It cannot by itself establish LiveRuntime.

Readiness transition rules

Selection states for individual applicable conditions are

```text
established
denied
unavailable
pending-live
```

Only a specifically selected pending-live condition can subsequently establish the corresponding positive fact.

Final predicate dispositions are

```text
established
denied
unavailable
expired
withdrawn
contradicted
```

At every transition, require matching original subject, route, issuer, verifier, authority generation and lifetime.

A predicate with a later earliest phase cannot be credited prematurely. A proof at its expiry boundary is expired.

For final readiness, retain original static reasons and append unsatisfied applicable predicate classes in numerical order, without duplicates.

Established static authority can be withdrawn. Missing static authority cannot be created later.

Where a live proof concerns a fact required only through a particular earlier operation, a subsequent unrelated lapse does not retrospectively invalidate a sound exercise. A contradiction concerning that earlier operation does.

### Complete and filtered support

Assign one complete support ordinal to each explicitly required omitted partition, in partition order. The proof binds the earlier support intent.

The three bases are

1. Existing complete proof.
2. Selected pending non-releasing proof.
3. Permanently unavailable or denied.

The final support collection retains all three bases.

A filtered unavailable-support collection is then derived from every final support disposition other than established, preserving complete order.

Its indices start at zero independently of complete support ordinals.

An established support outcome requires its original verified proof chain. A missing proof cannot be represented as a positive availability declaration.

A pending selected support obligation can use one authorised support assignment. The assignment may establish actual availability, context, boundary, recovery and capacity facts within its selected authority.

It must never create

- An actionable payload target.
- A payload-bearing guest descriptor.
- A payload child.
- A release right.
- A validator outcome or captured validator result.

Partial preparation remains charged until independent disposal. Prevention requires positive non-creation evidence covering delayed manager and creator authority.

A support proof that expires before its last required use becomes unavailable or expired in the complete collection and appears in the filtered collection.

### Comparison reconstruction

The shared model event matrix substantially agrees with the published comparison and planning rules.

| Event | Ordinary basis | Independent scanner | Provenance |
| --- | --- | --- | --- |
| push | Previous to tested, including force-shaped changes | Full history | Host authority |
| pull_request | Proposal, from-base, from-head | Full history | Host authority |
| merge_group | Verified group base to tested | Full history | Host authority |
| workflow_dispatch, schedule | Full | Full history | Host authority |
| staged | Full index | Staged | Operator pin |
| working-tree | Full working capture | Working-tree | Operator pin |
| pre-push | Full ordinary validation | Full history with required outgoing inventory | Operator pin |

Preserve the following distinct histories.

- Invalid tested identity prevents selection.
- Invalid required merge parents prevent the applicable comparison.
- A permitted fallback widens ordinary work after tested identity verification.
- Missing historical discovery can preserve an existing comparison while making changedPaths = null.
- A genuine empty comparison has changedPaths = [].
- A changed planning context can widen effective work while retaining the verified empty set.
- A reviewed capability can widen otherwise disjoint source impact without overriding changed-only adoption.

Push fallback reasons, pull-request fallback reasons and merge-group fallback reasons are correctly separated in the shared model.

The applicable original code is src/core/comparison.ts  src/core/planning/impact.ts  and 224–471, and src/core/planning/changes.ts.

There is a minor precision correction to the shared model “first applicable witness” description. The implementation first retains a witness per module and root. It then resolves a particular target through its ordered sources, direct paths, ancestor relationships and module-specific or shared witnesses. It does not simply select the earliest discovered observation globally.

### Discovery and policy

The ten registry positions and their numerical capability mapping are correct. Target order is canonical target-ID string order, separately from registry order.

The applicable source behaviours are:

- Snapshot association and ordered discovery.
- Project and workspace ownership.
- Native dependencies and orchestration widening.
- Independent unresolved gaps and coverage.
- Per-source effective policy.
- First-occurrence partition grouping.
- Ordered availability assessment.
- Selected-only task creation and separately established omitted support.

The YAML parser is bounded, uses the core schema, rejects duplicate keys and unsupported features, and does not supply repository execution permissions.

The following qualifications matter for the catalogue.

Explicit scanner requirements. observePolicyCoverage  explicitly treats an unconditional repository scanner target as observed, required and included when the applicable repository declaration exists. The general source-based description in [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors) needs this exception. A scanner has zero ordinary sources. That does not make its explicit repository requirement unavailable.

For a trusted explicit `secrets.scan` requirement and no other ordinary obligation, preserve the independently included non-blocking requirement row.

Trusted and candidate declarations remain distinct. If both independently declare that applicable requirement, preserve both included rows and A = 402.

### Support originals and indices

The complete support collection is a proposed successor product. Published v1 explicitly retains the filtered unavailable rows and a protected resolver relationship to the planning products. It does not issue the shared model complete support records.

## Shared order and exact scanner binding

This order controls the binary identities. For the canonical shared values and explicit nullable arguments use the following typed and encoding rules. Opening authority, overlapping acquisition, original failure and closure below refine the earlier stage model.

Use [binary primitives](catalogue.md#primitive-types-clocks-and-digest-frame) and [hash framing](catalogue.md#hash-domains-and-identity-construction). Use [canonical values](#canonical-values-and-encoder-domain) for shared JSON.

The shared contract requires:

- Strict UTF-8, well-formed Unicode and deterministic string escaping.
- Object keys ordered by UTF-16 code units.
- Dense ordinary arrays, preserving order and multiplicity.
- Exact own data properties and no surplus properties.
- Safe integers, excluding negative zero.
- Explicit null for every nullable shared field.
- Decimal strings for wider shared integers, without redundant signs or leading zeros.
- A maximum of 33,554,432 encoded bytes, 2,000,000 value nodes and depth 64 for one shared canonical product.
- Separate enforcement of cumulative backing limits.

The committed [canonical planning encoder](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/plan-digest.ts#L6-L75) remains the authority for its own existing domain.

Use `HJ(d,x)` for the logical register framed domain applied to the canonical JSON bytes of `x`.

An externally issued identity has an actual issuer, original instance, authorised purpose, current scope, generation and acquisition observation. Retain those relationships independently of its content identity.

A fresh issuance identity is a non-zero 16-byte `F`. Require uniqueness within the protected namespace. Reserve an issuance identity before constructing a product that contains it. Record actual issue subsequently.

A verified equality of logical values does not establish identity of two original instances.

### Identity dependency schedule

Use `SG` for source generation and `GS` for generic scanner scope.

All entries in an ordered preimage are mandatory unless marked nullable. An identity operand is `D` unless another type is shown.

| Identity and domain | Exact ordered dependencies |
| --- | --- |
| `O`, `operation` | principal, caller, repository `Text[256]`, operation kind `u8`, mode `u8`, request, `?destination`, approval, issuance `F` |
| `A`, `attempt` | O, attempt ordinal `u32`, enclosing authority, namespace `F`, ledger generation `F`, backing, authority, deadline |
| `CS`, `contract-set` | [Descriptor, compatibility and approval](README.md#descriptor-compatibility-and-approval) body |
| `PC`, `producer-constraints` | A, CS, ordered constraint collection, correction policy, route templates, selected limits |
| `PT`, `publication-template` | O, A, CS, recipient, publisher, purpose `u8`, payload class, terminal constraints, grant constraints, time interpretation, deadline, generation `F` |
| `Profile`, `profile` | A, CS, PC, PT, host restriction, scanner policy selector, limits, storage construction `u8`, comparison construction `u8` |
| `DR`, `decision-reservation` | A, Profile, backing, independent owner, gate, evaluation right `F`, judgement right `F`, publication right `F`, expiry |
| `I₀`, `invocation-intent` | O, A, CS, Profile, caller, repository `Text[256]`, mode, release, registry, scanner policy |
| `SO`, `source-open` | I₀, source kind, original authority, generation `F`, acquisition limits, custody |
| `SG`, `source-generation` | SO, original membership, checks, acquisition order, mapping, terminal, continuing custody |
| `C`, `candidate` | I₀, accepted SG, candidate kind, canonical candidate value |
| `N`, `inventory` | [Typed tables and original sources](original-inventory.md#typed-tables-and-original-sources) inventory body |
| `Oᵢ`, `occurrence` | N, canonical occurrence ordinal `u16` |
| `X`, `scanner-expectation` | I₀, C, N, scanner authority, policy, tool, runtime, processing rules, PC |
| `XS`, `scanner-scope` | X, N, mode, ordered occurrence identities |
| `Xᵢ`, `scanner-position` | XS, canonical occurrence ordinal `u16`, Oᵢ |
| `V`, `invocation-v2` | [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) canonical InvocationV2, including its reserved issuance |
| `Q`, `planner-operation` | HJ over `[O,A,CS,V-or-null,plannerAuthority,implementation,predicatePermissions,issuance,deadline]` |
| `Selection`, `selection-v2` | Q, product issuance `F`, `u32` canonical pre-identity byte length, exact canonical bytes |
| `Receipt`, `direct-receipt` | Selection, Q, V, issuer, original instance `F`, recipient, purpose `u8`, consumption disposition `u8`, observation time |
| `Sᵢ`, `partition` | Selection, partition ordinal `u32` |
| `Tᵢ`, `task` | Selection, task ordinal `u32`, Sᵢ |
| `Hᵢ`, `support` | Selection, complete support ordinal `u32`, Sᵢ |
| `LA`, `assignment` | subject kind, actual subject, intent, scope, contract, selected route, predicate collection, requirement, dispatch issuance `F` |

For logical time dependencies use the clock identity and `u64` tick. Physical ledger times retain the logical register `T` representation.

`predicatePermissions` is an ordered, duplicate-free list of the permitted live class and condition pairs. It grants no permission beyond the immutable reviewed selection.

The execution sequence from [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) remains:

```math
Z\rightarrow SP\rightarrow S\rightarrow R_a\rightarrow W_p\rightarrow PB
\rightarrow MG\rightarrow Held\rightarrow W\rightarrow RR\rightarrow RX.
```

Apply the additional ordering below.

- `SP` requires verified execution and recovery activations.
- `S` requires the preceding registration and migration observations.
- `Rₐ` requires the accepted session and logical assignment.
- `PB` identifies both earlier activations, the reservation and prospective workload.
- `W` excludes future release, execution and terminal observations.
- `RR` identifies the independently controlled actuator and unspent right.
- `RX` records the actual exercise, proved prevention or uncertainty.
- A support-only assignment cannot construct `W` or `RR` for a payload.

A replacement attempt receives a fresh `A` and namespace. An identical but independently approved request receives a new `O`. Changing the authorised outgoing request or destination establishes a new operation. Supplying an incorrect inventory for an existing operation is a substitution against the original expected inventory.

### Independent scanner identity

Retain [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) exact generic work preimage:

```math
G=HJ(\text{scanner-work-v2},
[CS,O,A,B,\text{secrets.scan},\text{repository},
\text{required},\text{warning},\text{independent}]).
```

`B` is the complete planning binding, including the run, implementation and registry.

Define the earlier scope manifest for the shared contract as the identity of

```math
[C,N,\text{mode},\text{sourceGenerations},
\text{orderedOccurrences},\text{mapping},
\text{applicableHistoryManifest-or-null}].
```

Its domain is `scanner-manifest-v2`.

Then

```math
GS=HJ(\text{scanner-work-scope-v2},
[G,\text{mode},\text{policyDigest},\text{scopeManifest}]).
```

The scope manifest cannot contain `G`, `GS`, an assignment, a release or a result.

The independent scanner expectation precedes ordinary planner success. In particular:

| Change | Generic work | Generic scope and interpretation |
| --- | --- | --- |
| Existing operation, supplied outgoing inventory substituted | Unchanged | Original expected scope remains authoritative. Reject the replacement. |
| Two independent comparison fixtures with the same binding and different applicable manifests | Unchanged | Distinct expected scopes. |
| Staged and working-tree candidates interchanged | Different | Different |
| Attempt changed | Different | Different |
| Scanner policy changed under unchanged binding | Unchanged | Different |
| Ordinary policy alone changed | May remain unchanged | Ordinary planning changes independently. |
| Equal contents at two required occurrences | One generic work | Two distinct private occurrence obligations. |
| New authorised outgoing proposal set | New operation and attempt | Re-establish all relevant identities. |

The historical distinction remains supported by the published [scanner expectation](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/planning/index.ts#L134-L154), [scope construction](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/evidence.ts#L49-L75) and [history substitution tests](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/tests/git-history.test.ts#L281-L374).

### Selection product and intent

The planned pre-identity envelope has exactly:

- `version`, value 2.
- `status`, value `planned`.
- `scanner`.
- `plan`.

The inner pre-identity plan uses all the ordered plan fields except `id`.

The complete issued inner plan additionally contains `id`. Its task and support descriptor ordinals resolve through the subsequent derived identities. Those identities do not enter the pre-identity product.

The failed pre-identity envelope contains exactly `version`, `status`, `scanner` and `failureReceipt`. Encode the 192-byte PFV2 as 384 lower-case hexadecimal characters in this shared envelope. Retain the original binary receipt independently.

Both successful and failed envelopes have an independent issue observation. The scanner object has the same original instance inside the successful inner plan and outer envelope.

The assignment is issued only after the corresponding task or support identity and scope exist.

| Identity | Domain | Ordered dependencies |
| --- | --- | --- |
| Z | activation | Role constraint, original service, process, endpoint, executable, activation issuance F |
| SP | session-proposal | A, Zexec, Zrecover, compatibility, budget, expiry, issuance F |
| S | session | SP, registration, recovery acknowledgement, migration, membership, bootstrap closure |
| Rₐ | reservation | LA, S, backing, budget, expiry, issuance F |
| Wp | prospective-workload | LA, S, Rₐ, profile, issuance F |
| PB | physical-assignment | LA, Zexec, Zrecover, S, Rₐ, Wp, dispatcher, issuance F |
| MG | material-generation | PB, source captures, accepted transfers, actual destinations, correspondence, writer closure, custody |
| Held | held | Wp, MG, original domain and processes, guest, applicable child, materialisation, effective restrictions and hold observations |
| W | workload-authority | PB, Held, ordered proofs, M, K, I, recovery, charges, expiry |
| RR | release-right | W, Held, original actuator, authority, right F, expiry |
| RX | release-exercise | RR, actual irreversible event or prevention proof, original observation and time |
| Account | account | Role, issued header, ordered original packages, actual end and issuance |
| Basis | evaluation-basis | Selected actual input observations, complete channel collections, readiness, support and applicable original prefix |
| Call | evaluator-call | DR, Basis, evaluator, call issuance F and actual invocation observation |
| Result | evaluator-result | Call, aggregate bytes, actual issuance F and recognition observation |
| Seal | evidence-seal | Explicit sealed prefix and its applicable settlement and closure claims |
| Closure | decision-closure | DR, final reconciliation, applicable seals, settlement, retirement, remaining obligations and authority |
| Judgement | judgement | DR, Closure, exact decision bytes, irreversible decision act and issuance F |
| Publication | publication | Judgement, commitment checkpoint, PT, actual publisher, product and issuance F |
| Use | exercise | Publication, authenticated receipt, terminals, current eligibility, independent grant and actual irreversible event |

A record cannot contain the identity of its own later observation. Issuance is independently established before issue when included in a preimage. Actual recognition is later evidence.

For example, Result is constructed from the actual committed result and later recognition observation. The aggregate's original call D is available before the result is issued.

The selection body contains no selection identity, derived task identities, assignments, physical reservations or release rights.

## Shared and binary types, predicate dictionary and dispatch

Retain H and HJ as defined by [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) and [Canonical values and encoder domain](identity-and-selection.md#canonical-values-and-encoder-domain).

All shared references to D and F use lower-case hexadecimal text. A shared time is the exact object `{origin,ns}`, where `origin` is a D and `ns` is an unsigned canonical decimal string.

Binary logical time is the clock's logical D followed by its `u64` tick. Physical ledger time remains `R,u64`.

Use the following scalar domains.

| Domain | Binary representation |
| --- | --- |
| Mode | `u8`, staged 1, working-tree 2, full-history 3 |
| Subject | `u8`, scanner 1, ordinary 2, support 3 |
| Requirement | `u8`, required 1, advisory 2 |
| Candidate and operation | [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) enumeration |
| Phase | [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame), 0–16 |
| Condition | `u16`, defined below |
| Local subject ordinal | `u32` |
| Target ordinal | `u32` |
| Permission issuance | Non-zero F |
| Ordered logical identities | `u32(count)` followed by the D values |
| Nullable logical identity | Presence byte and D when present |

Use the shared model original binding and ten-field InvocationV2 without surplus fields. `scopeManifest` is a D. `historyManifest` is nullable under the shared model mode rules.

`G`, `GS`, `V` and `Q` use HJ. `O`, `A`, `CS`, `PC`, `PT`, Profile, DR, `I₀`, `SO`, `SG`, `C`, `N`, occurrence, `X`, `XS`, position, Selection, Receipt, partition, task, support and LA use the binary domains and order of [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding), subject to the type rules above.

An unqualified operand in that register is an earlier D. Collections occupying a single D operand have their independently retained typed collection identity. The canonical candidate value is `HJ("candidate-value",binding.run.candidate)`.

The scanner manifest is:

`HJ("scanner-manifest-v2",[C,N,mode,sourceGenerations,orderedOccurrences,mapping,historyManifest])`

Here `mode` is its JSON string, both collections are ordered arrays of D values, `mapping` is its earlier D and the history field is explicitly nullable. No assignment, generic scope or result may enter the manifest.

The ordered exact Q value is:

`[O,A,CS,V-or-null,plannerAuthority,implementation,predicatePermissions,issuance,deadline]`

`implementation` denotes the earlier implementation identity D. Each permission entry is `[classCode,conditionCode]`, both unsigned integers. Require strict ascending numeric pair order, no duplicates. A class-level permission cannot authorise an omitted condition.

`Q` may identify a failed attempted invocation with `V=null`. No such Q creates an established invocation.

### Predicate dictionary

The condition codes below apply within the specified class. Each renewed condition or independently applicable target has a separate descriptor.

| Class | Condition codes in ascending order |
| --- | --- |
| 1 Host | 1 release, 2 effective host admission, 3 continuing eligibility |
| 2 Tool | 1 catalogue and origin, 2 received bytes, 3 actual exposed material |
| 3 Runtime | 1 complete closure, 2 effective resolution, 3 mappings and providers |
| 4 Input view | 1 scope membership, 2 content, 3 ancillary context, 4 actual read-only projection |
| 5 Boundary | 1 network, 2 credentials, 3 read-only services, 4 read-only inputs, 5 data-only, 6 isolated project code |
| 6 Configuration | 1 lookup and absence, 2 interpretation, 3 findings threshold, 4 line length |
| 7 Observation | 1 process and terminal, 2 streams, 3 parser, 4 producer entitlement, 5 host delivery authority |
| 8 Recovery | 1 original control, 2 independent execution, 3 continuing recovery ownership |
| 9 Capacity | 1 prior commitment, 2 headroom, 3 retained obligations, 4 disposal |
| 10 Support | 1 applicability, 2 non-creation, 3 final proof |

Conditions involving multiple actual targets receive one descriptor per target, using the target ordinal to distinguish them.

The permission list constrains the permitted pairs. A selected descriptor additionally binds the exact target, issuer, verifier, requirements and applicability schedule.

The descriptor is the following exact array, in order.

`[classCode,conditionCode,subjectKind,localSubjectOrdinal,targetOrdinal,contractId,producerConstraintId,verifierConstraintId,routeTemplateId,originalRequirementsId,earliestPhase,recheckMask,lastPhase,deadline,authorityGeneration,revocationGeneration,adverseConsequence]`

Generation fields use canonical decimal strings. Phase mask bit `p` refers to phase `p`. Bits 17–31 are zero.

`adverseConsequence` is 1 technical, 2 execution authority, 3 evidence authority, 4 recovery, 5 capacity or 6 support.

The actual proof uses [Comparison, discovery, settings and task descriptors](identity-and-selection.md#comparison-discovery-settings-and-task-descriptors) ordered fields, with the descriptor D calculated under `predicate-v2`. Lists preserve descriptor order by class, condition, target and original ordinal.

A prospective proof cannot contain its own later verification or the future assignment that it is intended to authorise.

### Exact intent, dispatch and support preimages

The earlier permission to dispatch is:

`H("dispatch-permission",A || CS || PC || subjectKind:u8 || localSubjectOrdinal:u32 || reviewD || routeD || constraintsD || expiry || permissionF)`

Its authority binds the permitted operation, declaration and scope separately. It is a permission for a future identified dispatch. Its F is distinct from the actual dispatch F.

The following arrays are exact HJ preimages. An uppercase descriptive operand ending in `D` identifies an earlier retained typed original. The original's semantic membership must be checked in addition to the D.

### Ordinary intent

Use `execution-intent-v2` and precisely thirteen elements.

1. `binding`
2. `[policyResolutionD,provenanceD]`
3. `[targetD,partitionOrdinal,declarationD]`
4. `[scope,sources,contextInputs]`
5. `[entryIdentitiesD,modesD,contentsD,projectionD]`
6. `[contractId,reviewAuthorityD]`
7. `[settings,parserD]`
8. `[toolD,runtimeD,nativeConfigurationD,executionClass]`
9. `[orderedOperations,grantAssessments,ownershipD,operatorOptInD-or-null]`
10. `predicateDescriptors`
11. `[producerConstraintD,verifierConstraintD]`
12. `[routeD,deadlinesD,recoveryD,limitsD]`
13. `[dispatchPermissionD,2]`

`scope`, `sources`, settings and review operations retain the exact applicable shared model shapes. Entries, modes and contents must resolve in the order of the original scope and permitted ancillary membership. Context order is consequential.

Execution class is the shared string `data-only` or `isolated-project-code`.

### Scanner intent

Use `scanner-intent-v2`.

`[I₀,C,N,XS,canonicalOrdinal,occurrenceD,mode,policyD,toolD,runtimeD,processingD,projectionD,predicateDescriptors,PC,routeD,deadlinesD,recoveryD,limitsD,dispatchPermissionD]`

The permission's subject kind is 1.

The scanner position is derived as in [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding). Its executable scope is:

`HJ("scanner-execution-scope-v2",[Xᵢ,XS,occurrenceD,projectionD,scannerIntentD])`

Neither ordinary invocation establishment nor a planner return is an antecedent.

### Support intent

Use `support-intent-v2`.

`[binding,partitionOrdinal,omissionD,declarationOriginsD,impactD,reviewD,assessmentD,proofSpecificationD,predicateDescriptors,PC,routeD,deadlinesD,recoveryD,limitsD,dispatchPermissionD]`

The permission's subject kind is 3. The selected proof specification expressly prohibits payload authority.

Its derived scope is:

`HJ("support-scope-v2",[Hᵢ,partitionD,omissionD,proofSpecificationD,supportIntentD])`

### Actual assignment

Retain ordinary execution scope under `execution-scope-v2` as in [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding).

Construct LA for each subject only after the independently authorised actual dispatch and its reserved F are available.

Use the binary [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) operand order. The subject is respectively `Xᵢ`, `Tᵢ` or `Hᵢ`. The predicate collection is an ordered logical-identity collection. Requirement is mandatory for scanner and support.

Tag 17 records actual issued logical assignment. Earlier selection with no dispatch has a selected intent and no tag 17.

An actual dispatch, subsequent physical binding, workload and release are four distinct relationships. The earlier permission is never replaced retrospectively by a successful observed dispatch.

**Counterexample.** Changing only the permitted service target requires a new condition descriptor and applicable intent. An unchanged later workload digest cannot compensate for an earlier differing permission.

## Acquisition trace and partial operands

Apply [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) stage codes 1–15. Only stage occurrences 1–13 enter the attempted successful-construction trace.

The trace uses actual observed order. A stage may occur more than once. A historical acquisition may fail while the permitted widening route continues. A shared capture must identify its genuine earlier original.

Proposed record grammar:

| Field | Encoding |
| --- | --- |
| Stage code | `u8`, 1–13 |
| Occurrence ordinal | `u32`, zero-based |
| Subject | `D` |
| Disposition | `u8` |
| Opened and completed | `?T`, `?T` |
| Original capture | `r` |
| Acquired-original directory | `r` |
| Retained prefix | `r` |
| Absence proof | `r` |
| Failure observation | `r` |
| Predecessor occurrence collection | `r` |

Disposition values in order are acquired, verified-absent, failed, interrupted and shared. An attempted occurrence requires an opening. Completion is absent only for independently recorded interruption or uncertainty.

The separate stage applicability directory has thirteen ordered positions. Each contains stage code `u8`, applicability `u8`, first occurrence `u32`, occurrence count `u32` and basis `r`. Applicability values are attempted, not-reached and inapplicable. No occurrence uses the latter two values.

Where stages interleave, `first` and `count` index a stage-specific ordered vector of actual occurrence ordinals. They cannot imply chronological contiguity.

For the bounded comparison, allow at most 64 attempted occurrences, 64 predecessor relationships per occurrence, and 256 partial-original directory members. Require an earlier, pre-funded directory before accepting any occurrence that needs it.

Each partial-original member identifies:

- Attempted stage occurrence `u32`.
- Original kind `u16`.
- Actual original `R`.
- Attempted encoding or capture domain `u16`.
- Applicable bound `u64`.
- Actual established extent or lower bound `u64`.
- Extent interpretation `u8`, exact or lower bound.
- Continuing custody `R`.

These are proposed finite engineering bounds requiring owner disposition. Exceeding one prevents continued successful construction. Loss of an already indispensable original gives a locked result.

The PFV2 acquisition cut occurs immediately after the terminal observation that prevents successful construction. It includes that occurrence and all applicable preceding actual occurrences. Close outstanding overlapping activities by recording their actual partial or interrupted disposition.

The cut excludes failed-envelope issue, subsequent registration, direct receipt, selection, verification and recovery.

The failure observation identifies the failed occurrence, its failed operation, original basis, disposition, applicable bound and actual earlier retained extent. It cannot contain PFV2 or the future selection identity.

Retain the corrected PFV2 offsets:

| Offset | Bytes | Field |
| --- | --- | --- |
| 0 | 4 | `PFV2` |
| 4 | 2 | Version 2 |
| 6 | 1 | Failure reason |
| 7 | 1 | Actual failed stage |
| 8 | 4 | Flags |
| 12 | 4 | Attempted occurrence count |
| 16 | 32 | Planner operation |
| 48 | 32 | Closed acquisition trace |
| 80 | 32 | Independent failure observation |
| 112 | 32 | Bound scanner identity or absent |
| 144 | 16 | Reserved product issuance |
| 160 | 32 | Final partial-original directory or absent |
| **End** | **192** |  |

Flag bits 0–4 designate scanner binding, partial originals, encoding failure, structural-limit failure and byte-limit failure. Remaining bits are zero. A limit bit requires encoding failure. Record only the first effective refused limit. A successful encoding followed by an immutable construction fault does not itself establish a failed encoding.

An absent digest is zero-filled. Presence is established by the corresponding flag.

Use original failure classes 1–8 in order. The three alternatives of 8 retain the specific domain and traversal event.

| Reason | Terminal construction stage | Required distinction |
| --- | --- | --- |
| 1 | 1 | Invalid original request identity. Genuine unbound failure remains distinguishable from an absent invocation. |
| 2 | 2 | Incompatible policy provenance. |
| 3 | 3 or the actual failing acquisition stage | Acquisition exception or interruption with the true retained prefix. |
| 4 | 8 | Invalid acquired configuration. Earlier successful acquisition remains visible. |
| 5 | 9 | Invalid reviewed invocation evidence. |
| 6 | 10 | Invalid impact input, including inconsistent supplied comparison evidence. |
| 7 | 11 | Genuine scope-resolution failure. A synthetic issuer fault requires explicit fixture authority. |
| 8a | 12 | Failed resolved-work encoding. |
| 8b | 13 | Failed inner-plan encoding. |
| 8c | 13 | Completed encoding followed by failed immutable product construction. |

For reason 8 retain the attempted encoding domain, sources, actual refusal point, earlier successful encoding where present and retained prefix. Do not require a digest of a successful encoding that never existed.

If product issue itself fails at stage 14, preserve the issue attempt and reservation. There is no newly issued genuine failure envelope. Failure at stage 15 similarly preserves an issued product without fabricating selection.

## Encoding domains and occurrence identity

### Successful planning domains

Use [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) exact successful inner-plan fields, [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) successful and failure envelopes and the corrected support descriptor in [Assessment, typed integrity and evaluation time](evaluation.md#assessment-typed-integrity-and-evaluation-time).

`resolvedWork` is the ordered canonical array:

`[partitions,coverage,taskDescriptors,supportDescriptors]`

The pre-identity plan excludes `id`. The issued plan adds exactly `id`, whose value is the shared contract Selection identity in hexadecimal. The issued envelope contains that issued plan.

Perform the following independent checks in order.

| Domain | Product | Failure |
| --- | --- | --- |
| 1 | Resolved work | reason 8a, stage 12 |
| 2 | Pre-identity inner plan | reason 8b, stage 13 |
| 3 | Pre-identity envelope | reason 8b, stage 13 |
| 4 | Issued inner-plan encoding | reason 8b, stage 13 |
| 5 | Issued envelope encoding | reason 8b, stage 13 |
| 6 | Immutable successful product construction after all encodings | reason 8c, stage 13 |
| 7 | Failed envelope encoding and immutable construction | Independent failure-to-construct observation |
| 8 | Actual issue | Stage 14 |
| 9 | Direct receipt and selection | Stage 15 |

Every encoding domain independently applies 33,554,432 UTF-8 bytes, 2,000,000 value nodes and depth 64. The root is depth zero.

For each domain, traverse values in canonical order, preserving array multiplicity. At a value entry check node count, depth, type and structural validity in that order. Before emitting each successive canonical token, check its contribution to the byte total. An unsafe encoded token cannot be partially credited as successful.

When reporting the first failed extent, retain the actual emitted prefix, refused token or independently established size bound and precise failure type. A conservative prospective check may refuse an unaffordable commitment earlier. It cannot falsely report that a later encoder traversal occurred.

The independent domain checks are part of the v2 amendment. The [published encoder](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/plan-digest.ts#L6-L75) remains unchanged.

### Occurrence identity and original trace

Use actual opening order, numbered from zero, with at most 64 attempted construction occurrences. Reserve their directory and continuation backing before the first required opening.

Opening record:

`Q:D, ordinal:u32, stage:u8, subject:D, opened:T, predecessorCount:u16, predecessorOrdinals:u32[], openingF:F`

Predecessors must have opened earlier, remain in actual order and contain no duplicate ordinal. Where a stage requires a completed predecessor, independently verify its successful disposition before that stage can receive positive credit.

Derive:

`OccurrenceOpen = H("acquisition-open",logical opening record)`

A failure observation refers to this opening. It never requires the completed occurrence record.

Use the shared contract 88-byte maximum occurrence body for the subsequently closed record. The six references retain original capture, acquired directory, retained prefix, absence proof, failure observation and predecessor collection.

Disposition codes are acquired 1, verified-absent 2, failed 3, interrupted 4 and shared 5.

The thirteen 14-byte applicability entries retain their stage code, applicability, first vector index, count and basis. Applicability 1 attempted, 2 not reached, 3 inapplicable.

The stage vector contains a `u32` total followed by exactly that many `u32` actual occurrence ordinals, grouped in stage-code order, preserving opening order within each stage. An empty stage uses first index zero and count zero. Attempted entries require a non-empty range. Every attempted occurrence appears exactly once.

The actual chronological vector is separate. It has count `u32` and ordered opening identities, followed by their corresponding terminal record identities when established.

### Partial-original directory

Use the shared contract 33-byte entries and 256-member maximum. Directory order is occurrence ordinal, original kind, attempted domain, then independently observed acquisition order.

Original kinds are:

1. Request
2. Provenance
3. Snapshot or index
4. Configuration
5. Discovery
6. Historical comparison
7. Reviewed invocation
8. Scope or partition
9. Resolved work
10. Plan
11. Envelope
12. Encoding prefix
13. Acquisition stream
14. Original diagnostic or independent interruption observation

Domain zero means no applicability to an encoding domain. Domains 1–9 above retain their numerical codes. Extent interpretation 1 exact, 2 lower bound.

A member without an authenticated custody reference is insufficient where the original is indispensable. Missing data and a genuinely acquired empty extent remain different.

### Terminal failure and closure

Establish two immutable products.

**Failure cut** at the first independently identified terminal construction failure. It contains:

`Q, failedOpeningD, failureObservationD, cutSequence:u64, cutTime, chronologicalPrefixD, cutPartialDirectoryD, outstandingOpeningsD`

The chronological prefix includes every actual observed fact through that sequence. The outstanding list identifies every opened activity lacking a settled disposition at the cut.

**Acquisition closure** follows the cut. It contains:

`cutD, continuationD, finalOccurrencesD, applicabilityD, stageVectorD, finalPartialDirectoryD, remainingRightsD, closureObservationD`

Continuation is the protected ordered collection of all applicable later observations, including arrivals authorised earlier, prevention, interruption, custody and residual disposal.

`Trace = H("acquisition-trace",logical closure body)`

The PFV2 partial directory is the **final** directory. The cut directory remains separately recoverable through the trace.

The failure observation contains the earlier opening, failed operation, supplied original basis, original reason, applicable domain, applicable limit, observed extent or lower bound, effective sequence and discovery sequence. It cannot contain PFV2, Selection or any later issuance.

### PFV2

Retain [Acquisition trace and partial operands](identity-and-selection.md#acquisition-trace-and-partial-operands) offsets exactly.

| Offset | Width | Contents |
| --- | --- | --- |
| 0 | 4 | `PFV2` |
| 4 | 2 | Version 2 |
| 6 | 1 | Failure reason |
| 7 | 1 | Actual failed stage 1–13 |
| 8 | 4 | Flags |
| 12 | 4 | Attempted occurrence count |
| 16 | 32 | Q |
| 48 | 32 | Closed Trace |
| 80 | 32 | Original failure observation |
| 112 | 32 | Bound scanner or zero |
| 144 | 16 | Reserved issue F |
| 160 | 32 | Final partial directory or zero |

Total 192 bytes, represented as 384 lower-case hexadecimal characters in the failure envelope.

Flags retain the shared contract bits 0–4. Set encoding refusal only for an actual failed encoding. Structural and byte-limit flags are mutually exclusive. Set the first applicable failed limit only. reason 8c sets neither encoding nor limit bits.

A bound byte refusal with retained partial originals therefore has flags `17` hexadecimal. Its structural counterpart has `0f`. An otherwise identical immutable-construction failure has `03`.

Preserve all eight original failure classes and their stage restrictions.

Failure to construct the failure envelope creates no recursively issued failure. Failure of actual issue preserves the reservation and adverse original. Failure after issue preserves the genuine issued object and its actual registration state.

## Original openings, continuation and closure

Distinguish the opening owner and local ordinal from the final trace ordinal. A valid overlapping activity may outlive the first failure. Preserve the original cut, all later effects and the eventual closure independently.

### Original acquisition before the planner

An opening has its actual earlier owner. Some acquisitions precede Q.

Preserve [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) and [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch) except for the opening ownership rules below.

The protected order for a successful local scanner selection is:

`prior protection → O → A → CS → PC/PT/Profile → DR → I₀ → SO → SG → C → N → X → XS → Xᵢ`

The approved release, interpretation and any validity evidence used to establish these identities must precede the dependent act. The operation request in `O` is the original owner-authorised operation. It does not by itself prove that the ordinary planner has accepted the invocation request.

A source opening `SO` is owned by `I₀`. It uses [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) precise dependencies. The acquisition producing `SG` cannot depend on the subsequent ordinary invocation or `Q`.

Establish the generic scanner work and scope through [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding) and [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch). The manifest includes the accepted source generations, candidate, inventory, ordered occurrences, mapping and applicable history manifest. It excludes the subsequent assignment and result.

Establish `V` from the actual ten-field [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) invocation after its required scanner scope originals exist.

`Q` remains [Shared and binary types, predicate dictionary and dispatch](identity-and-selection.md#shared-and-binary-types-predicate-dictionary-and-dispatch) nine-element planner-operation preimage, with a genuine `V` or explicit null.

For an independently attempted establishment that fails before `V`, retain its actual earlier authority and failed original. `Q` with null `V` identifies the failed planner operation only. It grants no invocation or scanner recognition.

### Actual occurrence register

Use [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) stage codes without renumbering.

| Stage | Construction operation |
| --- | --- |
| 1 | Request identity |
| 2 | Independent policy provenance |
| 3 | Candidate source capture or verified import |
| 4 | Candidate configuration observation |
| 5 | Candidate discovery |
| 6 | Historical endpoint capture and discovery |
| 7 | Trusted configuration observation |
| 8 | Policy verification and resolution |
| 9 | Invocation authority and reviewed contracts |
| 10 | Planning context and impact verification |
| 11 | Scope, partition and support resolution |
| 12 | Resolved-work encoding |
| 13 | Plan encoding and immutable construction |
| 14 | Product issue |
| 15 | Direct receipt and selection |

Use an opening owner variant.

| Variant | Earlier owner |
| --- | --- |
| 1 | Operation or invocation-intent authority for original request establishment |
| 2 | Source opening `SO` for an original source acquisition |
| 3 | Planner operation `Q` for a planner-owned acquisition or operation |
| 4 | Established earlier construction operation for an independently authorised subordinate acquisition |

The opening preimage under `acquisition-open` is:

`ownerVariant:u8, ownerD, localOpeningOrdinal:u32, stage:u8, subjectD, opened:logicalTime, predecessorCount:u16, orderedPredecessorOpeningDs, openingF`

The predecessor order is actual dependency acquisition order. Require unique preceding openings and independently established successful dispositions wherever a successful dependency is necessary.

This replaces the occurrence's dependence on a universal earlier Q and permits a genuinely earlier source acquisition.

Each retained planner trace selects an ordered **construction membership** from these authentic originals.

- An original construction activity genuinely used by the planner enters once.
- A planner import is a distinct attempted operation when the planner independently performs an import, equivalence verification or ownership transfer.
- That import has its own opening, outcome and relationship to the exact earlier original.
- A mere reference to an already included original is not another operation.
- A scanner-only acquisition excluded from the planner's construction history remains a separate scanner antecedent.
- An independent reacquisition, even of equal bytes, is another occurrence.
- Successful operations, unsuccessful attempts, verified absence, interrupted activity and genuine shared operations all count when applicable.
- A known inapplicable or unreached stage supplies an applicability entry and no attempted occurrence.
- Stages 14 and 15 have their own records outside the construction count.

Select chronological ordinals for the trace in opening order, beginning at zero. Bind each local ordinal to its opening identity. Earlier opening identities retain their own original issuance and owner throughout.

Use [Acquisition trace and partial operands](identity-and-selection.md#acquisition-trace-and-partial-operands) closed 88-byte maximum occurrence body and dispositions 1–5. For disposition 5 the original-capture relationship must resolve to an earlier acquired or verified-absent original with an independently established equivalence and continuing custody relationship.

The acquired directory is an established typed collection, including when empty. Absence of an indispensable directory is a failure.

For a complete trace, require each of the thirteen 14-byte applicability entries. Preserve the typed contract stage-wise vector of occurrence ordinals. Its body is `u32(count)` followed by `count` `u32` ordinals. Attempted entries partition this vector exactly. The chronological order remains separately recoverable.

The maximum remains 64 construction occurrences, 64 predecessor relationships per occurrence and 256 partial-directory members. The thirteen applicability entries occupy 182 bytes. A full partial directory occupies 8,448 member bytes before its collection wrapper.

### Exact cut, continuation and closure

Use the following new logical identities, with original `R` operands replaced by their verified logical identities and nullable references encoded explicitly.

| Domain | Ordered preimage |
| --- | --- |
| `trace-membership` | Construction authority, count `u32`, ordered pairs of trace ordinal `u32` and opening D |
| `acquisition-failure` | Opening D, operation D, original basis D, reason `u8`, domain `u8`, applicable limit code `u8`, bound `u64`, observed extent `u64`, interpretation `u8`, effective sequence `u64`, discovery sequence `u64` |
| `trace-prefix` | Membership through cut D, `u32` observed count, actual ordered observation Ds |
| `partial-directory` | `u32` count and [Acquisition trace and partial operands](identity-and-selection.md#acquisition-trace-and-partial-operands) ordered members in logical form |
| `acquisition-cut` | Q or earlier construction authority, failed opening, failure observation, cut sequence `u64`, cut logical time, chronological prefix, partial directory at cut, ordered outstanding openings |
| `acquisition-continuation` | Cut D, `u32` count, ordered subsequent actual observation Ds |
| `acquisition-closure` | Cut, continuation, final membership, ordered closed occurrence Ds, applicability directory, stage vector, final partial directory, residual rights, independent closure observation |
| `acquisition-trace` | The logical closure body in the immediately preceding row |

For a pre-Q cut, retain its genuine earlier authority. The subsequent trace association with Q is a distinct earlier-than-PFV2 observation. It cannot change the earlier cut.

Partial-directory order is trace ordinal, kind, domain, acquisition sequence. Preserve the typed contract fourteen kinds and extent interpretations. Within one acquired source, additional authorised extents append their own original members. Do not replace the cut's observed earlier extent.

A failure-to-construct observation is about the preceding attempt. It cannot require the completed occurrence that refers back to it.

A genuinely continuing, independently contained diagnostic obligation can survive closure. An actionable construction capability capable of altering the attempted acquisition prevents definitive closure.

| Sequence | Stage | Trace ordinal | Observation |
| --- | --- | --- | --- |
| 98 | 1 | 0 | Request identification established |
| 99 | 2 | 1 | Provenance established |
| 100 | 3 | 2 | Candidate acquisition opens |
| 101 | 7 | 3 | Trusted acquisition opens |
| 102 | 3 | 2 | Candidate prefix |
| 103 | 7 | 3 | Trusted prefix |
| 104 | 3 | 2 | Terminal candidate acquisition failure |
| 105 | 7 | 3 | Further previously authorised trusted extent |
| 106 | 7 | 3 | Independent prevention |
| 107 | 7 | 3 | Interrupted acquisition and final accounting established |

The cut is 104. The trusted opening remains outstanding there. Sequence 105 belongs only to the continuation and final directory. Closure is 107 on the stated prevention premise.

The complete attempted count is **four**. The two-acquisition subtrace has count two. It is not the complete PFV2 population.

For this four-stage example the grouped vector is `[0,1,2,3]`. Stages 1, 2, 3 and 7 each have one entry at vector indices 0, 1, 2 and 3 respectively. Local stage 6 is independently inapplicable. Other otherwise applicable stages remain unreached.

Require a separate earlier independent scanner source, inventory and expectation for the bound-scanner version. An ordinary reacquisition exception can coexist with that scanner's independently established success.

If the failing acquisition was the only indispensable source for the proposed scanner inventory, that successful inventory and its scanner success cannot be established.

The latter distinction is consequential. An independent scanner obligation survives ordinary planning failure. A missing scanner original cannot be supplied by the requirement that scanning remain independent.

### PFV2 and encoding limits

Retain [Encoding domains and occurrence identity](identity-and-selection.md#encoding-domains-and-occurrence-identity) nine ordered domains and PFV2 offsets.

The fixed receipt occupies 192 bytes. Its shared representation has 384 lower-case hexadecimal characters.

| Flag bit | Meaning |
| --- | --- |
| 0 | Bound scanner |
| 1 | Retained partial-original directory |
| 2 | Actual encoding failure |
| 3 | First failure is structural-limit excess |
| 4 | First failure is byte-limit excess |

The first applicable failed encoding domain and precise traversal event govern. At value entry check node count, depth, type and structural validity in that order. Check cumulative bytes before emitting each successive token.

Structural and byte-limit flags are mutually exclusive.

- Bound acquisition failure with partial originals gives `03`.
- Bound structural-limit failure with partial originals gives `0f`.
- Bound byte-limit failure with partial originals gives `17`.
- Successful encoding followed by immutable construction failure gives `03` on the same binding and partial-original premises.

The existing non-empty object insertion costs 72 bytes and one value node. A pre-identity envelope of 33,554,360 bytes reaches exactly 33,554,432. A pre-identity envelope of 33,554,361 reaches 33,554,433.

A full-size inner plan can already fail in the pre-identity enclosing envelope. The independent domain order prevents misreporting that failure as a post-insertion limit.

Retain actual failed-envelope construction, issue failure and post-issue receipt failure as separate observations. There is no recursive failure-envelope construction.

The [published plan encoder](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/plan-digest.ts#L6-L75) retains its existing interpretation.

## Commissioning and stage membership

Before opening an operation, independently establish the original commissioning relationship.

Its logical fields are opening owner, original purpose set, commissioning authorities in purpose order, actual subject, authorised operation, scope, actual activity class, required dependencies, earliest authority, expenditure limit and observation authority.

The permitted purposes are scanner acquisition, ordinary construction, or both. Later use cannot retrospectively add a purpose.

| Actual history | Scanner antecedent | Planner construction count |
| --- | --- | --- |
| Scanner-only acquisition | Yes | 0 |
| Planner-only acquisition | No, unless separately imported | 1 |
| Genuinely commissioned shared acquisition | Yes | 1 |
| Reference to already established applicable original | Existing original | 0 additional |
| Actual later independent import, equivalence check or ownership transfer | Original retained | 1 per actual operation |
| Separate reacquisition, including equal bytes | Separate actual original | 1 where commissioned for planning |

A jointly commissioned original has one original opening and identity. Each applicable trace contains its own independently checked membership association. The same activity cannot occupy two positions within one construction trace.

For an earlier acquisition commissioned jointly, use the genuine earlier operation or source-opening authority. Associate it subsequently with Q. A later-issued Q cannot supply the earlier authority.

Sort each complete trace by actual opening sequence. The stage-specific vector contains each applicable chronological ordinal once, grouped by stage and then opening sequence. Applicability reasons resolve against the earlier commissioning relationship.

Preserve the 64-operation limit, 64 earlier dependencies per operation, thirteen applicability entries and 256 partial-original members.

The original evidence model overlap remains four openings. Its trusted observation at 105 belongs exclusively to the continuation and final directory. An outstanding actionable acquisition capability prevents final closure.

## Physical first failure and deadline crossing

Retain commissioning before opening, separate trace membership, actual imports and the limits of 64 construction operations, 64 earlier dependencies per operation, thirteen applicability entries and 256 partial members.

Use the following **88-byte physical first-failure body** under the acquisition-failure interpretation.

| Offset | Width | Ordered fields |
| --- | --- | --- |
| 0 | 8 | Revision `u16`, reason, domain, limit, quantity, interpretation and reserved zero, each remaining field `u8` |
| 8 | 16 | Opening, attempted operation, original basis and supporting observation, four `R` |
| 24 | 16 | Applicable bound and observed quantity, two `u64` |
| 40 | 16 | Effective sequence and discovery sequence, two `u64` |
| 56 | 24 | Effective time and discovery time, two `T` |
| 80 | 8 | Effective and discovery clock-conversion relationships, two `r` |

Use revision 1 of this proposed body. The logical acquisition-failure identity includes the same substantive operands, with verified logical references and clocks. It excludes the subsequent receipt, closure and selection.

The opening resolves its genuine earlier commissioning authority, purposes, scope, stage and subject. The operation identifies the attempted activity. The basis resolves its applicable original requirements and limit selection. The supporting observation establishes the actual failure, previous successful extent, refused input or independent interruption.

If the attempt never obtained authority to open, retain the corresponding unauthorised or prevented attempt. Do not manufacture a construction opening to supply this body.

### Limit and quantity dictionary

| Limit | Permitted quantity | Bound |
| --- | --- | --- |
| 0 | 0 none, or 1 independently observed byte extent | Absent |
| 1 | 1 canonical encoded bytes | Applicable encoding maximum |
| 2 | 2 entered value nodes | Applicable node maximum |
| 3 | 3 depth, root zero | Applicable depth maximum |
| 4 | 4 populated original members | Earlier selected table or collection maximum |
| 5 | 5 acquired original bytes within the identified acquisition region | Earlier selected acquisition maximum |
| 6 | 6 distinct earlier predecessor relationships | Applicable predecessor maximum |
| 7 | 7 elapsed snapshot-acquisition nanoseconds or 8 elapsed historical-acquisition nanoseconds | Earlier selected acquisition deadline relative to its genuine opening |

For this amendment, class 7 is closed to those two elapsed quantities. [Primitive types, clocks and digest frame](catalogue.md#primitive-types-clocks-and-digest-frame) supplies respective maximum intervals of 30 and 15 seconds, intersected with earlier applicable deadlines. No other quantity enters through a generic extension code. A distinct quantity requires a revised selection.

The bound field is zero-filled when absent. A selected zero bound remains present through its non-zero limit code. Interpretations are 0 absent, 1 exact, 2 lower bound and 3 unavailable. Absent and unavailable quantities have zero-filled observations. Only absence uses quantity code zero. Exact zero requires a real observation.

A limit excess requires an independently established crossing. For inclusive size limits the exact value or proven lower bound must exceed the bound. For expiry the deadline is exclusive. An inconclusive lower bound cannot establish the crossing. Preserve a prospective safety refusal as such.

Domain zero applies outside the nine [Encoding domains and occurrence identity](identity-and-selection.md#encoding-domains-and-occurrence-identity) domains. Retain [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) original eight reason classes and their stage applicability. Later failure-envelope construction, issue or direct-selection failures remain distinct adverse observations at domains 7–9. They cannot retroactively replace the original failure or recursively generate a new PFV2.

Apply [Original openings, continuation and closure](identity-and-selection.md#original-openings-continuation-and-closure) first-failure traversal within the actual applicable encoding domain. A simultaneous node, depth and byte problem cannot select a later byte check ahead of the first failed structural check.

### Time and placement

Both times and both sequences are mandatory for a definitive first-failure observation. A zero conversion reference requires the individually verified canonical clock origin. Otherwise require the preceding applicable tag 110 and its valid interval, direction and uncertainty. Preserve actual discovery order even where a subsequent observation establishes an earlier effective time.

The failure receipt remains 192 bytes, flags at offset 8, four-byte actual occurrence count at 12 and final partial-directory identity at 160. Construction, actual issuance and direct selection are separate subsequent facts.

The 88-byte failure body retains four separate earlier operands.

| Operand | Earlier source |
| --- | --- |
| Opening | Actual construction opening at C5 field 0, with [Original openings, continuation and closure](identity-and-selection.md#original-openings-continuation-and-closure) owner variant |
| Attempted operation | Actual earlier operation description and attempted activity, bound to its stage, subject and applicable owner |
| Original basis | Earlier independently selected requirements, authority, limit and applicability for that attempted activity |
| Supporting observation | Actual crossing, refusal, previous achieved extent or independently observed interruption |

An opening's commissioning authority at field 1 can supply the applicable basis only where that genuine original contains the complete selected requirements. An original subject at field 3 can supply the attempted-operation relationship only where it actually identifies that operation. Neither substitution follows from a shared stage number.

Where the two operands are independently new, give them separate original locations.

Retain the distinction between effective and discovery sequences and times, the selected zero bound, actual empty acquisition and absent quantity. An uncertain mapped expiry cannot establish a proved timely observation or a proved exact crossing. The published [plan encoder](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/adapters/plan-digest.ts#L6-L74) confirms the importance of structural checks on value entry and cumulative byte checks during emission.

**Physical and logical directories.** Each [Acquisition trace and partial operands](identity-and-selection.md#acquisition-trace-and-partial-operands) partial member contains two four-byte original references. The physical member remains 33 bytes. The physical maximum including the count is:

```math
4+256(33)=8,452.
```

The two subextents `[0,8452)` and `[8452,16904)` are physical directories. Each indexed original and custody relationship remains independently necessary.

For logical identity, replace the two populated references by their independently verified 32-byte logical identities. A materialised logical member then occupies 89 bytes and a maximum expanded directory occupies:

```math
4+256(89)=22,788.
```

The proposal uses independent ordered traversal of the protected physical members and their earlier originals using the [logical conversion](catalogue.md#storage-membership-and-binding). This avoids retaining an additional full expanded directory. It still requires bounded traversal work, actual access, verified chronology and custody. A reader needing a separately retained expanded copy must reserve it separately.

Retain the cut, subsequent continuation, final directory and 192-byte PFV2 as distinct products. A later acquired extent cannot rewrite the cut. A failure during failure-envelope construction cannot replace the original failure or recursively create another envelope.

An opening, attempted operation, independently applicable original basis and supporting observation are separate relationships. A genuine earlier commissioning record can supply an operand only when it contains the necessary substantive original.

The historical review recorded the 88-byte failure carrier, the two 8,452-byte physical directories and the 22,788-byte maximum directly expanded logical directory. The latter follows from replacing two four-byte references in each 33-byte member with two verified 32-byte logical identities.

Independent bounded traversal is preferable where actual earlier originals remain accessible. Preserve its work, custody and verification costs.

## Direct selection and recognition

The selection authority recognises one pending invocation and one actual planner operation. It consumes that selection opportunity by establishing the immutable association with the exact issued original.

Separately record pending, consumed predecessor, selected successor, rejected selection, verified original absence, lost original and revocation.

The successor permits one consequential evaluation opportunity per decision reservation. Selection and evaluation have separate rights.

Apply this verification order:

1. Invocation recognised.
2. Submission present.
3. Genuine issuer membership.
4. Exact selected original.
5. Supported outer version.
6. Scanner identity and binding.
7. Genuine compatible planning failure.
8. Supported successful inner version.
9. Binding, policy, platform, registry and inner scanner-instance relationships.
10. Canonical plan identity.
11. Resolved work and semantic references.

Apply the recognition statuses and reasons in [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure).

For a valid selected failure, the successor additionally verifies the receipt grammar, earlier acquisition cut and actual failure relationship at step 7. A malformed purported receipt cannot become a recognised planning failure. Its verification result is `invalid/plan-references`, with its genuine issue and selection observations retained where applicable.

An unbound identity failure with no recognised invocation stops at step 1.

A selected product whose submission is independently absent gives `missing/plan-missing`. An unavailable indispensable selected original also prevents a definitive private judgement until its custody is resolved.

### Recognition and ordinary availability

Retain [Direct selection and recognition](identity-and-selection.md#direct-selection-and-recognition) eleven-step recognition order and [Acquisition and genuine failure](identity-and-selection.md#acquisition-and-genuine-failure) exact status and reason codes.

The original object relationship must be verified before reading purported envelope contents. The selected successor has the actual direct receipt. A consumed predecessor remains recognisable without that receipt.

The distinction is established by the [published selection mechanism](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/planning.ts#L74-L106) and [verification precedence](https://github.com/lloydsmart/ci-workflows/blob/01c6ddbc9432ea2a3e125bb4a3a51fcf18d92cd4/src/core/results/planning.ts#L216-L263).

An established genuine failure at priority 7 requires the actual earlier issue and valid failure receipt. A structurally invalid PFV2 gives `invalid/plan-references` at that step.

Apply the following when the independent scanner otherwise passes.

| Original history | Planning result | Flags | Mask | A |
| --- | --- | --- | --- | --- |
| Genuine verified plan, no ordinary obligations | Planned | `3f` | `00` | 370 |
| Pending invocation, absent submission | Missing | `36` | `01` | 370 |
| Consumed predecessor, absent submission | Missing | `36` | `01` | 370 |
| Genuine bound selected failure | Planning-failed | `3e` | `01` | 370 |
| Selected original, clone submitted | Planner-unverified | `3e` | `01` | 370 |
| Other genuine return submitted | Planner-not-selected | `3e` | `01` | 370 |
| Unrecognised invocation, empty channels | Invocation-unverified | `02` | `41` | 224 |
| Same with previous scanner pair | Invocation-unverified | `02` | `61` | 224 |

The unbound reason 1 is `invocation-unverified` without a recognised invocation, or `scanner-mismatch` when a recognised invocation genuinely selected that unbound failure.

An indispensable lost selected original independently locks the private judgement even where the supplied generic submission has the same missing-envelope projection as an independently proved non-delivery.

### Successor selection

Implement the approved Strategy C direction through a separate, versioned authoritative selection.

The shared sequence is

```math
O\rightarrow A\rightarrow CS\rightarrow PC,PT\rightarrow Profile
\rightarrow DR\rightarrow I_0\rightarrow SO\rightarrow SG\rightarrow C
\rightarrow N\rightarrow X\rightarrow XS\rightarrow X_i.
```

The meanings and ordered identity bodies are [Shared order and exact scanner binding](identity-and-selection.md#shared-order-and-exact-scanner-binding), amended by the approval and physical rules below.

`Profile` is the authenticated operational restriction for this exact attempt. `I₀` is the original invocation intent. Neither can be supplied by a future capture, comparison or planner receipt.

The independent scanner has its own original candidate, policy, inventory and scope. Failure to construct the ordinary selection cannot erase an established scanner obligation.

The ordinary path then establishes the actual invocation, planner operation `Q`, genuine authoritative selection, direct receipt and independently verified selection.

Retain the actual current discovery and policy rules. Candidate material, executable configuration, project operations, plugins and tests remain distinct authority classes. Policy must establish ownership, provenance, applicable settings and opt-in independently of candidate content.

Committed candidates require actual applicable endpoints. A staged or working-tree candidate uses its actual discriminated source identity. A known empty comparison is a genuine result. An unavailable comparison widens impact conservatively within existing authority, preserving its failure and the scanner.

Select every task and every support obligation, including successfully supportable obligations, before claiming live readiness.

The logical selection contains:

- Invocation and exact planner operation.
- Discovery, impact, selection and policy originals.
- Ordered partitions and actual per-source settings.
- Every task, support obligation and non-task coverage outcome.
- Static dispositions, allowed live predicate classes and producer constraints.
- Intent where applicable and selected logical assignment authority.
- Independent scanner expectation.
- Canonical pre-identity bytes, issuance and direct original receipt.

A direct receipt requires the actual selected object, applicable issuer, recipient, invocation, purpose and consumption. A distributed selection requires a preselected different identity contract, authentic issuance, unique consistent publication and independent reconstruction of the same complete selection.

A distributed reconstruction is unavailable as a recovery substitute for lost direct identity.

### Failure construction

Retain [original openings](#original-openings-continuation-and-closure), the [exact cut](#exact-cut-continuation-and-closure) and [physical first failure](#physical-first-failure-and-deadline-crossing).

Every commissioned construction occurrence has a prior opening, original operation, applicable predecessors, basis, acquisition, processing, closure or interruption, and custody.

An existing source acquired independently for scanning is an earlier original. Its actual verified import into the planner is a separate construction occurrence.

The failure cut contains the first established failure, completed earlier acquisitions, actual incomplete openings and preservation up to that cut. Subsequent acquisitions enter the continuation and final directory. They cannot modify the original cut.

Use the 88-byte tag-135 failure body and 192-byte PFV2, including the nine registered encoding domains, the actual failed traversal event and the original partial references.

The 33-byte physical partial member retains both references. Its logical traversal occupies 89 bytes.

Preserve structural and byte-limit precedence. The pre-identity insertion cost remains 72 bytes and one value node. An issued aggregate or genuine failure cannot be reclassified through a more convenient smaller failed-input representation.

There is no recursive generation of a failure envelope when failure-envelope construction itself fails.

# Phase B.1 — execution specification and synthetic sessions

**Proposed mechanisms.** This is semantic evidence for the [first Phase B task](redevelopment-qualification.md#first-phase-b-task). [ADR-0013](../adr/0013-execution-sessions.md) still requires feasibility evidence and owner approval. The model checks claims in memory. It has no launcher, production authority, privileged component, wire format or hosted authentication. [ADR-0011 isolation](../adr/0011-execution-isolation.md), exact host admission and the [frozen Python baseline](internal-execution.md#pr-27-hosted-completion) remain in force.

Two static assignments share a protected runtime in the model. Each still needs its own original objects, fresh verification, single release, observations and retirement. The gate rejects both apparent successes after a shared failure. The separate scanner remains accountable even if the planner never returns.

The [historical manual workflow](../../.github/workflows/oci-workload-lifecycle.yml#L147) pins a manifest over tracked sources, scripts, tests and dependency inputs. Tracking new TypeScript files changes that digest. Preserve the historical pin and interpret the [PR #27 result](internal-execution.md#pr-27-hosted-completion) at its recorded revision only.

## One effective workload

The [portable schema](../../src/core/experimental/specification.ts) uses two versioned records and a final binding. The [fixture coordinator](../../tests/fixtures/sessions/attempt.ts) owns the immutable assignment table. Only trusted TypeScript chooses commands, conditions and expectations. The [trace](../../tests/fixtures/sessions/trace.ts) supplies observations separately. A future protocol could represent large immutable values by verified references.

| Protected intent | Meaning and independent check required |
| --- | --- |
| `synthetic-session-v1` | The planning binding identifies repository, event, tested snapshot, attempt-specific invocation, registry and platform commit. Bind the explicit attempt number and assigned job to that invocation. Identify coordinator, backend, recovery, guest and profile together. Verify signed source correspondence, actual installation and effective host under [ADR-0014](../adr/0014-native-distribution.md). The fixture uses invented component identities and an exact synthetic host. |
| Session resources | Bind a fresh session, original domain, supervisor and recovery activations, host, trust domain, protected instance, capacity and absolute deadlines. Share only within one compatible session. Static and scanner sessions have disjoint peers and stores. Project execution has no representation in this trial. |
| Runtime | Bind catalogue descriptor, artefact, writer domain, selected tool digest, ABI and ordered layout. Each regular member has a role, path, mode, length, digest and permitted dependency edges. Resolve loaders, libraries, helpers, programs, modules, data and configuration only within that closure. Missing, extra, writable or implicitly discovered dependencies invalidate the view. The example interpreter takes an explicit program which references one module. Acquisition, resolution and execution still need proof. |
| `synthetic-workload-v1` | Reference the session. Name the workload, expiring reservation, absolute completion deadline, opaque intent commitment and ordered inputs. Preserve path, role, mode, length and digest. History contributions retain edge and starting line, including an explicit empty comparison. A live implementation must recheck projected bytes, layout and original objects against the retained evidence. |
| Command and boundary | The executable indexes one runtime file. Supply complete literal argv including argument zero, interpreter program position where applicable, exact environment, working directory, closed input and private output streams. No implicit search, shell fallback, ambient environment or extra descriptors. Require sealed runtime, read-only non-executable inputs, separate bounded scratch, reviewed runtime execution only, no network, credentials or project code. Retain the [existing isolation requirements](execution-isolation.md#runtime-filesystem-and-access-controls). |
| Limits and observations | Bind CPU budget, memory, zero swap, tasks, scratch bytes and inodes, stream and combined output caps. Require held boundary and release recheck, exec, wait, first stop, separate EOFs, usage, input consumption and original retirement. The host must establish effective enforcement as well as observed use. |
| Assignment and release | `specificationId` commits to the effective specification. `selectionId` adds the selected plan ID and exact work expectation, or a null plan and independent scanner expectation. `releaseId` adds the checked held boundary, including original leaf, view, scratch, streams and material. Acceptance requires the authorised peer and legal state. Knowing a digest conveys no authority. |

The [assignment checks](../../src/core/experimental/assignments.ts) reuse [planning](validation-planning.md) and [v1 work identities](execution-evidence.md#identities-and-producers). The provisional assessment has no established controls. Compare its binding, impact including both endpoints, configuration, effective policy and provenance, partition and settings, review, grants, captured inventory and projections against the verified final return. The trial permits no requested operations. A changed projection requires withdrawal. Only `verifyPlanningOutcome` and `taskExpectation` on the selected ready work supply the ordinary final identity.

Before crediting any observations, the [protected table check](../../src/core/experimental/expectations.ts) reconstructs the expected work from the retained inputs. A locally consistent replay can still describe the wrong work. The check covers three relationships.

- The caller's established binding and decimal attempt suffix determine the permitted session and job attempts. Check the assigned planner route separately. Derive each synthetic session identity from the seed, binding, ordered intents, domain and ordinal. Verify the component set, role assignments, original objects and per-session workload and reservation identities. Require distinct routes and peer references within the attempt. Deterministic fixture names give no evidence of live freshness.
- Account for each selected task exactly once in the static domain. Check plan ID, complete work expectation, intent, runtime, ordered input projection, literal command, restrictions and required observations. The scanner has its own domain and a null plan. Recheck its expectation against the established policy, tested commit and full history manifest, including the projected inputs. The check uses the same selection logic before and after planner selection without resolving policy again.
- Check positive safe integer budgets, zero swap, scratch within memory, combined output within the sum of stream caps, cumulative CPU and workload capacity, space for each serial slot with its runtime, and separate recovery headroom. Require ordered absolute deadlines. The lifecycle also checks capacity at admission and preparation.

An invalid table withholds the affected domain's evidence. An ordinary selection or planner routing failure still permits independent scanner reconciliation. These are controls for mistakes by trusted construction code. The model assumes protected coordinator inputs, including the original inventory, scanner history, component review and private planner receipts. It supplies no wire decoder, runtime closure resolver or native admission check.

**Serial planning assumption.** One plan needs conditions for both contracts before either payload runs. The fixture supplies planning-time worker assurances synthetically, then checks each actual held workload separately. Each `select` applies the same selected return. The first hold says nothing about the second. A real coordinator would have to establish adequate assurances in advance or secure multiple expiring reservations before selection. The latter may require resources for several simultaneous holds. Neither option is qualified.

The [original process request](process-execution.md) and [frozen runtime manifest](internal-execution.md#preparation-and-selection) overlap on command, working directory and environment. The ordinary and scanner adapters also each bind leases to activations and parse combined terminal evidence. In this proposal the effective specification owns invocation details once, the two assignment paths converge on one lifecycle, and completion and both retirements are separate. Retain [verified provisioning and private transfer](tool-provisioning.md), [snapshot identity](repository-snapshots.md), registry, planner receipts, authority checks, independent scanner, reviewed parsers and evaluator. No shared contract or frozen implementation changes.

## Ownership and freshness

The table describes proposed live obligations. Receiver-established object references stand in for peers in the model. Deterministic fixture IDs make mutations reproducible. Even identical labels from another fixture instance lack the right references. A digest commits to contents. Authentication must independently establish who supplied them.

| Identity | Issuer and independent verifier | Freshness, owner and allowed recipients | Expiry or invalidation |
| --- | --- | --- | --- |
| Immutable release | Release authority → installer and coordinator | Signed full revision and component set. Installer supplies verified identities to trusted peers across runs. | Withdrawal, mixed build, target or correspondence failure. Grants no task authority. |
| Verified cache entry | Approved cache writer → provisioner | Writer domain and exact artefact. Protected provisioner rechecks provenance and bytes on every restore and use. | Writer, descriptor or byte mismatch. A cache path cannot identify protected files. |
| Protected runtime | Provisioner and execution host → supervisor and coordinator | Fresh sealed instance for one session. Only verified read-only views reach workloads. Recheck before reuse. | Identity or protection loss affects every user. Require observed disposal. |
| Invocation and attempt | Trusted caller and repository adapter → planner, scanner and gate | Fresh run and attempt, tested identity, approved policy source, platform, comparisons and independent inventory. Protected coordinator owns selection through evaluation. | Changed caller, scope, provenance, retry or incomplete attempt. No cross-run result reuse. |
| Job and producer | Trusted scheduler and delivery receiver → evaluator | Actual activation, role and attempt checked separately from delivery origin and status. Only assigned coordinator and gate receive routing authority. | Wrong job, role, attempt, duplicate, partial rerun or unverified delivery. |
| Session and reserved capacity | Assigned coordinator and supervisor → independent recovery holder | New original domain and activation pair per admitted host and domain. Holder controls the original before admission with its own deadline and headroom. | Close, expiry or shared loss fences admission. Keep uncertain resources charged. |
| Provisional preparation | Planner projection and coordinator → assigned supervisor | Reservation for one intent and bounded slot. Expose only approved projections to the helper. | Selection drift, withdrawal, cancellation or expiry. No release right. |
| Workload and held readiness | Supervisor → coordinator and recovery holder | New original leaf, input view, scratch, output pipes and control identities. Verify live state before selection and at release. | Changed objects, limits, material, lease, peer or boundary. Never transfer to another leaf. |
| Final selection and release | Protected coordinator → supervisor at the held boundary | One selected task or independent scan, same reservation and specification. Consume once. The payload receives no control channel. | Consumption, withdrawal, loss of readiness, stop or deadline. |
| Native completion and output | Supervisor → assigned coordinator and reviewed parser | Original exec and wait, resource readings, streams and consumption witness for this release only. Only the parser may borrow complete raw bytes. The gate receives bounded facts. | Missing, late, contradictory or misattributed evidence prevents acceptance. Preserve earlier failures. |
| Workload retirement | Independent holder → coordinator and evaluator | Prove original leaf empty and removed, scratch cleared. Release its slot against matching proof. | Substitution, interruption or uncertainty withholds credit. Never closes the session. |
| Session retirement | Independent holder → protected evaluator | After closure, prove original domain empty and removed and protected material disposed. Reconcile the whole attempt. | Loss, deadline, contradiction or missing proof invalidates session success. Cannot fill a missing workload record. |

## Transitions and refusal

[Message roles](../../src/core/experimental/events.ts) and [serial replay](../../src/core/experimental/lifecycle.ts) define one bounded trace per session. Every event checks its receiver-established sender, monotonic sample and session. Workload events must address the current original assignment. A refusal blocks success and further starts. Continue processing permitted observation and cleanup so evidence survives failure.

| Event and issuer | Prerequisite and effect | Typical refusal |
| --- | --- | --- |
| `arm` from recovery, then `admit` from supervisor | Independently held original controls, correct recovery deadline and activation, matching session, installation, host, reverified files and protected instance. | `identity`, `producer`, `capacity` |
| `prepare` from coordinator | Open session, next unused assignment, no active workload, exact specification, unexpired reservation and sufficient resources. Reserve one leaf. | `order`, `capacity`, `deadline` |
| `held` from supervisor | Verify the live helper, leaf, input view, streams, scratch, runtime, command, restrictions and limits against the [expected measurements](../../src/core/experimental/observations.ts). | `readiness` |
| `select` from coordinator | Apply the final authority to this held specification. | `selection` |
| `release` from supervisor or `withdraw` from coordinator | Consume the selection once after a fresh exact recheck. Withdrawal is possible from preparation through selection and permanently closes that reservation. | `release`, `order` |
| `exec` and `complete` from supervisor | Check the executed image and release. Accept one attributed terminal observation after exec, or explicit exec failure without a payload exec. | `identity`, `completion`, `invalid-record` |
| `retire` from recovery | After completion, withdrawal or a fence, prove original leaf retirement independently. Only then can a healthy session prepare its next workload. | `workload-retirement` |
| `close` then `retired` from recovery | Stop admission and prove enclosing retirement independently. Forced cleanup is possible even with missing completion. | `order`, `session-retirement` |
| `cancel` or `loss` from trusted host | Latch cancellation or loss of coordinator, supervisor, recovery, material or containment. Fence the whole session, including previous successes. Reject later evidence from a lost actor. | `cancelled`, `coordinator`, `supervisor`, `recovery`, `material`, `containment` |

All times are absolute integer samples in one synthetic monotonic clock domain. Require `0 < reservation expiry < workload deadline ≤ session deadline < recovery deadline`. Equality expires the applicable deadline. The reservation bounds preparation and every live opportunity to release. Release consumes it and the workload deadline then covers execution and draining. Withdrawal permanently removes release authority. After withdrawal or completion the holder may finish cleanup past lease expiry. The session must still close before its deadline and independent retirement proofs must arrive before the recovery deadline. For example, withdrawal at tick 5 and leaf retirement at 31 are compatible with expiry at 30. A release at 31 is refused.

A timer may schedule a check. Only the sampled clock decides whether time remains. The [legacy deadline case](../../tests/isolated-execution.test.ts#L480) failed intermittently on PR #28 and passed unchanged on rerun. Its cause remains unconfirmed. The model tests both sides of each boundary without sleeps.

Native disposition, initial stop, resource usage, stream counts and EOFs, descendants and both cleanup results remain distinct. A cancellation event takes precedence over expiry at that sample. After release a cancellation can race exec. Keep the native observation and withhold success even after clean retirement. The generic supervisor makes no validator judgement.

A dispatched session reserves working capacity and separate recovery capacity. Charge runtime once, then one serial slot for input bytes, memory including scratch and both capture buffers. Reserve the smaller of each stream cap and the combined cap for each buffer. Work count and reserved CPU accumulate even after a slot is returned. Silence, missing or disputed enclosing proof, or an outstanding leaf charge retains the session reservation. The model has no reclamation path for uncertain capacity. A credible live owner must account for it across coordinator restarts.

Keep the association between each workload and its original object after returning the slot. A well-formed denial of emptiness, removal or scratch clearance by the established holder for that pair revokes a prior confirmation. Restore that leaf's charge, fence further admission and retain the whole session reservation even during reuse or after closure. A later positive proof cannot repair the dispute. Enclosing retirement remains separately observable. An unrelated object, malformed record, wrong peer or repeated positive proof blocks acceptance without revoking a valid physical cleanup observation.

## Producer hand-off and gate

The [synthetic receiver](../../src/core/experimental/handoff.ts) accepts protected routing and separate report, job and native evidence. Its adapter supplies the existing four [aggregate channels](aggregate-results.md#establishing-the-inputs). An invented [TypeScript validator review](../../src/core/experimental/validator.ts) interprets reliable native exits for these two commands only. No actual validator runs.

| Observation | Required report and v1 treatment |
| --- | --- |
| Exit 0 | Completed, contract satisfied and no findings. Complete consumption, both retirements and all other checks remain necessary. |
| Exit 1 | Completed with findings or a violated contract. The existing evaluator applies the findings threshold and contract rules. A fully observed invocation can legitimately fail validation. |
| Other exit | The native wait remains observable. Require a `tool-error` report and withhold completed validation. |
| Native exec failure | No payload exec or exit. An `execution-error` report agrees with incomplete execution. |
| Missing or disputed retirement | Withhold complete execution even with a normal exit. Preserve an apparent worker success for the evaluator to diagnose as a conflict. |

The receiver rejects a report inconsistent with a reviewed exit. Its fixed errors are `assignment`, `planner`, `job`, `session`, `delivery`, `processing` and `disposition`. **Only the model's `decision` is authoritative.** Any receipt error blocks it, including an extra channel or a rejected additional delivery alongside otherwise valid evidence. The issued v1 aggregate stays private. The `diagnostics` projection retains planning, tasks, scanner, coverage, evidence errors and blockers without a verdict or an evaluator receipt. Individual outcomes may all pass while the hand-off is blocked.

| Origin | What a hosted receiver must independently re-establish |
| --- | --- |
| Trusted caller and repository context | Authentic caller and called release, event, repository, tested checkout, run and attempt, both endpoints, authority source, scanner policy and fresh inventory. Candidate event fields cannot establish them. |
| Protected planner | The authorised operation and exact selected return. Recheck canonical IDs, policy and operator evidence, original discovery inventory, baseline contexts, resolved work, omissions and support. Local object identity, private sets and maps cannot cross jobs. |
| Assigned worker coordinator | Actual worker readiness, reservation, effective specification, release attribution and report origin. Authenticate the delivering job and assigned work separately from any report label or digest. |
| Native supervisor and independent recovery | Establish each live activation and private channel, original objects, enforced limits, exec, wait, complete streams and consumption evidence. Require independent workload and session retirement from outside workload authority. |
| Independent scanner | Bind mode, policy, tested revision and manifest before ordinary planning. Reconcile worker processing and host consumption separately against ordered contribution identities, including empty edges. The fixture assumes a complete synthetic graph. [Real graph and detector evidence](gitleaks-history.md#scanner-and-evidence) remains required. |
| GitHub job and attempt metadata | Independently establish actual planner and worker dispositions, including failure, cancellation and skip, and reject partial retries. Investigate [attempt-specific job records](https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run-attempt) separately from proof of origin of the bytes. |
| Protected evaluator | Authenticate all assignments and deliveries, bound and validate records, reconcile each expected task and independent scanner, retain coverage gaps and issue the sole aggregate verdict. No workload supplies its own host status. |

Apply the [six assurance questions](../security.md#assurance-for-a-validation-result) separately. The fixture stipulates input completeness and validator semantics. It compares synthetic evidence for presentation, consumption, execution and result completeness. Matching ordered units cannot demonstrate detector behaviour.

The synthetic limits are 64 events and 64 deliveries per session and 64 unit identities per observation. The [existing report limits](execution-evidence.md#limits-and-integration-hand-off) still apply. All peers and lifecycle clock samples here are simulated in one trusted process. No evidence establishes real job authenticity. For both forks and same-repository runs keep separate protected jobs and least privilege. Forbid inherited secrets, persisted checkout credentials and standard-validation OIDC. The availability of trustworthy metadata and binding of bytes to jobs under those restrictions remain open. Keep hosted acceptance closed if either proof is missing.

## Reproducible evidence

Use the [pinned development tools](../development.md#install-and-check) and run the following from the repository root.

```sh
node --test tests/session-*.test.ts
node tests/fixtures/sessions/cost.ts
```

| Controls | Observed result in the model |
| --- | --- |
| [Assignments](../../tests/session-assignments.test.ts) | Regenerate observations and deliveries from inconsistent protected tables. Clean local replays fail the enclosing checks for binding, attempts, routing, domain, selection, scanner manifest, inputs, budgets and deadlines. |
| [Lifecycle](../../tests/session-lifecycle.test.ts) | The two tasks and scan pass. Provisional, copied and second genuine returns, changed release, attempt, domain, inputs, runtime, held objects, expired leases, repeated releases, substitution and reordering fail. Withdrawal allows cleanup past expiry and prevents another release. |
| [Recovery](../../tests/session-recovery.test.ts) | Inject cancellation and each shared fault before every event. Block new releases, preserve previous observations and keep the unrelated session independent. Contradictions before preparation, during reuse and before enclosing retirement restore the disputed charge. Exhausted capacity, uncertain cleanup, lost control, signals, overflow and missing EOF cannot yield success. |
| [Hand-off](../../tests/session-handoff.test.ts) | Missing and failed plans block while the scan still passes, fails or goes missing independently. A genuine empty comparison passes only with the scan and sufficient support. Two missing support obligations block a second empty case. Wrong producers, scopes, attempts, status, mode, policy, contribution order or multiplicity block. |
| [Cost comparison](../../tests/session-cost.test.ts) | The same plan, scanner and three completions reconcile under each layout. Changing only the first static session's material after the last completion invalidates every workload that used it. |

### Initial cost comparison

Local model run on 13 December 2026, Phase B.1 working tree based on `c8dd13a44149ce82ddec4abd15c8d318672c2e00`. Node.js 24.24.0, synthetic release `1` repeated 40 times, profile `exact-fixture-profile` and attempt `synthetic/42/1`. Two four-byte Markdown sources, two synthetic static reviews, one full-history scanner over both root additions. No real cache or acquisition. The [measurement driver](../../tests/fixtures/sessions/cost.ts) asserts complete acceptance before counting. One exchange is one logical lifecycle event, excluding planning, reports and job metadata.

| Per invocation | Separate sessions | Serial static session and separate scanner |
| --- | ---: | ---: |
| Session admissions, independent holders and session retirements, each | 3 | 2 |
| Workloads, preparations, releases, completions and leaf retirements, each | 3 | 3 |
| Logical control exchanges | 33 | 29 |
| Sum of session reservations in bytes | 110,592 | 73,728 |
| Largest leaf charge in bytes | 16,648 | 16,648 |
| Capture bytes per workload | 256 | 256 |
| Sum of reserved workload CPU in model ms | 300 | 300 |
| Estimated runtime transfer in bytes | 16,384 | 12,288 |
| Estimated runtime plus input copies in bytes | 16,400 | 12,304 |
| Workload records and enclosing proofs retained for reconciliation | 3 and 3 | 3 and 2 |
| Outstanding charge after clean retirement in bytes | 0 | 0 |
| Completed workloads invalidated by one material fault | 1 | 2 |
| Local assignment checks, replay and evaluation in ms, minimum / median / maximum | 6.49 / 8.14 / 20.46 | 5.93 / 7.93 / 18.63 |

The model counts four session events and seven events per released workload. Each session reserves 32,768 working bytes and 4,096 recovery bytes. The sums describe reservations across the run, without inferring simultaneous usage. Arithmetic assumes one transfer and protected copy of each session's invented runtime, 4,096 bytes for static work and 8,192 for scanning, plus 16 bytes of separately projected inputs. No raw streams are retained. Counts of evidence objects do not predict encoded bytes or memory occupancy.

The timed evaluation now includes protected assignment checks and reviewed exit reconciliation alongside replay, evidence projection and the gate for prebuilt traces. These checks leave the logical counts and byte estimates unchanged. Alternate order, discard ten warm-up samples per layout and record 50 more each. The ranges overlap. These observations cannot predict native or hosted speed, service cost or recovery latency. No numerical budgets are approved.

## Proposed Phase B.2 work

1. Compare a verifiable planning-time worker assurance with separate expiring holds for all proposed assignments. Test stale workers, loss before acknowledgement, safe withdrawal and capacity retained through restart. Keep overlapping execution a separate feasibility question.
2. Specify peer establishment, freshness, bounds and duplicate rejection before comparing wire formats. Investigate independent delivery origin and status evidence for both fork and same-repository workflows within [ADR-0006](../adr/0006-actions-orchestration.md). Escalate gaps to the owner.
3. Seek separate authority for live tests of protected reuse, stable original controls, forced recovery, loader and interpreter closure, installation and host identity. Measure cold and restored bytes, setup, teardown, consumption and recovery costs on identical corpora. Compare per-unit and batched scanning against the [existing coverage requirements](../adr/0015-scanner-coverage.md). Neither the synthetic unit lists nor a successful replay prove scanner equivalence.

Owner decisions on admission and reuse keys, service ownership, fault scope, unresolved capacity, transport, guest design, host compatibility and performance limits remain outstanding. The [qualification plan](redevelopment-qualification.md) governs later evidence.

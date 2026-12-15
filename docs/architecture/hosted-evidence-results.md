# Phase B.2b — Hosted evidence feasibility results

**Experimental execution completed and feasibility findings accepted by the owner on 15 December 2026. Readiness strategy C approved as the architectural direction.** This record supports [#30](https://github.com/lloydsmart/ci-workflows/issues/30). It does not authorise production execution, change the accepted ADRs, or approve the proposed native mechanisms.

[Original experiment protocol](../../experiments/hosted/README.md) · [Hosted trust proposal](hosted-trust.md) · [Feasibility design](hosted-feasibility.md) · [GitHub interface research](github-evidence.md) · [Qualification plan](redevelopment-qualification.md#hosted-producer-authentication)

## Conclusion

The experiment establishes the feasibility of bounded, attempt-specific synthetic validation across a reviewed, SHA-pinned reusable GitHub Actions workflow under independently maintained consumer authority. The tested public platform served separate public and private consumers using fixed producer roles, direct dependency outputs and independent service reads.

The evidence supports retaining this approach as a candidate for subsequent hosted integration. It does not establish a production trust root, protected publication after hostile workload execution, native readiness, actual validator semantics or enforceable merge protection. Production hosted acceptance remains closed.

The most important live counterexample is that GitHub can assign new service job identities and current-attempt labels to retained executions from an earlier attempt. A successful current service record is therefore insufficient to establish fresh runtime evidence. The receiving worker and gate must validate the origin and freshness of the delivered publication independently of the service conclusion.

## Experimental scope and provenance

The preparation implementation was reviewed in [PR #52](https://github.com/lloydsmart/ci-workflows/pull/52), at source revision `0b9ae38e1934b1a444930384a92e4005ac008cb3`. The principal independently reviewed public fixture release was `5dc631cf08f3d58c2bbdb47af09d9909b4f681f3`. The minimum-permissions variant was `7f890ae0770061dd3e81f061c9be11bc80f43d16`. Deliberate workflow variants received separate review.

The five fixed roles were planner, independent scanner, static coordinator stand-in, project coordinator stand-in and gate. They operated on harmless synthetic plans, assignments and scan reports on standard hosted Ubuntu runners. The workers and gate used bounded read-only GitHub service calls. The approved fixture authority was recorded outside execution, installed as a non-secret repository variable and checked against independently established values.

No repository checkout, consumer executable workload, real validator, real secret scan, native execution service, privileged preparation, cache transport or artefact transport was introduced by the trial. The synthetic scan is evidence about orchestration and reconciliation, not scanner coverage.

The trial intentionally relies on the owner's control of authority writers, the reviewed caller graph, the pinned implementation, protected producer code within the fixture and GitHub's orchestration. The owner checked terminal gate and run evidence separately from the executing gate. Neither an in-job authority value nor an internally reported digest establishes its own independent approval.

## Qualification accounting

| Metric | Public consumer | Private consumer | Total |
| --- | ---: | ---: | ---: |
| Distinct workflow runs | 31 | 7 | 38 |
| Workflow attempts | 38 | 9 | 47 |
| Accepted positive controls | 6 | 4 | 10 |
| Accepted negative controls | 27 | 4 | 31 |
| Accepted cancellation controls | 3 | 0 | 3 |
| Inconclusive controls | 2 | 1 | 3 |
| Accepted observations | 36 | 8 | 44 |
| Unexpected successful gates | 0 | 0 | 0 |

Each attempt has exactly one retained terminal observation reconciled with independently obtained service history. Prior attempts of rerun invocations remain distinct observations.

An accepted positive establishes synthetic validation credit within the experiment's authority and assumptions. An accepted negative establishes the reviewed refusal; it is not a successful validation result. An accepted cancellation establishes that interrupted required work or finalisation received no validation credit. An inconclusive control confers no validation credit, even where the implementation failed closed.

Evidence formats evolved during the experiment. The consolidated ledger distinguishes 29 earlier public reviewed terminal observations, two explicit route qualifications and 16 explicit structured qualifications. Earlier acceptance decisions retain their original review and terminal outcomes; this closeout does not independently reconstruct every earlier runtime publication or diagnostic. The later private observations contain more detailed retained fingerprints, lengths, role bindings, service joins and refusal evidence. Do not treat the evidence formats as equally self-contained.

The original records, qualification ledger and account-wide billing observations remain with the owner. This public summary deliberately omits private fixture identifiers, raw logs, authority values and account-specific billing details.

## Observed behaviour

### Caller and component identity

The separate consumer used a reviewed literal full-SHA reference to the public platform. The principal fixture exercised cross-repository resolution of the called workflow and its installed action, including a distinct inert caller-side decoy marker. Owner-reviewed caller and component expectations were checked outside the job and compared with the execution context and installed bytes.

The wrong-component and wrong-caller controls varied the independent expected identity and observed refusal. They did not execute a malicious candidate replacement or prove resistance to a compromised publisher. A caller can still suppress validation altogether by omitting the approved call. Automated enrolment, independent approval freshness, revocation and production policy acquisition remain separate obligations.

### Planner delivery and worker authority

The complete and empty public controls established a synthetic selection, current producer joins, independent scan and the required task acknowledgements or explicit zero dispositions.

The reviewed negative controls varied role, check identity, assignment, scope, selected operation, run and attempt. They also exercised contradictions between dependency outcomes and independently read job status. The model distinguishes selecting the authorised operation, authenticating its logical route and reconstructing its content. A matching digest or successful job cannot by itself elect a substitute operation.

The private wrong-scope repeat supplied explicit independent evidence of the incorrect planner publication and both workers' content refusals before acknowledgement. The gate blocked ordinary validation while preserving the independently verified clean synthetic scan.

The private substitution control had four genuinely successful upstream producers. Substituting the project report into the static slot still caused the protected gate to reject static content. Original incoming route fingerprints were observed before the pinned mutation; the substituted value after mutation did not have a separate directly observed fingerprint. The implementation and precise refusal corroborate the substitution. This qualification does not establish detection of a compromised publisher or coherent compromise of the protected route and its expected evidence.

### Attempt identity and partial reruns

Full reruns of the complete public and private invocations were accepted after review of fresh activations, attempt bindings and producer evidence. Historical observations were retained separately.

The public static-job rerun and failed-only rerun each actually re-executed two roles while retaining three executions. The public planner-job rerun actually re-executed four roles while retaining the earlier scanner execution. These are not complete fresh validation attempts.

The final private rerun sequence established a successful original attempt, a successful full rerun, and a deliberately partial third attempt targeting the successful static worker from attempt two. In the third attempt:

- The workflow run and check suite remained the same.
- All five service job identities were new and their service attempt labels were three.
- Only the static worker and gate actually executed.
- The planner, scanner and project records retained original attempt-two runner identities, execution intervals and runtime activations.
- The retained bounded logs, including timestamps and producer fingerprints, matched the attempt-two evidence.
- The fresh worker and gate reported independently reconstructed attempt-three runtime bindings.
- The worker rejected its prior-attempt planner route before publishing an acknowledgement.
- The gate rejected the retained planner, scanner and project routes, the unavailable fresh static outcome and the resulting membership inconsistency.

The observed aggregate was:

\`\`\`text
aggregate=blocked scan=missing errors=scanner-route,planner-route,static-outcome,project-route,membership
\`\`\`

The earlier clean scanner result did not receive current-attempt credit. The authoritative gate failed.

An initial observer-side classifier incorrectly counted all five current service rows as new executions because the service IDs, attempt labels and runner/step records appeared valid. The original classification was retained and corrected using the runner identities, execution intervals, runtime bindings and prior diagnostic content. This observer error was not an execution-platform failure.

Retain complete fresh retries as the initial acceptance rule. Do not infer actual execution from a new check ID, a current attempt field, non-empty runner metadata, a step record or a successful conclusion. Runtime evidence must establish its own actual origin under a protected producer and be reconciled with independently observed service evidence. Do not use the historical timing comparison as a substitute for that production protection.

This counterexample is a direct observation in the tested configuration, not a guarantee of how every future GitHub rerun will represent retained executions.

### Independent scanning and finality

The public controls exercised missing planning data, planner failure, scanner findings, absent scanner delivery, missing acknowledgement, contradictory producer status, duplicate and substituted evidence, skipped static work, incomplete service membership and missing gate finalisation.

The private wrong-scope repeat and report substitution explicitly preserved independently verified clean scanner evidence while ordinary validation was blocked. In the private minimum-permissions and partial-rerun controls, a prior or independently published clean scan did not supply a verified current gate scan.

The observer verified authoritative terminal state separately. A report, successful producer, or in-progress aggregate decision cannot substitute for terminal success of the intended check and invocation.

The public cancellation controls covered queued cancellation, interruption within a publication window, and interruption within gate finalisation. The publication-window observation established a command-file write, not exposure of a normal completed job output. The finalisation-window observation established aggregate computation, not successful final verdict publication. All three were cancelled and received no validation credit.

### Event identities

The public push and same-repository pull request controls were accepted. The private same-repository pull request control was also accepted.

For the pull request controls, the synthetic merge revision was independently established as the tested and caller revision, while the proposal head was separately verified against the service invocation and check data. The private comparison also established the expected merge parents and equivalent public/private fixture trees.

Do not collapse the tested merge revision and service-reported proposal head into one identity. This establishes the tested same-repository event relationship, not general fork, merge queue, scheduled-run or all event-payload behaviour.

Both reviewed experimental pull requests were treated as fixtures rather than adoption of their marker changes.

### Permissions and transport

The normal fixture used an empty workflow-level permission set with an explicit Actions read ceiling for the reusable call. Planner and scanner required no explicit Actions grant. The static and project readers and the gate used explicit \`actions: read\`. The trial did not require repository content reads, inherited secrets, checkout credentials, OIDC or write permissions.

Under the signed minimum-permissions variant, all roles in the public consumer completed without an explicit Actions read grant, and synthetic validation was accepted. This was public service access in the tested token configuration, not a demonstration of private or fork access.

The equivalent private variant used the same platform revision and caller blob. All three service readers encountered HTTP 403 with no explicit Actions read grant. Planner and scanner publication was independently confirmed, but worker acknowledgements, stable service inventory and verified gate scanner credit were absent. The aggregate blocked.

The exact denied endpoint and response body were not independently retained. The public/private comparison demonstrates the denial and its consequences, rather than a universal minimum-permission theorem. Retain the qualified explicit Actions read grants for private service readers. Production content acquisition will require its own reviewed authority and necessary read permissions.

Bounded direct job outputs were sufficient for the small synthetic evidence envelopes. They are not an independent per-byte signature from GitHub, nor proof of confidentiality or protection of command files after executing hostile workloads. The trial did not qualify large reports, artefact upload/download attribution, confidential transport, trusted caches or fallback credentials. Do not introduce fallback transport on a missing or invalid direct output.

## Inconclusive and unavailable cases

| Control | Observation | Consequence |
| --- | --- | --- |
| Public gate-only retry, attempt five | \`aggregate=blocked scan=unverified errors=pagination\` | Failed closed before individual route validation. The pagination failure's cause was not established. |
| Public gate-only bounded repeat, attempt six | \`aggregate=blocked scan=unverified errors=unstable-observation\` | Failed closed before individual route validation. Cause not established; bounded repeat exhausted. |
| Initial private wrong-scope | \`aggregate=blocked scan=unverified errors=attempt-status\` | Failed closed. The intended complete rejection path was not established. A separately recorded fresh repeat using unchanged authority subsequently qualified wrong-scope rejection. |

The successful partial-rerun controls do not retrospectively qualify the intended route-specific gate-only rejection. Preserve both gate-only observations as inconclusive.

No eligible separately owner-controlled fork namespace was established for the planned trials. Public fork PRs and private fork PRs, including private fork substitution variants, remain unqualified. No policy weakening, secret forwarding or alternative credential was authorised to obtain these cells.

Required-check and required-workflow enforcement was not qualified. The ability to observe an authoritative check does not establish that repository merge configuration requires that check, prevents caller replacement, or excludes bypasses. No imitation check, test merge or rule-bypass result was accepted as production enforcement evidence.

Other unavailable or deferred cells include separate artefact transport, production policy and input acquisition, scanner coverage, real validators, native peer protection and readiness, exact host admission, bounded session recovery and post-workload publication integrity. Do not use another accepted case as a substitute for an unavailable cell.

## Budget and retained evidence

The protocol allowed at most 62 attempts, including 16 private attempts, 310 job starts and 930 configured runner-minutes. The experiment used 47 attempts, including nine private attempts. The 15 unused attempt slots confer no further execution authority.

The five-job envelope gives an upper allocation of 235 jobs and 705 configured runner-minutes for those attempts, before infrastructure overhead. These are envelope arithmetic, not measured execution counts or elapsed billing. Cancellation and partial reruns actually exercised fewer roles than a full graph. No claim is made here about exact cumulative runner time or the experiment's attributable cost.

The final owner-supplied account-wide included compute observation remained within the monthly included allowance. No chargeable usage or optional artefact transport was authorised. The billing observation is not a repository-specific cost statement. Keep operator-specific billing details and raw evidence outside the public repository.

No further hosted execution is proposed for this completed series. Any additional trial requires new owner review and authority. Fixture repository retirement, authority withdrawal, trigger changes and evidence deletion are separate decisions.

## Recommended mechanism and remaining assurance

Retain the [proposed fixed protected job graph and direct delivery](hosted-trust.md#proposed-trust-boundaries) as the simplest candidate for future hosted integration. Its feasibility is demonstrated for the controlled synthetic cases, not for hostile workloads.

The live dependency and retry behaviour supports the owner-approved [readiness strategy C](hosted-trust.md#when-can-a-task-be-ready): select authority, obligations and exact intents before scheduling ordinary workers, then establish actual live readiness and bind a fresh activation at admission. Planning must not claim that a future dependent VM has already produced held workload evidence.

The experiment does not select a native IPC mechanism, establish a live hold, validate a reservation or demonstrate original-object retirement. Bounded commitments and expiring holds were considered but not selected. The owner approved the authority/readiness distinction as the direction for subsequent contract design. Review the versioned contract migration separately before authorising implementation.

| Recommendation | Boundary |
| --- | --- |
| Bind selected operation and exact producer scope | Require an independent authority root and protected producer; reconstructed bytes alone do not prove origin. |
| Require fresh evidence for every required role in one attempt | Block partial retries and cross-run result reuse; preserve original retirement obligations. |
| Keep independent scanner evidence | Reproduce the frozen scanner semantics and coverage before production. |
| Reconcile direct evidence with bounded independent service observations | Refuse unstable, incomplete or contradictory service evidence. Do not claim reliable snapshots or diagnose the three inconclusive observations without further evidence. |
| Retain separate protected coordinator and workload domains | Qualify actual protection of the runner account, command files, tokens, peers, control objects, outputs and retirement under hostile execution. |
| Keep validation and merge enforcement separate | Establish independent consumer-owned approval, revocation and actual applicable merge rules before relying on enforcement. |

These recommendations preserve [ADR-0001](../adr/0001-execution-authority.md), [ADR-0002](../adr/0002-aggregate-result.md) and [ADR-0006](../adr/0006-actions-orchestration.md). They do not approve the proposed mechanisms under [ADR-0013](../adr/0013-execution-sessions.md).

## Reviewed control matrix

The rows below reflect the individual experimental reviews reconciled against retained terminal observations and service history. Earlier public results use the legacy review records described above. The public run references identify the invocation; the attempt number identifies the specific observation, not necessarily the latest attempt displayed by GitHub. Private invocation identifiers are intentionally omitted from this public record.

| Visibility | Control | Invocation | Attempt | Gate | Qualification | Evidence format |
| --- | --- | --- | ---: | --- | --- | --- |
| Public | `complete` | [`49143709230`](https://github.com/lloydsmart/b2-consumer/actions/runs/49143709230) | 1 | success | Accepted positive | Legacy review |
| Public | `full-rerun` | [`49143709230`](https://github.com/lloydsmart/b2-consumer/actions/runs/49143709230) | 2 | success | Accepted positive | Legacy review |
| Public | `static-job-rerun` | [`49143709230`](https://github.com/lloydsmart/b2-consumer/actions/runs/49143709230) | 3 | failure | Accepted negative | Legacy review |
| Public | `planner-job-rerun` | [`49143709230`](https://github.com/lloydsmart/b2-consumer/actions/runs/49143709230) | 4 | failure | Accepted negative | Legacy review |
| Public | `gate-job-rerun` | [`49143709230`](https://github.com/lloydsmart/b2-consumer/actions/runs/49143709230) | 5 | failure | Inconclusive | Explicit route review |
| Public | `gate-job-repeat` | [`49143709230`](https://github.com/lloydsmart/b2-consumer/actions/runs/49143709230) | 6 | failure | Inconclusive | Explicit route review |
| Public | `empty` | [`49144268685`](https://github.com/lloydsmart/b2-consumer/actions/runs/49144268685) | 1 | success | Accepted positive | Legacy review |
| Public | `wrong-role` | [`49144675067`](https://github.com/lloydsmart/b2-consumer/actions/runs/49144675067) | 1 | failure | Accepted negative | Legacy review |
| Public | `wrong-check` | [`49145111848`](https://github.com/lloydsmart/b2-consumer/actions/runs/49145111848) | 1 | failure | Accepted negative | Legacy review |
| Public | `wrong-assignment` | [`49145483956`](https://github.com/lloydsmart/b2-consumer/actions/runs/49145483956) | 1 | failure | Accepted negative | Legacy review |
| Public | `wrong-scope` | [`49145988465`](https://github.com/lloydsmart/b2-consumer/actions/runs/49145988465) | 1 | failure | Accepted negative | Legacy review |
| Public | `publisher-second` | [`49146594759`](https://github.com/lloydsmart/b2-consumer/actions/runs/49146594759) | 1 | failure | Accepted negative | Legacy review |
| Public | `worker-second` | [`49147053705`](https://github.com/lloydsmart/b2-consumer/actions/runs/49147053705) | 1 | failure | Accepted negative | Legacy review |
| Public | `gate-second` | [`49147696904`](https://github.com/lloydsmart/b2-consumer/actions/runs/49147696904) | 1 | failure | Accepted negative | Legacy review |
| Public | `other-run` | [`49148764353`](https://github.com/lloydsmart/b2-consumer/actions/runs/49148764353) | 1 | failure | Accepted negative | Legacy review |
| Public | `old-attempt` | [`49149603445`](https://github.com/lloydsmart/b2-consumer/actions/runs/49149603445) | 1 | failure | Accepted negative | Legacy review |
| Public | `old-attempt-rerun` | [`49149603445`](https://github.com/lloydsmart/b2-consumer/actions/runs/49149603445) | 2 | failure | Accepted negative | Legacy review |
| Public | `contradiction` | [`49150637541`](https://github.com/lloydsmart/b2-consumer/actions/runs/49150637541) | 1 | failure | Accepted negative | Legacy review |
| Public | `no-plan` | [`49151578178`](https://github.com/lloydsmart/b2-consumer/actions/runs/49151578178) | 1 | failure | Accepted negative | Legacy review |
| Public | `planner-fails` | [`49170179888`](https://github.com/lloydsmart/b2-consumer/actions/runs/49170179888) | 1 | failure | Accepted negative | Legacy review |
| Public | `planner-finding` | [`49171517088`](https://github.com/lloydsmart/b2-consumer/actions/runs/49171517088) | 1 | failure | Accepted negative | Legacy review |
| Public | `no-scan` | [`49173207173`](https://github.com/lloydsmart/b2-consumer/actions/runs/49173207173) | 1 | failure | Accepted negative | Legacy review |
| Public | `no-ack` | [`49175043419`](https://github.com/lloydsmart/b2-consumer/actions/runs/49175043419) | 1 | failure | Accepted negative | Legacy review |
| Public | `swap` | [`49176925033`](https://github.com/lloydsmart/b2-consumer/actions/runs/49176925033) | 1 | failure | Accepted negative | Legacy review |
| Public | `duplicate` | [`49177809418`](https://github.com/lloydsmart/b2-consumer/actions/runs/49177809418) | 1 | failure | Accepted negative | Legacy review |
| Public | `fail-static` | [`49251757982`](https://github.com/lloydsmart/b2-consumer/actions/runs/49251757982) | 1 | failure | Accepted negative | Legacy review |
| Public | `failed-only-rerun` | [`49251757982`](https://github.com/lloydsmart/b2-consumer/actions/runs/49251757982) | 2 | failure | Accepted negative | Legacy review |
| Public | `incomplete` | [`49507671649`](https://github.com/lloydsmart/b2-consumer/actions/runs/49507671649) | 1 | failure | Accepted negative | Legacy review |
| Public | `no-final` | [`49508699738`](https://github.com/lloydsmart/b2-consumer/actions/runs/49508699738) | 1 | failure | Accepted negative | Legacy review |
| Public | `wrong-component` | [`49509801545`](https://github.com/lloydsmart/b2-consumer/actions/runs/49509801545) | 1 | failure | Accepted negative | Legacy review |
| Public | `wrong-caller` | [`49512115234`](https://github.com/lloydsmart/b2-consumer/actions/runs/49512115234) | 1 | failure | Accepted negative | Legacy review |
| Public | `cancel-queued` | [`49526538671`](https://github.com/lloydsmart/b2-consumer/actions/runs/49526538671) | 1 | cancelled | Accepted cancellation | Structured review |
| Public | `cancel-publication-window` | [`49527686178`](https://github.com/lloydsmart/b2-consumer/actions/runs/49527686178) | 1 | cancelled | Accepted cancellation | Structured review |
| Public | `cancel-finalisation-window` | [`49529866859`](https://github.com/lloydsmart/b2-consumer/actions/runs/49529866859) | 1 | cancelled | Accepted cancellation | Structured review |
| Public | `skip-static` | [`49534121985`](https://github.com/lloydsmart/b2-consumer/actions/runs/49534121985) | 1 | failure | Accepted negative | Structured review |
| Public | `minimum-permissions` | [`49535656748`](https://github.com/lloydsmart/b2-consumer/actions/runs/49535656748) | 1 | success | Accepted positive | Structured review |
| Public | `push-event` | [`49536623679`](https://github.com/lloydsmart/b2-consumer/actions/runs/49536623679) | 1 | success | Accepted positive | Structured review |
| Public | `pr-event` | [`49538954882`](https://github.com/lloydsmart/b2-consumer/actions/runs/49538954882) | 1 | success | Accepted positive | Structured review |
| Private | `private-complete` | Retained privately | 1 | success | Accepted positive | Structured review |
| Private | `private-wrong-scope` | Retained privately | 1 | failure | Inconclusive | Structured review |
| Private | `private-wrong-scope-repeat` | Retained privately | 1 | failure | Accepted negative | Structured review |
| Private | `private-swap` | Retained privately | 1 | failure | Accepted negative | Structured review |
| Private | `private-minimum-permissions` | Retained privately | 1 | failure | Accepted negative | Structured review |
| Private | `private-pr-event` | Retained privately | 1 | success | Accepted positive | Structured review |
| Private | `private-rerun-baseline` | Retained privately | 1 | success | Accepted positive | Structured review |
| Private | `private-full-rerun` | Retained privately | 2 | success | Accepted positive | Structured review |
| Private | `private-partial-rerun` | Retained privately | 3 | failure | Accepted negative | Structured review |

## Owner decision and disposition of Phase B.2

On 15 December 2026 the owner accepted the bounded hosted feasibility findings, including the inconclusive and unavailable observations, and approved strategy C: select authority, then establish readiness. The fixed protected job graph remains a candidate for subsequent hosted integration. The outstanding fork, enforcement, protection, availability and native assurance obligations remain explicit.

The experimental execution series is complete without consuming the remaining budget. Neither acceptance of these findings nor selection of strategy C authorises changes to the shared execution contract, implementation of hosted transport, further experiments, production execution or fixture repository mutations.

Phase B as a whole is not complete. Subsequent native foundation, validator integration, practical qualification, cutover and consumer adoption remain governed by the [roadmap](../roadmap.md) and their separate acceptance criteria.

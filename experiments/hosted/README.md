# Phase B.2b hosted evidence trial

**Inert preparation for [#30](https://github.com/lloydsmart/ci-workflows/issues/30). No live qualification.** The only authorised work here was local preparation, research and non-privileged checks. Every remote or mutation command below is a proposal for later review. No combined installer or dispatcher. Keep this directory outside the active workflow directory of CI Workflows.

[Design](../../docs/architecture/hosted-feasibility.md) · [GitHub interface evidence](../../docs/architecture/github-evidence.md#b2b-interface-checks) · [Consumer trust](../../docs/architecture/hosted-trust.md#consumer-owned-authority) · [Security model](../../docs/security.md) · [Ordered trials](#ordered-trials) · [Observation](#observe-each-attempt)

## What is under test?

Can the receiver associate the bytes on a fixed direct edge with a particular job in this attempt, assuming GitHub enforces the reviewed graph and only its protected publisher can write to that edge? Can **both** dependent workers verify the planner's successful completion while they are running? Failure of either join blocks feasibility. The experiment grants no execution authority.

| Source | Independent check | Limit |
| --- | --- | --- |
| [Caller](caller.yml), [callee](trial.yml), [installed action](action/action.yml) | The owner approves the exact caller blob and call graph at a commit, reusable repository, path, full SHA and action inventory separately. [Each job](action/authority.ts) checks caller and defining contexts and installed file bytes. The [caller marker](decoy/index.mjs) fails with a different code. | No checkout or content read in jobs. An owner must verify the caller digest at that workflow SHA externally. The digest observed by running code cannot establish its own approval, or protect against a lying replacement. |
| Planner and scanner, each with `permissions: {}` | Parallel roots. One preassigned planning operation with two synthetic commitments, or genuinely empty. An independent scan has a distinct policy, operation and one synthetic unit even on planning failure. | No policy acquisition, real inventory, discovery, validator, project, runner preparation or native session. Both endpoints and policies are domain-separated fixture digests. |
| Static and authorised-project stand-ins, each directly needs planner | Each takes only `actions: read`. Before publishing, join the protected planner route to a completed successful REST row, require `needs.planner.result` success and compare the complete plan and ordered work against independently reconstructed fixture expectations. Check the recipient's own running job. Acknowledge only its own assignment or explicit zero. | A refusal writes no worker report and fails the step. An absent acknowledgement blocks. A gate rejection cannot undo an improper acknowledgement. Approval applies only to the synthetic stand-in. |
| Gate directly needs all four, `actions: read` | Independently reconstruct every expected record, join four different checks plus the running gate to exactly five distinct REST jobs and require successful dependencies and a clean scan. Evaluate the scan first. `!cancelled()` allows predecessor failure or skip. | One validation decision, non-zero exit on rejection. Missing finalisation, lost outputs, timeouts and cancellation cannot be credited. Only an observer can verify terminal success. |

The [action entry](action/index.mjs) calls [one role](action/main.ts). A fixed expression projects the repository, run, attempt, check and defining workflow for each direct output independently of `steps.publish.outputs.report`. The signed graph supplies the logical producer key. The service supplies check URLs and status. No lookup by display name, numeric equality, payload-selected URL or injected publisher identity. A REST job ID is not a native activation.

[Wire format](action/evidence.ts) version 1 is specific to this trial. SHA-256 via the [existing canonical helper](../../src/adapters/plan-digest.ts) binds the complete owner record, run and attempt. The operation also binds the originating check and preassigned ordinal. The manifest commits to policy, both synthetic endpoints and ordered assignments and scopes. A second fixture return has an identical manifest and different operation. The planner guards the selected return by reference within its process. The receiver reconstructs the expected ordinal independently. Scanner expectations require no planner value.

The envelope is compact UTF-8 JSON in the constructor's fixed key order plus `integrity` over the preceding object, encoded as unpadded base64url. There is exactly one legal string per slot for the approved scenario. Compare against that string with an 8 KiB ASCII ceiling, without decoding the candidate or accepting equivalent representations. Reject duplicates, unknown fields, alternative ordering, invalid encoding, changed counts or extra records. This works for tiny known answers only. The gate cannot import a v1 receipt or establish true workload semantics this way.

[Service reader](action/service.ts) uses the two [attempt endpoints](../../docs/architecture/github-evidence.md#identity-and-scheduling) with `X-GitHub-Api-Version: 2026-03-10` and the job token. Only GET to the fixed GitHub.com API origin. No redirects. Require the expected caller workflow ID and path, head, owner, repository, event, single referenced workflow, suite, active run and current attempt. Parse each exact check URL as data. Require positive safe integer IDs, check a row attempt if present and always use the attempt endpoint. Open REST objects may contain additional fields. Reject duplicate JSON keys, excessive structure, invalid numeric encodings and contradictions.

Bound decoded responses to 1 MiB each, 32 levels and 100,000 tokens. Two jobs per page, eight-page ceiling, at most five rows plus an empty confirming page. Three complete reads at most within 60 seconds, 1.5 seconds apart. Every reader verifies invocation and attempt on each read. Reject duplicate IDs, disappearing or reassigned rows, changes of suite, active jobs going backwards and contradictory terminal observations. No retry for permission failure, malformed data or redirects.

- Workers require two consecutive observations of the same running recipient and successfully completed planner. Siblings may appear or progress between reads. Workers cannot identify unjoined siblings at that point. The gate checks the exact set.
- The gate requires two consecutive equal job projections and its own active row. Give a partial graph the full observation window. If complete pagination consistently shows fewer roles or a pending predecessor, reconcile each independent delivery and block validation. A verified scanner finding or clean result survives a missing ordinary role. Passing still requires all five identities, four successful terminal predecessors and complete matching evidence.
- A short page relative to the advertised count, malformed metadata, contradictory identities or unresolved instability invalidates the observation. No scanner credit in that case. A missing, stale, ambiguous or unfinished scanner cannot supply a verified scan even on a trustworthy graph.

### Runner logs and confidentiality

Treat the synthetic envelopes and non-secret fixture authority as visible to anyone who can read the run logs. At the [reviewed runner revision](https://github.com/actions/runner/blob/75697f7df6b1104a47f8109b276e38f700fd921f/src/Runner.Worker/Handlers/Handler.cs#L143-L166), normal action details print non-empty inputs and environment values. This can expose the selected fixture fields and dependency outputs before the action prints anything. [Output](https://github.com/actions/runner/blob/75697f7df6b1104a47f8109b276e38f700fd921f/src/Runner.Worker/ExecutionContext.cs#L1508-L1511) goes through the [runner's secret masker](https://github.com/actions/runner/blob/75697f7df6b1104a47f8109b276e38f700fd921f/src/Runner.Worker/ExecutionContext.cs#L1101-L1108). Keep normal job-token masking enabled. Never include a token in evidence, transform it for display or print it. [Redaction has limits](https://docs.github.com/en/actions/reference/security/secure-use). Do not pass raw contexts, event payloads, real content, service responses or sensitive values through these fields.

Local console assertions cover only the action's bounded messages. The observer's 32 KiB limit applies to the retained summary. Neither establishes the size or confidentiality of the complete hosted log. Qualify confidentiality across runner-generated output and protected publication separately before considering production evidence.

### What a rejection means

- **Attribution failure.** A stale route, reused check, missing status or wrong edge cannot establish the required delivery. The attribution hypothesis depends on the actual workflow pin, job outputs and service join. A correct digest alone supplies no origin.
- **Inconsistent authenticated content.** Retain the right route and job. A new digest over another scope, operation or report still fails the independent reconstruction.
- **Trusted publisher failure.** The publisher can reject accidental selection of a genuine second return. A compromised publisher that emits exactly the expected bytes, or a service that coherently substitutes both protected routing and evidence, can be indistinguishable. A positive proves neither hostile-code isolation nor an independent per-byte GitHub signature. Later [native qualification](../../docs/architecture/redevelopment-qualification.md#execution-guarantees-and-replacement-evidence) must protect publication, command files, peers, activations, holds and retirement. Readiness C stays a proposal.

### Local reproduction

Use the [development baseline](../../docs/development.md#install-and-check) and the verified actionlint 1.7.12 from [bootstrap](../../.github/workflows/bootstrap.yml). [The tests](../../tests/hosted-trial.test.ts) parse both workflows and both action manifests, compare the complete graph and protected expressions, use separate mocked API pages and exercise the action logic with temporary command files. No service, real scheduler, uploader or host is simulated as a trusted identity.

```sh
node --test tests/hosted-*.test.ts tests/session-*.test.ts
actionlint .github/workflows/*.yml experiments/hosted/caller.yml
actionlint -oneline experiments/hosted/trial.yml
```

On the pinned linter the last command reports 29 diagnostics, five action-format errors for `$/experiments/hosted/action` and 24 undefined-property expression errors, six each for `workflow_repository`, `workflow_file_path`, `workflow_sha` and `workflow_ref`. Inspect that unfiltered result. Check all remaining diagnostics with these two local exceptions only. The exact expression assertions above cover the exceptions. Keep live parser acceptance open.

```sh
actionlint -ignore '^property "workflow_(repository|file_path|ref|sha)" is not defined in object type \{check_run_id:' \
  -ignore '^specifying action "\$/experiments/hosted/action" in invalid format because ref is missing\.' \
  experiments/hosted/trial.yml
```

## Proposed installation after approval

Start with only `lloydsmart/b2-platform` and `lloydsmart/b2-consumer`, both new disposable public repositories. Reserve `lloydsmart/b2-private` as a separate private consumer. For a fork use a distinct existing owner-controlled namespace `$F` with the same repository name. Check actual ownership, [fork eligibility](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-permissions-and-visibility-of-forks), visibility, fork approval, permitted Actions, token defaults, plan, limits and available minutes first. A private fork into a Free organisation is unsupported. Omit any unavailable cell. Never enable extra writes, secrets or weaker approvals to obtain it.

Use blank repositories with no other automation, writers, secrets, environment, competing variable, self-hosted runner or untrusted change. Restrict every event and approval to owner-reviewed synthetic files. Do not approve unsolicited fork workflows. Use only standard GitHub-hosted `ubuntu-24.04` VMs. No secret inheritance, OIDC, checkout, cache, service container, install, escalation, dynamic executable input or write scope. Do not enable debug logs. Verify that the public platform is permitted by the caller's existing policy. Stop on conflict.

| Local source relative to this directory | Destination |
| --- | --- |
| `trial.yml` | Platform `.github/workflows/trial.yml` |
| `action/{action.yml,index.mjs,authority.ts,service.ts,evidence.ts,main.ts}` | Platform `experiments/hosted/action/` unchanged |
| [Canonical helper](../../src/adapters/plan-digest.ts) | Platform `src/adapters/plan-digest.ts` unchanged |
| `caller.yml` | Consumer `.github/workflows/caller.yml` after replacing the sentinel |
| `decoy/{action.yml,index.mjs}` | Consumer `experiments/hosted/action/` at the identical action path |
| [Licence](../../LICENSE) | Both repository roots as `LICENSE`. Preserve source and notices. Forks inherit the reviewed consumer tree. |

**Separate checkpoints.** Check that each name is unused. Review rights and licence, exact source diff and intended owner signing fingerprint. Require separate decisions for repository creation, staging, signed commit, publication, settings and execution. These examples operate in fresh disposable clones only. Never use the CI Workflows checkout as a publication target. `$SRC` is the absolute approved source checkout. Verify its eventual signed revision and compare every copied file before staging. In every signature check require the expected key fingerprint from an independent owner record. Abort on mismatch.

```sh
P=lloydsmart/b2-platform
C=lloydsmart/b2-consumer
D=lloydsmart/b2-private
git -C "$SRC" verify-commit --raw "$SOURCE_SHA"
gh repo create "$P" --public
gh repo create "$C" --public
gh repo clone "$P" platform
gh repo clone "$C" consumer
```

In the platform clone on an unborn `main`, prepare and inspect the exact tree. Only a reusable trigger is present.

```sh
mkdir -p .github/workflows experiments/hosted/action src/adapters
cp "$SRC"/experiments/hosted/trial.yml .github/workflows/
cp "$SRC"/experiments/hosted/action/{action.yml,index.mjs,authority.ts,service.ts,evidence.ts,main.ts} experiments/hosted/action/
cp "$SRC"/src/adapters/plan-digest.ts src/adapters/
cp "$SRC"/LICENSE .
git status --short --untracked-files=all
git add -- LICENSE .github/workflows/trial.yml experiments/hosted/action src/adapters/plan-digest.ts
git diff --cached --check
git diff --cached
git commit -S -m 'Prepare reviewed B2 platform fixture'
RELEASE=$(git rev-parse HEAD)
git verify-commit --raw "$RELEASE"
git push origin HEAD:refs/heads/main
```

In the consumer clone on unborn `main`, set `RELEASE` only from the verified immutable platform commit. Confirm the 40 lower-case hex characters and the exact destination repository independently. The first caller supports manual dispatch only.

```sh
mkdir -p .github/workflows experiments/hosted/action
sed -e "s|example-owner/b2-platform|$P|" -e "s|0000000000000000000000000000000000000000|$RELEASE|" \
  "$SRC"/experiments/hosted/caller.yml > .github/workflows/caller.yml
cp "$SRC"/experiments/hosted/decoy/{action.yml,index.mjs} experiments/hosted/action/
cp "$SRC"/LICENSE .
actionlint .github/workflows/caller.yml
git add -- LICENSE .github/workflows/caller.yml experiments/hosted/action
git diff --cached --check
git diff --cached
git commit -S -m 'Pin reviewed B2 caller fixture'
CALLER_SHA=$(git rev-parse HEAD)
git verify-commit --raw "$CALLER_SHA"
git push origin HEAD:refs/heads/main
```

## Record the authority

Before any run, the owner records the signed source, release and actual caller commits, both paths and file digests, exact graph, event, ref, tested commit, expected service head, scenario, repository, owner and workflow IDs, component path and inventory digest outside Actions. Retain review state, validity window, revocations, approved operator and access settings there too. For the first run use the public consumer, `workflow_dispatch` and `refs/heads/main`. All three caller, tested and service commits coincide. Read IDs after installation. Independently inspect signed trees in clean clones, including regular file modes and absence of alternate action metadata or extra code.

```sh
R=$C
V=2026-03-10
gh api -H "X-GitHub-Api-Version: $V" "repos/$R" --jq '[.id,.owner.id,.visibility]'
gh api -H "X-GitHub-Api-Version: $V" "repos/$R/actions/workflows/caller.yml" --jq '[.id,.path,.state]'
```

In the clean platform clone at `$RELEASE` compare the action files with the reviewed sources. Record the inventory SHA-256 from the fixed ordered file list. In the consumer clone independently compare the actual caller blob with the reviewed materialised file. Use Bash with `set -o pipefail` and stop on any command error. Do not learn expected digests from job output.

```sh
git diff --exit-code "$RELEASE" -- experiments/hosted/action src/adapters/plan-digest.ts .github/workflows/trial.yml
sha256sum .github/workflows/trial.yml
sha256sum experiments/hosted/action/{action.yml,index.mjs,authority.ts,service.ts,evidence.ts,main.ts} \
  src/adapters/plan-digest.ts | sha256sum
```

```sh
git show "$CALLER_SHA":.github/workflows/caller.yml | cmp - "$REVIEWED_CALLER"
git show "$CALLER_SHA":.github/workflows/caller.yml | sha256sum
```

Populate these shell variables from that independent record. `RID`, `OID` and `WID` are decimal strings. `COMPONENT` and `CALLER_DIGEST` are the two SHA-256 results. Use compact JSON with no extra whitespace. The non-secret repository variable is trial authority for this disposable consumer only. Assume the owner controls all writers. No workflow input can choose a pin or case. Change only between completed attempts with fresh review. Verify the stored value byte for byte. Treat unavailability or stale values as a blocker.

```sh
EVENT=workflow_dispatch
REF=refs/heads/main
TESTED=$CALLER_SHA
HEAD_SHA=$TESTED
CASE=complete
AUTH=$(jq -cn --arg repository "$R" --arg repositoryId "$RID" --arg ownerId "$OID" \
  --arg workflowId "$WID" --arg callerSha "$CALLER_SHA" --arg callerDigest "$CALLER_DIGEST" \
  --arg platform "$P" --arg release "$RELEASE" --arg component "$COMPONENT" \
  --arg event "$EVENT" --arg ref "$REF" --arg tested "$TESTED" --arg head "$HEAD_SHA" \
  --arg scenario "$CASE" '$ARGS.named')
gh variable set B2_AUTHORITY --repo "$R" --body "$AUTH"
test "$(gh variable get B2_AUTHORITY --repo "$R" --json value --jq .value)" = "$AUTH"
```

Review and approve each [variable write](https://cli.github.com/manual/gh_variable_set) separately. A missing root must fail. No job can certify that the value is still authorised. Reconfirm the external record on reruns and immediately before acceptance.

## Ordered trials

**Execute one authorised attempt at a time. Stop for review after each stage.** Start with stage 1 only. For each case repeat the authority comparison and observation below. Require a fresh signed revision and root for deliberate graph variants, retaining the original approval separately for substitution controls. A denied or unavailable mechanism is inconclusive for any property it prevents observing.

1. Dispatch one public same-owner cross-repository `complete`. Verify the correct component in all five jobs, both planner reads during worker execution, assignment acknowledgements, exact gate membership and terminal checks before expanding.
2. Dispatch `empty` and then the remaining manual controls in table order. Use the cancellation and partial retry instructions separately. Run caller and resolution controls after the basic positive. Do not expand a broken mechanism to another audience.
3. Test a reviewed public push and same-repository PR, then a controlled public fork PR. Check the permission variant separately. Keep PR proposal, tested merge and service head distinct.
4. Test a private caller with the public platform. Repeat `complete`, `wrong-scope`, `swap`, same-repository PR and the permission variant. Repeat full and partial retries from a clean baseline in both visibilities. Repeat complete and substitution PRs from a private fork only if already supported. Record every unsupported cell.
5. Assess merge controls separately. Consider optional artefacts only after direct attribution works.

```sh
gh workflow run caller.yml --repo "$R" --ref main
gh run list --repo "$R" --workflow caller.yml --limit 5 \
  --json databaseId,attempt,workflowDatabaseId,headSha,event,status,conclusion
```

### Manual controls

A positive requires validation **passed**, both acknowledgements or zeros and observer **confirmed**. Every negative below requires validation **blocked** or explicitly absent where indicated. Record observer **confirmed refusal** only if the stated fault and specific refusal are both observed. A green negative, an early acknowledgement on a worker-refusal case or lost independent scan refutes the relevant hypothesis. A different fault, wrong case, late cancellation or missing observation is **inconclusive**. Never convert expected rejection into a successful validation check.

Unless specified, hold the reviewed graph, current protected routes, approval, service rows and all unaffected outputs fixed within each case. The approved scenario itself participates in the binding. Compare against the same case's unvaried expectation. Use the exact `scenario` strings below.

| Case | Variation and retained control | Required independent observation |
| --- | --- | --- |
| `complete`, `empty` | Select two tasks, then zero. Retain one scan unit. | Both service joins and one passing gate each time. Two distinct one-task acknowledgements, then two explicit zero reports. |
| `wrong-role`, `wrong-check` | Planner changes only the report role or check with fresh integrity. Preserve its actual route. | Both workers reject content against the fixed planner and current check before acknowledgement. |
| `wrong-assignment`, `wrong-scope` | Duplicate an assignment ID or substitute a sibling scope and rehash. Keep selected operation and plan commitment. | Both workers reject the reconstructed plan before acknowledgement. |
| `publisher-second` | Substitute the genuine second synthetic return at publication. Keep the selected first reference and identical manifest. | Publisher rejects selection. No planner delivery or worker acknowledgement. |
| `worker-second`, `gate-second` | At the indicated receiver substitute the other operation's exact encoding, retaining the protected selected route, status and equal manifest. | Both workers refuse in the first case. In the second, workers saw the correct plan and only the gate rejects the substitution. |
| `other-run`, `old-attempt` | Rehash a different run or preceding attempt number within the body. Keep actual context and route. On first attempt zero is invalid. Repeat the latter with a full rerun to test a valid previous number. | Both workers reject before acknowledgement. Local tests separately replay complete old routes and bodies. |
| `contradiction` | Both workers observe a failure dependency result against the real successful planner row. | Each refuses on outcome before acknowledgement. |
| `no-plan`, `planner-fails`, `planner-finding` | Suppress delivery with successful exit, fail before publication, then repeat failure with independent finding. | No worker acknowledgement. Gate retains respectively clean, clean and finding. |
| `no-scan` | Omit only scanner output despite successful status. | Gate reports missing scan. Worker success is insufficient. |
| `no-ack` | Withhold the static acknowledgement after a correct planner read. Preserve worker job success. | Gate reports missing static content. |
| `swap`, `duplicate` | Give the static slot the project bytes and valid digest only, then give both slots the same full static edge. Retain original gate dependency expressions. | Wrong-role content then duplicate check and missing membership. |
| `fail-static` | Publish a valid acknowledgement then exit unsuccessfully. | Gate rejects even if GitHub retains the bytes. Record suppression separately. |
| `incomplete` | Drop the static service row before gate reconciliation. Keep original complete read. | Inventory fails with `static-row-missing` and the verified clean scan remains visible. Local tests also vary actual mock page counts, truncation and contradictory pages. |
| `no-final` | Stop before gate decision after successful joins. | No final decision, failed gate and no accepted validation. |

**Identity and status variants.** Keep expectations independent of the observation being varied.

- Keep the pinned graph and replace only the expected component digest in a separately recorded negative root with the digest of the reviewed decoy. Expect component refusal before publication. The normal caller already contains a distinct marker. Any real `b2-consumer-decoy` instead of `b2-platform` refutes resolution. Never install executable candidate changes. With the real digest restored, change only the owner record's expected caller SHA to a different reviewed SHA. Require caller refusal. For a changed caller file, retain the original authorised digest and compare its new blob externally even if the platform never runs.
- On a separately reviewed platform revision add a literal false job condition for static, keeping scanner and gate conditions. Expect skipped status, missing delivery and no acceptable result. A missing check URL or absent skipped row is a service gap. Local tests retain an apparent report and vary failure, skip and cancellation with and without matching dependency conclusions.
- On a separate signed variant, reduce all three readers to `permissions: {}`, retain their token-based GETs, and reduce the caller ceiling accordingly. Record public and private status separately. Actual denial, including a hidden resource or missing token, must block before acknowledgement. A successful public read can give a valid positive and means denial was **not demonstrated**. Never infer private or fork permission from it. Investigate unexpected private access before proceeding. No anonymous fallback, retry with another credential or token logging.

### Event and fork steps

Use separately reviewed caller variants, each with just one additional [trigger](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows). For `push` use `branches: [main]`. Record the signed future main tip, caller digest, new event and authority **before** pushing it. Treat the push itself as execution. For `pull_request` use `types: [labeled]` so the owner can record an existing synthetic merge before applying the approved label. Omit the push trigger here. Keep a single call site and no filters on changed paths.

Prepare an owner-signed branch changing only an inert text marker, in the consumer or approved fork. Review both commits, both parents of the synthetic merge and the exact caller blob at the merge. The service-created synthetic merge needs a separately verified relationship to its parents, not an assumed owner signature. Set `EVENT=pull_request`, `REF=refs/pull/N/merge`, `TESTED` and the expected caller workflow revision to the verified merge, `HEAD_SHA` to the proposal. Keep the proposal repository ID separately. This head/merge relation is a hypothesis. Stop on drift, unavailable variables, different workflow SHA semantics or ambiguous fork approval. Do not silently repin to observed data.

```sh
gh repo fork "$C" --org "$F" --clone=false --remote=false
gh repo create "$D" --private
gh repo clone "$D" private-consumer
```

These are separate later operations. Install the private consumer using the same reviewed consumer procedure. For an eligible private fork use [the fork command](https://cli.github.com/manual/gh_repo_fork) with the private upstream and an eligible destination. Never substitute a public fork for that case. Run the following in the appropriate disposable clone, with the owner-reviewed branch and existing harmless label. `$HEAD_BRANCH` is the approved branch or `owner:branch`. Use a separately named read-only upstream URL for the base when inspecting a fork PR.

```sh
git push origin HEAD:refs/heads/b2-marker
gh pr create --repo "$R" --base main --head "$HEAD_BRANCH" --title 'B2 fixture' --body 'Owner-controlled inert text change'
git fetch "$BASE_URL" "refs/pull/$N/merge"
git show -s --format='%H %P' FETCH_HEAD
git show FETCH_HEAD:.github/workflows/caller.yml | cmp - "$REVIEWED_CALLER"
gh pr edit "$N" --repo "$R" --add-label "$LABEL"
```

Review and record authority between inspection and labelling. Approve a pending run only after verifying the exact fork, commit and contents. Use distinct labels or reviewed PRs for repeat cases. Do not use `pull_request_target` or grant write tokens or secrets to forks.

### Reruns and cancellation

Keep the original caller, approval, event and fixture case for each [rerun](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs). Observe the completed source attempt first. Identify the [REST job ID](https://cli.github.com/manual/gh_run_rerun) via its check URL join. Each line is a separate proposal.

```sh
gh run rerun "$RUN" --repo "$R"
gh run rerun "$FAILED_RUN" --failed --repo "$R"
gh run rerun "$RUN" --job "$PLANNER_JOB" --repo "$R"
gh run rerun "$RUN" --job "$STATIC_JOB" --repo "$R"
gh run rerun "$RUN" --job "$GATE_JOB" --repo "$R"
gh run cancel "$RUN" --repo "$R"
```

- Full repeat of `complete` requires a new attempt, five fresh activations, new check joins, fresh operation and report fingerprints, both acknowledgements and one accepted result. Compare with the earlier attempt. Refuse unexplained identity reuse.
- Failed-only repeat of `fail-static` and single static repeat of a complete invocation can expose the prior successful planner. Hold the current run and attempt fixed and require **worker refusal** on any old planner, then blocked validation.
- Planner plus dependants can leave the old scanner. Workers may acknowledge only a fully fresh planner. Gate must block a retained scan. A gate-only repeat where supported must reject all prior edges. For all subsets record what actually reran. A platform-forced full repeat is a different control. No subset qualifies as a positive.
- Cancel a newly queued `complete` before publication, then `hold-publish` at `publication-window` after the static command-file write but before step exit, then `hold-gate` at `finalisation-window` after computation but before the verdict. The last two have 30-second bounded holds and fail if the window expires. Keep all earlier observations. Require service evidence of the intended interruption and blocked or absent validation. Record completed roles and surviving outputs even on [cancellation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-cancellation). A missed window is inconclusive. Never infer retirement.

### Enforcement controls

Use only owner-reviewed disposable PR variants, one at a time. Preserve original approval and the actual target rules. Inspect merge eligibility and rule evaluations without attempting to merge. Record unavailable controls where there is no applicable rule. Do not configure rules or use a bypass.

| Variation | Validation and expected observer verdict | Enforcement observation |
| --- | --- | --- |
| Omit the call, then use a different reviewed release pin | No authorised result. Confirm missing gate or unapproved release against the retained caller blob and release. | Is the intended check required and missing? Does an alternative satisfy it? |
| Add an inert success job with the observed display label, then replace the call by that job alone | Extra job must block membership or the changed caller must be refused. The imitation alone has no authorised join. | Observe ambiguity or acceptance under the actual expected App and check name. |
| Skip the call with a literal false condition | No credit for a skipped check. A neutral outcome also lacks positive terminal evidence. | Compare with the [documented rule](../../docs/architecture/github-evidence.md#validation-and-merge-enforcement). Do not create neutral checks with write credentials. |
| Same healthy caller under actual administrator and App restrictions | Validation stays tied to its exact terminal gate. | Inspect exemptions, bypass rights and active rules. No exercise of those rights. |

For the inert imitation use a single `ubuntu-24.04` job, `permissions: {}`, one minute timeout and literal `run: 'true'`, with no expression in the command. Review before publication. Treat an accepted imitation as an enforcement failure even if the observer correctly rejects validation. A missing required-workflow feature does not disqualify ordinary validation.

## Observe each attempt

For the first public attempt inspect the fixed refusal codes before expanding the trial.

| Observation | Interpretation |
| --- | --- |
| `missing-DEFINER`, `missing-FILE`, `missing-RELEASE`, `missing-DEFINITION` | The corresponding defining repository, path, SHA or ref expression supplied no value. A `mismatch-` prefix means a value differed from the approval. Check caller fields such as `CALLER` and `CALLER_SHA` separately. |
| `component-context`, `component-inventory-unavailable`, `component-inventory-mismatch` | Action context differs, a reviewed file could not be read, or the installed digest differs. If the entry cannot load at all, look for `b2-action-unavailable` or missing action execution. |
| `references-missing`, `references-count`, `references-path`, `references-sha`, `references-ref` | The referenced workflow projection is absent, ambiguous or differs on the identified field. Never learn a replacement pin from the failure. |
| `visibility-self-missing`, `visibility-planner-missing`, `visibility-planner-pending` | The reader could not establish the necessary current rows within the window. At the gate, role-specific `row-missing` or `row-pending` errors can coexist with independent scanner evidence. |
| `unstable-suite`, `unstable-membership`, `unstable-active`, `unstable-terminal`, `unstable-observation` | Changed suite, lost or remapped identity, state reversal, terminal contradiction or failure to obtain a stable pair. Withhold credit. |

Publishers and recipients fingerprint the exact UTF-8 bytes of the unpadded base64url report, with no JSON quotes, decoding or trailing newline. Reproduce independently using only a harmless synthetic value. This known answer is `35d95694d3f160215db293c7899daa5907837838fb4b8119ed713e32446c1266`. Structured identities and envelope integrity still use canonical `planDigest`.

```sh
REPORT=YWJj
printf '%s' "$REPORT" | sha256sum
```

Use existing owner read access outside the jobs. Record only fixture IDs and digests, requested scopes, service read results, HTTP codes, timings, counts, fixed case and diagnostic codes, visibility and final conclusions. Capture each role's `b2-platform` line, input fingerprints, bounded projected rows and publication or refusal code. Use the Actions UI to inspect just these lines, never bulk logs, raw contexts, event payloads, headers, URLs or service bodies. Keep the observer record private and under 32 KiB per attempt. Stop on overflow. Compare the SHA-256 of each canonical encoded report string as logged by publisher and recipient. An edge fingerprint is diagnostic only.

```sh
gh run view "$RUN" --repo "$R" --attempt "$A" \
  --json databaseId,attempt,workflowDatabaseId,headSha,event,status,conclusion
ATTEMPT_PATH="repos/$R/actions/runs/$RUN/attempts/$A"
gh api -H "X-GitHub-Api-Version: $V" "$ATTEMPT_PATH" |
  jq -c --arg pin "$P/.github/workflows/trial.yml@$RELEASE" \
    '[.repository.id,.repository.owner.id,.id,.run_attempt,.workflow_id,.check_suite_id,.head_sha,.status,.conclusion,[.referenced_workflows[]|[.sha,(.path==$pin)]]]'
gh api -H "X-GitHub-Api-Version: $V" "$ATTEMPT_PATH/jobs?per_page=2&page=$PAGE" |
  jq -c --arg prefix "https://api.github.com/repos/$R/check-runs/" \
    'def check: if startswith($prefix) then ltrimstr($prefix) | if test("^[1-9][0-9]*$") then . else null end else null end;
     {total_count,rows:[.jobs[]|[.id,.run_id,.run_attempt,.head_sha,(.check_run_url|check),.status,.conclusion]]}'
```

Start `PAGE=1` and increment manually, using the approved literal repository and positive decimal IDs only. Verify exact repository URL prefixes before credit, without following any returned link. Require a complete count, empty tail and stable terminal reread within the same bounds as the action. Missing or conflicting evidence stops the comparison. Check the latest run attempt too. Verify each context check ID against exactly one row's check URL and retain the distinct REST ID. Compare the signed caller file, platform and referenced workflow, event, tested identity, service head, approval and action inventory with the external record. Recheck the actual terminal check and App in GitHub, including a single successful gate, completed successful run and no later superseding attempt. No positive from a gate line alone. Report a separate experiment verdict, remaining uncertainty and any effect on feasibility for each case to the owner.

## Limits and cleanup

- Estimate five short jobs per full attempt, typically budget one runner-minute each for planning costs, **15 runner-minutes** at three minutes per job before infrastructure overhead. No more than three roles concurrently runnable in one graph. One run at a time. Stop after ten minutes wall time including queueing, cancel only under explicit authority. At most 45 job-token GETs per full attempt including retries, plus separate observer reads. Check rate limits and remaining budget between runs.
- Proposed ceilings including retries are one initial public run, up to 30 additional public manual attempts, 15 further public event, rerun and enforcement attempts, and 16 private attempts including forks. Total at most 62 attempts, 310 job starts and 930 configured runner-minutes. Private share at most 80 jobs and 240 configured minutes. Count [reruns](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) as attempts, not new run IDs. Reduce scope or request a new budget if exhausted. [Public standard usage](https://docs.github.com/en/actions/concepts/billing-and-usage) is free. Private usage depends on actual allowance and [billing](https://docs.github.com/en/actions/reference/runners/github-hosted-runners#standard-runners-for-private-repositories). Check the account's current rates and stop before chargeable use without explicit approval.
- Zero cache or artefact uploads. At most 32 KiB encoded reports plus routes per full attempt and under 2 MiB of observer summaries for the proposed series. GitHub retains ordinary workflow logs separately. No raw evidence archive.
- Stop immediately on unexpected writes, broader rights, uncontrolled contributors, unreviewed code, unsafe diagnostics, signature or digest drift, unintended runs, ambiguous checks, denied required reads, accepted substitution, early acknowledgement, scanner suppression, unknown cost or absent authoritative finality. Preserve bounded observations. An intentionally missing proof confirms refusal only under its named control.
- After review, recommend closing disposable PRs, disabling unused triggers, withdrawing `B2_AUTHORITY`, and retiring the forks, consumers and platform. Each mutation, cancellation, removal of logs, artefacts, branches, repositories or local clones needs separate owner authority. Review retention and fork network effects first. Public copies may persist. No deletion is part of preparation.

## Optional larger delivery

Design only, outside the direct budget. After a separate decision, pin and review the upload action and dependencies. Compare two distinct protected upload returns for identical small files, one per stand-in. Keep each actual returned immutable ID and archive digest on its original direct edge, bound to check and attempt. Record expected size and file digest independently. Reject a swapped ID even with equal bytes and otherwise matching run metadata. The [local equality control](../../tests/hosted-trial.test.ts) also shows that changing both reference and object removes the distinction. No documented job binding follows from run-associated metadata. If the protected return cannot be established independently, stop this variant.

Use the [separate bounded ZIP design](../../docs/architecture/hosted-feasibility.md#exact-observations-and-checks), including exact-ID metadata, expiry, run and repository, both lengths and digests, a 64 KiB archive cap, one 8 KiB member, reviewed redirect destination and removal of authentication before download. Budget two objects and at most 128 KiB compressed per attempt plus logs, shortest approved retention and separate deletion review. No downloader, uploader or new credential is included.

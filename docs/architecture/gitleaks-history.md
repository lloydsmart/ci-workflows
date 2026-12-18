# Phase 4.2b committed history and outgoing updates

The owner authorised a controlled synthetic trial after [PR #24](gitleaks-snapshot.md#pr-24-hosted-completion). The trusted host builds the verified history and delivers one exact added hunk per isolated scanner process. Git stays outside the payload. The [owner-dispatched experiment](../../.github/workflows/oci-workload-lifecycle.yml) produced [partial AWS evidence](#pr-25-partial-hosted-evidence) and [completed synthetic qualification on Azure](#pr-27-hosted-completion). This implementation is frozen. [ADR-0015](../adr/0015-scanner-coverage.md) carries its coverage requirements forward. Production admission, public hooks, consumer runs and authenticated remote acquisition remain closed.

## Authority and closure

The [fixture builder](../../scripts/history-qualification.ts) records the repository, tested commit and tree, every direct branch, tag and remote-tracking ref it creates, and the complete outgoing stream independently of discovery. It detaches HEAD and supplies its identity separately. The [adapter](../../src/adapters/git-history.ts) checks the resolved HEAD ID twice. A symbolic HEAD can resolve to the same commit. Both passes require the exact sorted names and object IDs of the supplied direct refs, with no symbolic targets in Git's listing. Git can omit a dangling symbolic alias.

The adapter rejects unsupported namespaces, invalid or duplicate ref names, mismatched listings and observed changes to the parsed index entries or normalised authority. The trusted host must keep the source objects and administration stable throughout capture. A ref can change and revert between observations or change after its final enumeration and remain changed at return. [B.3.9 review findings](git-acquisition-feasibility.md#limits-of-the-evidence)

This authority describes the complete **synthetic** repository. An enumeration of a checkout, even with full fetch depth, cannot establish the remote inventory. Phase B must design authenticated, fresh repository, inventory and update boundaries before Phase G integration. An existing single-branch checkout supplies no such evidence. [History obligations](execution-isolation-capabilities.md#independent-secret-scanning)

[B.3.10](git-inventory-authority.md) records the owner-approved directions for qualifying a coherent attempt-time inventory with separately retained event roots and verified detached HEAD in the protected history environment. Continuous source stability remains required.

The internal `pre-push` event identifies a committed candidate and uses operator-pinned policy. It permits full planning only and supplies no project-code opt-in. The input follows [Git's pre-push records](https://git-scm.com/docs/githooks#_pre_push). The local side must be an exact known ref, HEAD, or a full object ID equal to its tip. Each branch or tag destination occurs once. A zero old ID means creation. An old non-zero ID is evidence about the destination, never a traversal cut-off. Force updates therefore include the entire new ancestry. Only `(delete)` with a zero local ID and a non-zero old ID denotes deletion. Deletions remain in the binding and contribute no new root. The adapter rejects malformed records but cannot detect an omitted update from the remaining records alone. Pre-push evidence requires an independently established complete stream. There is no hook or CLI change.

The trusted host reuses the [fixed Git process boundary](git-inputs.md#reading-the-object-store). The observed local Ubuntu Git package was `1:2.43.0-1ubuntu7.5`, with `/usr/bin/git` SHA-256 `2aec6b5c6b431d8d8dee3ef02158dc01547392f57c6255a27c6d77ecacd2308a`. This is an acquisition-host observation. No Git executable, helper, loader, library, PATH or object store enters the scanner runtime.

1. Check storage format, HEAD, refs, index and unfiltered checkout policy. Refuse shallow state, grafts, alternates, promisor packs, replacement refs and linked administrative layouts. Source administration belongs to the host. Candidate content is data.
2. Open a fresh empty-template bare repository. Only bounded `cat-file --batch` reads by full ID use the source object directory. Check each returned ID, kind, length, delimiter and SHA-1 or SHA-256 over the canonical object header and raw bytes. Retain independent bytes, write verified loose objects in the private store and record a SHA-256 per object. Peel tag chains to commits. Check every parent, tree entry and blob from the refs, detached tested commit and outgoing roots. The tested tree must match. No checkout, hook, submodule, filter or fetch runs.
3. Compare each commit tree with **each** parent, or the empty tree for a root. Bind both modes and object IDs for additions, edits, mode changes and deletions. A new path receives the whole added blob. A removed path contributes no added lines. Its history remains in scope. Moves and copies receive the new path independently, including paths that activate different rules.
4. Compare modified blobs in the independent store with `git diff -U0 --full-index --text --no-color --no-ext-diff --no-textconv --no-renames OLD NEW --`. Neither revision is a path. No index, checkout attributes, inherited config or original object directory participates. The [hunk reader](../../src/adapters/git-history-patch.ts) verifies both object headers, positions, counts, deleted and added bytes, unchanged gaps, final suffix and absent final newlines against the retained blobs. Parsing errors and unexpected diagnostics block.
5. Freeze the exact inventory, peeled roots, object metadata, commits, parent comparisons, delta digests and ordered operands. Each operand binds its relative path, original Git mode, starting line, length and SHA-256. A comparison with no eligible bytes gets its own observed empty directory. Discard the temporary Git store. The private view still owns the object closure and supplies detached copies. The trusted coordinator establishes the scanner expectation with this manifest before ordinary planning. An acquisition failure provides no successful evidence.

[Git batch format](https://git-scm.com/docs/git-cat-file#_batch_output) · [Git diff](https://git-scm.com/docs/git-diff) · [Object format](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects) · [Git environment](https://git-scm.com/docs/git/2.43.0)

## Why project hunks

[Bootstrap](../../.github/workflows/bootstrap.yml) uses `--all --full-history --root --no-ext-diff --no-textconv -m HEAD`. The [pinned Git command](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/cmd/git.go) and [Git source](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/sources/git.go) resolve `git` by name and prepend `-C SOURCE log -p -U0` to space-split custom options. Remote link discovery can invoke `ls-remote --quiet --get-url` unless disabled with `--platform=none`. Binary archive handling can invoke `cat-file blob COMMIT:PATH`. The source skips deleted files and ordinary binary patches. Locally a worktree `-diff` attribute hid the controlled text finding even with both external diff and text conversion disabled. Forced text restored it. Disabling rename detection also exposed the path-only finding on an identical-content move. [Git history options](https://git-scm.com/docs/git-log) · [Attributes](https://git-scm.com/docs/gitattributes)

The [pinned parser](https://github.com/gitleaks/go-gitdiff/blob/v0.9.1/gitdiff/parser.go) can advance past a bad header or close its channel on a fragment error. The Git source logs a failed final wait at debug level. The reported commit count reflects fragments reaching the detector. It cannot enumerate empty commits, all merge contributions or skipped files. Even an exact pipe read and a successful exit would leave that gap.

For text, the source calls [Raw on added lines](https://github.com/gitleaks/go-gitdiff/blob/v0.9.1/gitdiff/gitdiff.go) once per hunk and supplies the new path. Author, date, message and commit identity enrich findings. They are outside the scanned text. The [embedded rules](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/config/gitleaks.toml) contain no commit exceptions. The [detector](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/detect.go) applies [overlap filtering](https://github.com/gitleaks/gitleaks/blob/83d9cd684c87d95d656c1458ef04895a7f1cbd8e/detect/utils.go) within each fragment. The trial retains repeated findings across contributions. Line origins stay bound privately. No ignore or baseline fingerprint can depend on the changed starting offset. Whole historical files could join unrelated lines and stdin would lose path predicates. This proposal preserves hunk boundaries and paths. It needs fresh review for a tool or rule change.

## Scanner and evidence

| Identity | SHA-256 |
| --- | --- |
| [GHCR 8.30.1 stdlib tool set](gitleaks-snapshot.md#published-stdlib-image) | `94d2e9e6197db42671391492c14cfe861ed0bacdcc3280163eab0d94afa16162` |
| AWS [history policy](../../src/adapters/gitleaks-history.ts) | `fd6216385e0145083316fff1caacea6f3666a821543abc1a90a7c8ad8ed763d5` |
| AWS [history runtime](../../src/adapters/execution-runtime.ts) | `ee72882ba1de15cf687a1b94875d4f9565569f508ed71f56528ec982fc7eff44` |
| Azure history policy | `c351e0e9ddd6b3c502dfb407e3d3225e93dfbc43fd5f76e7e3fa28fa4bef2a25` |
| Azure history runtime | `be9c2200d9ffb0b9aa9aa64d54de9b759b196ca1f135350be8ee1c35c4a1a6e9` |
| PR #25 coordinator source manifest | `df387cdb8f53439f89c29ab93d32da6e2b0f9626a5d5cc64185316cf582228ff` |
| PR #26 coordinator source manifest with corrected assertions | `fd7e82e22263c9ce35868bce0ed0d863ee8b8b1d5fa6f6955c8b10a6114ba614` |
| Coordinator source manifest for both profiles | `3334f48080c7e4f58df416c9b3ffd0c9c0af25a020803c854421d048b979aca1` |

Use the exact [single-operand invocation](gitleaks-snapshot.md#snapshot-policy-and-upstream-semantics) with the 222 upstream rules, fixed sibling config, full redaction, no baseline, absent ignore location, inline allowances disabled, five decode passes, zero archive depth and findings exit 23. Only the fixed synthetic table can supply bytes and names to the service. Each hunk appears as read-only regular data, including text from executable files. No additional syscall, executable-memory or signal permission is needed. The standalone refusal remains in force.

The current tested root, index and working root prohibit both scanner policy names. Historical policy files are isolated operands. They cannot become configuration or influence another hunk. A non-empty upstream exclusion, binary classification or archive skip cannot satisfy the processed-byte check. Inputs require supported regular UTF-8 text without NUL. Refuse unsupported paths, symlinks, gitlinks and empty path-only PKCS #12 fragments.

The [execution coordinator](../../src/adapters/gitleaks-execution.ts) binds each ordinal, manifest, scope, verified closure, mounted object, reservation and activation pair to a single release. The [history service](../../scripts/oci_internal_service.py) requires one positive read of the original hunk through its full length and EOF, or the original empty directory through enumeration EOF. The private worker parser requires exact per-hunk detector bytes and consistent clean or finding terminal records. Each channel separately reconciles ordinals with parent edges, root patches, tested commit, every ref and the complete graph including outgoing tips. Any missing contribution blocks. Each released process also needs a matching [independent retirement](oci-independent-recovery.md). The gate receives only bounded severity findings and fixed outcomes. The [four coverage obligations](execution-evidence.md#independent-scanner) remain mandatory.

| Resource | Ceiling |
| --- | --- |
| Synthetic inventory | 32 refs, 256 bytes per ref, 16 outgoing records in 12,288 bytes |
| Graph | 64 commits, 128 parent or root comparisons, 256 objects, 1,024 expanded tree entries, 12 directory or tag levels |
| Input bytes | 8,192 cumulative path bytes, 256 per path, 100 per component, 100,000 per object, 1 MiB each for retained objects and projected content, 512 KiB per diff |
| Trial | 15 seconds acquisition, 64 operands, 120 seconds per history assignment, 30 seconds per service exchange |
| Per release | Existing two-second workload, 96 MiB leaf, 20 tasks, no stdout, 256 stderr bytes, 256 findings across the attempt |

Each operand transfers the full 23,294,237-byte verified executable and requires a fresh pair of services. This cost limits the experiment to small histories. No truncation, batching shortcut or consumer performance claim is authorised.

## Evidence boundaries

The [local graph tests](../../tests/git-history.test.ts) exercise both storage formats, retained bytes after source removal, malformed patches, missing and substituted objects, changed inventories, invalid updates, shallow state, unsupported objects, limits and stale scopes. The [cache-backed controls](../../tests/gitleaks.test.ts) compare real processed bytes and finding counts against native Git mode with forced text and no rename detection on the admitted synthetic graphs. The native comparison uses only a temporary search directory containing the host Git. It supplies behavioural evidence only.

Clean and equal-tree histories scanned cleanly. A detector-shaped commit message alone did not trigger a finding. The initial-only, annotated-tag, renamed path, detached tested, outgoing branch and multiple-update cases each yielded one finding. The merge resolution yielded two. The historical policy case retained the finding but lost coverage on the globally excluded TOML. A skipped ordinary file also left coverage incomplete. Invalid ordinary policy did not suppress scanning. The compared push used two distinct equal-tree commits, an independently built baseline context, no fallback and zero ordinary tasks. The ordinary-user controls withheld scanner service evidence and the local gate blocked.

The [hosted driver](../../scripts/history-qualification.ts) requires all 14 scenarios in one owner dispatch on a [reviewed profile](internal-execution.md#host-profiles-for-the-synthetic-experiment), after lifecycle, recovery, internal assignment, formatter and snapshot controls. Both the complete-history aggregate and the genuinely empty committed comparison must pass. Require all negative dispositions, rejection of both snapshot modes, the substituted outgoing manifest and the stale attempt, cancellation before release and independent original retirement. [The three Azure attempts after PR #26](internal-execution.md#azure-attempts-after-pr-26) stopped before the coordinator. The subsequent Azure result applies only to the synthetic trial. No consumer coverage is claimed.

## PR #25 partial hosted evidence

[PR #25](https://github.com/lloydsmart/ci-workflows/pull/25) merged at [`9c125ffae8a0f524ff413751adbb16a0d0d71da4`](https://github.com/lloydsmart/ci-workflows/commit/9c125ffae8a0f524ff413751adbb16a0d0d71da4). [Post-merge Bootstrap CI](https://github.com/lloydsmart/ci-workflows/actions/runs/48971374578) passed. [Owner dispatch 48971377537, job 150622771773](https://github.com/lloydsmart/ci-workflows/actions/runs/48971377537/job/150622771773) failed on attempt 1, image `20261129.29.1`, kernel `7.0.0-1018-aws`, systemd `255.4-1ubuntu8.19`. All 18 source pins matched. The lifecycle, recovery, shfmt and snapshot controls passed. Both snapshot modes were rejected for history work.

| History case | Scanner | Aggregate | Retirements |
| --- | --- | --- | --- |
| `clean` | passed | passed | 3 |
| `initial` | failed | blocked | 5 |
| `tag` | failed | blocked | 5 |
| `rename` | failed | blocked | 5 |
| `historical-policy` | error | blocked | 7 |
| `tested` | failed | blocked | 4 |
| `merge` | failed | blocked | 8 |
| `outgoing` | failed | blocked | 5 |

All eight cases reported the expected history policy and runtime digests. All 42 history receipts recorded `populated_zero`, with 84 distinct service activations and 42 distinct releases. The next terminal record was `internal_assignment=incomplete`. The log identifies no failing assertion and establishes no result for `multiple` or the later cases.

Local reproduction with the merged [evaluator](../../src/core/results/evidence.ts) and the multiple-update fixture isolated a failing assertion in the [merged driver](https://github.com/lloydsmart/ci-workflows/blob/9c125ffae8a0f524ff413751adbb16a0d0d71da4/scripts/history-qualification.ts#L342-L375). It required `error` for both substitutions. Removing the outgoing tag preserves the work ID but changes scope. Both rows are malformed and the outcome is `error` with reason `malformed-report`. A retry changes the work ID. Both rows are unexpected and the outcome is `missing` with reason `missing-host`. The corrected assertions require both rejections to block without accepting coverage or findings. The local regression exercises both paths with synthetic evidence. The Azure job below confirmed both rejections.

## PR #27 hosted completion

[Run 48992509289, job 150690076370](https://github.com/lloydsmart/ci-workflows/actions/runs/48992509289/job/150690076370) completed the [14-scenario driver](https://github.com/lloydsmart/ci-workflows/blob/018b6b58eac7d847a6ee1b46a52d43f232638681/scripts/history-qualification.ts) in one attempt on the [final Azure baseline](internal-execution.md#pr-27-hosted-completion). Both snapshot modes were rejected as history evidence. The log contains 13 `history_case` records and a separate cancellation record for `withdraw`.

| Scenarios | Scanner | Aggregate |
| --- | --- | --- |
| `clean`, `compared` | Passed | Passed, including a genuine empty comparison with no ordinary tasks |
| `initial`, `tag`, `rename`, `tested`, `merge`, `outgoing`, `multiple` | Failed with findings | Blocked |
| `historical-policy`, `incomplete`, `output-limit` | Error | Blocked |
| `planning` | Passed independently | Blocked on planning failure |
| `withdraw` | Release withheld, retirement confirmed | No scanner delivery or host result |

All 13 result rows match the Azure policy and runtime digests above. Their retirement counts reconcile to 59 `history_original=populated_zero` records, 118 distinct service activations and 59 distinct releases. The multiple-update case recorded `history_substitution=blocked stale_attempt=blocked`. The cancellation record is separate from those 59 receipts. AWS history evidence remains partial. Remaining qualification transfers to the replacement backend.

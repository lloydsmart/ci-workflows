# Configuration and trusted policy

## Schema and loading

Discovery and ordinary static validation policy need no consumer configuration. A verified snapshot without `.github/ci-workflows.yml` supplies an empty layer. A consumer that wants to declare the schema version explicitly can use this entire file.

```yaml
version: 1
```

The following example declares a formatting requirement for a repository with one legacy file. If a trusted policy source supplies this document, its exclusion can apply to Python formatting. Secret scanning still covers the file. The project supplies a line length while inheriting the repository's other formatting settings.

```yaml
version: 1
defaults:
  python.format:
    requirement: required
    findings: warning
    adoption: all
    exclusions:
      - service/legacy.py
projects:
  - root: service
    capabilities:
      python.format:
        lineLength: 88
hints:
  - path: infra/dev-stack.yaml
    capability: compose.validate
```

A contributor could propose the following replacement. The extra formatting exclusion and plugin grant would need trusted authority before taking effect. A reviewer can see the requested file, capability, operation and target. The grant identifies a prospective contract target. The platform has no reviewed plugin invocation for it.

```yaml
version: 1
defaults:
  python.format:
    exclusions: [service/legacy.py, service/generated.py]
grants:
  - capability: python.lint
    project: service
    operation: project-code
    target: service-lint-plugin
```

| Key | Schema v1 |
| --- | --- |
| `version` | Required integer `1`. |
| `defaults` | Optional map from registry capability ID to its settings. Each entry concerns that capability alone. |
| `projects` | Optional list of objects with a `root` directory selector and a `capabilities` settings map. Both fields are required. |
| `hints` | Optional list of `{path, capability}` pairs. A literal file may be proposed for `shell.lint` or `shell.format`. A path ending in `.yml` or `.yaml`, case-insensitive, may also be proposed for `compose.validate`. Hints add candidate applicability evidence for later review. |
| `grants` | Optional list of `{capability, project, operation, target}` tuples. The project is an exact directory identity and can be named independently of `projects`. Operations are `project-code`, `network` and `credential`. Each target names one prospective contract resource using 1–63 lower-case ASCII letters, digits or hyphens, starting with a letter. The complete tuple must match. |

Capability IDs are the ten stable names in registry v1. The scanner takes repository-level `requirement` and `findings` fields only. Platform invariants reject attempts to relax either. The other nine capabilities accept the first three settings below. [Capability identities](../capabilities.md#v010-candidates)

| Setting | Values and meaning |
| --- | --- |
| `requirement` | `required` coverage needs a satisfactory result when applicable. `advisory` records coverage and findings without imposing that requirement. |
| `findings` | Lowest severity at which findings violate policy. `warning` includes warnings and errors. `error` includes errors. Each future validator must establish its native severity mapping. |
| `exclusions` | List of exact repository-relative files for this capability. A project list can name only files strictly beneath that project. An empty list explicitly requests no excluded files. |
| `adoption` | `all` or `changed` for `python.format` and `shell.format` only. The latter requests gradual adoption on changed inputs. The planner must establish the relevant changes and the validator must enforce the resulting scope. |
| `lineLength` | Integer from 40 to 200 inclusive, for `python.format` only. A style preference measured in columns. |

Paths are literal, case-sensitive, repository-relative Git paths. Each component contains 1–255 ASCII letters, digits, dots, underscores or hyphens. Slashes separate components and the complete path may contain at most 1,024 bytes. Empty components, `.`, `..` and case-insensitive `.git` components are invalid. A project selector additionally accepts `.` for the root directory, represented internally as the empty path. Project settings apply at the named directory and below it on component boundaries. Within a document, duplicate projects or nested project roots are ambiguous and fail validation. Thus `lib` and `library` can coexist, whereas `lib` and `lib/api` cannot. Exclusions, hints and grants each reject duplicate entries in their own list. The schema accepts no wildcard selectors, commands, trust flags or tool-specific options beyond the listed fields. [Schema validator](../../src/core/policy/schema.ts)

The loader reads the regular file from the selected snapshot, including index bytes in staged mode. An opaque `.github` parent prevents verification of absence. An unreadable file or a short read reports unavailable input. A directory, symlink or gitlink at the configuration path, malformed content or a schema error reports invalid input. Both outcomes prevent policy resolution.

The parser accepts one UTF-8 YAML 1.2 core document of up to 16 KiB. Before composition it limits input to 4,096 lexer tokens, 1,024 explicit syntax nodes including keys, 12 concrete collection levels and 64 concrete entries per collection. Schema validation also caps the resulting collections at 64 entries. Keys must be unique strings. The loader rejects directives, explicit tags, anchors, aliases, merge keys and the keys `__proto__`, `constructor` and `prototype`. Numeric fields use unsigned decimal integers without leading zeroes. Parsing reads the supplied bytes as data, with no includes, network requests or execution of consumer code. Diagnostics identify a failure category without quoting the source. If the host has enabled upstream token or stream debugging, loading a present file reports unavailable. [Snapshot loader](../../src/core/policy/load.ts) · [YAML adapter](../../src/adapters/policy.ts)

## Trusted policy selection

Each invocation has two independent inputs. The candidate capture identifies the proposed configuration in the tested commit, index or working tree. The authority evidence names the issuer, the source class, an immutable policy commit **and its root tree in the same repository**, and the run to which the selection applies. The run contains the repository, event or local mode, a host-issued run and attempt identifier or fresh local invocation identifier, and the exact candidate snapshot identity. Repository, authority and invocation identifiers are opaque strings of 1–256 ASCII letters, digits or characters from `._:/@-`. The local snapshot identity includes its capture mode and SHA-256 digest. [Input contract](../../src/core/policy/trust.ts) · [Snapshot identities](repository-snapshots.md)

The following are selection rules for a future trusted adapter. The core checks identity, source class and capture status. Establishing who controlled the chosen commit requires evidence outside the candidate repository contents. A mutable ref, matching Git object ID, event claim or successful comparison alone cannot establish that authority. [Git input boundary](git-inputs.md) · [GitHub event semantics](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)

| Run | Intended authority evidence |
| --- | --- |
| Pull request | Select an independently owner-approved policy pin or the identified, authorised target-base revision. Verify the target repository and protection or equivalent approval. Exclude the proposal head and synthetic tested merge from policy selection. The merge base used for a diff has no standing as policy. |
| Push | Start from the owner's enrolled policy source. Verify the exact approved commit independently of the push and establish freshness. A feature branch's previous commit, a force-push baseline or a tag creation cannot establish approval. The tested revision can supply policy only when separately established as owner-approved. |
| Merge group | Verify the intended queue target and select its authorised base policy or an independent approved pin. The synthetic group commit contains queued changes and cannot supply its own policy. |
| Manual dispatch | Authenticate the caller and the permitted policy source for the intended repository. Resolve an approved pin outside the dispatch inputs. Selecting a branch or tag to test gives that revision no policy authority. |
| Schedule | Resolve the enrolled owner-approved policy for the scheduled invocation. Verify repository, caller, immutable revision and applicable approval even when the schedule runs on the default branch. |
| Staged or working tree | Use a separately supplied operator pin to an owner-established policy revision. Bind that source to the selected repository and fresh invocation, capture its committed bytes, then load the candidate from the index or working-tree snapshot. A local HEAD, upstream tracking ref or edited file alone is insufficient. |

The host must authenticate the caller and policy issuer, verification rules and any bypasses, repository and checkout, run and attempt, policy source freshness and pinned platform implementation. It must also authenticate the eventual check producer. A repository lacking enforceable branch protection needs an independent owner-authorised pin or equivalent authority. The current host adapter supplies comparison inputs only. The tests supply authority evidence as fixtures. [Trust tests](../../tests/policy-trust.test.ts) · [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use)

Missing evidence, an unexpected source, an invocation or snapshot mismatch, and an invalid or unavailable layer stop resolution. Defaults require a positive absence observation in the identified snapshot. For local captures this means absence from the selected inventory, which in working-tree mode excludes ignored untracked files. Failure to resolve policy leaves independent secret scanning applicable. A future gate must account for the policy failure as well as the scan.

## Effective values and proposed changes

The resolver produces a repository row and a row for each declared project root in either document. A source belongs to the deepest matching row. At that location the resolver reads the trusted document and the candidate document separately. Each document supplies a matching project's explicit field or, when omitted, its own repository default. Trusted repository minima for requiredness, findings and adoption also bind trusted projects. This preserves a trusted `service/private` restriction when a candidate introduces a broader `service` selector. [Resolver](../../src/core/policy/resolve.ts)

| Field or collection | Platform default | Trusted and candidate resolution |
| --- | --- | --- |
| `requirement` | Required when applicable. Repository secret scanning is always required. | Trusted policy may select advisory coverage for other capabilities. An explicit trusted repository `required` applies to every project. The candidate can strengthen an advisory bound to `required`. An explicit `required` declaration keeps its original scope and provenance even when it matches the default. The planner records a blocking obligation for a declaration without an included required source. |
| `findings` | `error` for ordinary capabilities. All secret findings violate scanner policy, represented by the strictest v1 threshold, `warning`. | A project can strengthen repository `error` to `warning`. A trusted repository `warning` binds trusted projects. A candidate `error` at any level cannot loosen an effective trusted `warning`. Proposed scanner relaxations are recorded as rejected by the platform. |
| `adoption` | `all` | Trusted policy may enable `changed` for either formatter. An explicit trusted repository `all` binds trusted projects. The candidate may request `all` in a region that permits `changed`. A new request to check only changed inputs is deferred until trusted. |
| `exclusions` | Empty | In each document a project’s explicit list replaces that document’s entire repository list for the matching region. With no candidate list the trusted list applies. With a candidate list the effective set is its intersection with the trusted list. Extra candidate paths are recorded as deferred. An empty candidate list restores all files in that region to the capability’s scope. |
| `lineLength` | Unspecified | An explicitly trusted value fixes the preference for the region. The trusted project can replace its repository value. Where trusted policy leaves it open, either candidate level may supply a valid value, with the project taking precedence. A conflicting candidate value is deferred. |
| `hints` | Empty | Union by exact path and capability. A hint shared by both documents keeps trusted provenance. A candidate-only hint retains candidate provenance. Each hint still requires supporting discovery evidence. |
| `grants` | Empty | Only complete tuples from the verified trusted document establish standing grants. A candidate-only tuple is recorded as deferred. |

For example, suppose trusted policy excludes `service/legacy.py` and `service/old.py` for `python.format`. A candidate list of `[service/legacy.py, service/new.py]` leaves only `service/legacy.py` excluded. The effective row records the narrowing and the audit identifies the deferred request for `service/new.py`. Dropping the entire field instead inherits the trusted list. A change to this formatter's settings has no effect on any other capability.

Each effective field identifies its platform, trusted or candidate origin and its repository or project scope. The policy also identifies the candidate snapshot and trusted revision. Rejected and deferred entries name the field, proposed value, originating scope, affected scope and reason. A valid proposal can go forward for review while the current run uses its effective bound. A later run can adopt a new exception or standing grant when an independent authority establishes the revised document as trusted. Omitting a trusted field or grant from the candidate document supplies no revocation. The immutable comparison retains the proposed removal for review. A platform invariant continues to bind every trusted revision. [Resolution tests](../../tests/policy-resolve.test.ts)

## Standing grants and local opt-in

A grant is an exact capability, project, operation and target tuple. For example, `{capability: python.lint, project: service, operation: project-code, target: service-lint-plugin}` identifies a proposed project-code permission. A different target, a child project or a different operation requires its own tuple. Network and credential grants name prospective resources independently. Target identifiers carry no commands, URLs or credential material. Publishing, deploying, creating releases and mutating repositories have no grant representation in this validation schema.

An operator running a staged or working-tree check can separately opt in to specific project-code tuples for that invocation. The opt-in must identify the same repository, invocation, mode and candidate digest, contain at most 64 distinct tuples, and have an exact matching standing grant for each permission to count. A different invocation, even at the same digest, needs a fresh opt-in. Grant assessment records standing authority, local opt-in status where required, and the outstanding validator contract. Every existing module remains declaration-only. The planner checks reviewed invocation and enforcement evidence independently of the grant. Tests supply synthetic contracts for these checks. [Grant assessment](../../src/core/policy/resolve.ts) · [Execution authority](../adr/0001-execution-authority.md)

## Native validator configuration

Native settings remain inputs to individual modules. The configuration resolver reads only the central file. A future module must enumerate all configuration and ignore files the tool discovers, every permitted reference and environment input, any implicit hooks or plugins, and the actual source and target boundaries. Its contract must show how to apply admissible formatting preferences, preserve mandatory rules, coverage and findings thresholds, and verify which inputs the tool examined. This includes inline suppression, native baselines, severity remapping and settings that indirectly load code. A candidate-native exclude cannot implement a central trusted exception without an exact scope match. Unsupported controls require an explicit unavailable enforcement condition. Any path that loads project code requires its own grant, isolation and local opt-in where applicable. [Security model](../security.md) · [Module contracts](../adr/0005-capability-modules.md)

Read-only inspection of Homelab and the Aruba and UniFi certificate renewers informed this distinction. Homelab separates committed-history scanning from native lint settings and controls attempts to suppress findings. The renewers carry formatter preferences alongside rule and ignore settings. The schema can express a bounded style preference and an independently authorised per-capability exception. Each future integration still needs to demonstrate equivalent enforcement on a named revision before the coverage matrix changes.

## Coverage evidence for Phase 2D.2

`policyCoverage` accepts the committed candidate's impact assessment and effective policy. It checks repository, commit, tree, registry version and compatible comparison purposes. The caller must supply the assessment freshly produced for this invocation and its selected ranges. Phase 2C impact records identify comparison endpoints and tested content and do not authenticate a run attempt. Staged and working-tree policy resolution uses the local snapshot identity directly. A committed impact report cannot represent either local mode. [Coverage hand-off](../../src/core/policy/coverage.ts) · [Impact contract](module-registry-and-impact.md)

The hand-off retains both inputs, including explicit exclusions, advisory settings, missing grants, fallbacks, dependencies, affected and unaffected scopes, and unresolved evidence from historical and candidate snapshots. For each explicit requirement it reports whether a matching candidate target was observed in the required region. Each hint records whether the same path already supplied source evidence for its capability. An unmatched hint requires discovery review. Hints never clear uncertain ownership, interpreter, dependency or target evidence. A matching target still needs an enforceable invocation and subsequent results.

For example, an unfamiliar suffix alongside a shell script yields an unknown-input observation while ordinary applicable static policy remains resolvable. A consumer naming an undeclared capability ID gets a configuration error. A known capability explicitly required in a directory without a matching source produces `no-candidate-target`. None of these observations can establish successful coverage. Full fallback widens assessed scope and carries the same grant and enforcement evidence forward. [Integration tests](../../tests/policy-coverage.test.ts)

Phase 2D.2 looks up the effective row using each source file’s parent directory. An exact exclusion affects only that file and capability. For example, a Python project can have one formatting partition for its source directory and a second with a different line length for its tests. Both retain the original Python project and its manifest relationships. Other capabilities use their own effective settings. Files with equivalent operational settings and authority can share a partition even when different policy rows supplied them. A reviewed invocation that requires the whole target becomes unavailable when the partition covers only a subset. [Scope resolution](../../src/core/planning/scope.ts) · [Partition tests](../../tests/planning-scope.test.ts)

A requirement retains its capability, declaring source and directory. The planner records whether it found a required, non-excluded source in that region. An absent target, an entirely advisory set of sources, or exact exclusions covering every required source each leaves a blocking obligation. For example, a repository declaration can require formatting while a project row uses a permitted advisory setting. If that project contains the only Python files, the advisory formatting work and the unmet repository requirement both appear in the plan. A required source covered by an explicit declaration still needs an enforceable invocation when impact or changed-only adoption excuses execution. The gate accounts for missing support without expecting a worker result. An unmatched hint remains open for discovery review. It becomes a blocking applicability question when an explicit requirement covers its capability and location.

A known target cannot establish coverage of another candidate path whose discovery evidence remains incomplete. For example, a project that explicitly requires shell lint may include a recognised shell script and an extensionless file whose header exceeds the inspection limit. The latter observation names `shell.lint` in `blockingFor`. The planner considers script-header uncertainty for shell and Python capabilities and unresolved YAML purpose for Compose. It checks the applicable declaration, effective requiredness and exact exclusions for that path. Changed-only adoption limits execution and leaves the applicability question open. A generic unknown-file observation and historical observations have no such obligation. Known targets carry unresolved ownership and dependency evidence on their partitions. [Scope tests](../../tests/planning-scope.test.ts)

Trusted changed-only formatter adoption uses the changed paths from a reliable comparison. A reliable empty comparison yields no changed formatting inputs. Full requests and unavailable comparisons leave the changed-file set unknown. The affected formatting scope then records unavailable adoption evidence, with the effective requiredness for Phase 2E. The independent scanner retains its own repository-wide requirement in all cases. [Validation plan and aggregate hand-off](validation-planning.md)

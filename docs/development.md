# Developing CI Workflows

Phase 1 supports development on Node.js 24. The reproducible Linux x64 setup uses Node.js 24.24.0 and its bundled npm 11.21.3. GitHub selects the patch version of its native `node24` action runtime. The two entry points use only the informational operation `about`. [Node.js release archive](https://nodejs.org/dist/v24.24.0/) · [GitHub action runtime reference](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax#runsusing-for-javascript-actions)

## Redevelopment boundaries

The [PR #27 experiment](architecture/internal-execution.md#pr-27-hosted-completion) is frozen. Keep existing scripts, workflow descriptions and recorded results as behavioural references. Do not extend or requalify the Python backend, use it as a fallback or add validators during the reset. Production execution remains unavailable. The [Phase B decisions](architecture/redevelopment-qualification.md#owner-decisions) select a conditional [native build reference](architecture/replacement-design.md#7-native-dependencies-and-build-reference). No developer or consumer build prerequisite changes. The [staged exception](roadmap.md#phase-b-progression-exception) grants no implementation, measurement or experiment authority.

The layout and commands below describe the existing development foundation. No Rust toolchain or native distribution has been introduced. Keep host details outside the strict TypeScript core. The [distribution decision](adr/0014-native-distribution.md) extends source review to precompiled native artefacts in the same immutable signed release. After replacement qualification, [Phase F](roadmap.md#implementation-phases) removes first-party executable Python dependencies, including test and workflow tooling. Consumer Python support and reviewed upstream Python runtimes remain in scope.

## Install and check

From the repository root, select the version in [.nvmrc](../.nvmrc). With nvm, run `nvm install` and `nvm use`. Confirm `node --version` and `npm --version` before running the checks.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm run lint
npm run format:check
npm run bundle:check
npm test
```

`npm ci` installs from the lockfile. Keep optional platform packages enabled for the compiler, linter and bundler. The project disables dependency install hooks in [.npmrc](../.npmrc). Run `npm run format` to format TypeScript and hand-maintained JSON. The Node.js test runner executes the TypeScript tests directly. Tests exercise both standalone bundles in temporary directories and check output and exit codes for valid and invalid input. [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) · [Node.js TypeScript support](https://nodejs.org/docs/latest-v24.x/api/typescript.html) · [Node.js test runner](https://nodejs.org/docs/latest-v24.x/api/test.html)

## Build and verify the bundles

`npm run build` produces [dist/cli.mjs](../dist/cli.mjs) and [dist/actions.mjs](../dist/actions.mjs). Review source and generated changes together. To verify someone else's changes, run `npm run bundle:check` **before** running the build. It rebuilds in memory and compares the directory entries and file bytes with the proposed distribution. After editing source, build, check again and run the tests. The build inspects esbuild's input and import lists to keep the foundation bundles self-contained. [esbuild build API](https://esbuild.github.io/api/)

```sh
npm run build
npm run bundle:check
npm test
node dist/cli.mjs about
INPUT_OPERATION=about node dist/actions.mjs
```

Either file can be copied and run with Node 24 alone. Both print `CI Workflows development foundation. No validation was run.` An absent or unknown operation exits with status 2. The CLI also rejects extra arguments. The [action metadata](../action.yml) maps the native GitHub entry point to the same bundle exercised locally.

## Source layout

| Location | Responsibility |
| --- | --- |
| [src/core](../src/core/foundation.ts) | Platform-independent TypeScript shared by both adapters. Its own strict compiler check has only the ECMAScript standard library and no ambient Node or browser types. |
| [CLI adapter](../src/adapters/cli.ts) | Translate command-line arguments and write the result or usage diagnostic. |
| [Actions adapter](../src/adapters/actions.ts) | Read the action input and translate the result to process output and status. |
| [Git input adapter](../src/adapters/git.ts) and [GitHub event adapter](../src/adapters/github.ts) | Internal revision selection and snapshot acquisition. Tests combine disposable repositories with synthetic events and exercise the platform-independent [comparison selector](../src/core/comparison.ts) and [snapshot contract](../src/core/snapshot.ts). [Git inputs](architecture/git-inputs.md) · [Repository snapshots](architecture/repository-snapshots.md) |
| [Discovery engine](../src/core/discovery/index.ts) and [UTF-8 adapter](../src/adapters/discovery.ts) | Internal detectors inspect a single snapshot and resolve evidence-backed relationships. [Scope, limits and measurements](architecture/capability-discovery.md) |
| [Module registry](../src/core/modules) | Internal capability declarations match discovery evidence, group candidate sources and describe the inputs that can affect each scope. [Contracts and examples](architecture/module-registry-and-impact.md) |
| [Impact adapter](../src/adapters/impact.ts) | Acquire bounded committed evidence for the selected ranges and candidate revision. The shared assessment identifies affected and unaffected targets and carries gaps forward. |
| [Configuration loader](../src/adapters/policy.ts) and [policy engine](../src/core/policy) | Parse a bounded snapshot file, verify the binding to the selected policy revision, resolve admissible fields and preserve coverage evidence for the planner. [Schema, examples and trust contract](architecture/configuration.md) |
| [Internal planner](../src/core/planning/index.ts) and [acquisition adapter](../src/adapters/planning.ts) | Compose identified discovery and policy, assess expected tasks, and issue the versioned planning hand-off. The production adapter supplies the empty reviewed catalogue. [Planning contract](architecture/validation-planning.md) |
| [Aggregate evaluator](../src/core/results/index.ts) | Verify the planner return and independently established invocation, reconcile evidence and coverage, and produce a version 1 decision. [Result contract](architecture/aggregate-results.md) |
| [Process contract](../src/core/process.ts) and [Linux adapter](../src/adapters/process.ts) | Exercise bounded termination and output collection with synthetic programs. Production execution requires an identity-safe backend. [Limits and lifecycle](architecture/process-execution.md) |
| [Tool catalogue](../src/core/provisioning/catalogue.ts) and [provisioning service](../src/adapters/tool-provisioning.ts) | Acquire reviewed Linux x64 assets, verify cached and downloaded bytes and hand off selected files. [Design](architecture/tool-provisioning.md) · [Live exercise](architecture/tool-catalogue.md) |
| [Build script](../scripts/bundle.ts) and [tests](../tests) | Development-only bundling, byte comparison and tests. |
| [dist](../dist) | Generated JavaScript distributed alongside its corresponding source. |

For a focused discovery check run `node --test "tests/discovery*.test.ts"`. Synthetic fixtures cover bounded reads, overlapping evidence, malformed inputs and workspace membership. Disposable Git repositories exercise committed, staged and working-tree discovery, including partial staging and executable configuration sentinels.

For a focused Phase 2C check run `node --test tests/modules.test.ts "tests/impact*.test.ts"`. When adding a capability, test its applicability independently and describe the inputs that could invalidate each target. Exercise an edit that should leave unrelated scopes unaffected and one that requires broader coverage. Include the historical side for deletions or changes of ownership. The complete foundation suite and both public entry points use the commands above.

Run `node --test "tests/policy*.test.ts"` for the Phase 2D.1 checks. They load the documented examples, exercise untrusted YAML and partially staged files, compare candidate and trusted fields, and join policy to committed impact evidence in a disposable repository. They simulate an independently authorised input for each run type. Hosted source verification and actual validator behaviour require later integration tests.

Run `node --test "tests/planning*.test.ts"` for the Phase 2D.2 checks. The integration fixture builds actual Git objects, selects a hosted comparison and captures a partially staged checkout. Unit fixtures exercise reviewed invocations, grants, missing controls, policy-sensitive impact, canonical identities and planning failures. Positive readiness examples use synthetic controls. Both distributed entry points still run only `about`.

Run `node --test "tests/result*.test.ts"` for Phase 2E. Fixtures select an actual in-process planner return, supply reviewed test invocations and independently construct report deliveries and host observations. Check extensions through `evaluateAggregate` as well as the evidence readers. Exercise the reported findings, validation contract, host status, exact scope and producer independently. The authority for an execution integration and its native exit-status mapping needs separate review. [Execution evidence contract](architecture/execution-evidence.md)

Run `node --test "tests/process*.test.ts"` on the Linux x64 development baseline for Phase 3A. Use the cooperative fixture backend for real subprocesses. Model group-ID reuse with a fake target and clock. A leader exiting and a process group disappearing are separate observations. Exercise both, including a descendant that keeps a pipe open. Test stream and cleanup faults independently and check that inspecting or serialising a result exposes only safe metadata. [Process execution](architecture/process-execution.md)

Run `node --test "tests/tool-*.test.ts"` for Phase 3B. The suite uses synthetic transfers, inert ELF and archive bytes, and real private temporary cache directories. Follow the [catalogue update procedure](architecture/tool-catalogue.md#licensing-and-version-updates) for a version change. For a separately authorised live exercise, a trusted harness creates a fresh mode-0700 directory, passes its local cache to `provisionTool` with a frozen catalogue entry and `allow-upstream`, then repeats with `cache-only`. Check both tool digests and rehash the returned files in memory. The expected dispositions are `stored` and `verified-hit`. This exercise requires no program launch. [Recorded results](architecture/tool-catalogue.md#live-provenance-review-10-december-2026)

## Dependency and provenance review

The private package uses `AGPL-3.0-only`. The internal discovery engine uses smol-toml 1.9.1 to parse Python and Cargo manifest tables, arrays, quoted keys and duplicates. The existing development tools provide no TOML parser. The pinned npm package identifies the Squirrel Chat source repository and matches the upstream release version and BSD-3-Clause licence. Its published package has no runtime dependencies or install hooks. The parser operates on supplied text, uses null-prototype tables and provides depth and unsafe-key controls. [Upstream package metadata](https://github.com/squirrelchat/smol-toml/blob/v1.9.1/package.json) · [Parser source](https://github.com/squirrelchat/smol-toml/blob/v1.9.1/src/parse.ts)

BSD-3-Clause permits inclusion with the project's licence. Redistribution must retain the copyright, conditions and disclaimer and observe the non-endorsement clause. The current informational bundles contain only project code. Before a distributed entry point reaches discovery, explicitly include smol-toml in the bundle, supply the third-party licence notice and verify source-to-bundle correspondence. [Upstream licence](https://github.com/squirrelchat/smol-toml/blob/v1.9.1/LICENSE) · [Distribution decision](adr/0009-compatibility-distribution-licensing.md)

The internal configuration loader uses `yaml` 2.9.1 from Eemeli Aro's upstream release. The npm package points to the release source at `1440ecd3d1bff41e4ac399f8f6839e810328bd16` and the lockfile pins its registry tarball and SHA-512 integrity. The published JavaScript has no runtime dependencies, native binary or install hooks. The adapter uses the lexer, parser and composer as a library. Its bounds and diagnostic checks depend on the pinned implementation, including the parser stack and debug switches. Re-test these on upgrade. The ISC licence permits redistribution with the copyright and permission notices. Before distributing an entry point that imports either parser, review the bundled inputs, include the applicable ISC and BSD-3-Clause notices and repeat the byte comparison. [Upstream package](https://github.com/eemeli/yaml/blob/v2.9.1/package.json) · [Parser API](https://eemeli.org/yaml/#parsing-yaml) · [ISC licence](https://github.com/eemeli/yaml/blob/v2.9.1/LICENSE)

Exact versions live in [package.json](../package.json). The [lockfile](../package-lock.json) records registry tarballs and SHA-512 integrity for 63 packages, including optional platform binaries. The development dependencies have the following licences.

| Development dependency | Purpose and declared licence | Source |
| --- | --- | --- |
| TypeScript 7.0.2 and its platform packages | Strict type checking, Apache-2.0 | [Microsoft TypeScript](https://github.com/microsoft/TypeScript) |
| Biome 2.6.10 and its platform packages | TypeScript/JSON linting and formatting in one tool, MIT OR Apache-2.0 | [Biome](https://github.com/biomejs/biome) |
| esbuild 0.28.2 and its platform packages | Standalone ESM bundles, MIT | [esbuild](https://github.com/evanw/esbuild) |
| @types/node 24.19.4 | Development declarations for the runtime major, MIT | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node) |
| undici-types 7.24.6 | Transitive declarations used by @types/node, MIT | [Undici](https://github.com/nodejs/undici) |

For an update, review the publisher's source, licence, transitive changes and install behaviour, then regenerate the lockfile and both bundles. Review any newly included third-party code and its notice obligations before distribution. [Distribution decision](adr/0009-compatibility-distribution-licensing.md)

## Bootstrap CI

The [workflow](../.github/workflows/bootstrap.yml) runs on pull requests, pushes to `main` and manual dispatch. The foundation job runs the locked install and checks above, rebuilds and exercises the native action. Two independent jobs check workflow syntax and local documentation links, and scan fetched Git history including the tested commit. This workflow tests this repository. Consumer coverage is recorded separately in the [matrix](coverage.md).

The secret scan requires a full checkout with a resolvable HEAD commit and explicitly includes root-commit patches. It runs outside the candidate working directory, selects Gitleaks’ embedded upstream rules and ignores inline allow comments. Full redaction stays enabled. The workflow discards both scanner output streams and emits a fixed message based on the exit status. Exit 0 means the scan completed with no findings. Exit 23 means it detected secrets. Any other scanner status fails the step with exit 1 and a scanner failure message. [Gitleaks exit codes](https://github.com/gitleaks/gitleaks/blob/v8.30.1/README.md#exit-codes)

The workflow pins checkout and setup-node by upstream commit, disables checkout credential persistence and package caching, and grants only repository contents read access. The standalone Linux tools are downloaded from upstream releases and verified against pinned SHA-256 digests before execution. actionlint 1.7.12 and Gitleaks 8.30.1 declare MIT. lychee 0.24.2 offers MIT or Apache-2.0. These tools run only during development or CI. [Checkout](https://github.com/actions/checkout/tree/3d3c42e5aac5ba805825da76410c181273ba90b1) · [Setup Node](https://github.com/actions/setup-node/tree/8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce) · [actionlint](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) · [Gitleaks](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) · [lychee](https://github.com/lycheeverse/lychee/tree/lychee-v0.24.2#license)

With the pinned executables on your path, run the repository checks locally. The link check includes tracked Markdown and proposed new files. External URLs are outside this offline check.

```sh
actionlint
git ls-files -co --exclude-standard -z -- '*.md' |
  xargs -0 -r lychee --config /dev/null --offline --include-fragments=anchor-only --no-progress --
```

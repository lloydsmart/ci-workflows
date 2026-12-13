# ADR-0007 — TypeScript implementation

**Accepted** · 2026-12-09

[ADR-0012](0012-typescript-and-rust.md) retains the portable TypeScript core and adds a separate Rust execution backend. [ADR-0014](0014-native-distribution.md) extends bundle verification to the complete release.

## Context

The CLI and GitHub Actions must agree on scope, policy and results. Installing a compiler and the platform's dependency tree in each consumer would add a second build environment to every run.

## Alternatives considered

Separate local and Actions implementations risk divergent checks. A Python core would introduce a core runtime dependency alongside the Actions adapter. Executing TypeScript from source in each consumer would make validation depend on consumer-side package installation.

## Decision

Implement a platform-independent core in strict TypeScript. Share it between the local CLI and a thin GitHub Actions adapter using the native Node.js action runtime. Distribute compiled, bundled JavaScript. Consumers must be able to run the released engine without installing npm dependencies or compiling TypeScript. Verify that each distributed bundle corresponds to its reviewed source. [GitHub JavaScript action guidance](https://docs.github.com/en/actions/tutorials/create-actions/create-a-javascript-action)

Validate schemas at runtime wherever data crosses a trust boundary, including configuration, events, execution plans and worker results. Initially support UTF-8 filenames. Detect and explicitly reject unsupported encodings before a lossy decode can merge or omit paths. The platform core has no Python dependency. Individual upstream validators retain their own runtime requirements.

## Rationale

A common core makes local and hosted decisions comparable. Bundling lets a consumer pin the implementation it reviewed. Static typing helps the implementation but cannot validate a result file supplied by another process.

## Consequences

Distribution needs a source-to-bundle check. The action runtime version, bundler and verification method require implementation review. Platform adapters must preserve input identity across operating systems and give a clear diagnostic when a path cannot be represented.

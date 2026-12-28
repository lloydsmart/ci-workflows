# ADR-0012 — TypeScript coordinator and Rust execution backend

**Accepted** · 2026-12-12 · Owner decision after PR #27

## Context

The [TypeScript core](0007-typescript.md) already shares decision logic between adapters. The [Linux experiments](0011-execution-isolation.md) established a separate need for precise control of native objects, privilege, process lifetimes and observation. Their Python services and qualification drivers grew around fixed workloads. Carrying their structure forward would couple each new validator to the experiment.

## Decision

Keep strict TypeScript as the primary language. The platform-independent core must remain independent of Node.js, Rust, Linux and GitHub. Keep ordinary validation logic, policy, planning, provisioning, orchestration, parsing, qualification coordination and reporting in TypeScript wherever practical. Platform adapters own host and GitHub integration. Only trusted platform code constructs an invocation.

Use a separate, cohesive Rust backend where native implementation is justified. It prepares and enforces a generic execution specification, supervises workloads and returns bounded native observations over a private, versioned protocol. Recovery executes separately with independent lifetime and authority. The backend neither selects validators nor understands their identities, findings or policy. Keep privileged work limited to verified release installation, account management, service establishment and teardown.

Permit assembly for a demonstrated requirement such as exact native qualification fixtures or a minimal guest mechanism. Justify the need and verify source correspondence for each use. The guest implementation remains open.

## Baseline and transition

Freeze [PR #27 at `018b6b58eac7d847a6ee1b46a52d43f232638681`](../architecture/internal-execution.md#pr-27-hosted-completion) as the final experimental Python reference. The owner accepts its controlled synthetic result. Preserve the observed behaviours, refusals and outstanding requirements. End Python-specific qualification and extensions. Do not port the implementation mechanically or fall back to Python when native execution is unavailable.

After replacement qualification, remove all first-party executable Python dependencies, including development, build, test, qualification and workflow paths. Keep Python as a supported consumer language. An upstream validator can still require a verified Python runtime.

## Alternatives and consequences

A second planner or per-validator native integrations would duplicate trust decisions. A single privileged coordinator would expose repository handling to unnecessary authority. A portable core with a narrow execution boundary lets ordinary validators share the same machinery and other operating systems supply their own qualified adapters.

This extends ADR-0007 to cover the native boundary and retains ADR-0011's crun and systemd isolation. [Sessions and evidence](0013-execution-sessions.md), [native distribution](0014-native-distribution.md) and [scanner coverage](0015-scanner-coverage.md) retain their original requirements. This decision opens no production or consumer path. [Redevelopment roadmap](../roadmap.md#implementation-phases)

## Phase B engineering reference

The owner selected this engineering reference on 28 December 2026 under [decisions A and B](../architecture/redevelopment-qualification.md#owner-decisions).

Retain the accepted TypeScript and Rust boundary. The [replacement design](../architecture/replacement-design.md#1-components-and-authority) separates preparation, execution, recovery and guest duties across `ci-prepare`, `ci-exec`, `ci-recover` and `ci-guest`, with a protected TypeScript coordinator and generic native enforcement.

The [successor shared contract](../architecture/selection-and-evidence.md) preserves the current planner and evaluator within their existing domain and specifies separate versioned selection, readiness and evidence relationships.

Keep the private native interface bounded and validator-independent. Preserve the experimental Python freeze, direct upstream integration, capability-driven discovery and removal of first-party executable Python only after replacement qualification.

This decision confers no implementation or execution authority.

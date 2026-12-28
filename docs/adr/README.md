# Architectural decision records

The owner accepted ADRs 0001–0010 on 2026-12-09. They govern implementation from Phase 0. The owner accepted ADR-0011 on 2026-12-10 after reviewing the PR #21 hosted qualification. The [architecture overview](../architecture/README.md) tracks open implementation questions.

On 2026-12-12 the owner accepted ADR-0012 and the objectives and requirements in ADRs 0013–0015. Those decisions reserved the mechanisms for subsequent review. ADRs 0007, 0009 and 0011 remain accepted with the extensions below. The reset grants no execution authority.

## Phase B consolidation

On 28 December 2026 the owner selected the [replacement design](../architecture/replacement-design.md), [shared migration](../architecture/selection-and-evidence.md) and [restricted analytical comparison](../architecture/restricted-comparison.md) as engineering references under ADRs 0012–0015. The [owner decisions](../architecture/redevelopment-qualification.md#owner-decisions) identify the scope and limits of each selection.

ADR-0011 continues to govern isolation. The [staged progression exception](../roadmap.md#phase-b-progression-exception) preserves the original requirements and [outstanding proof](../architecture/redevelopment-qualification.md#feasibility-disposition). No mechanism is qualified for use by this selection.

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-execution-authority.md) | Execution authority and trust | Accepted |
| [0002](0002-aggregate-result.md) | Aggregate result contract | Accepted |
| [0003](0003-capability-discovery.md) | Capability discovery and project boundaries | Accepted |
| [0004](0004-change-impact.md) | Change-impact analysis | Accepted |
| [0005](0005-capability-modules.md) | Capability-oriented modules | Accepted |
| [0006](0006-actions-orchestration.md) | GitHub Actions orchestration and isolation | Accepted |
| [0007](0007-typescript.md) | TypeScript implementation | Accepted |
| [0008](0008-configuration.md) | Configuration schema and precedence | Accepted |
| [0009](0009-compatibility-distribution-licensing.md) | Compatibility, distribution and licensing | Accepted |
| [0010](0010-release-adoption.md) | Release and adoption strategy | Accepted |
| [0011](0011-execution-isolation.md) | Linux x64 execution isolation | Accepted |
| [0012](0012-typescript-and-rust.md) | TypeScript coordinator and Rust execution backend | Accepted |
| [0013](0013-execution-sessions.md) | Execution sessions, contracts and native evidence | Requirements approved, engineering reference selected for qualification |
| [0014](0014-native-distribution.md) | Native build, distribution and host compatibility | Requirements approved, engineering reference selected for qualification |
| [0015](0015-scanner-coverage.md) | Scanner coverage and execution scalability | Requirements approved, engineering reference selected for qualification |

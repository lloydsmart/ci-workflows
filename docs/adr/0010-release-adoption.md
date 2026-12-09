# ADR-0010 — Release and adoption strategy

**Accepted** · 2026-12-09

## Context

The estate includes conventional static checks, cross-platform tests and specialist builds. Replacing all consumer workflows at once would make lost coverage hard to detect and costly to restore.

## Alternatives considered

Building the entire catalogue before the first adoption delays testing the architecture in a real consumer. Removing existing checks as soon as a tool can run confuses technical availability with equivalent enforcement. Using only candidate platform code to validate itself creates a circular dependency.

## Decision

| Milestone | Intended outcome |
| --- | --- |
| v0.1.0 | Deliver a narrow, complete architectural vertical slice. Adopt it first in Homelab, preserving its existing security controls and local scanning modes. |
| v0.2.0 | Cover the vast majority, ideally all, of the owner's existing CI across the current estate. Track parity and outstanding gaps per consumer. Complex release orchestration, publishing and deployment may remain repository-specific. |
| v0.3.0 onwards | Refine and expand coverage, improve performance where correctness is demonstrated, and consider reusable release engineering. |
| v1.0.0 | Stabilise the public platform and publish compatibility guarantees after proven adoption. |

Bootstrap this repository's CI conventionally when implementation starts. Once a release exists, validate the repository using a previously released, pinned version alongside separate tests of the candidate implementation. Migrate consumers incrementally, with an independent rollback path for each. Preserve existing security controls before replacing any pipeline.

## Rationale

The first consumer exercises the full contract under real operational constraints. Broader adoption then tests whether those contracts generalise to mixed projects and specialist targets. Keeping the previous path available makes discrepancies observable and reversal practical.

## Consequences

Milestones depend on evidence of validation and consumer parity. The presence of a tool or a calendar date does not establish readiness. Use the [roadmap](../roadmap.md) for migration criteria and the [coverage matrix](../coverage.md) to track evidence and remaining work.

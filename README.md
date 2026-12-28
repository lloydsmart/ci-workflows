# CI Workflows

CI Workflows is a planned open-source CI platform for repositories that combine languages, build systems and specialist toolchains. A consumer will call one reusable GitHub Actions workflow, pinned to a full commit SHA from a signed release. The platform will discover what the repository contains, work out which checks a change affects and report one aggregate result. Ordinary supported static checks will need neither a language profile nor a repository configuration file.

The local CLI will use the same engine for working-tree and staged-file validation. The platform will integrate individual upstream validators directly. Tests, builds and tools that load project code will require specific authorisation.

## Development status

The owner accepted [PR #27](docs/architecture/internal-execution.md#pr-27-hosted-completion) as the final controlled synthetic baseline for the experimental Python backend, which is now frozen. The [Phase A design](docs/adr/0012-typescript-and-rust.md) keeps TypeScript coordination and introduces a separate Rust execution backend. Under the [Phase B decisions](docs/architecture/redevelopment-qualification.md#owner-decisions) and [staged progression exception](docs/roadmap.md#phase-b-progression-exception), the [selected engineering reference](docs/architecture/replacement-design.md) retains the TypeScript planner, introduces generic Rust enforcement and separates [selection from live readiness](docs/architecture/selection-and-evidence.md). The [restricted analytical comparison](docs/architecture/restricted-comparison.md) leaves practical host admission, larger scanner workloads and authenticated hosted operation unqualified. Production execution remains unavailable.

Phase 2 is complete. Phase 2E merged through PR #8. The internal evaluator reconciles the selected plan with task reports, independent host observations and the repository secret scan. Tests use synthetic execution evidence. [Aggregate results](docs/architecture/aggregate-results.md) · [Validation planning](docs/architecture/validation-planning.md)

Phase 3A merged through PR #9 and Phase 3B through PR #10. The internal Linux x64 provisioner verifies pinned Gitleaks and shfmt release assets on download and cache restore. It returns private file bytes and their identities. All ten production modules remain declarations. The CLI and action expose only `about`. [Verified provisioning](docs/architecture/tool-provisioning.md) · [Live verification](docs/architecture/tool-catalogue.md) · [Process execution](docs/architecture/process-execution.md)

PR #19 demonstrated the full synthetic OCI lifecycle using distribution crun in a dedicated unprivileged system service on the hosted runner. PR #20 demonstrated native completion, bounded output, resource enforcement and recovery from primary-owner loss. PR #21 qualified independent recovery across execution-service loss on the demonstrated hosted profile. The owner accepted ADR-0011 and authorised an internal synthetic assignment through the planner, host and gate. [Hosted evidence](docs/architecture/oci-workload-lifecycle.md#pr-19-hosted-completion) · [Supervision experiment](docs/architecture/oci-supervision.md) · [Accepted ADR-0011](docs/adr/0011-execution-isolation.md)

Consumer validation and releases are future work. The first release, v0.1.0, targets one complete path from discovery to results, with Homelab as the first consumer. The v0.2.0 target is coverage of the owner's existing CI across eleven repositories.

## Documentation

| To find | Read |
| --- | --- |
| Local installation, checks and bundle verification | [Development guide](docs/development.md) |
| Components, data flow and open design questions | [Architecture](docs/architecture/README.md) |
| Decisions, alternatives and consequences | [ADR index](docs/adr/README.md) |
| What a validator may execute or access | [Security and trust model](docs/security.md) |
| Planned checks and candidate tools | [Capability catalogue](docs/capabilities.md) |
| Consumer requirements and evidence of coverage | [Coverage matrix](docs/coverage.md) |
| Release criteria, migration and rollback | [Roadmap](docs/roadmap.md) |
| Instructions for work in this repository | [AGENTS.md](AGENTS.md) |

## Licence

CI Workflows is licensed under the GNU Affero General Public License, version 3 only (`AGPL-3.0-only`). [Full licence text](LICENSE)

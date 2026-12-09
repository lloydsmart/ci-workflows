# CI Workflows

CI Workflows is a planned open-source CI platform for repositories that combine languages, build systems and specialist toolchains. A consumer will call one reusable GitHub Actions workflow, pinned to a full commit SHA from a signed release. The platform will discover what the repository contains, work out which checks a change affects and report one aggregate result. Ordinary supported static checks will need neither a language profile nor a repository configuration file.

The local CLI will use the same engine for working-tree and staged-file validation. The platform will integrate individual upstream validators directly. Tests, builds and tools that load project code will require specific authorisation.

## Development status

Phase 2D.1 merged through PR #6 with identified trusted policy and field-level resolution. Phase 2D.2 is under owner review. Its internal planner records the tasks, authority and outstanding coverage for a committed, staged or working-tree snapshot. All ten modules remain declarations. The public CLI and action expose the informational `about` operation. [Validation planning](docs/architecture/validation-planning.md) · [Configuration and trusted policy](docs/architecture/configuration.md)

Consumer validation and releases are future work. The first release, v0.1.0, targets one complete path from discovery to results, with Homelab as the first consumer. The v0.2.0 target is coverage of the owner's existing CI across eleven repositories.

## Documentation

| To find | Read |
| --- | --- |
| Local installation, checks and bundle verification | [Development guide](docs/development.md) |
| Components, data flow and open design questions | [Architecture](docs/architecture/README.md) |
| Decisions, alternatives and consequences | [Accepted ADRs](docs/adr/README.md) |
| What a validator may execute or access | [Security and trust model](docs/security.md) |
| Planned checks and candidate tools | [Capability catalogue](docs/capabilities.md) |
| Consumer requirements and evidence of coverage | [Coverage matrix](docs/coverage.md) |
| Release criteria, migration and rollback | [Roadmap](docs/roadmap.md) |
| Instructions for work in this repository | [AGENTS.md](AGENTS.md) |

## Licence

CI Workflows is licensed under the GNU Affero General Public License, version 3 only (`AGPL-3.0-only`). [Full licence text](LICENSE)

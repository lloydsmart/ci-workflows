# Capability catalogue

The Phase 2C registry declares the ten capability identities below. Each names a check with its own applicability and impact contract. Even when two capabilities share a candidate tool, they can have different scopes and policy. Phase 3B provisions two candidate tools. Upstream suitability for each invocation and consumer verification require later integration. [Platform tool catalogue](architecture/tool-catalogue.md) [Module registry and impact](architecture/module-registry-and-impact.md) · [Module decision](adr/0005-capability-modules.md)

The [reset](roadmap.md#implementation-phases) defers further validator expansion. The qualified examples below belong to the frozen synthetic experiment. All ten production modules remain declarations.

## v0.1.0 candidates

| Module | Candidate tool | What the first consumer needs from the check |
| --- | --- | --- |
| `secrets.scan` | Gitleaks | [PR #24](architecture/gitleaks-snapshot.md#pr-24-hosted-completion) qualified the stdlib scanner, original retirement and combined aggregate on staged and working-tree fixtures, including an empty snapshot. [PR #27](architecture/gitleaks-history.md#pr-27-hosted-completion) completed synthetic full-history and outgoing qualification on Azure. |
| `markdown.lint` | markdownlint-cli2 | Check Markdown using a reviewed invocation that controls config discovery, custom rules and plugins. |
| `yaml.lint` | yamllint | Check YAML syntax and lint policy even when a file also has a more specific validation contract. |
| `actions.lint` | actionlint | Check workflow structure and expressions as repository data. |
| `actions.security` | zizmor | Identify workflow security findings, with external lookups subject to separate access policy. |
| `compose.validate` | Docker Compose | Validate the Compose model defensively, with bounded inputs and secret-safe diagnostics. |
| `python.lint` | Ruff | Check applicable Python sources against the effective lint policy. |
| `python.format` | Ruff | Check formatting without rewriting sources, under its own scope and exclusions. |
| `shell.lint` | ShellCheck | Select compatible shell inputs using dialect evidence, including extensionless scripts. |
| `shell.format` | shfmt | PR #23 qualified Phase 4.1 on the recorded hosted profile for POSIX sh, Bash, mksh and Bats on controlled synthetic inputs with formatting-specific exclusions. [Invocation, limits and evidence](architecture/shell-format.md) |

Secret scanning applies independently of other detected capabilities. The remaining modules may overlap. For example, a workflow may receive YAML lint, Actions lint and Actions security checks, each with its own result.

## Current estate requirements for v0.2.0

The [coverage matrix](coverage.md) identifies which consumers supply the evidence for these areas. The contracts below describe coverage to investigate. Final module identities and validators beyond the first slice remain open.

| Area | Validation to plan |
| --- | --- |
| Python, shell and package inputs | Extend static checks to the estate's scripts and dialects. Model pip requirements, dependency locks and project roots as inputs. Run project tests only with authority. |
| Rust and Cargo | Understand workspace membership and shared manifests. Plan checks and authorised tests/builds at the correct workspace, package and target scope, including cross-platform validation. |
| C and embedded cross-compilation | Distinguish source checks from native GCC and Zig CC cross-builds. Require an explicit toolchain, target architecture and build entry point for specialist work. |
| Assembly and mixed targets | Select validators using architecture and assembler dialect, including Motorola 68000, Z80, Macro Assembler AS inputs and ARMv5 assembly where evidenced. Account for include relationships. A generic assembly suffix is insufficient. |
| Other languages and tooling | Assess C#, Lua, PowerShell and Batch/CMD separately. Model npm inputs where observed. A package manifest alone does not authorise running its scripts. |
| Build and packaging systems | Discover Make, Just, Docker, Compose and Debian packaging. Distinguish static definitions from executing recipes, building images or creating packages. Discovering a Makefile never authorises its default target. |
| System configuration | Assess systemd units, Windows Task Scheduler XML and POSIX shell Git hooks against their respective contracts. Validate declarations without installing a service, scheduling a task or invoking a hook. |
| Security analysis | Dependency auditing, container vulnerability scanning and CodeQL are v0.2.0 parity requirements wherever existing CI uses them. Preserve the inputs, targets and findings policy of each check. Account for database or service access, entitlement and any authorised build. The coverage matrix identifies known uses and outstanding inventory work. |
| Repository-wide needs | Account for existing secret controls, workflow validation, repository hygiene, dependency changes, legacy formatting and selective expensive builds when comparing pipeline parity. |

## Additional planned coverage

These areas belong in the wider catalogue. A specific use in the estate, such as Task Scheduler XML, supplies evidence for that use only. Homelab lists infrastructure as code (IaC) as a future need. Generic support for every format or IaC tool is not a v0.2.0 parity claim.

| Family | Capabilities to assess |
| --- | --- |
| Languages and build systems | C++, JavaScript/TypeScript and CMake. Distinguish parsing and source checks from project scripts, plugins and configuration-time execution. |
| Structured data and repository conventions | JSON/JSONC, TOML, XML, INI, EditorConfig and repository hygiene. Check syntax and, where known, the consuming format or schema. |
| Infrastructure as code | Terraform/OpenTofu, Kubernetes, Helm, Kustomize and Ansible. Identify safe static modes and the inputs they can resolve without live infrastructure or cloud credentials. |
| Supply-chain evidence | Software bills of materials (SBOMs) and provenance. Distinguish generating evidence from attestation, signing and publishing authority. |

## Future expansion

From v0.3.0, prioritise deeper toolchain support, additional targets and performance using evidence from adoption. Reusable release engineering is a separate area for consideration. Publication and deployment retain their own authorisation requirements. [Release strategy](adr/0010-release-adoption.md)

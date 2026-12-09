# Repository-to-capability coverage matrix

The observed column records the owner's inventory of default-branch Git file trees on **2026-12-09**. It establishes the technologies present. Existing CI obligations, exact build targets and parity require a separate comparison with the consumer pipeline. Homelab's future IaC interest is recorded separately from its observed formats.

The next two columns map observations to proposed validation. The initial modules come from the [capability catalogue](capabilities.md). Every hosted adoption also needs the independent secret scan. Assess workflow lint and workflow security wherever Actions files are present. A proposed build or test requires its own authority.

| Repository | Observed technologies | Applicable first-slice candidates | Additional coverage to assess for v0.2.0 parity | Verified implementation / parity |
| --- | --- | --- | --- | --- |
| aruba-cert-renewer | Python, Shell, Docker, Compose, pip | Python and shell lint/format, Compose validation | Container definitions, pip inputs and locks, Python tests, change classification and existing gate behaviour | None |
| chd2iso-fuse | Rust, Shell, Cargo, Make, Debian packaging, systemd | Shell lint/format | Rust/Cargo checks, declared Make targets, conditional expensive builds, package and unit validation | None |
| chdtool | Shell, Make | Shell lint/format | Shell dialect coverage, Make inputs and explicitly authorised targets | None |
| homelab | Python, Shell, Markdown, YAML, Compose | Full first-slice pilot, including history and local scanning | Prove existing controls and local/hosted parity. IaC is a future requirement | None |
| MiSTerFin | C, Python, Shell, Make, Docker, GCC, Zig CC ARM cross-compilation | Python and shell lint/format | C checks, container definitions and separate GCC and Zig CC target contracts for Make builds | None |
| msu-md-sonic2 | Motorola 68000 and Z80 assembly, C, C#, Shell, Batch, Macro Assembler AS | Shell lint/format | Architecture- and dialect-specific assembly, C and C# checks, Batch validation and declared assembler targets | None |
| retromount | Rust, Python, Shell, Cargo, Just | Python and shell lint/format | Rust workspaces, cross-platform testing, specialist validation and authorised Just recipes | None |
| sonic2-mdplus-forge | Python, Motorola 68000 and Z80 assembly, Lua, Make, npm tooling | Python lint/format | Dialect-specific checks for each architecture, Lua validation, Make targets and npm tooling inputs | None |
| unifi-cert-renewer | Python, Shell, Docker, Compose, pip | Python and shell lint/format, Compose validation | Container definitions, pip inputs and locks, Python tests, change classification and existing gate behaviour | None |
| wii-netdisc | C, ARMv5 assembly, Python, Shell, Make, specialist embedded toolchains | Python and shell lint/format with dialect and legacy scope | C and ARMv5 contracts, embedded targets, event identity, old/new blob classification and repository hygiene | None |
| windows-config | PowerShell, Batch/CMD, POSIX Shell Git hooks, Windows Task Scheduler XML | Shell lint/format for POSIX hooks | PowerShell and CMD checks on appropriate runners, task XML validation and distinct hook dialects | None |

## Existing security checks

Local consumer workflows establish the following v0.2.0 parity requirements. These observations describe existing consumer CI. Platform implementation and consumer parity remain unverified.

| Consumer | Known requirement |
| --- | --- |
| aruba-cert-renewer and unifi-cert-renewer | Dependency auditing and container vulnerability scanning. Preserve the images and dependencies checked, including checks invoked from repository-specific release or deployment workflows. |
| chd2iso-fuse | Dependency auditing and CodeQL analysis. |
| retromount | CodeQL analysis for Rust and GitHub Actions. |
| wii-netdisc | CodeQL analysis. |

For all other consumer/check combinations, verify applicability against workflows, invoked scripts and repository settings during inventory. File types alone cannot establish whether a check runs. Record the triggers, targets and blocking policy for each confirmed requirement before assessing parity.

## Updating readiness

For each consumer, compare each existing CI check and security control with a platform capability, including trigger, scope, runner, target, authority and failure behaviour. Record gaps beside the relevant requirement. When some checks are ready, split the row or list their individual outcomes so partial coverage remains visible.

Replace **None** only for a named capability with evidence of its implementation at a platform release and its verification at a consumer revision. Record which modes and controls were exercised, the comparison with existing CI, and any residual gap. Keep public evidence free of sensitive logs and private source. A successful run on another consumer does not establish parity here.

For v0.2.0, assess the proportion of existing CI obligations covered and identify the remaining obligations per repository. A count of technologies detected or repositories onboarded cannot establish that target. Classify retained release, publishing and deployment work explicitly. [Migration and rollback](roadmap.md#consumer-migration-and-rollback)

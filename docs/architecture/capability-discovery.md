# Capability discovery

Phase 2B.2 adds internal discovery over one identified repository snapshot. A result carries the snapshot identity, observations for each leaf, project roots, workspace members and the number of content bytes inspected. A finding identifies its detector, inventory path and evidence, such as a suffix, interpreter line or manifest table. Several findings may describe the same file. For example, `.github/workflows/compose.yml` supplies YAML, workflow-location and Compose-filename evidence even if its contents are malformed. [Discovery contract](../../src/core/discovery/model.ts) · [Detector registry](../../src/core/discovery/index.ts) · [ADR-0003](../adr/0003-capability-discovery.md)

## What the detectors recognise

| Detector identity | Evidence collected |
| --- | --- |
| `conventions` | Markdown, Python and Rust suffixes, YAML and selected other configuration formats. Direct YAML children of the repository's `.github/workflows` directory, `action.yml` and `action.yaml`, and conventional Compose and Compose override filenames. Generic YAML retains an unresolved purpose. These findings describe names and locations. YAML schema and reference resolution belong to a later contract. [GitHub workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) · [Action metadata](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) · [Compose filenames](https://docs.docker.com/compose/intro/compose-application-model/) |
| `conventions` (tool inputs) | Makefile names and conventional configuration for Markdownlint, yamllint, actionlint, zizmor, Ruff, ShellCheck, pip and rustup. Executable configuration contributes filename evidence. EditorConfig and setup.cfg contribute format evidence. [Markdownlint configuration](https://github.com/DavidAnson/markdownlint-cli2#configuration) · [yamllint configuration](https://yamllint.readthedocs.io/en/stable/configuration.html) · [actionlint configuration](https://github.com/rhysd/actionlint/blob/main/docs/config.md) · [zizmor configuration](https://docs.zizmor.sh/configuration/) |
| `script-header` | Shell suffixes, simple absolute interpreter paths, `env` with one interpreter name and simple `env -S` invocations. Inspects extensionless names, regular executable files and Python or shell suffixes. Recognises Python, sh, bash, dash, ksh, mksh, ash, Bats and zsh interpreter names. A leading ShellCheck `shell=` directive supports sh, bash, dash, ksh, ash and bats. A bare `.sh` leaves the dialect ambiguous. Conflicting declarations retain their evidence and a conflict code. [ShellCheck directives](https://www.shellcheck.net/wiki/Directive) |
| `manifest` | Conventional Python packaging and Cargo inputs. Reads `pyproject.toml` and `Cargo.toml` as TOML. Distinguishes packaging tables from a tool-only pyproject, and records `[tool.ruff]` independently. Recognises setup.py by name. [Python packaging tables](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/) · [Ruff configuration](https://docs.astral.sh/ruff/configuration/) |
| `file-role` | Exact directory components such as `generated`, `vendor` and `fixtures` supply potential role evidence. Role findings coexist with all other findings. |

## Projects and shared inputs

A project identity pairs its ecosystem with its repository-relative directory. The empty directory string denotes the repository root. A Python packaging table or setup.py supplies a root indicator. Multiple indicators at the same root retain their paths. A Cargo package table with a non-empty name supplies a package root. A workspace table can identify a workspace with or without a package at its root.

Membership records the file, project, supporting manifest and basis. Python evidence covers root modules, source and test layouts, and flat package directories connected by regular `__init__.py` files. Cargo evidence covers Rust in conventional source, test, example and benchmark directories, and a root build.rs. These are layout associations. Package inclusion rules, targets and commands require separate evidence. A project's supported local configuration and dependency inputs can also have associations. [Python layouts](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/) · [Cargo layout](https://doc.rust-lang.org/cargo/guide/project-layout.html)

Overlapping plausible layouts or an intervening uncertain root produce an ambiguous association with boundary paths. With enclosing boundaries and insufficient evidence, ownership is unresolved. A file outside any evidenced project boundary stands alone in this model. Unknown files remain in the result. Symlinks and gitlinks have opaque records.

Cargo workspace relationships cover the root package and explicit `members` entries. Selectors support `.`, literal descendant directories with ASCII letters, digits, dots, underscores or hyphens, and a single final `*` component. Supported `exclude` entries filter these matches. A missing package, an unsupported selector, an explicit package workspace pointer or an intervening workspace produces a fixed issue code. An unsupported exclusion withholds all selected descendants. Each evidenced member shares the workspace manifest and the root Cargo.lock when captured as a regular file. The workspace records both inputs even when its membership remains unresolved. Implicit path-dependency members, full glob semantics and external workspaces remain open. [Cargo workspaces](https://doc.rust-lang.org/cargo/reference/workspaces.html)

## Resource and trust boundaries

Discovery walks the ordered inventory and requests bounded byte copies only for regular files. A script probe inspects up to 2,048 bytes and eight leading lines, stops at the first line of code and accepts only complete declarations. A NUL in the prefix, an unsupported interpreter or an incomplete header yields a fixed issue code. TOML reads require a complete document of at most 32 KiB and strict UTF-8 decoding. The parser rejects duplicate definitions and unsafe keys. Its inline array and table depth limit is 32. Each workspace member or exclusion list accepts up to 128 strings of up to 512 UTF-16 code units. Discovery caps workspace match visits at 65,536 and fails explicitly on overflow.

The default cumulative content budget is 2 MiB. A trusted caller can lower it. A read that would exceed the remaining budget records an issue on that file. Independent filename evidence remains available. A failed or incomplete snapshot read aborts discovery. The result retains inventory paths for joining evidence. Parser messages, manifest values, link targets and script text stay out of diagnostics. Paths are themselves untrusted data for any future renderer.

Discovery performs no network or filesystem lookup, shell expansion, submodule recursion, plugin loading or consumer code execution. Secret scanning runs independently of discovery, including for unknown files and potential generated, vendored or fixture inputs. Validation modules, impact policy, plans and grants belong to subsequent phases. [Security model](../security.md) · [Repository snapshots](repository-snapshots.md)

A future on-demand reader must address two synchronous boundaries. The inventory is a materialised ordered array, and `readContent` immediately returns detached bytes. Detectors and discovery currently run synchronously. An asynchronous implementation must preserve ordering for cumulative budgets, immutable content identity, failure propagation and the current lifetime guarantee for reads after the Git reader closes. The relationship pass also needs a complete index of candidate roots before assigning members. [Snapshot contract](../../src/core/snapshot.ts)

## Local acquisition and discovery measurements

On 2026-12-09, each available sibling in the coverage matrix supplied its locally checked-out **committed** revision. Each row used a fresh Node.js 24.24.0 process on Linux x86-64 and the default limits. Acquisition times the call to `GitRepository.snapshot` after revision resolution. Discovery times `discoverSnapshot` on that snapshot. Peak RSS is the Node process high-water mark through both operations, including runtime and acquisition buffers. Timings are individual observations subject to filesystem cache and host load. [Node resource usage](https://nodejs.org/docs/latest-v24.x/api/process.html#processresourceusage)

| Repository | Commit | Entries incl. directories | Captured bytes | Inspected bytes | Acquisition ms | Discovery ms | Peak RSS MiB | Headers reaching limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MiSTerFin | `f8f0318f7fddb2cbcf2712dd2d047e2f331cdd90` | 596 | 26,315,549 | 20,172 | 1372.8 | 75.1 | 169.3 | 1 |
| msu-md-sonic2 | `b49afdb010090c282e1bb79f18f14a32d1bb7a99` | 1,094 | 6,127,590 | 8,204 | 1147.9 | 40.1 | 115.0 | 0 |
| aruba-cert-renewer | `bd8042296734e1324f239dd9756fe1994ce4ea95` | 107 | 1,392,829 | 89,910 | 141.1 | 24.8 | 93.0 | 0 |
| chd2iso-fuse | `fa439713be2821f0c7c316d619ee221e8cdfe7f6` | 146 | 6,840,045 | 32,131 | 214.5 | 21.8 | 105.9 | 1 |
| chdtool | `c830f18049a82ea9894111f7d4e34ba09f0bb1c5` | 40 | 168,583 | 30,428 | 56.5 | 9.2 | 90.0 | 0 |
| homelab | `23164a2e21ab03cb6399597997fbd16e2db47dc75919ea41b182d4af998ad717` | 31 | 45,991 | 7,926 | 76.9 | 5.3 | 88.6 | 0 |
| retromount | `57d191c22600f59d590d111a428937be36ca0454` | 349 | 1,967,359 | 32,328 | 312.3 | 24.1 | 96.0 | 3 |
| sonic2-mdplus-forge | `01d4f416eddc2a9ef30c4511c724e148a7c5d6e1` | 87 | 854,653 | 76,222 | 91.4 | 19.4 | 89.8 | 0 |
| unifi-cert-renewer | `bb5e00506df7a0f989b45c9b0daa476c103575d3` | 177 | 1,603,704 | 137,746 | 126.9 | 26.4 | 91.9 | 0 |
| wii-netdisc | `2000f462e24e585294327113127f601364d7f8af` | 205 | 2,661,926 | 113,456 | 134.4 | 16.5 | 97.0 | 0 |

All ten acquisitions and discovery runs completed. Five script probes reached their header bound. Every run remained within the snapshot ceilings, TOML inspection size and cumulative discovery byte budget. MiSTerFin's largest blob was 6,540,547 bytes. The owner's separate default-branch survey reported a maximum total of 26,413,343 bytes. Local commits can differ from those surveyed. The windows-config checkout was unavailable among the siblings. Consumer validation and parity remain open in the [coverage matrix](../coverage.md).

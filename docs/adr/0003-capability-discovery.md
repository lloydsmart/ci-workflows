# ADR-0003 — Capability discovery and project boundaries

**Accepted** · 2026-12-09

## Context

A repository can contain several projects in one language, several languages in one project and a workspace spanning multiple roots. A YAML file may define a workflow or a Compose application. Extensionless scripts and examples make suffix matching insufficient.

## Alternatives considered

Mandatory language profiles push inventory maintenance onto consumers. One classifier per path loses overlapping capabilities. Recursive per-tool searches can disagree about project ownership and which content a local staged check should read.

## Decision

Build a shared Git-based inventory. Register evidence-driven detectors independently and allow multiple classifications. Distinguish language, configuration format, build system, toolchain, target platform, project root and validation contract. Use content evidence such as an interpreter declaration for extensionless scripts. Record uncertain classifications.

Apply ecosystem-specific manifest, membership and nesting rules to associate files with projects and projects with workspaces. Represent these relationships explicitly, including shared inputs. Each validator decides how generated, vendored and fixture content affects its own check. A formatting exclusion, for example, must not silently remove the same file from secret scanning.

Support mixed-language repositories and multiple roots. Choose a conservative scope or accept an explicit declaration where discovery remains ambiguous. Use the same inventory model locally for working-tree and staged-file validation. For a partially staged file, the staged mode must classify and validate the index content.

## Rationale

Shared evidence lets two modules agree on the identity of a file while applying different checks or exclusions. Ecosystem membership can identify dependants outside the nearest directory, which the impact analyser needs when a shared input changes.

## Consequences

The inventory must preserve the evidence behind each classification and its scope. Discovery may identify a specialist build while leaving its target or validation contract unresolved. Execution still depends on [ADR-0001](0001-execution-authority.md).

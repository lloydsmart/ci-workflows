# ADR-0005 — Capability-oriented modules

**Accepted** · 2026-12-09

## Context

One tool can supply several checks with different findings and exclusions. A repository may need only some of them, and the preferred upstream tool may change over the lifetime of the platform.

## Alternatives considered

A language profile couples independent checks and works poorly across mixed projects. Tool-named modules expose implementation choices as public identities. A wrapper around Super-Linter or MegaLinter would delegate discovery and execution decisions to another orchestrator. An external plugin system would introduce another source of executable code into the trust model.

## Decision

Integrate upstream validators directly. Represent each independently executable validation capability with a stable, tool-independent identity such as `python.lint`, `python.format` or `shell.lint`. Maintain an explicit, centrally versioned module registry. Initial releases use only platform-maintained modules.

| Typed contract | What the module declares |
| --- | --- |
| Applicability and impact | Evidence that qualifies an input, and changes or dependencies that invalidate the check. |
| Scope | File, project, workspace or repository inputs, including the rules for grouping them. |
| Requirements | Tool and runtime, platform or target, permissions, network and any project-code authorisation needed. |
| Execution | The supported invocation and its input boundaries, independently callable in isolation. |
| Results | How execution status and native findings map to structured evidence for the aggregate. |

Share discovery, tool provisioning, process execution and policy enforcement across modules. Test each module independently with inputs that exercise its own contract.

## Rationale

Consumers can require a formatting check without taking a dependency on a particular formatter. Separate contracts let the planner select a scope and assess authority before invoking any tool.

## Consequences

Adding or replacing a validator requires registry review, evidence of safe invocation and a compatibility assessment of changed findings. The shared services and registry remain part of the pinned platform release. [Initial capability catalogue](../capabilities.md)

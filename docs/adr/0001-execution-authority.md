# ADR-0001 — Execution authority and trust

**Accepted** · 2026-12-09

## Context

A repository can contain source text, executable tool configuration and build recipes side by side. Even a command described as a linter may load a project plugin. A pull request can change any of those inputs in the same revision being checked.

## Alternatives considered

Running everything discovered would give contributors control over runner execution. Requiring individual approval for every data-only check would prevent ordinary zero-configuration validation. A single repository-wide opt-in would obscure which commands, projects and targets the owner had approved.

## Decision

Run supported static validation automatically when the reviewed invocation treats repository inputs as data. Require granular standing authorisation from trusted policy for executable configuration, plugins, tests, build hooks and builds. Evaluate authority to execute, network access, credentials and permitted targets independently. Local execution of project code also needs an explicit invocation or opt-in from the operator.

Discovery establishes applicability only. A candidate change cannot grant itself authority, relax trusted policy or use a full-validation fallback to run additional kinds of code. Publishing, deployment, release creation and repository mutation each require separate explicit authorisation.

## Rationale

The same Makefile can support a syntax check, a native build and a deployment. Evidence that the file exists is sufficient to consider a syntax check. It says nothing about which target the owner wants to run or which resources it may access.

## Consequences

Module authors must review the actual invocation, including implicit project-code loading. If a required boundary cannot be enforced, report the gap and block required validation. State what a control enforces and where the host still has access. The source of trusted policy and the precise isolation mechanism remain open. [Security and trust model](../security.md)

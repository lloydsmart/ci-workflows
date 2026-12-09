# ADR-0008 — Configuration schema and precedence

**Accepted** · 2026-12-09

## Context

Most static checks should follow repository evidence and upstream conventions. Multi-root projects, ambiguous targets and gradual adoption also need a way to declare exceptions. Contributors can propose changes to both platform and native tool configuration.

## Alternatives considered

Mandatory profiles duplicate information available from source and manifests. Arbitrary executable hooks would turn configuration loading into code execution. Allowing the nearest settings file to override everything would let a pull request disable trusted checks.

## Decision

Offer optional `.github/ci-workflows.yml` with a versioned, strictly validated declarative YAML schema. Reject duplicate keys, custom tags, unknown properties and unsupported schema versions. Use configuration to express exceptions, additional requirements and facts discovery cannot reliably infer. Provide validator-specific exclusions and legacy-adoption settings. Exclude arbitrary executable configuration hooks initially.

Apply non-overridable platform security invariants first. Trusted policy bounds all permitted configuration, including grants and required coverage. Within those limits, repository settings provide inherited defaults and a matching project's explicit settings take precedence only for fields the schema permits it to override. Unspecified project fields inherit the effective repository setting. Define field-level merge rules and treatment of overlapping project declarations before exposing the schema.

Treat proposed configuration as candidate input. It cannot reduce trusted requirements or authorise execution in its own run. Respect native tool configuration where its interpretation fits the authorised invocation. Ordinary formatting and style preferences may change within the effective trusted policy. Candidate native settings cannot bypass mandatory checks through exclusions, disabled rules, weaker severity thresholds or equivalent mechanisms. How to enforce this boundary for each tool remains open. Loading a native plugin or executable configuration requires the corresponding project-code grant. [Execution authority](0001-execution-authority.md)

## Rationale

Inheritance avoids repeating common settings without making a project an independent policy authority. Keeping exclusions per validator allows gradual formatting adoption without weakening the scanner. Strict parsing makes typographical errors and ambiguous inputs visible.

## Consequences

An absent file permits ordinary supported static validation under defaults. A present but invalid file makes planning fail visibly. Exact schema keys, selector syntax and collection merge semantics remain open. Changes to defaults or precedence require a compatibility assessment.

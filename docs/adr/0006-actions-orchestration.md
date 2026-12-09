# ADR-0006 — GitHub Actions orchestration and isolation

**Accepted** · 2026-12-09

## Context

A single consumer reference must cover trusted planning, input scanning and, where authorised, execution of project code. These activities have different privileges and failure modes. Consumers on GitHub Free must be able to use standard validation.

## Alternatives considered

A single job would put project code in the planner's and evaluator's execution environment. Self-hosted runners would add assumptions about host state and access. A pipeline that always requires paid security features or cloud credentials would exclude part of the intended audience.

## Decision

Start with separate jobs for discovery/planning, secret scanning, static validation, authorised tests/builds and aggregate evaluation. Run secret scanning unconditionally, independently of planner success, change filters and execution grants for project code. Isolate project code from the planner, scanner and gate. A lint task that loads an authorised project plugin belongs on the project-execution side of this boundary. Use standard GitHub-hosted Ubuntu runners initially, with hosted Windows or macOS where a contract requires them. Self-hosted runners are outside initial support.

Use `pull_request` for untrusted PR validation. Exclude `pull_request_target` from that path. Grant each job least privilege. Standard validation uses no inherited secrets, persisted checkout credentials or OIDC grant. Check the provenance and integrity of centrally provisioned tools. Design caching into both provisioning and execution interfaces. Prevent untrusted writers from influencing trusted cache consumers and re-verify cached tools on use. [GitHub secure use reference](https://docs.github.com/en/actions/reference/security/secure-use)

Treat tool acquisition, project dependency acquisition and external service access as separate permissions. Static infrastructure checks must work without live infrastructure or cloud credentials. Standard hosted runners have outbound internet access by default. Job separation alone cannot enforce a network restriction. The sandbox design and selection of the trusted policy revision remain open. [GitHub-hosted runner networking](https://docs.github.com/en/actions/concepts/runners/private-networking)

Evaluate `$/…` for loading action components from the pinned release. GitHub documents that this syntax in a called workflow resolves against the called workflow's own repository and commit on GitHub.com, and that GitHub Enterprise Server lacks this syntax. Verify the component identity in a cross-repository run on the supported platform before relying on it. [GitHub workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)

## Rationale

Unconditional scanning protects changes even when discovery fails. Separate trusted jobs let the gate compare what it expected with what GitHub ran. Keeping tool acquisition separate from project dependency resolution prevents an approved tool download from implicitly authorising project install hooks.

## Consequences

GitHub Free consumers can run standard hosted jobs in public repositories. Private repositories have plan-dependent included usage and storage. Design for those limits and report incomplete required work if resources run out. [GitHub Actions billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage)

GitHub Free provides protected branches in public repositories. Private Free consumers can inspect the aggregate but cannot rely on protected-branch enforcement. GitHub code scanning with CodeQL on Free also requires a public repository. Report availability per consumer and keep the baseline usable without CodeQL. [Protected branch availability](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Private repository CodeQL availability](https://docs.github.com/en/code-security/reference/code-scanning/troubleshoot-analysis-errors/private-repository-enablement)

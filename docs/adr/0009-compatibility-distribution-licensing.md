# ADR-0009 — Compatibility, distribution and licensing

**Accepted** · 2026-12-09

[ADR-0014](0014-native-distribution.md) extends these release obligations to native artefacts and distinguishes host admission from release identity.

## Context

Consumers will run centrally maintained code in their CI. A silent validator upgrade or new required check can block a previously passing change even when the caller and configuration syntax are identical.

## Alternatives considered

Floating tags or tools resolved to their latest versions obscure which code ran. Versioning only YAML and CLI syntax ignores behavioural breaks. Copying implementations from existing projects on the assumption that compatible licence families permit relicensing would leave rights and provenance unresolved.

## Decision

License this project under `AGPL-3.0-only`. Before adapting existing code, establish its origin, applicable licence, rights and compatibility, including for GPLv3 material. Linking or combining works under compatible terms does not by itself grant permission to relicense copied source. Review dependency licences and source provenance before distribution. [Project licence, including section 13](../../LICENSE) · [GNU's canonical text](https://www.gnu.org/licenses/agpl-3.0.txt) · [SPDX identifier](https://spdx.org/licenses/AGPL-3.0-only.html)

Use semantic versioning. Include default validation behaviour in the public compatibility contract. A new mandatory check or incompatible policy change can be breaking. Describe the behavioural impact of security and correctness fixes in release notes, including who may see new findings or different outcomes. From v1, maintain documented contracts for the public reusable workflow, CLI, configuration, module identities, aggregate check and published schemas. [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)

Distribute immutable, signed releases with verified JavaScript bundles. Production consumers pin the full commit SHA corresponding to a verified release. Manage validator versions centrally and verify acquired tools. Use automated dependency update proposals, with manual review and no automatic merges. [GitHub guidance on immutable action references](https://docs.github.com/en/actions/reference/security/secure-use)

## Rationale

A release ties the reviewed engine, policy defaults and tool versions to a revision that consumers can adopt independently. Compatibility includes the conditions for passing CI because those conditions directly affect a consumer's ability to merge changes.

## Consequences

Release review must connect source, bundle, signing evidence and consumer pin. Dependency proposals need provenance, licence and behavioural review appropriate to the change. The signing and bundle verification procedures are implementation work. A release defect is corrected with a new release.

# Working in CI Workflows

The owner coordinates architecture separately and records accepted decisions in this repository. Read the [ADR index](docs/adr/README.md) and the decision governing the area you change. Take a proposed change of architecture to the owner. Record unresolved implementation choices in the [architecture overview](docs/architecture/README.md).

## Scope and owner authorisation

- Phase 2E merged through PR #8. Preserve the invocation, both comparison endpoints, independent policy provenance, per-source settings and coverage obligations. The gate consumes a selected in-process planner return and independently established scanner and host evidence for one attempt. Account for required support even on an empty comparison. [Aggregate results](docs/architecture/aggregate-results.md) · [Validation planning](docs/architecture/validation-planning.md) · [Policy contract](docs/architecture/configuration.md)
- Phase 3A merged through PR #9. Keep real process launches in controlled fixtures until the host can target termination by a stable identity. Only trusted platform code may construct an invocation. Keep captured bytes inside the reviewed parser and use fixed diagnostic codes. [Process execution](docs/architecture/process-execution.md)
- Phase 3B merged through PR #10. Select only frozen platform tool descriptors, verify fresh and restored artefacts identically, and hand private captured files to trusted code. All ten production modules remain declarations. [Verified provisioning](docs/architecture/tool-provisioning.md) · [Catalogue update review](docs/architecture/tool-catalogue.md)
- Phase 3C.1 merged through PR #11 with ADR-0011 proposed. Phase 3C.2a authorises the [prerequisite probe](docs/architecture/isolation-preflight.md) for owner review and subsequent owner dispatch. Full fixture qualification, backend implementation, runtime attestation, validator integration, hosted evidence authentication and consumer execution require subsequent authorisation. [Isolation investigation](docs/architecture/execution-isolation.md) · [Proposed ADR-0011](docs/adr/0011-execution-isolation.md)
- Make subsequent changes on feature branches and submit them through pull requests as the normal route to `main`. Obtain explicit owner authorisation before opening a pull request.
- Obtain explicit owner authorisation before staging, committing, pushing, tagging, publishing or modifying Git configuration. Permission for one operation does not imply permission for the others.
- For an authorised commit, use the owner's existing GPG signing configuration. Verify the resulting commit signature with `git verify-commit` and check the signer against the intended owner key before reporting the commit as signed. Preserve the signing configuration if signing or verification fails.
- Use sibling projects only as read-only behavioural references. Keep private material, sensitive diagnostics and unreviewed code out of this public repository. Check provenance, rights and licence compatibility before adapting existing work.
- Use UK English. Verify version-sensitive platform and tool claims against upstream documentation and link the source. Label candidates, proposals and verified behaviour distinctly.

## Implementation practices

- Keep discovery, impact analysis and execution authority separate. Treat candidate files, configuration, event fields and tool output as untrusted input. A file, filename, build target or pull request cannot grant execution permission or weaken enforcement.
- Apply the [security model](docs/security.md) before running a validator. Distinguish data-only invocation from executable configuration, plugins, hooks, tests and builds. Check network access, credentials and permitted targets independently. Require a further explicit local invocation or opt-in for project code.
- Keep privileged operations such as deployment, release creation, publication and repository mutation outside standard validation. Each requires separate explicit authorisation.
- Use the shared strict TypeScript engine, a versioned registry of capability modules and direct upstream integrations. Keep GitHub-specific behaviour in the adapter. Make local and hosted decisions comparable for equivalent inputs and policy.
- Prefer conservative coverage to an unproven optimisation. Widen validation on uncertain impact within existing authority. A missing required result must block the aggregate. Isolate project execution from the planner, scanner and gate.
- Test changes through the relevant local and hosted entry points. Verify source-to-bundle correspondence and tool integrity before distribution. Record verified consumer coverage against a release and revision in the [matrix](docs/coverage.md).

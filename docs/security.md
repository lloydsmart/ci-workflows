# Security and trust model

The platform will evaluate changes from contributors who can control the tested tree. That includes filenames, manifests, tool settings, workflow edits, build targets and output from project code. The security objective is to validate those changes without giving them control of the checks that judge them. Phase 0 specifies the boundary. Enforcement still requires implementation and testing.

## Who can authorise an operation?

| Operation | Authority required |
| --- | --- |
| Inventory files, parse supported formats, run a reviewed data-only validator | Automatic within the capability's supported scope and enforceable limits. |
| Load executable configuration or a plugin, run a hook, test or build | A granular standing grant in trusted consumer policy for that capability, project and target. Local execution also requires explicit operator invocation or opt-in. |
| Obtain a platform tool | The pinned release identifies the approved source, version and verification material. A cache hit must meet the same integrity check. |
| Acquire project dependencies | Assess separately from tool acquisition, including permitted sources, network and any executable install steps. |
| Contact an external service or use credentials | Separate authority for the service, access and credentials. Standard validation receives no inherited secrets or OIDC grant. |
| Publish, deploy, create a release or mutate a repository | Separate explicit authorisation for the operation and target. A validation or build grant cannot confer it. |

The owner establishes standing grants outside the control of the candidate change. The Phase 2D.1 resolver requires an independently supplied authority and immutable policy revision bound to the repository, invocation, event or local mode, and candidate snapshot. The loader must verify absence before defaults apply. Failure to acquire the trusted snapshot stops resolution. Phase 5 must establish the authenticity and freshness of hosted authority evidence. [Trust-source selection](architecture/configuration.md#trusted-policy-selection) · [Execution authority](adr/0001-execution-authority.md)

The internal registry comes from platform code. A candidate manifest or lint configuration may widen the assessed scope. Full fallback carries the same standing grants and missing enforcement conditions as a narrower assessment. A valid proposal for broader grants or weaker enforcement is recorded for review. A local request to execute project code needs a separate opt-in bound to the invocation, snapshot and exact tuple. Unconditional scanning must proceed independently even when policy resolution fails. [Grant boundaries and effective policy](architecture/configuration.md) · [Module registry and impact](architecture/module-registry-and-impact.md)

The Phase 2D.2 planner takes reviewed contracts and run-bound control evidence from the platform. The repository adapter supplies an empty catalogue. Tests supply synthetic contracts to exercise exact project, source, resource and opt-in checks. A missing contract, unavailable control or unresolved boundary leaves required work outstanding. The gate must obtain its scanner expectation independently of the planner. A digest binds a record to its contents. Host integration must still authenticate the producer. [Authority assessment and scanner hand-off](architecture/validation-planning.md)

The Phase 2E evaluator accepts the exact immutable return selected by the trusted coordinator. It recomputes identities and checks the planning relationships before matching ordinary evidence. The scanner has a separate input channel and policy digest, derived outside candidate control, so a failed planner cannot suppress the scanner obligation. The coordinator must establish the permitted producer and its execution observations independently of the worker. Anyone able to call trusted constructors or supply both host and worker channels already resides within this process’s trust boundary. Isolation, authenticated transport and independently monitored execution belong to later phases. [Plan receipt and gate](architecture/aggregate-results.md) · [Execution evidence](architecture/execution-evidence.md)

## What crosses each boundary?

| Boundary | Required behaviour |
| --- | --- |
| Candidate tree → planner | Read inputs as data, validate schemas and handle unusual paths without executing them. Proposed policy edits cannot add grants, relax required checks or disable the scanner. |
| Candidate tree → validator | Allow candidate style and formatting preferences within trusted policy. Reject attempts to weaken mandatory enforcement through native exclusions, rule switches, severity settings or equivalent controls. The enforcement mechanism remains open. Review implicit configuration discovery as well as explicit arguments. For example, markdownlint-cli2 accepts JavaScript configuration and can load custom rules named in a YAML file. A safe static invocation must account for both. [Upstream configuration reference](https://github.com/DavidAnson/markdownlint-cli2) |
| Provisioning → executor | Verify tool provenance and integrity on download and after cache restore. Keep entries writable by untrusted jobs out of trusted execution paths. Treat project-produced files and dependency caches according to their provenance. |
| Project execution → trusted jobs | Isolate authorised project code. It must have no path to replace platform code, change the plan, weaken the scanner or issue the aggregate verdict. Do not persist checkout credentials. |
| Worker → aggregate | Treat reports as untrusted data. Validate structure, producing task and job, revision, release and plan. Reconcile host status even when a tool emitted an apparent success. [Aggregate contract](adr/0002-aggregate-result.md) |
| Scanner or validator → human or machine report | Keep diagnostics secret-safe, including failure paths and uploaded artefacts. Report the check, safe location and reason where possible. Omit matched secret values and expanded environment contents. |

## Limits of enforcement

The Phase 3A production entry point fails before spawning. Controlled fixtures exercise the lifecycle using a stop channel bound to their own invocation. A production host must bind launch, termination and cleanup observation to the same workload identity. A candidate path can occupy an argument position defined by a reviewed invocation. Selecting the executable, interpreting options and deciding which project inputs or configuration the tool can access require their own controls. Explicit environment construction keeps ambient credentials out of the child environment. The process still has its host identity and access to files and services allowed to that identity. Output can contain a secret even when the environment contains none. Only a reviewed parser may consume the raw bytes. Process completion alone supplies neither a validation verdict nor independent host evidence. [Process lifecycle and limits](architecture/process-execution.md) · [Execution evidence](architecture/execution-evidence.md)

A job with read-only repository permissions may still reach the public internet. A separate process can still see files or environment values made available to it. Review the actual runner and tool behaviour before claiming filesystem or network isolation. If a required constraint cannot be enforced, record the affected task as unavailable and block required coverage. Static infrastructure validation must operate without cloud credentials, deployment or live service access. [Runner networking](https://docs.github.com/en/actions/concepts/runners/private-networking)

The aggregate reports the outcome of a run. Enforcing that outcome as a condition of merge also depends on the consumer's plan and trusted repository settings. A workflow controlled entirely by a candidate cannot by itself guarantee that the intended check ran. The design must identify the trusted caller and check producer, and document what each supported consumer can enforce. [GitHub Actions isolation and plan limits](adr/0006-actions-orchestration.md)

For the first consumer, the concrete acceptance criteria cover full-history and local secret scanning, policy overrides, diagnostics, acquisition and defensive Compose validation. [Homelab adoption criteria](roadmap.md#homelab-adoption-criteria)

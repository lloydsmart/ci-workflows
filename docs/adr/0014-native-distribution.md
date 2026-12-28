# ADR-0014 — Native build, distribution and host compatibility

**Owner-approved requirements** · 2026-12-12 · **Engineering reference selected** · 2026-12-28

## Context

The [JavaScript distribution](0007-typescript.md) alone cannot identify native code installed on a runner. Conversely, pinning a runner image does not identify the platform release. [Two kernels on one image](../architecture/internal-execution.md#host-profiles-for-the-synthetic-experiment) illustrate why each observation needs its own provenance.

## Release requirements

Extend [ADR-0009](0009-compatibility-distribution-licensing.md) to precompiled, verified native artefacts alongside bundled JavaScript. Bind the coordinator, backend, recovery component, guest code and applicable profiles to one immutable signed platform release, pinned by full commit SHA. Verify source-to-artefact correspondence, target and component compatibility before distribution and verify the installed set before use. Reject missing, substituted or mixed-release components. Consumers need no Rust compiler, Cargo, npm dependency installation or first-party Python runtime.

Preserve `AGPL-3.0-only`, dependency and toolchain provenance, rights and licence review, notices, source availability and manual review of updates. Include transitive, generated, linked and assembly inputs. Components acquired separately, including upstream validators, retain their own verification and redistribution obligations.

## Host admission requirements

| Dimension | Evidence required |
| --- | --- |
| Platform release | Signed source revision and matching verified distribution for this target. |
| Tool identity | Exact catalogue selection, artefacts and files, verified fresh or restored. |
| Execution profile | Reviewed enforcement contract for the target ABI, authorities, limits and observations. |
| Runtime builds | Approved guest closure and host implementation builds, including crun, relevant libraries, system manager and policy attachments. Verify the effective instances. |
| Kernel capabilities | Qualified behaviour for isolation, enforcement, stable targeting, observation and recovery. Check the live host against the approved conditions. |
| Runner image metadata | Identify and retain the observed image and environment with each result. Exact image admission remains mandatory for the existing hosted baseline. |

Preserve the [exact synthetic profiles](../architecture/internal-execution.md#host-profiles-for-the-synthetic-experiment) until a replacement rule is demonstrated and approved. No image range, kernel family or successful probe implicitly admits a host. Qualify ordinary unprivileged Linux and suitable WSL environments separately. Unsupported execution stays unavailable and blocks required work. Never elevate automatically or fall back to unrestricted execution.

## Proposals for Phase B

The original investigation considered an inventory with component digests and independent rebuild comparison. Operational approval of the build environment, linkage, packaging, signing and verification still requires evidence of correspondence and installation on clean hosts. A consumer-side build would shift provenance and compiler requirements into every run.

For ordinary hosted updates, compare successive images against the exact baseline. Classify each property as requiring an exact pin, a qualified compatibility rule with live checks, or recording only. Test changed and missing properties and define when to withdraw approval or repeat qualification. The classification and any broader admission require [owner review of the evidence](../architecture/redevelopment-qualification.md#release-and-host-qualification).

## Phase B build and distribution reference

The owner selected the conditional engineering reference under [decision E](../architecture/redevelopment-qualification.md#owner-decisions). This resolves B16 at design scope. The release and installation requirements above remain in force.

The [native build reference](../architecture/replacement-design.md#7-native-dependencies-and-build-reference) specifies Linux x86-64 with dynamic GNU linkage for preparation, static PIE with musl for execution and independent recovery, and freestanding guest entry.

The [distribution reference](../architecture/replacement-design.md#8-distribution-and-correspondence) combines a reproducible build-input projection and in-tree inventory with an independently authenticated external statement over the final commit and tree.

Retain exact admission, the independently authorised verifier, current release eligibility and withdrawal requirements. Use a dedicated OpenSSH release policy, separate from the owner's GPG Git signing process.

Builder reconciliation, exact dependency closure, redistribution rights, effective installed correspondence and clean consumer installation remain qualification obligations. Existing host evidence cannot qualify a replacement build.

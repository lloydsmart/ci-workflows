# OCI execution supervision and completion evidence

PR #19 demonstrated the complete synthetic workload lifecycle on Ubuntu image `20261129.29.1`. Phase 3C.2c uses the same crun build, dedicated identity, delegated system service and separate helper release. The new code runs only in the fixed fixture. The owner-dispatched workflow runs the PR #19 controls first. [Hosted baseline](oci-workload-lifecycle.md#pr-19-hosted-completion) · [Manual workflow](../../.github/workflows/oci-workload-lifecycle.yml)

## Authority and observations

crun 1.14.1 offers split create/start and init pidfd delivery. Its successful start command cannot witness a subsequent exec by the released helper. A pidfd makes an individual process addressable but waiting for its status requires a parent or tracing relationship. Conmon's exit mapping and the containerd shim's integer wait reply lose the distinction between exit 143 and SIGTERM. The experiment uses Linux's native fork and exec observations from an unprivileged Python worker. The only additional guest supervision code is the fork and reap path in the existing static gate. [crun commands](https://github.com/containers/crun/blob/1.14.1/crun.1.md) · [Monitor interface comparison](execution-isolation-mechanisms.md) · [Linux wait semantics](https://man7.org/linux/man-pages/man2/waitid.2.html)

| Stage | Evidence and authority |
| --- | --- |
| Before release | A trusted, single-threaded worker becomes a child subreaper before running crun. It independently verifies the original init, effective boundary, held target and private empty registry. A wait through the init pidfd establishes a live waitable child. Only then may the worker attach with unprivileged `PTRACE_SEIZE` and consume the one release. A denied attachment refuses the attempt. |
| At release | In supervised mode the gate closes the release socket and forks once. PID 1 closes all descriptors and waits until it has reaped every child. The fork child stacks the fixed payload filter and directly execs its retained close-on-exec target. The kernel's fork event identifies that child while it is stopped. The observer opens its pidfd, detaches from init and observes just the leader. The payload has stdio alone and no tracing syscall. |
| Native exec | Require `PTRACE_EVENT_EXEC` and matching executable inode at the stop before user code runs. On a returned exec syscall, the trusted stub identifies `ENOEXEC` or `ENOENT`. The latter fixture has a verified existing ELF and a missing `PT_INTERP`. An exit from the stub without the exec event supplies no payload status. |
| Native termination | Decode the kernel wait disposition of the traced leader. Exit 143, SIGTERM and SIGILL are distinct. A delivered signal is reinjected while the original tracee is stopped. Unexpected stops, another exec or a mismatched executable invalidate observation. |
| Output | Two private pipes have independent EOF. At the barrier both crun commands and state queries have returned, the worker has closed its writers, the original leaf contains only worker and init, and both pipes are open and empty. Drain concurrently, enforcing per-stream and combined byte limits. An overflowing chunk invalidates the whole capture. Only the fixture comparator sees bytes. |
| Descendants and cleanup | A leaf membership observation after leader exit can witness another live task while an output pipe is still open. The normal path requires init's own successful wait and both EOFs. On a stop, allow 250 ms for pidfd-directed TERM and use the original namespace-init pidfd for forced namespace teardown. Outside the leaf, the owner closes admission, writes the original `cgroup.kill`, observes `populated 0` and checks removal of the original directory. A worker result alone cannot pass a trial. |

The host tracer has authority over the verified gate and fork child of this attempt. Fork and exec stops establish identity without reading or modifying payload memory. The helper, pinned target and immutable mount are necessary parts of that argument. The payload receives neither observation nor cgroup controls. This trial covers fixed single-threaded leaders. Multithreaded exec, job-control stops, a production runtime closure and authenticated transport to the evaluator require further review. [Observer](../../scripts/oci_fixture_supervision.py) · [Native gate](../../scripts/oci-trusted-gate.S) · [Linux trace events](https://man7.org/linux/man-pages/man2/ptrace.2.html) · [Subreaper adoption](https://man7.org/linux/man-pages/man2/PR_SET_CHILD_SUBREAPER.2const.html)

## Bounded qualification

The worker deadline is 12 seconds per trial. Normal payload observation gets five seconds, with an outer completion deadline of six seconds. The timeout fixture requests 600 ms. The experiment preserves the service's 140-second ceiling and checks remaining time before each new trial. Fixed stream cases write four bytes on each pipe, then exercise exact capacity, either stream exceeding its limit, and seven combined bytes of capacity. The largest fixture reservation is 32 bytes per attempt. At most two trials overlap. The Phase 3A ceilings are 30 seconds, 1 MiB per stream, 1.5 MiB combined, four concurrent attempts and 4 MiB of reserved capture. [Phase 3A budgets](process-execution.md#resource-limits) · [Qualification cases](../../scripts/oci_fixture_qualification.py)

| Load or fault | Required hosted observation |
| --- | --- |
| CPU | A capped 800-million-iteration native loop completes under `cpu.max=50000 100000`. The original leaf's throttling count increases between release and completion. |
| Memory and swap | Touch at most 100 MiB in 4 KiB pages against a 96 MiB leaf. Require native SIGKILL, a positive local OOM-kill counter delta, zero swap limit and zero swap usage. The owner recovers the original leaf and records peak charged memory. |
| Tasks | Under a 20-task limit, the leader attempts at most 22 forks. Each child sleeps for two seconds and exits. Require fork `EAGAIN`, an increased pids-controller limit counter and completion after reaping. |
| Scratch | Verify the identity, flags and effective 32 KiB and 16-inode capacity of a private tmpfs. Fill its inodes with a bounded set of empty files and its data blocks with a maximum of nine page writes. Require `ENOSPC` at both limits and zero free blocks and inodes through the retained mount. |
| Cancellation and retained pipe | Withhold release and require gate exit with empty pipes. After release, a fixed leader blocks TERM and signals readiness through its output. Exercise cancellation and timeout separately. Another leader exits zero while its child holds only stdout. Require separate stderr EOF, positive descendant evidence, grace expiry, forced stop and cleanup. |
| Creator or coordinator loss | Exit the coordinator with the identified init still held at create. Separately stop the actual pinned create command at its first kernel task-creation event, hold the born task, interrupt the creator through its pidfd and lose the worker. Require the exact fault disposition, a populated original leaf at cleanup and its subsequent removal. |

The job records setup time through boundary verification, release-to-completion time, counts of accepted output bytes, logical backing-file bytes at the barrier, peak cgroup memory and the relevant controller deltas. The aggregate backing-file check is 1 MiB at that sample. The scratch trial also measures its high-water occupancy. A sampled bundle size cannot establish the peak disk usage of arbitrary runtime materialisation. The empty host registry comparison and preparation teardown still run at their original boundaries. [Finite native load sources](../../scripts/oci-supervision-probe.S) · [Kernel controller accounting](https://docs.kernel.org/admin-guide/cgroup-v2.html)

## PR #20 hosted completion

Run `48665628588`, job `149577867283`, attempt 1 executed merge revision `9402140637c0a5aa3feab9982e434cc8c9ddfe6c` on Ubuntu image `20261129.29.1`, kernel `7.0.0-1018-aws` and system manager `255.4-1ubuntu8.19`. All twelve logged SHA-256 values match the source blobs at that revision. The job passed the PR #19 lifecycle, the runtime attachment and mapping checks for packaged crun `1.14.1-1`, and each PR #20 qualification. The package queries took 66 ms for status and 5,528 ms for ownership. Foundation, documentation and workflow validation, and the secret scan passed in post-merge Bootstrap run `48665562830`. [Hosted job](https://github.com/lloydsmart/ci-workflows/actions/runs/48665628588/job/149577867283) · [Bootstrap CI](https://github.com/lloydsmart/ci-workflows/actions/runs/48665562830)

| Trial | Setup ms | Execution ms | Accepted stdout bytes | Accepted stderr bytes | Bundle bytes at barrier | Peak cgroup bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `streams` | 33 | 6 | 4 | 4 | 8650 | 6078464 |
| `stdout_limit` | 15 | 7 | 0 | 0 | 8650 | 5648384 |
| `stderr_limit` | 15 | 7 | 4 | 0 | 8650 | 6107136 |
| `combined_limit` | 15 | 7 | 4 | 0 | 8650 | 5554176 |
| `nonzero` | 15 | 7 | 0 | 0 | 8637 | 5914624 |
| `same_status` | 15 | 7 | 0 | 0 | 8637 | 5275648 |
| `signalled` | 15 | 156 | 0 | 0 | 8632 | 5545984 |
| `term` | 16 | 9 | 4 | 0 | 8642 | 5607424 |
| `bad_format` | 15 | 5 | 0 | 0 | 8644 | 5595136 |
| `missing_loader` | 15 | 5 | 0 | 0 | 8668 | 5591040 |
| `descendant` | 15 | 313 | 0 | 0 | 8658 | 5943296 |
| `cancel_before` | 17 | — | — | — | 8650 | 6123520 |
| `cancel` | 15 | 262 | 4 | 0 | 8672 | 5562368 |
| `timeout` | 17 | 856 | 4 | 0 | 8672 | 5849088 |
| `cpu` | 16 | 361 | 0 | 0 | 8640 | 5308416 |
| `tasks` | 17 | 2011 | 0 | 0 | 8691 | 5574656 |
| `scratch` | 17 | 7 | 0 | 0 | 8831 | 5570560 |
| `memory` | 15 | 37 | 0 | 0 | 8688 | 100663296 |
| `coordinator_loss` | — | — | — | — | — | 5160960 |
| `interrupted_create` | — | — | — | — | — | 3670016 |
| `owner_loss` | 16 | — | — | — | 8650 | — |
| `canary` | 26 | 7 | 4 | 4 | 8650 | — |

A dash means the job emitted no measurement for that phase. The stream controls reached independent EOF and the three overflows invalidated capture. The native waits distinguished exit 143, exit 121, SIGILL and SIGTERM. The two refused execs identified `ENOEXEC` and the missing ELF interpreter. The retained-stdout child survived leader exit and required forced cleanup. The job observed cancellation on either side of release and a distinct 600 ms workload timeout. Bundle bytes measure logical size at the barrier. [Qualification at the tested revision](https://github.com/lloydsmart/ci-workflows/blob/9402140637c0a5aa3feab9982e434cc8c9ddfe6c/scripts/oci_fixture_qualification.py)

The CPU throttling count rose by 3. The local OOM-kill count rose by 1 at the 100,663,296-byte memory ceiling. Swap usage read zero after each individually measured trial. The task-limit count rose by 1 under the 20-task limit. The 32,768-byte, 16-inode scratch filesystem reached zero free blocks and inodes. Interrupted create and coordinator loss each left a populated original leaf for recovery. After the first primary died, its sibling completed with four bytes on each pipe. The original leaves retired, the host registry comparison passed, the service returned zero and preparation verified teardown. [Hosted observations](https://github.com/lloydsmart/ci-workflows/actions/runs/48665628588/job/149577867283)

## Loss of the cleanup owner

The published runner-image SBOM identifies the Ubuntu systemd package as `255.4-1ubuntu8.19`. The earlier prerequisite job on the same image reported manager version `255.4-1ubuntu8.19` from the user manager. The updated dispatch also checks the running **system** manager before privileged preparation. Review used the Ubuntu source manifest, its original tarball and the applied distribution patch set. In `src/core/unit.c`, `unit_kill_context` passes `CGROUP_IGNORE_SELF` and a PID exclusion set to `cg_kill_recursive`. These arguments exclude the atomic cgroup-kill branch in `src/basic/cgroup-util.c`. The enumeration path reads a numeric member and then acquires a PID reference. In `src/basic/pidref.c`, unsupported, permission and resource errors can leave that reference without a descriptor and `pidref_kill` can call numeric `kill`. Even successful acquisition follows the membership read. The service name and stop policy therefore supply insufficient evidence of original-object targeting. [Image release and SBOM](https://github.com/actions/runner-images/releases/tag/ubuntu24%2F20261129.29) · [Ubuntu source manifest](https://archive.ubuntu.com/ubuntu/pool/main/s/systemd/systemd_255.4-1ubuntu8.19.dsc) · [Prerequisite job](https://github.com/lloydsmart/ci-workflows/actions/runs/48549791359/job/149163429169)

The recovery trial opens two distinct empty scopes before forking either primary owner. The unprivileged service retains the original controls for both. Each primary drops unrelated descriptors, waits for admission, then places its worker in its own leaf. With one payload held in its verified kernel exec stop and its sibling held at create, the service kills the first primary by pidfd and verifies its signal death. It requires the original leaf to be populated, forces and observes emptiness through the retained descriptors, then allows the sibling to start its helper, verify, release and complete. The trial passes only after both original scopes retire. PR #19's recovery from creator failure did not exercise this ownership transition. [Recovery experiment](../../scripts/oci_fixture_qualification.py) · [Descriptor-bound cleanup](../../scripts/oci_fixture_owner.py)

PR #20 demonstrated this in-service recovery. The owner subsequently authorised a separate unprivileged holder for the enclosing service. The next dispatch tests the reviewed process-only shutdown policy, the independent deadline, the manager transition while the workload remains live, and retirement of the held original domain. [Outer-service recovery](oci-independent-recovery.md)

## Prerequisites for local negative exec tests

The independent native test runs the released child in the ordinary host environment. The original test checked the kernel outcome after release but had no prior evidence about the host's handlers or the missing loader. Before releasing either negative case, the test now takes a read-only snapshot of the mounted host `binfmt_misc` registry and applies the reviewed extension, offset, magic and mask checks to the exec name `/proc/self/fd/13` and the header of the held target. This inspection also works on a host with a global registry. For the missing-loader ELF, only `ENOENT` from `lstat` on its single-component absolute interpreter path establishes absence. An existing entry, including a dangling symlink, refuses release. These observations assume a trusted host whose administrator leaves the registry and root directory stable through exec. [Native prerequisites and regression tests](../../tests/test_oci_fixture_supervision.py) · [Executable-format checks](../../scripts/oci_fixture_formats.py)

A missing or inaccessible registry, an unmounted registry directory or denied loader inspection can skip the affected native subtest locally. Bootstrap CI requires the evidence. A matching rule or unrecognised record fails the test. The ordinary success, signal and stream cases run independently. The negative cases still require the original kernel exec and wait observations for their expected failed-exec outcomes. [Native supervision tests](../../tests/test_oci_fixture_supervision.py)

## Evidence by host

| Evidence | Result |
| --- | --- |
| Actual hosted PR #19 attempt | All nine pins, dedicated preparation and delegation, crun admission, creator faults, refusal and released controls, effective isolation, original-leaf cleanup and teardown passed. [Hosted job](https://github.com/lloydsmart/ci-workflows/actions/runs/48622145208/job/149423031961) |
| Local native | An ordinary user's child ran the actual post-release gate instructions and final filter, with a local pipe providing the release. The observer distinguished success, exit 143, SIGTERM, SIGILL, exit 121, `ENOEXEC` and missing loader. Both pipe limits and combined overflow ran against real pipes. One success sample used a 284-byte target, 2.345 ms from local spawn to release/collection and 8.045 ms for execution and capture of four bytes per stream. These timings cover the local hand-off only. [Native fixtures](../../tests/test_oci_fixture_supervision.py) |
| Synthetic or mocked | Source-to-ELF correspondence, dispatch guards, substituted kernel records, descriptor ownership and cleanup ordering have regression tests. A recovery test kills a real unprivileged primary and waits for its sibling using modelled cgroup files. [Observer tests](../../tests/test_oci_fixture_observer.py) · [Owner tests](../../tests/test_oci_fixture_owner.py) · [Recovery test](../../tests/test_oci_fixture_supervision.py) |
| Actual hosted PR #20 attempt | The full supervision and primary-owner suite passed on the reviewed AWS kernel. [Measurements](#pr-20-hosted-completion) |
| Subsequent PR #21 dispatch | The [independent holder and outer-service shutdown contract](oci-independent-recovery.md#pr-21-hosted-completion) passed on the demonstrated hosted profile. The ordinary WSL login also remains unqualified for OCI. [Fault and evidence contract](oci-independent-recovery.md) · [Host profiles](execution-isolation-hosts.md) |

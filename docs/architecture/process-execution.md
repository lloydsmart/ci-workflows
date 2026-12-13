# Bounded process execution

Phase 3A merged through PR #9. The production entry point returns `termination-unavailable` before spawn for an otherwise admissible invocation. On the Linux x64 baseline, controlled fixtures exercise the shared lifecycle. The host supplies the launch and termination mechanism independently of the request. The planner still uses an empty reviewed invocation catalogue. The CLI and action expose only `about`. The Git input adapter keeps its separate, Git-specific environment and bounded prefix reads. [Process types](../../src/core/process.ts) · [Planning authority](validation-planning.md#authority-and-readiness) · [Git process adapter](../../src/adapters/git-process.ts)

## Invocation and environment

A `ProcessRequest` names an absolute executable and working directory, ordered arguments, absolute home and temporary directory paths, optional stdin bytes, a runtime budget in milliseconds and three output ceilings in bytes. On Linux the options accept a native `AbortSignal` and an optional synchronous output consumer. No argument is split, quoted or interpolated. Spaces, Unicode, leading hyphens, empty arguments and shell metacharacters retain their literal meaning as argument data. NUL and unpaired surrogates cannot be represented faithfully and are rejected. A validator integration must keep a filename such as `--help` in an operand position the tool actually supports. [Linux adapter](../../src/adapters/process.ts)

The caller must select a trusted native executable, or select the native interpreter explicitly and supply its reviewed program as an argument. An absolute path identifies the requested location. Executable bytes, interpreters, dynamic libraries and directories writable by other principals still require verification and protection. Linux supports interpreter scripts, and glibc's `execvp` can invoke a shell for an unrecognised executable format. The request is for a platform-selected tool in a controlled location. Candidate policy, manifests and build recipes cannot select it. [Node 24 Unix spawn implementation](https://raw.githubusercontent.com/nodejs/node/v24.x/deps/uv/src/unix/process.c) · [Linux execve(2)](https://man7.org/linux/man-pages/man2/execve.2.html) · [Linux exec(3)](https://man7.org/linux/man-pages/man3/exec.3.html)

The adapter builds the child environment from scratch. The only caller-supplied environment values are `home` and `temporary`. Neither accepts a map of overrides.

| Child variable | Value |
| --- | --- |
| `HOME`, `TMPDIR` | The supplied home and temporary paths, respectively |
| `XDG_CONFIG_HOME`, `XDG_CACHE_HOME` | `.config` and `.cache` under the supplied home |
| `XDG_DATA_HOME`, `XDG_STATE_HOME` | `.local/share` and `.local/state` under that home |
| `XDG_RUNTIME_DIR` | `runtime` under the supplied temporary path |
| `PATH`, `XDG_CONFIG_DIRS`, `XDG_DATA_DIRS` | `/dev/null` |
| `LC_ALL`, `TZ` | `C` and `UTC`, respectively |

The caller owns directory preparation, ownership, contents, permissions and removal. For example, tools using the XDG runtime directory expect it to be private to their user and mode `0700`. Fixed search paths prevent ambient search lists from reaching the tool. Each reviewed invocation must still address configuration loaded from the working directory, system locations, user databases, plugins and includes. A tool or its children can open absolute paths and initiate network connections subject to the host's actual controls. [XDG Base Directory Specification](https://specifications.freedesktop.org/basedir/latest/) · [Native validator configuration](configuration.md#native-validator-configuration)

The supported coordinator runs on the main thread of Node.js 24 on Linux x64. The adapter constructs a null-prototype environment and explicitly suppresses Node's propagation of `NODE_V8_COVERAGE`. It rejects the Node permission model, which can append interpreter options, and enabled `child_process`, `stream` or `net` debug logging, which can disclose invocation data. Loader and interpreter settings such as `LD_PRELOAD`, `NODE_OPTIONS` and `PYTHONPATH`, credential variables and agent socket paths have no request fields. The trusted host must protect the parent runtime and its diagnostics. [Node.js 24.24.0 child-process source](https://raw.githubusercontent.com/nodejs/node/v24.24.0/lib/child_process.js)

## Resource limits

| Resource | Platform ceiling |
| --- | ---: |
| Runtime before termination starts | 30,000 ms |
| Arguments | 1,024 |
| Request strings, UTF-8 | 128 KiB total including a terminator per string |
| Stdin | 256 KiB |
| Stdout or stderr | 1 MiB each |
| Stdout and stderr combined | 1.5 MiB |
| Concurrent executions | 4 per coordinator |
| Reserved output capture | 4 MiB per coordinator |

Callers can request smaller deadlines and output budgets, including zero bytes of output. Admission reserves the smaller of the stream ceiling and the combined ceiling for each stream, then adds the two reservations. For example, requesting all three output maxima reserves 2 MiB, although the invocation can accept at most 1.5 MiB. Capacity exhaustion returns immediately. The reservation lasts through output consumption. Both pipes drain concurrently. Crossing any output ceiling starts termination and withholds the capture from the parser. These limits bound admitted work and captured data. CPU time, resident memory, process count, filesystem access and network traffic need host controls. [Platform limits](../../src/core/process.ts)

## Lifecycle and cleanup

1. **Admit.** Check the host, request, cancellation and capacity. A pre-launch rejection has `cleanup: "not-started"`. The sole launch backend in this repository runs controlled fixtures. If a backend attempts launch and loses the termination handle during hand-off, return unconfirmed cleanup and retire the slot. A failed spawn can still allocate pipes. Keep its reservation until the child handle and allocated pipes close, or retire the slot if closure remains unconfirmed after 1,250 ms.
2. **Collect.** Track the leader's exit status or signal, the stdin write and EOF on both output pipes. A successful write establishes what was sent. The child can consume less. A grandchild may keep a pipe open after the leader exits, so the deadline also bounds draining. An `exited` outcome requires a numeric exit status, child close, complete streams and confirmation of cleanup.
3. **Terminate.** On cancellation, timeout, excess output or a stream failure, request a graceful stop through the backend and destroy the parent's data pipes. After 250 ms request a forced stop if cleanup is outstanding. The fixture backend creates a fresh stop file in the test's private temporary directory. Cooperative helpers read it and signal themselves. Reusing a PGID cannot redirect that request to a different process. [Fixture backend](../../tests/fixtures/process-runner.ts)
4. **Finish.** Allow a further 1,000 ms for escalation and cleanup. A signal-zero group probe can establish absence if Linux returns `ESRCH`. A positive result after leader exit is ambiguous. A surviving member, a zombie or a recycled group could explain it. If the observer cannot confirm cleanup, it preserves the original stop code, sets `cleanup` to `unconfirmed` and retires the coordinator slot.

The first observed stop cause is retained. On each lifecycle event the adapter checks cancellation first, then the monotonic deadline. An abort already observable when an exit or overflow is handled therefore wins. An abort during cleanup leaves the earlier cause intact. Timers assume a responsive coordinator. [Linux lifecycle](../../src/adapters/process-lifecycle.ts)

## Termination identity

At revision `e2d6fd68`, `kill(-pgid, sig)` looked up the numeric PGID on every call. If the original group disappeared and the kernel assigned the same number to another group before the first `ESRCH`, a delayed TERM or KILL could reach that other group. Reading `/proc` or probing immediately beforehand still leaves an interval before the destructive system call. Node 24.24.0 uses libuv 1.52.1, which reaps children before invoking their exit callbacks. An outstanding JavaScript exit event cannot reserve the PGID. [Linux kill(2)](https://man7.org/linux/man-pages/man2/kill.2.html) · [libuv reaping and callback order](https://github.com/libuv/libuv/blob/v1.52.1/src/unix/process.c#L100-L161) · [Node child-process signals](https://nodejs.org/docs/latest-v24.x/api/child_process.html#subprocesskillsignal)

**Options for owner review**

| Mechanism | Guarantee and required work |
| --- | --- |
| Kernel process identity | An ordinary pidfd targets its process. Linux 6.9 added `PIDFD_SIGNAL_PROCESS_GROUP`. Given a pidfd for the original group leader, the kernel addresses members through the same group object, including remaining members after leader reaping. It cannot target descendants that leave the group. Acquire the pidfd at creation with `CLONE_PIDFD` or establish exclusive ownership of the unreaped child before opening it. A pidfd keeps the kernel object alive while the numeric ID can still be recycled. Node's public child-process API lacks group-scoped pidfd signalling. The Linux 6.6.87.2 development host accepted a signal-zero probe on the probing process's own pidfd and rejected the group flag with `EINVAL`. [pidfd_open(2)](https://man7.org/linux/man-pages/man2/pidfd_open.2.html) · [pidfd_send_signal(2)](https://man7.org/linux/man-pages/man2/pidfd_send_signal.2.html) · [Linux 6.9 group dispatch](https://github.com/torvalds/linux/blob/v6.9/kernel/signal.c#L3683-L3736) |
| Supervised group lifetime | A trusted supervisor could own the leader's wait lifecycle, retain the leader as an unreaped child and serialise all group signals before final reaping. This pins the numeric identity through escalation. Another supervisor design keeps a trusted member in the group to signal its own group with `kill(0, sig)` on a private command. Either design needs a launch handshake, bounded handling of supervisor loss and independent confirmation after escalation. Descendants can still leave the group. [waitid and WNOWAIT](https://man7.org/linux/man-pages/man2/wait.2.html) · [Linux PID lifetime](https://github.com/torvalds/linux/blob/v6.9/kernel/pid.c#L325-L347) |
| Isolated execution backend | A host with a delegated cgroup v2 subtree can place the child inside it at creation (`CLONE_INTO_CGROUP`, Linux 5.7). With an exclusively owned subtree and migration out denied, `cgroup.kill` (Linux 5.14) sends SIGKILL throughout the subtree and handles concurrent forks. A reviewed backend still needs a safe graceful-stop channel, confirmation of `populated 0`, leader exit and pipe closure within its deadline. [clone(2)](https://man7.org/linux/man-pages/man2/clone.2.html) · [Linux 5.14 cgroup.kill](https://github.com/torvalds/linux/blob/v5.14/Documentation/admin-guide/cgroup-v2.rst#L870-L882) · [cgroup v2](https://docs.kernel.org/admin-guide/cgroup-v2.html) |

The recommendation is to keep Phase 3A launches confined to cooperative fixtures and select a production backend with Phase 3C. Require it to establish the workload identity at launch and retain that identity through termination and cleanup. The deterministic reuse test models a replacement group before any absence observation. A shared development host needs no real PID reuse to exercise this case. [Lifecycle tests](../../tests/process-lifecycle.test.ts) · [Open implementation questions](README.md#open-implementation-questions)

## Outcomes and evidence

`ProcessOutcome` contains a fixed `code`, native `exitCode` and `signal` when observed, `cleanup` and stdout/stderr byte counts. Read `cleanup` independently of the primary code. For example, `cancelled` can occur before launch, after confirmed group termination or with termination still unconfirmed.

| Code | Observation |
| --- | --- |
| `invalid-request`, `unsupported-host`, `capacity` | The request failed admission. |
| `termination-unavailable` | Production launch requires an identity-safe termination backend. |
| `spawn-error` | Process creation or the native child handle reported an error. |
| `exited`, `signalled` | A native exit status or terminating signal was observed. Only `exited` offers complete output to the parser. |
| `cancelled`, `timeout` | Cancellation was observed or the runtime deadline expired. |
| `input-error`, `output-error`, `output-limit` | A stream operation failed, a stream ended prematurely or a capture budget was exceeded. |
| `descendants`, `cleanup-error` | Backend observations indicate remaining members or the adapter could not establish the lifecycle state. |
| `consumer-error` | The output consumer threw or returned an unsupported value. |

The counts measure bytes accepted before a stop. A chunk that crosses a limit is discarded in full, so the counts can be lower than the configured ceiling. For a normal native exit, including a non-zero status, `consumeOutput` receives the numeric exit code and borrows the complete stdout and stderr byte views synchronously. It must return `undefined`, avoid retaining or logging the views and extract only the bounded evidence its contract permits. The result object has no field for raw output, command arguments, environment, exceptions or free text.

Phase 3B supplies verified private tool files and their identities. The [replacement backend](../adr/0013-execution-sessions.md) must bind them to the executable actually launched, establish its complete runtime and demonstrate enforceable access and isolation. [Provisioning hand-off](tool-provisioning.md#native-format-and-runtime-evidence)

Each TypeScript validator integration must establish the meaning of each native exit, parse the pinned tool's output and verify actual inputs and coverage before producing a worker report. The byte counts describe what reached the OS pipes. A runtime can discard its own output, so an integration that expects a report must check that one actually arrived. A zero exit can accompany an empty or incomplete scan. A non-zero exit can mean a finding, a crash or invalid invocation. The coordinator must independently establish the assigned producer, host status and actual execution for the same scope and attempt. The runner issues neither an execution grant nor an execution report or host observation. [Execution evidence](execution-evidence.md) · [Aggregate results](aggregate-results.md) · [Security model](../security.md)

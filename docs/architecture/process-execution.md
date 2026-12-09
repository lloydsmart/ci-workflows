# Bounded process execution

Phase 3A awaits owner review. The internal service runs one native invocation on the Linux x64 baseline. Only trusted platform code constructs a request and receives the outcome. The planner still uses an empty reviewed invocation catalogue. The CLI and action expose only `about`. The Git input adapter keeps its separate, Git-specific environment and bounded prefix reads. [Process types](../../src/core/process.ts) · [Planning authority](validation-planning.md#authority-and-readiness) · [Git process adapter](../../src/adapters/git-process.ts)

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

1. **Admit.** Validate the request, cancellation state, host and capacity. A pre-launch rejection has `cleanup: "not-started"`. Start the executable directly with its own Linux session and process group, separate output pipes and an explicit stdin end. A failed spawn can still allocate pipes. Keep its reservation until the child handle and allocated pipes close, or retire the slot if closure remains unconfirmed after 1,250 ms.
2. **Collect.** Track the leader's exit status or signal, completion of the stdin write and EOF on both output pipes. The stdin write cannot attest how much the child consumed. An exit event can precede pipe closure, for example when a grandchild has inherited stderr. The deadline continues to apply during collection. Returning `exited` requires the leader's numeric exit, the child's close event, complete streams and confirmation that the original group has gone.
3. **Terminate.** On cancellation, timeout, excess output, a stream failure or surviving group members after leader exit, send `SIGTERM` to the original group and destroy the parent's pipe handles. Allow 250 ms for graceful termination before escalation to `SIGKILL`. Once a group operation returns `ESRCH`, the runner stops signalling that numeric group ID.
4. **Finish.** Allow a further 1,000 ms for final cleanup. Confirm cleanup after leader exit, child close and observed group disappearance. At the deadline an unconfirmed outcome preserves the triggering reason and records the uncertainty in `cleanup`. The caller can return even if a pipe holder survives. An unconfirmed invocation costs the coordinator an execution slot for the rest of its lifetime.

The first observed stop cause is retained. When accepting a lifecycle event the adapter checks cancellation first, then the monotonic deadline. An abort already observable when an exit or output overflow is handled therefore wins. An abort during cleanup leaves the earlier cause intact. A native signal termination reports `signalled`. A surviving original group after a normal leader exit reports `descendants`. [Linux lifecycle](../../src/adapters/process-lifecycle.ts)

On Linux a negative group ID directs a signal to members of that group. A successful send can mean that only one member received it. A group-existence probe can still see a terminated process awaiting reaping. The kernel may also recycle the numeric group ID between observations, before the runner sees `ESRCH`. A descendant can leave the group or start another session. If it also closes inherited pipes, the runner may have no observation of it at all. Group disappearance and reliable output are evidence about this invocation's observable boundary. Host supervision must handle escaped descendants, parent crashes and enforcement against hostile code. Bounded timers assume a running coordinator with a responsive event loop. [Node.js 24 child-process events and detached option](https://raw.githubusercontent.com/nodejs/node/v24.x/doc/api/child_process.md) · [Linux kill(2)](https://man7.org/linux/man-pages/man2/kill.2.html) · [Linux setsid(2)](https://man7.org/linux/man-pages/man2/setsid.2.html)

## Outcomes and evidence

`ProcessOutcome` contains a fixed `code`, native `exitCode` and `signal` when observed, `cleanup` and stdout/stderr byte counts. Read `cleanup` independently of the primary code. For example, `cancelled` can occur before launch, after confirmed group termination or with termination still unconfirmed.

| Code | Observation |
| --- | --- |
| `invalid-request`, `unsupported-host`, `capacity` | The request failed admission. |
| `spawn-error` | Process creation or the native child handle reported an error. |
| `exited`, `signalled` | A native exit status or terminating signal was observed. Only `exited` offers complete output to the parser. |
| `cancelled`, `timeout` | Cancellation was observed or the runtime deadline expired. |
| `input-error`, `output-error`, `output-limit` | A stream operation failed, a stream ended prematurely or a capture budget was exceeded. |
| `descendants`, `cleanup-error` | The leader left group members behind or the adapter could not establish the lifecycle state. |
| `consumer-error` | The output consumer threw or returned an unsupported value. |

The counts measure bytes accepted before a stop. A chunk that crosses a limit is discarded in full, so the counts can be lower than the configured ceiling. For a normal native exit, including a non-zero status, `consumeOutput` receives the numeric exit code and borrows the complete stdout and stderr byte views synchronously. It must return `undefined`, avoid retaining or logging the views and extract only the bounded evidence its contract permits. The result object has no field for raw output, command arguments, environment, exceptions or free text.

Phase 3B must verify pinned tools, runtimes and cache entries. Phase 3C must supply the controlled execution context and demonstrate enforceable access and isolation. Phase 4 must establish the meaning of each native exit, parse the pinned tool's output and verify actual inputs and coverage before producing a worker report. The byte counts describe what reached the OS pipes. A runtime can discard its own output, so an integration that expects a report must check that one actually arrived. A zero exit can accompany an empty or incomplete scan. A non-zero exit can mean a finding, a crash or invalid invocation. The coordinator must independently establish the assigned producer, host status and actual execution for the same scope and attempt. The runner issues neither an execution grant nor an execution report or host observation. [Execution evidence](execution-evidence.md) · [Aggregate results](aggregate-results.md) · [Security model](../security.md)

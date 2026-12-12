"""Unprivileged observer for a single released, fixed Linux x86-64 fixture."""

from contextlib import ExitStack
import ctypes
import errno
import fcntl
import os
import select
import signal
import stat
import time
from typing import NamedTuple


class SupervisionError(ValueError):
    """Fixed reason, safe for the experiment log."""


def check(ok, code):
    if not ok:
        raise SupervisionError(code)


libc = ctypes.CDLL(None, use_errno=True)
TRACEFORK, TRACEEXEC, EXITKILL = 2, 16, 1 << 20
CONT, DETACH, SETOPTIONS, GETEVENTMSG, SEIZE = 7, 17, 0x4200, 0x4201, 0x4206
FORK_EVENT, EXEC_EVENT, STOP_EVENT = 1, 4, 128


def trace(op, pid, data=0):
    if libc.ptrace(op, pid, None, data) != 0:
        raise SupervisionError("trace_permission" if ctypes.get_errno() == errno.EPERM else "trace_failed")


def adopt():
    check(libc.prctl(36, 1, 0, 0, 0) == 0, "subreaper_unavailable")


def arm(pid, pidfd):
    # Only a direct unreaped child with the verified, bound identity. A native
    # exec or natural death cannot recycle this PID while the parent owns it.
    check(os.waitid(os.P_PIDFD, pidfd, os.WEXITED | os.WNOWAIT | os.WNOHANG) is None,
          "init_not_live_child")
    trace(SEIZE, pid, TRACEFORK | TRACEEXEC | EXITKILL)


def event(status, kind):
    return os.WIFSTOPPED(status) and os.WSTOPSIG(status) == signal.SIGTRAP and status >> 16 == kind


def wait_for(pid, deadline):
    while time.monotonic() < deadline:
        observed, status = os.waitpid(pid, os.WNOHANG)
        if observed == pid:
            return status
        time.sleep(0.001)
    raise SupervisionError("trace_deadline")


class Capture:
    """Own bounded bytes until a complete, accepted fixture comparison."""

    def __init__(self, fds, limits):
        out, err, combined = limits
        check(0 <= out <= 1 << 20 and 0 <= err <= 1 << 20 and 0 <= combined <= 1536 << 10,
              "invalid_capture_limits")
        pipes = [os.fstat(fd) for fd in fds]
        check(len(pipes) == 2 and all(stat.S_ISFIFO(p.st_mode) for p in pipes)
              and not os.path.samestat(*pipes)
              and all(fcntl.fcntl(fd, fcntl.F_GETFL) & os.O_ACCMODE == os.O_RDONLY for fd in fds),
              "output_pipe_identity")
        self.limits = limits
        self.data = [bytearray(), bytearray()]
        self.counts = [0, 0]
        self.observed = [0, 0]
        self.overflow = False
        self.open = dict(zip(fds, (0, 1), strict=True))
        self.poller = select.poll()
        for fd in self.open:
            os.set_blocking(fd, False)
            self.poller.register(fd, select.POLLIN)

    def drain(self, milliseconds):
        for fd, flags in self.poller.poll(milliseconds):
            check(not flags & (select.POLLNVAL | select.POLLERR), "output_error")
            stream = self.open[fd]
            chunk = os.read(fd, 16384)
            if not chunk:
                self.poller.unregister(fd)
                del self.open[fd]
                continue
            self.observed[stream] += len(chunk)
            if self.observed[stream] > self.limits[stream] or sum(self.observed) > self.limits[2]:
                self.overflow = True
                for buf in self.data:
                    buf.clear()
            if not self.overflow:
                self.counts[stream] += len(chunk)
                self.data[stream].extend(chunk)


class Completion(NamedTuple):
    cause: str
    executed: bool
    native: int | None  # negative = kernel signal, nonnegative = native exit status
    exec_errno: int | None
    forced: bool
    counts: tuple
    held_streams: tuple


def collect(init, initfd, target, capture, deadline, *, cancel=False, runtime=2, ready=None, at_exec=None, descendants=None, expected=(b"", b""), consume=None, interrupted=None, witness=None):
    """Called immediately after the single release. Caller retains cgroup cleanup."""
    stop_deadline = time.monotonic() + runtime
    check(event(wait_for(init, deadline), FORK_EVENT), "supervisor_fork_missing")
    child = ctypes.c_ulong()
    trace(GETEVENTMSG, init, ctypes.byref(child))
    leader = child.value
    check(leader > 1 and leader != init, "leader_identity")
    with ExitStack() as stack:
        leaderfd = os.pidfd_open(leader)
        stack.callback(os.close, leaderfd)
        check(event(wait_for(leader, deadline), STOP_EVENT), "leader_birth_stop")
        options = TRACEEXEC | EXITKILL
        if witness is not None:
            from oci_scanner_witness import OPTIONS
            options = OPTIONS
        trace(SETOPTIONS, leader, options)
        trace(DETACH, init)
        trace(CONT, leader)
        executed = forced = False
        status = init_status = cause = stop_at = exited_at = None
        held = ()
        while True:
            now = time.monotonic()
            check(now < deadline, "completion_deadline")
            activity = False
            if witness is not None:
                for tid in tuple(witness.tids):
                    found, raw = os.waitpid(tid, os.WNOHANG | 0x40000000)
                    if found:
                        activity = True
                        if os.WIFSTOPPED(raw):
                            witness.resume(tid, raw)
                        else:
                            witness.thread_exit(tid)
            if status is None:
                found, raw = os.waitpid(leader, os.WNOHANG)
                if found:
                    activity = True
                    if event(raw, EXEC_EVENT):
                        check(not executed and os.path.samestat(target, os.stat(f"/proc/{leader}/exe")),
                              "exec_identity")
                        executed = True
                        if at_exec is not None:
                            at_exec(leaderfd)
                        trace(CONT, leader)
                    elif witness is not None and executed and os.WIFSTOPPED(raw):
                        witness.resume(leader, raw)
                    elif os.WIFSTOPPED(raw):
                        sig = os.WSTOPSIG(raw)
                        check(executed and raw >> 16 == 0 and sig not in
                              (signal.SIGSTOP, signal.SIGTSTP, signal.SIGTTIN, signal.SIGTTOU),
                              "unexpected_trace_stop")
                        trace(CONT, leader, sig)
                    else:
                        status = os.waitstatus_to_exitcode(raw)
                        exited_at = now
            if init_status is None:
                init_status = os.waitid(os.P_PIDFD, initfd, os.WEXITED | os.WNOHANG)
            capture.drain(0 if activity and witness is not None else 1 if witness is not None else 2)
            if ready is not None and executed and capture.observed[0]:
                ready(leaderfd)
                ready = None
            if cause is None:
                if now >= stop_deadline:
                    cause = "timeout"
                elif capture.overflow:
                    cause = "output_limit"
                elif interrupted is not None and interrupted():
                    cause = "cancelled"
                elif cancel and capture.counts[0]:
                    check(executed, "cancel_before_exec")
                    cause = "cancelled"
                elif (exited_at is not None and now - exited_at >= 0.05 and init_status is None
                      and descendants is not None and descendants(leader)):
                    cause = "descendants"
                    held = tuple(sorted(capture.open.values()))
                if cause:
                    stop_at = now + 0.250
                    try:
                        signal.pidfd_send_signal(leaderfd if status is None else initfd, signal.SIGTERM)
                    except ProcessLookupError:
                        pass
            if stop_at is not None and now >= stop_at and not forced and init_status is None:
                # Killing PID namespace init tears down remaining members. The
                # external owner separately kills and observes the original leaf.
                signal.pidfd_send_signal(initfd, signal.SIGKILL)
                forced = True
            if (status is not None and init_status is not None and not capture.open
                    and (witness is None or not witness.tids)):
                break
        init_wait = (init_status.si_code, init_status.si_status)
        check(init_wait == (os.CLD_EXITED, 0) or forced and init_wait == (os.CLD_KILLED, signal.SIGKILL),
              "init_wait_status")
        if cause is None and executed and status >= 0:
            if consume is None:
                check(tuple(capture.data) == expected, "output_mismatch")
            else:
                consume(status, *capture.data)
        for buf in capture.data:
            buf.clear()
        exec_errno = None
        if executed:
            outcome = "signalled" if status < 0 else "exited"
        else:
            exec_errno = {121: errno.ENOEXEC, 122: errno.ENOENT}.get(status)
            outcome = "exec_failed" if exec_errno else "setup_failed"
        return Completion(cause or outcome, executed, status if executed else None,
                          exec_errno, forced, tuple(capture.counts), held)


def interrupt_create(command, **kwargs):
    """Fault injection in the pinned create command before its first fork returns."""
    import subprocess

    child = subprocess.Popen(command, **kwargs)
    deadline = time.monotonic() + 3
    status = wait_for(child.pid, deadline)
    check(os.WIFSTOPPED(status) and os.WSTOPSIG(status) == signal.SIGTRAP
          and os.path.samestat(os.stat(command[0]), os.stat(f"/proc/{child.pid}/exe")), "creator_exec")
    trace(SETOPTIONS, child.pid, TRACEFORK | 4 | 8 | TRACEEXEC)  # vfork and clone as well
    trace(CONT, child.pid)
    while True:
        status = wait_for(child.pid, deadline)
        if not event(status, EXEC_EVENT):
            break
        trace(CONT, child.pid)
    check(any(event(status, kind) for kind in (1, 2, 3)), "creator_birth_missing")
    born = ctypes.c_ulong()
    trace(GETEVENTMSG, child.pid, ctypes.byref(born))
    check(born.value > 1 and born.value != child.pid, "creator_birth_identity")
    # Keep the born task present through tracer loss. Both identities are
    # stopped and held by the kernel at the corresponding creation event.
    with ExitStack() as stack:
        for pid, sig in ((born.value, signal.SIGSTOP), (child.pid, signal.SIGKILL)):
            fd = os.pidfd_open(pid)
            stack.callback(os.close, fd)
            signal.pidfd_send_signal(fd, sig)
        os._exit(44)

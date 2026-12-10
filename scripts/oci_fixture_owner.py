"""Cleanup owner for the reviewed, single-threaded delegated OCI fixture service."""

from contextlib import ExitStack, contextmanager
from math import ceil
import os
from pathlib import Path
import re
import select
import signal
import time
from typing import NamedTuple


CGROUP = Path("/sys/fs/cgroup")
CLEANUP_SECONDS = 3
LIMITS = {"cpu.max": b"50000 100000", "memory.max": b"100663296",
          "memory.swap.max": b"0", "pids.max": b"20"}


class OwnerError(RuntimeError):
    """The trial could not establish a required observation."""


class TrialResult(NamedTuple):
    status: str
    exit_code: int
    populated_before_kill: bool


def check(condition, code):
    if not condition:
        raise OwnerError(code)


def membership(pid):
    rows = (Path("/proc") / str(pid) / "cgroup").read_bytes().splitlines()
    paths = [row[3:] for row in rows if row.startswith(b"0::/")]
    check(len(paths) == 1, "membership_unavailable")
    return os.fsdecode(paths[0])


def populated(events):
    data = os.pread(events, 4097, 0)
    rows = [line for line in data.splitlines() if line.startswith(b"populated ")]
    check(len(data) <= 4096 and rows in ([b"populated 0"], [b"populated 1"]),
          "events_unavailable")
    return rows == [b"populated 1"]


def write_once(fd, data):
    check(os.write(fd, data) == len(data), "short_write")


def remaining_ms(deadline):
    return max(0, ceil((deadline - time.monotonic()) * 1000))


def terminate(kill, events):
    # The kernel serialises this operation against forks and migration. The
    # only external admission was synchronous and has already been closed.
    write_once(kill, b"1")
    wait_empty(events)


def wait_empty(events):
    deadline = time.monotonic() + CLEANUP_SECONDS
    poller = select.poll()
    poller.register(events, select.POLLPRI | select.POLLERR)
    while populated(events):
        wait = remaining_ms(deadline)
        check(wait > 0, "original_subtree_still_populated")
        poller.poll(wait)


def open_at(directory, name, flags):
    return os.open(name, flags | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=directory)


def set_control(directory, name, data):
    with os.fdopen(open_at(directory, name, os.O_WRONLY), "wb", buffering=0) as control:
        write_once(control.fileno(), data)


def read_control(directory, name):
    with os.fdopen(open_at(directory, name, os.O_RDONLY), "rb") as control:
        data = control.read(4097)
    check(len(data) <= 4096, "control_oversize")
    return data.strip()


def set_limits(parent, leaf):
    # The wrapper's service limits also include the recovery owner. Preserve
    # headroom by capping every process in the trial at stricter aggregate limits.
    set_control(parent, "cgroup.subtree_control", b"+cpu +memory +pids")
    required = {b"cpu", b"memory", b"pids"}
    check(required <= set(read_control(parent, "cgroup.subtree_control").split()),
          "delegated_controllers")
    for key, ceiling in LIMITS.items():
        set_control(leaf, key, ceiling)
        check(read_control(leaf, key) == ceiling, "trial_limit_mismatch")


@contextmanager
def held_scope(domain):
    # The caller verifies the cgroup2 mount and systemd delegation. Independently
    # refuse all paths except the service containing this sole monitor process.
    rel = domain.relative_to(CGROUP)
    check(os.getuid() != 0 and domain.resolve(strict=True) == domain
          and re.fullmatch(r"system\.slice/preflight-[0-9a-f]{32}\.service/attempt", str(rel))
          and membership("self") == f"/{rel}/monitor", "owner_location")
    check((domain / "monitor/cgroup.procs").read_bytes().splitlines()
          == [str(os.getpid()).encode()] and (domain / "cgroup.type").read_bytes() == b"domain\n"
          and not (domain / "cgroup.procs").read_bytes(), "owner_domain")
    check(signal.getsignal(signal.SIGCHLD) == signal.SIG_DFL
          and len(list(Path("/proc/self/task").iterdir())) == 1, "owner_process")

    directory = os.O_RDONLY | os.O_DIRECTORY
    with ExitStack() as handles:
        def hold(parent, name, flags):
            fd = open_at(parent, name, flags)
            handles.callback(os.close, fd)
            return fd

        parent = hold(None, domain, directory)
        name = "trial-" + os.urandom(16).hex()
        os.mkdir(name, 0o700, dir_fd=parent)
        leaf = hold(parent, name, directory)
        original = os.fstat(leaf)
        try:
            check(original.st_uid == os.geteuid() and original.st_dev == os.fstat(parent).st_dev,
                  "scope_identity")
            kill = hold(leaf, "cgroup.kill", os.O_WRONLY)
            events = hold(leaf, "cgroup.events", os.O_RDONLY)
            check(not populated(events), "scope_not_empty")
            set_limits(parent, leaf)
            yield f"/{rel}/{name}", (parent, leaf, kill, events)
        finally:
            check(os.path.samestat(original, os.stat(name, dir_fd=parent, follow_symlinks=False)),
                  "scope_replaced")
            os.rmdir(name, dir_fd=parent)
            try:
                os.stat("cgroup.events", dir_fd=leaf, follow_symlinks=False)
            except FileNotFoundError:
                pass
            else:
                raise OwnerError("scope_not_removed")


def wait_worker(pidfd, deadline):
    poller = select.poll()
    poller.register(pidfd, select.POLLIN)
    return bool(poller.poll(remaining_ms(deadline)))


def reap(pid, pidfd):
    deadline = time.monotonic() + CLEANUP_SECONDS
    if pidfd is not None:
        try:
            check(wait_worker(pidfd, deadline), "worker_not_reaped")
        finally:
            os.close(pidfd)
    # pidfd_open may itself fail before admission. EOF refuses that worker.
    while True:
        child, status = os.waitpid(pid, os.WNOHANG)
        if child == pid:
            return os.waitstatus_to_exitcode(status)
        check(remaining_ms(deadline) > 0, "worker_not_reaped")
        time.sleep(0.01)


def worker(gate, writer, controls, path, callback):
    try:
        os.close(writer)
        # The verifier can read membership from the original leaf throughout
        # the trial. The worker drops the directory and administrative handles
        # before admission. The membership reader is close-on-exec.
        members = open_at(controls[1], "cgroup.procs", os.O_RDONLY)
        for fd in controls:
            os.close(fd)
        token = os.read(gate, 1)
        os.close(gate)
        if token != b"G" or membership("self") != path:
            os._exit(125)
        os._exit(callback(path, members))
    except BaseException:
        os._exit(125)


def run_trial(domain, callback, *, timeout=8.0):
    """Run one trusted callback inside the fresh leaf. Return only after cleanup.

    All runtime commands must use inherited placement and disable runtime cgroup
    management. The callback uses private files for observations across fork.
    """
    check(0 < timeout <= 20, "invalid_timeout")
    with held_scope(domain) as (path, controls):
        return run_held(path, controls, callback, timeout)


def run_held(path, controls, callback, timeout):
    """Admit one worker. The caller already holds the original empty scope."""
    _, leaf, kill, events = controls
    gate, writer = os.pipe2(os.O_CLOEXEC)
    deadline = time.monotonic() + timeout
    try:
        pid = os.fork()
    except BaseException:
        os.close(gate)
        os.close(writer)
        raise
    if pid == 0:
        worker(gate, writer, controls, path, callback)
    os.close(gate)
    pidfd = None
    try:
        # Single-threaded parent, default SIGCHLD, direct unreaped child
        # gated on a private pipe. Its PID cannot be recycled for this write.
        pidfd = os.pidfd_open(pid)
        admission = open_at(leaf, "cgroup.procs", os.O_WRONLY)
        try:
            write_once(admission, str(pid).encode("ascii"))
        finally:
            os.close(admission)
        check(membership(pid) == path and populated(events), "worker_placement")
        check(remaining_ms(deadline) > 0, "setup_timeout")
        write_once(writer, b"G")
        exited = wait_worker(pidfd, deadline)
        occupied = populated(events)
    finally:
        # EOF refuses any worker still at its gate, including on parent
        # loss before admission. No other outside process can send a token.
        os.close(writer)
        try:
            terminate(kill, events)
        finally:
            code = reap(pid, pidfd)
    return TrialResult("exited" if exited else "timeout", code, occupied)


def rehearse_fault(domain, case):
    """Leave a real, separately sessioned descendant for the independent owner."""
    check(case in ("creator_failure", "creator_timeout"), "unknown_fault")
    reader, writer = os.pipe2(os.O_CLOEXEC)
    with os.fdopen(reader, "rb", buffering=0) as observation:
        def creator(path, members):
            os.close(members)
            ready, notify = os.pipe2(os.O_CLOEXEC)
            if os.fork() == 0:
                os.close(ready)
                os.setsid()
                check(membership("self") == path, "descendant_placement")
                write_once(notify, b"R")
                os.close(notify)
                signal.pause()
                os._exit(124)
            os.close(notify)
            check(os.read(ready, 1) == b"R", "descendant_missing")
            os.close(ready)
            write_once(writer, b"R")
            if case == "creator_timeout":
                signal.pause()
            return 42

        try:
            result = run_trial(domain, creator, timeout=2)
        finally:
            os.close(writer)
        os.set_blocking(reader, False)
        check(observation.read(2) == b"R" and observation.read(1) == b"",
              "fault_witness_missing")
    expected = ("exited", 42) if case == "creator_failure" else ("timeout", -signal.SIGKILL)
    check((result.status, result.exit_code) == expected and result.populated_before_kill,
          "fault_not_exercised")
    return result


def rehearse_faults(domain):
    return tuple(rehearse_fault(domain, case) for case in ("creator_failure", "creator_timeout"))

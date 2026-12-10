"""Phase 3C.2c qualification on the already admitted, dedicated service."""

from contextlib import ExitStack
import errno
import os
from pathlib import Path
import select
import shutil
import signal
import stat
import tempfile
import time
from typing import NamedTuple

import oci_fixture_formats as formats
import oci_fixture_owner as owner
import oci_fixture_supervision as supervision

check = supervision.check
# Small ceilings exercise exactly-at-limit and first-excess behaviour.
STREAM_CASES = {"streams": (4, 4, 8), "stdout_limit": (3, 4, 8),
                "stderr_limit": (4, 3, 8), "combined_limit": (4, 4, 7)}
CASES = (*STREAM_CASES, "nonzero", "same_status", "signalled", "term", "bad_format", "missing_loader",
         "descendant", "cancel_before", "cancel", "timeout", "cpu", "tasks", "scratch", "memory")


def pipe(stack):
    pair = os.pipe2(os.O_CLOEXEC)
    for fd in pair:
        stack.callback(os.close, fd)
    return pair


def counter(data, key):
    check(len(data) <= 4096, "controller_record_size")
    return int(dict(row.split() for row in data.splitlines())[key])


PRESSURE = {"cpu": ("cpu.stat", b"nr_throttled"), "tasks": ("pids.events", b"max"),
            "memory": ("memory.events.local", b"oom_kill")}


def metrics(leaf):
    return {case: counter(owner.read_control(leaf, file), key)
            for case, (file, key) in PRESSURE.items()}


def elapsed(start):
    return (time.monotonic_ns() - start) // 1_000_000


def send_term(leaderfd):
    signal.pidfd_send_signal(leaderfd, signal.SIGTERM)


def fixed_worker(container_type, base, case, membership, members, host, record, rendezvous=None, counter_fd=None, outer=None):
    supervision.adopt()
    started = time.monotonic_ns()
    load = "streams" if case in STREAM_CASES or case in ("cancel_before", "owner_loss", "canary") else case
    if outer is not None:
        load = "streams"
    if case == "timeout":
        load = "cancel"
    if case in ("interrupted_create", "coordinator_loss"):
        load = "streams"
    with ExitStack() as stack:
        trial = container_type(base, "supervised", load=load)
        readers = []
        with ExitStack() as writers:
            trial.writers = []
            for _ in range(2):
                r, w = os.pipe2(os.O_CLOEXEC)
                readers.append(r)
                stack.callback(os.close, r)
                trial.writers.append(w)
                writers.callback(os.close, w)
            if case == "interrupted_create":
                trial.interrupted_create = True
            trial.create(stack)
        trial.writers = None
        trial.bind_created(stack, membership, members)
        if case == "coordinator_loss":
            os._exit(43)  # The bound init remains held in crun create.
        if case == "canary" and outer is None:
            rendezvous()  # The sibling must start and finish after recovery.
        trial.start_helper()
        registry = trial.verify(stack, host)
        capture = supervision.Capture(readers, STREAM_CASES.get(case, (16, 16, 32)))
        # create/start/state have returned. Only this worker and the verified
        # gate can still hold writers; the worker closed its copies at create.
        def occupants():
            data = os.pread(members, 4097, 0)
            check(len(data) <= 4096, "member_record_limit")
            return set(map(int, data.splitlines()))

        expected_members = {trial.pid, os.getpid()}
        check(occupants() == expected_members, "unexpected_writer")
        capture.drain(0)
        check(capture.observed == [0, 0] and len(capture.open) == 2, "output_before_release")
        # All backing files are platform generated. Account logical bundle
        # bytes at the created barrier; captured bytes live only in memory.
        storage = sum(st.st_size for st in map(Path.lstat, base.rglob("*")) if stat.S_ISREG(st.st_mode))
        check(storage <= 1 << 20, "fixture_storage_limit")
        record(case + "_setup_ms", elapsed(started))
        record(case + "_bundle_bytes", storage)
        if case == "cancel_before":
            trial.channel.close()
            trial.wait_exit()
            status = os.waitid(os.P_PIDFD, trial.pidfd, os.WEXITED)
            check(status.si_code == os.CLD_EXITED and status.si_status == 1, "refusal_wait")
            capture.drain(100)
            check(not capture.open and capture.observed == [0, 0], "refusal_output")
            return 0
        if outer is not None and case in ("canary", "before_release"):
            outer(b"S" if case == "canary" else b"P", trial.pidfd)
        supervision.arm(trial.pid, trial.pidfd)
        def pressure():
            return counter(os.pread(counter_fd, 4097, 0), PRESSURE[case][1])
        before = pressure() if counter_fd is not None else None
        began = time.monotonic_ns()
        trial.release_payload()
        on_exec = None
        if outer is not None and case not in ("before_release", "canary"):
            on_exec = lambda fd: outer(b"E", fd)
        elif case == "owner_loss":
            on_exec = lambda _: rendezvous()
        result = supervision.collect(trial.pid, trial.pidfd, trial.target_stat, capture, time.monotonic() + 6,
                                     descendants=lambda leader: occupants() - expected_members - {leader},
                                     at_exec=on_exec,
                                     ready=send_term if case == "term" else None,
                                     cancel=case == "cancel", runtime=0.6 if case == "timeout" else 5,
                                     expected=(b"data", b"data") if load == "streams" else (b"", b""))
        check(occupants() == {os.getpid()}, "unexpected_remaining_member")
        record(case + "_execution_ms", elapsed(began))
        record(case + "_stdout_bytes", result.counts[0])
        record(case + "_stderr_bytes", result.counts[1])
        if counter_fd is not None:
            delta = pressure() - before
            check(delta > 0, "payload_pressure_missing")
            record(case + "_controller_delta", delta)
        if case in ("stdout_limit", "stderr_limit", "combined_limit"):
            check(result.executed and result.cause == "output_limit" and capture.overflow, "limit_missing")
        elif case in ("bad_format", "missing_loader"):
            code = errno.ENOEXEC if case == "bad_format" else errno.ENOENT
            check(not result.executed and result.cause == "exec_failed" and result.exec_errno == code and result.native is None,
                  "exec_failure_missing")
        elif case in ("cancel", "timeout"):
            cause = "cancelled" if case == "cancel" else "timeout"
            check(result.executed and result.cause == cause and result.forced
                  and result.native == -signal.SIGKILL, "forced_cancel_missing")
        elif case == "descendant":
            check(result.executed and result.cause == "descendants" and result.native == 0
                  and result.held_streams == (0,) and result.forced, "held_pipe_missing")
        else:
            native = {"signalled": -signal.SIGILL, "term": -signal.SIGTERM, "memory": -signal.SIGKILL, "nonzero": 143, "same_status": 121}.get(case, 0)
            check(result.executed and result.cause == ("signalled" if native < 0 else "exited")
                  and result.native == native, "native_wait_mismatch")
        if case == "scratch":
            fs = os.fstatvfs(trial.scratch)
            check(fs.f_bfree == 0 and fs.f_ffree == 0, "scratch_exhaustion_missing")
            record("scratch_peak_bytes", fs.f_blocks * fs.f_frsize)
        formats.verify_empty(registry.fd)
    return 0


def private_base(stack):
    path = Path(tempfile.mkdtemp(prefix="ci-supervision-", dir="/tmp"))
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    stack.callback(os.close, fd)
    return path, fd


def remove_base(base):
    path, fd = base
    check(os.path.samestat(os.fstat(fd), path.lstat()), "bundle_replaced")
    shutil.rmtree(path)


def qualify_one(container_type, domain, host, record, case):
    with ExitStack() as stack:
        base = private_base(stack)
        with owner.held_scope(domain) as (path, controls):
            before = metrics(controls[1])
            counter_fd = None
            if case in PRESSURE:
                counter_fd = owner.open_at(controls[1], PRESSURE[case][0], os.O_RDONLY)
                stack.callback(os.close, counter_fd)

            def run(membership, members):
                try:
                    return fixed_worker(container_type, base[0], case, membership, members, host, record,
                                        counter_fd=counter_fd)
                except supervision.SupervisionError as error:
                    record(case + "_observation", str(error))
                    return 1

            result = owner.run_held(path, controls, run, 12)
            after = metrics(controls[1])
            check(owner.read_control(controls[1], "memory.swap.current") == b"0", "unexpected_swap")
            record(case + "_peak_memory_bytes", int(owner.read_control(controls[1], "memory.peak")))
            if case in before:
                check(after[case] > before[case], "controller_event_missing")
            expected = {"coordinator_loss": 43, "interrupted_create": 44}.get(case, 0)
            check(result.status == "exited" and result.exit_code == expected, "trial_incomplete")
            if expected:
                check(result.populated_before_kill, "fault_left_no_workload")
        remove_base(base)
    record(case + "_original_cleanup", "passed")


def token(fd, timeout):
    poll = select.poll()
    poll.register(fd, select.POLLIN)
    check(poll.poll(timeout) and os.read(fd, 1) == b"R", "recovery_rendezvous")


class Slot(NamedTuple):
    case: str
    scope: tuple
    base: tuple
    ready: tuple
    resume: tuple


def stop_owner(pid, fd):
    try:
        signal.pidfd_send_signal(fd, signal.SIGKILL)
    except ProcessLookupError:
        pass
    owner.reap(pid, fd)


def recovery_pair(container_type, domain, host, record):
    """The service retains both original scopes before either owner exists."""
    with ExitStack() as stack:
        slots = []
        for case in ("owner_loss", "canary"):
            scope = stack.enter_context(owner.held_scope(domain))
            slots.append(Slot(case, scope, private_base(stack), pipe(stack), pipe(stack)))

        children = []
        with ExitStack() as recovery:
            for slot in slots:
                recovery.callback(owner.terminate, *slot.scope[1][2:])
            # LIFO closes every admission owner before clearing the leaves.

            for case, (path, controls), base, ready, resume in slots:
                pid = os.fork()
                if pid == 0:
                    try:
                        keep = {0, 1, 2, host.fd, host.namespace, *controls, ready[1], resume[0]}
                        for name in os.listdir("/proc/self/fd"):
                            fd = int(name)
                            if fd not in keep:
                                try:
                                    os.close(fd)
                                except OSError:
                                    pass

                        token(resume[0], 1000)  # Parent holds our pidfd before any admission.

                        def rendezvous():
                            owner.write_once(ready[1], b"R")
                            token(resume[0], 8000)

                        def run(membership, members):
                            return fixed_worker(container_type, base[0], case, membership, members,
                                                host, record, rendezvous)

                        result = owner.run_held(path, controls, run, 12)
                        os._exit(0 if result.status == "exited" and result.exit_code == 0 else 1)
                    except BaseException:
                        os._exit(125)
                try:
                    fd = os.pidfd_open(pid)
                except OSError:
                    # The bounded start gate refuses this direct unreaped child.
                    owner.reap(pid, None)
                    raise
                recovery.callback(stop_owner, pid, fd)
                children.append(fd)
                owner.write_once(resume[1], b"R")
            for slot in slots:
                token(slot.ready[0], 8000)
            # A positively observed payload is live. Its sibling is held at create.
            fd = children[0]
            signal.pidfd_send_signal(fd, signal.SIGKILL)
            check(owner.wait_worker(fd, time.monotonic() + 2), "owner_survived")
            status = os.waitid(os.P_PIDFD, fd, os.WEXITED | os.WNOWAIT)
            check(status.si_code == os.CLD_KILLED and status.si_status == signal.SIGKILL, "owner_loss_missing")
            controls = slots[0].scope[1]
            check(owner.populated(controls[3]), "original_empty_before_recovery")
            owner.terminate(*controls[2:])
            check(owner.populated(slots[1].scope[1][3]), "sibling_not_live")
            owner.write_once(slots[1].resume[1], b"R")
            fd = children[1]
            check(owner.wait_worker(fd, time.monotonic() + 8), "sibling_timeout")
            status = os.waitid(os.P_PIDFD, fd, os.WEXITED | os.WNOWAIT)
            check(status.si_code == os.CLD_EXITED and status.si_status == 0, "sibling_failed")
        for slot in slots:
            remove_base(slot.base)

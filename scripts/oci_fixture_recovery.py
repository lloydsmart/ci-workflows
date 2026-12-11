"""One unprivileged descriptor holder for one transient execution service."""

import array
from contextlib import ExitStack
import errno
import fcntl
import os
from pathlib import Path
import re
import select
import signal
import socket
import time

import oci_fixture_formats as formats
import oci_fixture_owner as owner
import oci_fixture_qualification as qualification

check = owner.check
DIR = os.O_DIRECTORY | os.O_RDONLY
CASES = ("baseline", "canary", "main_loss", "before_release", "stop", "expiry",
         "channel_loss", "deadline", "interrupted_cleanup", "refusal")


def hold(stack, fd):
    stack.callback(os.close, fd)
    return fd


def until(seconds):
    return time.monotonic() + seconds


def receive(channel, deadline):
    remaining = deadline - time.monotonic()
    check(remaining > 0, "outer_deadline")
    channel.settimeout(remaining)
    return channel.recv(2)


def send_fds(channel, message, handles):
    rights = array.array("i", handles)
    check(channel.sendmsg([message], [(socket.SOL_SOCKET, socket.SCM_RIGHTS, rights)]) == len(message),
          "outer_channel_write")


def packet(stack, channel, deadline, count):
    remaining = deadline - time.monotonic()
    check(remaining > 0, "outer_deadline")
    channel.settimeout(remaining)
    data, ancillary, flags, _ = channel.recvmsg(32, socket.CMSG_SPACE((count + 1) * 4),
                                               socket.MSG_CMSG_CLOEXEC)
    handles = []
    for level, kind, value in ancillary:
        if (level, kind) == (socket.SOL_SOCKET, socket.SCM_RIGHTS):
            rights = array.array("i")
            rights.frombytes(value)
            handles.extend(hold(stack, fd) for fd in rights)
    check(len(ancillary) == 1 and len(handles) == count and not flags & (socket.MSG_TRUNC | socket.MSG_CTRUNC),
          "outer_packet_layout")
    return data, handles


def pid_number(fd):
    data = Path(f"/proc/self/fdinfo/{fd}").read_text()
    match = re.search(r"^Pid:\s+([1-9][0-9]*)$", data, re.M)
    check(match is not None and not owner.wait_worker(fd, time.monotonic()), "outer_pidfd_not_live")
    return int(match[1])


def validate_scope(unit, pid, main, parent, scope, kill, events):
    here = owner.membership("self")
    check(re.fullmatch(r"preflight-[0-9a-f]{32}\.service", unit)
          and re.fullmatch(r"/system\.slice/preflight-[0-9a-f]{32}\.service", here),
          "outer_service_identity")
    domain = owner.CGROUP / "system.slice" / unit
    check(pid_number(main) == pid and owner.membership(pid) == f"/system.slice/{unit}/monitor"
          and here != f"/system.slice/{unit}", "outer_service_identity")
    check((domain / "monitor/cgroup.procs").read_bytes().splitlines() == [str(pid).encode()],
          "outer_admission_owner")
    for fd, expected, mode in ((parent, domain, os.O_RDONLY), (scope, domain / "attempt", os.O_RDONLY),
                               (kill, domain / "attempt/cgroup.kill", os.O_WRONLY),
                               (events, domain / "attempt/cgroup.events", os.O_RDONLY)):
        check(os.path.samestat(os.fstat(fd), expected.lstat())
              and fcntl.fcntl(fd, fcntl.F_GETFL) & (os.O_PATH | os.O_ACCMODE) == mode,
              "outer_scope_substitution")
    check(not owner.populated(events), "outer_scope_occupied")


def require_holder(channel):
    poller = select.poll()
    poller.register(channel, select.POLLIN)
    check(not poller.poll(0), "outer_holder_lost")


def live_barrier(channel, marker, pidfd):
    # The reported kernel object remains stopped or held in the verified helper.
    # Only the canary receives permission to proceed. All waits are finite.
    send_fds(channel, marker, [pidfd])
    check(receive(channel, until(12)) == b"C" and marker == b"S", "outer_barrier_closed")


def execution(channel, domain, case, workload):
    with ExitStack() as setup:
        parent = hold(setup, owner.open_at(None, domain, DIR))
        owner.set_control(parent, "cgroup.subtree_control", b"+cpu +memory +pids")
        os.mkdir("attempt", dir_fd=parent)
        scope = hold(setup, owner.open_at(parent, "attempt", DIR))
        os.mkdir("monitor", dir_fd=scope)
        monitor = hold(setup, owner.open_at(scope, "monitor", DIR))
        kill = hold(setup, owner.open_at(scope, "cgroup.kill", os.O_WRONLY))
        events = hold(setup, owner.open_at(scope, "cgroup.events", os.O_RDONLY))
        check(not owner.populated(events), "outer_scope_occupied")
        main = hold(setup, os.pidfd_open(os.getpid()))
        witness, report = socket.socketpair(type=socket.SOCK_SEQPACKET)
        with report, witness:
            send_fds(channel, b"B", [main, kill, witness.fileno()])
            witness.close()
            decision = receive(channel, until(10))
            if case == "refusal":
                check(decision == b"" and not owner.populated(events), "outer_refusal")
                print("outer_refusal_empty=passed", flush=True)
                return 78
            check(decision == b"G", "outer_recovery_unavailable")
            # This main is the sole outside writer. Move self once, before the
            # first fork. Fencing this pidfd closes even an in-flight admission.
            owner.set_control(monitor, "cgroup.procs", b"0")
            check(owner.membership("self") == f"/system.slice/{domain.name}/attempt/monitor"
                  and owner.read_control(monitor, "cgroup.procs") == str(os.getpid()).encode()
                  and owner.populated(events), "outer_self_placement")
            setup.close()
            os.register_at_fork(after_in_child=channel.close)
            if case == "baseline":
                report.close()
            workload(domain / "attempt", report)
        channel.sendall(b"D")
        check(receive(channel, until(3)) == b"X", "outer_completion_ack")
    return 0


def retired(scope):
    # kernfs deactivates/removes the children of the original offline cgroup.
    try:
        os.stat("cgroup.events", dir_fd=scope, follow_symlinks=False)
    except FileNotFoundError:
        return True
    return False


def clean_original(parent, scope, kill, events):
    # PID 1 may trim after the last member exits, before our next pread.
    # Only positive retirement of THIS open directory can discharge that case.
    try:
        owner.terminate(kill, events)
        proof = "populated_zero"
    except OSError as error:
        if error.errno not in (errno.ENODEV, errno.ENOENT):
            raise
        proof = "original_offlined"
    retirement(parent, scope)
    return proof


def fence(main):
    if not owner.wait_worker(main, time.monotonic()):
        try:
            signal.pidfd_send_signal(main, signal.SIGKILL)
        except ProcessLookupError:
            pass
    check(owner.wait_worker(main, until(3)), "outer_admission_still_open")


def retirement(parent, scope):
    deadline = until(3)
    original = os.fstat(scope)
    while True:
        try:
            entry = os.stat("attempt", dir_fd=parent, follow_symlinks=False)
        except FileNotFoundError:
            if retired(scope):
                return
        else:
            check(os.path.samestat(entry, original), "outer_scope_substitution")
        check(time.monotonic() < deadline, "outer_not_retired")
        time.sleep(0.01)


def interrupt_primary(kill):
    # Interrupt a second holder after its actual forced write, before its proof
    # of emptiness. The surviving process owns all original descriptors.
    with ExitStack() as stack:
        r, w = qualification.pipe(stack)
        gate, release = qualification.pipe(stack)
        pid = os.fork()
        if pid == 0:
            try:
                os.close(release)
                os.close(r)
                for name in os.listdir("/proc/self/fd"):
                    fd = int(name)
                    if fd not in (kill, gate, w):
                        try:
                            os.close(fd)
                        except OSError:
                            pass
                qualification.token(gate, 1000)
                owner.write_once(kill, b"1")
                owner.write_once(w, b"R")
                time.sleep(3)
            finally:
                os._exit(125)
        fd = os.pidfd_open(pid)
        try:
            owner.write_once(release, b"R")
            qualification.token(r, 1000)
        finally:
            fence(fd)
            check(owner.reap(pid, fd) == -signal.SIGKILL, "outer_primary_disposition")


def await_event(channel, main, deadline, witness=None):
    poll = select.poll()
    for fd in (main, channel):
        poll.register(fd, select.POLLIN)
    if witness is not None:
        poll.register(witness, select.POLLIN)
    events = dict(poll.poll(owner.remaining_ms(deadline)))
    if main in events:
        return "main_exit"
    if channel.fileno() in events:
        message = receive(channel, deadline)
        check(message in (b"D", b""), "outer_protocol")
        return "done" if message else "channel_loss"
    return "witness" if witness is not None and witness.fileno() in events else "deadline"


def supervise(stack, control, channel, unit, case, pid, record, *, withdrawal=False):
    deadline = until(135 if case == "baseline" else 15)
    header, (main, kill, witness_fd) = packet(stack, channel, deadline, 3)
    check(header == b"B" and re.fullmatch(r"preflight-[0-9a-f]{32}\.service", unit), "outer_registration")
    # Bind the directory chain on our own read-only mount before admission.
    # The only writable cgroup object transferred across services is kill.
    parent = hold(stack, owner.open_at(None, owner.CGROUP / "system.slice" / unit, DIR))
    scope = hold(stack, owner.open_at(parent, "attempt", DIR))
    events = hold(stack, owner.open_at(scope, "cgroup.events", os.O_RDONLY))
    validate_scope(unit, pid, main, parent, scope, kill, events)
    witness = stack.enter_context(socket.socket(fileno=os.dup(witness_fd)))
    base = Path("/tmp") / unit
    base.mkdir(mode=0o700)
    original = hold(stack, owner.open_at(None, base, DIR))
    registry = formats.host_registry(stack)
    live = None
    try:
        channel.sendall(b"G")
        if case == "baseline":
            event = await_event(channel, main, deadline)
        else:
            event = await_event(channel, main, deadline, witness)
            check(event == "witness", "outer_workload_missing")
            marker, (live,) = packet(stack, witness, deadline, 1)
            expected = b"P" if case == "before_release" else b"S" if case == "canary" else b"E"
            path = owner.membership(pid_number(live))
            check(marker == expected and re.fullmatch(r"/system.slice/" + re.escape(unit)
                  + r"/attempt/trial-[0-9a-f]{32}", path) and owner.populated(events),
                  "outer_live_identity")
            record(case + "_live_barrier", {b"P": "verified_helper", b"S": "verified_sibling",
                                           b"E": "kernel_exec_stop"}[marker])
            control.sendall(b"L")
            permission = receive(control, deadline)
            check(permission == (b"C" if case == "canary" else b"F") or
                  (withdrawal and case == "canary" and permission == b"W"), "outer_fault_gate")
            pid_number(live)
            if case == "canary":
                witness.sendall(permission)
            if case in ("main_loss", "before_release", "interrupted_cleanup"):
                signal.pidfd_send_signal(main, signal.SIGKILL)
            if case == "deadline":
                deadline = min(deadline, until(0.6))
            # Only the internal assignment retains cancellation authority after
            # release. A vanished coordinator also withdraws that authority.
            if withdrawal and permission == b"C":
                event = await_event(channel, main, deadline, control)
                if event == "witness":
                    check(receive(control, deadline) in (b"K", b""), "cancellation_protocol")
                    try:
                        witness.sendall(b"K")
                    except BrokenPipeError:
                        pass  # The native waiter already completed.
                    event = await_event(channel, main, deadline)
            else:
                event = await_event(channel, main, deadline)
        normal = case in ("baseline", "canary")
        if normal:
            check(event == "done", "outer_completion_missing")
            channel.sendall(b"X")
            check(owner.wait_worker(main, until(3)), "outer_main_survived")
            try:
                owner.wait_empty(events)
            except OSError as error:
                # The required retirement check below resolves concurrent trim.
                if error.errno not in (errno.ENODEV, errno.ENOENT):
                    raise
        else:
            expected = {"channel_loss": "channel_loss", "deadline": "deadline"}.get(case, "main_exit")
            # Closing the last service socket in do_exit can wake us just
            # before pidfd readiness. Require the independent kernel event.
            if expected == "main_exit" and event == "channel_loss":
                check(owner.wait_worker(main, deadline), "outer_main_survived")
                event = "main_exit"
            check(event == expected, "outer_fault_mismatch")
            record(case + "_recovery_trigger", event)
            if event != "main_exit":
                pid_number(main)
            fence(main)
            # Hold real live work through the manager's terminal transition.
            control.sendall(b"T")
            check(receive(control, until(3)) == b"A", "outer_manager_evidence")
            pid_number(live)
            check(owner.populated(events), "outer_scope_already_empty")
            record(case + "_live_after_transition", "passed")
            if case == "interrupted_cleanup":
                interrupt_primary(kill)
                record("outer_primary_write_interrupted", "passed")
    finally:
        fence(main)
        began = time.monotonic_ns()
        proof = clean_original(parent, scope, kill, events)
        record(case + "_empty_proof", proof)
        record(case + "_cleanup_ms", qualification.elapsed(began))
    if live is not None:
        check(owner.wait_worker(live, until(1)), "outer_payload_survived")
    registry.verify_unchanged()
    qualification.remove_base((base, original))
    record(case + "_original_retirement", "passed")
    control.sendall(b"R")


def recovery(control, unit, case, record, *, withdrawal=False):
    with ExitStack() as stack:
        binding, (fd,) = packet(stack, control, until(10), 1)
        check(re.fullmatch(rb"[1-9][0-9]{0,9}", binding), "outer_preparation_binding")
        channel = stack.enter_context(socket.socket(fileno=os.dup(fd)))
        supervise(stack, control, channel, unit, case, int(binding), record, withdrawal=withdrawal)
    return 0

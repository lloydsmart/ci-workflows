"""Owner-dispatched, fixed OCI experiment. Run with the reviewed files and python -I."""

from contextlib import ExitStack
import json
import os
from pathlib import Path
import resource
import runpy
import select
import shutil
import socket
import stat
import subprocess
import sys
import tempfile
import time

HERE = Path(__file__).resolve()
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
import oci_fixture_candidate as candidate
import oci_fixture_formats as formats
import oci_fixture_helper as helper
import oci_fixture_observer as evidence
import oci_fixture_owner as owner
import oci_fixture_recovery as recovery
import oci_fixture_supervision as supervision
import oci_fixture_qualification as qualification

# Reuse the verified PR #13 platform helpers and its original native marker.
previous = runpy.run_path(str(HERE.with_name("isolation-runtime-feasibility.py")))
pf = previous["pf"]

NAMESPACES = {"mount": "mnt", "user": "user", "network": "net", "pid": "pid",
              "cgroup": "cgroup", "uts": "uts", "ipc": "ipc"}
CAPS = ("bounding", "effective", "permitted", "inheritable", "ambient")
SYSCALLS = ["read", "write", "close", "close_range", "lseek", "execve", "exit", "exit_group",
            "fcntl", "openat", "getdents64", "newfstatat", "fstat", "capget", "prctl",
            "rt_sigreturn", "rt_sigprocmask", "umask", "munmap", "brk"]


class Observation(Exception):
    pass


def record(key, value):
    print(f"{key}={value}", flush=True)


def require(condition):
    if not condition:
        raise Observation("mismatch")


def control(key, operation, *args, **kwargs):
    try:
        value = operation(*args, **kwargs)
    except Observation as error:
        record(key, error.args[0])
        raise
    except pf.Failed:
        record(key, "mismatch")
        raise
    except pf.Unavailable:
        record(key, "evidence_unavailable")
        raise
    except (owner.OwnerError, candidate.CandidateError, formats.FormatError, evidence.ObserverError, supervision.SupervisionError) as error:
        record(key, str(error))
        raise
    except (OSError, ValueError, KeyError, subprocess.SubprocessError):
        record(key, "evidence_unavailable")
        raise
    record(key, "passed")
    return value


def configuration(role, uid, gid):
    ancestor = role == "ancestor"
    require(role in ("ancestor", "refusal", "withheld", "workload", "supervised"))
    config = {
        "ociVersion": "1.0.2",
        "root": {"path": "rootfs", "readonly": True},
        "process": {"args": ["/gate", formats.ANCESTOR_ARG if ancestor else formats.CHILD_ARG], "cwd": "/", "env": [],
                    "terminal": False, "user": {"uid": 0, "gid": 0}, "noNewPrivileges": True,
                    "capabilities": {key: [] for key in CAPS},
                    "rlimits": [{"type": "RLIMIT_FSIZE", "hard": 65536, "soft": 65536},
                                {"type": "RLIMIT_CORE", "hard": 0, "soft": 0}]},
        "mounts": [
            {"destination": "/proc", "source": "proc", "type": "proc",
             "options": ["ro", "nosuid", "nodev", "noexec"]},
            {"destination": "/dev", "source": "tmpfs", "type": "tmpfs",
             "options": ["nosuid", "noexec", "mode=755", "size=65536"]},
            {"destination": "/formats", "source": "binfmt_misc", "type": "binfmt_misc",
             "options": ["rw" if ancestor else "ro", "nosuid", "nodev", "noexec"]}],
        "linux": {
            # crun 1.14.1 defaults to MS_PRIVATE | MS_REC before setup and
            # after pivot. Explicit OCI "private" would affect only the root.
            "namespaces": [{"type": kind} for kind in NAMESPACES],
            "uidMappings": [{"containerID": 0, "hostID": uid, "size": 1}],
            "gidMappings": [{"containerID": 0, "hostID": gid, "size": 1}],
            "maskedPaths": list(evidence.MASKED_PATHS),
            "seccomp": {"defaultAction": "SCMP_ACT_ERRNO", "defaultErrnoRet": 1,
                        "architectures": ["SCMP_ARCH_X86_64"],
                        "syscalls": [
                            {"names": SYSCALLS + ["poll"], "action": "SCMP_ACT_ALLOW"},
                            {"names": ["seccomp"], "action": "SCMP_ACT_ALLOW",
                             "args": [{"index": 0, "value": 1, "op": "SCMP_CMP_EQ"},
                                      {"index": 1, "value": 0, "op": "SCMP_CMP_EQ"}]},
                            {"names": ["sendmsg", "recvmsg", "shutdown"], "action": "SCMP_ACT_ALLOW",
                             "args": [{"index": 0, "value": 3, "op": "SCMP_CMP_EQ"}]}]}}}

    if role == "supervised":
        config["process"]["args"][1] = "/leader"
        config["mounts"].append({"destination": "/scratch", "source": "tmpfs", "type": "tmpfs",
                                 "options": ["nodev", "nosuid", "noexec", "size=32768", "nr_inodes=16"]})
        config["linux"]["seccomp"]["syscalls"][0]["names"] += ["fork", "wait4", "nanosleep"]
        config["linux"]["seccomp"]["syscalls"].append({
            "names": ["mmap"], "action": "SCMP_ACT_ALLOW",
            "args": [{"index": 2, "value": 3, "op": "SCMP_CMP_EQ"},
                     {"index": 3, "value": 34, "op": "SCMP_CMP_EQ"}]})
    return config


def held_fd(stack, path, flags, directory=None):
    fd = os.open(path, flags | os.O_CLOEXEC, dir_fd=directory)
    stack.callback(os.close, fd)
    return fd


def read_limited(stream, maximum):
    # Buffered reads continue across short kernel reads up to the limit or EOF.
    data = stream.read(maximum + 1)
    if len(data) > maximum:
        raise Observation("output_limit")
    return data


def bounded_read(fd, maximum):
    with os.fdopen(os.dup(fd), "rb") as stream:
        stream.seek(0)
        return read_limited(stream, maximum)


class Container:
    """One private bundle, output file and start decision, all owned by this worker."""

    def __init__(self, base, role, parent_ns=None, *, load=None, assignment=None):
        require((role == "supervised") == (load is not None))
        self.assignment = assignment
        self.load = load
        self.writers = None
        self.interrupted_create = False
        self.role = role
        self.bundle = base / role
        self.bundle.mkdir()
        self.root = self.bundle / "rootfs"
        self.root.mkdir()
        for entry in ("dev", "proc"):
            (self.root / entry).mkdir()
        self.parent_ns = parent_ns
        uid, gid = (os.getuid(), os.getgid()) if parent_ns is None else (0, 0)
        config = configuration(role, uid, gid)
        if assignment is None:
            formats.populate(self.root, role == "ancestor", previous["marker_elf"](), load)
        else:
            require(role == "supervised")
            assignment.configure(config)
            assignment.populate(self.root)
        (self.bundle / "config.json").write_text(json.dumps(config), encoding="ascii")
        self.state = self.bundle / "state"
        self.state.mkdir()
        self.fifo = self.state / self.role / "exec.fifo"
        self.phase = "new"
        self.pidfile = self.bundle / "init.pid"
        self.output = self.bundle / "output"
        self.output.touch(mode=0o600, exist_ok=False)

    def create(self, stack):
        require(self.phase == "new")
        self.phase = "creating"
        self.channel, guest = evidence.socket_pair()
        stack.enter_context(self.channel)
        with guest:
            self.channel.settimeout(2.5)
            self.invoke("create", guest.fileno())
        self.phase = "created"

    def invoke(self, operation, guest=None):
        switches = {"create": ["--bundle", str(self.bundle), "--pid-file", str(self.pidfile)],
                    "start": [], "state": []}
        require((guest is not None) == (operation == "create"))
        if guest is not None:
            switches["create"] += ["--preserve-fds=1"]
        command = [str(candidate.RUNTIME), "--root", str(self.state), "--cgroup-manager=disabled",
                   operation, *switches[operation], self.role]

        def prepare():
            resource.setrlimit(resource.RLIMIT_FSIZE, (1 << 20, 1 << 20))
            if self.parent_ns is not None:
                os.setns(self.parent_ns, os.CLONE_NEWUSER)
                # setns enters the disposable parent. Files and runtime still
                # resolve in the service mount namespace at their original paths.
                if os.getuid() != 0 or os.getgid() != 0:
                    raise OSError("ancestor credentials")
                os.close(self.parent_ns)
            if guest is not None:
                # close_fds runs after preexec_fn. Keep slot 3 in the pass list,
                # replacing any occupant before exec of the pinned runtime.
                os.dup2(guest, 3, inheritable=True)
                os.set_inheritable(3, True)
                if guest != 3:
                    os.close(guest)
            candidate.restrict_runtime_signals()
            if self.interrupted_create:
                supervision.trace(0, 0)  # TRACEME, before exec of the fixed create command

        passed = set() if self.parent_ns is None else {self.parent_ns}
        if guest is not None:
            passed.update((3, guest))
        record(self.role + "_" + operation + "_requested", "yes")
        with (tempfile.TemporaryFile() as report, self.output.open("ab") as output,
              tempfile.TemporaryFile() as errors, open(f"/proc/self/fd/{errors.fileno()}", "ab") as error_writer):
            piped = self.writers if operation == "create" else None
            launch = supervision.interrupt_create if self.interrupted_create else subprocess.run
            result = launch(command, cwd=self.bundle,
                                    env={"PATH": "/dev/null", "LC_ALL": "C"},
                                    stdin=subprocess.DEVNULL, stderr=piped[1] if piped else error_writer,
                                    stdout=piped[0] if piped else (output if operation == "create" else report),
                                    pass_fds=tuple(passed),
                                    preexec_fn=prepare)
            if result.returncode != 0:
                record(self.role + "_" + operation + "_returncode", str(result.returncode))
                # Only classify an exact diagnostic from the packaged command.
                # Other failures in create remain unattributed to a syscall.
                message = os.pread(errors.fileno(), 4097, 0).strip()
                known = {b"unshare (CLONE_NEWUSER): Operation not permitted": "userns_eperm",
                         b"unshare: Operation not permitted": "unshare_eperm",
                         b"clone: Operation not permitted": "clone_eperm"}
                record(self.role + "_" + operation + "_diagnostic", known.get(message, "unclassified"))
                raise Observation("command_failed")
            return bounded_read(report.fileno(), 4096)

    def bind_created(self, stack, membership, members):
        require(self.phase == "created")
        self.phase = "binding"
        state = json.loads(self.invoke("state"))
        pid = state["pid"]
        require(type(pid) is int and pid > 1 and self.pidfile.read_bytes().strip() == str(pid).encode()
                and state["status"] == "created" and state["id"] == self.role
                and state["bundle"] == str(self.bundle))
        self.pid = pid
        self.pidfd = os.pidfd_open(pid)
        stack.callback(os.close, self.pidfd)
        self.proc = held_fd(stack, f"/proc/{pid}", os.O_DIRECTORY | os.O_RDONLY)
        self.membership = membership
        self.members = members
        self.gate = held_fd(stack, self.fifo, os.O_PATH | os.O_NOFOLLOW)
        require(stat.S_ISFIFO(os.fstat(self.gate).st_mode))
        self.check_waiting()
        self.phase = "bound"

    def check_waiting(self):
        require(str(self.pid).encode() in bounded_read(self.members, 4096).splitlines())
        evidence.check_live(self.pidfd, self.proc, self.membership)
        require(self.output.stat().st_size == 0)

    def start_helper(self):
        require(self.role != "refusal" and self.phase == "bound")
        self.phase = "starting"
        self.check_waiting()
        require(os.path.samestat(os.fstat(self.gate), self.fifo.lstat()))
        # Single-ID maps, groups, capabilities and NNP are already effective
        # at create. crun applies the OCI filter after its FIFO wait.
        self.created_filters = evidence.check_credentials(self.proc, self.pid, min_filters=1)
        self.invoke("start")
        self.phase = "observing"

    def verify(self, stack, host, ancestor=None):
        require(self.phase == "observing")
        self.phase = "verifying"
        self.check_waiting()
        target = formats.ANCESTOR_ARG if self.role == "ancestor" else formats.CHILD_ARG
        if self.load is not None:
            target = "/leader"
        handles = evidence.observe(stack, self.channel, self.pid, self.proc, self.root, target,
                                   self.membership, self.pidfd, self.created_filters + 1, self.load, self.assignment)
        self.check_waiting()
        if self.role == "ancestor":
            registry = formats.ancestor_registry(stack, handles, host)
        elif self.role == "workload":
            require(ancestor is not None)
            registry = formats.child_registry(stack, handles, host, ancestor)
        elif self.load is not None:
            self.target_stat = os.fstat(handles["payload"])
            if self.load == "scratch":
                self.scratch = held_fd(stack, "scratch", formats.DIR | os.O_NOFOLLOW, handles["root"])
            registry = formats.private_registry(stack, handles, host, host, readonly=True)
        else:
            require(self.role == "withheld")
            registry = formats.private_registry(stack, handles, host, host, readonly=True)
            # Exercise a substitution using the host registry's read-only
            # directory handle. This verifier has no registration/write path.
            control("withheld_substituted_registry_rejected", reject_substitution, handles, host)
        self.check_waiting()
        self.phase = "verified"
        return registry

    def release_payload(self):
        require(self.phase == "verified" and self.role in ("ancestor", "workload", "supervised"))
        self.phase = "spent"
        self.check_waiting()
        require(self.channel.send(evidence.RELEASE) == len(evidence.RELEASE))
        self.channel.shutdown(socket.SHUT_WR)

    def wait_exit(self):
        poller = select.poll()
        poller.register(self.pidfd, select.POLLIN)
        require(poller.poll(2500))

    def marker(self, expected):
        require(self.phase == "spent")
        self.wait_exit()
        with self.output.open("rb") as out:
            actual = bounded_read(out.fileno(), 4096)
        if self.role == "workload":
            payload_controls(actual)
        require(actual == expected)


def reject_substitution(handles, host):
    with ExitStack() as attempt:
        try:
            formats.private_registry(attempt, {**handles, "formats": host.fd}, host, host, readonly=True)
        except formats.FormatError as error:
            if str(error) == "registry_handle_mismatch":
                return
            raise
    raise Observation("substituted_registry_accepted")


def payload_controls(actual):
    # Report only the recognised prefix. An interpreter marker alone cannot
    # establish that the authorised child reached its last check.
    lines = actual.splitlines(keepends=True)
    complete = True
    for index, expected in enumerate(formats.NEGATIVE.splitlines(keepends=True)):
        key = expected.split(b"=", 1)[0].strip().decode("ascii").replace("-", "_")
        if not complete or index >= len(lines):
            value = "missing"
        else:
            value = "passed" if lines[index] == expected else "mismatch"
        record("payload_" + key, value)
        complete = complete and value == "passed"
    require(complete and actual == formats.NEGATIVE)


def live_case(base, membership, members, host, refusal):
    def create(stack, role, parent=None):
        container = Container(base, role, parent)
        control(role + "_create", container.create, stack)
        control(role + "_created_identity", container.bind_created, stack, membership, members)
        control(role + "_marker_absent", container.check_waiting)
        return container

    def verify(stack, container, ancestor=None):
        control(container.role + "_trusted_helper_start", container.start_helper)
        return control(container.role + "_effective_boundary", container.verify, stack, host, ancestor)

    with ExitStack() as stack:
        if refusal:
            held = create(stack, "refusal")
            record("refusal_start", "withheld")
            trial = create(stack, "withheld")
            verify(stack, trial)
            record("withheld_payload_release", "withheld")
            trial.channel.close()
            control("withheld_channel_loss_exit", trial.wait_exit)
            control("withheld_marker_absent_after_exit", require, trial.output.stat().st_size == 0)
            control("refusal_still_held", held.check_waiting)
            return 0

        outer = create(stack, "ancestor")
        ancestor = verify(stack, outer)
        control("ancestor_control_release", outer.release_payload)
        control("ancestor_interpreter_marker", outer.marker, formats.POSITIVE)
        trial = create(stack, "workload", ancestor.namespace)
        child = verify(stack, trial, ancestor)
        control("workload_payload_release", trial.release_payload)
        control("workload_marker_and_format_controls", trial.marker, formats.NEGATIVE)
        control("final_private_registry_empty", formats.verify_empty, child.fd)
    return 0


def checked_case(domain, host, refusal):
    role = "refusal" if refusal else "workload"
    base = Path(tempfile.mkdtemp(prefix="ci-oci-", dir="/tmp"))

    def worker(membership, members):
        try:
            return live_case(base, membership, members, host, refusal)
        except (Observation, candidate.CandidateError, OSError, ValueError, KeyError,
                RuntimeError, subprocess.SubprocessError):
            return 1

    with ExitStack() as stack:
        original = held_fd(stack, base, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        result = control(role + "_supervision", owner.run_trial, domain, worker, timeout=18)
        record(role + "_original_subtree_cleanup", "passed")
        require(os.path.samestat(os.fstat(original), base.lstat()))
        try:
            check_result(role, base, result)
        finally:
            # Only the unprivileged owner walks the bundle, after emptiness and
            # identity reconciliation. An owner failure leaves it on the VM.
            shutil.rmtree(base)


def check_result(role, base, result):
    if result.status != "exited" or result.exit_code != 0:
        outcome = "timeout" if result.status == "timeout" else "incomplete"
        record(role + "_outcome", outcome)
        raise Observation(outcome)
    if role == "refusal":
        control("refusal_live_init_at_cleanup", require, result.populated_before_kill)
        control("refusal_final_marker_absent", require,
                all((base / name / "output").stat().st_size == 0 for name in ("refusal", "withheld")))


def service_identity(uid, gid):
    require(uid == gid == 61001)
    status = pf.status()
    for key, identity, observed in (("Uid", uid, os.getresuid()), ("Gid", gid, os.getresgid())):
        if observed != (identity,) * 3 or status[key].split() != [str(identity)] * 4:
            raise Observation("service_" + key.lower())
    if not set(os.getgroups()) <= {gid} or not set(status["Groups"].split()) <= {str(gid)}:
        raise Observation("service_supplementary_groups")
    require(all(int(status[key], 16) == 0 for key in ("CapEff", "CapPrm", "CapAmb", "CapInh", "CapBnd"))
            and status["NoNewPrivs"].strip() == "1")


def service_inputs(uid, private_fd=None):
    require(dict(os.environ) == {"LC_ALL": "C"} and HERE.parent == Path("/run/ci-oci-code"))
    require(all(os.path.samestat(os.fstat(fd), os.stat("/dev/null")) for fd in (0, 2))
            and stat.S_ISFIFO(os.fstat(1).st_mode))
    require(all(int(n) <= 2 or int(n) == private_fd or not os.path.exists("/proc/self/fd/" + n) for n in os.listdir("/proc/self/fd")))
    scratch = Path("/tmp").lstat()
    require(scratch.st_uid == scratch.st_gid == uid and stat.S_IMODE(scratch.st_mode) == 0o700
            and stat.S_ISDIR(scratch.st_mode))
    for name in ("systemd/private", "dbus/system_bus_socket", "docker.sock", "containerd/containerd.sock"):
        try:
            (Path("/run") / name).lstat()
        except FileNotFoundError:
            continue
        raise Observation("service_manager_channel")


def service_domain(unit, role="execution"):
    domain = owner.CGROUP / "system.slice" / unit
    if role == "execution":
        require(pf.domain(unit) == domain and domain.stat().st_uid == os.getuid())
        require({"cpu", "memory", "pids"} <= set(pf.read(domain / "cgroup.controllers").split()))
    else:
        require(owner.membership("self") == f"/system.slice/{unit}" and domain.stat().st_uid == 0
                and pf.mounted(str(owner.CGROUP), "cgroup2") and os.statvfs(domain).f_flag & os.ST_RDONLY)
    ceilings = {"cpu.max": "75000 100000", "memory.max": "201326592", "memory.swap.max": "0", "pids.max": "40"}
    require(all(pf.read(domain / key) == value for key, value in ceilings.items()))
    return domain


def baseline(domain, ready):
    deadline = time.monotonic() + 135
    with ExitStack() as stack:
        host = control("original_host_registry", formats.host_registry, stack)
        try:
            control("host_handler_exclusion", formats.exclude_fixture_handlers, host, previous["marker_elf"](), helper.helper_elf())
            ready()
            candidate.verify_candidate()
            record("fixture_candidate", "crun_" + candidate.FILES[candidate.RUNTIME][1])
            record("fixture_candidate_sha256", candidate.FILES[candidate.RUNTIME][2])
            for case in ("creator_failure", "creator_timeout"):
                ready()
                control(case + "_recovery", owner.rehearse_fault, domain, case)
            for refusal in (True, False):
                ready()
                checked_case(domain, host, refusal)
            for case in (*qualification.CASES, "coordinator_loss", "interrupted_create"):
                require(time.monotonic() + 20 < deadline)
                ready()
                control(case + "_qualification", qualification.qualify_one, Container, domain, host, record, case)
            require(time.monotonic() + 48 < deadline)
            ready()
            control("owner_loss_sibling_recovery", qualification.recovery_pair, Container, domain, host, record)
        finally:
            control("host_registry_unchanged", host.verify_unchanged)
    record("fixture_lifecycle", "passed")


def service(unit, uid, gid, role="execution", case="baseline", peer_unit=None, *, assignment=None):
    control("service_identity", service_identity, uid, gid)
    require(case in recovery.CASES and role in ("execution", "recovery") and os.getppid() == 1)
    # systemd-run --pipe conveys one private endpoint as stdin. Restore null
    # stdin before any child exists. Only the trusted main keeps this endpoint.
    with socket.socket(fileno=os.dup(0)) as channel, open("/dev/null", "rb") as null:
        os.dup2(null.fileno(), 0)
        null.close()
        require(channel.family == socket.AF_UNIX and channel.type == socket.SOCK_SEQPACKET)
        control("service_inputs", service_inputs, uid, channel.fileno())
        domain = control("delegated_service" if role == "execution" else "recovery_service", service_domain, unit, role)
        if role == "recovery":
            return control(case + "_holder", recovery.recovery, channel, peer_unit, case, record, withdrawal=assignment is not None)

        def workload(attempt, report):
            if assignment is not None:
                require(case == "canary")
                return assignment.run(Container, attempt, unit, report, private)
            if case == "baseline":
                return baseline(attempt, lambda: recovery.require_holder(private))
            # The baseline established package ownership on this same VM.
            # Rehash all admitted files and verify this service's live attachment.
            recovery.require_holder(private)
            candidate.verify_files()
            candidate.policy()
            candidate.live_attachment()
            with ExitStack() as stack:
                host = formats.host_registry(stack)
                formats.exclude_fixture_handlers(host, previous["marker_elf"](), helper.helper_elf())

                def worker(membership, members):
                    return qualification.fixed_worker(
                        Container, Path("/tmp") / unit, case, membership, members, host,
                        lambda key, value: record("outer_" + key, value),
                        outer=lambda marker, fd: recovery.live_barrier(report, marker, fd))

                recovery.require_holder(private)
                result = owner.run_trial(attempt, worker, timeout=12)
                require(case == "canary" and result.status == "exited" and result.exit_code == 0)
                host.verify_unchanged()

        with ExitStack() as setup:
            marker, (fd,) = recovery.packet(setup, channel, recovery.until(10), 1)
            require(marker == b"I")
            private = socket.socket(fileno=os.dup(fd))
        with private:
            channel.close()
            return control(case + "_execution", recovery.execution, private, domain, case, workload)


def main():
    os.umask(0o077)
    os.chdir("/")
    require(len(sys.argv) == 8 and sys.argv[1] == "--service")
    return service(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), *sys.argv[5:])


if __name__ == "__main__":
    try:
        sys.exit(main())
    except candidate.CandidateError as error:
        record("candidate_admission", str(error))
    except (Observation, owner.OwnerError, pf.Failed, pf.Unavailable, OSError, ValueError,
            RuntimeError, KeyError, subprocess.SubprocessError):
        pass
    record("fixture_lifecycle", "incomplete")
    sys.exit(1)

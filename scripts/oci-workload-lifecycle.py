"""Owner-dispatched, fixed OCI experiment. Run with the reviewed files and python -I."""

from contextlib import ExitStack
import json
import os
from pathlib import Path
import resource
import runpy
import select
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import uuid

HERE = Path(__file__).resolve()
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
import oci_fixture_candidate as candidate
import oci_fixture_formats as formats
import oci_fixture_owner as owner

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
    except (owner.OwnerError, candidate.CandidateError, formats.FormatError) as error:
        record(key, str(error))
        raise
    except (OSError, ValueError, KeyError, subprocess.SubprocessError):
        record(key, "evidence_unavailable")
        raise
    record(key, "passed")
    return value


def configuration(role, uid, gid):
    ancestor = role == "ancestor"
    require(role in ("ancestor", "refusal", "workload"))
    return {
        "ociVersion": "1.0.2",
        "root": {"path": "rootfs", "readonly": True},
        "process": {"args": ["/sample" if ancestor else "/probe"], "cwd": "/", "env": [],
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
            "rootfsPropagation": "private",
            "namespaces": [{"type": kind} for kind in NAMESPACES],
            "uidMappings": [{"containerID": 0, "hostID": uid, "size": 1}],
            "gidMappings": [{"containerID": 0, "hostID": gid, "size": 1}],
            "maskedPaths": ["/proc/sys", "/proc/sysrq-trigger", "/proc/irq", "/proc/bus",
                            "/proc/acpi", "/proc/scsi", "/proc/kcore", "/proc/keys"],
            "seccomp": {"defaultAction": "SCMP_ACT_ERRNO", "defaultErrnoRet": 1,
                        "architectures": ["SCMP_ARCH_X86_64"],
                        "syscalls": [{"names": SYSCALLS, "action": "SCMP_ACT_ALLOW"}]}}}


def held_fd(stack, path, flags, directory=None):
    fd = os.open(path, flags | os.O_CLOEXEC, dir_fd=directory)
    stack.callback(os.close, fd)
    return fd


def bounded_read(fd, maximum):
    data = os.pread(fd, maximum + 1, 0)
    require(len(data) <= maximum)
    return data


def check_mounts(proc, root):
    require(os.path.samestat(os.stat("root", dir_fd=proc), root.stat()))
    with os.fdopen(os.open("mountinfo", os.O_RDONLY, dir_fd=proc), "rb") as stream:
        rows = stream.read(65537)
    require(len(rows) <= 65536)
    mounts = {}
    for row in rows.decode("ascii").splitlines():
        location, fs = row.split(" - ")
        fields = location.split()
        where = fields[4]
        require(where not in mounts and not any(p.startswith(("shared:", "master:")) for p in fields[6:]))
        require(where in ("/", "/dev", "/proc", "/formats")
                or where.startswith(("/proc/", "/dev/")))
        require(fs.split()[0] not in ("sysfs", "cgroup", "cgroup2", "securityfs", "debugfs", "tracefs"))
        mounts[where] = (fs.split()[0], fields[5].split(","))
    require("ro" in mounts["/"][1] and mounts["/proc"][0] == "proc"
            and "ro" in mounts["/proc"][1] and mounts["/dev"][0] == "tmpfs"
            and mounts["/formats"][0] == "binfmt_misc")


def check_interfaces(proc):
    # crun may populate standard pseudo-devices in its private /dev. Check
    # their identities. There is no workload need for another device or socket.
    harmless = {"null": (1, 3), "zero": (1, 5), "full": (1, 7),
                "random": (1, 8), "urandom": (1, 9), "tty": (5, 0)}
    links = {"fd": "/proc/self/fd", "stdin": "/proc/self/fd/0",
             "stdout": "/proc/self/fd/1", "stderr": "/proc/self/fd/2",
             "ptmx": "pts/ptmx", "core": "/proc/kcore"}
    with ExitStack() as stack:
        dev = held_fd(stack, "root/dev", os.O_RDONLY | os.O_DIRECTORY, proc)
        for name in os.listdir(dev):
            info = os.stat(name, dir_fd=dev, follow_symlinks=False)
            if stat.S_ISCHR(info.st_mode):
                require(harmless.get(name) == (os.major(info.st_rdev), os.minor(info.st_rdev)))
            elif stat.S_ISLNK(info.st_mode):
                require(name in links and os.readlink(name, dir_fd=dev) == links[name])
            else:
                require(stat.S_ISDIR(info.st_mode) and name in ("pts", "shm")
                        and not os.listdir(held_fd(stack, name, os.O_DIRECTORY, dev)))
        net = held_fd(stack, "net/dev", os.O_RDONLY, proc)
        # proc seq_files can return a short read. Read through EOF here.
        with os.fdopen(os.dup(net), "rb") as interfaces:
            data = interfaces.read(4097)
        require(len(data) <= 4096 and [line.split(b":")[0].strip()
                for line in data.splitlines()[2:]] == [b"lo"])


class Container:
    """One private bundle, output file and start decision, all owned by this worker."""

    def __init__(self, base, role, parent_ns=None):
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
        formats.populate(self.root, role == "ancestor", previous["marker_elf"]())
        (self.bundle / "config.json").write_text(json.dumps(config), encoding="ascii")
        self.state = self.bundle / "state"
        self.state.mkdir()
        self.fifo = self.state / self.role / "exec.fifo"
        self.barrier = None
        self.pidfile = self.bundle / "init.pid"
        self.output = self.bundle / "output"
        self.output.touch(mode=0o600, exist_ok=False)
        self.started = False

    def invoke(self, operation):
        switches = {"create": ["--bundle", str(self.bundle), "--pid-file", str(self.pidfile)],
                    "start": [], "state": []}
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
            candidate.restrict_runtime_signals()

        record(self.role + "_" + operation + "_requested", "yes")
        with tempfile.TemporaryFile() as report, self.output.open("ab") as output, tempfile.TemporaryFile() as errors:
            result = subprocess.run(command, cwd=self.bundle,
                                    env={"PATH": "/dev/null", "LC_ALL": "C"},
                                    stdin=subprocess.DEVNULL, stderr=errors,
                                    stdout=output if operation == "create" else report,
                                    pass_fds=() if self.parent_ns is None else (self.parent_ns,),
                                    preexec_fn=prepare, check=False)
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

    def inspect(self, stack, membership):
        state = json.loads(self.invoke("state"))
        pid = state["pid"]
        require(type(pid) is int and pid > 1 and self.pidfile.read_bytes().strip() == str(pid).encode()
                and state["status"] == "created" and state["id"] == self.role
                and state["bundle"] == str(self.bundle))
        pidfd = os.pidfd_open(pid)
        stack.callback(os.close, pidfd)
        proc = held_fd(stack, f"/proc/{pid}", os.O_DIRECTORY | os.O_RDONLY)
        observer = select.poll()
        observer.register(pidfd, select.POLLIN)
        require(not observer.poll(0))
        group = held_fd(stack, "cgroup", os.O_RDONLY, proc)
        expected_group = [os.fsencode("0::" + membership)]
        require(bounded_read(group, 4096).splitlines() == expected_group)
        record(self.role + "_init_membership", "passed")
        for name in NAMESPACES.values():
            inode = os.stat("ns/" + name, dir_fd=proc)
            require(not os.path.samestat(inode, os.stat("/proc/self/ns/" + name)))
        # The observer is in the service user namespace, including when the
        # runtime created this init beneath the synthetic ancestor.
        for name, identity in (("uid_map", os.getuid()), ("gid_map", os.getgid())):
            mapping = bounded_read(held_fd(stack, name, os.O_RDONLY, proc), 4096)
            require(mapping.split() == [b"0", str(identity).encode(), b"1"])
        status = dict(row.split(":", 1) for row in bounded_read(
            held_fd(stack, "status", os.O_RDONLY, proc), 16384).decode("ascii").splitlines())
        require(status["NSpid"].split()[-1] == "1" and status["NoNewPrivs"].strip() == "1")
        require(all(int(status[key], 16) == 0 for key in ("CapEff", "CapPrm", "CapInh", "CapBnd", "CapAmb")))
        candidate.verify_runtime_image(held_fd(stack, "exe", os.O_RDONLY, proc))
        label = bounded_read(held_fd(stack, "attr/apparmor/current", os.O_RDONLY, proc), 4096)
        require(label.rstrip(b"\0\n") == b"crun (unconfined)")
        check_mounts(proc, self.root)
        check_interfaces(proc)
        # O_PATH neither releases the init nor keeps a readable FIFO endpoint.
        gate = held_fd(stack, self.fifo, os.O_PATH | os.O_NOFOLLOW)
        original = os.fstat(gate)
        require(stat.S_ISFIFO(original.st_mode))
        fds = held_fd(stack, "fd", os.O_DIRECTORY | os.O_RDONLY, proc)
        names = os.listdir(fds)
        require(len(names) <= 128 and any(os.path.samestat(original, os.stat(name, dir_fd=fds))
                                          for name in names))
        require(not observer.poll(0))
        self.barrier = observer, gate, group, expected_group
        record(self.role + "_init_holds_release_fifo", "passed")
        return proc, observer

    def release(self, observer):
        require(self.role in ("ancestor", "workload") and self.barrier is not None and not self.started)
        original, gate, group, expected = self.barrier
        require(original is observer and not observer.poll(0) and self.output.stat().st_size == 0
                and os.path.samestat(os.fstat(gate), self.fifo.lstat())
                and bounded_read(group, 4096).splitlines() == expected)
        self.started = True
        self.invoke("start")

    def marker(self, observer, expected):
        require(self.started and observer.poll(2500))
        with self.output.open("rb") as out:
            actual = bounded_read(out.fileno(), 4096)
        if self.role == "workload":
            payload_controls(actual)
        require(actual == expected)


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


def live_case(base, membership, host, refusal):
    def create(stack, container):
        role = container.role
        control(role + "_create", container.invoke, "create")
        proc, observer = control(role + "_held_init", container.inspect, stack, membership)
        control(role + "_marker_absent", require, container.output.stat().st_size == 0)
        return proc, observer

    with ExitStack() as stack:
        if refusal:
            trial = Container(base, "refusal")
            create(stack, trial)
            record("refusal_decision", "withheld")
            return 0

        outer = Container(base, "ancestor")
        proc, observer = create(stack, outer)
        ancestor = control("private_ancestor_registry", formats.ancestor_registry, stack, proc, host)
        control("ancestor_start", outer.release, observer)
        control("ancestor_interpreter_marker", outer.marker, observer, formats.POSITIVE)
        trial = Container(base, "workload", ancestor.namespace)
        proc, observer = create(stack, trial)
        child = control("private_child_registry", formats.child_registry, stack, proc, host, ancestor)
        control("workload_start", trial.release, observer)
        control("workload_marker_and_format_controls", trial.marker, observer, formats.NEGATIVE)
        control("final_private_registry_empty", formats.verify_empty, child.fd)
    return 0


def checked_case(domain, host, refusal):
    role = "refusal" if refusal else "workload"
    base = Path(tempfile.mkdtemp(prefix="ci-oci-", dir="/tmp"))

    def worker(membership):
        try:
            return live_case(base, membership, host, refusal)
        except (Observation, candidate.CandidateError, OSError, ValueError, KeyError,
                RuntimeError, subprocess.SubprocessError):
            return 1

    result = control(role + "_supervision", owner.run_trial, domain, worker, timeout=18)
    record(role + "_original_subtree_cleanup", "passed")
    # Preserve private bundle/state on the disposable runner if the owner
    # cannot establish emptiness. The read-back and removal below require it.
    try:
        check_result(role, base, result)
    finally:
        shutil.rmtree(base)


def check_result(role, base, result):
    if result.status != "exited" or result.exit_code != 0:
        outcome = "timeout" if result.status == "timeout" else "incomplete"
        record(role + "_outcome", outcome)
        raise Observation(outcome)
    if role == "refusal":
        control("refusal_live_init_at_cleanup", require, result.populated_before_kill)
        control("refusal_final_marker_absent", require,
                (base / "refusal/output").stat().st_size == 0)


def service(unit, uid, gid):
    control("service_identity", pf.identity, uid, gid)
    domain = control("delegated_service", pf.domain, unit)
    with ExitStack() as stack:
        host = control("original_host_registry", formats.host_registry, stack)
        try:
            control("host_handler_exclusion", formats.exclude_fixture_handlers, host, previous["marker_elf"]())
            candidate.verify_candidate()
            record("fixture_candidate", "crun_" + candidate.FILES[candidate.RUNTIME][1])
            record("fixture_candidate_sha256", candidate.FILES[candidate.RUNTIME][2])
            for case in ("creator_failure", "creator_timeout"):
                control(case + "_recovery", owner.rehearse_fault, domain, case)
            for refusal in (True, False):
                checked_case(domain, host, refusal)
        finally:
            control("host_registry_unchanged", host.verify_unchanged)
    record("fixture_lifecycle", "passed")


def main():
    os.umask(0o077)
    os.chdir("/")
    if len(sys.argv) == 5 and sys.argv[1] == "--service":
        service(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
        return 0
    require(len(sys.argv) == 1)
    uid, gid = os.getuid(), os.getgid()
    pf.identity(uid, gid)
    if os.uname().release == "6.6.87.2-microsoft-standard-WSL2":
        record("private_registry_kernel", "unsupported")
        return 1
    unit = "preflight-" + uuid.uuid4().hex + ".service"
    env = {"PATH": "/usr/bin", "LC_ALL": "C", "XDG_RUNTIME_DIR": f"/run/user/{uid}",
           "DBUS_SESSION_BUS_ADDRESS": f"unix:path=/run/user/{uid}/bus"}
    props = ["Type=exec", "Delegate=cpu memory pids", "DelegateSubgroup=monitor",
             "CPUQuota=75%", "MemoryMax=192M", "MemorySwapMax=0", "TasksMax=40",
             "RuntimeMaxSec=140s", "TimeoutStartSec=10s", "TimeoutStopSec=3s"]
    # Manager owns the service deadline independently of this waiting client.
    cmd = ["/usr/bin/systemd-run", "--user", "--quiet", "--wait", "--pipe", "--collect",
           "--unit=" + unit, *["--property=" + p for p in props], "/usr/bin/env", "-i",
           "/usr/bin/python3", "-I", str(HERE), "--service", unit, str(uid), str(gid)]
    signal.alarm(160)
    result = subprocess.run(cmd, env=env, stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    record("service_returncode", str(result.returncode))
    return result.returncode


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

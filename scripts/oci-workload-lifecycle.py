"""Owner-dispatched, fixed OCI experiment. Run with the reviewed files and python -I."""

from contextlib import ExitStack, contextmanager
import errno
import json
import os
from pathlib import Path
import re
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


# Only fixed stage names, outcome codes and recognised errno names reach the log.
@contextmanager
def held_observation(role, stage):
    key = role + "_init_" + stage
    try:
        yield
    except OSError as error:
        known = (errno.EACCES, errno.EPERM, errno.ENOENT, errno.ESRCH, errno.ENOTDIR,
                 errno.ELOOP, errno.EINVAL, errno.EIO, errno.ENOSYS, errno.EOPNOTSUPP)
        category = errno.errorcode[error.errno].lower() if error.errno in known else "other"
        record(key, "unavailable_" + category)
        raise Observation("evidence_unavailable") from None
    except Observation as error:
        record(key, error.args[0])
        raise
    except candidate.CandidateError:
        # verify_runtime_image reports an executable identity mismatch.
        record(key, "mismatch")
        raise Observation("mismatch") from None
    else:
        record(key, "passed")


def well_formed(condition):
    if not condition:
        raise Observation("malformed")


def kernel_record(directory, name, maximum):
    # A single pread on a proc seq_file can return only the first page.
    with os.fdopen(os.open(name, os.O_RDONLY, dir_fd=directory), "rb") as stream:
        return read_limited(stream, maximum)


def check_mapping(data, identity):
    rows = [line.split() for line in data.splitlines()]
    well_formed(rows and all(len(row) == 3 and all(n.isdigit() for n in row) for row in rows))
    require(rows == [[b"0", str(identity).encode(), b"1"]])


def check_credentials(data):
    well_formed(data.isascii())
    caps = (b"CapEff", b"CapPrm", b"CapInh", b"CapBnd", b"CapAmb")
    needed = (b"NSpid", b"NoNewPrivs", *caps)
    fields = {}
    for row in data.splitlines():
        key, separator, value = row.partition(b":")
        well_formed(key and separator)
        if key in needed:
            well_formed(key not in fields)
            fields[key] = value.strip()
    if any(key not in fields for key in needed):
        raise Observation("field_unavailable")
    pids = fields[b"NSpid"].split()
    well_formed(pids and all(n.isdigit() for n in pids) and fields[b"NoNewPrivs"] in (b"0", b"1"))
    well_formed(all(re.fullmatch(rb"[a-fA-F0-9]{1,16}", fields[key]) for key in caps))
    require(pids[-1] == b"1" and fields[b"NoNewPrivs"] == b"1"
            and all(int(fields[key], 16) == 0 for key in caps))


def check_mounts(proc):
    rows = kernel_record(proc, "mountinfo", 65536)
    well_formed(rows and rows.isascii())
    mounts = {}
    for row in rows.splitlines():
        location, separator, fs = row.partition(b" - ")
        fields, filesystem = location.split(), fs.split()
        well_formed(separator and len(fields) >= 6 and len(filesystem) == 3
                    and fields[0].isdigit() and fields[1].isdigit()
                    and re.fullmatch(rb"[0-9]+:[0-9]+", fields[2])
                    and fields[3].startswith(b"/") and fields[4].startswith(b"/"))
        where = fields[4]
        require(where not in mounts and not any(p.startswith((b"shared:", b"master:")) for p in fields[6:]))
        require(where in (b"/", b"/dev", b"/proc", b"/formats")
                or where.startswith((b"/proc/", b"/dev/")))
        require(filesystem[0] not in (b"sysfs", b"cgroup", b"cgroup2", b"securityfs", b"debugfs", b"tracefs"))
        mounts[where] = (filesystem[0], fields[5].split(b","))
    require({b"/", b"/dev", b"/proc", b"/formats"} <= mounts.keys()
            and b"ro" in mounts[b"/"][1] and mounts[b"/proc"][0] == b"proc"
            and b"ro" in mounts[b"/proc"][1] and mounts[b"/dev"][0] == b"tmpfs"
            and mounts[b"/formats"][0] == b"binfmt_misc")


def check_devices(proc):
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


def check_network(proc):
    rows = kernel_record(proc, "net/dev", 4096).splitlines()
    well_formed(len(rows) >= 2 and rows[0].split() == [b"Inter-|", b"Receive", b"|", b"Transmit"]
                and [part.split() for part in rows[1].split(b"|")] == [
                    [b"face"], b"bytes packets errs drop fifo frame compressed multicast".split(),
                    b"bytes packets errs drop fifo colls carrier compressed".split()])
    names = []
    for row in rows[2:]:
        name, separator, counters = row.rpartition(b":")
        values = counters.split()
        well_formed(name.strip() and separator and len(values) == 16 and all(n.isdigit() for n in values))
        names.append(name.strip())
    require(names == [b"lo"])


def check_fifo_reader(proc, fds, original):
    # crun closes its sync socket just after acknowledging create. Resample
    # once if an entry vanished, requiring a positive reader in the fresh list.
    try:
        inspect_descriptors(proc, fds, original)
    except FileNotFoundError:
        inspect_descriptors(proc, fds, original)


def inspect_descriptors(proc, fds, original):
    names = os.listdir(fds)
    if len(names) > 128:
        raise Observation("output_limit")
    for name in names:
        well_formed(re.fullmatch(r"[0-9]+", name))
        if os.path.samestat(original, os.stat(name, dir_fd=fds)):
            info = kernel_record(proc, "fdinfo/" + name, 4096)
            flags = [line[6:].strip() for line in info.splitlines() if line.startswith(b"flags:")]
            if not flags:
                raise Observation("field_unavailable")
            well_formed(len(flags) == 1 and re.fullmatch(rb"[0-7]{1,12}", flags[0]))
            mode = int(flags[0], 8)
            if (mode & (os.O_ACCMODE | os.O_PATH)) == os.O_RDONLY:
                require(os.path.samestat(original, os.stat(name, dir_fd=fds)))
                return
    raise Observation("mismatch")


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
        self.barrier = None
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
            with held_observation(self.role, "namespace_" + name):
                inode = os.stat("ns/" + name, dir_fd=proc)
                require(not os.path.samestat(inode, os.stat("/proc/self/ns/" + name)))
        # Kernel ID maps are relative to the observing service user namespace.
        for name, identity in (("uid_map", os.getuid()), ("gid_map", os.getgid())):
            with held_observation(self.role, name):
                check_mapping(kernel_record(proc, name, 4096), identity)
        with held_observation(self.role, "credentials"):
            check_credentials(kernel_record(proc, "status", 16384))
        with held_observation(self.role, "runtime_image"):
            candidate.verify_runtime_image(held_fd(stack, "exe", os.O_RDONLY, proc))
        with held_observation(self.role, "apparmor_label"):
            raw = kernel_record(proc, "attr/apparmor/current", 4096)
            label = raw.removesuffix(b"\0").removesuffix(b"\n")
            well_formed(label and b"\0" not in label and b"\n" not in label)
            require(label == b"crun (unconfined)")
        with held_observation(self.role, "root"):
            require(os.path.samestat(os.stat("root", dir_fd=proc), self.root.stat()))
        with held_observation(self.role, "mounts"):
            check_mounts(proc)
        with held_observation(self.role, "devices"):
            check_devices(proc)
        with held_observation(self.role, "network"):
            check_network(proc)
        with held_observation(self.role, "fifo_identity"):
            # O_PATH neither releases the init nor keeps a readable FIFO endpoint.
            gate = held_fd(stack, self.fifo, os.O_PATH | os.O_NOFOLLOW)
            original = os.fstat(gate)
            require(stat.S_ISFIFO(original.st_mode))
        with held_observation(self.role, "descriptors"):
            fds = held_fd(stack, "fd", os.O_DIRECTORY | os.O_RDONLY, proc)
            check_fifo_reader(proc, fds, original)
        with held_observation(self.role, "liveness"):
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

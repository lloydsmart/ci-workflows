"""Inspect the two reviewed runc packages and rehearse cleanup of an empty cgroup."""

from contextlib import ExitStack
import fcntl
import hashlib
import itertools
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import tempfile
from struct import pack
import types
import uuid


HERE = Path(__file__).resolve()
BASE = HERE.with_name("isolation-preflight.py")
BASE_SHA256 = "48fa228355dd7eadd4eebca458aec1da6cc859ad76c15a480856e0b4d5160cdf"
# Consume the exact reviewed source, including when restarted by the user manager.
try:
    with BASE.open("rb") as stream:
        source = stream.read(32769)
except OSError:
    sys.exit("preflight_source=unavailable")
if len(source) > 32768 or hashlib.sha256(source).hexdigest() != BASE_SHA256:
    sys.exit("preflight_source=failed")
pf = types.ModuleType("preflight")
pf.__file__ = str(BASE)
exec(compile(source, str(BASE), "exec"), pf.__dict__)

RUNTIMES = {
    "/usr/sbin/runc": ("runc", "1.3.4-0ubuntu1~24.04.1",
                       "bdce4d45b2dd217491db8a98c8484b161e225ce49c15ebc1ba42077fb7c07d50"),
    "/usr/bin/runc": ("containerd.io", "2.4.2-4~ubuntu.24.04~noble",
                      "9c1d6487f5139f4d71113e3a3eef1a4c881d7714b39ee47ed22bff9aba856b4d"),
}
PROFILE = Path("/etc/apparmor.d/runc")
PROFILE_SHA256 = "e97400404d8b8e85ce3e458558105ec218276efab10b355c7a6086a90ad0b4c6"
MARKER_SHA256 = "4f8a7b9e74145e495033496b8cde989db9de3d4144dc6ec9e93380a418013f59"
REGISTRY = Path("/proc/sys/fs/binfmt_misc")
ERRORS = (pf.Unavailable, pf.Failed, OSError, ValueError, KeyError)


def bounded_bytes(path, limit):
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    pf.require(len(data) <= limit)
    return data


def reviewed_runtime(report):
    # Preserve the path selection used in the previous job. Never relocate a binary.
    for name, expected in RUNTIMES.items():
        if os.path.lexists(name):
            break
    else:
        raise pf.Unavailable
    path = Path(name)
    pf.require(path.resolve(strict=True) == path and path.is_file())
    pf.require(not any(os.access(p, os.W_OK) for p in (path, *path.parents)))
    owner, sep, member = pf.command("/usr/bin/dpkg-query", "-S", name).partition(": ")
    pf.require(sep and member == name and re.fullmatch("[a-z0-9.+-]+", owner))
    version = pf.command("/usr/bin/dpkg-query", "-W", "-f=${Version}", owner)
    pf.require(0 < path.stat().st_size <= 64 * 1024 * 1024)
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    if report:
        print("runc_path=" + name)
        pf.field("runc_package", owner)
        pf.field("runc_version", version)
        pf.field("runc_sha256", digest)
    pf.require((owner, version, digest) == expected)
    return path


def shipped_profile():
    owner = pf.command("/usr/bin/dpkg-query", "-S", str(PROFILE))
    pf.require(owner == "apparmor: " + str(PROFILE))
    version = pf.command("/usr/bin/dpkg-query", "-W", "-f=${Version}", "apparmor")
    pf.field("apparmor_package_version", version)
    digest = hashlib.sha256(bounded_bytes(PROFILE, 65536)).hexdigest()
    pf.field("runc_profile_sha256", digest)
    pf.require(digest == PROFILE_SHA256)
    print("shipped_attachment=/usr/sbin/runc")
    for directory in ("local", "disable", "force-complain"):
        try:
            (PROFILE.parent / directory / "runc").lstat()
            state = "present"
        except FileNotFoundError:
            state = "absent"
        print(f"profile_{directory}={state}")


def loaded_profile():
    try:
        profiles = pf.read("/sys/kernel/security/apparmor/profiles", 262144).splitlines()
        return "listed" if any(line.startswith("runc (") for line in profiles) else "not_listed"
    except ERRORS:
        return "unavailable"


def registry_snapshot():
    if not pf.mounted(str(REGISTRY), "binfmt_misc"):
        raise pf.Unavailable
    with os.scandir(REGISTRY) as entries:
        names = sorted(entry.name for entry in itertools.islice(entries, 67))
    pf.require(len(names) <= 66 and "status" in names and "register" in names)
    state = bounded_bytes(REGISTRY / "status", 64)
    pf.require(state.strip() in (b"enabled", b"disabled"))
    handlers = {name: bounded_bytes(REGISTRY / name, 4096)
                for name in names if name not in ("register", "status")}
    for body in handlers.values():
        pf.require(body.split(b"\n", 1)[0] in (b"enabled", b"disabled"))
    directory = REGISTRY.stat()
    return directory.st_dev, directory.st_ino, state, handlers


def snapshot():
    try:
        return registry_snapshot()
    except ERRORS:
        return None


def live_label(path):
    """Observe the initial AppArmor attachment of an already verified runc."""
    expected = os.stat(path)
    read_fd, write_fd = os.pipe()
    with os.fdopen(read_fd, "rb", buffering=0) as reader, os.fdopen(write_fd, "wb", buffering=0) as writer:
        capacity = fcntl.fcntl(write_fd, fcntl.F_GETPIPE_SZ)
        pf.require(4096 <= capacity <= 1024 * 1024)
        marker = b"." * capacity
        pf.require(writer.write(marker) == capacity)
        child = subprocess.Popen([path, "--version"], cwd="/", env={"LC_ALL": "C"},
                                 stdin=subprocess.DEVNULL, stdout=writer, stderr=subprocess.DEVNULL,
                                 preexec_fn=pf.child_bounds)
        writer.close()
        pidfd = None
        try:
            # The parent keeps this direct child unreaped until the observation.
            # A full private pipe holds its normal version report across sampling.
            pidfd = os.pidfd_open(child.pid)
            proc = Path("/proc") / str(child.pid)
            pf.require(os.path.samestat(expected, (proc / "exe").stat()))
            try:
                label = pf.read(proc / "attr/apparmor/current", 4096).rstrip("\0")
            except OSError:
                label = None
            try:
                module = pf.read("/sys/module/apparmor/parameters/enabled", 4)
            except (FileNotFoundError, PermissionError):
                module = None
            pf.require(module in (None, "Y", "N"))
            pf.require(reader.read(capacity) == marker)
            pf.require(child.wait(timeout=3) == 0)
            os.set_blocking(read_fd, False)
            report = reader.read(4097)
            pf.require(report and len(report) <= 4096 and reader.read(1) == b"")
            lines = report.splitlines()
            pf.require(lines[0] in (b"runc version 1.3.4-0ubuntu1~24.04.1", b"runc version 1.5.3")
                       and b"libseccomp: 2.5.5" in lines)
        except subprocess.TimeoutExpired:
            raise pf.Failed from None
        finally:
            reader.close()
            if pidfd is not None:
                try:
                    if child.poll() is None:
                        signal.pidfd_send_signal(pidfd, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                finally:
                    os.close(pidfd)
            try:
                child.wait(timeout=3)
            except subprocess.TimeoutExpired:
                raise pf.Failed from None
    if module == "N":
        return "disabled"
    if label is None:
        return "unavailable"
    pf.require(bool(label))
    return {"unconfined": "unconfined", "runc (unconfined)": "runc_unconfined",
            "runc (enforce)": "runc_enforce"}.get(label, "other")


LABELS = {"disabled", "unconfined", "runc_unconfined", "runc_enforce",
          "other", "unavailable", "failed"}


def sample_label(path):
    try:
        return live_label(path)
    except (pf.Unavailable, OSError):
        return "unavailable"
    except (pf.Failed, ValueError):
        return "failed"


def marker_elf():
    """Original x86-64 Linux write/exit fixture. All program bytes originate here."""
    token = b"ci-runtime-marker\n"
    # write(1, token, len). On return, exit 0 for a complete write and 1 otherwise.
    after_address = b"\xba" + pack("<I", len(token))   # mov edx, token length
    after_address += bytes.fromhex("0f05 39d0 7502 31ff")  # syscall; cmp eax,edx; jne +2; xor edi,edi
    after_address += bytes.fromhex("b83c000000 0f05")  # mov eax, SYS_exit; syscall
    code = bytes.fromhex("b801000000 bf01000000")  # mov eax, SYS_write; mov edi,1
    code += bytes.fromhex("488d35") + pack("<i", len(after_address))  # lea rsi,[rip+token]
    code += after_address + token

    base = 0x400000
    offset = 64 + 2 * 56  # ELF64 header and two program headers
    ident = b"\x7fELF\x02\x01\x01" + bytes(9)  # ELF64, little-endian, System V
    header = pack("<16sHHIQQQIHHHHHH", ident, 2, 62, 1, base + offset, 64, 0, 0,
                  64, 56, 2, 0, 0, 0)
    size = offset + len(code)
    load = pack("<IIQQQQQQ", 1, 5, 0, base, base, size, size, 4096)  # PT_LOAD, R-X
    stack = pack("<IIQQQQQQ", 0x6474e551, 6, 0, 0, 0, 0, 0, 16)  # PT_GNU_STACK, RW-
    return header + load + stack + code


def prepare_bundle(cgroup_path):
    """Prepare and discard OCI data only. The caller holds the unique empty scope."""
    location = Path(cgroup_path)
    pf.require(location.anchor == "/" and str(location) == cgroup_path and ".." not in location.parts
               and not location.is_relative_to("/sys/fs/cgroup") and len(location.parts) >= 4
               and re.fullmatch(r"preflight-[0-9a-f]{32}\.service", location.parts[-3])
               and re.fullmatch(r"empty-[0-9a-f]{32}", location.parts[-2])
               and location.name == "workload")
    uid, gid = os.getuid(), os.getgid()
    pf.require(uid != 0 and gid != 0)
    caps = ("bounding", "effective", "permitted", "ambient", "inheritable")
    namespace_types = ("user", "mount", "pid", "network", "ipc", "uts", "cgroup")
    config = {
        "ociVersion": "1.2.1",
        "root": {"path": "rootfs", "readonly": True},
        "process": {"args": ["/marker"], "cwd": "/", "env": [], "terminal": False,
                    "user": {"uid": 0, "gid": 0}, "noNewPrivileges": True,
                    "capabilities": {key: [] for key in caps}},
        "mounts": [{"destination": dest, "source": kind, "type": kind,
                    "options": ["ro", "nosuid", "nodev", "noexec"]}
                   for dest, kind in (("/proc", "proc"), ("/formats", "binfmt_misc"))],
        "linux": {"cgroupsPath": cgroup_path, "rootfsPropagation": "private",
                  "namespaces": [{"type": kind} for kind in namespace_types],
                  "uidMappings": [{"containerID": 0, "hostID": uid, "size": 1}],
                  "gidMappings": [{"containerID": 0, "hostID": gid, "size": 1}]},
    }
    with tempfile.TemporaryDirectory(prefix="ci-runtime-bundle-", dir="/tmp") as private:
        root = Path(private) / "rootfs"
        root.mkdir()
        (root / "proc").mkdir()
        (root / "formats").mkdir()
        marker = root / "marker"
        marker.write_bytes(marker_elf())
        marker.chmod(0o500)
        digest = hashlib.sha256(marker.read_bytes()).hexdigest()
        pf.require(digest == MARKER_SHA256)
        manifest = Path(private) / "config.json"
        manifest.write_text(json.dumps(config, sort_keys=True) + "\n", encoding="ascii")
        pf.require(json.loads(manifest.read_bytes()) == config)
    pf.field("service_marker_sha256", digest)


def empty_scope(unit):
    def require_empty(events):
        data = os.pread(events, 4097, 0)
        pf.require(len(data) <= 4096)
        values = [line for line in data.splitlines() if line.startswith(b"populated ")]
        pf.require(values == [b"populated 0"])

    with ExitStack() as handles:
        def hold(name, flags, parent=None):
            fd = os.open(name, flags | os.O_CLOEXEC | os.O_NOFOLLOW, dir_fd=parent)
            handles.callback(os.close, fd)
            return fd

        # This fresh delegated service has one trusted writer and no workload.
        directory = os.O_DIRECTORY | os.O_RDONLY
        domain = pf.domain(unit)
        parent = hold(domain, directory)
        name = "empty-" + os.urandom(16).hex()
        os.mkdir(name, 0o700, dir_fd=parent)
        original = os.stat(name, dir_fd=parent, follow_symlinks=False)
        pf.require(original.st_uid == os.geteuid() and original.st_dev == os.fstat(parent).st_dev)
        try:
            leaf = hold(name, directory, parent)
            pf.require(os.path.samestat(original, os.fstat(leaf)))
            events = hold("cgroup.events", os.O_RDONLY, leaf)
            kill = hold("cgroup.kill", os.O_WRONLY, leaf)
            require_empty(events)
            workload = (domain / name / "workload").relative_to("/sys/fs/cgroup")
            pf.observed("service_bundle", prepare_bundle, "/" + str(workload))
            pf.require(os.write(kill, b"1") == 1)
            require_empty(events)
        finally:
            pf.require(os.path.samestat(original, os.stat(name, dir_fd=parent, follow_symlinks=False)))
            os.rmdir(name, dir_fd=parent)

        # Check the parent entry and the former control through the still-held leaf.
        for base, entry in ((parent, name), (leaf, "cgroup.events")):
            try:
                os.stat(entry, dir_fd=base, follow_symlinks=False)
            except FileNotFoundError:
                continue
            raise pf.Failed


def service(unit, uid, gid):
    pf.identity(uid, gid)
    print("service_identity=passed")
    try:
        path = reviewed_runtime(report=False)
    except ERRORS:
        print("service_runtime_identity=unavailable")
        print("service_runc_label=untested")
    else:
        print("service_runtime_identity=passed")
        print("service_runc_label=" + sample_label(path))
    pf.observed("service_empty_scope", empty_scope, unit)


def delegated(uid, gid):
    unit = "preflight-" + uuid.uuid4().hex + ".service"
    fields = {
        "service_identity": {"passed"},
        "service_runtime_identity": {"passed", "unavailable"},
        "service_runc_label": LABELS | {"untested"},
        "service_marker_sha256": {MARKER_SHA256},
        "service_bundle": {"passed", "failed", "unavailable"},
        "service_empty_scope": {"passed", "unavailable", "failed"},
    }
    output = pf.command("/usr/bin/systemd-run", "--user", "--quiet", "--pipe", "--wait",
                        "--collect", "--unit=" + unit, "-p", "Type=exec",
                        "-p", "Delegate=cpu memory pids", "-p", "DelegateSubgroup=monitor",
                        "-p", "RuntimeMaxSec=15s", "-p", "TimeoutStopSec=2s",
                        "/usr/bin/env", "-i", "/usr/bin/python3", "-I", str(HERE),
                        "--service", unit, str(uid), str(gid), manager=True)
    records = {}
    for line in output.splitlines():
        key, _, value = line.partition("=")
        pf.require(key in fields and key not in records and value in fields[key])
        records[key] = value
    required = fields.keys() - {"service_marker_sha256", "service_bundle"}
    pf.require(required <= records.keys())
    if records["service_empty_scope"] == "passed":
        pf.require("service_bundle" in records)
    pf.require(("service_marker_sha256" in records) == (records.get("service_bundle") == "passed"))
    records.setdefault("service_bundle", "untested")
    for key, value in records.items():
        print(f"{key}={value}")


def main():
    uid, gid = os.getuid(), os.getgid()
    if not pf.observed("ordinary_identity", pf.identity, uid, gid):
        return 1
    if not pf.observed("platform", pf.platform):
        return 1
    before = snapshot()
    try:
        pf.observed("caller_security", pf.security_context)
        profile_known = pf.observed("shipped_profile", shipped_profile)
        print("loaded_runc_profile=" + loaded_profile())
        if before is not None:
            print("host_registry=" + before[2].decode("ascii").strip())
            enabled = sum(body.startswith(b"enabled\n") for body in before[3].values())
            print("host_enabled_handlers=" + str(enabled))
        else:
            print("host_registry=unavailable")
        try:
            path = reviewed_runtime(report=True)
        except ERRORS:
            print("caller_runtime_identity=unavailable")
            print("caller_runc_label=untested")
        else:
            print("caller_runtime_identity=passed")
            if profile_known:
                match = "matched" if str(path) == "/usr/sbin/runc" else "path_mismatch"
                print("packaged_attachment=" + match)
            print("caller_runc_label=" + sample_label(path))
        if pf.observed("user_manager", pf.manager_version) and before is not None:
            pf.observed("service_report", delegated, uid, gid)
        else:
            print("service_report=untested")
    finally:
        after = snapshot()
        if before is None or after is None:
            same = "unavailable"
        else:
            same = "passed" if before == after else "failed"
        print("host_registry_unchanged=" + same, flush=True)
    print("runc_userns=untested")
    print("private_format_boundary=untested")
    print("live_cleanup_owner=absent_from_probe")
    print("oci_create=untested")
    print("pre_exec_barrier=untested")
    print("oci_start=untested")
    print("runtime_feasibility=incomplete")
    return 2 if same == "failed" else 1


if __name__ == "__main__":
    os.chdir("/")
    signal.alarm(55)
    try:
        if len(sys.argv) == 5 and sys.argv[1] == "--service":
            service(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
        elif len(sys.argv) == 1:
            sys.exit(main())
        else:
            sys.exit(2)
    except ERRORS:
        sys.exit("runtime_probe_error=failed")

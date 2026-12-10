"""Phase 3C.2a. Run with distro Python in isolated mode from a reviewed revision."""

import hashlib
import itertools
import os
from pathlib import Path
import re
import resource
import signal
import subprocess
import sys
import tempfile
import uuid


PROBE = Path(__file__).resolve()


class Unavailable(Exception):
    pass


class Failed(Exception):
    pass


def require(condition):
    if not condition:
        raise Failed


def read(path, limit=65536):
    with open(path, "rb") as stream:
        data = stream.read(limit + 1)
    require(len(data) <= limit)
    return data.decode("ascii").strip()


def child_bounds():
    signal.alarm(20)
    resource.setrlimit(resource.RLIMIT_FSIZE, (65536, 65536))


def command(*args, manager=False):
    env = {"PATH": "/usr/sbin:/usr/bin", "LC_ALL": "C"}
    if manager:
        # Only the existing local user bus. Do not forward an arbitrary bus address.
        env["XDG_RUNTIME_DIR"] = f"/run/user/{os.getuid()}"
        env["DBUS_SESSION_BUS_ADDRESS"] = "unix:path=" + env["XDG_RUNTIME_DIR"] + "/bus"
    with tempfile.TemporaryFile() as out:
        child = subprocess.Popen(args, cwd="/", env=env, stdin=subprocess.DEVNULL,
                                 stdout=out, stderr=subprocess.DEVNULL, preexec_fn=child_bounds)
        status = child.wait()
        out.seek(0)
        data = out.read(65536)
    require(status == 0 and len(data) < 65536)
    return data.decode("ascii").strip()


def observed(name, probe, *args):
    try:
        probe(*args)
        outcome = "passed"
    except (Unavailable, FileNotFoundError, PermissionError):
        outcome = "unavailable"
    except (Failed, OSError, ValueError, KeyError):
        outcome = "failed"
    print(f"{name}={outcome}", flush=True)
    return outcome == "passed"


def field(name, value):
    require(re.fullmatch(r"[a-zA-Z0-9_.+~:-]{1,100}", value))
    print(f"{name}={value}", flush=True)


def status():
    return dict(line.split(":", 1) for line in read("/proc/self/status").splitlines())


def identity(uid, gid):
    s = status()
    require(os.getresuid() == (uid,) * 3 and os.getresgid() == (gid,) * 3
            and uid != 0 and gid != 0 and int(s["CapEff"], 16) == 0)


def platform():
    release = dict(line.split("=", 1) for line in read("/etc/os-release").splitlines()
                   if "=" in line)
    field("distribution", release["ID"].strip('"'))
    field("release", release["VERSION_ID"].strip('"'))
    field("kernel", os.uname().release)
    field("architecture", os.uname().machine)
    require(os.uname().sysname == "Linux" and os.uname().machine == "x86_64")


def security_context():
    current = status()
    for key in ("CapEff", "NoNewPrivs", "Seccomp"):
        field(key, current[key].strip())
    for name, path, pattern in (
        ("apparmor_module", "/sys/module/apparmor/parameters/enabled", "[YN]"),
        ("apparmor_userns_restriction", "/proc/sys/kernel/apparmor_restrict_unprivileged_userns", "[01]"),
        ("unprivileged_userns_clone", "/proc/sys/kernel/unprivileged_userns_clone", "[01]"),
        ("userns_max", "/proc/sys/user/max_user_namespaces", "[0-9]+"),
    ):
        try:
            value = read(path)
            require(re.fullmatch(pattern, value))
            field(name, value)
        except (FileNotFoundError, PermissionError):
            field(name, "unavailable")
    try:
        label = read("/proc/self/attr/current")
        field("lsm_label", "unconfined" if label.rstrip("\0") == "unconfined" else "other")
    except OSError:
        field("lsm_label", "unavailable")


def seccomp():
    require("errno" in read("/proc/sys/kernel/seccomp/actions_avail").split())


def mounted(target, kind):
    return any(line.split()[4] == target and line.split(" - ")[1].split()[0] == kind
               for line in read("/proc/self/mountinfo", 262144).splitlines())


def binfmt():
    directory = Path("/proc/sys/fs/binfmt_misc")
    if not mounted(str(directory), "binfmt_misc"):
        raise Unavailable
    state = read(directory / "status")
    require(state in ("enabled", "disabled"))
    field("binfmt_registry", state)
    if state == "enabled":
        with os.scandir(directory) as entries:
            handlers = [e for e in itertools.islice(entries, 35)
                        if e.name not in ("register", "status")]
        require(len(handlers) <= 32)
        enabled = 0
        for entry in handlers:
            state = read(entry.path, 4096).split("\n", 1)[0]
            require(state in ("enabled", "disabled"))
            enabled += state == "enabled"
        field("binfmt_enabled_handlers", str(enabled))
        require(enabled == 0)


def namespaced(kind):
    flag = {"user": [], "mnt": ["--mount", "--propagation", "private"],
            "pid": ["--pid", "--fork"], "net": ["--net"]}[kind]
    previous = os.stat("/proc/self/ns/" + kind).st_ino
    code = """import os
import sys

kind, previous = sys.argv[1:]
changed = os.stat("/proc/self/ns/" + kind).st_ino != int(previous)
pid_ok = kind != "pid" or os.getpid() == 1
sys.exit(0 if os.geteuid() == 0 and changed and pid_ok else 1)
"""
    command("/usr/bin/unshare", "--user", "--map-root-user", *flag,
            "/usr/bin/python3", "-I", "-c", code, kind, str(previous))


def package_file(label, path):
    path = Path(path).resolve(strict=True)
    # The Ubuntu package database is local inventory; reject locally writable
    # executable/library paths before using the host runtime for inspection.
    require(not any(os.access(p, os.W_OK) for p in (path, *path.parents)))
    owner = command("/usr/bin/dpkg-query", "-S", str(path)).partition(": ")[0]
    require(re.fullmatch(r"[a-z0-9][a-z0-9.+:-]*", owner))
    version = command("/usr/bin/dpkg-query", "-W", "-f=${Version}", owner)
    require(path.is_file() and 0 < path.stat().st_size <= 64 * 1024 * 1024)
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    field(label + "_file", path.name)
    field(label + "_package", owner)
    field(label + "_version", version)
    field(label + "_sha256", digest)


def runtime():
    path = next((p for p in ("/usr/sbin/runc", "/usr/bin/runc")
                 if os.path.isfile(p)), None)
    if not path:
        raise Unavailable
    package_file("runc", path)
    linked_files(path)
    lines = command(path, "--version").splitlines()
    for name, prefix in (("runc_release", "runc version "), ("runc_libseccomp", "libseccomp: ")):
        matches = [s[len(prefix):] for s in lines if s.startswith(prefix)]
        require(len(matches) == 1)
        if name == "runc_libseccomp":
            require(re.fullmatch(r"[0-9]+(?:\.[0-9]+)+", matches[0]))
        field(name, matches[0])


def linked_files(path):
    headers = command("/usr/bin/readelf", "-lWd", path)
    loader = "/lib64/ld-linux-x86-64.so.2"
    if " INTERP " not in headers:
        require("(NEEDED)" not in headers)
        field("runc_linkage", "static")
        return
    require("[Requesting program interpreter: " + loader + "]" in headers)
    field("runc_linkage", "dynamic")
    package_file("loader", loader)
    deps = command(loader, "--list", path).splitlines()
    require(0 < len(deps) <= 16)
    for idx, dep in enumerate(deps):
        dep = dep.strip()
        if dep.startswith(("linux-vdso.so.1 (", loader + " ")):
            continue
        match = re.fullmatch(r"[\w.+-]+ => (/(?:usr/)?lib/[\w./+-]+) \(0x[0-9a-f]+\)", dep)
        require(match)
        package_file(f"library{idx}", match[1])


NAMESPACES = ("user", "mnt", "pid", "net")
LIMITS = {"cpu.max": "10000 100000", "memory.max": "33554432",
          "memory.swap.max": "0", "pids.max": "8"}
SERVICE = ("service_identity", *("service_" + n for n in NAMESPACES),
           "delegated_domain", "controller_cpu", "controller_memory", "controller_pids",
           "empty_leaf", *LIMITS,
           "kill_open", "events_empty", "remove_leaf")


def domain(unit):
    require(re.fullmatch(r"preflight-[0-9a-f]{32}\.service", unit))
    require(mounted("/sys/fs/cgroup", "cgroup2"))
    rows = [line[3:] for line in read("/proc/self/cgroup").splitlines() if line.startswith("0::/")]
    require(len(rows) == 1)
    parts = Path(rows[0]).parts
    require(parts[0] == "/" and ".." not in parts and parts[-2:] == (unit, "monitor"))
    parent = Path("/sys/fs/cgroup", *parts[1:-1])
    require(str(os.getpid()) in read(parent / "monitor/cgroup.procs").splitlines())
    require(read(parent / "cgroup.type") == "domain" and not read(parent / "cgroup.procs"))
    return parent


def write_control(path, value):
    fd = os.open(path, os.O_WRONLY | os.O_CLOEXEC)
    try:
        require(os.write(fd, value.encode("ascii")) == len(value))
    finally:
        os.close(fd)


def controller(parent, name):
    if name not in read(parent / "cgroup.controllers").split():
        raise Unavailable
    write_control(parent / "cgroup.subtree_control", "+" + name)
    require(name in read(parent / "cgroup.subtree_control").split())


def limit(leaf, key):
    write_control(leaf / key, LIMITS[key])
    require(read(leaf / key) == LIMITS[key])


def events(leaf):
    require("populated 0" in read(leaf / "cgroup.events").splitlines())


def kill_open(leaf):
    os.close(os.open(leaf / "cgroup.kill", os.O_WRONLY | os.O_CLOEXEC))


def service(unit, uid, gid):
    if not observed("service_identity", identity, uid, gid):
        return
    for ns in NAMESPACES:
        observed("service_" + ns, namespaced, ns)
    try:
        parent = domain(unit)
    except (Failed, ValueError, OSError):
        print("delegated_domain=failed")
        return
    print("delegated_domain=passed")
    for name in ("cpu", "memory", "pids"):
        observed("controller_" + name, controller, parent, name)
    leaf = parent / "empty"
    if observed("empty_leaf", leaf.mkdir):
        try:
            for key in LIMITS:
                observed(key, limit, leaf, key)
            observed("kill_open", kill_open, leaf)
            observed("events_empty", events, leaf)
        finally:
            observed("remove_leaf", leaf.rmdir)


def delegated(uid, gid):
    unit = "preflight-" + uuid.uuid4().hex + ".service"
    # The service gets only this reviewed program and the expected identity.
    output = command("/usr/bin/systemd-run", "--user", "--quiet", "--pipe", "--wait",
                     "--collect", "--unit=" + unit, "-p", "Type=exec",
                     "-p", "Delegate=cpu memory pids", "-p", "DelegateSubgroup=monitor",
                     "-p", "RuntimeMaxSec=15s", "-p", "TimeoutStopSec=2s",
                     "/usr/bin/env", "-i", "/usr/bin/python3", "-I", str(PROBE),
                     "--service", unit, str(uid), str(gid), manager=True)
    results = {}
    for line in output.splitlines():
        key, _, value = line.partition("=")
        require(key in SERVICE and key not in results and value in ("passed", "failed", "unavailable"))
        results[key] = value
    require("service_identity" in results)
    return results


def manager_version():
    version = command("/usr/bin/systemctl", "--user", "show", "--property=Version", "--value",
                      manager=True)
    field("manager_version", version.split(" ")[0])


def main():
    os.chdir("/")
    uid, gid = os.getuid(), os.getgid()
    field("uid", str(uid))
    field("gid", str(gid))
    ordinary = observed("ordinary_identity", identity, uid, gid)
    checks = [ordinary, observed("platform", platform), observed("caller_security", security_context),
              observed("seccomp_errno", seccomp), observed("binfmt_clear", binfmt),
              observed("runtime_inventory", runtime)]
    for tool in ("systemd-run", "unshare"):
        checks.append(observed(tool, package_file, tool, "/usr/bin/" + tool))
    for tool in ("newuidmap", "newgidmap"):
        observed(tool, package_file, tool, "/usr/bin/" + tool)
    for ns in NAMESPACES:
        if ordinary:
            checks.append(observed("caller_" + ns, namespaced, ns))
        else:
            print("caller_" + ns + "=untested")
    manager = False
    results = {}
    if ordinary:
        manager = observed("user_manager", manager_version)
    else:
        print("user_manager=untested")
    if manager:
        checks.append(observed("transient_service", lambda: results.update(delegated(uid, gid))))
    else:
        print("transient_service=untested")
    for key in SERVICE:
        print(f"{key}={results.get(key, 'untested')}")
    passed = all(checks) and all(results.get(k) == "passed" for k in SERVICE)
    print("prerequisite_screen=" + ("passed" if passed else "incomplete"))
    return 0 if passed else 1


if __name__ == "__main__":
    signal.alarm(55)
    try:
        if len(sys.argv) == 5 and sys.argv[1] == "--service":
            service(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
        elif len(sys.argv) == 1:
            sys.exit(main())
        else:
            sys.exit(2)
    except (OSError, ValueError, Failed, IndexError):
        sys.exit("probe_error=failed")

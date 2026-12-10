"""Privileged single-use preparation for the owner-dispatched disposable VM."""

import grp
import os
from pathlib import Path
import pwd
import stat
import subprocess
import sys
import time
import uuid


ROOT = Path("/var/lib/ci-oci-fixture")
ACCOUNT = "ci-oci-fixture"
IDENTITY = 61001
ENV = {"LC_ALL": "C", "PATH": "/usr/sbin:/usr/bin"}
SYSUSERS = b"u ci-oci-fixture 61001 - /nonexistent /usr/sbin/nologin\n"


class Refused(Exception):
    """Fixed preparation or teardown diagnostic."""


def require(ok, code):
    if not ok:
        raise Refused(code)


def identity_idle():
    # A numeric credential can outlive its NSS record. Inspect only kernel
    # credential fields. No PID read here is used to target a process.
    identity = str(IDENTITY).encode()
    for proc in Path("/proc").iterdir():
        if not proc.name.isdecimal():
            continue
        try:
            fields = dict(line.split(b":", 1) for line in (proc / "status").read_bytes().splitlines())
        except (FileNotFoundError, ProcessLookupError):
            continue
        require(all(identity not in fields[key].split() for key in (b"Uid", b"Gid", b"Groups")),
                "identity_in_use")


def fresh_account():
    for lookup, key in ((pwd.getpwnam, ACCOUNT), (grp.getgrnam, ACCOUNT),
                        (pwd.getpwuid, IDENTITY), (grp.getgrgid, IDENTITY)):
        try:
            lookup(key)
        except KeyError:
            continue
        raise Refused("identity_collision")
    require(all(p.pw_gid != IDENTITY for p in pwd.getpwall()), "primary_group_collision")
    require(not os.path.lexists("/nonexistent"), "home_collision")
    identity_idle()


def verify_account():
    user = pwd.getpwnam(ACCOUNT)
    group = grp.getgrnam(ACCOUNT)
    require(user.pw_uid == user.pw_gid == group.gr_gid == IDENTITY
            and user.pw_dir == "/nonexistent" and user.pw_shell == "/usr/sbin/nologin"
            and pwd.getpwuid(IDENTITY) == user and grp.getgrgid(IDENTITY) == group,
            "account_identity")
    require(not group.gr_mem and set(os.getgrouplist(ACCOUNT, IDENTITY)) == {IDENTITY}
            and all(p.pw_name == ACCOUNT for p in pwd.getpwall() if p.pw_gid == IDENTITY),
            "account_groups")


def prepare_account():
    fresh_account()
    subprocess.run(["/usr/bin/systemd-sysusers", "-"], input=SYSUSERS, cwd="/", env=ENV,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    verify_account()
    # Listing another user's privileges can succeed while reporting an empty policy.
    # An error, ambiguous listing or any grant must never admit the account.
    policy = subprocess.run(["/usr/bin/sudo", "-n", "-l", "-U", ACCOUNT], cwd="/", env=ENV,
                            stdin=subprocess.DEVNULL, capture_output=True)
    host = os.uname().nodename.split(".")[0]
    denial = f"User {ACCOUNT} is not allowed to run sudo on {host}.\n".encode()
    require(policy.returncode in (0, 1) and policy.stdout == denial and not policy.stderr, "sudo_policy")


def unit_command(unit):
    code = "/run/ci-oci-code"
    properties = (
        "Type=exec", "Slice=system.slice", "User=" + ACCOUNT, "Group=" + ACCOUNT,
        "SupplementaryGroups=", "NoNewPrivileges=yes", "CapabilityBoundingSet=", "AmbientCapabilities=",
        "Delegate=cpu memory pids", "DelegateSubgroup=monitor", "KillMode=control-group",
        "CPUQuota=75%", "MemoryMax=192M", "MemorySwapMax=0", "TasksMax=40",
        "RuntimeMaxSec=140s", "TimeoutStartSec=10s", "TimeoutStopSec=3s",
        "ProtectHome=yes", "ProtectSystem=strict", "PrivateNetwork=yes",
        "TemporaryFileSystem=/run:ro /var/tmp:ro",
        f"BindReadOnlyPaths={ROOT}/code:{code}", f"BindPaths={ROOT}/work:/tmp",
        "ReadWritePaths=/tmp /sys/fs/cgroup/system.slice/" + unit,
        "UMask=0077",
    )
    return ["/usr/bin/systemd-run", "--system", "--quiet", "--wait", "--pipe", "--collect",
            "--unit=" + unit, *["--property=" + p for p in properties],
            "/usr/bin/env", "-i", "LC_ALL=C", "/usr/bin/python3", "-ISB",
            code + "/oci-workload-lifecycle.py", "--service", unit, str(IDENTITY), str(IDENTITY)]


def run_service(unit):
    command = unit_command(unit)
    # Inherit only the write end of the workflow's diagnostic pipe. The system
    # manager owns the deadline if the waiting client or preparation process dies.
    client = subprocess.Popen(command, cwd="/", env=ENV, stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    code = client.wait(timeout=160)
    print("service_returncode=" + str(code), flush=True)
    require(code == 0, "service_incomplete")


def scope_absent(scope):
    try:
        scope.lstat()
    except FileNotFoundError:
        return True
    return False


def experiment():
    prepare_account()
    unit = "preflight-" + uuid.uuid4().hex + ".service"
    scope = Path("/sys/fs/cgroup/system.slice") / unit
    require(scope_absent(scope), "unit_collision")
    # The root-private parent is never delegated. Hold the original empty work
    # directory; all later privileged operations on it address only this entry.
    work = ROOT / "work"
    work.mkdir(mode=0o700)
    fd = os.open(work, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC)
    try:
        os.fchown(fd, IDENTITY, IDENTITY)
        original = os.fstat(fd)
        require(original.st_uid == original.st_gid == IDENTITY and stat.S_IMODE(original.st_mode) == 0o700,
                "scratch_identity")
        print("dedicated_account=passed", flush=True)
        run_service(unit)
        # A zero service exit includes all descriptor-bound trial cleanups.
        # Refuse uncertainty about collection, account or the original directory.
        until = time.monotonic() + 3
        while not scope_absent(scope):
            require(time.monotonic() < until, "service_scope_retained")
            time.sleep(0.05)
        verify_account()
        identity_idle()
        require(os.path.samestat(original, work.lstat()), "scratch_replaced")
        work.rmdir()  # Only succeeds for the original empty directory. Never descend as root.
    finally:
        os.close(fd)
    print("preparation_teardown=passed", flush=True)


if __name__ == "__main__":
    try:
        require(os.getresuid() == (0, 0, 0) and Path(__file__) == ROOT / "oci_fixture_prepare.py"
                and sys.flags.isolated and sys.flags.no_site and os.getcwd() == "/", "preparation_context")
        experiment()
    except Refused as error:
        sys.exit("preparation=" + str(error))
    except (KeyError, OSError, ValueError, subprocess.SubprocessError):
        sys.exit("preparation=incomplete")

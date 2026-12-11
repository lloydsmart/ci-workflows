"""Privileged single-use preparation for the owner-dispatched disposable VM."""

import array
from contextlib import ExitStack
import grp
import os
from pathlib import Path
import pwd
import re
import socket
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


def runtime(role, case):
    if role == "recovery":
        return 155 if case == "baseline" else 30
    if case == "expiry":
        return 8
    return 140 if case == "baseline" else 22


def unit_command(unit, role="execution", case="baseline", peer="-", entry="oci-workload-lifecycle.py"):
    require(entry in ("oci-workload-lifecycle.py", "oci_internal_service.py"), "service_entry")
    code = "/run/ci-oci-code"
    if role == "execution":
        scope_access = ("Delegate=cpu memory pids", "DelegateSubgroup=monitor",
                        "ReadWritePaths=/tmp /sys/fs/cgroup/system.slice/" + unit)
    else:
        scope_access = ("Delegate=no", "ProtectControlGroups=yes", "ReadWritePaths=/tmp")
    properties = (
        "Type=exec", "Slice=system.slice", "User=" + ACCOUNT, "Group=" + ACCOUNT,
        "SupplementaryGroups=", "NoNewPrivileges=yes", "CapabilityBoundingSet=", "AmbientCapabilities=",
        *scope_access, "KillMode=process",
        "ExitType=main", "Restart=no", "OOMPolicy=continue", "NotifyAccess=none",
        "CPUQuota=75%", "MemoryMax=192M", "MemorySwapMax=0", "TasksMax=40",
        f"RuntimeMaxSec={runtime(role, case)}s", "TimeoutStartSec=10s", "TimeoutStopSec=3s",
        "ProtectHome=yes", "ProtectSystem=strict", "PrivateNetwork=yes",
        "TemporaryFileSystem=/run:ro /var/tmp:ro",
        f"BindReadOnlyPaths={ROOT}/code:{code}", f"BindPaths={ROOT}/work:/tmp",
        "UMask=0077",
    )
    return ["/usr/bin/systemd-run", "--system", "--quiet", "--wait", "--pipe", "--collect",
            "--unit=" + unit, *["--property=" + p for p in properties],
            "/usr/bin/env", "-i", "LC_ALL=C", "/usr/bin/python3", "-ISB",
            code + "/" + entry, "--service", unit, str(IDENTITY), str(IDENTITY), role, case, peer]


POLICY = {"Type": "exec", "ExitType": "main", "KillMode": "process", "Restart": "no",
          "OOMPolicy": "continue", "CollectMode": "inactive-or-failed", "NotifyAccess": "none",
          "RemainAfterExit": "no", "SendSIGHUP": "no", "SendSIGKILL": "yes", "KillSignal": "15",
          "ManagedOOMMemoryPressure": "auto", "FinalKillSignal": "9", "NRestarts": "0", "ControlPID": "0", "WatchdogUSec": "0",
          "ExecStartPre": "", "ExecStartPost": "", "ExecStop": "", "ExecStopPost": "", "ExecReload": ""}


def properties(unit, names):
    result = subprocess.run(["/usr/bin/systemctl", "--system", "show", "--all",
                             "--property=" + ",".join(names), "--", unit], cwd="/", env=ENV,
                            stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                            stdout=subprocess.PIPE, timeout=2)
    require(len(result.stdout) <= 4096, "manager_reply")
    if result.returncode != 0:
        return {}
    return dict(line.split("=", 1) for line in result.stdout.decode("ascii").splitlines())


def running_policy(unit, role, case):
    seconds = runtime(role, case)
    duration = f"{seconds // 60}min {seconds % 60}s" if seconds >= 60 else f"{seconds}s"
    expected = {**POLICY, "Id": unit, "RuntimeMaxUSec": duration, "ActiveState": "active",
                "SubState": "running", "ControlGroup": "/system.slice/" + unit}
    expected["Delegate"] = "yes" if role == "execution" else "no"
    if role == "recovery":
        expected["ProtectControlGroups"] = "yes"
    deadline = time.monotonic() + 5
    while True:
        state = properties(unit, [*expected, "MainPID", "InvocationID"])
        if state.get("SubState") == "running":
            break
        require(time.monotonic() < deadline, "manager_start_deadline")
        time.sleep(0.025)
    # v255 emits no row for an empty Exec command array, even with --all.
    require(all(state.get(k, "" if k.startswith("Exec") else None) == v for k, v in expected.items())
            and re.fullmatch("[1-9][0-9]{0,9}", state["MainPID"])
            and re.fullmatch("[0-9a-f]{32}", state["InvocationID"]), "manager_policy")
    return state


def receive(channel, expected, deadline):
    remaining = deadline - time.monotonic()
    require(remaining > 0, "preparation_deadline")
    channel.settimeout(remaining)
    require(channel.recv(2) == expected, "recovery_protocol")


def fresh_unit():
    name = "preflight-" + uuid.uuid4().hex + ".service"
    require(scope_absent(Path("/sys/fs/cgroup/system.slice") / name), "unit_collision")
    return name


class Attempt:
    """The privileged client holds only a fixed fault script and unit observations."""

    def __init__(self, stack, unit, case, *, entry="oci-workload-lifecycle.py", output=None):
        self.case = case
        self.unit = unit
        self.units = [unit]
        self.deadline = time.monotonic() + (160 if case == "baseline" else 40)
        self.clients = []
        def pair():
            return tuple(stack.enter_context(s) for s in socket.socketpair(type=socket.SOCK_SEQPACKET))

        self.execution, peer = pair()
        def launch(name, endpoint, role):
            command = unit_command(name, role, case, unit, entry)
            client = subprocess.Popen(command, cwd="/", env=ENV, stdin=endpoint, stdout=output, stderr=subprocess.DEVNULL)
            self.clients.append(client)
            return running_policy(name, role, case)

        bootstrap, service_end = pair()
        self.state = launch(unit, service_end, "execution")
        service_end.close()
        require(bootstrap.sendmsg([b"I"], [(socket.SOL_SOCKET, socket.SCM_RIGHTS,
                                           array.array("i", [self.execution.fileno()]))]) == 1,
                "execution_binding")
        bootstrap.close()
        if case != "channel_loss":
            self.execution.close()
        if case == "refusal":
            # recv discards ancillary rights. Preparation never uses a cgroup
            # handle. With no recovery process, EOF must refuse the first fork.
            receive(peer, b"B", self.deadline)
            peer.close()
            return
        self.control, service_end = pair()
        holder = fresh_unit()
        self.units.append(holder)
        recovery = launch(holder, service_end, "recovery")
        self.recovery_id = recovery["InvocationID"]
        require(self.state["InvocationID"] != self.recovery_id, "service_lifetimes")
        service_end.close()
        binding = self.state["MainPID"].encode("ascii")
        require(self.control.sendmsg([binding], [(socket.SOL_SOCKET, socket.SCM_RIGHTS,
                                                array.array("i", [peer.fileno()]))]) == len(binding),
                "recovery_binding")
        peer.close()
        print(f"{case}_manager_policy=process_main_no_restart_oom_continue", flush=True)

    def live(self):
        receive(self.control, b"L", self.deadline)

    def fault(self):
        # This is the only explicit stop. Its name was generated here, and
        # the same active invocation is still held at the verified barrier.
        require(running_policy(self.unit, "execution", self.case) == self.state, "execution_changed")
        self.control.sendall(b"F")
        if self.case == "stop":
            subprocess.run(["/usr/bin/systemctl", "--system", "stop", self.unit], cwd="/", env=ENV,
                           stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                           check=True, timeout=4)
        elif self.case == "channel_loss":
            self.execution.shutdown(socket.SHUT_RDWR)
        receive(self.control, b"T", self.deadline)
        result = {"stop": "success", "expiry": "timeout"}.get(self.case, "signal")
        sig = "15" if self.case in ("stop", "expiry") else "9"
        expected = {"InvocationID": self.state["InvocationID"], "Result": result,
                    "ExecMainCode": "2", "ExecMainStatus": sig, "NRestarts": "0",
                    "ActiveState": "inactive" if result == "success" else "failed"}
        # Main pidfd readability may precede PID 1's SIGCHLD dispatch.
        until = min(self.deadline, time.monotonic() + 2)
        while properties(self.unit, expected) != expected:
            require(time.monotonic() < until, "manager_transition")
            time.sleep(0.02)
        print(f"{self.case}_manager_result={result} signal={sig}", flush=True)
        self.control.sendall(b"A")

    def finish(self):
        if self.case != "refusal":
            receive(self.control, b"R", self.deadline)
        codes = [client.wait(timeout=max(0, self.deadline - time.monotonic())) for client in self.clients]
        if self.case == "refusal":
            require(codes == [78], "refusal_disposition")
        else:
            success = self.case in ("baseline", "canary", "stop")
            require(codes[1] == 0 and (codes[0] == 0) == success, "service_incomplete")
        for unit in self.units:
            until = min(self.deadline, time.monotonic() + 3)
            while not scope_absent(Path("/sys/fs/cgroup/system.slice") / unit):
                require(time.monotonic() < until, "service_scope_retained")
                time.sleep(0.02)
        print(f"{self.case}_service_evidence=passed", flush=True)


def check_oom_ancestors():
    # oomd selects leaves or memory.oom.group subtrees. A zero-swap
    # service cannot meet its swap-usage threshold. Exclude pressure
    # selection from either ancestor and a grouped system.slice.
    for name in ("-.slice", "system.slice"):
        require(properties(name, ("Id", "ManagedOOMMemoryPressure"))
                == {"Id": name, "ManagedOOMMemoryPressure": "auto"}, "ancestor_oom_pressure")
    require(Path("/sys/fs/cgroup/system.slice/memory.oom.group").read_bytes() == b"0\n",
            "ancestor_oom_group")


def run_service(unit):
    # Each attempt has independent units and channels. Only the canary and
    # main-loss fault overlap. A lost client cannot extend a holder's deadline.
    check_oom_ancestors()
    with ExitStack() as stack:
        Attempt(stack, unit, "baseline").finish()
    with ExitStack() as stack:
        Attempt(stack, fresh_unit(), "refusal").finish()
    with ExitStack() as stack:
        sibling = Attempt(stack, fresh_unit(), "canary")
        lost = Attempt(stack, fresh_unit(), "main_loss")
        sibling.live()
        lost.live()
        lost.fault()
        lost.finish()
        sibling.control.sendall(b"C")
        sibling.finish()
    for case in ("before_release", "stop", "expiry", "channel_loss", "deadline", "interrupted_cleanup"):
        with ExitStack() as stack:
            attempt = Attempt(stack, fresh_unit(), case)
            attempt.live()
            attempt.fault()
            attempt.finish()


def scope_absent(scope):
    try:
        scope.lstat()
    except FileNotFoundError:
        return True
    return False


def experiment(run=None, *, existing=False):
    if existing:
        verify_account()
        identity_idle()
    else:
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
        (run_service if run is None else run)(unit)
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

"""Unprivileged Linux boundary for the single reviewed synthetic assignment."""

from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import runpy
import select
import stat
import sys
import time

BASE = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE))
import oci_fixture_candidate as candidate
import oci_fixture_formats as formats
import oci_fixture_helper as helper
import oci_fixture_observer as observer
import oci_fixture_owner as owner
import oci_fixture_recovery as recovery
import oci_fixture_supervision as supervision
import oci_shfmt as shfmt

PROBE = "e0a9071c772f52eeda8c7d25ff63a74ab635143c021d8c86ba942fff796ac9b5"
SOURCE = b"unit\n"
check = supervision.check


class Assignment:
    """The privileged client can stage exactly these two synthetic byte strings."""

    def __init__(self):
        self.tool = (BASE / "selected-tool").read_bytes()
        self.source = (BASE / "selected-input").read_bytes()
        self.formatter = len(self.tool) == shfmt.SIZE
        if self.formatter:
            check(hashlib.sha256(self.tool).hexdigest() == shfmt.DIGEST
                  and self.source in shfmt.CASES, "assignment_files")
            self.parents = (("inputs", shfmt.NAME),)
            self.operand = "inputs/" + shfmt.NAME
            self.helper = shfmt.gate()
            self.digest = shfmt.DIGEST
        else:
            check(len(self.tool) == 310 and hashlib.sha256(self.tool).hexdigest() == PROBE
                  and self.source == SOURCE, "assignment_files")
            self.parents = (("inputs", "docs"), ("docs", "sample.md"))
            self.operand = "inputs/docs/sample.md"
            self.helper = helper.helper_elf()
            self.digest = PROBE

    def configure(self, config):
        if self.formatter:
            shfmt.configure(config, shfmt.CASES[self.source])

    def populate(self, root):
        for path in ("formats", "scratch", "inputs"):
            (root / path).mkdir(mode=0o700)
        if not self.formatter:
            (root / "inputs/docs").mkdir(mode=0o700)
        for name, data, mode in (("gate", self.helper, 0o500), ("leader", self.tool, 0o500),
                                 (self.operand, self.source, 0o644)):
            with (root / name).open("xb") as out:
                out.write(data)
                os.fchmod(out.fileno(), mode)

    def verify(self, rootfd, root, handles):
        with ExitStack() as stack:
            parent = rootfd
            for name, only in self.parents:
                parent = formats.keep(stack, os.open(name, formats.DIR | os.O_NOFOLLOW, dir_fd=parent))
                check(os.listdir(parent) == [only] and formats.mount_id(parent) == formats.mount_id(rootfd),
                      "input_inventory")
            fd = formats.keep(stack, os.open(self.parents[-1][1], formats.READ | os.O_NONBLOCK, dir_fd=parent))
            original = os.fstat(fd)
            check(stat.S_ISREG(original.st_mode) and stat.S_IMODE(original.st_mode) == 0o644
                  and original.st_nlink == 1 and original.st_size == len(self.source)
                  and os.path.samestat(original, (root / self.operand).lstat())
                  and os.pread(fd, len(self.source) + 1, 0) == self.source
                  and formats.mount_id(fd) == formats.mount_id(rootfd), "input_binding")
        observer.verified_file(rootfd, "leader", self.digest, root, handles["payload"], len(self.tool))
        check(all(stat.S_IMODE(os.fstat(handles[key]).st_mode) == 0o500 for key in ("payload", "exe")),
              "runtime_modes")

    def run(self, container, domain, unit, witness, holder):
        recovery.require_holder(holder)
        candidate.verify_files()
        candidate.policy()
        candidate.live_attachment()
        with ExitStack() as stack:
            host = formats.host_registry(stack)
            helper_bytes = self.helper
            with candidate.RUNTIME.open("rb") as exe:
                header = exe.read(256)
            formats.exclude_host_match(host.records, {b"/usr/bin/crun": header, b"/dev/fd/0": header,
                                       b"/proc/self/fd/0": header, b"/gate": helper_bytes,
                                       b"/leader": self.tool, b"/proc/self/fd/13": self.tool})
            def worker(membership, members):
                return self.observe(container, Path("/tmp") / unit, membership, members, host, witness)
            recovery.require_holder(holder)
            trial = owner.run_trial(domain, worker, timeout=12)
            check(trial.status == "exited" and trial.exit_code == 0 and not trial.populated_before_kill,
                  "trial_cleanup")
            host.verify_unchanged()

    def observe(self, container, base, membership, members, host, witness):
        supervision.adopt()
        trial = container(base, "supervised", load="internal", assignment=self)
        with ExitStack() as stack:
            readers = []
            with ExitStack() as writers:
                trial.writers = []
                for _ in range(2):
                    r, w = os.pipe2(os.O_CLOEXEC)
                    readers.append(formats.keep(stack, r))
                    trial.writers.append(formats.keep(writers, w))
                try:
                    trial.create(stack)
                except Exception:
                    print("internal_setup_failed", flush=True)
                    raise
            trial.writers = None
            try:
                trial.bind_created(stack, membership, members)
                trial.start_helper()
                registry = trial.verify(stack, host)
            except Exception:
                print("internal_setup_failed", flush=True)
                raise
            capture = supervision.Capture(readers, (512, 256, 512) if self.formatter else (1, 1, 2))
            def occupants():
                data = os.pread(members, 4097, 0)
                check(len(data) <= 4096, "member_record_limit")
                return set(map(int, data.splitlines()))
            original = {os.getpid(), trial.pid}
            capture.drain(0)
            check(occupants() == original and capture.observed == [0, 0] and len(capture.open) == 2,
                  "output_origin")
            # The mounted-root verifier retained the payload and helper and
            # checked source bytes and modes. Bind those observations before
            # letting the coordinator select a final plan.
            print("observed", hashlib.sha256(self.tool).hexdigest(), hashlib.sha256(self.helper).hexdigest(),
                  hashlib.sha256(self.source).hexdigest(),
                  *([shfmt.CASES[self.source]] if self.formatter else []), flush=True)
            recovery.send_fds(witness, b"S", [trial.pidfd])
            decision = recovery.receive(witness, recovery.until(3))
            if decision == b"W":
                trial.channel.close()
                trial.wait_exit()
                status = os.waitid(os.P_PIDFD, trial.pidfd, os.WEXITED)
                check((status.si_code, status.si_status) == (os.CLD_EXITED, 1), "withdrawal_status")
                capture.drain(100)
                check(not capture.open and capture.observed == [0, 0], "withdrawal_output")
                print("native withdrawn - - -", flush=True)
            else:
                check(decision == b"C", "assignment_not_selected")
                # Read the original leaf (bound by the cgroup.procs handle).
                # An event delta prevents a plausible exit/output after exhaustion
                # from being credited as a completed formatting check.
                def counters():
                    records = [os.pread(fd, 4097, 0) for fd in event_fds]
                    for data, required in zip(records, ({b"max", b"oom", b"oom_kill"}, {b"max"})):
                        check(0 < len(data) <= 4096 and data.endswith(b"\n"), "event_record")
                        rows = [line.split() for line in data.splitlines()]
                        check(all(len(row) == 2 and row[1].isdigit() for row in rows)
                              and required <= {row[0] for row in rows}, "event_record")
                    return records
                event_fds = []
                if self.formatter:
                    leaf = formats.keep(stack, os.open(owner.CGROUP / membership.lstrip("/"), formats.DIR))
                    check(os.path.samestat(os.stat("cgroup.procs", dir_fd=leaf), os.fstat(members)), "event_leaf")
                    event_fds = [formats.keep(stack, owner.open_at(leaf, key, os.O_RDONLY))
                                 for key in ("memory.events", "pids.events")]
                before = counters()
                supervision.arm(trial.pid, trial.pidfd)
                trial.release_payload()
                streams = []
                def consume(_status, out, err):
                    streams.extend((out.hex() or "-", err.hex() or "-"))
                def interrupted():
                    if not select.select([witness], [], [], 0)[0]:
                        return False
                    check(witness.recv(2) in (b"K", b""), "cancellation_packet")
                    return True
                def verify_exec(pidfd):
                    pid = observer.live_pid(pidfd)
                    with ExitStack() as held:
                        proc = formats.keep(held, os.open(f"/proc/{pid}", formats.DIR | os.O_NOFOLLOW))
                        observer.check_live(pidfd, proc, membership)
                        argv = ["/leader", "-ln=" + shfmt.CASES[self.source], "-i=0", "--", self.operand]
                        check(observer.kernel_record(proc, "cmdline", 256) == os.fsencode("\0".join(argv) + "\0")
                              and observer.kernel_record(proc, "environ", 128) == b"GOMAXPROCS=1\0", "formatter_exec")
                result = supervision.collect(trial.pid, trial.pidfd, trial.target_stat, capture,
                                             time.monotonic() + 4, runtime=2, consume=consume, interrupted=interrupted,
                                             at_exec=verify_exec if self.formatter else None,
                                             descendants=lambda leader: occupants() - original - {leader})
                cause = result.cause
                if self.formatter and before != counters():
                    cause = "resource_limit"
                    streams.clear()
                print("native", cause, result.native if result.native is not None else "-",
                      *(streams or ["-", "-"]), flush=True)
            check(occupants() == {os.getpid()}, "payload_members_remain")
            formats.verify_empty(registry.fd)
        return 0


if __name__ == "__main__":
    os.umask(0o077)
    os.chdir("/")
    try:
        check(BASE == Path("/run/ci-oci-code") and sys.flags.isolated and sys.flags.no_site
              and len(sys.argv) == 8 and sys.argv[1] == "--service" and sys.argv[6] == "canary",
              "internal_service_identity")
        service = runpy.run_path(str(BASE / "oci-workload-lifecycle.py"))["service"]
        sys.exit(service(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), *sys.argv[5:], assignment=Assignment()))
    except Exception:
        sys.exit(1)

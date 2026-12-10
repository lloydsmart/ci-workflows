"""Ordinary-user tests of the outer-service protocol. No system manager or OCI launch."""

from contextlib import ExitStack
import errno
import os
from pathlib import Path
import re
import socket
import sys
import tempfile
import time
import unittest
from unittest.mock import Mock, patch
import uuid

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import oci_fixture_prepare as prep
import oci_fixture_recovery as recovery

owner = recovery.owner


class Recovery(unittest.TestCase):
    def setUp(self):
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        self.unit = "preflight-" + uuid.uuid4().hex + ".service"
        self.other = "preflight-" + "0" * 32 + ".service"
        cg = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.domain = cg / "system.slice" / self.unit
        self.scope = self.domain / "attempt"
        self.scope.mkdir(parents=True)
        (self.domain / "monitor").mkdir()
        (self.scope / "cgroup.kill").touch()
        (self.scope / "cgroup.events").write_text("populated 0\n")
        self.stack.enter_context(patch.object(owner, "CGROUP", cg))
        self.parent = self.open(self.domain, recovery.DIR)
        self.directory = self.open(self.scope, recovery.DIR)
        self.kill = self.open(self.scope / "cgroup.kill", os.O_WRONLY)
        self.events = self.open(self.scope / "cgroup.events", os.O_RDONLY)

    def open(self, path, flags):
        return recovery.hold(self.stack, os.open(path, flags))

    def pair(self):
        return tuple(self.stack.enter_context(s) for s in socket.socketpair(type=socket.SOCK_SEQPACKET))

    def child(self, fn):
        pid = os.fork()
        if pid == 0:
            try:
                fn()
            finally:
                os._exit(121)
        fd = os.pidfd_open(pid)
        def finish():
            try:
                recovery.fence(fd)
            finally:
                owner.reap(pid, fd)
        self.stack.callback(finish)
        return pid, fd

    def test_only_original_controls_and_separate_live_service_pass_binding(self):
        pid, main = self.child(lambda: time.sleep(6))
        (self.domain / "monitor/cgroup.procs").write_text(str(pid))
        membership = {pid: f"/system.slice/{self.unit}/monitor", "self": f"/system.slice/{self.other}"}
        handles = [main, self.parent, self.directory, self.kill, self.events]
        with patch.object(owner, "membership", side_effect=membership.__getitem__):
            recovery.validate_scope(self.unit, pid, *handles)
            for i, fd in ((0, self.directory), (1, self.directory), (2, self.parent),
                          (3, self.events), (4, self.kill), (3, self.open(self.scope / "cgroup.kill", os.O_RDONLY))):
                wrong = handles.copy()
                wrong[i] = fd
                with self.subTest(index=i), self.assertRaises(owner.OwnerError):
                    recovery.validate_scope(self.unit, pid, *wrong)
            membership["self"] = membership[pid]
            with self.assertRaisesRegex(owner.OwnerError, "outer_service_identity"):
                recovery.validate_scope(self.unit, pid, *handles)
            membership["self"] = f"/system.slice/{self.other}"
            (self.scope / "cgroup.events").write_text("populated 1\n")
            with self.assertRaisesRegex(owner.OwnerError, "outer_scope_occupied"):
                recovery.validate_scope(self.unit, pid, *handles)

    def test_surplus_rights_are_closed_and_valid_rights_are_private_duplicates(self):
        a, b = self.pair()
        for count in (1, 2, 8):
            recovery.send_fds(a, b"B", [self.events] * count)
            before = set(os.listdir("/proc/self/fd"))
            with ExitStack() as stack:
                if count == 1:
                    marker, (fd,) = recovery.packet(stack, b, recovery.until(1), 1)
                    self.assertEqual(marker, b"B")
                    self.assertFalse(os.get_inheritable(fd))
                    self.assertTrue(os.path.samestat(os.fstat(fd), os.fstat(self.events)))
                else:
                    with self.assertRaisesRegex(owner.OwnerError, "outer_packet_layout"):
                        recovery.packet(stack, b, recovery.until(1), 1)
            self.assertEqual(before, set(os.listdir("/proc/self/fd")))

    def test_lost_holder_prevents_next_trial(self):
        a, b = self.pair()
        recovery.require_holder(a)
        b.close()
        with self.assertRaisesRegex(owner.OwnerError, "outer_holder_lost"):
            recovery.require_holder(a)

    def test_denied_admission_never_migrates_or_runs_work(self):
        # Kernfs normally supplies the empty controls when mkdir succeeds.
        model = self.domain / "empty"
        model.mkdir()
        def create(name, mode=0o777, *, dir_fd):
            mkdir(name, mode, dir_fd=dir_fd)
            if name == "attempt":
                (model / name / "cgroup.events").write_text("populated 0\n")
                (model / name / "cgroup.kill").touch()
        mkdir = os.mkdir
        a, b = self.pair()
        b.shutdown(socket.SHUT_WR)
        work = Mock()
        with patch.object(os, "mkdir", side_effect=create), patch.object(owner, "set_control") as write:
            self.assertEqual(recovery.execution(a, model, "refusal", work), 78)
        self.assertEqual([c.args[1] for c in write.call_args_list], ["cgroup.subtree_control"])
        work.assert_not_called()

    def test_readiness_precedes_placement_and_fork_drops_management_endpoint(self):
        domain = self.domain.parent / self.other
        domain.mkdir()
        peer, main_end = self.pair()
        marker = domain / "placed"
        mkdir = os.mkdir

        def create(name, mode=0o777, *, dir_fd):
            mkdir(name, mode, dir_fd=dir_fd)
            if name == "attempt":
                (domain / name / "cgroup.events").write_text("populated 0\n")
                (domain / name / "cgroup.kill").touch()

        def migrate(fd, name, value):
            if name == "cgroup.procs":
                self.assertEqual(value, b"0")
                marker.touch()
                (domain / "attempt/cgroup.events").write_text("populated 1\n")

        def work(path, report):
            if not marker.is_file() or report.fileno() != -1:
                os._exit(123)
            child = os.fork()
            if child == 0:
                os._exit(int(main_end.fileno() != -1))
            if os.waitpid(child, 0)[1] != 0:
                os._exit(123)

        def service():
            peer.close()
            with (patch.object(os, "mkdir", side_effect=create), patch.object(owner, "set_control", side_effect=migrate),
                  patch.object(owner, "membership", return_value=f"/system.slice/{self.other}/attempt/monitor"),
                  patch.object(owner, "read_control", return_value=str(os.getpid()).encode())):
                os._exit(recovery.execution(main_end, domain, "baseline", work))

        _, main = self.child(service)
        main_end.close()
        with ExitStack() as received:
            registration, fds = recovery.packet(received, peer, recovery.until(2), 3)
            self.assertEqual(registration, b"B")
            self.assertFalse(marker.exists())
            self.assertEqual(len(fds), 3)
            self.assertEqual((domain / "attempt/cgroup.events").read_text(), "populated 0\n")
            peer.sendall(b"G")
            self.assertEqual(recovery.receive(peer, recovery.until(2)), b"D")
            peer.sendall(b"X")
            self.assertTrue(owner.wait_worker(main, recovery.until(2)))
            status = os.waitid(os.P_PIDFD, main, os.WEXITED | os.WNOWAIT)
            self.assertEqual((status.si_code, status.si_status), (os.CLD_EXITED, 0))

    def test_retirement_and_kernel_errors_cannot_discharge_substitution(self):
        self.scope.rename(self.domain / "old")
        self.scope.mkdir()
        old = self.domain / "old"
        with patch.object(owner, "terminate", side_effect=OSError(errno.ENODEV, "model")):
            with self.assertRaisesRegex(owner.OwnerError, "outer_scope_substitution"):
                recovery.clean_original(self.parent, self.directory, self.kill, self.events)
            (old / "cgroup.events").unlink()
            with self.assertRaisesRegex(owner.OwnerError, "outer_scope_substitution"):
                recovery.clean_original(self.parent, self.directory, self.kill, self.events)
            self.scope.rmdir()
            self.assertEqual(recovery.clean_original(self.parent, self.directory, self.kill, self.events),
                             "original_offlined")
        with patch.object(owner, "terminate", side_effect=PermissionError):
            with self.assertRaises(PermissionError):
                recovery.clean_original(self.parent, self.directory, self.kill, self.events)

    def exercise_loss(self, case, accept_transition=True):
        holder, execution = self.pair()
        witness, worker = self.pair()
        task, live = self.child(lambda: time.sleep(10))
        def service():
            holder.close()
            main = os.pidfd_open(os.getpid())
            recovery.send_fds(execution, b"B", [main, self.kill, witness.fileno()])
            if execution.recv(2) == b"G":
                (self.scope / "cgroup.events").write_text("populated 1\n")
                recovery.send_fds(worker, b"E", [live])
                time.sleep(8)
        pid, main = self.child(service)
        (self.domain / "monitor/cgroup.procs").write_text(str(pid))
        membership = {"self": f"/system.slice/{self.other}", pid: f"/system.slice/{self.unit}/monitor",
                      task: f"/system.slice/{self.unit}/attempt/trial-" + "1" * 32}
        control = Mock()
        messages = []
        def notice(message):
            messages.append(message)
            if message == b"L" and case == "channel_loss":
                execution.shutdown(socket.SHUT_WR)
            if message == b"T":
                self.assertTrue(owner.wait_worker(main, time.monotonic()))
                self.assertFalse(owner.wait_worker(live, time.monotonic()))
        control.sendall.side_effect = notice
        control.recv.side_effect = [b"F", b"A" if accept_transition else b"?"]
        record = Mock()
        def model_kill(killfd, eventsfd):
            self.assertTrue(os.path.samestat(os.fstat(killfd), os.fstat(self.kill)))
            self.assertTrue(os.path.samestat(os.fstat(eventsfd), os.fstat(self.events)))
            self.assertTrue(owner.wait_worker(main, time.monotonic()))
            if case == "interrupted_cleanup":
                self.assertEqual((self.scope / "cgroup.kill").read_bytes(), b"1")
            recovery.fence(live)
            (self.scope / "cgroup.events").unlink()
            self.scope.rename(self.domain / "retired")
        base = Path("/tmp") / self.unit
        with (patch.object(owner, "membership", side_effect=membership.__getitem__),
              patch.object(owner, "terminate", side_effect=model_kill),
              patch.object(recovery.formats, "host_registry"), ExitStack() as descriptors):
            try:
                recovery.supervise(descriptors, control, holder, self.unit, case, pid, record)
            finally:
                if base.exists():
                    base.rmdir()
        self.assertEqual(messages, [b"L", b"T", b"R"])
        record.assert_any_call(case + "_original_retirement", "passed")
        self.assertTrue(owner.wait_worker(live, time.monotonic()))

    def test_holder_survives_main_loss(self):
        self.exercise_loss("main_loss")

    def test_channel_loss_while_main_is_alive(self):
        self.exercise_loss("channel_loss")

    def test_independent_deadline_with_live_main_and_open_channel(self):
        self.exercise_loss("deadline")

    def test_second_holder_finishes_after_interruption(self):
        self.exercise_loss("interrupted_cleanup")

    def test_unverified_manager_transition_still_cleans_and_fails(self):
        with self.assertRaisesRegex(owner.OwnerError, "outer_manager_evidence"):
            self.exercise_loss("main_loss", accept_transition=False)
        self.assertFalse(self.scope.exists())


class Manager(unittest.TestCase):
    def test_oomd_ancestor_pressure_or_grouped_system_slice_refuses(self):
        def safe(name, fields):
            return {"Id": name, "ManagedOOMMemoryPressure": "auto"}
        with patch.object(prep, "properties", side_effect=safe) as observe, patch.object(Path, "read_bytes") as group:
            group.return_value = b"0\n"
            prep.check_oom_ancestors()
            group.return_value = b"1\n"
            with self.assertRaisesRegex(prep.Refused, "ancestor_oom_group"):
                prep.check_oom_ancestors()
            observe.side_effect = lambda name, fields: {**safe(name, fields), "ManagedOOMMemoryPressure": "kill"}
            with self.assertRaisesRegex(prep.Refused, "ancestor_oom_pressure"):
                prep.check_oom_ancestors()

    def test_workflow_and_clients_cover_concurrent_holders_and_cleanup(self):
        workflow = (SCRIPTS.parent / ".github/workflows/oci-workload-lifecycle.yml").read_text()
        allowed = int(re.search(r"timeout-minutes: ([0-9]+)", workflow)[1]) * 60
        fetches = len(re.findall(r"^          fetch_probe ", workflow, re.M))
        self.assertGreater(allowed, fetches * 12 + 160 + 9 * 40)
        for case in recovery.CASES:
            with self.subTest(case=case):
                client = 160 if case == "baseline" else 40
                self.assertLess(prep.runtime("execution", case), prep.runtime("recovery", case))
                self.assertLess(prep.runtime("recovery", case) + 3, client)

    def test_holder_has_read_only_cgroup_mount_and_no_delegation(self):
        cmd = prep.unit_command("holder.service", "recovery", "stop", "execution.service")
        for setting in ("Delegate=no", "ReadWritePaths=/tmp", "ProtectControlGroups=yes"):
            self.assertIn("--property=" + setting, cmd)
        self.assertFalse(any("DelegateSubgroup" in value or "ReadWritePaths=/tmp /sys" in value for value in cmd))

    def test_every_policy_mismatch_prevents_admission(self):
        name = "preflight-" + "1" * 32 + ".service"
        observed = {**prep.POLICY, "RuntimeMaxUSec": "8s", "Delegate": "yes", "ControlGroup": "/system.slice/" + name,
                    "SubState": "running", "ActiveState": "active", "Id": name, "MainPID": "11",
                    "InvocationID": "e" * 32}
        with patch.object(prep, "properties", return_value=observed):
            self.assertEqual(prep.running_policy(name, "execution", "expiry"), observed)
        for key in (*prep.POLICY, "Delegate", "RuntimeMaxUSec", "ControlGroup", "MainPID", "InvocationID"):
            with (self.subTest(property=key), patch.object(prep, "properties", return_value={**observed, key: "?"}),
                  self.assertRaisesRegex(prep.Refused, "manager_policy")):
                prep.running_policy(name, "execution", "expiry")

    def test_exact_fixed_stop_and_original_invocation_are_required(self):
        attempt = object.__new__(prep.Attempt)
        attempt.unit = "preflight-" + "a" * 32 + ".service"
        attempt.case, attempt.state = "stop", {"InvocationID": "b" * 32}
        attempt.deadline = recovery.until(3)
        attempt.control = Mock()
        attempt.control.recv.return_value = b"T"
        terminal = {**attempt.state, "Result": "success", "ExecMainCode": "2", "ExecMainStatus": "15",
                    "NRestarts": "0", "ActiveState": "inactive"}
        with (patch.object(prep, "properties", return_value=terminal),
              patch.object(prep, "running_policy", return_value=attempt.state) as policy,
              patch.object(prep.subprocess, "run") as command):
            attempt.fault()
            self.assertEqual(command.call_args.args[0], ["/usr/bin/systemctl", "--system", "stop", attempt.unit])
            command.reset_mock()
            policy.return_value = {"InvocationID": "c" * 32}
            with self.assertRaisesRegex(prep.Refused, "execution_changed"):
                attempt.fault()
            command.assert_not_called()

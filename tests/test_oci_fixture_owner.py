"""Exercise the admission gate and cleanup ordering without a delegated host."""

from contextlib import ExitStack, contextmanager
import errno
import importlib.util
import os
from pathlib import Path
import signal
import tempfile
import unittest
from unittest.mock import patch


source = Path(__file__).resolve().parents[1] / "scripts/oci_fixture_owner.py"
spec = importlib.util.spec_from_file_location("oci_fixture_owner", source)
owner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(owner)


class AdmissionTests(unittest.TestCase):
    def setUp(self):
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        self.directory = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.procs = self.directory / "cgroup.procs"
        self.procs.touch()
        self.marker = self.directory / "observed"
        self.path = "/fixture/unique"
        self.expected = self.path
        self.actions = []
        self.target = None
        leaf = os.open(self.directory, os.O_DIRECTORY)
        self.controls = tuple(os.dup(leaf) for _ in range(3)) + (leaf,)
        for fd in self.controls:
            self.stack.callback(os.close, fd)

        @contextmanager
        def scope(domain):
            self.actions.append("scope_open")
            try:
                yield self.path, self.controls
            finally:
                self.actions.append("scope_close")

        def membership(pid):
            if pid == "self":
                return self.path
            # A single placement write must already have completed before
            # the parent verifies it and before the callback can make a marker.
            self.assertEqual(self.procs.read_bytes(), str(pid).encode())
            self.assertFalse(self.marker.exists())
            self.target = os.pidfd_open(pid)
            self.stack.callback(os.close, self.target)
            self.actions.append("membership")
            return self.expected

        def terminate(kill, events):
            self.assertEqual((kill, events), self.controls[2:])
            self.actions.append("cleanup")
            if self.target is not None:
                try:
                    signal.pidfd_send_signal(self.target, signal.SIGKILL)
                except ProcessLookupError:
                    pass

        self.stack.enter_context(patch.object(owner, "held_scope", scope))
        self.stack.enter_context(patch.object(owner, "membership", membership))
        self.stack.enter_context(patch.object(owner, "terminate", terminate))
        self.stack.enter_context(patch.object(owner, "populated", return_value=True))

    def callback(self, path, members):
        if path != self.path:
            return 90
        for fd in self.controls:
            try:
                os.fstat(fd)
            except OSError as error:
                if error.errno == errno.EBADF:
                    continue
            return 91
        if os.get_inheritable(members) or os.pread(members, 64, 0) != str(os.getpid()).encode():
            return 92
        self.marker.write_bytes(b"callback")
        return 42

    def test_released_once_after_membership_and_without_control_descriptors(self):
        result = owner.run_trial(self.directory, self.callback)
        self.assertEqual((result.status, result.exit_code), ("exited", 42))
        self.assertEqual(self.marker.read_bytes(), b"callback")
        self.assertEqual(self.actions, ["scope_open", "membership", "cleanup", "scope_close"])

    def test_wrong_membership_refuses_callback_and_still_cleans(self):
        self.expected = "/different"
        with self.assertRaisesRegex(owner.OwnerError, "worker_placement"):
            owner.run_trial(self.directory, self.callback)
        self.assertFalse(self.marker.exists())
        self.assertEqual(self.actions, ["scope_open", "membership", "cleanup", "scope_close"])

    def test_missing_pidfd_refuses_callback_and_reaps_the_gated_child(self):
        with patch.object(os, "pidfd_open", side_effect=OSError(errno.EMFILE, "injected")):
            with self.assertRaises(OSError):
                owner.run_trial(self.directory, self.callback)
        self.assertEqual(self.procs.read_bytes(), b"")
        self.assertFalse(self.marker.exists())
        self.assertEqual(self.actions, ["scope_open", "cleanup", "scope_close"])

    def test_creator_timeout_triggers_the_independent_owner(self):
        # Force the deadline observation before reaping. A real pidfd targets
        # the blocked child in this test stand-in for descriptor-bound kill.
        wait = owner.wait_worker
        timed_out = False

        def timeout_once(pidfd, deadline):
            nonlocal timed_out
            if not timed_out:
                timed_out = True
                return False
            return wait(pidfd, deadline)

        with patch.object(owner, "wait_worker", timeout_once):
            result = owner.run_trial(self.directory, lambda *_: signal.pause())
        self.assertEqual(result, owner.TrialResult("timeout", -signal.SIGKILL, True))
        self.assertEqual(self.actions, ["scope_open", "membership", "cleanup", "scope_close"])


class HeldControlsTests(unittest.TestCase):
    def test_controller_or_ceiling_mismatch_refuses_the_trial(self):
        for controls, ceiling in ((b"memory pids", b"50000 100000"),
                                  (b"memory pids cpu", b"max 100000")):
            with (
                self.subTest(controls=controls, ceiling=ceiling),
                patch.object(owner, "set_control") as write,
                patch.object(owner, "read_control", side_effect=[controls, ceiling]),
            ):
                with self.assertRaises(owner.OwnerError):
                    owner.set_limits(10, 11)
                self.assertEqual(write.call_args_list[0].args, (10, "cgroup.subtree_control",
                                                               b"+cpu +memory +pids"))

    def test_cleanup_targets_original_descriptors_after_name_replacement(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            events = directory / "events"
            kill = directory / "kill"
            events.write_bytes(b"populated 0\nfrozen 0\n")
            kill.touch()
            with events.open("rb") as held_events, kill.open("wb", buffering=0) as held_kill:
                events.rename(directory / "held_events")
                kill.rename(directory / "held_kill")
                events.write_bytes(b"populated 1\n")
                kill.touch()
                owner.terminate(held_kill.fileno(), held_events.fileno())
            self.assertEqual(kill.read_bytes(), b"")
            self.assertEqual((directory / "held_kill").read_bytes(), b"1")

    def test_missing_or_ambiguous_population_is_refused(self):
        for record in (b"", b"populated 2\n", b"populated 0\npopulated 1\n",
                       b"populated 0\n" + b"." * 4096):
            with self.subTest(record=record[:20]), tempfile.TemporaryFile() as events:
                events.write(record)
                events.flush()
                with self.assertRaisesRegex(owner.OwnerError, "events_unavailable"):
                    owner.populated(events.fileno())

    def test_no_external_input_can_select_a_general_filesystem_target(self):
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            owner.run_trial(Path(tmp), lambda _: 0)


if __name__ == "__main__":
    unittest.main()

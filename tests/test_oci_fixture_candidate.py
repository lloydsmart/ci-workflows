"""Check executable identity and refusal without invoking a container runtime."""

from contextlib import redirect_stdout
import fcntl
import hashlib
import importlib.util
import io
import os
from pathlib import Path
import resource
import signal
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch


source = Path(__file__).resolve().parents[1] / "scripts/oci_fixture_candidate.py"
spec = importlib.util.spec_from_file_location("oci_fixture_candidate", source)
candidate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(candidate)


class RuntimeIdentityTests(unittest.TestCase):
    def test_sealed_self_copy_requires_exact_bytes_and_all_four_locks(self):
        reviewed = b"reviewed fixture"
        wrong = b"x" * len(reviewed)
        required = fcntl.F_SEAL_SEAL | fcntl.F_SEAL_WRITE | fcntl.F_SEAL_SHRINK | fcntl.F_SEAL_GROW
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture"
            path.write_bytes(reviewed)
            descriptor = ("test", "1", hashlib.sha256(reviewed).hexdigest())
            with patch.object(candidate, "RUNTIME", path), patch.object(candidate, "FILES", {path: descriptor}):
                with path.open("rb") as original:
                    candidate.verify_runtime_image(original.fileno())
                for contents, seals, accepted in ((reviewed, required, True), (wrong, required, False),
                                                  (reviewed, required ^ fcntl.F_SEAL_WRITE, False)):
                    with self.subTest(seals=seals, accepted=accepted):
                        fd = os.memfd_create("fixture-image-test", os.MFD_ALLOW_SEALING)
                        with os.fdopen(fd, "wb+", buffering=0) as image:
                            image.write(contents)
                            fcntl.fcntl(fd, fcntl.F_ADD_SEALS, seals)
                            if accepted:
                                candidate.verify_runtime_image(fd)
                            else:
                                with self.assertRaisesRegex(candidate.CandidateError, "candidate_executable_mismatch"):
                                    candidate.verify_runtime_image(fd)

    def test_anonymous_executable_mapping_refuses_admission(self):
        rows = (b"0000-0001 r-xp 0000 08:02 17 /lib.so\n"
                b"0001-0002 r--p 0000 08:02 18 /read-only\n"
                b"0002-0003 r-xp 0000 00:00 0 [vdso]\n")
        self.assertEqual(candidate.executable_mappings(rows), {(os.makedev(8, 2), 17)})
        with self.assertRaisesRegex(candidate.CandidateError, "candidate_mappings_mismatch"):
            candidate.executable_mappings(rows + b"0003-0004 rwxp 0000 00:00 0\n")

    def test_package_refusal_precedes_any_runtime_launch(self):
        failure = candidate.CandidateError("candidate_files_mismatch")
        with (patch.object(os, "getuid", return_value=1000), patch.object(os, "getgid", return_value=1000),
              patch.object(candidate, "package_files", side_effect=failure),
              patch.object(candidate, "live_attachment") as launch):
            with self.assertRaisesRegex(candidate.CandidateError, "candidate_files_mismatch"):
                candidate.verify_candidate()
            launch.assert_not_called()


class PackageQueryTests(unittest.TestCase):
    status = "crun amd64 1.14.1-1 install ok installed"
    ownership = "crun: /usr/bin/crun"

    def exercise(self, kind, data, returns, outcome=None, launch_error=None, elapsed_ms=123):
        expected = {"status": self.status, "ownership": self.ownership}[kind]
        child = MagicMock()
        child.wait.side_effect = returns

        def launch(command, **kwargs):
            if launch_error:
                raise launch_error
            self.assertEqual(command[0], "/usr/bin/dpkg-query")
            self.assertEqual(kwargs["stderr"], subprocess.DEVNULL)
            self.assertEqual(kwargs["preexec_fn"].args,
                             (candidate.QUERY_DEADLINES[kind] + 2, candidate.QUERY_LIMIT + 1))
            kwargs["stdout"].write(data)
            return child

        with (patch.object(subprocess, "Popen", side_effect=launch),
              patch.object(candidate.time, "monotonic_ns", side_effect=[0, elapsed_ms * 1_000_000]),
              redirect_stdout(io.StringIO()) as log):
            if outcome:
                code = "candidate_package_" + kind + "_" + outcome
                with self.assertRaisesRegex(candidate.CandidateError, "^" + code + "$"):
                    candidate.query(kind, {expected})
            else:
                candidate.query(kind, {expected})
        rc = "unavailable" if launch_error else returns[-1]
        self.assertEqual(log.getvalue().splitlines(), [
            f"candidate_package_{kind}_elapsed_ms={min(elapsed_ms, 999999)}",
            f"candidate_package_{kind}_returncode={rc}"])
        if not launch_error:
            self.assertEqual(child.wait.call_args_list[0].kwargs, {"timeout": candidate.QUERY_DEADLINES[kind]})
        return child

    def test_recognises_each_query_and_keeps_status_on_failure(self):
        for kind, row in (("status", self.status), ("ownership", self.ownership)):
            with self.subTest(kind=kind):
                self.exercise(kind, (row + "\n").encode(), [0])
                self.exercise(kind, b"", [1], "nonzero_exit").kill.assert_not_called()
                self.exercise(kind, b"", [-signal.SIGTERM], "signal")
                self.exercise(kind, b"", [], "executable_unavailable", FileNotFoundError())
                self.exercise(kind, b"", [], "launch_failed", subprocess.SubprocessError())
                self.exercise(kind, b"private diagnostic\xff\n", [0], "malformed")
                self.exercise(kind, (row + "\n").encode() * 2, [0], "malformed")
                self.exercise(kind, row.replace("crun", "wrong").encode() + b"\n", [0], "mismatch")
                self.exercise(kind, b"x" * 8193, [-signal.SIGXFSZ], "output_limit")

    def test_expiry_kills_and_reaps_and_reports_actual_status(self):
        deadline = candidate.QUERY_DEADLINES["ownership"]
        returns = [subprocess.TimeoutExpired("dpkg-query", deadline), -signal.SIGKILL]
        child = self.exercise("ownership", b"", returns, "deadline", elapsed_ms=deadline * 1000)
        child.kill.assert_called_once_with()
        self.assertEqual(child.wait.call_count, 2)
        self.exercise("ownership", b"", [-signal.SIGALRM], "signal", elapsed_ms=(deadline + 2) * 1000)
        self.exercise("ownership", b"", [-signal.SIGALRM], "signal", elapsed_ms=1)

    def test_package_budgets_are_independent_of_version_alarm(self):
        self.assertEqual(candidate.QUERY_DEADLINES, {"status": 15, "ownership": 30})
        with (patch.object(candidate, "bound_child") as bound,
              patch.object(candidate, "restrict_runtime_signals")):
            candidate.bound_version_child()
        bound.assert_called_once_with(5, 1 << 20)

    def test_child_arms_independent_kernel_limits(self):
        with (patch.object(signal, "signal") as disposition,
              patch.object(signal, "pthread_sigmask") as unblock,
              patch.object(signal, "alarm") as alarm,
              patch.object(resource, "setrlimit") as limit):
            candidate.bound_child(32, 8193)
        disposition.assert_called_once_with(signal.SIGALRM, signal.SIG_DFL)
        unblock.assert_called_once_with(signal.SIG_UNBLOCK, {signal.SIGALRM})
        alarm.assert_called_once_with(32)
        limit.assert_called_once_with(resource.RLIMIT_FSIZE, (8193, 8193))


class RuntimeSignalTests(unittest.TestCase):
    def test_native_kernel_filter_survives_fork_and_exec(self):
        # Query the real syscalls in an isolated test process. SIGWINCH is
        # harmless, even if the tested filter regresses. Only address self.
        code = """
import ctypes, errno, os, signal
libc = ctypes.CDLL(None, use_errno=True)
pid = os.getpid()
pidfd = os.pidfd_open(pid)
sig = signal.SIGWINCH
assert libc.syscall(62, pid, 0) == 0
assert libc.syscall(424, pidfd, 0, 0, 0) == 0
for args in ((62, pid, sig), (200, pid, sig), (234, pid, pid, sig),
             (129, pid, sig, 0), (297, pid, pid, sig, 0), (424, pidfd, sig, 0, 0)):
    assert libc.syscall(*args) == -1 and ctypes.get_errno() == errno.EPERM
"""
        child = os.fork()
        if child == 0:
            try:
                candidate.restrict_runtime_signals()
                probe = os.fork()
                if probe == 0:
                    os.execve(sys.executable, (sys.executable, "-I", "-c", code), {})
                os._exit(int(os.waitpid(probe, 0)[1] != 0))
            except BaseException:
                os._exit(2)
        self.assertEqual(os.waitpid(child, 0)[1], 0)

    def test_kernel_rejects_x32_before_dispatch(self):
        import ctypes

        child = os.fork()
        if child == 0:
            try:
                resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
                libc = ctypes.CDLL(None)
                if libc.prctl(4, 0, 0, 0, 0) != 0:  # PR_SET_DUMPABLE
                    os._exit(2)
                candidate.restrict_runtime_signals()
                libc.syscall(0x40000000 | 39)  # x32 getpid
                os._exit(1)
            except BaseException:
                os._exit(2)
        self.assertEqual(os.waitstatus_to_exitcode(os.waitpid(child, 0)[1]), -signal.SIGSYS)


if __name__ == "__main__":
    unittest.main()

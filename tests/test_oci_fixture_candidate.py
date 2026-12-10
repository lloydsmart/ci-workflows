"""Check executable identity and refusal without invoking a container runtime."""

import fcntl
import hashlib
import importlib.util
import os
from pathlib import Path
import resource
import signal
import sys
import tempfile
import unittest
from unittest.mock import patch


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

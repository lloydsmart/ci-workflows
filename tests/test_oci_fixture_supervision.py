"""Native wait/exec evidence from the reviewed gate suffix and bounded test images."""

from contextlib import ExitStack
import ctypes
import errno
import fcntl
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
import unittest

from test_oci_fixture_helper import assemble

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import oci_fixture_helper as helper
import oci_fixture_loads as loads
import oci_fixture_supervision as sup


# A local pipe stands in for PR #19's separately tested live boundary and
# authenticated release. The instructions after 'released' are the real gate.
LOCAL = """
.intel_syntax noprefix
.text
    sub rsp, 704
    xor edi, edi
    mov rsi, rsp
    mov edx, 1
    xor eax, eax
    syscall
    cmp eax, 1
    jne fail
    cmp BYTE PTR [rsp], 71
    jne fail
    mov edi, 13
    mov esi, 2
    mov edx, 1
    mov eax, 72
    syscall
    test rax, rax
    jne fail
    lea r15, [rip + leader_name]
    jmp released
"""


class Native(unittest.TestCase):
    def test_all_fixed_programs_correspond_to_assembly(self):
        source = (SCRIPTS / "oci-supervision-probe.S").read_text()
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            for name, data in loads.TEXT.items():
                src = directory / "load.S"
                src.write_text(".set " + name + ", 1\n" + source)
                self.assertEqual(assemble(src, directory), data)

    def test_exec_wait_and_bounded_streams(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = root / "handoff.S"
            src.write_text(LOCAL + (SCRIPTS / "oci-trusted-gate.S").read_text())
            handoff = root / "handoff"
            handoff.write_bytes(helper.native_elf(assemble(src, root)))
            handoff.chmod(0o500)
            cases = [("streams", (4, 4, 8), True, 0, "exited"),
                     ("nonzero", (0, 0, 0), True, 143, "exited"),
                     ("same_status", (0, 0, 0), True, 121, "exited"),
                     ("signalled", (0, 0, 0), True, -signal.SIGILL, "signalled"),
                     ("term", (4, 0, 4), True, -signal.SIGTERM, "signalled"),
                     ("bad_format", (0, 0, 0), False, None, "exec_failed"),
                     ("missing_loader", (0, 0, 0), False, None, "exec_failed")]
            for limits in ((3, 4, 8), (4, 3, 8), (4, 4, 7)):
                cases.append(("streams", limits, True, None, "output_limit"))
            for n, (case, limits, executed, native, cause) in enumerate(cases):
                with self.subTest(case=case, limits=limits), ExitStack() as stack:
                    path = root / str(n)
                    path.write_bytes(loads.image(case))
                    path.chmod(0o500)
                    target = stack.enter_context(path.open("rb"))
                    def held_target():
                        os.dup2(target.fileno(), 13)
                        # The local prefix needs to inherit the target. It sets
                        # CLOEXEC itself before entering the common suffix.
                        os.set_inheritable(13, True)
                        if ctypes.CDLL(None).prctl(38, 1, 0, 0, 0) != 0:
                            os._exit(124)
                    # subprocess closes other descriptors after preexec_fn.
                    spare = os.open("/dev/null", os.O_RDONLY)
                    stack.callback(os.close, spare)
                    high = fcntl.fcntl(spare, fcntl.F_DUPFD_CLOEXEC, 13)
                    stack.callback(os.close, high)
                    process = subprocess.Popen([handoff], cwd=root, env={}, pass_fds=(target.fileno(), 13),
                                               stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                               preexec_fn=held_target)
                    for stream in (process.stdin, process.stdout, process.stderr):
                        stack.enter_context(stream)
                    pidfd = os.pidfd_open(process.pid)
                    stack.callback(os.close, pidfd)
                    try:
                        try:
                            sup.arm(process.pid, pidfd)
                        except sup.SupervisionError as error:
                            if str(error) == "trace_permission" and os.environ.get("GITHUB_ACTIONS") != "true":
                                self.skipTest("managed host denied tracing the gated child")
                            raise
                        capture = sup.Capture([process.stdout.fileno(), process.stderr.fileno()], limits)
                        process.stdin.write(b"G")
                        process.stdin.close()
                        result = sup.collect(process.pid, pidfd, path.stat(), capture, time.monotonic() + 3,
                                             ready=(lambda fd: signal.pidfd_send_signal(fd, signal.SIGTERM))
                                             if case == "term" else None,
                                             expected=(b"data", b"data") if case == "streams" else (b"", b""))
                        process.returncode = 0  # collect reaped the original init via its pidfd
                        self.assertEqual((result.executed, result.cause), (executed, cause))
                        if not executed:
                            code = errno.ENOEXEC if case == "bad_format" else errno.ENOENT
                            self.assertEqual((result.native, result.exec_errno), (None, code))
                        if native is not None:
                            self.assertEqual(result.native, native)
                        self.assertFalse(capture.open)
                        self.assertEqual(capture.data, [b"", b""])
                    finally:
                        if process.returncode is None:
                            process.stdin.close()
                            try:
                                signal.pidfd_send_signal(pidfd, signal.SIGKILL)
                            except ProcessLookupError:
                                pass
                            process.wait(timeout=3)

    def test_missing_or_duplicated_stream_refuses_capture(self):
        with ExitStack() as stack:
            (r, w), (other, writer) = os.pipe(), os.pipe()
            for fd in (r, w, writer):
                stack.callback(os.close, fd)
            try:
                with self.assertRaisesRegex(sup.SupervisionError, "output_pipe_identity"):
                    sup.Capture((r, r), (4, 4, 8))
                capture = sup.Capture((r, other), (4, 4, 8))
            finally:
                os.close(other)
            with self.assertRaisesRegex(sup.SupervisionError, "output_error"):
                capture.drain(10)

    def test_incomplete_capture_and_independent_eof(self):
        with ExitStack() as stack:
            streams = [os.pipe2(os.O_CLOEXEC) for _ in range(2)]
            for reader, _ in streams:
                stack.callback(os.close, reader)
            write_out, write_err = [os.fdopen(w, "wb", buffering=0) for _, w in streams]
            stack.enter_context(write_out)
            stack.enter_context(write_err)
            capture = sup.Capture([r for r, _ in streams], (4, 4, 6))
            write_err.write(b"abcd")
            write_err.close()
            capture.drain(20)
            capture.drain(20)
            self.assertEqual(list(capture.open.values()), [0])
            write_out.write(b"abcd")
            capture.drain(20)
            self.assertTrue(capture.overflow)
            self.assertEqual(capture.data, [b"", b""])
            self.assertEqual(capture.counts, [0, 4])


class Recovery(unittest.TestCase):
    def test_primary_owner_loss_uses_the_retained_controls_and_finishes_the_sibling(self):
        from contextlib import contextmanager
        from types import SimpleNamespace
        from unittest.mock import patch
        import oci_fixture_qualification as q

        with ExitStack() as stack:
            scopes = []

            @contextmanager
            def scope(domain):
                # Kernel cgroup records are modelled in anonymous files. The
                # two owners, handshakes, waits and pidfd SIGKILL are real.
                controls = tuple(stack.enter_context(tempfile.TemporaryFile()).fileno() for _ in range(4))
                os.write(controls[3], b"populated 0\n")
                scopes.append(controls)
                yield str(len(scopes)), controls
                self.assertFalse(q.owner.populated(controls[3]))

            def run(path, controls, callback, timeout):
                os.pwrite(controls[3], b"populated 1\n", 0)
                code = callback(path, controls[1])
                os.pwrite(controls[3], b"populated 0\n", 0)
                return q.owner.TrialResult("exited", code, False)

            def worker(container, base, case, path, members, host, record, rendezvous):
                rendezvous()
                return 0 if case == "canary" else 1

            recovery = []
            def terminate(kill, events):
                self.assertIn((kill, events), [controls[2:] for controls in scopes])
                recovery.append((kill, q.owner.populated(events)))
                os.pwrite(events, b"populated 0\n", 0)

            host = SimpleNamespace(fd=stack.enter_context(tempfile.TemporaryFile()).fileno(),
                                   namespace=stack.enter_context(tempfile.TemporaryFile()).fileno())
            with (patch.object(q.owner, "held_scope", scope), patch.object(q.owner, "run_held", run),
                  patch.object(q.owner, "terminate", terminate), patch.object(q, "fixed_worker", worker)):
                q.recovery_pair(None, None, host, None)
            self.assertEqual(recovery, [(scopes[0][2], True), (scopes[1][2], False), (scopes[0][2], False)])

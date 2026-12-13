"""Ordinary-user tests of the additional hosted hand-off and mounted inventory."""
from contextlib import ExitStack
import fcntl
import hashlib
import os
import re
import stat
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import oci_fixture_helper as helper
import oci_fixture_supervision as supervision
import oci_internal_prepare as prepare
import oci_internal_service as service


class InternalAssignment(unittest.TestCase):
    def test_preparer_requires_the_same_reviewed_live_kernel(self):
        aws, azure = "7.0.0-1018-aws", "7.0.0-1020-azure"
        for release, machine, arguments, expected in (
                (aws, "x86_64", [aws], True), (azure, "x86_64", [azure], True),
                (azure, "x86_64", [aws], False), (azure, "x86_64", [], False),
                (azure, "aarch64", [azure], False), (azure + "-other", "x86_64", [azure + "-other"], False)):
            host = os.uname_result(("Linux", "fixture", release, "version", machine))
            with self.subTest(host=host, arguments=arguments), patch.object(os, "uname", return_value=host), \
                    patch.object(sys, "argv", ["oci_internal_prepare.py", *arguments]):
                self.assertEqual(prepare.reviewed_host(), expected)

    def test_formatter_gate_corresponds_to_reviewed_assembly_and_runtime_pin(self):
        import oci_shfmt
        from test_oci_fixture_helper import assemble
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(assemble(SCRIPTS / "oci-trusted-gate.S", Path(tmp), "--defsym", "SHFMT=1"), oci_shfmt.GATE_TEXT)
        self.assertIn(hashlib.sha256(oci_shfmt.gate()).hexdigest(),
                      (SCRIPTS.parent / "src/adapters/shfmt.ts").read_text())

    def test_inherited_sigurg_denial_survives_a_later_allow(self):
        # Positive control and stacked control use the same final program.
        # SIGURG targets only the calling thread, with its disposition ignored.
        code = """
import ctypes, errno, os, signal, sys
sys.path[:0] = sys.argv[1:3]
import oci_fixture_candidate as candidate
import oci_shfmt as shfmt
from test_oci_fixture_helper import install_filter
from unittest.mock import patch
libc = ctypes.CDLL(None, use_errno=True)
pid = os.getpid()
signal.signal(signal.SIGURG, signal.SIG_IGN)
with patch.object(shfmt, 'RULES', shfmt.RULES + [('tgkill', 234, ((2, signal.SIGURG),))]):
    later = shfmt.filter_bytes()
mode = sys.argv[3]
if mode == 'production-final':
    later = shfmt.filter_bytes()
if mode == 'stacked':
    candidate.restrict_runtime_signals()
install_filter(later)
rc = libc.syscall(234, pid, pid, signal.SIGURG)
expected = rc == 0 if mode == 'later-only' else rc == -1 and ctypes.get_errno() == errno.EPERM
os._exit(int(not expected))
"""
        for mode in ("later-only", "stacked", "production-final"):
            with self.subTest(mode=mode):
                subprocess.run([sys.executable, "-ISB", "-c", code, str(SCRIPTS),
                                str(SCRIPTS.parent / "tests"), mode], timeout=3, check=True)

    @unittest.skipUnless(os.environ.get("CI_SHFMT_TEST_CACHE"), "requires verified upstream shfmt cache")
    def test_actual_formatter_executes_through_the_native_gate_suffix(self):
        import oci_shfmt
        from test_oci_fixture_helper import assemble
        from test_oci_fixture_supervision import LOCAL
        from shfmt_seccomp import inherited_filters, oci_filter
        oci = oci_filter("bash")
        # The ordinary local prefix substitutes for the OCI reservation. Its
        # O_CLOEXEC fd and all instructions from released onward are real.
        cache = Path(os.environ["CI_SHFMT_TEST_CACHE"])
        path = cache / "f1a7bc2e17cac024a81626a954bcb7e0a586aa649eafca81bb9c812b6a8bfcef"
        with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as asset:
            st = os.fstat(asset.fileno())
            self.assertTrue(stat.S_ISREG(st.st_mode) and st.st_size == oci_shfmt.SIZE)
            raw = asset.read(oci_shfmt.SIZE + 1)
        self.assertEqual((len(raw), hashlib.sha256(raw).hexdigest()), (oci_shfmt.SIZE, oci_shfmt.DIGEST))
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
            root = Path(tmp)
            source = root / "shim.S"
            source.write_text(".intel_syntax noprefix\nmov r14, [rsp+16]\n" + LOCAL + "\n.balign 8\n" +
                              (SCRIPTS / "oci-trusted-gate.S").read_text())
            text = assemble(source, root, "--defsym", "SHFMT=1")
            self.assertTrue(text.endswith(oci_shfmt.GATE_TEXT))
            # Keep the same appended length record and exact final BPF bytes.
            suffix = oci_shfmt.gate()[len(helper.native_elf(oci_shfmt.GATE_TEXT)):]
            shim = root / "shim"
            shim.write_bytes(helper.native_elf(text + suffix))
            shim.chmod(0o500)
            target = root / "leader"
            target.write_bytes(raw)
            target.chmod(0o500)
            (root / "inputs").mkdir()
            operand = root / "inputs" / oci_shfmt.NAME
            before = b"#!/bin/bash\nif true;then echo ok;fi\n"
            operand.write_bytes(before)
            with target.open("rb") as held:
                spare = fcntl.fcntl(held.fileno(), fcntl.F_DUPFD_CLOEXEC, 13)
                stack.callback(os.close, spare)
                def handoff():
                    os.dup2(held.fileno(), 13, inheritable=True)
                    if held.fileno() != 13:
                        os.close(held.fileno())
                    inherited_filters(oci)
                native = subprocess.run([shim, "-ln=bash"], env={}, cwd=root, input=b"G", capture_output=True,
                                        timeout=3, pass_fds=(13,), preexec_fn=handoff)
            self.assertEqual(native.returncode, 0)
            self.assertTrue(native.stdout == b"#!/bin/bash\nif true; then echo ok; fi\n" and not native.stderr)
            self.assertTrue(operand.read_bytes() == before)

    def test_hosted_coordinator_source_pin(self):
        # The historical qualification is frozen at PR #27. Redevelopment
        # changes must not invalidate or silently update its reviewed pin.
        root = SCRIPTS.parent
        baseline = "018b6b58eac7d847a6ee1b46a52d43f232638681"
        workflow_path = ".github/workflows/oci-workload-lifecycle.yml"

        def git(*args):
            return subprocess.check_output(
                ["git", "--no-replace-objects", *args],
                cwd=root,
                timeout=30,
            )

        historical_workflow = git("cat-file", "blob", f"{baseline}:{workflow_path}")
        self.assertEqual((root / workflow_path).read_bytes(), historical_workflow)

        files = git(
            "ls-tree", "-r", "-z", "--name-only", baseline, "--",
            "src", "scripts", "tests", ".npmrc", "package.json", "package-lock.json",
        ).split(b"\0")
        listing = bytearray()
        for raw_path in sorted(p for p in files if p):
            path = raw_path.decode("ascii")
            content = git("cat-file", "blob", f"{baseline}:{path}")
            listing.extend(hashlib.sha256(content).hexdigest().encode("ascii"))
            listing.extend(b"  " + raw_path + b"\n")

        pins = re.findall(
            r'\[\[ "\$\{digest%% \*\}" == ([0-9a-f]{64}) \]\]',
            historical_workflow.decode("utf-8"),
        )
        self.assertEqual(pins, [hashlib.sha256(listing).hexdigest()])

    def test_assignment_reads_the_selected_files_and_rejects_replacement(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            # Only the pinned executable is accepted in the installed profile.
            (base / "selected-tool").write_bytes(b"x" * 310)
            (base / "selected-input").write_bytes(service.SOURCE)
            with patch.object(service, "BASE", base), self.assertRaises(supervision.SupervisionError):
                service.Assignment()

    def test_verify_inputs_on_the_held_root(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as handles:
            base = Path(tmp)
            tool = helper.native_elf(b"\x90" * 134)
            digest = hashlib.sha256(tool).hexdigest()
            (base / "selected-tool").write_bytes(tool)
            (base / "selected-input").write_bytes(service.SOURCE)
            root = base / "root"
            root.mkdir()
            with patch.object(service, "BASE", base), patch.object(service, "PROBE", digest):
                a = service.Assignment()
                a.populate(root)
                def hold(path):
                    fd = os.open(path, os.O_RDONLY)
                    handles.callback(os.close, fd)
                    return fd
                directory = hold(root)
                pins = {"payload": hold(root / "leader"), "exe": hold(root / "gate")}
                a.verify(directory, root, pins)
                source = root / "inputs/docs/sample.md"
                for fault in ("bytes", "mode", "extra", "symlink"):
                    with self.subTest(fault=fault):
                        extra = source.with_name("other")
                        if fault == "bytes":
                            source.write_bytes(b"unit!")
                        elif fault == "mode":
                            source.chmod(0o755)
                        elif fault == "extra":
                            extra.touch()
                        else:
                            source.unlink()
                            source.symlink_to(base / "selected-input")
                        with self.assertRaises((ValueError, OSError)):
                            a.verify(directory, root, pins)
                        extra.unlink(missing_ok=True)
                        source.unlink(missing_ok=True)
                        source.write_bytes(service.SOURCE)
                        source.chmod(0o644)

    def test_private_decisions_are_bounded_and_eof_withholds_release(self):
        for data, expected in ((b"abc\n", b"abc"), (b"ab", None), (b"abcd\n", ValueError)):
            with self.subTest(data=data), ExitStack() as stack:
                reader, writer = os.pipe2(os.O_CLOEXEC)
                stack.callback(os.close, reader)
                with os.fdopen(writer, "wb") as out:
                    out.write(data)
                if expected is ValueError:
                    with self.assertRaises(ValueError):
                        prepare.frame(1, 3, reader)
                else:
                    self.assertEqual(prepare.frame(1, 3, reader), expected)

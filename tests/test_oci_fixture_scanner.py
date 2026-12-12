"""Exercise the actual scanner release suffix and thread observer without crun."""
from contextlib import ExitStack
import fcntl
import hashlib
import os
from pathlib import Path
import stat
import struct
import subprocess
import sys
import tempfile
import time
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import oci_gitleaks as scanner
import oci_shfmt
import oci_fixture_helper as helper
import oci_fixture_supervision as sup
from oci_scanner_witness import Consumption, dirents
from oci_internal_service import HunkConsumption
from shfmt_seccomp import oci_filter, inherited_filters
from test_oci_fixture_supervision import LOCAL
from test_oci_fixture_helper import assemble


class ScannerTrial(unittest.TestCase):
    def test_gate_and_filter_correspondence(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(assemble(SCRIPTS / "oci-trusted-gate.S", Path(tmp), "--defsym", "SCANNER=1"),
                             scanner.GATE_TEXT)
        pins = (SCRIPTS.parent / "src/adapters/gitleaks-image-tool.ts").read_text()
        self.assertIn(hashlib.sha256((SCRIPTS/"oci_scanner_witness.py").read_bytes()).hexdigest(),
                      (SCRIPTS.parent/"src/adapters/execution-runtime.ts").read_text())
        self.assertIn(hashlib.sha256((SCRIPTS/"oci_internal_service.py").read_bytes()).hexdigest(),
                      (SCRIPTS.parent/"src/adapters/execution-runtime.ts").read_text())
        self.assertTrue(all(len(key) <= 16 for key in scanner.CASES))
        for data in (scanner.gate(), scanner.filter_bytes(), oci_filter(".", scanner=True)):
            self.assertIn(hashlib.sha256(data).hexdigest(), pins)

    def test_directory_requires_complete_original_records(self):
        with tempfile.TemporaryDirectory() as tmp:
            fd = os.open(tmp, os.O_DIRECTORY)
            try:
                witness = Consumption(fd)
                witness.names.update((b".", b".."))
                self.assertFalse(witness.complete())
                witness.eof = True
                (Path(tmp) / "extra").touch()
                self.assertFalse(witness.complete())
                with self.assertRaises(sup.SupervisionError):
                    Consumption(fd)
            finally:
                os.close(fd)
        with self.assertRaises(sup.SupervisionError):
            dirents(struct.pack("=QqHB", 1, 1, 24, 4) + b"x\0\0\0\0")

    def test_effective_directory_and_memory_denials(self):
        # Isolate each cumulative policy in its own ordinary child. Invalid
        # addresses/fds keep the probes side-effect free even on a broken rule.
        code = """
import ctypes, os, sys
sys.path[:0] = sys.argv[1:3]
from shfmt_seccomp import oci_filter, inherited_filters
from test_oci_fixture_helper import install_filter
import oci_gitleaks, oci_shfmt
scanner = sys.argv[3] == 'scanner'
inherited_filters(oci_filter('.' if scanner else 'posix', scanner=scanner))
install_filter(oci_gitleaks.filter_bytes() if scanner else oci_shfmt.filter_bytes())
libc = ctypes.CDLL(None, use_errno=True)
for args,expected in [((257,-100,0,0x90000,0),14 if scanner else 1),
                      ((257,-100,0,0x90001,0),1), ((217,-1,0,8193),1),
                      ((217,-1,0,512),1), ((217,-1,0,8192),38 if scanner else 1),
                      ((9,0,4096,7,0x22,-1,0),1), ((10,0,4096,5),1),
                      ((234,-1,-1,23),1)]:
    if libc.syscall(*args) != -1 or ctypes.get_errno() != expected: os._exit(1)
os._exit(0)
"""
        for profile in ("scanner", "formatter"):
            subprocess.run([sys.executable, "-ISB", "-c", code, str(SCRIPTS), str(SCRIPTS.parent/"tests"),
                            profile], timeout=4, check=True)

    @unittest.skipUnless(os.environ.get("CI_GITLEAKS_IMAGE_CACHE"), "requires verified image cache")
    def test_real_gate_and_supervised_original_operand(self):
        import gzip
        import io
        import tarfile
        layer = Path(os.environ["CI_GITLEAKS_IMAGE_CACHE"]) / "0822b3ed6d45684394f6a8089c03e806a320b268037d54556e249bdfbbc1cdae"
        with os.fdopen(os.open(layer, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as stream:
            info = os.fstat(stream.fileno())
            self.assertTrue(stat.S_ISREG(info.st_mode) and info.st_size == 12696540)
            data = stream.read(12696541)
        self.assertEqual(hashlib.sha256(data).hexdigest(), "61fdfd7c017596d0815635bb8ae7dff0221723c481f12f265c9a9c91a3fe03ad")
        with gzip.GzipFile(fileobj=io.BytesIO(data)) as compressed:
            tar = compressed.read(24 * 1024 * 1024)
        self.assertEqual(hashlib.sha256(tar).hexdigest(), "dfc7b3ac8b371b13f48c66581798e928c574b0d9ee1fd6204f94c81f2b73fb5a")
        with tarfile.open(fileobj=io.BytesIO(tar)) as archive:
            image = archive.extractfile("usr/bin/gitleaks").read(scanner.SIZE+1)
        self.assertEqual(hashlib.sha256(image).hexdigest(), scanner.DIGEST)
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
            root = Path(tmp)
            inputs = root/"inputs"
            inputs.mkdir()
            (root/"scanner.toml").write_bytes(scanner.CONFIG)
            path = root/"leader"
            path.write_bytes(image)
            path.chmod(0o500)
            target = stack.enter_context(path.open("rb"))
            from test_oci_fixture_helper import install_filter
            former_oci = oci_filter("posix")
            former_final = oci_shfmt.filter_bytes()
            def denied_profile():
                inherited_filters(former_oci)
                install_filter(former_final)
            denied = subprocess.run([path, *scanner.ARGS, "."], cwd=inputs, env={"GOMAXPROCS":"1"},
                                    preexec_fn=denied_profile, capture_output=True, timeout=2)
            self.assertTrue(denied.returncode == 0 and not denied.stdout and len(denied.stderr) <= 256
                            and b"permission denied" in denied.stderr and b"skipping directory" in denied.stderr)

            # Use the service's real preparation and held-tree verifier on
            # ordinary directories. Mounted read-only identity is checked on the VM.
            from unittest.mock import patch
            import oci_internal_service as service
            (root/"selected-input").write_bytes(b"empty")
            os.link(path, root/"selected-tool")
            with patch.object(service, "BASE", root):
                assignment = service.Assignment()
            guest = root/"guest"
            guest.mkdir()
            assignment.populate(guest)
            def hold(name):
                fd = os.open(guest/name, os.O_RDONLY | os.O_NOFOLLOW)
                stack.callback(os.close, fd)
                return fd
            mounted = hold(".")
            handles = {"exe":hold("gate"), "payload":hold("leader")}
            assignment.verify(mounted, guest, handles, stack)
            self.assertFalse(assignment.witness.complete())
            (guest/"inputs"/"unexpected").touch()
            with self.assertRaises(sup.SupervisionError):
                assignment.verify(mounted, guest, handles, stack)
            asm = root/"gate.S"
            asm.write_text(".intel_syntax noprefix\nmov r14,[rsp+16]\n"+LOCAL+"\n.balign 8\n"+
                           (SCRIPTS/"oci-trusted-gate.S").read_text())
            gate = root/"gate"
            text = assemble(asm, root, "--defsym", "SCANNER=1")
            self.assertTrue(text.endswith(scanner.GATE_TEXT))
            gate.write_bytes(helper.native_elf(text + struct.pack("<H6x",len(scanner.filter_bytes())//8) + scanner.filter_bytes()))
            gate.chmod(0o500)
            alternate = root/"other"
            alternate.mkdir()
            spare = fcntl.fcntl(target.fileno(), fcntl.F_DUPFD_CLOEXEC, 13)
            stack.callback(os.close,spare)
            for case in ("empty","substituted","formatted","finding","excluded","output-limit","h-past","h-ordinary","h-attributes",
                         "h-old-policy","h-old-ignore","h-old-baseline","h-output-limit"):
                operand, source = scanner.CASES["empty" if case=="substituted" else case]
                if operand != ".":
                    (inputs/operand).write_bytes(source)
                oci = oci_filter(operand, scanner=True)
                def handoff():
                    os.dup2(target.fileno(),13,inheritable=True)
                    inherited_filters(oci)
                with ExitStack() as run:
                    fd = os.open(alternate if case=="substituted" else inputs/operand,os.O_RDONLY)
                    run.callback(os.close,fd)
                    witness = (HunkConsumption if case.startswith("h-") else Consumption)(fd)
                    with subprocess.Popen([gate,operand],cwd=inputs,env={},pass_fds=(target.fileno(),13),
                                          stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                                          preexec_fn=handoff) as process:
                        pidfd = os.pidfd_open(process.pid)
                        run.callback(os.close,pidfd)
                        sup.arm(process.pid,pidfd)
                        process.stdin.write(b"G")
                        process.stdin.close()
                        capture = sup.Capture([process.stdout.fileno(),process.stderr.fileno()],
                                              (0,1,1) if case in ("output-limit","h-output-limit") else (0,256,256))
                        def check_exec(leaderfd):
                            from oci_fixture_observer import live_pid
                            proc = Path("/proc") / str(live_pid(leaderfd))
                            self.assertTrue((proc/"cmdline").read_bytes() ==
                                            b"\0".join(os.fsencode(arg) for arg in ["/leader", *scanner.ARGS, operand])+b"\0")
                            self.assertTrue((proc/"environ").read_bytes() == b"GOMAXPROCS=1\0" and
                                            os.path.samefile(proc/"cwd",inputs))
                        outcome = sup.collect(process.pid,pidfd,os.fstat(target.fileno()),capture,time.monotonic()+4,
                                              witness=witness,at_exec=check_exec,consume=lambda *_:None)
                        process.returncode = 0  # collect owns the original init wait
                        self.assertTrue(outcome.executed)
                        if case in ("output-limit","h-output-limit"):
                            self.assertEqual(outcome.cause,"output_limit")
                        else:
                            self.assertEqual((outcome.cause,outcome.native),("exited",23 if case in ("finding","h-past") else 0))
                            self.assertEqual(witness.complete(),case not in ("substituted","excluded","h-old-policy"))
                if operand!=".":
                    (inputs/operand).unlink()

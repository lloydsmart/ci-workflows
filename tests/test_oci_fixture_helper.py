"""Run the fixed native gate on private test files. No OCI or registration writes."""

from array import array
from contextlib import ExitStack, contextmanager
import ctypes
import fcntl
import hashlib
import os
from pathlib import Path
import socket
import struct
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import oci_fixture_helper as helper


def assemble(source, directory):
    obj, code = directory / "fixture.o", directory / "fixture.text"
    env = {"LC_ALL": "C"}
    subprocess.run(["/usr/bin/as", "--64", "-o", obj, source], env=env, check=True, timeout=3)
    relocs = subprocess.check_output(["/usr/bin/readelf", "-r", obj], env=env, timeout=3)
    if relocs.strip() != b"There are no relocations in this file.":
        raise AssertionError("fixture contains relocations")
    subprocess.run(["/usr/bin/objcopy", "-O", "binary", "--only-section=.text", obj, code],
                   env=env, check=True, timeout=3)
    return code.read_bytes()


def child_filter():
    # The synthetic host has no OCI policy. Install the three safe denial
    # controls locally on the direct child. The gate installs its own final
    # allowlist on top. No change to the caller or any other process.
    instructions = [struct.pack("<HBBI", 0x20, 0, 0, 0)]
    for number in (41, 308, 165):
        instructions.extend((struct.pack("<HBBI", 0x15, 0, 1, number),
                             struct.pack("<HBBI", 0x06, 0, 0, 0x50001)))
    instructions.append(struct.pack("<HBBI", 0x06, 0, 0, 0x7fff0000))
    install_filter(b"".join(instructions))


def install_filter(instructions):
    rules = ctypes.create_string_buffer(instructions)
    program = ctypes.create_string_buffer(struct.pack("@HP", len(instructions) // 8, ctypes.addressof(rules)))
    libc = ctypes.CDLL(None)
    if libc.prctl(38, 1, 0, 0, 0) or libc.prctl(22, 2, ctypes.byref(program), 0, 0):
        raise RuntimeError("test child seccomp installation")


# A fixed synthetic final ELF that checks poll denial, returns the complete
# short fd-directory listing and exits. A distinct replacement image never
# produces this record. Only the test parent reads the private capture.
FINAL = r"""
.intel_syntax noprefix
.text
    /* Match the helper-phase OCI rules, including fd 3 and seccomp op 1.
     * Every extra syscall must now return the final allowlist's EPERM. */
    mov edi, 3
    xor esi, esi
    mov edx, 0x4000
    mov eax, 46
    syscall
    cmp rax, -1
    jne fail
    xor edx, edx
    mov eax, 47
    syscall
    cmp rax, -1
    jne fail
    mov esi, 1
    mov eax, 48
    syscall
    cmp rax, -1
    jne fail
    mov edi, 1
    xor esi, esi
    mov eax, 317
    syscall
    cmp rax, -1
    jne fail
    xor edi, edi
    mov eax, 7
    syscall
    cmp rax, -1
    jne fail
    mov edi, -100
    lea rsi, [rip + fd_directory]
    mov edx, 0xb0000
    mov eax, 257
    syscall
    cmp rax, 3
    jne fail
    mov edi, 3
    sub rsp, 512
    mov rsi, rsp
    mov edx, 512
    mov eax, 217
    syscall
    test rax, rax
    jle fail
    mov edx, eax
    mov edi, 1
    mov eax, 1
    syscall
    cmp rax, rdx
    jne fail
    mov edi, 3
    mov edx, 512
    mov eax, 217
    syscall
    test rax, rax
    jne fail
    mov edi, 1
    lea rsi, [rip + marker]
    mov edx, marker_end - marker
    mov eax, 1
    syscall
    cmp rax, rdx
    jne fail
    xor edi, edi
    jmp exit
fail:
    mov edi, 1
exit:
    mov eax, 60
    syscall
    ud2
fd_directory: .asciz "/proc/self/fd"
marker: .ascii "gate-test-marker\n"
marker_end:
"""


class TrustedGate(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.base.cleanup)
        cls.directory = Path(cls.base.name)
        (cls.directory / "formats").mkdir()
        cls.gate = cls.directory / "gate"
        cls.gate.write_bytes(helper.helper_elf())
        cls.gate.chmod(0o500)
        source = cls.directory / "test.S"
        source.write_text(FINAL)
        cls.payload = helper.native_elf(assemble(source, cls.directory))

    def test_reviewed_source_to_static_elf(self):
        self.assertEqual(assemble(SCRIPTS / "oci-trusted-gate.S", self.directory), helper.HELPER_TEXT)
        self.assertEqual(hashlib.sha256(helper.helper_elf()).hexdigest(), helper.HELPER_SHA256)

    def require_transport(self):
        # The reviewed runner must perform the actual exchange. Some local
        # managed sandboxes prohibit even SO_PASSCRED on an unnamed socketpair.
        trial, peer = socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)
        with trial, peer:
            try:
                trial.setsockopt(socket.SOL_SOCKET, socket.SO_PASSCRED, 1)
            except PermissionError:
                if os.environ.get("GITHUB_ACTIONS") == "true":
                    raise
                self.skipTest("managed host denied SO_PASSCRED on the private socketpair")

    def test_native_gate_without_channel_refuses(self):
        with tempfile.TemporaryFile() as output:
            def no_channel():
                os.dup2(0, 3)
                os.set_inheritable(3, True)
                child_filter()
            (self.directory / "probe").write_bytes(self.payload)
            p = subprocess.run(["/gate", "/probe"], executable=self.gate, env={}, cwd=self.directory,
                               pass_fds=(3,), preexec_fn=no_channel, stdin=subprocess.DEVNULL,
                               stdout=output, stderr=subprocess.DEVNULL, timeout=3, check=False)
            self.assertEqual(p.returncode, 1)
            self.assertEqual(output.tell(), 0)

    def test_native_final_filter_and_descriptor_check(self):
        # Use the exact classic BPF bytes from the reviewed ELF, independently
        # of the unavailable transport on restricted local hosts.
        assemble(SCRIPTS / "oci-trusted-gate.S", self.directory)
        syms = subprocess.check_output(["/usr/bin/nm", str(self.directory / "fixture.o")], timeout=3)
        offsets = {name: int(addr, 16) for addr, _, name in
                   (line.split() for line in syms.splitlines())}
        rules = helper.HELPER_TEXT[offsets[b"filter"]:offsets[b"filter_end"]]
        self.assertTrue(rules and len(rules) % 8 == 0)
        probe = self.directory / "test-filter"
        probe.write_bytes(self.payload)
        probe.chmod(0o700)
        run = subprocess.run([probe], preexec_fn=lambda: install_filter(rules), env={},
                             stdin=subprocess.DEVNULL, capture_output=True, timeout=3, check=True)
        self.check_payload_output(run.stdout)

    @contextmanager
    def start(self, extra_fd=False):
        path = self.directory / "probe"
        path.write_bytes(self.payload)
        path.chmod(0o700)
        with ExitStack() as stack:
            coordinator, endpoint = socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)
            stack.callback(coordinator.close)
            stack.callback(endpoint.close)
            for sock in (coordinator, endpoint):
                sock.setsockopt(socket.SOL_SOCKET, socket.SO_PASSCRED, 1)
            coordinator.settimeout(3)
            output = stack.enter_context(tempfile.TemporaryFile())
            passed = {3, endpoint.fileno()}
            if extra_fd:
                canary = fcntl.fcntl(output.fileno(), fcntl.F_DUPFD_CLOEXEC, 91)
                stack.callback(os.close, canary)
                passed.add(canary)

            def prepare():
                os.dup2(endpoint.fileno(), 3)
                os.set_inheritable(3, True)
                if endpoint.fileno() != 3:
                    os.close(endpoint.fileno())
                child_filter()

            process = stack.enter_context(subprocess.Popen(
                ["/gate", "/probe"], executable=self.gate, cwd=self.directory, env={},
                stdin=subprocess.DEVNULL, stdout=output, stderr=subprocess.DEVNULL,
                pass_fds=tuple(passed), preexec_fn=prepare))
            endpoint.close()
            try:
                yield coordinator, process, output
            finally:
                coordinator.close()

    def observe(self, coordinator, process, output):
        message, control, flags, _ = coordinator.recvmsg(16, 256)
        self.assertEqual((message, flags), (b"OCI1OBS", 0))
        with ExitStack() as stack:
            ancillary = {}
            for level, kind, data in control:
                self.assertEqual(level, socket.SOL_SOCKET)
                self.assertNotIn(kind, ancillary)
                ancillary[kind] = data
                if kind == socket.SCM_RIGHTS:
                    handles = array("i")
                    handles.frombytes(data)
                    for fd in handles:
                        stack.callback(os.close, fd)
            self.assertEqual(set(ancillary), {socket.SCM_RIGHTS, socket.SCM_CREDENTIALS})
            self.assertEqual(struct.unpack("3i", ancillary[socket.SCM_CREDENTIALS]),
                             (process.pid, os.getuid(), os.getgid()))
            expected = [f"/proc/{process.pid}/ns/{kind}"
                        for kind in ("mnt", "user", "net", "pid", "cgroup", "uts", "ipc")]
            expected += ["/", self.gate, self.directory / "probe"]
            self.assertEqual(len(handles), 15)
            for fd, path in zip(handles, expected):
                self.assertTrue(os.path.samestat(os.fstat(fd), os.stat(path)))
        self.assertEqual(coordinator.recvmsg(16, 256)[:3], (b"", [], 0))
        self.assertIsNone(process.poll())
        self.assertEqual(os.fstat(output.fileno()).st_size, 0)

    def test_live_release_uses_held_bytes_and_only_stdio(self):
        self.require_transport()
        with self.start() as (s, p, out):
            self.observe(s, p, out)
            # Replace the pathname after evidence, leaving the held inode
            # intact. This test fixture allows a writer that the OCI RO root
            # excludes. The kernel must execute the original open inode.
            replacement = self.directory / "replacement"
            # A different native x86-64 ELF exits 1. A path-binding regression
            # must never offer an unknown file format to the machine's registry.
            replacement.write_bytes(helper.native_elf(bytes.fromhex("bf01000000b83c0000000f05")))
            replacement.chmod(0o700)
            replacement.replace(self.directory / "probe")
            s.sendall(b"OCI1RUN")
            s.shutdown(socket.SHUT_WR)
            self.assertEqual(p.wait(timeout=3), 0)
            out.seek(0)
            self.check_payload_output(out.read(513))

    def check_payload_output(self, data):
        self.assertTrue(data.endswith(b"gate-test-marker\n"))
        rows = data.removesuffix(b"gate-test-marker\n")
        names = []
        while rows:
            length = int.from_bytes(rows[16:18], "little")
            self.assertTrue(20 <= length <= len(rows))
            names.append(rows[19:length].split(b"\0", 1)[0])
            rows = rows[length:]
        self.assertCountEqual(names, [b".", b"..", b"0", b"1", b"2", b"3"])

    def test_refuses_invalid_duplicate_truncated_missing_or_extra_rights(self):
        self.require_transport()
        for packets in ([], [b""], [b"OCI1RU"], [b"OCI1RUX"], [b"OCI1RUNx"],
                        [b"OCI1RUN"] * 2, [b"OCI1RUN", b""], ["rights"]):
            with self.subTest(packets=packets), self.start() as (s, p, out):
                self.observe(s, p, out)
                for packet in packets:
                    if packet == "rights":
                        s.sendmsg([b"OCI1RUN"], [(socket.SOL_SOCKET, socket.SCM_RIGHTS,
                                                 array("i", [out.fileno()]))])
                    else:
                        s.send(packet)
                s.shutdown(socket.SHUT_WR)
                self.assertNotEqual(p.wait(timeout=3), 0)
                self.assertEqual(os.fstat(out.fileno()).st_size, 0)

    def test_timeout_and_coordinator_loss_refuse(self):
        self.require_transport()
        for lost in (True, False):
            with self.subTest(lost=lost), self.start() as (s, p, out):
                self.observe(s, p, out)
                if lost:
                    s.close()
                self.assertNotEqual(p.wait(timeout=6), 0)
                self.assertEqual(os.fstat(out.fileno()).st_size, 0)

    def test_rejects_unexpected_sparse_inherited_descriptor(self):
        self.require_transport()
        with self.start(extra_fd=True) as (s, p, out):
            self.assertNotEqual(p.wait(timeout=3), 0)
            self.assertEqual(s.recvmsg(16, 256)[:3], (b"", [], 0))
            self.assertEqual(os.fstat(out.fileno()).st_size, 0)


if __name__ == "__main__":
    unittest.main()

"""Exercise the private observation protocol and kernel-object checks without OCI."""

import array
import errno
from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import oci_fixture_observer as observer


class ProtocolTests(unittest.TestCase):
    def setUp(self):
        self.resources = ExitStack()
        self.addCleanup(self.resources.close)
        try:
            self.host, self.sender = observer.socket_pair()
        except PermissionError as error:
            if error.errno == errno.EPERM and os.environ.get("GITHUB_ACTIONS") != "true":
                self.skipTest("managed host refuses SO_PASSCRED")
            raise
        self.resources.enter_context(self.host)
        self.resources.enter_context(self.sender)
        base = Path(self.resources.enter_context(tempfile.TemporaryDirectory()))
        self.fds = []
        for name in observer.FD_NAMES:
            path = base / name
            path.touch()
            self.fds.append(self.resources.enter_context(path.open("rb")).fileno())

    def send(self, packet=None, rights=None):
        fds = self.fds if rights is None else rights
        anc = [(socket.SOL_SOCKET, socket.SCM_RIGHTS, array.array("i", fds))] if fds else []
        self.sender.sendmsg([observer.EVIDENCE if packet is None else packet], anc)

    def test_accepted_descriptors_are_same_objects_and_closed_with_attempt(self):
        self.send()
        self.sender.shutdown(socket.SHUT_WR)
        with ExitStack() as received:
            descriptors = observer.receive(received, self.host, os.getpid())
            self.assertEqual(tuple(descriptors), observer.FD_NAMES)
            for expected, actual in zip(self.fds, descriptors.values(), strict=True):
                self.assertNotEqual(expected, actual)
                self.assertTrue(os.path.samestat(os.fstat(expected), os.fstat(actual)))
                self.assertFalse(os.get_inheritable(actual))
        for fd in descriptors.values():
            with self.assertRaises(OSError):
                os.fstat(fd)

    def test_inherited_endpoint_names_the_sending_child(self):
        # Both endpoints were created in the parent. SO_PEERCRED would accept
        # the wrong PID, while recvmsg reports the live sender of this record.
        pid = os.fork()
        if pid == 0:
            try:
                self.host.close()
                self.send()
                self.sender.shutdown(socket.SHUT_WR)
                os._exit(0)
            except BaseException:
                os._exit(1)
        self.addCleanup(os.waitpid, pid, 0)
        with ExitStack() as received, self.assertRaisesRegex(observer.ObserverError, "^helper_sender$"):
            observer.receive(received, self.host, os.getpid())

    def test_invalid_records_close_every_received_descriptor(self):
        variants = (
            (b"", self.fds, "helper_packet_layout"),
            (b"OCI2OBS", self.fds, "helper_packet_layout"),
            (observer.EVIDENCE * 3, self.fds, "helper_packet_malformed"),
            (observer.EVIDENCE, [], "helper_packet_layout"),
            (observer.EVIDENCE, self.fds[:-1], "helper_packet_layout"),
            (observer.EVIDENCE, self.fds + self.fds, "helper_packet_malformed"),
            (observer.EVIDENCE, [self.fds[0]] * len(self.fds), "helper_duplicate_object"),
        )
        for packet, rights, expected in variants:
            with self.subTest(expected=expected, count=len(rights)):
                host, sender = observer.socket_pair()
                with host, sender:
                    anc = [(socket.SOL_SOCKET, socket.SCM_RIGHTS, array.array("i", rights))] if rights else []
                    sender.sendmsg([packet], anc)
                    sender.shutdown(socket.SHUT_WR)
                    before = os.listdir("/proc/self/fd")
                    with ExitStack() as received, self.assertRaisesRegex(observer.ObserverError, "^" + expected + "$"):
                        observer.receive(received, host, os.getpid())
                    self.assertCountEqual(os.listdir("/proc/self/fd"), before)

    def test_zero_length_frame_with_credentials_is_not_eof(self):
        self.send()
        self.sender.send(b"")
        self.sender.shutdown(socket.SHUT_WR)
        with ExitStack() as received, self.assertRaisesRegex(observer.ObserverError, "^helper_trailing_packet$"):
            observer.receive(received, self.host, os.getpid())

    def test_trailing_descriptors_are_closed_even_on_refusal(self):
        self.send()
        self.send()
        self.sender.shutdown(socket.SHUT_WR)
        before = os.listdir("/proc/self/fd")
        with ExitStack() as received, self.assertRaisesRegex(observer.ObserverError, "^helper_trailing_packet$"):
            observer.receive(received, self.host, os.getpid())
        self.assertCountEqual(os.listdir("/proc/self/fd"), before)

    def test_no_evidence_and_no_write_shutdown_expire_independently(self):
        with ExitStack() as received, self.assertRaisesRegex(observer.ObserverError, "^helper_channel_deadline$"):
            observer.receive(received, self.host, os.getpid(), seconds=0.01)
        self.send()
        with ExitStack() as received, self.assertRaisesRegex(observer.ObserverError, "^helper_channel_deadline$"):
            observer.receive(received, self.host, os.getpid(), seconds=0.01)


class KernelObjectTests(unittest.TestCase):
    def test_substituted_image_inode_and_digest_each_refuse(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as fds:
            root = Path(tmp)
            original = b"fixed synthetic fixture bytes"
            digest = hashlib.sha256(original).hexdigest()
            (root / "gate").write_bytes(original)
            (root / "other").write_bytes(original)
            directory = os.open(root, os.O_DIRECTORY)
            fds.callback(os.close, directory)
            gate = fds.enter_context((root / "gate").open("rb"))
            substitute = fds.enter_context((root / "other").open("rb"))
            observer.verified_file(directory, "gate", digest, root, gate.fileno())
            with self.assertRaisesRegex(observer.ObserverError, "^helper_image_identity$"):
                observer.verified_file(directory, "gate", digest, root, substitute.fileno())
            (root / "gate").write_bytes(b"changed")
            with self.assertRaisesRegex(observer.ObserverError, "^helper_image_digest$"):
                observer.verified_file(directory, "gate", digest, root, gate.fileno())

    def test_host_namespace_refused_in_place_of_held_child_namespace(self):
        with open("/proc/self/ns/mnt", "rb", buffering=0) as namespace:
            with self.assertRaisesRegex(observer.ObserverError, "^helper_namespace_mnt$"):
                observer.check_namespaces({"mnt": namespace.fileno()})

    def test_membership_and_proc_must_belong_to_original_live_pidfd(self):
        with ExitStack() as stack:
            pidfd = os.pidfd_open(os.getpid())
            stack.callback(os.close, pidfd)
            proc = os.open("/proc/self", os.O_DIRECTORY)
            stack.callback(os.close, proc)
            actual = observer.kernel_record(proc, "cgroup", 4096).decode().strip().removeprefix("0::")
            self.assertEqual(observer.check_live(pidfd, proc, actual), os.getpid())
            with self.assertRaisesRegex(observer.ObserverError, "^helper_cgroup_membership$"):
                observer.check_live(pidfd, proc, actual + "/different")
            wrong_proc = os.open("/proc", os.O_DIRECTORY)
            stack.callback(os.close, wrong_proc)
            with self.assertRaisesRegex(observer.ObserverError, "^helper_proc_identity$"):
                observer.check_live(pidfd, wrong_proc, actual)
            child = subprocess.Popen([sys.executable, "-I", "-c", "pass"])
            try:
                exited = os.pidfd_open(child.pid)
                stack.callback(os.close, exited)
            finally:
                child.wait(timeout=3)
            with self.assertRaisesRegex(observer.ObserverError, "^helper_init_exited$"):
                observer.check_live(exited, proc, actual)

    def test_credential_and_filter_records_must_be_complete(self):
        uid, gid = os.getuid(), os.getgid()
        fields = ["NSpid: 123 1", "NoNewPrivs: 1", "Seccomp: 2", "Seccomp_filters: 2", "Groups:",
                  "Uid: " + " ".join([str(uid)] * 4), "Gid: " + " ".join([str(gid)] * 4)]
        fields += [key + ": 0000000000000000" for key in ["CapEff", "CapPrm", "CapInh", "CapBnd", "CapAmb"]]
        status = ("\n".join(fields) + "\n").encode()
        for data, code in ((status, None), (status.replace(b"CapAmb: 0", b"CapAmb: 1"), "helper_capabilities"),
                           (status.replace(b"Seccomp_filters: 2", b"Seccomp_filters: 1"), "helper_syscall_boundary"),
                           (status + b"CapEff: 0\n", "helper_status_malformed"),
                           (status.replace(b"Uid: ", b"Uid: 999 "), "helper_uid"),
                           (status.replace(b"Gid: ", b"Gid: 999 "), "helper_gid"),
                           (status.replace(b"Groups:\n", f"Groups: {gid + 1}\n".encode()), "helper_supplementary_groups"),
                           (status.replace(b"Groups:\n", b""), "helper_supplementary_groups"),
                           (status.replace(b"Groups:\n", f"Groups: {gid}\n".encode()), None),
                           (status.replace(b"NSpid: 123 1", b"NSpid: 123"), "helper_init_identity")):
            with self.subTest(code=code), patch.object(observer, "kernel_record", side_effect=[
                    f"0 {uid} 1\n".encode(), f"0 {gid} 1\n".encode(), data]):
                if code:
                    with self.assertRaisesRegex(observer.ObserverError, "^" + code + "$"):
                        observer.check_credentials(-1, 123)
                else:
                    observer.check_credentials(-1, 123)

    def test_shared_and_writable_mounts_and_incomplete_mount_records(self):
        mounts = (b"1 9 0:1 / / ro - ext4 private rw\n"
                  b"2 1 0:2 / /proc ro,nosuid,nodev,noexec - proc proc rw\n"
                  b"3 1 0:3 / /dev rw,nosuid,noexec - tmpfs tmpfs rw,size=65536\n"
                  b"4 1 0:4 / /formats ro,nosuid,nodev,noexec - binfmt_misc binfmt_misc rw\n")
        self.assertEqual(observer.check_mounts(mounts, False)[b"/formats"], b"4")
        for bad in (mounts.replace(b"/ ro -", b"/ rw -"), mounts.replace(b"/ ro -", b"/ ro shared:1 -"),
                    mounts.replace(b"/proc ro", b"/proc rw"), mounts.replace(b"binfmt_misc", b"cgroup2"),
                    mounts.replace(b"nodev,", b""), mounts + b"malformed",
                    mounts + b"5 2 8:1 / /proc/extra rw - ext4 unrelated rw\n",
                    mounts + b"5 3 0:5 / /dev/shm rw - tmpfs tmpfs rw\n",
                    mounts + b"5 4 8:1 / /formats/register rw - ext4 unrelated rw\n",
                    mounts + b"5 2 0:5 / /proc/sys rw - tmpfs tmpfs rw\n",
                    mounts + b"5 2 8:1 / /proc/sys ro - ext4 unrelated ro\n",
                    mounts + b"5 2 0:5 / /proc/keys rw - devtmpfs devtmpfs rw\n",
                    mounts + b"5 2 0:5 / /dev/null rw - devtmpfs devtmpfs rw\n"):
            with self.subTest(bad=bad), self.assertRaises(observer.ObserverError):
                observer.check_mounts(bad, False)
        with self.assertRaisesRegex(observer.ObserverError, "^helper_required_mount$"):
            observer.check_mounts(mounts, True)

    def test_device_and_network_substitutions(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as fds:
            root = Path(tmp)
            (root / "dev").mkdir()
            directory = os.open(root, os.O_DIRECTORY)
            fds.callback(os.close, directory)
            (root / "dev/fd").symlink_to("/proc/self/fd")
            mounts = {b"/dev": observer.formats.mount_id(directory)}
            with self.assertRaisesRegex(observer.ObserverError, "^helper_dev_tmpfs$"):
                observer.check_devices(directory, mounts)
            with patch.object(os, "fstatvfs") as usage:
                usage.return_value.f_blocks = 16
                usage.return_value.f_frsize = 4096
                observer.check_devices(directory, mounts)
                with self.assertRaisesRegex(observer.ObserverError, "^helper_device_mount$"):
                    observer.check_devices(directory, {**mounts, b"/dev/null": b"777"})
                (root / "dev/unrelated").symlink_to("/proc/self/fd")
                with self.assertRaisesRegex(observer.ObserverError, "^helper_device_link$"):
                    observer.check_devices(directory, mounts)
        network = (b"Inter-| Receive | Transmit\n"
                   b"face | bytes packets errs drop fifo frame compressed multicast"
                   b" | bytes packets errs drop fifo colls carrier compressed\n"
                   b"lo:" + b" 0" * 16 + b"\n")
        observer.check_network(network)
        with self.assertRaisesRegex(observer.ObserverError, "^helper_network_interfaces$"):
            observer.check_network(network.replace(b"lo:", b"eth0:"))
        with self.assertRaisesRegex(observer.ObserverError, "^helper_network_record$"):
            observer.check_network(network + b"eth0:" + b" 0" * 16 + b"\n")


    def test_existing_proc_paths_must_be_effectively_masked(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as held:
            root = Path(tmp)
            (root / "proc").mkdir()
            fd = os.open(root, os.O_DIRECTORY)
            held.callback(os.close, fd)
            # Absence is permitted for kernel-specific paths. Any existing
            # entry must match a read-only mask at that precise mount.
            observer.check_masks(fd, {})
            masked = root / "proc/sys"
            masked.mkdir()
            with self.assertRaisesRegex(observer.ObserverError, "^helper_missing_mask$"):
                observer.check_masks(fd, {})
            mounts = {b"/proc/sys": observer.formats.mount_id(fd)}
            with patch.object(os, "fstatvfs") as usage:
                usage.return_value.f_flag = 0
                with self.assertRaisesRegex(observer.ObserverError, "^helper_missing_mask$"):
                    observer.check_masks(fd, mounts)
                usage.return_value.f_flag = os.ST_RDONLY
                observer.check_masks(fd, mounts)
                (masked / "accessible").touch()
                with self.assertRaisesRegex(observer.ObserverError, "^helper_directory_mask$"):
                    observer.check_masks(fd, mounts)
                (masked / "accessible").unlink()
                (root / "proc/keys").touch()
                mounts[b"/proc/keys"] = observer.formats.mount_id(fd)
                with self.assertRaisesRegex(observer.ObserverError, "^helper_file_mask$"):
                    observer.check_masks(fd, mounts)

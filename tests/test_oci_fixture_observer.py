"""Exercise the private observation protocol and kernel-object checks without OCI."""

import array
import errno
from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import socket
import runpy
import stat
import subprocess
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import oci_fixture_observer as observer


# The bind root is a subtree of the fixture disk. The null masks and rootless
# devices share a superblock while each has a separate mount ID and parent.
MOUNTINFO = b"""51 17 8:1 /scratch/bundle/rootfs / ro,relatime - ext4 disk rw
52 51 0:44 / /proc ro,nosuid,nodev,noexec,relatime - proc proc rw
53 51 0:45 / /dev rw,nosuid,noexec,relatime - tmpfs tmpfs rw,size=64k,mode=755
54 51 0:46 / /formats ro,nosuid,nodev,noexec,relatime - binfmt_misc binfmt_misc rw
55 52 0:47 / /proc/sys ro,nodev,relatime - tmpfs tmpfs rw
56 52 0:48 / /proc/irq ro,nodev,relatime - tmpfs tmpfs rw
57 52 0:49 / /proc/bus ro,nodev,relatime - tmpfs tmpfs rw
58 52 0:6 /null /proc/keys ro,relatime - devtmpfs udev rw
59 52 0:6 /null /proc/sysrq-trigger ro,relatime - devtmpfs udev rw
60 52 0:6 /null /proc/kcore ro,relatime - devtmpfs udev rw
61 53 0:6 /null /dev/null rw,nosuid,noexec - devtmpfs udev rw
62 53 0:6 /zero /dev/zero rw,nosuid,noexec - devtmpfs udev rw
63 53 0:6 /full /dev/full rw,nosuid,noexec - devtmpfs udev rw
64 53 0:6 /random /dev/random rw,nosuid,noexec - devtmpfs udev rw
65 53 0:6 /urandom /dev/urandom rw,nosuid,noexec - devtmpfs udev rw
66 53 0:6 /tty /dev/tty rw,nosuid,noexec - devtmpfs udev rw
"""
NETWORK = (b"Inter-|   Receive                                                |  Transmit\n"
           b" face |bytes    packets errs drop fifo frame compressed multicast"
           b"|bytes    packets errs drop fifo colls carrier compressed\n"
           b"    lo:       0       0    0    0    0     0          0         0"
           b"        0       0    0    0    0     0       0          0\n")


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

    def test_mount_representation_and_parents_are_order_independent(self):
        mounts = observer.check_mounts(MOUNTINFO, False)
        self.assertEqual(mounts[b"/proc/keys"], observer.Mount(b"58", b"52", b"0:6"))
        self.assertEqual(mounts[b"/dev/null"], observer.Mount(b"61", b"53", b"0:6"))
        self.assertEqual(mounts, observer.check_mounts(b"\n".join(reversed(MOUNTINFO.splitlines())), False))
        self.assertEqual(mounts, observer.check_mounts(MOUNTINFO.replace(b" - ", b" unbindable - "), False))
        observer.check_mounts(MOUNTINFO.replace(b"51 17", b"51 51"), False)
        observer.check_mounts(MOUNTINFO.replace(b"51 17", b"51 0"), False)
        observer.check_mounts(MOUNTINFO.replace(b"/formats ro,", b"/formats rw,"), True)

    def test_each_mount_refusal_has_a_fixed_diagnostic(self):
        substitutions = [
            (b"51 17", b"51 52", "helper_mount_parent_root"),
            (b"52 51", b"52 53", "helper_mount_parent_proc"),
            (b"61 53", b"61 51", "helper_mount_parent_device"),
            (b"58 52", b"58 53", "helper_mount_parent_file_mask"),
            (b"52 51", b"51 51", "helper_mount_duplicate_id_proc"),
            (b"52 51", b"! 51", "helper_mount_record"),
            (b"/ /dev rw,", b"/subtree /dev rw,", "helper_mount_subdirectory_dev"),
            (b"/proc/keys ro,", b"/proc/keys rw,", "helper_mount_access_file_mask"),
            (b" / ro,", b" / rw,", "helper_mount_access_root"),
            (b" / ro,", b" / ro,rw,", "helper_mount_access_root"),
            (b" / ro,", b" / ro,ro,", "helper_mount_access_root"),
            (b" / ro,", b" / ", "helper_mount_access_root"),
            (b"tmpfs tmpfs rw,size", b"tmpfs tmpfs ro,size", "helper_mount_access_dev"),
            (b"disk rw", b"disk ro,rw", "helper_mount_access_root"),
            (b"disk rw", b"disk relatime", "helper_mount_access_root"),
            (b"/proc ro,nosuid,", b"/proc ro,", "helper_mount_flags_proc"),
            (b"/dev/null rw,nosuid,", b"/dev/null rw,", "helper_mount_flags_device"),
            (b"- ext4", b"shared:25 - ext4", "helper_mount_shared_root"),
            (b"- proc proc", b"master:7 propagate_from:9 - proc proc", "helper_mount_master_proc"),
            (b"- ext4", b"propagate_from:9 - ext4", "helper_mount_propagate_from_root"),
            (b"- ext4", b"unbindable shared:7 - ext4", "helper_mount_shared_root"),
            (b"- ext4", b"unbindable private-sentinel - ext4", "helper_mount_optional_root"),
            (b"- ext4", b"shared:malformed - ext4", "helper_mount_optional_root"),
            (b"- ext4", b"unbindable unbindable - ext4", "helper_mount_optional_root"),
            (b"- ext4", b"- cgroup2", "helper_mount_prohibited_cgroup2_root"),
            (b"- proc proc", b"- tmpfs proc", "helper_mount_filesystem_proc"),
            (b"/proc/sys ro,nodev,relatime - tmpfs", b"/proc/sys ro,nodev,relatime - ext4",
             "helper_mount_filesystem_directory_mask"),
            (b"/proc/sys ro,", b"/proc/sys rw,", "helper_mount_access_directory_mask"),
            (b"/proc/keys ro,relatime - devtmpfs", b"/proc/keys ro,relatime - proc", "helper_mount_filesystem_file_mask"),
            (b"binfmt_misc binfmt_misc", b"cgroup2 cgroup", "helper_mount_prohibited_cgroup2_registry"),
            (b"/proc/irq", b"/proc/extra", "helper_unexpected_mount"),
            (b"/proc/irq", b"/dev/shm", "helper_unexpected_mount"),
            (b"/proc/irq", b"/formats/register", "helper_unexpected_mount"),
            (b"/dev/tty", b"/dev/private-sentinel", "helper_unexpected_mount"),
        ]
        for source, replacement, code in substitutions:
            self.assertIn(source, MOUNTINFO)
            with self.subTest(code=code), self.assertRaisesRegex(observer.ObserverError, "^" + code + "$"):
                observer.check_mounts(MOUNTINFO.replace(source, replacement), False)
        with self.assertRaisesRegex(observer.ObserverError, "^helper_mount_access_registry$"):
            observer.check_mounts(MOUNTINFO, True)
        with self.assertRaisesRegex(observer.ObserverError, "^helper_required_mount$"):
            observer.check_mounts(MOUNTINFO[:MOUNTINFO.index(b"66 53")], False)

    def test_hidden_layers_and_duplicate_destinations_refuse_in_either_order(self):
        for parent, code in [(b"52", "stack"), (b"51", "duplicate_point")]:
            extra = b"71 " + parent + b" 0:70 / /proc ro,nosuid,nodev,noexec - proc proc rw\n"
            for rows in (MOUNTINFO + extra, extra + MOUNTINFO):
                with self.subTest(code=code), self.assertRaisesRegex(observer.ObserverError,
                                                                     "^helper_mount_" + code + "_proc$"):
                    observer.check_mounts(rows, False)

    def test_network_accepts_the_kernel_header_and_only_loopback(self):
        observer.check_network(NETWORK)
        with self.assertRaisesRegex(observer.ObserverError, "^helper_network_interfaces$"):
            observer.check_network(NETWORK.replace(b"lo:", b"eth0:"))
        with self.assertRaisesRegex(observer.ObserverError, "^helper_network_interfaces$"):
            observer.check_network(NETWORK.replace(b"lo:       0", b"lo:"))
        with self.assertRaisesRegex(observer.ObserverError, "^helper_network_interfaces$"):
            observer.check_network(NETWORK + b"eth0: 0\n")
        with self.assertRaisesRegex(observer.ObserverError, "^helper_network_record$"):
            observer.check_network(NETWORK.replace(b"multicast", b"unrecognised"))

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
            dev = os.fstat(fd).st_dev
            mount = observer.Mount(observer.formats.mount_id(fd), b"1", f"{os.major(dev)}:{os.minor(dev)}".encode())
            mounts = {b"/proc/sys": mount}
            with patch.object(os, "fstatvfs") as usage:
                usage.return_value.f_flag = 0
                with self.assertRaisesRegex(observer.ObserverError, "^helper_mask_writable$"):
                    observer.check_masks(fd, mounts)
                usage.return_value.f_flag = os.ST_RDONLY
                observer.check_masks(fd, mounts)
                (masked / "accessible").touch()
                with self.assertRaisesRegex(observer.ObserverError, "^helper_directory_mask$"):
                    observer.check_masks(fd, mounts)
                (masked / "accessible").unlink()
                (root / "proc/keys").touch()
                mounts[b"/proc/keys"] = mount
                with self.assertRaisesRegex(observer.ObserverError, "^helper_file_mask$"):
                    observer.check_masks(fd, mounts)


class MountedFixture:
    """Ordinary files with simulated mount metadata. No mounts or device nodes are created."""

    def __init__(self, stack, base, ancestor, load=None):
        self.root = base / "rootfs"
        self.root.mkdir()
        self.payload = "/leader" if load else "/sample" if ancestor else "/probe"
        scripts = Path(observer.__file__).parent
        marker = runpy.run_path(str(scripts / "isolation-runtime-feasibility.py"))["marker_elf"]()
        observer.formats.populate(self.root, ancestor, marker, load)
        proc = self.root / "proc"
        dev = self.root / "dev"
        dev.mkdir()
        (proc / "1/net").mkdir(parents=True)
        (proc / "1/attr/apparmor").mkdir(parents=True)
        self.data = MOUNTINFO.replace(b"/formats ro,", b"/formats rw,") if ancestor else MOUNTINFO
        if load:
            self.data += b"80 51 0:88 / /scratch rw,nosuid,nodev,noexec - tmpfs tmpfs rw\n"
        self.table = proc / "1/mountinfo"
        self.table.write_bytes(self.data)
        (proc / "1/net/dev").write_bytes(NETWORK)
        (proc / "1/attr/apparmor/current").write_bytes(b"crun (unconfined)\n")
        ino = (self.root / "gate").stat().st_ino
        (proc / "1/maps").write_bytes(f"400000-401000 r-xp 00000000 08:01 {ino} /gate\n".encode())
        for name in ("sys", "irq", "bus"):
            (proc / name).mkdir()
        for path in observer.MASKED_FILES:
            (self.root / path[1:]).touch()
        for name in observer.DEVICES:
            (dev / name).touch()
        for name, target in observer.DEVICE_LINKS.items():
            (dev / name).symlink_to(target)
        (dev / "pts").mkdir()

        # Keep the kernel-object observations independent of edits to the
        # received table. Rootless binds and null masks have different mount
        # IDs even where stat reports exactly the same character-device inode.
        metadata = {}
        self.mount_ids = {}
        rows, readonly = {}, set()
        for line in self.data.splitlines():
            ident, _, number, _, path, flags, *_ = line.split()
            if b"ro" in flags.split(b","):
                readonly.add(ident)
            major, minor = map(int, number.split(b":"))
            rows[self.root / path.decode().lstrip("/")] = (ident, os.makedev(major, minor))
        self.device_nodes = {}
        for name, (major, minor) in observer.DEVICES.items():
            self.device_nodes[name] = SimpleNamespace(st_mode=stat.S_IFCHR | 0o666, st_dev=os.makedev(0, 6),
                                                      st_ino=100 + minor + major * 256, st_rdev=os.makedev(major, minor))
        real_stat, real_fstat = os.stat, os.fstat
        for path in (self.root, *self.root.rglob("*")):
            st = path.lstat()
            ident, device = next(rows[p] for p in (path, *path.parents) if p in rows)
            key = (st.st_dev, st.st_ino)
            self.mount_ids[key] = ident
            if path.parent == dev and path.name in self.device_nodes:
                metadata[key] = self.device_nodes[path.name]
            elif path.parent == proc and path.is_file():
                metadata[key] = self.device_nodes["null"]
            else:
                metadata[key] = SimpleNamespace(st_dev=device, st_ino=st.st_ino, st_mode=st.st_mode,
                                                st_nlink=st.st_nlink, st_size=st.st_size)

        def guest_stat(st):
            return metadata.get((st.st_dev, st.st_ino), st)

        def stat_path(path, *args, **kwargs):
            if isinstance(path, (str, bytes)):
                name = os.fsdecode(path)
                if name == "/dev":
                    return SimpleNamespace(st_dev=os.makedev(0, 6))
                if name.startswith("/dev/") and name[5:] in self.device_nodes:
                    return self.device_nodes[name[5:]]
            return guest_stat(real_stat(path, *args, **kwargs))

        def mount_id(fd):
            st = real_fstat(fd)
            return self.mount_ids[st.st_dev, st.st_ino]

        self.capacity = 65536
        self.scratch_inodes = 16
        def statvfs(fd):
            if mount_id(fd) == b"80":
                return SimpleNamespace(f_blocks=8, f_frsize=4096, f_files=self.scratch_inodes, f_flag=0)
            return SimpleNamespace(f_blocks=self.capacity // 4096, f_frsize=4096,
                                   f_flag=os.ST_RDONLY if mount_id(fd) in readonly else 0)

        paths = {"root": self.root, "formats": self.root / "formats", "exe": self.root / "gate",
                 "payload": self.root / self.payload[1:], "network": proc / "1/net/dev",
                 "label": proc / "1/attr/apparmor/current", "maps": proc / "1/maps", "mountinfo": self.table}
        for name in observer.NAMESPACE_TYPES:
            paths[name] = base / name
            paths[name].touch()
        self.fds = {}
        for name, path in paths.items():
            self.fds[name] = os.open(path, os.O_RDONLY | os.O_CLOEXEC)
            stack.callback(os.close, self.fds[name])
        stack.enter_context(patch.object(os, "stat", side_effect=stat_path))
        stack.enter_context(patch.object(os, "fstat", side_effect=lambda fd: guest_stat(real_fstat(fd))))
        stack.enter_context(patch.object(os, "fstatvfs", side_effect=statvfs))
        stack.enter_context(patch.object(observer.formats, "mount_id", side_effect=mount_id))


class ObservationSequenceTests(unittest.TestCase):
    def test_complete_mounted_observation_and_substitutions(self):
        for ancestor, load in ((False, None), (True, None), (False, "streams")):
            with self.subTest(ancestor=ancestor, load=load), tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
                fixture = MountedFixture(stack, Path(tmp), ancestor, load)
                pid, uid, gid = os.getpid(), os.getuid(), os.getgid()
                proc = os.open("/proc/self", os.O_DIRECTORY)
                stack.callback(os.close, proc)
                pidfd = os.pidfd_open(pid)
                stack.callback(os.close, pidfd)
                membership = observer.kernel_record(proc, "cgroup", 4096).decode().strip().removeprefix("0::")

                # The wire record carries real read-only FDs. Model recvmsg's
                # ancillary delivery, nsfs ioctls and the held init's proc status.
                # Socketpair tests above independently exercise kernel delivery.
                kinds = {os.fstat(fixture.fds[n]).st_ino: k for n, k in observer.NAMESPACE_TYPES.items()}
                def ns_ioctl(fd, operation):
                    kind = kinds[os.fstat(fd).st_ino]
                    if operation == observer.NS_GET_NSTYPE:
                        return kind
                    self.assertEqual(operation, observer.NS_GET_USERNS)
                    return os.dup(fixture.fds["user"])

                creds = (f"NSpid: {pid} 1\nUid: {uid} {uid} {uid} {uid}\nGid: {gid} {gid} {gid} {gid}\n"
                         f"Groups: {gid}\nNoNewPrivs: 1\nSeccomp: 2\nSeccomp_filters: 2\n"
                         "CapEff: 0\nCapPrm: 0\nCapAmb: 0\nCapInh: 0\nCapBnd: 0\n").encode()
                records = {"uid_map": f"0 {uid} 1\n".encode(), "gid_map": f"0 {gid} 1\n".encode(), "status": creds}
                read_kernel = observer.kernel_record
                def kernel_record(directory, name, limit):
                    if directory == proc and name in records:
                        return records[name]
                    return read_kernel(directory, name, limit)

                stack.enter_context(patch.object(observer.fcntl, "ioctl", side_effect=ns_ioctl))
                stack.enter_context(patch.object(observer, "kernel_record", side_effect=kernel_record))
                def observe():
                    channel = Mock(spec=socket.socket, family=socket.AF_UNIX)
                    channel.getsockopt.side_effect = [socket.SOCK_SEQPACKET, 1]
                    channel.gettimeout.return_value = None
                    rights = array.array("i", [os.dup(fixture.fds[n]) for n in observer.FD_NAMES])
                    control = [(socket.SOL_SOCKET, socket.SCM_RIGHTS, rights.tobytes()),
                               (socket.SOL_SOCKET, socket.SCM_CREDENTIALS, observer.UCRED.pack(pid, uid, gid))]
                    channel.recvmsg.side_effect = [(observer.EVIDENCE, control, 0, None), (b"", [], 0, None)]
                    with ExitStack() as received:
                        fds = observer.observe(received, channel, pid, proc, fixture.root,
                                               fixture.payload, membership, pidfd, 2, load)
                        self.assertEqual(list(fds), list(observer.FD_NAMES))

                observe()
                if load:
                    fixture.scratch_inodes += 1
                    with self.assertRaisesRegex(observer.ObserverError, "^scratch_budget$"):
                        observe()
                    fixture.scratch_inodes -= 1
                    (fixture.root / "leader").chmod(0o700)
                    with (fixture.root / "leader").open("ab") as changed:
                        changed.write(b"changed")
                    with self.assertRaisesRegex(observer.ObserverError, "^helper_image_digest$"):
                        observe()
                    continue
                for before, after, code in (
                        (b"55 52", b"155 52", "helper_mask_mount_identity"),
                        (b"61 53", b"161 53", "helper_device_mount"),
                        (b"52 51 0:44", b"52 51 0:84", "helper_proc_mount_identity"),
                        (b"54 51 0:46", b"54 51 0:86", "helper_registry_mount_identity"),
                        (b"51 17 8:1", b"51 17 8:2", "helper_root_mount_identity"),
                        (b"55 52 0:47", b"55 52 0:87", "helper_mask_mount_identity"),
                        (b"61 53 0:6", b"61 53 0:7", "helper_device_mount"),
                        (b"53 51 0:45", b"53 51 0:85", "helper_dev_mount_identity"),
                        (b"- ext4", b"shared:31 - ext4", "helper_mount_shared_root"),
                        (b"61 53", b"61 52", "helper_mount_parent_device")):
                    fixture.table.write_bytes(fixture.data.replace(before, after))
                    with self.subTest(code=code), self.assertRaisesRegex(observer.ObserverError, "^" + code + "$"):
                        observe()
                fixture.table.write_bytes(fixture.data + b"71 52 0:70 / /proc ro,nosuid,nodev,noexec - proc proc rw\n")
                with self.assertRaisesRegex(observer.ObserverError, "^helper_mount_stack_proc$"):
                    observe()
                fixture.table.write_bytes(fixture.data)
                fixture.capacity *= 2
                with self.assertRaisesRegex(observer.ObserverError, "^helper_dev_tmpfs$"):
                    observe()
                fixture.capacity //= 2
                stat_path = os.stat
                def shared_dev(path, *args, **kwargs):
                    if path == "/dev":
                        return SimpleNamespace(st_dev=os.makedev(0, 45))
                    return stat_path(path, *args, **kwargs)
                with patch.object(os, "stat", side_effect=shared_dev):
                    with self.assertRaisesRegex(observer.ObserverError, "^helper_dev_host_filesystem$"):
                        observe()
                extra = fixture.root / "dev/pts/extra"
                extra.touch()
                with self.assertRaisesRegex(observer.ObserverError, "^helper_device_directory$"):
                    observe()
                extra.unlink()
                with patch.dict(fixture.device_nodes, null=fixture.device_nodes["zero"]):
                    with self.assertRaisesRegex(observer.ObserverError, "^helper_file_mask$"):
                        observe()
                with patch.dict(fixture.device_nodes, tty=fixture.device_nodes["zero"]):
                    with self.assertRaisesRegex(observer.ObserverError, "^helper_device$"):
                        observe()
                link = fixture.root / "dev/fd"
                link.rename(fixture.root / "dev/extra")
                with self.assertRaisesRegex(observer.ObserverError, "^helper_device_inventory$"):
                    observe()
                (fixture.root / "dev/extra").rename(link)
                with patch.object(os, "readlink", return_value="/unreviewed"):
                    with self.assertRaisesRegex(observer.ObserverError, "^helper_device_link$"):
                        observe()

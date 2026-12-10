"""Deterministic format controls. No kernel registrations or workload launches."""

from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import oci_fixture_formats as formats  # noqa: E402


class FormatControls(unittest.TestCase):
    def test_native_probe_source_to_elf(self):
        with tempfile.TemporaryDirectory() as directory:
            obj = str(Path(directory) / "probe.o")
            code = Path(directory) / "probe.text"
            env = {"LC_ALL": "C"}
            subprocess.run(["/usr/bin/as", "--64", "-o", obj, str(SCRIPTS / "oci-format-probe.S")],
                           env=env, check=True, timeout=30)
            result = subprocess.run(["/usr/bin/readelf", "-r", obj], env=env, capture_output=True,
                                    check=True, timeout=30)
            self.assertEqual(result.stdout.strip(), b"There are no relocations in this file.")
            subprocess.run(["/usr/bin/objcopy", "-O", "binary", "--only-section=.text", obj, str(code)],
                           env=env, check=True, timeout=30)
            self.assertEqual(formats.PROBE_TEXT, code.read_bytes())
        self.assertEqual(hashlib.sha256(formats.probe_elf()).hexdigest(), formats.PROBE_SHA256)
        for line in formats.NEGATIVE.splitlines(keepends=True):
            self.assertIn(line, formats.PROBE_TEXT)
        self.assertNotIn(formats.POSITIVE, formats.NEGATIVE)

    def test_host_magic_mask_offset_and_extension(self):
        prefix = b"enabled\ninterpreter /trusted/test\nflags: F\n"
        records = {"status": b"enabled\n", "magic": prefix + b"offset 0\nmagic 7f454c46\n",
                   "ext": prefix + b"extension .test\n"}
        executables = {b"/sample": formats.SAMPLE}
        formats.exclude_host_match(records, executables)
        matched = formats.SAMPLE[1:3].hex().encode()
        for body in (b"offset 1\nmagic " + matched, b"offset 1\nmagic 0000\nmask 0000",
                     b"offset 255\nmagic 0000", b"offset -1\nmagic 00", b"unknown format"):
            with self.subTest(body=body), self.assertRaises(ValueError):
                formats.exclude_host_match({**records, "extra": prefix + body + b"\n"}, executables)

    def test_native_magic_short_elf_padding_and_extensions(self):
        prefix = b"enabled\ninterpreter /test\nflags: \n"
        images = {b"/sample": formats.SAMPLE, b"/probe": formats.probe_elf(), b"/short": b"X"}
        for rule in (b"offset 0\nmagic 7f454c46", b"offset 0\nmagic 5800", b"extension .test"):
            with self.subTest(rule=rule), self.assertRaisesRegex(formats.FormatError, "host_format_collision"):
                formats.exclude_host_match({"test": prefix + rule + b"\n"}, {**images, b"/renamed.test": b"Z"})
        formats.exclude_host_match({"test": prefix + b"extension .test\n"}, images)

    def test_global_registry_kernel_refused_before_open(self):
        old_wsl = SimpleNamespace(machine="x86_64", release="6.6.87.2-microsoft-standard-WSL2")
        with patch.object(formats.os, "uname", return_value=old_wsl), patch.object(formats.os, "open") as call:
            with ExitStack() as stack, self.assertRaisesRegex(ValueError, "unsupported_format_kernel"):
                formats.host_registry(stack)
            call.assert_not_called()

    def test_plain_directory_cannot_be_a_registry(self):
        with tempfile.TemporaryDirectory() as directory:
            fd = os.open(directory, formats.DIR)
            try:
                with self.assertRaisesRegex(ValueError, "registry_filesystem"):
                    formats.verify_empty(fd)
            finally:
                os.close(fd)

    def test_shared_or_unproved_namespace_blocks_registration(self):
        with tempfile.TemporaryDirectory() as directory, ExitStack() as fds:
            fixture = Path(directory)
            (fixture / "ns").mkdir()
            (fixture / "root" / "formats").mkdir(parents=True)
            for entry in ("host-ns", "ns/user", "ns/mnt"):
                (fixture / entry).touch()
            root = formats.keep(fds, os.open(fixture / "root", formats.DIR))
            outer = formats.keep(fds, os.open(fixture / "host-ns", os.O_RDONLY))
            inner = formats.keep(fds, os.open(fixture / "ns/user", os.O_RDONLY))
            reg = formats.keep(fds, os.open(fixture / "root/formats", formats.DIR))
            mount = formats.keep(fds, os.open(fixture / "ns/mnt", os.O_RDONLY))
            host = formats.HostRegistry(root, outer, {})
            # Use genuine fd identities and a fixture directory on the same
            # superblock. Substitute only the kernel's namespace lineage.
            for parent, mount_owner, reported, reason in (
                    (inner, inner, reg, "wrong_user_namespace_parent"),
                    (outer, outer, reg, "mount_namespace_owner"),
                    (outer, inner, root, "registry_handle_mismatch"),
                    (outer, inner, reg, "shared_registry_superblock")):
                def relation(_fd, op):
                    return os.dup({formats.NS_GET_PARENT: parent, formats.NS_GET_USERNS: mount_owner}[op])

                handles = {"root": root, "user": inner, "mnt": mount, "formats": reported}
                with self.subTest(reason=reason), patch.object(formats.fcntl, "ioctl", side_effect=relation), \
                        patch.object(formats.os, "write") as write, ExitStack() as stack:
                    with self.assertRaisesRegex(ValueError, reason):
                        formats.ancestor_registry(stack, handles, host)
                    write.assert_not_called()

    def test_mount_id_distinguishes_alias_before_registration(self):
        with tempfile.TemporaryDirectory() as directory, ExitStack() as fds:
            fixture = Path(directory)
            (fixture / "formats").mkdir()
            root = formats.keep(fds, os.open(fixture, formats.DIR))
            reg = formats.keep(fds, os.open("formats", formats.DIR, dir_fd=root))
            host = formats.HostRegistry(root, root, {})
            handles = {"root": root, "user": root, "mnt": root, "formats": reg}
            self.assertEqual(formats.mount_id(root), formats.mount_id(reg))
            with patch.object(formats.fcntl, "ioctl", side_effect=lambda _fd, op: os.dup(root)), \
                    patch.object(formats, "mount_id", side_effect=(17, 23)), \
                    patch.object(formats.os, "write") as write, ExitStack() as stack:
                with self.assertRaisesRegex(ValueError, "registry_handle_mismatch"):
                    formats.ancestor_registry(stack, handles, host)
                write.assert_not_called()

    def test_registration_must_remain_live_while_testing_child(self):
        with patch.object(formats, "snapshot", return_value={"status": b"enabled\n"}), \
                patch.object(formats, "private_registry") as acquire, ExitStack() as stack:
            with self.assertRaisesRegex(ValueError, "ancestor_format_record"):
                formats.child_registry(stack, 4, formats.HostRegistry(5, 6, {}), formats.Registry(7, 8))
            acquire.assert_not_called()

    def test_bundle_rejects_substituted_interpreter_before_writes(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError, "interpreter_digest"):
                formats.populate(Path(directory), False, b"")
            self.assertEqual(list(Path(directory).iterdir()), [])

    def test_bundle_rejects_substituted_helper_before_writes(self):
        with tempfile.TemporaryDirectory() as directory, \
                patch.object(formats, "MARKER_SHA256", hashlib.sha256(b"marker").hexdigest()), \
                patch.object(formats.helper_image, "helper_elf", return_value=b"substitute"):
            with self.assertRaisesRegex(ValueError, "helper_digest"):
                formats.populate(Path(directory), False, b"marker")
            self.assertEqual(list(Path(directory).iterdir()), [])


if __name__ == "__main__":
    unittest.main()

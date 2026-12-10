"""Controls for a disposable ancestor and its direct OCI child on Linux x86-64."""

import ctypes
from dataclasses import dataclass
import fcntl
import hashlib
import itertools
import os
from pathlib import Path
import re
import stat
import struct


HOST = "/proc/sys/fs/binfmt_misc"
REVIEWED_KERNELS = {"7.0.0-1018-aws", "7.0.0-1020-azure"}
MAGIC = b"CI_SYNTHETIC_FORMAT_V1"
SAMPLE = MAGIC + bytes(256 - len(MAGIC))
ENTRY = "ci-oci-fixture"
ANCESTOR_ARG = "/sample"
CHILD_ARG = "/probe"
POSITIVE = b"ci-runtime-marker\n"
NEGATIVE = (b"credentials=passed\ndescriptors=stdio\nregister=erofs\nmount_namespace=denied\n"
            b"sample=enoexec\nci-workload-marker\n")
MARKER_SHA256 = "4f8a7b9e74145e495033496b8cde989db9de3d4144dc6ec9e93380a418013f59"
BINFMTFS_MAGIC = 0x42494e4d
NS_GET_USERNS = 0xb701
NS_GET_PARENT = 0xb702
DIR = os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC
READ = os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC


class FormatError(ValueError):
    """A known format-control observation with a fixed diagnostic code."""


def require(condition, code):
    if not condition:
        raise FormatError(code)


def keep(stack, fd):
    stack.callback(os.close, fd)
    return fd


def check_filesystem(fd):
    # fstatfs(2), Linux x86-64. The first signed long is f_type.
    data = (ctypes.c_long * 32)()
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.fstatfs(fd, ctypes.byref(data)) != 0:
        raise OSError(ctypes.get_errno(), "registry_statfs")
    require(data[0] == BINFMTFS_MAGIC, "registry_filesystem")


def read_member(fd, name, maximum):
    with os.fdopen(os.open(name, READ, dir_fd=fd), "rb") as stream:
        require(os.fstat(stream.fileno()).st_dev == os.fstat(fd).st_dev, "registry_member_device")
        result = stream.read(maximum + 1)
    require(len(result) <= maximum, "registry_record_size")
    return result


def snapshot(fd):
    check_filesystem(fd)
    with os.scandir(fd) as entries:
        names = {entry.name for entry in itertools.islice(entries, 67)}
    require(len(names) <= 66 and {"status", "register"} <= names, "registry_entries")
    records = {name: read_member(fd, name, 4096) for name in names if name != "register"}
    require(records["status"] in (b"enabled\n", b"disabled\n"), "registry_status")
    return records


def exclude_host_match(records, executables):
    # Linux zero-fills the 256-byte exec header, including past a short EOF.
    headers = {name: data[:256].ljust(256, b"\0") for name, data in executables.items()}
    for name, record in records.items():
        if name == "status":
            continue
        lines = record.splitlines()
        require(len(lines) >= 4 and lines[0] in (b"enabled", b"disabled")
                and lines[1].startswith(b"interpreter /") and lines[2].startswith(b"flags: "),
                "host_format_record")
        if len(lines) == 4 and re.fullmatch(rb"extension \.[^/\n]+", lines[3]):
            suffix = lines[3][len(b"extension ."):]
            require(all(not name.endswith(b"." + suffix) for name in headers), "host_format_collision")
            continue
        require(len(lines) in (5, 6) and re.fullmatch(rb"offset [0-9]{1,3}", lines[3])
                and re.fullmatch(rb"magic (?:[0-9a-f]{2})+", lines[4]), "host_format_magic")
        start = int(lines[3].split()[1])
        pattern = bytes.fromhex(lines[4][6:].decode("ascii"))
        mask = b"\xff" * len(pattern)
        if len(lines) == 6:
            require(re.fullmatch(rb"mask (?:[0-9a-f]{2})+", lines[5]), "host_format_mask")
            mask = bytes.fromhex(lines[5][5:].decode("ascii"))
        require(len(pattern) == len(mask) and start + len(pattern) <= len(SAMPLE), "host_format_range")
        for header in headers.values():
            require(any((byte ^ header[start + i]) & mask[i] for i, byte in enumerate(pattern)),
                    "host_format_collision")


def exclude_fixture_handlers(host, marker):
    # The only file opened for a header is the fixed packaged CLI. Admission
    # independently checks its installed digest and ownership before execution.
    fd = os.open("/usr/bin/crun", READ | os.O_NONBLOCK)
    try:
        require(stat.S_ISREG(os.fstat(fd).st_mode), "runtime_header_unavailable")
        runtime = os.pread(fd, 256, 0)
    finally:
        os.close(fd)
    require(len(runtime) == 256 and runtime.startswith(b"\x7fELF"), "runtime_header_unavailable")
    require(hashlib.sha256(marker).hexdigest() == MARKER_SHA256, "interpreter_digest")
    probe = probe_elf()
    require(hashlib.sha256(probe).hexdigest() == PROBE_SHA256, "format_probe_digest")
    host.verify_unchanged()
    # fexecve on crun's self-copy presents a decimal fd through /dev/fd or
    # libc's /proc/self/fd fallback. Every possible descriptor has no suffix.
    exclude_host_match(host.records, {b"/usr/bin/crun": runtime, b"/dev/fd/0": runtime,
                                      b"/proc/self/fd/0": runtime, b"/sample": SAMPLE,
                                      b"/probe": probe, b"/interpreter": marker})


@dataclass(frozen=True)
class Registry:
    fd: int
    namespace: int


@dataclass(frozen=True)
class HostRegistry(Registry):
    records: dict

    def verify_unchanged(self):
        require(os.path.samestat(os.stat(HOST), os.fstat(self.fd))
                and snapshot(self.fd) == self.records, "host_registry_changed")


def host_registry(stack):
    system = os.uname()
    require(system.machine == "x86_64" and system.release in REVIEWED_KERNELS,
            "unsupported_format_kernel")
    fd = keep(stack, os.open(HOST, DIR | os.O_NOFOLLOW))
    ns = keep(stack, os.open("/proc/self/ns/user", os.O_RDONLY | os.O_CLOEXEC))
    records = snapshot(fd)
    return HostRegistry(fd, ns, records)


def verify_empty(fd):
    require(snapshot(fd) == {"status": b"enabled\n"}, "private_registry_not_empty")


def private_registry(stack, proc_fd, parent, host, readonly):
    # proc_fd is a *held* /proc/<init> directory. Caller joins it to crun's
    # created state, the init pidfd and the original workload cgroup first.
    ns = keep(stack, os.open("ns/user", os.O_RDONLY | os.O_CLOEXEC, dir_fd=proc_fd))
    parent_ns = keep(stack, fcntl.ioctl(ns, NS_GET_PARENT))
    require(os.path.samestat(os.fstat(parent_ns), os.fstat(parent.namespace)),
            "wrong_user_namespace_parent")
    mount_ns = keep(stack, os.open("ns/mnt", os.O_RDONLY | os.O_CLOEXEC, dir_fd=proc_fd))
    mount_owner = keep(stack, fcntl.ioctl(mount_ns, NS_GET_USERNS))
    require(os.path.samestat(os.fstat(mount_owner), os.fstat(ns)), "mount_namespace_owner")
    root = keep(stack, os.open("root", DIR, dir_fd=proc_fd))
    fd = keep(stack, os.open("formats", DIR | os.O_NOFOLLOW, dir_fd=root))
    require(os.fstat(fd).st_dev not in (os.fstat(parent.fd).st_dev, os.fstat(host.fd).st_dev),
            "shared_registry_superblock")
    require(bool(os.fstatvfs(fd).f_flag & os.ST_RDONLY) == readonly, "registry_mount_flags")
    verify_empty(fd)
    return Registry(fd, ns)


def ancestor_registry(stack, proc_fd, host):
    # The only registration write in the experiment is through this verified
    # directory descriptor. Its superblock and namespace remain pinned across
    # parent exit, child create/start and the post-release checks.
    ancestor = private_registry(stack, proc_fd, host, host, readonly=False)
    host.verify_unchanged()
    rule = b":" + ENTRY.encode("ascii") + b":M:0:" + MAGIC + b"::/interpreter:\n"
    register = os.open("register", os.O_WRONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=ancestor.fd)
    try:
        require(os.fstat(register).st_dev == os.fstat(ancestor.fd).st_dev, "register_device")
        require(os.write(register, rule) == len(rule), "register_write")
    finally:
        os.close(register)
    verify_ancestor(ancestor.fd)
    return ancestor


def verify_ancestor(fd):
    expected = b"enabled\ninterpreter /interpreter\nflags: \noffset 0\nmagic " + MAGIC.hex().encode() + b"\n"
    require(snapshot(fd) == {"status": b"enabled\n", ENTRY: expected}, "ancestor_format_record")


def child_registry(stack, proc_fd, host, ancestor):
    verify_ancestor(ancestor.fd)
    return private_registry(stack, proc_fd, ancestor, host, readonly=True)


# Deterministic .text from scripts/oci-format-probe.S. The fixture tests
# reassemble the complete source and compare the byte sequence. The host
# experiment needs no compiler, linker, shell, interpreter or dynamic loader
# inside its workload root.
PROBE_TEXT = bytes.fromhex("""
4883ec2048c70424220508204889e7488d742408b87d0000000f054885c00f85
81020000488b442408480b442410480b4424180f856c0200004531e4bf170000
004489e6e83a0200004883f8ea743a4885c00f854d020000bf2f000000be0100
00004489e24531d24531c0b89d0000000f054885c00f852a02000041ffc44183
fc4172b8e91c0200004183fc280f8212020000bf2700000031f6e8e401000048
83f8010f85fc010000bf15000000e8d00100004883f8020f85e8010000488d35
18020000ba13000000e8c5010000bf9cffffff488d35d9010000ba00000b0045
31d2b8010100000f054883f8030f85b20100004881ec00020000bf0300000048
89e6ba00020000b8d90000000f054885c00f888e01000074604c8d24044989e5
410fb7551083fa150f82770100004d8d7415004d39e60f8769010000410fb645
133c2e74172c303c030f875601000041807d14000f854b010000eb1341807d14
00740c6641837d142e0f85360100004d89f54d39e572a9eb814881c400020000
bf03000000b8030000000f054885c00f8510010000488d3553010000ba120000
00e8ed000000bf9cffffff488d350f010000ba01000a004531d2b8010100000f
054883f8e20f85da000000488d352f010000ba0f000000e8b7000000bf000000
10b8100100000f054883f8ff0f85b3000000bfffffffffbe00000010b8340100
000f054883f8ff0f8598000000488d3dc70000004889fe4889fa4531d24531c0
b8a50000000f054883f8ff757841ba21000000b8a50000000f054883f8ff7565
488d35c9000000ba17000000e842000000488d3d7b0000006a004889e2574889
e6b83b0000000f054883f8f87537488d35b2000000ba22000000e81400000031
ffeb2731d24531d24531c0b89d0000000f05c3bf01000000b8010000000f0548
39d07501c3bf01000000b83c0000000f050f0b2f70726f632f73656c662f6664
002f666f726d6174732f7265676973746572002f73616d706c65000063726564
656e7469616c733d7061737365640a64657363726970746f72733d737464696f
0a72656769737465723d65726f66730a6d6f756e745f6e616d6573706163653d
64656e6965640a73616d706c653d656e6f657865630a63692d776f726b6c6f61
642d6d61726b65720a
""")
PROBE_SHA256 = "d4bc8566bdd023a15fa7fe73f04a8a0ac534d520802c9313e34cad217066e5e3"


def probe_elf():
    # Linux x86-64 ET_EXEC with a read/execute PT_LOAD and non-executable stack.
    base = 0x400000
    offset = 64 + 2 * 56
    size = offset + len(PROBE_TEXT)
    ident = b"\x7fELF\x02\x01\x01" + bytes(9)
    header = struct.pack("<16sHHIQQQIHHHHHH", ident, 2, 62, 1, base + offset, 64, 0,
                         0, 64, 56, 2, 0, 0, 0)
    load = struct.pack("<IIQQQQQQ", 1, 5, 0, base, base, size, size, 4096)
    stack = struct.pack("<IIQQQQQQ", 0x6474E551, 6, 0, 0, 0, 0, 0, 16)
    return header + load + stack + PROBE_TEXT


def populate(root: Path, ancestor: bool, marker: bytes):
    require(hashlib.sha256(marker).hexdigest() == MARKER_SHA256, "interpreter_digest")
    files = {"sample": SAMPLE, "interpreter": marker}
    if not ancestor:
        probe = probe_elf()
        require(hashlib.sha256(probe).hexdigest() == PROBE_SHA256, "format_probe_digest")
        files["probe"] = probe
    (root / "formats").mkdir(mode=0o755)
    for name, data in files.items():
        path = root / name
        with path.open("xb") as output:
            output.write(data)
        path.chmod(0o500)
        require(path.read_bytes() == data, "fixture_readback")

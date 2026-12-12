"""Verify the fixed native gate's kernel objects inside one live fixture attempt."""

import array
from contextlib import ExitStack
import fcntl
import hashlib
import itertools
import os
import re
import select
import socket
import stat
import struct
import time
from typing import NamedTuple

import oci_fixture_candidate as candidate
import oci_fixture_formats as formats
import oci_fixture_helper as helper


# The packet layout is shared with the pinned x86-64 helper. The coordinator
# receives these on a separate SOCK_SEQPACKET connection for each original init.
NAMESPACE_TYPES = {"mnt": 0x20000, "user": 0x10000000, "net": 0x40000000,
                   "pid": 0x20000000, "cgroup": 0x2000000, "uts": 0x4000000, "ipc": 0x8000000}
FD_NAMES = (*NAMESPACE_TYPES, "root", "exe", "payload", "mountinfo", "network", "label", "maps", "formats")
EVIDENCE = b"OCI1OBS"
RELEASE = b"OCI1RUN"
UCRED = struct.Struct("=iII")
NS_GET_NSTYPE = 0xb703
NS_GET_USERNS = 0xb701
MASKED_DIRECTORIES = ("/proc/sys", "/proc/irq", "/proc/bus", "/proc/acpi", "/proc/scsi")
MASKED_FILES = ("/proc/sysrq-trigger", "/proc/kcore", "/proc/keys")
MASKED_PATHS = MASKED_DIRECTORIES + MASKED_FILES
DEVICES = {"null": (1, 3), "zero": (1, 5), "full": (1, 7),
           "random": (1, 8), "urandom": (1, 9), "tty": (5, 0)}
DEVICE_MOUNTS = {os.fsencode("/dev/" + name) for name in DEVICES}


MOUNT_ROLES = {b"/": "root", b"/proc": "proc", b"/dev": "dev", b"/formats": "registry",
               **{os.fsencode(p): "directory_mask" for p in MASKED_DIRECTORIES},
               **{os.fsencode(p): "file_mask" for p in MASKED_FILES},
               **{p: "device" for p in DEVICE_MOUNTS}}
DEVICE_LINKS = {"fd": "/proc/self/fd", "stdin": "/proc/self/fd/0", "stdout": "/proc/self/fd/1",
                "stderr": "/proc/self/fd/2", "ptmx": "pts/ptmx", "core": "/proc/kcore"}


class ObserverError(ValueError):
    """Only fixed diagnostics may cross the fixture's logging boundary."""


def check(condition, code):
    if not condition:
        raise ObserverError(code)


def socket_pair():
    host, gate = socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)
    try:
        host.setsockopt(socket.SOL_SOCKET, socket.SO_PASSCRED, 1)
        gate.setsockopt(socket.SOL_SOCKET, socket.SO_PASSCRED, 1)
        return host, gate
    except BaseException:
        host.close()
        gate.close()
        raise


def receive_record(stack, channel, deadline):
    remaining = deadline - time.monotonic()
    check(remaining > 0, "helper_channel_deadline")
    channel.settimeout(remaining)
    rights = array.array("i")
    # Reserve room for one surplus fd, so oversize and truncated messages can
    # both be refused. Register *all* received FDs for close before any check.
    capacity = socket.CMSG_SPACE((len(FD_NAMES) + 1) * rights.itemsize) + socket.CMSG_SPACE(UCRED.size)
    data, control, flags, _ = channel.recvmsg(len(EVIDENCE) + 1, capacity, socket.MSG_CMSG_CLOEXEC)
    credentials = []
    rights_messages = 0
    valid = True
    for level, kind, value in control:
        if (level, kind) == (socket.SOL_SOCKET, socket.SCM_RIGHTS):
            rights_messages += 1
            received = array.array("i")
            whole = len(value) - len(value) % received.itemsize
            received.frombytes(value[:whole])
            for fd in received:
                stack.callback(os.close, fd)
            rights.extend(received)
            valid &= whole == len(value)
        elif (level, kind) == (socket.SOL_SOCKET, socket.SCM_CREDENTIALS) and len(value) == UCRED.size:
            credentials.append(UCRED.unpack(value))
        else:
            valid = False
    check(valid and not flags & (socket.MSG_TRUNC | socket.MSG_CTRUNC), "helper_packet_malformed")
    return data, rights_messages, rights, credentials


def receive(stack, channel, pid, *, seconds=3):
    check(channel.family == socket.AF_UNIX and channel.getsockopt(socket.SOL_SOCKET, socket.SO_TYPE)
          == socket.SOCK_SEQPACKET and channel.getsockopt(socket.SOL_SOCKET, socket.SO_PASSCRED) == 1,
          "helper_channel_type")
    deadline = time.monotonic() + seconds
    previous = channel.gettimeout()
    try:
        data, count, rights, credentials = receive_record(stack, channel, deadline)
        check(data == EVIDENCE and count == 1 and len(rights) == len(FD_NAMES), "helper_packet_layout")
        # SO_PEERCRED on an inherited socketpair names its creator. SO_PASSCRED
        # supplies the actual task for each packet in the observer's namespaces.
        check(credentials == [(pid, os.getuid(), os.getgid())], "helper_sender")
        eof, count, extra, creds = receive_record(stack, channel, deadline)
        check(not eof and not count and not extra and not creds, "helper_trailing_packet")
    except TimeoutError:
        raise ObserverError("helper_channel_deadline") from None
    finally:
        channel.settimeout(previous)
    identities = [(st.st_dev, st.st_ino) for st in map(os.fstat, rights)]
    check(len(set(identities)) == len(FD_NAMES), "helper_duplicate_object")
    check(all(not os.get_inheritable(fd) and fcntl.fcntl(fd, fcntl.F_GETFL)
              & (os.O_PATH | os.O_ACCMODE) == os.O_RDONLY for fd in rights), "helper_descriptor_mode")
    return dict(zip(FD_NAMES, rights, strict=True))


def read_record(fd, limit):
    with os.fdopen(os.dup(fd), "rb") as stream:
        stream.seek(0)
        data = stream.read(limit + 1)
    check(len(data) <= limit, "helper_record_limit")
    return data


def kernel_record(directory, name, limit):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=directory)
    try:
        return read_record(fd, limit)
    finally:
        os.close(fd)


def live_pid(pidfd):
    poller = select.poll()
    poller.register(pidfd, select.POLLIN)
    check(not poller.poll(0), "helper_init_exited")
    info = kernel_record(None, f"/proc/self/fdinfo/{pidfd}", 8192)
    pids = re.findall(rb"^Pid:\s+([1-9][0-9]*)$", info, re.M)
    check(len(pids) == 1, "helper_pidfd_identity")
    return int(pids[0])


def check_live(pidfd, proc, membership):
    pid = live_pid(pidfd)
    check(os.path.samestat(os.stat(f"/proc/{pid}"), os.fstat(proc)), "helper_proc_identity")
    check(kernel_record(proc, "cgroup", 4096) == os.fsencode("0::" + membership + "\n"),
          "helper_cgroup_membership")
    check(live_pid(pidfd) == pid, "helper_pidfd_identity")
    return pid


def check_credentials(proc, pid, min_filters=2):
    uid, gid = str(os.getuid()).encode(), str(os.getgid()).encode()
    for name, identity in (("uid_map", uid), ("gid_map", gid)):
        rows = [row.split() for row in kernel_record(proc, name, 4096).splitlines()]
        check(rows == [[b"0", identity, b"1"]], "helper_" + name)
    fields = {}
    for row in kernel_record(proc, "status", 16384).splitlines():
        key, colon, value = row.partition(b":")
        check(key and colon and key not in fields, "helper_status_malformed")
        fields[key] = value.strip()
    pids = fields.get(b"NSpid", b"").split()
    check(len(pids) >= 2 and all(n.isdigit() for n in pids)
          and pids[0] == str(pid).encode() and pids[-1] == b"1", "helper_init_identity")
    check(fields.get(b"Uid", b"").split() == [uid] * 4, "helper_uid")
    check(fields.get(b"Gid", b"").split() == [gid] * 4, "helper_gid")
    check(b"Groups" in fields and set(fields[b"Groups"].split()) <= {gid}, "helper_supplementary_groups")
    for cap in (b"CapEff", b"CapPrm", b"CapInh", b"CapBnd", b"CapAmb"):
        check(re.fullmatch(rb"0{1,16}", fields.get(cap, b"")), "helper_capabilities")
    filters = fields.get(b"Seccomp_filters", b"")
    check(fields.get(b"NoNewPrivs") == b"1" and fields.get(b"Seccomp") == b"2"
          and filters.isdigit() and int(filters) >= min_filters, "helper_syscall_boundary")
    return int(filters)


def check_namespaces(fds):
    for name, kind in NAMESPACE_TYPES.items():
        fd = fds[name]
        check(fcntl.ioctl(fd, NS_GET_NSTYPE) == kind
              and not os.path.samestat(os.fstat(fd), os.stat("/proc/self/ns/" + name)), "helper_namespace_" + name)
        if name != "user":
            owner = fcntl.ioctl(fd, NS_GET_USERNS)
            try:
                check(os.path.samestat(os.fstat(owner), os.fstat(fds["user"])), "helper_namespace_owner_" + name)
            finally:
                os.close(owner)


class Mount(NamedTuple):
    mount_id: bytes
    parent_id: bytes
    device: bytes  # mountinfo major:minor of the superblock (st_dev, not st_rdev)

    def matches(self, fd):
        dev = os.fstat(fd).st_dev
        return (formats.mount_id(fd) == self.mount_id
                and self.device == f"{os.major(dev)}:{os.minor(dev)}".encode("ascii"))


def check_propagation(optional, role):
    # Both representations isolate propagation. Never skip an unknown optional
    # field or log a peer group, path, source or unrecognised token.
    if optional in ([], [b"unbindable"]):
        return
    for tag in ("shared", "master", "propagate_from"):
        if any(re.fullmatch(tag.encode() + rb":[1-9][0-9]*", item) for item in optional):
            raise ObserverError("helper_mount_" + tag + "_" + role)
    raise ObserverError("helper_mount_optional_" + role)


def check_mounts(data, ancestor, supervised=False):
    # Remounts change the flags of the same mount. This fixed bundle creates
    # exactly one mount per destination. No hidden layer has a release contract.
    required = {b"/", b"/proc", b"/dev", b"/formats"} | DEVICE_MOUNTS
    device_fs = (b"devtmpfs", b"tmpfs")
    restrictions = {
        "root": (None, b"ro", set()),
        "proc": ((b"proc",), b"ro", {b"nodev", b"nosuid", b"noexec"}),
        "dev": ((b"tmpfs",), b"rw", {b"nosuid", b"noexec"}),
        "registry": ((b"binfmt_misc",), b"rw" if ancestor else b"ro", {b"nodev", b"nosuid", b"noexec"}),
        "directory_mask": ((b"tmpfs",), b"ro", set()),
        "file_mask": (device_fs, b"ro", set()),
        "device": (device_fs, None, {b"nosuid", b"noexec"}),
    }
    roles = MOUNT_ROLES
    if supervised:
        roles = {**roles, b"/scratch": "scratch"}
        required.add(b"/scratch")
        restrictions["scratch"] = ((b"tmpfs",), b"rw", {b"nodev", b"nosuid", b"noexec"})
    mounts, ids = {}, set()
    for row in data.splitlines():
        location, separator, fs = row.partition(b" - ")
        fields, filesystem = location.split(), fs.split()
        check(separator and len(fields) >= 6 and len(filesystem) == 3
              and all(re.fullmatch(rb"0|[1-9][0-9]*", n) for n in fields[:2])
              and re.fullmatch(rb"(?:0|[1-9][0-9]*):(?:0|[1-9][0-9]*)", fields[2])
              and fields[3].startswith(b"/") and fields[4].startswith(b"/"), "helper_mount_record")
        ident, parent, dev, fs_root, where = fields[:5]
        role = roles.get(where, "unknown")
        if where in mounts:
            other = mounts[where]
            if parent == other.mount_id or other.parent_id == ident:
                raise ObserverError("helper_mount_stack_" + role)
            raise ObserverError("helper_mount_duplicate_point_" + role)
        check(ident not in ids, "helper_mount_duplicate_id_" + role)
        check_propagation(fields[6:], role)
        fs_type, _, super_options = filesystem
        if fs_type in (b"sysfs", b"cgroup", b"cgroup2", b"securityfs", b"debugfs", b"tracefs"):
            raise ObserverError("helper_mount_prohibited_" + fs_type.decode("ascii") + "_" + role)
        check(role != "unknown", "helper_unexpected_mount")
        allowed_fs, access, security = restrictions[role]
        check(allowed_fs is None or fs_type in allowed_fs, "helper_mount_filesystem_" + role)
        if role in ("dev", "proc", "registry", "directory_mask", "scratch"):
            check(fs_root == b"/", "helper_mount_subdirectory_" + role)
        flags = fields[5].split(b",")
        super_flags = super_options.split(b",")
        for options in (flags, super_flags):
            check(options.count(b"ro") + options.count(b"rw") == 1, "helper_mount_access_" + role)
        check(access is None or access in flags, "helper_mount_access_" + role)
        check(access != b"rw" or b"rw" in super_flags, "helper_mount_access_" + role)
        check(security.issubset(flags), "helper_mount_flags_" + role)
        mounts[where] = Mount(ident, parent, dev)
        ids.add(ident)

    check(required <= mounts.keys(), "helper_required_mount")
    root = mounts[b"/"]
    # The root's parent is itself or lies outside the helper's root. Every
    # other mount must be attached directly to its reviewed parent.
    check(root.parent_id == root.mount_id or root.parent_id not in ids, "helper_mount_parent_root")
    for path, mount in mounts.items():
        if path != b"/":
            parent_path = path.rpartition(b"/")[0] or b"/"
            check(mount.parent_id == mounts[parent_path].mount_id, "helper_mount_parent_" + roles[path])
    return mounts


def check_masks(root, mounts):
    for path in MASKED_PATHS:
        name = os.fsencode(path)
        try:
            fd = os.open(path[1:], os.O_PATH | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=root)
        except FileNotFoundError:
            # crun skips paths missing on this kernel. An existing unmasked
            # proc object is a failure, even if its proc superblock is read-only.
            check(name not in mounts, "helper_missing_mask")
            continue
        try:
            check(name in mounts, "helper_missing_mask")
            check(mounts[name].matches(fd), "helper_mask_mount_identity")
            check(os.fstatvfs(fd).f_flag & os.ST_RDONLY, "helper_mask_writable")
            st = os.fstat(fd)
            if path in MASKED_DIRECTORIES:
                check(stat.S_ISDIR(st.st_mode), "helper_directory_mask")
                listing = os.open(".", formats.DIR, dir_fd=fd)
                try:
                    with os.scandir(listing) as entries:
                        check(next(entries, None) is None, "helper_directory_mask")
                finally:
                    os.close(listing)
            else:
                check(stat.S_ISCHR(st.st_mode) and st.st_rdev == os.makedev(1, 3)
                      and os.path.samestat(st, os.stat("/dev/null")), "helper_file_mask")
        finally:
            os.close(fd)


def check_devices(root, mounts):
    with ExitStack() as stack:
        dev = os.open("dev", formats.DIR | os.O_NOFOLLOW, dir_fd=root)
        stack.callback(os.close, dev)
        limits = os.fstatvfs(dev)
        check(mounts[b"/dev"].matches(dev), "helper_dev_mount_identity")
        check(os.fstat(dev).st_dev != os.stat("/dev").st_dev, "helper_dev_host_filesystem")
        check(0 < limits.f_blocks * limits.f_frsize <= 65536, "helper_dev_tmpfs")
        required = DEVICES.keys() | DEVICE_LINKS.keys()
        allowed = required | {"pts", "shm"}
        with os.scandir(dev) as listing:
            entries = {e.name for e in itertools.islice(listing, len(allowed) + 1)}
        check(required <= entries <= allowed, "helper_device_inventory")
        for name in entries:
            path = os.fsencode("/dev/" + name)
            item = os.open(name, os.O_PATH | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=dev)
            stack.callback(os.close, item)
            info = os.fstat(item)
            if name in DEVICES:
                # With CLONE_NEWUSER and no OCI devices the packaged runtime
                # bind-mounts all six host nodes, even for the nested child.
                check(path in mounts and mounts[path].matches(item), "helper_device_mount")
                check(stat.S_ISCHR(info.st_mode) and DEVICES[name] == (os.major(info.st_rdev), os.minor(info.st_rdev))
                      and os.path.samestat(info, os.stat(path)), "helper_device")
                continue
            check(mounts[b"/dev"].matches(item), "helper_device_mount")
            if name in DEVICE_LINKS:
                check(stat.S_ISLNK(info.st_mode) and DEVICE_LINKS[name] == os.readlink(name, dir_fd=dev),
                      "helper_device_link")
            else:
                check(stat.S_ISDIR(info.st_mode), "helper_device_entry")
                child = os.open(name, formats.DIR | os.O_NOFOLLOW, dir_fd=dev)
                stack.callback(os.close, child)
                with os.scandir(child) as children:
                    check(next(children, None) is None, "helper_device_directory")


def check_network(data):
    rows = data.splitlines()
    check(len(rows) >= 2 and rows[0].split() == [b"Inter-|", b"Receive", b"|", b"Transmit"]
          and [part.split() for part in rows[1].split(b"|")] == [
              [b"face"], b"bytes packets errs drop fifo frame compressed multicast".split(),
              b"bytes packets errs drop fifo colls carrier compressed".split()], "helper_network_record")
    check(len(rows) == 3, "helper_network_interfaces")
    name, sep, counters = rows[2].partition(b":")
    check(name.strip() == b"lo" and sep and len(counters.split()) == 16
          and all(v.isdigit() for v in counters.split()), "helper_network_interfaces")


def verified_file(root, name, digest, private_root, received=None, size_limit=65536):
    fd = os.open(name, formats.READ | os.O_NONBLOCK, dir_fd=root)
    try:
        st = os.fstat(fd)
        check(stat.S_ISREG(st.st_mode) and st.st_nlink == 1 and st.st_size <= size_limit
              and os.path.samestat(st, (private_root / name).lstat())
              and (received is None or (os.path.samestat(st, os.fstat(received))
                                        and formats.mount_id(fd) == formats.mount_id(received))),
              "helper_image_identity")
        checksum = hashlib.sha256()
        offset = 0
        while offset < st.st_size:
            chunk = os.pread(fd, min(65536, st.st_size - offset), offset)
            check(chunk, "helper_image_short")
            checksum.update(chunk)
            offset += len(chunk)
        check(not os.pread(fd, 1, offset) and checksum.hexdigest() == digest, "helper_image_digest")
    finally:
        os.close(fd)


def observe(stack, channel, pid, proc, root, payload_name, membership, pidfd, min_filters, load=None, assignment=None):
    """Return verified descriptors kept by stack until release/refusal and cleanup."""
    supervised = load is not None
    check((payload_name == "/leader" if supervised else payload_name in ("/sample", "/probe")) and check_live(pidfd, proc, membership) == pid,
          "helper_original_init")
    fds = receive(stack, channel, pid)
    check_namespaces(fds)
    check_credentials(proc, pid, min_filters)
    rootfd = fds["root"]
    check(os.path.samestat(root.stat(), os.fstat(rootfd)) and os.fstatvfs(rootfd).f_flag & os.ST_RDONLY,
          "helper_root")
    expected = {"dev", "proc", "formats", "gate", "sample", "interpreter"}
    if assignment is not None:
        expected = {"dev", "proc", "formats", "gate", "inputs"}
        if assignment.scanner:
            expected.add("scanner.toml")
    if supervised:
        expected.update(("scratch", "leader"))
    if payload_name == "/probe":
        expected.add("probe")
    with os.scandir(rootfd) as entries:
        check({entry.name for entry in itertools.islice(entries, len(expected) + 1)} == expected,
              "helper_root_inventory")
    # Use the received, mounted root. Comparing the children of the host's
    # backing directory would miss the workload's proc/dev/registry mounts.
    proc_files = {"mountinfo": "proc/1/mountinfo", "network": "proc/1/net/dev",
                  "label": "proc/1/attr/apparmor/current", "maps": "proc/1/maps"}
    for name, path in proc_files.items():
        check(os.path.samestat(os.stat(path, dir_fd=rootfd, follow_symlinks=False), os.fstat(fds[name])),
              "helper_proc_file_" + name)
    mounts = check_mounts(read_record(fds["mountinfo"], 65536), payload_name == "/sample", supervised)
    if supervised:
        scratch = formats.keep(stack, os.open("scratch", formats.DIR | os.O_NOFOLLOW, dir_fd=rootfd))
        fs = os.fstatvfs(scratch)
        check(mounts[b"/scratch"].matches(scratch) and fs.f_blocks * fs.f_frsize == 32768
              and fs.f_files == 16 and not os.listdir(scratch), "scratch_budget")
        if assignment is None:
            verified_file(rootfd, "leader", hashlib.sha256(formats.loads.image(load)).hexdigest(), root, fds["payload"])
        else:
            assignment.verify(rootfd, root, fds, stack)
    check(mounts[b"/"].matches(rootfd), "helper_root_mount_identity")
    check(mounts[b"/formats"].matches(fds["formats"])
          and os.path.samestat(os.stat("formats", dir_fd=rootfd, follow_symlinks=False), os.fstat(fds["formats"])),
          "helper_registry_mount_identity")
    check(all(mounts[b"/proc"].matches(fds[name]) for name in proc_files), "helper_proc_mount_identity")
    check_masks(rootfd, mounts)
    check_devices(rootfd, mounts)
    check_network(read_record(fds["network"], 4096))
    check(read_record(fds["label"], 4096).removesuffix(b"\0") in (b"crun (unconfined)", b"crun (unconfined)\n"),
          "helper_apparmor_label")
    gate_digest = helper.HELPER_SHA256
    if assignment is not None and assignment.formatter:
        import oci_shfmt
        dialect = oci_shfmt.CASES[assignment.source].encode("ascii")
        check(kernel_record(proc, "cmdline", 128) == b"/gate\0/leader\0-ln=" + dialect + b"\0", "formatter_argv")
        gate_digest = hashlib.sha256(assignment.helper).hexdigest()
    if assignment is not None and assignment.scanner:
        check(kernel_record(proc, "cmdline", 256) == b"/gate\0/leader\0" + assignment.path.encode() + b"\0"
              and os.path.samestat(os.stat("cwd", dir_fd=proc), os.stat("inputs", dir_fd=rootfd)), "scanner_argv_cwd")
        gate_digest = hashlib.sha256(assignment.helper).hexdigest()
    verified_file(rootfd, "gate", gate_digest, root, fds["exe"])
    if assignment is None:
        verified_file(rootfd, "sample", hashlib.sha256(formats.SAMPLE).hexdigest(), root,
                  fds["payload"] if payload_name == "/sample" else None)
        verified_file(rootfd, "interpreter", formats.MARKER_SHA256, root)
    if payload_name == "/probe":
        verified_file(rootfd, "probe", formats.PROBE_SHA256, root, fds["payload"])
    st = os.fstat(fds["exe"])
    check(candidate.executable_mappings(read_record(fds["maps"], 65536)) == {(st.st_dev, st.st_ino)},
          "helper_executable_mappings")
    check(check_live(pidfd, proc, membership) == pid, "helper_original_init")
    return fds

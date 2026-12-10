"""Admit the installed Noble crun for the fixed, rootless lifecycle fixture only."""

import ctypes
import errno
from functools import partial
import fcntl
import hashlib
import os
from pathlib import Path
import re
import resource
import signal
import stat
import subprocess
import tempfile
import time


RUNTIME = Path("/usr/bin/crun")
PROFILE = Path("/etc/apparmor.d/crun")
LIB = Path("/usr/lib/x86_64-linux-gnu")
# Package, version and resolved file digest in the reviewed runner SPDX document.
FILES = {
    RUNTIME: ("crun", "1.14.1-1", "bd8ad7e7798edd5a857476c33bbef463b8b60ca2db43d7feb77698a703060c84"),
    PROFILE: ("apparmor", "4.0.1really4.0.1-0ubuntu0.24.04.9", "bda038f71140a5196c48112b0e73ba91d761245bf3eb2445357b7250c56d3511"),
    LIB / "ld-linux-x86-64.so.2": ("libc6", "2.39-0ubuntu8.12", "5fc0940888e9d2e1a00e66d6b1a559c36364ee867683652e1074fa576952cc3f"),
    LIB / "libc.so.6": ("libc6", "2.39-0ubuntu8.12", "755a371e86cc9f564ab54f66140747700fb0a103f698f659f2060f707897e09a"),
    LIB / "libsystemd.so.0.38.0": ("libsystemd0", "255.4-1ubuntu8.19", "b5a4dfe246bfe8a13a465791369e754cd90e6e2bfcc86f69f874e884e2b1e64a"),
    LIB / "libseccomp.so.2.5.5": ("libseccomp2", "2.5.5-1ubuntu3.1", "b4d9140a7797ccf3ac14f5d9d579b64f157111662940cb8330c632b11a8cea8e"),
    LIB / "libcap.so.2.66": ("libcap2", "1:2.66-5ubuntu2.4", "6ac6abc86ac891c6e13486470e26f1d939f47fda9e6b5d5508a7f5ec881adc84"),
    LIB / "libyajl.so.2.1.0": ("libyajl2", "2.1.0-5build1", "e2f03ac7f73cdef2d6600bdc0e9ad728a85b3febc45ef0079f9d97921d3c21aa"),
    LIB / "libgcrypt.so.20.4.3": ("libgcrypt20", "1.10.3-2ubuntu0.2", "6ad6d7007ee1ad8319eb18ba9a512cf09dda49396a303774c68b47477020bad4"),
    LIB / "libgpg-error.so.0.34.0": ("libgpg-error0", "1.47-3build2.1", "6cb18a007bfcb623029f4528a36b46578fea7dc34c2b505b8e6e0d99e6348cd1"),
    LIB / "liblz4.so.1.9.4": ("liblz4-1", "1.9.4-1build1.1", "40bffd0a098387368b16b992abd5f7cf43c0fa2f05cabe5a6d483719554adfda"),
    LIB / "liblzma.so.5.4.5": ("liblzma5", "5.6.1+really5.4.5-1ubuntu0.4", "26b37d25f7ca2a2d348de8ecabacda12e921cd933b21fa069a179760db77219d"),
    LIB / "libzstd.so.1.5.5": ("libzstd1", "1.5.5+dfsg2-2build1.1", "0a2128bc10841fb29e76d08d945864dfb0b6a66da5df6df5d8299197439e54bb"),
}


class CandidateError(Exception):
    """Only fixed observation codes cross the fixture reporting boundary."""


def require(ok, code):
    if not ok:
        raise CandidateError(code)


def read(path, limit):
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    require(len(data) <= limit, "candidate_observation_oversize")
    return data


def bound_child(seconds, file_limit):
    # The kernel also enforces these bounds if the waiting parent is interrupted.
    signal.signal(signal.SIGALRM, signal.SIG_DFL)
    signal.pthread_sigmask(signal.SIG_UNBLOCK, {signal.SIGALRM})
    signal.alarm(seconds)
    resource.setrlimit(resource.RLIMIT_FSIZE, (file_limit, file_limit))


def restrict_runtime_signals():
    """Install the inherited signal restriction in the single-threaded exec child."""
    # crun's partial-create cleanup can retain the numeric PID of a grandchild.
    # Its status checks need signal zero. The service owns all destructive stops.
    class Comparison(ctypes.Structure):
        _fields_ = [("arg", ctypes.c_uint), ("op", ctypes.c_int),
                    ("datum_a", ctypes.c_uint64), ("datum_b", ctypes.c_uint64)]

    library = ctypes.CDLL(str(LIB / "libseccomp.so.2.5.5"))
    context_type = ctypes.c_void_p
    action_type = ctypes.c_uint32
    library.seccomp_init.argtypes = [action_type]
    library.seccomp_init.restype = context_type
    library.seccomp_arch_native.restype = ctypes.c_uint32
    library.seccomp_attr_set.argtypes = [context_type, ctypes.c_int, ctypes.c_uint32]
    library.seccomp_syscall_resolve_name.argtypes = [ctypes.c_char_p]
    library.seccomp_rule_add_array.argtypes = [context_type, action_type, ctypes.c_int,
                                               ctypes.c_uint, ctypes.POINTER(Comparison)]
    library.seccomp_load.argtypes = [context_type]
    library.seccomp_release.argtypes = [context_type]
    library.seccomp_release.restype = None
    code = "candidate_signal_filter_unavailable"
    require(library.seccomp_arch_native() == 0xC000003E, code)  # SCMP_ARCH_X86_64
    context = library.seccomp_init(0x7FFF0000)                  # SCMP_ACT_ALLOW
    require(context, code)
    try:
        # The new context contains only the native architecture. Refuse i386
        # and x32 and enable no-new-privileges before kernel filter loading.
        require(library.seccomp_attr_set(context, 2, 0x80000000) == 0 and
                library.seccomp_attr_set(context, 3, 1) == 0, code)
        for name, signal_arg in ((b"kill", 1), (b"tkill", 1), (b"tgkill", 2),
                                 (b"rt_sigqueueinfo", 1), (b"rt_tgsigqueueinfo", 2),
                                 (b"pidfd_send_signal", 1)):
            number = library.seccomp_syscall_resolve_name(name)
            comparison = Comparison(signal_arg, 1, 0, 0)  # SCMP_CMP_NE, signal != 0
            deny = 0x00050000 | errno.EPERM               # SCMP_ACT_ERRNO
            require(number >= 0 and library.seccomp_rule_add_array(
                context, deny, number, 1, ctypes.byref(comparison)) == 0, code)
        require(library.seccomp_load(context) == 0, code)
    finally:
        library.seccomp_release(context)
    require(b"NoNewPrivs:\t1" in read(Path("/proc/self/status"), 16384).splitlines(), code)
    os.kill(os.getpid(), 0)
    # SIGWINCH is harmless under the default disposition of this exec child.
    try:
        os.kill(os.getpid(), signal.SIGWINCH)
    except PermissionError as error:
        require(error.errno == errno.EPERM, code)
    else:
        raise CandidateError(code)


def bound_version_child():
    bound_child(5, 1 << 20)  # Includes crun's sealed executable copy.
    restrict_runtime_signals()


QUERY_DEADLINES = {"status": 15, "ownership": 30}
QUERY_LIMIT = 8192
PACKAGE_NAME = rb"[a-z0-9][a-z0-9+.-]*"
QUERY_RECORDS = {
    "status": PACKAGE_NAME + rb" [a-z0-9-]+ [0-9][A-Za-z0-9.+:~-]* [a-z-]+ [a-z-]+ [a-z-]+",
    "ownership": PACKAGE_NAME + rb"(?::[a-z0-9-]+)?: /[A-Za-z0-9_./+-]+",
}


def query(kind, expected, *args):
    deadline = QUERY_DEADLINES[kind]
    prefix = "candidate_package_" + kind
    started = time.monotonic_ns()
    status = None
    expired = False
    with tempfile.TemporaryFile() as out:
        try:
            try:
                child = subprocess.Popen(("/usr/bin/dpkg-query", *args), cwd="/", env={"LC_ALL": "C"},
                                         stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.DEVNULL,
                                         preexec_fn=partial(bound_child, deadline + 2, QUERY_LIMIT + 1))
            except (FileNotFoundError, PermissionError):
                raise CandidateError(prefix + "_executable_unavailable") from None
            except (OSError, subprocess.SubprocessError):
                raise CandidateError(prefix + "_launch_failed") from None
            with child:
                try:
                    status = child.wait(timeout=deadline)
                except subprocess.TimeoutExpired:
                    expired = True
                    # A direct, unreaped child keeps its PID until this parent waits.
                    child.kill()
                    status = child.wait()
        finally:
            elapsed = (time.monotonic_ns() - started) // 1_000_000
            print(f"{prefix}_elapsed_ms={min(elapsed, 999999)}", flush=True)
            print(f"{prefix}_returncode={status if status is not None else 'unavailable'}", flush=True)

        # Only the parent's timed wait proves expiry. A signal return alone
        # cannot establish who sent it, even near the child alarm deadline.
        require(not expired, prefix + "_deadline")
        out.seek(0)
        data = out.read(QUERY_LIMIT + 1)
    require(len(data) <= QUERY_LIMIT, prefix + "_output_limit")
    require(status >= 0, prefix + "_signal")
    require(status == 0, prefix + "_nonzero_exit")
    rows = data.removesuffix(b"\n").split(b"\n")
    require(data.endswith(b"\n") and len(set(rows)) == len(rows)
            and all(re.fullmatch(QUERY_RECORDS[kind], row) for row in rows), prefix + "_malformed")
    require(set(rows) == {row.encode("ascii") for row in expected}, prefix + "_mismatch")


def package_files():
    versions = {package: version for package, version, _ in FILES.values()}
    expected_status = {f"{pkg} amd64 {ver} install ok installed" for pkg, ver in versions.items()}
    query("status", expected_status, "-W", "-f=${Package} ${Architecture} ${Version} ${Status}\\n",
          "--", *(package + ":amd64" for package in versions))
    expected_owners = {f"{pkg if path in (RUNTIME, PROFILE) else pkg + ':amd64'}: {path}"
                       for path, (pkg, _, _) in FILES.items()}
    query("ownership", expected_owners, "-S", "--", *map(str, FILES))
    verify_files()


def verify_files():
    for path, (_, _, digest) in FILES.items():
        require(path.resolve(strict=True) == path, "candidate_files_mismatch")
        for entry in (*path.parents, path):
            st = entry.stat()
            require(st.st_uid == 0 and st.st_mode & 0o022 == 0 and not os.access(entry, os.W_OK),
                    "candidate_files_writable")
        require(stat.S_ISREG(st.st_mode) and not st.st_mode & 0o6000 and 0 < st.st_size < (16 << 20),
                "candidate_files_mismatch")
        with path.open("rb") as stream:
            require(hashlib.file_digest(stream, "sha256").hexdigest() == digest,
                    "candidate_files_mismatch")


def policy():
    require(read(Path("/sys/module/apparmor/parameters/enabled"), 8).strip() == b"Y"
            and read(Path("/proc/sys/kernel/apparmor_restrict_unprivileged_userns"), 8).strip() == b"1",
            "candidate_policy_mismatch")
    require("security.capability" not in os.listxattr(RUNTIME), "candidate_privileged_executable")
    # The packaged CLI initialises its handler manager even for --version.
    for path in (LIB / "crun/handlers", Path("/etc/ld.so.preload")):
        try:
            path.lstat()
        except FileNotFoundError:
            continue
        raise CandidateError("candidate_unreviewed_loader")
    for name in ("local", "disable", "force-complain"):
        try:
            (PROFILE.parent / name / "crun").lstat()
        except FileNotFoundError:
            continue
        raise CandidateError("candidate_policy_override")


def executable_mappings(data):
    identities = set()
    for line in data.splitlines():
        _, perms, _, device, inode, *name = line.split(None, 5)
        if b"x" not in perms or name in ([b"[vdso]"], [b"[vsyscall]"]):
            continue
        require(len(name) == 1 and name[0].startswith(b"/"), "candidate_mappings_mismatch")
        major, minor = (int(field, 16) for field in device.split(b":"))
        identities.add((os.makedev(major, minor), int(inode)))
    return identities


def verify_runtime_image(fd):
    """Validate the held proc exe fd against the installed and digest-pinned CLI."""
    st = os.fstat(fd)
    if os.path.samestat(st, RUNTIME.stat()):
        return
    seals = fcntl.F_SEAL_WRITE | fcntl.F_SEAL_SHRINK | fcntl.F_SEAL_GROW | fcntl.F_SEAL_SEAL
    try:
        found = fcntl.fcntl(fd, fcntl.F_GET_SEALS)
    except OSError as error:
        # A different inode must support seals. An unreadable seal state
        # leaves the executable identity unavailable.
        if error.errno not in (errno.EINVAL, errno.ENOTTY):
            raise
        raise CandidateError("candidate_executable_mismatch") from None
    require(found & seals == seals and st.st_size == RUNTIME.stat().st_size,
            "candidate_executable_mismatch")
    with os.fdopen(os.dup(fd), "rb") as stream:
        stream.seek(0)
        require(hashlib.file_digest(stream, "sha256").hexdigest() == FILES[RUNTIME][2],
                "candidate_executable_mismatch")


def live_attachment():
    # The child execs the packaged path normally. Hold its output so its original
    # pidfd, executable inode, mapped libraries and kernel label can be observed.
    expected = set()
    for path in FILES.keys() - {PROFILE, RUNTIME}:
        st = path.stat()
        expected.add((st.st_dev, st.st_ino))
    read_fd, write_fd = os.pipe()
    with os.fdopen(read_fd, "rb", buffering=0) as reader, os.fdopen(write_fd, "wb", buffering=0) as writer:
        capacity = fcntl.fcntl(write_fd, fcntl.F_GETPIPE_SZ)
        require(4096 <= capacity <= 1048576, "candidate_pipe_unavailable")
        filler = b"." * capacity
        require(writer.write(filler) == capacity, "candidate_pipe_unavailable")
        try:
            child = subprocess.Popen((str(RUNTIME), "--version"), cwd="/", env={"LC_ALL": "C"},
                                     stdin=subprocess.DEVNULL, stdout=writer, stderr=subprocess.DEVNULL,
                                     preexec_fn=bound_version_child)
        except subprocess.SubprocessError:
            raise CandidateError("candidate_filtered_launch_unavailable") from None
        writer.close()
        pidfd = None
        try:
            pidfd = os.pidfd_open(child.pid)
            proc = Path("/proc") / str(child.pid)
            # Sample after crun's libcrun_rexec constructor and dynamic linking.
            # On x86-64 write(1, ...) is syscall 1 with first argument 0x1.
            until = time.monotonic() + 3
            while read(proc / "syscall", 1024).split()[:2] != [b"1", b"0x1"]:
                require(time.monotonic() < until, "candidate_version_write_unavailable")
                time.sleep(0.01)
            with (proc / "exe").open("rb") as stream:
                verify_runtime_image(stream.fileno())
                st = os.fstat(stream.fileno())
                expected.add((st.st_dev, st.st_ino))
            label = read(proc / "attr/apparmor/current", 4096).rstrip(b"\0\n")
            require(label == b"crun (unconfined)", "candidate_label_mismatch")
            require(executable_mappings(read(proc / "maps", 131072)) == expected,
                    "candidate_mappings_mismatch")
            require(reader.read(capacity) == filler, "candidate_pipe_unavailable")
            require(child.wait(timeout=2) == 0, "candidate_version_failed")
            report = reader.read(4097)
            require(len(report) <= 4096 and report.startswith(b"crun version 1.14.1\n"),
                    "candidate_version_failed")
        finally:
            reader.close()
            if pidfd is not None:
                try:
                    signal.pidfd_send_signal(pidfd, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                finally:
                    os.close(pidfd)
            child.wait(timeout=6)


def verify_candidate():
    """Return the one reviewed executable or raise CandidateError before create."""
    try:
        require(os.getuid() != 0 and os.getgid() != 0 and os.uname().machine == "x86_64",
                "candidate_host_mismatch")
        package_files()
        print("candidate_package_files=passed", flush=True)
        policy()
        print("candidate_packaged_policy=passed", flush=True)
        live_attachment()
        print("candidate_runtime_signal_filter=passed", flush=True)
        print("candidate_service_attachment_and_mappings=passed", flush=True)
        return str(RUNTIME)
    except subprocess.SubprocessError:
        raise CandidateError("candidate_guarded_exec_unavailable") from None
    except (OSError, UnicodeError, ValueError):
        raise CandidateError("candidate_evidence_unavailable") from None

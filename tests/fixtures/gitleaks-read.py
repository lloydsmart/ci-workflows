"""Linux x64 native control for the fixed snapshot tests, outside crun.

At read-entry stops, identify the original regular inode and its file
offset. At read-exit stops, account only successful contiguous kernel reads.
The caller owns private capture channels 3 and 4 for the reviewed parser.
"""
import hashlib
import os
from pathlib import Path
import signal
import stat
import struct
import sys

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"
sys.path[:0] = [str(SCRIPTS), str(SCRIPTS.parent / "tests")]
from test_oci_fixture_helper import install_filter
from shfmt_seccomp import inherited_filters, oci_filter
import oci_gitleaks
from oci_scanner_witness import Consumption, OPTIONS
from oci_internal_service import HunkConsumption
from oci_fixture_supervision import SETOPTIONS, check, trace


def observe(executable, expected_digest, expected_mode, args):
    history = args[0] == "history"
    if history:
        args = args[1:]
    operand = args[-1]
    with open(executable, "rb") as image:
        image_stat = os.fstat(image.fileno())
        digest = hashlib.file_digest(image, "sha256").hexdigest()
        filtered = digest == "09d435057df51b800201bc3bbe0820554b1cac3cd98162e9e02b20c8b441b5bd"
        check(filtered or digest == "88f91962aa2f93ac6ab281d553b9e125f5197bbbce38f9f2437f7299c32e5509", "tool")
    if filtered:
        oci, payload = oci_filter(".", scanner=True), oci_gitleaks.filter_bytes()
    check(hashlib.sha256("\0".join(args[:-1]).encode()).hexdigest() ==
          "b56bff63f04ae20ca4f667a100812f2a021bd1dce12f53dc3729446e1096ea26" and not Path(operand).is_absolute() and
          ".." not in Path(operand).parts and all(
              stat.S_ISSOCK(s) or stat.S_ISFIFO(s) for s in (os.fstat(3).st_mode, os.fstat(4).st_mode)), "control")
    with open("../scanner.toml", "rb") as config:
        check(config.read(65) == b"[extend]\nuseDefault = true\n", "config")
    # The two historical controls have only the exact named file as data.
    # The CLI looks for an ignore file below the source, which is a regular file.
    for key in ("old-ignore", "old-policy"):
        name, data = oci_gitleaks.HISTORY[key]
        if os.path.lexists(name):
            check(history and operand == name and expected_digest == hashlib.sha256(data).hexdigest(), "policy")
    check(not os.path.lexists("../absent"), "policy")
    fd = os.open(operand, os.O_RDONLY | os.O_NOFOLLOW)
    source = os.fstat(fd)
    directory = operand == "." and stat.S_ISDIR(source.st_mode)
    check(directory or stat.S_ISREG(source.st_mode), "input")
    if directory:
        check(expected_digest == "-" and not os.listdir(fd), "inventory")
    else:
        check(source.st_size <= 100_000 and source.st_nlink == 1 and
              stat.S_IMODE(source.st_mode) == int(expected_mode) and
              hashlib.sha256(os.pread(fd, source.st_size + 1, 0)).hexdigest() == expected_digest,
              "manifest")
    witness = (HunkConsumption if history else Consumption)(fd)
    child = os.fork()
    if child == 0:
        try:
            os.dup2(3, 1)
            os.dup2(4, 2)
            os.closerange(3, 256)
            trace(0, 0)  # PTRACE_TRACEME
            os.kill(os.getpid(), signal.SIGSTOP)
            # Regular inputs need stops only on reads of the bound inode.
            numbers = [(0x20, 0, 0, 4), (0x15, 1, 0, 0xc000003e), (6, 0, 0, 0x80000000),
                       (0x20, 0, 0, 0), (0x15, 0, 1, 217 if directory else 0),
                       (6, 0, 0, 0x7ff00000), (6, 0, 0, 0x7fff0000)]
            if not filtered:
                install_filter(b"".join(struct.pack("=HBBI", *row) for row in numbers))
            if filtered:
                inherited_filters(oci)
                install_filter(payload)
            os.execve(executable, [executable, *args], {"GOMAXPROCS": "1"})
        finally:
            os._exit(120)

    pidfd = os.pidfd_open(child)

    def timeout(*_):
        raise TimeoutError()
    signal.signal(signal.SIGALRM, timeout)
    signal.setitimer(signal.ITIMER_REAL, 8)
    try:
        _, initial = os.waitpid(child, os.WUNTRACED)
        check(os.WIFSTOPPED(initial) and os.WSTOPSIG(initial) == signal.SIGSTOP, "birth")
        trace(SETOPTIONS, child, OPTIONS)  # syscall, fork/vfork, clone, exec, seccomp
        trace(7, child)  # PTRACE_CONT
        executed = False
        for _ in range(100000):
            tid, status = os.waitpid(-1, 0x40000000)
            if os.WIFEXITED(status) or os.WIFSIGNALED(status):
                if tid == child:
                    check(executed and os.WIFEXITED(status), "completion")
                    return os.WEXITSTATUS(status), "confirmed" if witness.complete() else "incomplete"
                witness.thread_exit(tid)
            elif status >> 16 == 4:
                check(tid == child and not executed and
                      os.path.samestat(image_stat, os.stat(f"/proc/{tid}/exe")), "exec")
                executed = True
                trace(7, tid)
            elif executed:
                witness.resume(tid, status)
            else:
                trace(7, tid)
        raise ValueError("event-limit")
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        os.close(fd)
        try:
            signal.pidfd_send_signal(pidfd, signal.SIGKILL)
        except ProcessLookupError:
            pass
        finally:
            os.close(pidfd)


if __name__ == "__main__":
    try:
        status, covered = observe(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:])
        print("consumption=" + covered)
        sys.exit(status)
    except TimeoutError:
        print("observation=timeout")
        sys.exit(120)
    except Exception:
        print("observation=unavailable")
        sys.exit(120)

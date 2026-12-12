"""Observe the pinned scanner on a fixed file under the cumulative shfmt profile.

Only the diagnostic control gets 8 KiB to identify the startup failure. Its
private pipes never feed a logger or the aggregate.
"""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
import time

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"
sys.path[:0] = [str(SCRIPTS), str(SCRIPTS.parent / "tests")]
from oci_fixture_supervision import Capture
from oci_shfmt import filter_bytes
from shfmt_seccomp import inherited_filters, oci_filter
from test_oci_fixture_helper import install_filter


def probe(executable, arguments):
    with open(executable, "rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != (
                "88f91962aa2f93ac6ab281d553b9e125f5197bbbce38f9f2437f7299c32e5509"):
            return False
    oci = oci_filter("posix")
    final = filter_bytes()

    def restrict():
        inherited_filters(oci)
        install_filter(final)

    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        inputs = root / "inputs"
        inputs.mkdir()
        (inputs / "source").write_bytes(b"ordinary data\n")
        (inputs / "source").chmod(0o644)
        (root / "scanner.toml").write_text("[extend]\nuseDefault = true\n")
        if hashlib.sha256("\0".join(arguments).encode()).hexdigest() != (
                "b56bff63f04ae20ca4f667a100812f2a021bd1dce12f53dc3729446e1096ea26"):
            return False
        args = [executable, *arguments, "source"]
        with subprocess.Popen(args, cwd=inputs, env={"GOMAXPROCS": "1"}, stdin=subprocess.DEVNULL,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE, preexec_fn=restrict) as child:
            try:
                capture = Capture([child.stdout.fileno(), child.stderr.fileno()], (0, 8192, 8192))
                end = time.monotonic() + 2
                while capture.open and not capture.overflow and time.monotonic() < end:
                    capture.drain(10)
                if capture.open or capture.overflow or child.wait(timeout=1) != 2:
                    return False
                out, err = map(bytes, capture.data)
                return (not out and len(err) > 256 and err.startswith(b"panic: operation not permitted\n") and
                        b"wazevo.mmapExecutable(" in err and b"go-re2/internal.init" in err)
            finally:
                if child.poll() is None:
                    child.kill()


if __name__ == "__main__":
    try:
        ok = probe(sys.argv[1], sys.argv[2:])
    except Exception:
        ok = False
    print("scanner_startup=rwx-denied" if ok else "scanner_startup=unconfirmed")
    sys.exit(0 if ok else 1)

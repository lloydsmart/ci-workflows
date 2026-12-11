"""Ordinary-user process transport control. Service identities and retirement
frames are synthetic. Execute only the pinned platform probe."""
from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
from oci_internal_prepare import frame, HEX
from oci_internal_service import Assignment, PROBE
from oci_fixture_helper import HELPER_SHA256


def exercise():
    request = frame(2, 720) or b""
    match = re.fullmatch(rb"prepare (" + HEX + rb") ([0-9a-f]{620}) (756e69740a)", request)
    if not match:
        return 1
    lease, image, source = match.groups()
    image, source = bytes.fromhex(image.decode()), bytes.fromhex(source.decode())
    if hashlib.sha256(image).hexdigest() != PROBE:
        return 1
    unit, holder = b"a" * 32, b"c" * 32
    with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
        root = Path(tmp)
        # Use the same materialisation and inode/digest/mode checks as the
        # service. This test root has ordinary local mount semantics.
        a = object.__new__(Assignment)
        a.tool, a.source = image, source
        a.populate(root)
        def hold(path):
            fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
            stack.callback(os.close, fd)
            return fd
        a.verify(hold(root), root, {"payload": hold(root / "leader"), "exe": hold(root / "gate")})
        print(b" ".join((b"held", lease, unit, holder, PROBE.encode(), HELPER_SHA256.encode(),
                         hashlib.sha256(source).hexdigest().encode())).decode(), flush=True)
        answer = frame(3, 210)
        selected = re.fullmatch(b"select " + lease + b" " + unit + b" " + holder + b" (" + HEX + b")", answer or b"")
        if not selected:
            return 2
        # A fixed 310-byte program makes two single-byte writes and exits.
        p = subprocess.run([root / "leader"], cwd=root, env={}, stdin=subprocess.DEVNULL,
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE, close_fds=True, timeout=2)
        native = [b"exited", str(p.returncode).encode(), p.stdout.hex().encode(), p.stderr.hex().encode()]
    print(b" ".join((b"retired", lease, unit, holder, selected[1], b"populated_zero", *native)).decode(), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(exercise())

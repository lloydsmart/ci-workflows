"""Ordinary-user native control. Host activations and retirement are modelled."""
from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"
sys.path[:0] = [str(SCRIPTS), str(SCRIPTS.parent / "tests")]
from oci_internal_prepare import frame, HEX, read_assignment
import oci_internal_service as service
from oci_fixture_supervision import Capture
import oci_shfmt as shfmt
from test_oci_fixture_helper import install_filter


def exercise():
    assignment = read_assignment()
    if assignment is None:
        print("refused", flush=True)
        return 0
    formatter, lease, image, source = assignment
    unit, holder = b"a" * 32, b"c" * 32
    with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
        base = Path(tmp)
        (base / "selected-tool").write_bytes(image)
        (base / "selected-input").write_bytes(source)
        root = base / "guest"
        root.mkdir()
        with patch.object(service, "BASE", base):
            a = service.Assignment()
        a.populate(root)
        def hold(path):
            fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
            stack.callback(os.close, fd)
            return fd
        a.verify(hold(root), root, {"payload": hold(root / "leader"), "exe": hold(root / "gate")})
        dialect = [shfmt.CASES[source].encode()] if formatter else []
        print(b" ".join((b"held", lease, unit, holder, a.digest.encode(), hashlib.sha256(a.helper).hexdigest().encode(),
                         hashlib.sha256(source).hexdigest().encode(), *dialect)).decode(), flush=True)
        answer = frame(3, 210)
        selected = re.fullmatch(b"select " + lease + b" " + unit + b" " + holder + b" (" + HEX + b")", answer or b"")
        binding = selected[1] if selected else b"-"
        if selected:
            args = [root / "leader"]
            if formatter:
                args.extend(("-ln=" + shfmt.CASES[source], "-i=0", "--", a.operand))
            with subprocess.Popen(args, cwd=root, env={"GOMAXPROCS": "1"} if formatter else {},
                                  stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                  preexec_fn=(lambda: install_filter(shfmt.filter_bytes())) if formatter else None) as child:
                capture = Capture([child.stdout.fileno(), child.stderr.fileno()], (512, 256, 512) if formatter else (1, 1, 2))
                deadline = time.monotonic() + 2
                while capture.open and time.monotonic() < deadline:
                    capture.drain(10)
                if capture.open:
                    child.kill()
                    return 1
                status = str(child.wait(timeout=2)).encode()
                streams = [data.hex().encode() or b"-" for data in capture.data]
                native = [b"output_limit" if capture.overflow else b"exited", status, *streams]
        else:
            native = [b"withdrawn", b"-", b"-", b"-"]
        if (root / a.operand).read_bytes() != source:
            return 1
    print(b" ".join((b"retired", lease, unit, holder, binding, b"populated_zero", *native)).decode(), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(exercise())

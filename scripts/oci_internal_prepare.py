"""Fixed privileged experiment entry after PR #19–21 controls on the same VM.

Only two fixed file images cross this boundary. Unit names, settings, code,
destinations and identities are owned here. Workload data never enters a log.
"""
from contextlib import ExitStack
import hashlib
import os
from pathlib import Path
import re
import select
import stat
import sys
import time

ROOT = Path("/var/lib/ci-oci-fixture")
HEX = rb"[0-9a-f]{64}"
PROBE = "e0a9071c772f52eeda8c7d25ff63a74ab635143c021d8c86ba942fff796ac9b5"


def frame(seconds, limit, fd=0):
    end = time.monotonic() + seconds
    data = bytearray()
    while len(data) <= limit and select.select([fd], [], [], max(0, end-time.monotonic()))[0]:
        c = os.read(fd, 1)
        if not c:
            return None
        if c == b"\n":
            return bytes(data)
        data.extend(c)
    raise ValueError()


def main():
    if (Path(__file__) != ROOT / "oci_internal_prepare.py" or not sys.flags.isolated or not sys.flags.no_site
            or os.getresuid() != (0, 0, 0) or os.uname().release != "7.0.0-1018-aws" or os.getcwd() != "/"):
        raise ValueError()
    sys.path.insert(0, str(ROOT))
    import oci_fixture_prepare as prep
    os.umask(0o077)
    # Keep the coordinator's protocol channel out of the units. Their private
    # pipes have a separate bounded reader and are never forwarded to a logger.
    with os.fdopen(os.dup(1), "wb", buffering=0) as protocol, open("/dev/null", "wb") as null:
        os.dup2(null.fileno(), 1)
        def emit(*fields):
            protocol.write(b" ".join(fields) + b"\n")
        initial = frame(3, 720)
        match = re.fullmatch(rb"prepare (" + HEX + rb") ([0-9a-f]{620}) (756e69740a)", initial or b"")
        if not match:
            emit(b"refused")
            return
        lease, tool, source = match.groups()
        tool = bytes.fromhex(tool.decode())
        source = bytes.fromhex(source.decode())
        if hashlib.sha256(tool).hexdigest() != PROBE:
            emit(b"refused")
            return
        staged = []
        proof = []
        def run(unit):
            prep.check_oom_ancestors()
            with ExitStack() as stack:
                read, write = os.pipe2(os.O_CLOEXEC)
                stack.callback(os.close, read)
                with os.fdopen(write, "wb", buffering=0) as sink:
                    attempt = prep.Attempt(stack, unit, "canary", entry="oci_internal_service.py", output=sink)
                activation = attempt.state["InvocationID"].encode()
                try:
                    attempt.live()
                except Exception:
                    os.set_blocking(read, False)
                    try:
                        log = os.read(read, 8193)
                    except BlockingIOError:
                        log = b""
                    if b"internal_setup_failed" in log.splitlines():
                        emit(b"incomplete", lease, b"setup-failed")
                    raise
                holder = attempt.recovery_id.encode()
                initial_log = os.read(read, 8193)
                observed = [line for line in initial_log.splitlines() if line.startswith(b"observed ")]
                prep.require(len(initial_log) <= 8192 and len(observed) == 1 and
                             re.fullmatch(rb"observed(?: [0-9a-f]{64}){3}", observed[0]), "mounted_files")
                emit(b"held", lease, activation, holder, *observed[0].split()[1:])
                decision = frame(2.5, 210)
                prefix = b"select " + lease + b" " + activation + b" " + holder + b" "
                selected = (decision or b"").removeprefix(prefix)
                release = decision is not None and decision.startswith(prefix) and re.fullmatch(HEX, selected)
                attempt.control.sendall(b"C" if release else b"W")
                if release:
                    ready, _, _ = select.select([attempt.control, 0], [], [], max(0, attempt.deadline-time.monotonic()))
                    if 0 in ready and attempt.control not in ready:
                        # An explicit byte or loss of the private controller
                        # both cancel the one assignment in this activation.
                        attempt.control.sendall(b"K")
                attempt.finish()
                lines = os.read(read, 8193)
                prep.require(len(lines) <= 8192 and not os.read(read, 1), "service_reply")
                rows = lines.splitlines()
                natives = [line for line in rows if line.startswith(b"native ")]
                empty = [line for line in rows if line.startswith(b"canary_empty_proof=")]
                prep.require(len(natives) == len(empty) == 1 and rows.count(b"canary_original_retirement=passed") == 1
                             and rows.count(b"canary_holder=passed") == 1
                             and empty[0] in (b"canary_empty_proof=populated_zero", b"canary_empty_proof=original_offlined"),
                             "original_observation")
                record = natives[0].split()
                prep.require(len(record) == 5 and (record[1] == b"withdrawn") != bool(release)
                             and record[1] in (b"withdrawn", b"exited", b"signalled", b"exec_failed", b"setup_failed",
                                               b"output_limit", b"cancelled", b"timeout", b"descendants")
                             and re.fullmatch(rb"-|-?[0-9]{1,3}", record[2])
                             and all(re.fullmatch(rb"-|[0-9a-f]{2}", x) for x in record[3:]), "native_observation")
                proof.extend((b"retired", lease, activation, holder, selected if release else b"-",
                              empty[0].split(b"=")[1], *record[1:]))
        try:
            for name, data in (("selected-tool", tool), ("selected-input", source)):
                path = ROOT / "code" / name
                with path.open("x+b") as dst:
                    staged.append(path)
                    dst.write(data)
                    dst.seek(0)
                    prep.require(dst.read(len(data) + 1) == data and stat.S_ISREG(os.fstat(dst.fileno()).st_mode),
                                 "handoff_bytes")
                    os.fchmod(dst.fileno(), 0o444)
            prep.experiment(run, existing=True)
        finally:
            # Root-owned children in the non-delegated, root-owned code tree.
            for path in staged:
                path.unlink()
        emit(*proof)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        sys.exit(1)

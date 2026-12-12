"""Compile the formatter's actual OCI syscall rows for an ordinary-user child."""
import ctypes
import errno
from pathlib import Path
import runpy
import tempfile

import oci_fixture_candidate as candidate
import oci_shfmt
from test_oci_fixture_helper import install_filter


def oci_filter(dialect, *, scanner=False):
    lifecycle = runpy.run_path(str(Path(candidate.__file__).with_name("oci-workload-lifecycle.py")))
    config = lifecycle["configuration"]("supervised", 61001, 61001)
    if scanner:
        import oci_gitleaks
        oci_gitleaks.configure(config, dialect)
    else:
        oci_shfmt.configure(config, dialect)
    policy = config["linux"]["seccomp"]
    assert policy.keys() == {"architectures", "defaultAction", "defaultErrnoRet", "syscalls"}
    assert policy["architectures"] == ["SCMP_ARCH_X86_64"]
    assert policy["defaultAction"] == "SCMP_ACT_ERRNO" and policy["defaultErrnoRet"] == errno.EPERM

    class Comparison(ctypes.Structure):
        _fields_ = [("arg", ctypes.c_uint), ("op", ctypes.c_int),
                    ("a", ctypes.c_uint64), ("b", ctypes.c_uint64)]

    lib = ctypes.CDLL(str(candidate.LIB / "libseccomp.so.2.5.5"))
    lib.seccomp_arch_native.restype = ctypes.c_uint32
    assert lib.seccomp_arch_native() == 0xc000003e
    lib.seccomp_init.argtypes = [ctypes.c_uint32]
    lib.seccomp_init.restype = ctypes.c_void_p
    lib.seccomp_release.argtypes = [ctypes.c_void_p]
    lib.seccomp_release.restype = None
    lib.seccomp_syscall_resolve_name.argtypes = [ctypes.c_char_p]
    lib.seccomp_rule_add_array.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.c_int,
                                           ctypes.c_uint, ctypes.POINTER(Comparison)]
    lib.seccomp_export_bpf.argtypes = [ctypes.c_void_p, ctypes.c_int]
    ctx = lib.seccomp_init(0x50000 | errno.EPERM)
    if not ctx:
        raise RuntimeError("OCI seccomp initialisation failed")
    try:
        for row in policy["syscalls"]:
            assert row.keys() <= {"names", "action", "args"} and row["action"] == "SCMP_ACT_ALLOW"
            args = row.get("args", [])
            assert all(a.keys() == {"index", "op", "value"} and a["op"] == "SCMP_CMP_EQ" for a in args)
            comparisons = (Comparison * len(args))(*(Comparison(a["index"], 4, a["value"], 0) for a in args))
            for name in row["names"]:
                nr = lib.seccomp_syscall_resolve_name(name.encode("ascii"))
                if nr < 0 or lib.seccomp_rule_add_array(ctx, 0x7fff0000, nr, len(args), comparisons):
                    raise RuntimeError("OCI seccomp rule failed")
        with tempfile.TemporaryFile() as out:
            if lib.seccomp_export_bpf(ctx, out.fileno()):
                raise RuntimeError("OCI seccomp export failed")
            out.seek(0)
            return out.read()
    finally:
        lib.seccomp_release(ctx)


def inherited_filters(oci):
    candidate.restrict_runtime_signals()
    install_filter(oci)

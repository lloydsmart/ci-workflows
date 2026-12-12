"""Fixed synthetic shfmt profile. The guest and OCI lists share one syscall contract."""
import base64
import struct

import oci_fixture_helper as helper

SIZE = 2916536
DIGEST = "d9fbb2a9c33d13f47e7618cf362a914d029d02a6df124064fff04fd688a745ea"
NAME = "-check file"
# Independently reviewed synthetic bytes. No caller-supplied path, options or content.
CASES = {
    b"#!/bin/sh\nprintf '%s\\n' ok\n": "posix",
    b"#!/bin/bash\nif true;then echo ok;fi\n": "bash",
    b"#!/bin/bash\nif then\n": "bash",
    b"#!/bin/mksh\nprint ok\n": "mksh",
    b"#!/usr/bin/env bats\n@test \"check\" {\n\ttrue\n}\n": "bats",
    b"#!/bin/sh\n# PRIVATE_FIXTURE_" + b"x" * 520 + b"\n": "posix",
}

# x86-64 syscall numbers and equality tests over the kernel argument words.
# Each row is one alternative. No executable mmap/mprotect, fork, namespaces,
# sockets, new file creation, ptrace, further seccomp or arbitrary signals.
RULES = [(name, nr, ()) for name, nr in (
    ("read", 0), ("close", 3), ("fstat", 5), ("munmap", 11),
    ("rt_sigaction", 13), ("rt_sigprocmask", 14), ("rt_sigreturn", 15),
    ("sched_yield", 24), ("nanosleep", 35), ("getpid", 39), ("execve", 59),
    ("exit", 60), ("sigaltstack", 131), ("gettid", 186), ("exit_group", 231),
    ("newfstatat", 262), ("clock_gettime", 228),
)]
RULES += [
    ("write", 1, ((0, fd),)) for fd in (1, 2)
] + [
    ("mmap", 9, ((2, prot), (3, flags))) for prot in (0, 3) for flags in (0x22, 0x32)
] + [
    ("clone", 56, ((0, flags),)) for flags in (0x50f00, 0xd0f00)
] + [
    ("openat", 257, ((2, flags),)) for flags in (0, 0x80000)
] + [
    ("futex", 202, ((1, op),)) for op in (128, 129)
] + [
    ("madvise", 28, ((2, advice),)) for advice in (4, 8, 14, 15)
] + [
    ("fcntl", 72, ((1, 1),)),  # F_GETFD on inherited stdio
    ("arch_prctl", 158, ((0, 0x1002),)), ("sched_getaffinity", 204, ((0, 0),)),
]

def configure(config, dialect):
    if dialect not in CASES.values():
        raise ValueError("shfmt_dialect")
    config["process"]["args"].append("-ln=" + dialect)
    configure_rules(config, RULES)


def configure_rules(config, rules):
    syscalls = config["linux"]["seccomp"]["syscalls"]
    syscalls[:] = [row for row in syscalls if row["names"] != ["mmap"]]
    for name, _, args in rules:
        if name in syscalls[0]["names"]:
            continue
        row = {"names": [name], "action": "SCMP_ACT_ALLOW"}
        if args:
            row["args"] = [{"index": i, "op": "SCMP_CMP_EQ", "value": v} for i, v in args]
        syscalls.append(row)

def filter_bytes():
    return compile_rules(RULES)


def compile_rules(rules, observed=()):
    # Deny x32 implicitly by exact syscall number. Compare both halves of
    # restricted arguments, including clone flags. All jumps stay within a row.
    def ins(op, value, yes=0, no=0):
        return struct.pack("<HBBI", op, yes, no, value)
    program = [ins(0x20, 4), ins(0x15, 0xc000003e, 1), ins(0x06, 0x80000000)]
    for _, nr, args in rules:
        tests = [(16 + 8*i + half, word) for i, value in args for half, word in ((0, value), (4, 0))]
        program.extend((ins(0x20, 0), ins(0x15, nr, no=2*len(tests)+1)))
        for index, (offset, word) in enumerate(tests):
            program.extend((ins(0x20, offset), ins(0x15, word, no=2*(len(tests)-index)-1)))
        program.append(ins(0x06, 0x7ff00000 if nr in observed else 0x7fff0000))
    program.append(ins(0x06, 0x50001))
    return b"".join(program)

def gate():
    policy = filter_bytes()
    return helper.native_elf(GATE_TEXT + struct.pack("<H6x", len(policy)//8) + policy)

# Reassembled from oci-trusted-gate.S with SHFMT=1.
GATE_TEXT = base64.b64decode("""
SIM8JAMPhREEAABMi3QkGA+FBgQAAEiLfCQISI01oQQAAOgDBAAAD4XvAwAASIt8JBBIjTWfBAAA6OwDAABMjT2T
BAAAdDhIi3wkEEiNNX4EAADo0gMAAEyNPXIEAAB0HkiLfCQQSI01XAQAAOi4AwAAD4WkAwAATI09SgQAAEiB7MAC
AABIiecxwLlYAAAA80irSI01RgQAALoAAAsA6JcDAABIg/gED4VuAwAAvwQAAABIjbQkoAAAALoAAgAAuNkAAAAP
BUiFwA+ITAMAAHRXSI0cBg+3ThCD+RUPgjkDAABIjRQOSDnaD4csAwAAD7ZGEzwudROAfhQAdCFmg34ULg+FEwMA
AOsULDA8BA+HBwMAAIB+FAAPhf0CAABIidZIOd5yr+uFvwQAAADoGAMAAL//////MfYx0rgpAAAADwVIg/j/D4XP
AgAAv/////++AAAAELg0AQAADwVIg/j/D4W0AgAASI09kAMAAEiJ/kiJ+kUx0kUxwLilAAAADwVIg/j/D4WQAgAA
TI0ldAMAALsEAAAASWM0JEwB5kGLVCQEg/sNdQRJjXcB6IkCAAA52A+FYgIAAIlcnEhJg8QI/8OD+xN1z0iNRCQ4
SIlEJBBIx0QkGAEAAABIjUQkSEiJRCQgSMdEJChQAAAASMdEJEhMAAAAx0QkUAEAAADHRCRUAQAAAEiNBfECAABI
iUQkOEjHRCRABwAAAL8DAAAASInmugBAAAC4LgAAAA8FSIP4Bw+F4QEAAL8DAAAAvgEAAAC4MAAAAA8FSIXAD4XH
AQAAvwQAAAC+DAAAAOj0AQAAvw4AAAC+/////+jlAQAASI2EJKAAAABIiUQkOOjiAQAASIP4Bw+FjQEAAIG8JKAA
AABPQ0kxD4V8AQAAZoG8JKQAAABSVQ+FbAEAAIC8JKYAAABOD4VeAQAASIN8JCggD4VSAQAASIN8JEgcD4VGAQAA
g3wkUAEPhTsBAACDfCRUAg+FMAEAAOh2AQAASIXAD4UiAQAASIN8JCgAD4UWAQAAvwMAAADoOwEAAEiNBbIBAABM
Ofh1Y7g5AAAADwVIhcAPiPAAAAB0PTH/vv/////oHgEAAL//////MfYx0kUx0rg9AAAADwVIhcB/6EiD+Px04kiD
+PYPhboAAAAx/7g8AAAADwUPtwWWBAAAZokEJEiNBZMEAADrDWbHBCQXAEiNBewCAABIiUQkCL8BAAAAMfZIieK4
PQEAAA8FSIXAdXVIjT0qAQAASTn/dAlIjT00AQAA6xG/DQAAAOiFAAAASI09CwEAAGoASI0FCgQAAFBIieJqAEiN
BQoEAABQSI0FFQQAAFBIjQUQBAAAUEFWQVdIiea4OwAAAA8FSIP4+HQNSIP4/nUOv3oAAADrDL95AAAA6wW/AQAA
ALg8AAAADwUPC4oHOgZ1Ckj/x0j/xoTAdfDDv5z///9FMdK4AQEAAA8Fw7gDAAAADwVIhcB1xcMx0ri0AQAADwVI
hcB1tsPHhCS4AAAAAwAAAMeEJLwAAAABAAAASI28JLgAAAC+AQAAALqgDwAAuAcAAAAPBYP4AXWBSMdEJDAgAAAA
SI10JAi/AwAAADHSuC8AAAAPBYN8JDgAD4Va////wy9nYXRlAC9sZWFkZXIAL3Byb2JlAC9zYW1wbGUAL3Byb2Mv
c2VsZi9mZAAvcHJvYy9zZWxmL2ZkLzEzAABPQ0kxT0JTeAAAAAAACACCAAAAAAAIAI0AAAAAAAgAlwAAAAAACACh
AAAAAAAIAK4AAAAAAAgAuAAAAAAACADCAAAAAAALALwAAAAAAAgAsP///wAACgC7AAAAAAAIAMgAAAAAAAgA0wAA
AAAACADsAAAAAAAIAPQAAAAAAAsAL3Byb2Mvc2VsZi9ucy9tbnQAL3Byb2Mvc2VsZi9ucy91c2VyAC9wcm9jL3Nl
bGYvbnMvbmV0AC9wcm9jL3NlbGYvbnMvcGlkAC9wcm9jL3NlbGYvbnMvY2dyb3VwAC9wcm9jL3NlbGYvbnMvdXRz
AC9wcm9jL3NlbGYvbnMvaXBjAC8AL3Byb2Mvc2VsZi9leGUAL3Byb2Mvc2VsZi9tb3VudGluZm8AL3Byb2Mvc2Vs
Zi9uZXQvZGV2AC9wcm9jL3NlbGYvYXR0ci9hcHBhcm1vci9jdXJyZW50AC9wcm9jL3NlbGYvbWFwcwBmb3JtYXRz
AJAPH0AAIAAAAAQAAAAVAAEAPgAAwAYAAAAAAACAIAAAAAAAAAAVABEAAQAAABUAEAADAAAAFQAPADsAAAAVAA4A
PAAAABUADQB9AAAAFQAMANkAAAAVAAsAAQEAABUAAQCdAAAABgAAAAEABQAgAAAAEAAAABUABwAXAAAAFQAGACcA
AAAVAAUAFQAAABUAAQAvAAAABgAAAAEABQAgAAAAGAAAABUAAQABAAAABgAAAAEABQAGAAAAAAD/fyAAAAAEAAAA
FQABAD4AAMAGAAAAAAAAgCAAAAAAAAAAFQAQAAEAAAAVAA8AAwAAABUADgAjAAAAFQANADkAAAAVAAwAOwAAABUA
CwA8AAAAFQAKAD0AAAAVAAkAAQEAABUACAAOAAAAFQABAAkAAAAGAAAAAQAFACAAAAAgAAAAFQABAAMAAAAGAAAA
AQAFACAAAAAoAAAAFQABACIAAAAGAAAAAQAFAAYAAAAAAP9/R09NQVhQUk9DUz0xAGlucHV0cy8tY2hlY2sgZmls
ZQAtLQAtaT0wAA==
""")

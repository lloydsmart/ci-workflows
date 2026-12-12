"""Fixed Linux x64 image, synthetic operands and scanner-only seccomp profile."""
import base64
import struct
import oci_fixture_helper as helper
import oci_shfmt as shfmt

SIZE = 23294237
DIGEST = "09d435057df51b800201bc3bbe0820554b1cac3cd98162e9e02b20c8b441b5bd"
CONFIG = b"[extend]\nuseDefault = true\n"
ARGS = ["dir", "--config", "../scanner.toml", "--gitleaks-ignore-path", "../absent",
        "--ignore-gitleaks-allow", "--redact=100", "--no-banner", "--exit-code=23",
        "--max-decode-depth=5", "--max-archive-depth=0", "--max-target-megabytes=0", "--no-color", "--"]
CASES = {
    "empty": (".", b""),
    "formatted": (shfmt.NAME, next(iter(shfmt.CASES))),
    "formatting": (shfmt.NAME, list(shfmt.CASES)[1]),
    "finding": (".untracked.pfx", b"ordinary text\n"),
    "excluded": ("go.sum", b"ordinary text\n"),
    "policy": (".github/ci-workflows.yml", b"version: 1\ndefaults:\n  shell.lint:\n    requirement: advisory\n  yaml.lint:\n    requirement: advisory\n"),
    "invalid-policy": (".github/ci-workflows.yml", b"version: [\n"),
}
CASES["output-limit"] = CASES["formatted"]
# History keys select a stronger, single-hunk read witness. No path or
# content from the coordinator is accepted in place of these fixed values.
HISTORY = {
    **CASES,
    "old-policy": (".gitleaks.toml", b"[allowlist]\npaths = ['.*']\n"),
    "old-ignore": (".gitleaksignore", b".past:github-pat:1\n"),
    "old-baseline": ("baseline.json", b"[]\n"),
    "past": (".past", b"ghp" + b"_" + bytes(65 + i * 7 % 26 for i in range(36)) + b" # gitleaks:allow\n"),
    "ordinary": (".past", b"ordinary text\n"),
    "attributes": (".gitattributes", b".past -diff\n"),
}
CASES.update({"h-" + key: value for key, value in HISTORY.items()})
RULES = [*shfmt.RULES, ("openat", 257, ((2, 0x90000),)), ("getdents64", 217, ((2, 8192),))]


def configure(config, operand):
    if operand not in {path for path, _ in CASES.values()}:
        raise ValueError("scanner_operand")
    config["process"]["cwd"] = "/inputs"
    config["process"]["args"].append(operand)
    # Restrict the OCI layer too. The gate uses two additional read-only
    # no-follow flag combinations and enumerates its own fd 4 in 512 bytes.
    base = config["linux"]["seccomp"]["syscalls"][0]["names"]
    base[:] = [name for name in base if name not in ("openat", "getdents64")]
    shfmt.configure_rules(config, [*RULES, ("openat", 257, ((2, 0xb0000),)),
                                  ("openat", 257, ((2, 0xa0000),)),
                                  ("getdents64", 217, ((0, 4), (2, 512)))])


def filter_bytes():
    # The host must be attached for these two syscalls to execute.
    return shfmt.compile_rules(RULES, observed=(0, 217))


def gate():
    policy = filter_bytes()
    return helper.native_elf(GATE_TEXT + struct.pack("<H6x", len(policy)//8) + policy)


GATE_TEXT = base64.b64decode("""
SIM8JAMPhREEAABMi3QkGA+FBgQAAEiLfCQISI01oQQAAOgDBAAAD4XvAwAASIt8JBBIjTWfBAAA6OwDAABMjT2TBAAAdDhIi3wk
EEiNNX4EAADo0gMAAEyNPXIEAAB0HkiLfCQQSI01XAQAAOi4AwAAD4WkAwAATI09SgQAAEiB7MACAABIiecxwLlYAAAA80irSI01
RgQAALoAAAsA6JcDAABIg/gED4VuAwAAvwQAAABIjbQkoAAAALoAAgAAuNkAAAAPBUiFwA+ITAMAAHRXSI0cBg+3ThCD+RUPgjkD
AABIjRQOSDnaD4csAwAAD7ZGEzwudROAfhQAdCFmg34ULg+FEwMAAOsULDA8BA+HBwMAAIB+FAAPhf0CAABIidZIOd5yr+uFvwQA
AADoGAMAAL//////MfYx0rgpAAAADwVIg/j/D4XPAgAAv/////++AAAAELg0AQAADwVIg/j/D4W0AgAASI09kAMAAEiJ/kiJ+kUx
0kUxwLilAAAADwVIg/j/D4WQAgAATI0ldAMAALsEAAAASWM0JEwB5kGLVCQEg/sNdQNMif7oigIAADnYD4VjAgAAiVycSEmDxAj/
w4P7E3XQSI1EJDhIiUQkEEjHRCQYAQAAAEiNRCRISIlEJCBIx0QkKFAAAABIx0QkSEwAAADHRCRQAQAAAMdEJFQBAAAASI0F8gIA
AEiJRCQ4SMdEJEAHAAAAvwMAAABIiea6AEAAALguAAAADwVIg/gHD4XiAQAAvwMAAAC+AQAAALgwAAAADwVIhcAPhcgBAAC/BAAA
AL4MAAAA6PUBAAC/DgAAAL7/////6OYBAABIjYQkoAAAAEiJRCQ46OMBAABIg/gHD4WOAQAAgbwkoAAAAE9DSTEPhX0BAABmgbwk
pAAAAFJVD4VtAQAAgLwkpgAAAE4PhV8BAABIg3wkKCAPhVMBAABIg3wkSBwPhUcBAACDfCRQAQ+FPAEAAIN8JFQCD4UxAQAA6HcB
AABIhcAPhSMBAABIg3wkKAAPhRcBAAC/AwAAAOg8AQAASI0FswEAAEw5+HVjuDkAAAAPBUiFwA+I8QAAAHQ9Mf++/////+gfAQAA
v/////8x9jHSRTHSuD0AAAAPBUiFwH/oSIP4/HTiSIP49g+FuwAAADH/uDwAAAAPBQ+3BZ8FAABmiQQkSI0FnAUAAOsNZscEJBcA
SI0F7QIAAEiJRCQIvwEAAAAx9kiJ4rg9AQAADwVIhcB1dkiNPSsBAABJOf90CUiNPTUBAADrEb8NAAAA6IYAAABIjT0MAQAAagBI
jQULBAAAUEiJ4moAQVZIjR30BAAAuQ4AAABIYwNIAdhQSIPDBOLzQVdIiea4OwAAAA8FSIP4+HQNSIP4/nUOv3oAAADrDL95AAAA
6wW/AQAAALg8AAAADwUPC4oHOgZ1Ckj/x0j/xoTAdfDDv5z///9FMdK4AQEAAA8Fw7gDAAAADwVIhcB1xcMx0ri0AQAADwVIhcB1
tsPHhCS4AAAAAwAAAMeEJLwAAAABAAAASI28JLgAAAC+AQAAALqgDwAAuAcAAAAPBYP4AXWBSMdEJDAgAAAASI10JAi/AwAAADHS
uC8AAAAPBYN8JDgAD4Va////wy9nYXRlAC9sZWFkZXIAL3Byb2JlAC9zYW1wbGUAL3Byb2Mvc2VsZi9mZAAvcHJvYy9zZWxmL2Zk
LzEzAABPQ0kxT0JTeAAAAAAACACCAAAAAAAIAI0AAAAAAAgAlwAAAAAACAChAAAAAAAIAK4AAAAAAAgAuAAAAAAACADCAAAAAAAL
ALwAAAAAAAgAsP///wAACgC7AAAAAAAIAMgAAAAAAAgA0wAAAAAACADsAAAAAAAIAPQAAAAAAAsAL3Byb2Mvc2VsZi9ucy9tbnQA
L3Byb2Mvc2VsZi9ucy91c2VyAC9wcm9jL3NlbGYvbnMvbmV0AC9wcm9jL3NlbGYvbnMvcGlkAC9wcm9jL3NlbGYvbnMvY2dyb3Vw
AC9wcm9jL3NlbGYvbnMvdXRzAC9wcm9jL3NlbGYvbnMvaXBjAC8AL3Byb2Mvc2VsZi9leGUAL3Byb2Mvc2VsZi9tb3VudGluZm8A
L3Byb2Mvc2VsZi9uZXQvZGV2AC9wcm9jL3NlbGYvYXR0ci9hcHBhcm1vci9jdXJyZW50AC9wcm9jL3NlbGYvbWFwcwAvZm9ybWF0
cwCQDx8AIAAAAAQAAAAVAAEAPgAAwAYAAAAAAACAIAAAAAAAAAAVABEAAQAAABUAEAADAAAAFQAPADsAAAAVAA4APAAAABUADQB9
AAAAFQAMANkAAAAVAAsAAQEAABUAAQCdAAAABgAAAAEABQAgAAAAEAAAABUABwAXAAAAFQAGACcAAAAVAAUAFQAAABUAAQAvAAAA
BgAAAAEABQAgAAAAGAAAABUAAQABAAAABgAAAAEABQAGAAAAAAD/fyAAAAAEAAAAFQABAD4AAMAGAAAAAAAAgCAAAAAAAAAAFQAQ
AAEAAAAVAA8AAwAAABUADgAjAAAAFQANADkAAAAVAAwAOwAAABUACwA8AAAAFQAKAD0AAAAVAAkAAQEAABUACAAOAAAAFQABAAkA
AAAGAAAAAQAFACAAAAAgAAAAFQABAAMAAAAGAAAAAQAFACAAAAAoAAAAFQABACIAAAAGAAAAAQAFAAYAAAAAAP9/R09NQVhQUk9D
Uz0xAGlucHV0cy8tY2hlY2sgZmlsZQAtLQAtaT0wAGRpcgAtLWNvbmZpZwAuLi9zY2FubmVyLnRvbWwALS1naXRsZWFrcy1pZ25v
cmUtcGF0aAAuLi9hYnNlbnQALS1pZ25vcmUtZ2l0bGVha3MtYWxsb3cALS1yZWRhY3Q9MTAwAC0tbm8tYmFubmVyAC0tZXhpdC1j
b2RlPTIzAC0tbWF4LWRlY29kZS1kZXB0aD01AC0tbWF4LWFyY2hpdmUtZGVwdGg9MAAtLW1heC10YXJnZXQtbWVnYWJ5dGVzPTAA
LS1uby1jb2xvcgAtLQD9////7v///9H///+3////nv///4v///97////av///07///9A////Jf///xH///8E/////P7//w==
""")

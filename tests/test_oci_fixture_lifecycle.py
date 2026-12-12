"""Exercise the fixture coordinator through its create, start and decision boundaries."""

from contextlib import ExitStack, nullcontext, redirect_stdout
from hashlib import sha256
import importlib.util
import io
import json
import os
from pathlib import Path
import re
import socket
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("oci_lifecycle", ROOT / "scripts/oci-workload-lifecycle.py")
trial = importlib.util.module_from_spec(spec)
spec.loader.exec_module(trial)


class Lifecycle(unittest.TestCase):
    def setUp(self):
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        self.base = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.log = self.stack.enter_context(redirect_stdout(io.StringIO()))

    def test_workflow_pins_every_input(self):
        workflow = (ROOT / ".github/workflows/oci-workload-lifecycle.yml").read_text()
        pins = re.findall(r"^          fetch_probe ([\w.-]+) ([0-9a-f]{64})$", workflow, re.M)
        names = {"isolation-preflight.py", "isolation-runtime-feasibility.py", "oci_fixture_formats.py",
                 "oci_fixture_owner.py", "oci_fixture_candidate.py", "oci_fixture_helper.py",
                 "oci_fixture_observer.py", "oci-workload-lifecycle.py", "oci_fixture_prepare.py",
                 "oci_fixture_loads.py", "oci_fixture_supervision.py", "oci_fixture_qualification.py",
                 "oci_fixture_recovery.py", "oci_internal_service.py", "oci_internal_prepare.py", "oci_shfmt.py",
                 "oci_gitleaks.py", "oci_scanner_witness.py"}
        self.assertEqual(set(name for name, _ in pins), names)
        self.assertEqual(len(pins), len(names))
        for name, digest in pins:
            self.assertEqual(sha256((ROOT / "scripts" / name).read_bytes()).hexdigest(), digest)
            self.assertLessEqual((ROOT / "scripts" / name).stat().st_size, 32768)

    def test_service_credentials_refuse_admission_before_runtime(self):
        status = {k: "0" for k in ("CapEff", "CapPrm", "CapAmb", "CapInh", "CapBnd")}
        status.update(Uid="61001 " * 4, Gid="61001 " * 4, Groups="61001", NoNewPrivs="1")
        for key, bad in (("Uid", "0 " * 4), ("Gid", ""), ("Groups", "61001 27"),
                         *((k, "1") for k in status if k.startswith("Cap")), ("NoNewPrivs", "0"), (None, None)):
            sample = status if key is None else {**status, key: bad}
            with (self.subTest(key=key), patch.object(trial.pf, "status", return_value=sample),
                  patch.object(os, "getresuid", return_value=(61001,) * 3),
                  patch.object(os, "getresgid", return_value=(61001,) * 3),
                  patch.object(os, "getgroups", return_value=[61001]),
                  patch.object(trial.candidate, "verify_candidate") as admit):
                if key is None:
                    trial.service_identity(61001, 61001)
                else:
                    with self.assertRaises(trial.Observation):
                        trial.service("unused", 61001, 61001)
                admit.assert_not_called()

    def test_system_delegation_requires_actual_location_controllers_and_service_ceilings(self):
        unit = "preflight-" + "a" * 32 + ".service"
        domain = self.base / "system.slice" / unit
        domain.mkdir(parents=True)
        values = {"cgroup.controllers": "cpu memory pids", "cpu.max": "75000 100000",
                  "memory.max": "201326592", "memory.swap.max": "0", "pids.max": "40"}
        for key, value in values.items():
            (domain / key).write_text(value)
        with patch.object(trial.owner, "CGROUP", self.base), patch.object(trial.pf, "domain", return_value=domain) as locate:
            self.assertEqual(trial.service_domain(unit), domain)
            for key, value in values.items():
                (domain / key).write_text("memory" if key == "cgroup.controllers" else "max")
                with self.subTest(key=key), self.assertRaises(trial.Observation):
                    trial.service_domain(unit)
                (domain / key).write_text(value)
            locate.return_value = self.base / "user.slice" / unit
            with self.assertRaises(trial.Observation):
                trial.service_domain(unit)

    def test_bundles_enforce_advisory_controls(self):
        for role in ("ancestor", "workload", "withheld", "refusal"):
            c = trial.Container(self.base, role)
            config = json.loads((c.bundle / "config.json").read_text())
            self.assertEqual(config["process"]["args"], ["/gate", "/sample" if role == "ancestor" else "/probe"])
            self.assertEqual(config["process"]["env"], [])
            self.assertEqual(sha256((c.root / "gate").read_bytes()).hexdigest(), trial.helper.HELPER_SHA256)
            self.assertTrue(config["root"]["readonly"])
            self.assertFalse(config["process"]["terminal"])
            self.assertTrue(config["process"]["noNewPrivileges"])
            self.assertTrue(all(x == [] for x in config["process"]["capabilities"].values()))
            self.assertNotIn("hooks", config)
            self.assertNotIn("annotations", config)
            self.assertNotIn("cgroupsPath", config["linux"])
            self.assertNotIn("rootfsPropagation", config["linux"])
            self.assertTrue(all(set(x) == {"type"} for x in config["linux"]["namespaces"]))
            mounts = {x["destination"]: x for x in config["mounts"]}
            self.assertEqual(set(mounts), {"/dev", "/proc", "/formats"})
            self.assertEqual(mounts["/dev"]["type"], "tmpfs")
            self.assertNotIn("tmpcopyup", mounts["/dev"]["options"])
            self.assertEqual(mounts["/proc"]["type"], "proc")
            self.assertEqual(mounts["/formats"]["options"][0], "rw" if role == "ancestor" else "ro")
            self.assertFalse(any(x.is_symlink() for x in c.root.rglob("*")))
            seccomp = config["linux"]["seccomp"]
            self.assertEqual(seccomp["defaultAction"], "SCMP_ACT_ERRNO")
            for rule in seccomp["syscalls"]:
                self.assertNotIn("socket", rule["names"])
                if "sendmsg" in rule["names"]:
                    self.assertEqual(rule["args"], [{"index": 0, "op": "SCMP_CMP_EQ", "value": 3}])

    def test_nested_control_uses_the_verified_ancestor_and_single_id_maps(self):
        # Exercise the live coordinator's positive path with synthetic runtime
        # observations. The child mapping is relative to the retained parent.
        ancestor, child = Mock(), Mock()
        ancestor.role, child.role = "ancestor", "workload"
        registry = ancestor.verify.return_value
        with (patch.object(trial, "Container", side_effect=[ancestor, child]) as create,
              patch.object(trial.formats, "verify_empty") as empty):
            self.assertEqual(trial.live_case(self.base, "/trial", 4, "host", False), 0)
        self.assertEqual([c.args for c in create.call_args_list],
                         [(self.base, "ancestor", None), (self.base, "workload", registry.namespace)])
        ancestor.release_payload.assert_called_once_with()
        ancestor.marker.assert_called_once_with(trial.formats.POSITIVE)
        child.start_helper.assert_called_once_with()
        self.assertIs(child.verify.call_args.args[-1], registry)
        child.release_payload.assert_called_once_with()
        child.marker.assert_called_once_with(trial.formats.NEGATIVE)
        empty.assert_called_once_with(child.verify.return_value.fd)

        with patch.object(os, "getuid", return_value=61001), patch.object(os, "getgid", return_value=61001):
            for role, parent, mapped in (("ancestor", None, 61001), ("workload", 42, 0)):
                container = trial.Container(self.base, role, parent)
                linux = json.loads((container.bundle / "config.json").read_text())["linux"]
                for field in ("uidMappings", "gidMappings"):
                    self.assertEqual(linux[field], [{"containerID": 0, "hostID": mapped, "size": 1}])

    def basic_pair(self):
        # Coordinator sequencing tests replace the separate credential verifier.
        return socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)

    def bind(self, role):
        c = trial.Container(self.base, role)
        with patch.object(c, "invoke"), patch.object(trial.evidence, "socket_pair", self.basic_pair):
            c.create(self.stack)
        c.fifo.parent.mkdir()
        os.mkfifo(c.fifo)
        c.pidfile.write_text(str(os.getpid()))
        state = json.dumps({"id": role, "status": "created", "bundle": str(c.bundle), "pid": os.getpid()})
        with patch.object(c, "invoke", return_value=state):
            members = self.stack.enter_context(tempfile.TemporaryFile())
            members.write(f"{os.getpid()}\n".encode())
            members.flush()
            c.bind_created(self.stack, trial.owner.membership("self"), members.fileno())
        return c

    def require_fixture_socket(self):
        try:
            host, guest = trial.evidence.socket_pair()
        except PermissionError:
            if os.environ.get("GITHUB_ACTIONS") == "true":
                raise
            self.skipTest("kernel denied private socket credentials")
        host.close()
        guest.close()

    def test_create_exec_passes_only_the_connected_channel_above_stdio(self):
        self.require_fixture_socket()
        c = trial.Container(self.base, "workload")
        canary = self.stack.enter_context(tempfile.TemporaryFile())
        os.set_inheritable(canary.fileno(), True)
        runtime = self.base / "fixture-runtime"
        runtime.write_text(f"#!{sys.executable} -I\n" + """
import os, socket, sys
assert '--preserve-fds=1' in sys.argv and 'LISTEN_FDS' not in os.environ
assert not [n for n in os.listdir('/proc/self/fd') if int(n) > 3 and os.path.exists('/proc/self/fd/' + n)]
s = socket.socket(fileno=3)
assert s.getsockopt(socket.SOL_SOCKET, socket.SO_TYPE) == socket.SOCK_SEQPACKET
assert s.getsockopt(socket.SOL_SOCKET, socket.SO_PASSCRED)
s.send(b'fixed-fixture')
""")
        runtime.chmod(0o500)
        with patch.object(trial.candidate, "RUNTIME", runtime), patch.object(trial.candidate, "restrict_runtime_signals"):
            c.create(self.stack)
        self.assertEqual(c.channel.recv(32), b"fixed-fixture")
        self.assertEqual(c.output.read_bytes(), b"")

    def test_refusal_and_replaced_fifo_never_request_start(self):
        for role in ("refusal", "workload"):
            c = self.bind(role)
            if role == "workload":
                c.fifo.unlink()
                os.mkfifo(c.fifo)
            with patch.object(c, "invoke") as invoke, self.assertRaises(trial.Observation):
                c.start_helper()
            invoke.assert_not_called()

    def test_unexpected_held_credentials_refuse_helper_start(self):
        c = self.bind("workload")
        with (patch.object(trial.evidence, "check_credentials", side_effect=trial.evidence.ObserverError("helper_supplementary_groups")),
              patch.object(c, "invoke") as invoke, self.assertRaises(trial.evidence.ObserverError)):
            c.start_helper()
        invoke.assert_not_called()

    def test_failed_start_is_consumed(self):
        c = self.bind("workload")
        with (patch.object(trial.evidence, "check_credentials", return_value=1),
              patch.object(c, "invoke", side_effect=trial.Observation("command_failed")) as invoke):
            for _ in range(2):
                with self.assertRaises(trial.Observation):
                    c.start_helper()
            invoke.assert_called_once_with("start")

    def started(self, role):
        c = self.bind(role)
        with patch.object(trial.evidence, "check_credentials", return_value=1), patch.object(c, "invoke") as invoke:
            c.start_helper()
            invoke.assert_called_once_with("start")
        c.channel, peer = self.basic_pair()
        self.stack.enter_context(c.channel)
        self.stack.enter_context(peer)
        peer.setblocking(False)
        return c, peer

    def test_start_or_incomplete_evidence_cannot_issue_a_release(self):
        for role, fail_at in (("workload", "packet"), ("ancestor", "registry")):
            c, peer = self.started(role)
            with self.assertRaises(trial.Observation):
                c.release_payload()
            with (patch.object(trial.evidence, "observe", side_effect=
                               trial.evidence.ObserverError("descriptor_mismatch") if fail_at == "packet" else None),
                  patch.object(trial.formats, "ancestor_registry", side_effect=trial.formats.FormatError("registry_mismatch")),
                  self.assertRaises((trial.evidence.ObserverError, trial.formats.FormatError))):
                c.verify(self.stack, Mock(), Mock())
            with self.assertRaises(trial.Observation):
                c.release_payload()
            with self.assertRaises(BlockingIOError):
                peer.recv(64)

    def verified(self, role):
        c, peer = self.started(role)
        with (patch.object(trial.evidence, "observe"), patch.object(trial.formats, "private_registry"),
              patch.object(trial.formats, "child_registry"), patch.object(trial, "reject_substitution")):
            c.verify(self.stack, Mock(), Mock())
        return c, peer

    def test_verified_release_is_exact_single_use_and_terminated_by_eof(self):
        self.require_fixture_socket()
        c, peer = self.verified("workload")
        c.release_payload()
        with self.assertRaises(trial.Observation):
            c.release_payload()
        self.assertEqual(peer.recv(32), b"OCI1RUN")
        self.assertEqual(peer.recv(32), b"")

    def test_withheld_or_changed_membership_or_early_marker_refuses_final_release(self):
        for role, reason in (("withheld", "role"), ("workload", "membership")):
            c, peer = self.verified(role)
            if reason == "membership":
                c.membership += "/different"
            with self.assertRaises((trial.evidence.ObserverError, trial.Observation)):
                c.release_payload()
            with self.assertRaises(BlockingIOError):
                peer.recv(32)
        c, peer = self.started("ancestor")
        c.output.write_bytes(trial.formats.POSITIVE)
        with self.assertRaises(trial.Observation), patch.object(trial.formats, "ancestor_registry") as register:
            c.verify(self.stack, Mock())
        register.assert_not_called()
        with self.assertRaises(BlockingIOError):
            peer.recv(32)

    def test_disappearance_from_original_leaf_consumes_verified_release(self):
        c, peer = self.verified("workload")
        os.ftruncate(c.members, 0)
        with self.assertRaises(trial.Observation):
            c.release_payload()
        with self.assertRaises(BlockingIOError):
            peer.recv(32)

    def test_child_needs_each_native_observation_in_order(self):
        for wrong in (b"", trial.formats.POSITIVE, trial.formats.NEGATIVE + b"private-sentinel",
                      trial.formats.NEGATIVE.replace(b"sample=enoexec\n", b"")):
            with self.assertRaises(trial.Observation):
                trial.payload_controls(wrong)
        trial.payload_controls(trial.formats.NEGATIVE)
        self.assertNotIn("private-sentinel", self.log.getvalue())

    def test_evidence_failure_returns_through_original_cleanup_owner(self):
        # Simulate the delegated control files and crun. The owner forks, admits
        # and reaps its real worker. Only the original kill handle may be used.
        (self.base / "cgroup.procs").touch()
        leaf = os.open(self.base, os.O_DIRECTORY)
        self.stack.callback(os.close, leaf)
        kill = self.stack.enter_context((self.base / "kill").open("wb", buffering=0))
        (self.base / "kill").rename(self.base / "original-kill")
        (self.base / "kill").touch()
        (self.base / "events").write_bytes(b"populated 0\n")
        events = self.stack.enter_context((self.base / "events").open("rb"))
        parent = os.dup(leaf)
        self.stack.callback(os.close, parent)
        controls = (parent, leaf, kill.fileno(), events.fileno())
        membership = trial.owner.membership("self")
        population = iter((True, True))
        read_population = trial.owner.populated

        def populated(fd):
            occupied = next(population, None)
            return read_population(fd) if occupied is None else occupied

        def invoke(c, operation, guest=None):
            if operation == "create":
                c.fifo.parent.mkdir()
                os.mkfifo(c.fifo)
                c.pidfile.write_text(str(os.getpid()))
            elif operation == "state":
                return json.dumps({"id": c.role, "status": "created", "bundle": str(c.bundle),
                                   "pid": os.getpid()}).encode()
            elif operation == "start":
                (self.base / "helper-start").touch()

        report = self.base / "report"
        with (patch.object(trial.owner, "held_scope", return_value=nullcontext((membership, controls))),
              patch.object(trial.owner, "populated", populated),
              patch.object(trial.evidence, "socket_pair", self.basic_pair),
              patch.object(trial.Container, "invoke", invoke),
              patch.object(trial.evidence, "check_credentials", return_value=1),
              patch.object(trial.evidence, "observe", side_effect=trial.evidence.ObserverError("helper_image_identity")),
              report.open("w") as log, redirect_stdout(log),
              self.assertRaisesRegex(trial.Observation, "^incomplete$")):
            trial.checked_case(self.base, None, False)
        self.assertTrue((self.base / "helper-start").exists())
        self.assertEqual((self.base / "original-kill").read_bytes(), b"1")
        self.assertEqual((self.base / "kill").read_bytes(), b"")
        result = report.read_text()
        self.assertIn("ancestor_effective_boundary=helper_image_identity", result)
        self.assertIn("workload_original_subtree_cleanup=passed", result)
        self.assertNotIn("ancestor_control_release", result)

    def test_refusal_requires_live_scope_and_both_outputs_empty_after_cleanup(self):
        for name in ("refusal", "withheld"):
            (self.base / name).mkdir()
            (self.base / name / "output").touch()
        for occupied, late in ((False, None), (True, "refusal"), (True, "withheld")):
            if late:
                (self.base / late / "output").write_bytes(b"late")
            with self.assertRaises(trial.Observation):
                trial.check_result("refusal", self.base, trial.owner.TrialResult("exited", 0, occupied))
            if late:
                (self.base / late / "output").write_bytes(b"")
        trial.check_result("refusal", self.base, trial.owner.TrialResult("exited", 0, True))

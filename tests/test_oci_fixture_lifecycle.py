"""Decision tests for the fixed lifecycle, without a runtime or workload."""

from contextlib import ExitStack, nullcontext, redirect_stdout
import errno
from hashlib import sha256
import importlib.util
import io
import json
import os
from pathlib import Path
import re
import tempfile
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("oci_lifecycle", ROOT / "scripts/oci-workload-lifecycle.py")
trial = importlib.util.module_from_spec(spec)
spec.loader.exec_module(trial)


class Lifecycle(unittest.TestCase):
    def bind_barrier(self, stack, container, observer):
        container.fifo.parent.mkdir()
        os.mkfifo(container.fifo, 0o600)
        fifo = os.open(container.fifo, os.O_PATH)
        stack.callback(os.close, fifo)
        group = stack.enter_context(tempfile.TemporaryFile())
        group.write(b"0::/trial\n")
        group.flush()
        container.barrier = observer, fifo, group.fileno(), [b"0::/trial"]

    def test_workflow_pins_every_input(self):
        workflow = (ROOT / ".github/workflows/oci-workload-lifecycle.yml").read_text()
        pins = re.findall(r"^          fetch_probe ([\w.-]+) ([0-9a-f]{64})$", workflow, re.M)
        self.assertEqual({name for name, _ in pins}, {
            "isolation-preflight.py", "isolation-runtime-feasibility.py", "oci_fixture_formats.py",
            "oci_fixture_owner.py", "oci_fixture_candidate.py", "oci-workload-lifecycle.py"})
        for name, digest in pins:
            self.assertEqual(sha256((ROOT / "scripts" / name).read_bytes()).hexdigest(), digest)

    def test_bundles_enforce_advisory_controls(self):
        with tempfile.TemporaryDirectory() as tmp:
            for role in ("ancestor", "workload", "refusal"):
                c = trial.Container(Path(tmp), role)
                config = json.loads((c.bundle / "config.json").read_text())
                self.assertTrue(config["root"]["readonly"])
                self.assertFalse(config["process"]["terminal"])
                self.assertTrue(config["process"]["noNewPrivileges"])
                self.assertTrue(all(x == [] for x in config["process"]["capabilities"].values()))
                self.assertNotIn("hooks", config)
                self.assertNotIn("annotations", config)
                self.assertNotIn("cgroupsPath", config["linux"])
                self.assertEqual(config["linux"]["rootfsPropagation"], "private")
                self.assertTrue(all(set(x) == {"type"} for x in config["linux"]["namespaces"]))
                mounts = {x["destination"]: x for x in config["mounts"]}
                self.assertEqual(set(mounts), {"/dev", "/proc", "/formats"})
                self.assertEqual(mounts["/dev"]["type"], "tmpfs")
                self.assertNotIn("tmpcopyup", mounts["/dev"]["options"])
                self.assertEqual(mounts["/proc"]["type"], "proc")
                self.assertEqual(mounts["/formats"]["options"][0], "rw" if role == "ancestor" else "ro")
                self.assertFalse(any(x.is_symlink() for x in c.root.rglob("*")))

    def test_failed_start_consumes_the_release(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
            c = trial.Container(Path(tmp), "workload")
            observer = Mock()
            observer.poll.return_value = []
            self.bind_barrier(stack, c, observer)
            with patch.object(c, "invoke", side_effect=trial.Observation("command_failed")) as invoke:
                for _ in range(2):
                    with self.assertRaises(trial.Observation):
                        c.release(observer)
                invoke.assert_called_once_with("start")

    def test_refusal_early_marker_and_dead_init_never_start(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
            for role, contents, ready in (("refusal", b"", []), ("ancestor", b"early", []),
                                          ("workload", b"", [1])):
                c = trial.Container(Path(tmp), role)
                c.output.write_bytes(contents)
                observer = Mock()
                observer.poll.return_value = ready
                self.bind_barrier(stack, c, observer)
                with patch.object(c, "invoke") as invoke, self.assertRaises(trial.Observation):
                    c.release(observer)
                invoke.assert_not_called()

    def test_replaced_fifo_refuses_release(self):
        with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
            c = trial.Container(Path(tmp), "workload")
            observer = Mock()
            observer.poll.return_value = []
            self.bind_barrier(stack, c, observer)
            c.fifo.unlink()
            os.mkfifo(c.fifo, 0o600)
            with patch.object(c, "invoke") as invoke, self.assertRaises(trial.Observation):
                c.release(observer)
            invoke.assert_not_called()

    def test_child_needs_each_native_observation_in_order(self):
        with redirect_stdout(io.StringIO()) as report:
            for wrong in (b"", trial.formats.POSITIVE, trial.formats.NEGATIVE + b"unexpected-private-data",
                          trial.formats.NEGATIVE.replace(b"sample=enoexec\n", b"")):
                with self.assertRaises(trial.Observation):
                    trial.payload_controls(wrong)
            trial.payload_controls(trial.formats.NEGATIVE)
        self.assertNotIn("unexpected-private-data", report.getvalue())

    def test_refusal_requires_live_init_and_empty_final_output(self):
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            base = Path(tmp)
            output = base / "refusal/output"
            output.parent.mkdir()
            for populated, contents in ((False, b""), (True, b"late")):
                output.write_bytes(contents)
                with self.assertRaises(trial.Observation):
                    trial.check_result("refusal", base, trial.owner.TrialResult("exited", 0, populated))


class HeldInit(unittest.TestCase):
    """Exercise the real inspection and worker failure path with synthetic kernel records."""

    def setUp(self):
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        self.tmp = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.proc = self.tmp / "proc"
        self.proc.mkdir()
        for subdir in ("ns", "fd", "fdinfo", "attr/apparmor", "net"):
            (self.proc / subdir).mkdir(parents=True)
        for name in trial.NAMESPACES.values():
            (self.proc / "ns" / name).touch()
        self.status = (b"Name:\tcrun\nNSpid:\t123 1\nNoNewPrivs:\t1\n"
                       b"CapEff: 0\nCapPrm: 0\nCapInh: 0\nCapBnd: 0\nCapAmb: 0\n")
        self.network = (b"Inter-| Receive | Transmit\n"
                        b" face |bytes packets errs drop fifo frame compressed multicast"
                        b"|bytes packets errs drop fifo colls carrier compressed\n"
                        b"lo:" + b" 0" * 16 + b"\n")
        self.mounts = b"".join(
            f"{i} 1 0:1 / {path} {mode} - {fs} source rw\n".encode()
            for i, (path, mode, fs) in enumerate((
                ("/", "ro", "ext4"), ("/dev", "rw", "tmpfs"),
                ("/proc", "ro", "proc"), ("/formats", "rw", "binfmt_misc")), start=1))
        self.files = {"cgroup": b"0::/trial\n", "status": self.status, "mountinfo": self.mounts,
                      "uid_map": f"0 {os.getuid()} 1\n".encode(), "gid_map": f"0 {os.getgid()} 1\n".encode(),
                      "exe": b"synthetic runtime", "attr/apparmor/current": b"crun (unconfined)\n",
                      "net/dev": self.network, "fdinfo/4": b"flags:\t02004000\n"}

        original = trial.held_fd

        def held(stack, path, flags, directory=None):
            if path == f"/proc/{os.getpid()}":
                path = self.proc
            return original(stack, path, flags, directory)

        self.stack.enter_context(patch.object(trial, "held_fd", held))
        self.stack.enter_context(patch.object(trial.candidate, "RUNTIME", self.proc / "exe"))
        self.report = self.tmp / "report"
        self.start = self.tmp / "start"

    def prepare(self, c):
        for name, data in self.files.items():
            (self.proc / name).write_bytes(data)
        for name, target in (("root", c.root), ("fd/4", c.fifo)):
            path = self.proc / name
            path.unlink(missing_ok=True)
            path.symlink_to(target)
        c.pidfile.write_text(str(os.getpid()))
        c.fifo.parent.mkdir()
        os.mkfifo(c.fifo, 0o600)

    def state(self, c):
        return json.dumps({"id": c.role, "bundle": str(c.bundle), "status": "created",
                           "pid": os.getpid()}).encode()

    def check_failure(self, stage, outcome, change):
        # Use the real owner fork, pidfd, terminate, reap and checked_case.
        # Only placement and the simulated pre-kill population need stand-ins.
        def invoke(c, operation):
            if operation == "create":
                self.prepare(c)
                change(c)
            elif operation == "state":
                return self.state(c)
            elif operation == "start":
                self.start.touch()
                self.fail("unexpected release")

        with ExitStack() as stack:
            scope = Path(stack.enter_context(tempfile.TemporaryDirectory(dir=self.tmp)))
            (scope / "cgroup.procs").touch()
            kill = stack.enter_context((scope / "kill").open("wb", buffering=0))
            (scope / "events").write_bytes(b"populated 0\n")
            events = stack.enter_context((scope / "events").open("rb"))
            leaf = os.open(scope, os.O_DIRECTORY)
            stack.callback(os.close, leaf)
            parent = os.dup(leaf)
            stack.callback(os.close, parent)
            controls = parent, leaf, kill.fileno(), events.fileno()
            for name in ("kill", "events"):
                (scope / name).rename(scope / ("original_" + name))
            (scope / "kill").touch()
            (scope / "events").write_bytes(b"populated 1\n")
            populated = trial.owner.populated
            samples = iter([True, True])
            stack.enter_context(patch.object(trial.owner, "held_scope", return_value=nullcontext(("/trial", controls))))
            stack.enter_context(patch.object(trial.owner, "membership", return_value="/trial"))

            def sample_population(fd):
                value = next(samples, None)
                return populated(fd) if value is None else value

            stack.enter_context(patch.object(trial.owner, "populated", sample_population))
            stack.enter_context(patch.object(trial.Container, "invoke", invoke))
            stack.enter_context(redirect_stdout(stack.enter_context(self.report.open("w"))))
            with self.assertRaisesRegex(trial.Observation, "^incomplete$"):
                trial.checked_case(scope, None, False)
            self.assertEqual((scope / "original_kill").read_bytes(), b"1")
            self.assertEqual((scope / "kill").read_bytes(), b"")
        log = self.report.read_text().splitlines()
        self.assertIn("ancestor_init_" + stage + "=" + outcome, log)
        self.assertIn("workload_original_subtree_cleanup=passed", log)
        self.assertIn("workload_outcome=incomplete", log)
        self.assertFalse(self.start.exists())
        self.assertNotIn("ancestor_held_init=passed", log)
        self.assertNotIn("fixture_lifecycle=passed", log)
        self.assertNotIn("private-sentinel", self.report.read_text())

    def test_each_observation_blocks_release_and_cleans_the_original_scope(self):
        def write(name, data):
            return lambda c: (self.proc / name).write_bytes(data)

        def wrong_root(c):
            (self.proc / "root").unlink()
            (self.proc / "root").symlink_to(self.tmp)

        def wrong_image(c):
            # A different, ordinary inode cannot match the reviewed runtime.
            self.stack.enter_context(patch.object(trial.candidate, "RUNTIME", c.output))

        def unreadable_seals(c):
            wrong_image(c)
            self.stack.enter_context(patch.object(trial.candidate.fcntl, "fcntl",
                                                 side_effect=PermissionError(errno.EPERM, "private-sentinel")))

        def exited_during_inspection(c):
            observer = Mock()
            observer.poll.side_effect = [[], [(0, 1)]]
            self.stack.enter_context(patch.object(trial.select, "poll", return_value=observer))

        def wrong_fifo(c):
            c.fifo.unlink()
            c.fifo.touch()

        cases = [
            ("uid_map", "mismatch", write("uid_map", b"0 123 2\n")),
            ("gid_map", "malformed", write("gid_map", b"private-sentinel")),
            ("credentials", "field_unavailable", write("status", b"NSpid: 1\n")),
            ("credentials", "malformed", write("status", self.status + b"CapEff: private-sentinel\n")),
            ("credentials", "mismatch", write("status", self.status.replace(b"CapBnd: 0", b"CapBnd: 1"))),
            ("runtime_image", "mismatch", wrong_image),
            ("runtime_image", "unavailable_eperm", unreadable_seals),
            ("apparmor_label", "malformed", write("attr/apparmor/current", b"crun (unconfined)\n\n")),
            ("apparmor_label", "mismatch", write("attr/apparmor/current", b"private-sentinel")),
            ("root", "mismatch", wrong_root),
            ("mounts", "malformed", write("mountinfo", b"1 - private-sentinel")),
            ("mounts", "mismatch", write("mountinfo", self.mounts.replace(b"/proc ro", b"/proc rw"))),
            ("devices", "mismatch", lambda c: (c.root / "dev/private-sentinel").touch()),
            ("network", "malformed", write("net/dev", self.network.rsplit(b"lo:", 1)[0] + b"lo\n")),
            ("network", "mismatch", write("net/dev", self.network.replace(b"lo:", b"eth0:"))),
            ("fifo_identity", "mismatch", wrong_fifo),
            ("descriptors", "unavailable_enoent", lambda c: (self.proc / "fdinfo/4").unlink()),
            ("descriptors", "malformed", write("fdinfo/4", b"flags: 018\n")),
            ("descriptors", "mismatch", write("fdinfo/4", f"flags: {os.O_PATH:o}\n".encode())),
            ("descriptors", "mismatch", write("fdinfo/4", b"flags: 01\n")),
            ("liveness", "mismatch", exited_during_inspection),
            ("credentials", "output_limit", write("status", b"X" * 16385)),
        ]
        for ns in trial.NAMESPACES.values():
            cases.append(("namespace_" + ns, "unavailable_enoent",
                          lambda c, ns=ns: (self.proc / "ns" / ns).unlink()))
        for stage, outcome, change in cases:
            with self.subTest(stage=stage, outcome=outcome):
                self.check_failure(stage, outcome, change)
                for ns in trial.NAMESPACES.values():
                    (self.proc / "ns" / ns).touch()

    def test_crun_closing_a_descriptor_after_create_requires_a_fresh_positive_sample(self):
        container = trial.Container(self.tmp, "workload")
        self.prepare(container)
        proc = trial.held_fd(self.stack, self.proc, os.O_DIRECTORY)
        fds = trial.held_fd(self.stack, "fd", os.O_DIRECTORY, proc)
        original = container.fifo.stat()
        with patch.object(os, "listdir", side_effect=[["5", "4"], ["4"]]) as samples:
            trial.check_fifo_reader(proc, fds, original)
            self.assertEqual(samples.call_count, 2)
        with (patch.object(os, "listdir", side_effect=[["5", "4"], []]),
              self.assertRaisesRegex(trial.Observation, "^mismatch$")):
            trial.check_fifo_reader(proc, fds, original)

    def test_reinspection_revokes_old_release_on_a_denied_namespace(self):
        container = trial.Container(self.tmp, "workload")
        self.prepare(container)
        with (patch.object(container, "invoke", return_value=self.state(container)) as invoke,
              redirect_stdout(io.StringIO()) as log):
            _, observer = container.inspect(self.stack, "/trial")
            with (patch.object(os, "stat", side_effect=PermissionError(errno.EACCES, "private-sentinel")),
                  self.assertRaisesRegex(trial.Observation, "^evidence_unavailable$")):
                container.inspect(self.stack, "/trial")
            self.assertIn("workload_init_namespace_mnt=unavailable_eacces", log.getvalue())
            self.assertNotIn("private-sentinel", log.getvalue())
            with self.assertRaises(trial.Observation):
                container.release(observer)
            self.assertEqual([call.args for call in invoke.call_args_list], [("state",), ("state",)])

    def test_complete_synthetic_inspection_issues_one_release(self):
        c = trial.Container(self.tmp, "workload")
        self.prepare(c)
        with (patch.object(c, "invoke", return_value=self.state(c)) as invoke,
              redirect_stdout(io.StringIO())):
            _, observer = c.inspect(self.stack, "/trial")
            c.release(observer)
            with self.assertRaises(trial.Observation):
                c.release(observer)
            self.assertEqual([call.args for call in invoke.call_args_list], [("state",), ("start",)])

    def test_short_kernel_reads_include_the_whole_record_and_detect_overflow(self):
        class ShortReads(io.BytesIO):
            def readinto(self, target):
                return super().readinto(memoryview(target)[:3])
        for limit in (5, 6):
            with io.BufferedReader(ShortReads(b"abcdef")) as stream:
                if limit == 5:
                    with self.assertRaisesRegex(trial.Observation, "^output_limit$"):
                        trial.read_limited(stream, limit)
                else:
                    self.assertEqual(trial.read_limited(stream, limit), b"abcdef")

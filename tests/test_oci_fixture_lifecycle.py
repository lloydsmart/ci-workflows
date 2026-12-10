"""Decision tests for the fixed lifecycle, without a runtime or workload."""

from contextlib import ExitStack, redirect_stdout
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

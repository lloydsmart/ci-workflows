"""Exercise the reviewed dispatch and preparation paths without a privileged launch."""

from contextlib import ExitStack, chdir, redirect_stdout
from hashlib import sha256
import io
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
import textwrap
import unittest
from unittest.mock import patch


REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "scripts"))
import oci_fixture_prepare as prep

WORKFLOW = (REPO / ".github/workflows/oci-workload-lifecycle.yml").read_text()
STEP = textwrap.dedent(WORKFLOW.split("        run: |\n", 1)[1])


class Dispatch(unittest.TestCase):
    def test_only_owner_dispatch_on_the_reviewed_platform_reaches_fetch(self):
        # Exercise both guards, omitting all network and privileged work.
        guard = STEP.split("probe_dir=", 1)[0]
        guard += 'FIXTURE_KERNEL=${LATER_KERNEL-$FIXTURE_KERNEL}\nFIXTURE_MANAGER=${LATER_MANAGER-$FIXTURE_MANAGER}\n'
        guard += STEP.split('cd "$RUNNER_TEMP"\n', 1)[1].split("mkdir internal-coordinator", 1)[0]
        guard = guard.replace("/usr/bin/uname -r", 'printf %s "$FIXTURE_KERNEL"')
        guard = guard.replace("/usr/bin/systemctl --system show --property=Version --value", 'printf %s "$FIXTURE_MANAGER"')
        sha = "a" * 40
        environment = dict(GITHUB_REPOSITORY="lloydsmart/ci-workflows", GITHUB_REF="refs/heads/main",
                           GITHUB_ACTOR="lloydsmart", GITHUB_TRIGGERING_ACTOR="lloydsmart",
                           GITHUB_WORKFLOW_REF="lloydsmart/ci-workflows/.github/workflows/oci-workload-lifecycle.yml@refs/heads/main",
                           GITHUB_EVENT_NAME="workflow_dispatch", GITHUB_SHA=sha, GITHUB_WORKFLOW_SHA=sha,
                           RUNNER_OS="Linux", RUNNER_ARCH="X64", RUNNER_ENVIRONMENT="github-hosted",
                           ImageOS="ubuntu24", ImageVersion="20261129.29.1", GITHUB_RUN_ID="1",
                           GITHUB_RUN_ATTEMPT="1", FIXTURE_KERNEL="7.0.0-1018-aws", FIXTURE_MANAGER="255.4-1ubuntu8.19")
        def run(**changes):
            return subprocess.run(["/bin/bash", "-c", guard], env={**environment, **changes},
                                  capture_output=True, text=True)

        for field in environment:
            with self.subTest(field=field):
                self.assertEqual(run(**{field: "!"}).returncode, 1)
        for kernel in ("7.0.0-1018-aws", "7.0.0-1020-azure"):
            result = run(FIXTURE_KERNEL=kernel)
            self.assertEqual(result.returncode, 0)
            self.assertIn(f"kernel={kernel}\nsystem_manager=255.4-1ubuntu8.19\ninternal_profile=admitted\n", result.stdout)
        for field, value, reason in (
                ("ImageVersion", "20261129.29.2", "runner_identity=unavailable"),
                ("FIXTURE_KERNEL", "7.0.0-1020-azure-extra", "runner_kernel=unreviewed"),
                ("FIXTURE_MANAGER", "255.4-1ubuntu8.20", "system_manager=unreviewed"),
                ("LATER_KERNEL", "7.0.0-1020-azure", "internal_profile=refused"),
                ("LATER_MANAGER", "unexpected", "internal_profile=refused")):
            with self.subTest(field=field):
                result = run(**{field: value})
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout.splitlines()[-1], reason)
                self.assertNotIn(value, result.stdout + result.stderr)
        self.assertIn('node scripts/internal-assignment.ts "$kernel" "$manager"', STEP)
        self.assertIn("on: workflow_dispatch\n", WORKFLOW)
        self.assertIn("permissions: {}\n", WORKFLOW)
        self.assertNotIn("uses:", WORKFLOW)
        self.assertIn('cd /\nstream_sources()', STEP)
        self.assertIn('/usr/bin/env -i /usr/bin/sudo -n -- /usr/bin/env -i /usr/bin/python3 -ISB -c', STEP)

    def test_root_staging_checks_named_bytes_and_refuses_reuse_or_substitution(self):
        # Run the actual staging function in a synthetic tree, with the test
        # user's UID. The privileged entry and execve are outside this excerpt.
        definitions = STEP.split(" -ISB -c '\n", 1)[1].split("\ntry:\n", 1)[0]
        stage = {}
        exec(definitions, stage)
        source = b"reviewed source"
        pins = ["oci_fixture_prepare.py", sha256(source).hexdigest(), "service.py", sha256(b"fixture").hexdigest()]
        good = source + b"\0fixture\0"
        with tempfile.TemporaryDirectory() as tmp, chdir(tmp):
            parent = Path("parent")
            parent.mkdir(mode=0o700)

            def install(data, owner=os.getuid()):
                return stage["stage"](parent, pins, io.BytesIO(data), owner)

            with self.assertRaises(ValueError):
                install(good, os.getuid() + 1)
            parent.chmod(0o777)
            with self.assertRaises(ValueError):
                install(good)
            parent.chmod(0o700)
            stage_dir = parent / "ci-oci-fixture"
            stage_dir.symlink_to(Path(tmp), target_is_directory=True)
            with self.assertRaises(FileExistsError):
                install(good)
            stage_dir.unlink()
            for i, frame in enumerate((b"x\0fixture\0", source + b"\0replaced\0",
                                       good + b"extra\0", source + b"\0", b"x" * 32769 + b"\0fixture\0")):
                with self.assertRaises(ValueError):
                    install(frame)
                stage_dir.rename(parent / f"retained-{i}")
            entry = install(good)
            self.assertEqual(entry.read_bytes(), source)
            self.assertEqual(stat.S_IMODE(entry.stat().st_mode), 0o400)
            code = stage_dir / "code"
            self.assertEqual(list(code.iterdir()), [code / "service.py"])
            self.assertEqual(stat.S_IMODE(code.stat().st_mode), 0o555)
            self.assertEqual(stat.S_IMODE(stage_dir.stat().st_mode), 0o700)
            self.assertEqual(stat.S_IMODE((code / "service.py").stat().st_mode), 0o444)
            with self.assertRaises(FileExistsError):
                install(good)
            # The synthetic directory must be removable by an ordinary user.
            code.chmod(0o700)


class Preparation(unittest.TestCase):
    def test_identity_collision_at_each_lookup_refuses_creation(self):
        lookups = ((prep.pwd, "getpwnam"), (prep.grp, "getgrnam"), (prep.pwd, "getpwuid"), (prep.grp, "getgrgid"))
        for collision in range(len(lookups)):
            with self.subTest(collision=collision), ExitStack() as stack:
                for i, (module, name) in enumerate(lookups):
                    stack.enter_context(patch.object(module, name, side_effect=None if i == collision else KeyError))
                execute = stack.enter_context(patch.object(subprocess, "run"))
                with self.assertRaisesRegex(prep.Refused, "^identity_collision$"):
                    prep.prepare_account()
                execute.assert_not_called()

    def test_an_unlisted_numeric_credential_refuses_identity_reuse(self):
        with tempfile.TemporaryDirectory() as tmp:
            task = Path(tmp) / "32"
            task.mkdir()
            for key in ("Uid", "Gid", "Groups", None):
                rows = {"Uid": "0 0 0 0", "Gid": "1000 1000 1000 1000", "Groups": ""}
                if key is not None:
                    rows[key] += " 61001"
                (task / "status").write_text("".join(f"{k}: {v}\n" for k, v in rows.items()))
                with self.subTest(key=key), patch.object(Path, "iterdir", return_value=[task]):
                    if key is None:
                        prep.identity_idle()
                    else:
                        with self.assertRaisesRegex(prep.Refused, "^identity_in_use$"):
                            prep.identity_idle()

    def test_database_identity_and_membership(self):
        user = prep.pwd.struct_passwd((prep.ACCOUNT, "x", 61001, 61001, "", "/nonexistent", "/usr/sbin/nologin"))
        group = prep.grp.struct_group((prep.ACCOUNT, "x", 61001, []))
        with (patch.object(prep.pwd, "getpwnam", return_value=user) as lookup,
              patch.object(prep.pwd, "getpwuid", return_value=user),
              patch.object(prep.pwd, "getpwall", return_value=[user]),
              patch.object(prep.grp, "getgrnam", return_value=group),
              patch.object(prep.grp, "getgrgid", return_value=group),
              patch.object(os, "getgrouplist", return_value=[61001]) as groups):
            prep.verify_account()
            groups.return_value.append(27)
            with self.assertRaisesRegex(prep.Refused, "^account_groups$"):
                prep.verify_account()
            groups.return_value = [61001]
            group.gr_mem.append("runner")
            with self.assertRaisesRegex(prep.Refused, "^account_groups$"):
                prep.verify_account()
            for index, value in ((2, 0), (3, 1001), (5, "/home/runner"), (6, "/bin/bash")):
                fields = list(user)
                fields[index] = value
                lookup.return_value = prep.pwd.struct_passwd(fields)
                with self.assertRaisesRegex(prep.Refused, "^account_identity$"):
                    prep.verify_account()

    def test_sudo_policy_requires_the_exact_denial_from_a_completed_lookup(self):
        host = os.uname().nodename.split(".")[0]
        denial = f"User {prep.ACCOUNT} is not allowed to run sudo on {host}.\n".encode()
        for code, out, err, success in ((0, denial, b"", True), (1, denial, b"", True),
                                        (0, b"some grant", b"", False), (1, b"", b"error", False),
                                        (1, denial, b"error", False), (2, denial, b"", False)):
            with (self.subTest(code=code, success=success), patch.object(prep, "fresh_account"),
                  patch.object(prep, "verify_account"), patch.object(subprocess, "run", side_effect=[
                      None, subprocess.CompletedProcess([], code, out, err)]) as execute):
                if success:
                    prep.prepare_account()
                else:
                    with self.assertRaisesRegex(prep.Refused, "^sudo_policy$"):
                        prep.prepare_account()
                self.assertEqual(execute.call_args_list[0].args[0], ["/usr/bin/systemd-sysusers", "-"])
                self.assertEqual(execute.call_args_list[0].kwargs["input"], prep.SYSUSERS)
                self.assertEqual(execute.call_args.args[0], ["/usr/bin/sudo", "-n", "-l", "-U", prep.ACCOUNT])

    def test_system_unit_executes_only_the_isolated_service_as_the_new_user(self):
        cmd = prep.unit_command("trial.service")
        for option in ("--system", "--wait", "--pipe", "--collect"):
            self.assertIn(option, cmd)
        for setting in ("User=ci-oci-fixture", "Group=ci-oci-fixture", "SupplementaryGroups=",
                        "NoNewPrivileges=yes", "CapabilityBoundingSet=", "AmbientCapabilities=",
                        "Delegate=cpu memory pids", "DelegateSubgroup=monitor", "KillMode=process",
                        "CPUQuota=75%", "MemoryMax=192M", "MemorySwapMax=0", "TasksMax=40",
                        "RuntimeMaxSec=140s", "TimeoutStartSec=10s", "TimeoutStopSec=3s", "PrivateNetwork=yes",
                        "ProtectHome=yes", "TemporaryFileSystem=/run:ro /var/tmp:ro",
                        "BindPaths=/var/lib/ci-oci-fixture/work:/tmp",
                        "BindReadOnlyPaths=/var/lib/ci-oci-fixture/code:/run/ci-oci-code"):
            self.assertIn("--property=" + setting, cmd)
        self.assertEqual(cmd[cmd.index("/usr/bin/env"):],
                         ["/usr/bin/env", "-i", "LC_ALL=C", "/usr/bin/python3", "-ISB",
                          "/run/ci-oci-code/oci-workload-lifecycle.py", "--service", "trial.service", "61001", "61001",
                          "execution", "baseline", "-"])

    def test_partial_preparation_and_teardown_retain_resources(self):
        for fault in ("account", "collision", "ownership", "service", "collection", "busy",
                      "replaced", "nonempty", None):
            with (self.subTest(fault=fault), tempfile.TemporaryDirectory() as tmp, ExitStack() as stack):
                base = Path(tmp)
                work = base / "work"
                stack.enter_context(patch.object(prep, "ROOT", base))
                fstat = os.fstat
                def owned(fd):
                    fields = list(fstat(fd))
                    fields[4:6] = [prep.IDENTITY, prep.IDENTITY]
                    return os.stat_result(fields)
                stack.enter_context(patch.object(os, "fstat", side_effect=owned))
                stack.enter_context(patch.object(prep, "prepare_account",
                                                side_effect=prep.Refused("account") if fault == "account" else None))
                stack.enter_context(patch.object(prep, "verify_account"))
                stack.enter_context(patch.object(prep, "identity_idle",
                                                side_effect=prep.Refused("busy") if fault == "busy" else None))
                stack.enter_context(patch.object(prep, "scope_absent", side_effect=[fault != "collision", fault != "collection"]))
                stack.enter_context(patch.object(prep.time, "monotonic", side_effect=[10, 14]))
                stack.enter_context(patch.object(os, "fchown", side_effect=PermissionError if fault == "ownership" else None))
                def service(unit):
                    if fault == "replaced":
                        work.rename(base / "original")
                        work.symlink_to(base / "original")
                    if fault == "service":
                        raise prep.Refused("service_incomplete")
                    if fault == "nonempty":
                        (work / "unresolved").touch()
                launch = stack.enter_context(patch.object(prep, "run_service", side_effect=service))
                stack.enter_context(redirect_stdout(io.StringIO()))
                if fault:
                    with self.assertRaises((prep.Refused, OSError)):
                        prep.experiment()
                else:
                    prep.experiment()
                self.assertEqual(launch.called, fault not in ("account", "collision", "ownership"))
                self.assertEqual(work.exists(), fault not in ("account", "collision", None))

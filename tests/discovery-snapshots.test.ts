import assert from "node:assert/strict";
import { mkdir, stat, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { GitRepository } from "../src/adapters/git.ts";
import { projectTargets } from "../src/core/modules/index.ts";
import { makeRepository } from "./repository-fixture.ts";

test("equivalent Git modes discover the same facts and partial staging uses only the selected bytes", async (t) => {
  const { root, git } = await makeRepository(t);
  const sentinel = join(root, "unexpected-execution");
  await mkdir(join(root, "pkg"));
  await writeFile(join(root, "Cargo.toml"), '[workspace]\nmembers=["pkg"]');
  await writeFile(
    join(root, "pkg/Cargo.toml"),
    '[package]\nname="example"\nbuild="build.rs"',
  );
  const setup = `from pathlib import Path\nPath(${JSON.stringify(sentinel)}).touch()\n`;
  await writeFile(join(root, "setup.py"), setup);
  await writeFile(
    join(root, ".markdownlint-cli2.cjs"),
    `require("node:fs").writeFileSync(${JSON.stringify(sentinel)},"")`,
  );
  await writeFile(join(root, "Makefile"), `all:\n\ttouch "${sentinel}"\n`);
  await writeFile(join(root, "check"), `#!/bin/sh\ntouch "${sentinel}"\n`, {
    mode: 0o755,
  });
  await symlink("check", join(root, "alias.py"));
  git(["add", "-A"]);
  git(["commit", "-qm", "synthetic discovery fixture"]);
  const repo = await GitRepository.open(root);
  t.after(() => repo.close());
  const revision = await repo.checkedOut();
  assert.ok(revision);
  const committed = discoverSnapshot(
    await repo.snapshot({ kind: "committed", revision }),
  );
  const targets = projectTargets(committed);
  for (const kind of ["staged", "working-tree"] as const) {
    const found = discoverSnapshot(await repo.snapshot({ kind }));
    assert.equal(found.identity.kind, kind);
    assert.deepEqual(projectTargets(found), targets);
    assert.deepEqual({ ...found, identity: committed.identity }, committed);
  }
  await writeFile(join(root, "check"), `#!/usr/bin/env python3\n${setup}`);
  git(["add", "--", "check"]);
  await writeFile(join(root, "check"), "#!/usr/bin/env bash\n");
  await writeFile(join(root, "Cargo.toml"), "[workspace]\nmembers=[]");
  const staged = discoverSnapshot(await repo.snapshot({ kind: "staged" }));
  const work = discoverSnapshot(await repo.snapshot({ kind: "working-tree" }));
  assert.ok(
    staged.files
      .find((f) => f.path === "check")
      ?.findings.some((f) => f.value === "python"),
  );
  assert.ok(
    work.files
      .find((f) => f.path === "check")
      ?.findings.some((f) => f.value === "bash"),
  );
  assert.equal(staged.workspaces[0]?.members.length, 1);
  assert.equal(work.workspaces[0]?.members.length, 0);
  assert.equal(
    work.files.find((f) => f.path === "alias.py")?.ownership.kind,
    "opaque",
  );
  const scriptModules = (result: typeof committed) =>
    projectTargets(result)
      .targets.filter((target) =>
        target.sources.some((source) => source.path === "check"),
      )
      .map((target) => target.module);
  assert.deepEqual(scriptModules(staged), ["python.format", "python.lint"]);
  assert.deepEqual(scriptModules(work), ["shell.format", "shell.lint"]);
  await assert.rejects(stat(sentinel), { code: "ENOENT" });
});

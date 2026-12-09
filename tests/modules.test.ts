import assert from "node:assert/strict";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { type Discovery, directory } from "../src/core/discovery/model.ts";
import {
  createRegistry,
  moduleRegistry,
  projectTargets,
} from "../src/core/modules/index.ts";

function discover(files: Record<string, string>, bytes?: number): Discovery {
  const snapshot = new SnapshotBuilder();
  for (const [path, contents] of Object.entries(files))
    snapshot.addBlob(path, "100644", Buffer.from(contents));
  return discoverSnapshot(snapshot.finish({ kind: "staged" }), bytes);
}

test("registry v1 declares ten independently applicable candidates and rejects malformed or duplicate identities", () => {
  assert.equal(moduleRegistry.version, 1);
  const input = discover({
    "README.md": "",
    ".github/workflows/compose.yml": "[",
    "pkg/action.yml": "",
    helper: "#!/usr/bin/env python3\n",
    "fixtures/check": "#!/bin/sh\n",
  });
  const expected: Record<string, [string, ...string[]]> = {
    "secrets.scan": ["Gitleaks", ""],
    "markdown.lint": ["markdownlint-cli2", "README.md"],
    "yaml.lint": [
      "yamllint",
      ".github/workflows/compose.yml",
      "pkg/action.yml",
    ],
    "actions.lint": ["actionlint", ".github/workflows/compose.yml"],
    "actions.security": [
      "zizmor",
      ".github/workflows/compose.yml",
      "pkg/action.yml",
    ],
    "compose.validate": ["Docker Compose", ".github/workflows/compose.yml"],
    "python.lint": ["Ruff", "helper"],
    "python.format": ["Ruff", "helper"],
    "shell.lint": ["ShellCheck", "fixtures/check"],
    "shell.format": ["shfmt", "fixtures/check"],
  };
  assert.deepEqual(
    moduleRegistry.modules.map((m) => m.id).sort(),
    Object.keys(expected).sort(),
  );
  for (const capability of moduleRegistry.modules) {
    assert.equal(capability.implementation, "declaration-only");
    const contract = expected[capability.id];
    assert.ok(contract);
    const [tool, ...paths] = contract;
    assert.equal(capability.requirements.candidateTool, tool);
    const independent = projectTargets(input, createRegistry(1, [capability]));
    assert.deepEqual(
      independent.targets.map((t) => t.scope.path),
      paths,
    );
    assert.ok(independent.targets.every((t) => t.module === capability.id));
  }
  const [first] = moduleRegistry.modules;
  assert.ok(first);
  assert.throws(
    () => createRegistry(1, [first, first]),
    /Duplicate capability identity/,
  );
  for (const id of [
    "",
    "lint",
    "a..b",
    ".a",
    "a.",
    "A.b",
    "a/b",
    "a.β",
    "a.b\n",
  ])
    assert.throws(
      () => createRegistry(1, [{ ...first, id }]),
      /Invalid capability identity/,
    );
  assert.throws(() => createRegistry(0, [first]), /Invalid registry version/);
});

test("project scopes group Python evidence, preserve potential roles, independent roots and standalone scripts", () => {
  const input = discover({
    "one/pyproject.toml": "[project]",
    "one/src/a.py": "",
    "one/tests/fixtures/b.pyi": "",
    "two/setup.py": "",
    "two/src/c.py": "",
    "one/loose/unresolved.py": "",
    "one/src/inner/pyproject.toml": "[project]",
    "one/src/inner/tests/x.py": "",
    "vendor/tool": "#!/usr/bin/python3\n",
    "z.sh": "#!/bin/sh\n",
    "docs/guide.md": "",
  });
  const projection = projectTargets(input);
  const lint = projection.targets.filter((t) => t.module === "python.lint");
  assert.deepEqual(
    lint.map((t) => [t.scope.kind, t.scope.path, t.sources.map((s) => s.path)]),
    [
      ["file", "one/loose/unresolved.py", ["one/loose/unresolved.py"]],
      ["file", "one/src/inner/tests/x.py", ["one/src/inner/tests/x.py"]],
      ["file", "vendor/tool", ["vendor/tool"]],
      ["project", "one", ["one/src/a.py", "one/tests/fixtures/b.pyi"]],
      ["project", "two", ["two/setup.py", "two/src/c.py"]],
    ],
  );
  assert.ok(
    lint.some((t) =>
      t.sources.some((s) =>
        s.findings.some(
          (f) => f.kind === "role" && f.value === "potential-fixture",
        ),
      ),
    ),
  );
  const grouped = lint.find((t) => t.scope.path === "one")?.sources[0]
    ?.ownership;
  assert.ok(grouped?.kind === "associated");
  assert.ok(
    grouped.associations.some(
      (a) => a.basis === "source-layout" && a.manifest === "one/pyproject.toml",
    ),
  );
  for (const [path, code] of [
    ["one/loose/unresolved.py", "unresolved-ownership"],
    ["one/src/inner/tests/x.py", "ambiguous-ownership"],
  ])
    assert.ok(
      projection.gaps.some(
        (g) =>
          g.path === path && g.code === code && g.module === "python.format",
      ),
    );
  assert.ok(
    projection.targets.some(
      (t) =>
        t.module === "secrets.scan" &&
        t.unconditional &&
        t.scope.kind === "repository",
    ),
  );
  assert.deepEqual(
    projection,
    projectTargets({ ...input, files: [...input.files].reverse() }),
  );
});

test("native, project, orchestration and workspace inputs retain shared and unresolved dependencies", () => {
  const input = discover({
    "root/pyproject.toml": "[project]\n[tool.ruff]",
    "root/uv.lock": "",
    "root/requirements.txt": "-r ../shared.md",
    ".shellcheckrc": "source-path=SCRIPTDIR",
    "root/src/a.py": "",
    ".markdownlint-cli2.cjs": "throw new Error('private-fixture-value')",
    "other/.editorconfig": "",
    "cargo/Cargo.toml": '[workspace]\nmembers=["crates/*"]',
    "cargo/Cargo.lock": "",
    "cargo/crates/one/Cargo.toml": '[package]\nname="one"',
    "cargo/crates/two/Cargo.toml": '[package]\nname="two"',
    "cargo/implicit/Cargo.toml": '[package]\nname="implicit"',
    ".github/ci-workflows.yaml": "",
    "metadata/compose.yaml": "",
    "scripts/ci/setup.sh": "#!/bin/sh\n",
  });
  const { dependencies, gaps } = projectTargets(input);
  for (const [path, kind, root, module] of [
    ["root/pyproject.toml", "native-config", "", "python.format"],
    ["root/pyproject.toml", "project-manifest", "root", null],
    ["root/uv.lock", "dependency", "root", "python.lint"],
    ...["cargo", "cargo/crates/one", "cargo/crates/two"].map((root) => [
      "cargo/Cargo.lock",
      "workspace-lock",
      root,
      null,
    ]),
    ["cargo/Cargo.toml", "workspace-manifest", "cargo/crates/one", null],
    ["other/.editorconfig", "native-config", "other", "shell.format"],
    [".github/ci-workflows.yaml", "orchestration", "", null],
    ["scripts/ci/setup.sh", "orchestration", "", null],
  ])
    assert.ok(
      dependencies.some(
        (d) =>
          d.path === path &&
          d.kind === kind &&
          d.root === root &&
          d.module === module,
      ),
      String(path),
    );
  for (const [path, module, code] of [
    [".markdownlint-cli2.cjs", "markdown.lint", "input-without-target"],
    [".markdownlint-cli2.cjs", "markdown.lint", "unresolved-references"],
    ["other/.editorconfig", "shell.format", "input-without-target"],
    ["metadata/compose.yaml", "compose.validate", "unresolved-references"],
    ["root/pyproject.toml", "python.lint", "unresolved-references"],
  ])
    assert.ok(
      gaps.some(
        (g) => g.path === path && g.module === module && g.code === code,
      ),
    );
  assert.ok(
    gaps.some(
      (g) =>
        g.path === "root/requirements.txt" &&
        g.module === "python.lint" &&
        g.code === "unresolved-references" &&
        g.root === "root",
    ),
  );
  assert.ok(
    gaps.some(
      (g) =>
        g.path === ".shellcheckrc" &&
        g.module === "shell.lint" &&
        g.code === "unresolved-references",
    ),
  );
  assert.ok(
    gaps.some(
      (g) =>
        g.path === "cargo/Cargo.toml" &&
        g.code === "incomplete-workspace-membership" &&
        g.root === "cargo",
    ),
  );
  assert.ok(
    !JSON.stringify(projectTargets(input)).includes("private-fixture-value"),
  );
});

test("shared impact edges preserve unresolved coverage of the input itself", () => {
  const isolated = projectTargets(discover({ "Cargo.lock": "" }));
  assert.deepEqual(
    isolated.targets.map((t) => t.module),
    ["secrets.scan"],
  );
  assert.ok(
    isolated.dependencies.some(
      (d) => d.path === "Cargo.lock" && d.kind === "dependency",
    ),
  );
  assert.ok(
    isolated.gaps.some(
      (g) => g.path === "Cargo.lock" && g.code === "unresolved-ownership",
    ),
  );

  const { dependencies, gaps } = projectTargets(
    discover({
      "package.json": "{}",
      "ci/random.unknown": "",
      "ci/known.md": "",
      "pkg/Cargo.toml": '[package]\nname="pkg"',
      "pkg/Cargo.lock": "",
    }),
  );
  for (const path of ["package.json", "ci/random.unknown"]) {
    assert.ok(
      dependencies.some((d) => d.path === path && d.kind === "orchestration"),
    );
    assert.ok(gaps.some((g) => g.path === path && g.code === "unknown-input"));
  }
  assert.ok(
    !gaps.some((g) => g.path === "pkg/Cargo.lock" || g.path === "ci/known.md"),
  );
});

test("budget, dialect, opaque and missing capability evidence survive unconditional coverage", () => {
  const snapshot = new SnapshotBuilder();
  for (const [path, contents] of Object.entries({
    unresolved: "#!/bin/bash\n",
    "unknown.thing": "",
    "project/Cargo.toml": "[",
    "script.zsh": "#!/usr/bin/zsh\n",
    "project/src/lib.rs": "",
  }))
    snapshot.addBlob(path, "100644", Buffer.from(contents));
  snapshot.addBlob("linked.py", "120000", Buffer.from("private-target"));
  const projection = projectTargets(
    discoverSnapshot(snapshot.finish({ kind: "working-tree" }), 0),
  );
  assert.ok(
    projection.targets.some(
      (t) => t.module === "secrets.scan" && t.unconditional,
    ),
  );
  for (const [path, code] of [
    ["unresolved", "byte-budget"],
    ["linked.py", "opaque-entry"],
    ["project/Cargo.toml", "byte-budget"],
    ["unknown.thing", "unknown-input"],
    ["script.zsh", "unverified-dialect"],
    ["project/src/lib.rs", "unsupported-capability"],
  ])
    assert.ok(projection.gaps.some((g) => g.path === path && g.code === code));
  assert.ok(!projection.targets.some((t) => t.scope.path === "linked.py"));
  assert.ok(!JSON.stringify(projection).includes("private-target"));
  assert.deepEqual(
    projectTargets(discover({})).targets.map((t) => t.module),
    ["secrets.scan"],
  );
});

test("trusted declarations can extend applicability and scope without changing projection", () => {
  const module = moduleRegistry.modules.find((m) => m.id === "python.lint");
  assert.ok(module);
  const registry = createRegistry(2, [
    module,
    {
      ...module,
      id: "workspace.inspect",
      applicability: {
        kind: "discovery",
        evidence: (file, d) =>
          d.workspaces.some((w) => w.evidence.path === file.path)
            ? file.findings.filter(
                (f) => f.kind === "definition" && f.value === "cargo-manifest",
              )
            : [],
        scope: (file) => ({ kind: "workspace", path: directory(file.path) }),
      },
      dependencies: () => [],
    },
    {
      ...module,
      id: "rust.lint",
      applicability: {
        kind: "discovery",
        evidence: (file) =>
          file.findings.filter(
            (f) => f.kind === "language" && f.value === "rust",
          ),
        scope: (file) =>
          file.ownership.kind === "associated" && file.ownership.associations[0]
            ? {
                kind: "project",
                path: file.ownership.associations[0].project.root,
              }
            : { kind: "file", path: file.path },
      },
      dependencies: () => [],
    },
  ]);
  const { targets, gaps } = projectTargets(
    discover({
      "pkg/Cargo.toml": '[workspace]\n[package]\nname="pkg"',
      "pkg/src/main.rs": "",
      "standalone.py": "",
    }),
    registry,
  );
  assert.deepEqual(
    targets.map((t) => [t.module, t.scope.kind, t.scope.path]),
    [
      ["python.lint", "file", "standalone.py"],
      ["rust.lint", "project", "pkg"],
      ["workspace.inspect", "workspace", "pkg"],
    ],
  );
  assert.ok(!gaps.some((g) => g.path === "pkg/src/main.rs"));
});

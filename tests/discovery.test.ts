import assert from "node:assert/strict";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { detectors } from "../src/core/discovery/index.ts";
import type { Discovery, FileDiscovery } from "../src/core/discovery/model.ts";
import type { RepositorySnapshot } from "../src/core/snapshot.ts";
import { objectId } from "../src/core/revision.ts";

function snapshot(input: Record<string, string | Uint8Array>) {
  const builder = new SnapshotBuilder();
  for (const [path, data] of Object.entries(input)) {
    builder.addBlob(
      path,
      "100644",
      typeof data === "string" ? Buffer.from(data) : data,
    );
  }
  return builder.finish({ kind: "staged" });
}
function file(result: Discovery, path: string): FileDiscovery {
  const found = result.files.find((f) => f.path === path);
  assert.ok(found);
  return found;
}
function facts(result: Discovery, path: string) {
  return file(result, path).findings.map((f) =>
    [f.kind, f.value, f.evidence.basis].join("/"),
  );
}
function issues(result: Discovery, path: string) {
  return file(result, path).issues.map((i) => i.code);
}

test("independent detectors preserve formats, definitions, native configuration and potential roles", () => {
  assert.equal(new Set(detectors.map((d) => d.id)).size, detectors.length);
  const data = snapshot({
    "docs/README.MD": "",
    ".github/workflows/compose.yml": "[malformed",
    ".github/workflows/nested/sample.yml": "",
    "other/.github/workflows/ci.yaml": "",
    "apps/demo/action.yaml": "",
    "ops/docker-compose.override.yml": "",
    "example.yaml": "services: {}",
    "vendor/fixtures/generated/data.py": "",
    "vendorish/notes.md": "",
    "unknown.weird": "",
    ".yamllint": "",
    ".markdownlint-cli2.cjs": "",
    ".editorconfig": "",
    ".shellcheckrc": "",
    ".github/actionlint.yaml": "",
    "zizmor.yml": "",
    Makefile: "",
    ".ruff.toml": "",
    "requirements.txt": "",
    "rust-toolchain.toml": "",
    "setup.cfg": "",
  });
  const result = discoverSnapshot(data);
  assert.deepEqual(result.identity, data.identity);
  assert.deepEqual(facts(result, ".github/workflows/compose.yml"), [
    "format/yaml/suffix",
    "definition/workflow/repository-path",
    "definition/compose/filename",
  ]);
  for (const path of [
    ".github/workflows/nested/sample.yml",
    "other/.github/workflows/ci.yaml",
    "example.yaml",
  ]) {
    assert.deepEqual(facts(result, path), ["format/yaml/suffix"]);
    assert.deepEqual(issues(result, path), ["unresolved-yaml-purpose"]);
  }
  assert.deepEqual(facts(result, "apps/demo/action.yaml"), [
    "format/yaml/suffix",
    "definition/action/filename",
  ]);
  assert.deepEqual(facts(result, "ops/docker-compose.override.yml"), [
    "format/yaml/suffix",
    "definition/compose/filename",
  ]);
  assert.deepEqual(facts(result, "vendor/fixtures/generated/data.py"), [
    "language/python/suffix",
    "role/potential-generated/directory-name",
    "role/potential-vendored/directory-name",
    "role/potential-fixture/directory-name",
  ]);
  assert.deepEqual(facts(result, "vendorish/notes.md"), [
    "language/markdown/suffix",
  ]);
  assert.deepEqual(facts(result, "docs/README.MD"), [
    "language/markdown/suffix",
  ]);
  assert.deepEqual(facts(result, "unknown.weird"), []);
  assert.equal(file(result, "unknown.weird").ownership.kind, "standalone");
  for (const [path, value] of [
    [".yamllint", "yamllint"],
    [".markdownlint-cli2.cjs", "markdownlint"],
    [".shellcheckrc", "shellcheck"],
    [".github/actionlint.yaml", "actionlint"],
    ["zizmor.yml", "zizmor"],
    [".ruff.toml", "ruff"],
    ["requirements.txt", "pip"],
    ["rust-toolchain.toml", "rustup"],
  ] as const)
    assert.ok(
      file(result, path).findings.some(
        (f) => f.kind === "toolchain" && f.value === value,
      ),
    );
  assert.deepEqual(facts(result, "Makefile"), ["build-system/make/filename"]);
  for (const path of [".editorconfig", "setup.cfg"])
    assert.deepEqual(facts(result, path), ["format/ini/filename"]);
  assert.deepEqual(result.projects, []);
});

test("bounded complete script declarations keep suffixes, dialects and disagreements distinct", () => {
  const result = discoverSnapshot(
    snapshot({
      direct: "#!/usr/local/bin/python3.12 -I\r\n",
      env: "#!/usr/bin/env python3\n",
      "env-split": "#!/usr/bin/env -S bash -eu\n",
      directive: "# licence\n# shellcheck disable=SC0000 shell=dash\n",
      "none.sh": "echo example\n",
      "fallback.bash": "",
      "different.bash": "#!/bin/sh\n",
      "both.py": "#!/bin/bash\n",
      late: "echo done\n# shellcheck shell=ksh\n",
      unsupported: "#!/usr/bin/env -S 'sh'\n",
      ambiguous: "# shellcheck shell=zsh\n",
      truncated: `#!/bin/bash${" ".repeat(2100)}unknown\n`,
      binary: Buffer.from("#!/bin/bash\n\0"),
      "no-newline": "#!/bin/sh",
      spurious: '# shellcheck source="fake shell=bash text"\n',
      "too-late": `${"#\n".repeat(8)}# shellcheck shell=dash\n`,
    }),
  );
  for (const path of ["direct", "env"])
    assert.deepEqual(facts(result, path), ["language/python/shebang"]);
  assert.deepEqual(facts(result, "env-split"), [
    "language/shell/shebang",
    "dialect/bash/shebang",
  ]);
  assert.deepEqual(facts(result, "directive"), [
    "language/shell/directive",
    "dialect/dash/directive",
  ]);
  assert.deepEqual(facts(result, "none.sh"), ["language/shell/suffix"]);
  assert.deepEqual(issues(result, "none.sh"), ["ambiguous-dialect"]);
  assert.ok(facts(result, "fallback.bash").includes("dialect/bash/suffix"));
  assert.deepEqual(issues(result, "different.bash"), [
    "ambiguous-dialect",
    "conflicting-script-evidence",
  ]);
  assert.ok(facts(result, "both.py").includes("language/python/suffix"));
  assert.ok(issues(result, "both.py").includes("conflicting-script-evidence"));
  assert.deepEqual(facts(result, "no-newline"), [
    "language/shell/shebang",
    "dialect/sh/shebang",
  ]);
  for (const path of [
    "late",
    "unsupported",
    "ambiguous",
    "truncated",
    "binary",
    "spurious",
    "too-late",
  ])
    assert.deepEqual(facts(result, path), []);
  assert.deepEqual(issues(result, "binary"), ["binary-header"]);
  assert.deepEqual(issues(result, "unsupported"), ["unsupported-interpreter"]);
  assert.deepEqual(issues(result, "ambiguous"), ["unsupported-directive"]);
  for (const path of ["truncated", "too-late"])
    assert.deepEqual(issues(result, path), ["header-limit"]);
});

test("project roots coalesce by ecosystem, preserve ambiguous layouts and leave unrelated files unresolved", () => {
  const result = discoverSnapshot(
    snapshot({
      "app/pyproject.toml": '[project]\nname = "app"\n[tool.ruff]\n',
      "app/setup.py": "",
      "app/src/main.py": "",
      "app/docs/notes.md": "",
      "app/src/plugin/pyproject.toml": "[build-system]\nrequires=[]",
      "app/src/plugin/tests/test_part.py": "",
      "pkg/setup.py": "",
      "pkg/requirements.txt": "",
      "pkg/lib/__init__.py": "",
      "pkg/lib/sample.py": "",
      "pkg/loose/sample.py": "",
      "app/Cargo.toml": '[package]\nname="mixed"',
      "app/src/lib.rs": "",
      "app/src/broken/Cargo.toml": "[",
      "app/src/broken/lib.rs": "",
      "only-tools/pyproject.toml": "[tool.ruff]\nline-length=90",
      "only-tools/standalone.py": "",
      outside: "#!/bin/sh\n",
    }),
  );
  assert.equal(result.projects.length, 4);
  const app = result.projects.find(
    (p) => p.root === "app" && p.ecosystem === "python",
  );
  assert.deepEqual(
    app?.evidence.map((e) => e.path),
    ["app/pyproject.toml", "app/setup.py"],
  );
  assert.ok(
    facts(result, "app/pyproject.toml").includes(
      "toolchain/ruff/manifest-table",
    ),
  );
  assert.ok(!result.projects.some((p) => p.root === "only-tools"));
  for (const [path, ecosystem, basis] of [
    ["app/src/main.py", "python", "source-layout"],
    ["app/src/lib.rs", "cargo", "source-layout"],
    ["pkg/requirements.txt", "python", "local-input"],
    ["pkg/lib/sample.py", "python", "source-layout"],
    ["pkg/setup.py", "python", "manifest"],
  ] as const) {
    const ownership = file(result, path).ownership;
    assert.equal(ownership.kind, "associated");
    assert.deepEqual(
      ownership.associations.map((a) => [a.project.ecosystem, a.basis]),
      [[ecosystem, basis]],
    );
  }
  assert.equal(
    file(result, "pkg/loose/sample.py").ownership.kind,
    "unresolved",
  );
  const nested = file(result, "app/src/plugin/tests/test_part.py").ownership;
  assert.equal(nested.kind, "ambiguous");
  assert.deepEqual(
    nested.associations.map((a) => a.project.root),
    ["app/src/plugin", "app"],
  );
  const broken = file(result, "app/src/broken/lib.rs").ownership;
  assert.equal(broken.kind, "ambiguous");
  assert.ok(broken.boundaries.includes("app/src/broken/Cargo.toml"));
  assert.equal(file(result, "app/docs/notes.md").ownership.kind, "unresolved");
  for (const path of ["outside", "only-tools/standalone.py"])
    assert.equal(file(result, path).ownership.kind, "standalone");
});

test("workspace declarations and shared inputs use supported members, exclusions and nested boundaries", () => {
  const pkg = '[package]\nname="sample"';
  const result = discoverSnapshot(
    snapshot({
      "Cargo.toml":
        '[workspace]\nmembers=["crates/*","inner/member","missing","crates/a","../outside"]\nexclude=["crates/skip"]',
      "Cargo.lock": "",
      "crates/a/Cargo.toml": pkg,
      "crates/b/Cargo.toml": pkg,
      "crates/b/Cargo.lock": "",
      "crates/skip/Cargo.toml": pkg,
      "crates/over/Cargo.toml": `${pkg}\nworkspace="../elsewhere"`,
      "crates/bad/Cargo.toml": "[",
      "inner/Cargo.toml": `${pkg}\n[workspace]\nmembers=["member"]`,
      "inner/member/Cargo.toml": pkg,
      "unlisted/Cargo.toml": pkg,
    }),
  );
  assert.deepEqual(
    result.workspaces.map((w) => [w.root, w.members.map((p) => p.root)]),
    [
      ["", ["crates/a", "crates/b"]],
      ["inner", ["inner", "inner/member"]],
    ],
  );
  assert.equal(
    file(result, "crates/b/Cargo.lock").ownership.kind,
    "unresolved",
  );
  assert.deepEqual(result.workspaces[0]?.inputs, ["Cargo.toml", "Cargo.lock"]);
  for (const [path, basis] of [
    ["Cargo.toml", "workspace-manifest"],
    ["Cargo.lock", "workspace-lock"],
  ] as const) {
    const ownership = file(result, path).ownership;
    assert.equal(ownership.kind, "associated");
    assert.deepEqual(
      ownership.associations.map((a) => [a.project.root, a.basis, a.manifest]),
      [
        ["crates/a", basis, "Cargo.toml"],
        ["crates/b", basis, "Cargo.toml"],
      ],
    );
  }
  for (const issue of [
    "missing-workspace-member",
    "unsupported-workspace-selector",
    "workspace-boundary",
  ] as const)
    assert.ok(issues(result, "Cargo.toml").includes(issue));
});

test("unsupported or malformed exclusions withhold member edges and preserve the workspace", () => {
  for (const [exclude, code] of [
    ['"oops"', "invalid-manifest-field"],
    ['["**/secret"]', "unsupported-workspace-selector"],
    [`[${Array(129).fill('"a"').join(",")}]`, "manifest-limit"],
  ] as const) {
    const result = discoverSnapshot(
      snapshot({
        "Cargo.toml": `[workspace]\nmembers=["crate"]\nexclude=${exclude}`,
        "crate/Cargo.toml": '[package]\nname="fixture"',
        "Cargo.lock": "",
      }),
    );
    assert.deepEqual(result.workspaces[0]?.members, []);
    assert.ok(issues(result, "Cargo.toml").includes(code));
    assert.deepEqual(file(result, "Cargo.lock").ownership, {
      kind: "workspace-input",
      workspace: "",
    });
  }
});

test("opaque entries, malformed TOML and byte limits preserve only bounded, secret-safe evidence", () => {
  const builder = new SnapshotBuilder();
  const marker = "private-content-marker";
  builder.addBlob(
    "a/Cargo.toml",
    "100644",
    Buffer.from(`[package]\nname="valid"\nname="${marker}"`),
  );
  builder.addBlob("b/pyproject.toml", "100644", Uint8Array.of(0xff));
  builder.addBlob("c/Cargo.toml", "100644", new Uint8Array(32769));
  builder.addBlob("d/Cargo.toml", "100644", Buffer.from("[__proto__]\n"));
  builder.addBlob(
    "e/Cargo.toml",
    "100644",
    Buffer.from(`x=${"[".repeat(40)}0${"]".repeat(40)}`),
  );
  builder.addBlob("linked.py", "120000", Buffer.from(marker));
  const oid = objectId("1".repeat(40));
  assert.ok(oid);
  builder.addGitlink("nested/Cargo.toml", oid);
  const input = builder.finish({ kind: "working-tree" });
  const readPaths: string[] = [];
  const result = discoverSnapshot({
    ...input,
    readContent(path, limit) {
      assert.equal(typeof limit, "number");
      readPaths.push(path);
      return input.readContent(path, limit);
    },
  });
  assert.deepEqual(readPaths, [
    "a/Cargo.toml",
    "b/pyproject.toml",
    "d/Cargo.toml",
    "e/Cargo.toml",
  ]);
  for (const path of ["a/Cargo.toml", "d/Cargo.toml", "e/Cargo.toml"])
    assert.deepEqual(issues(result, path), ["invalid-toml"]);
  assert.deepEqual(issues(result, "b/pyproject.toml"), ["invalid-utf8"]);
  assert.deepEqual(issues(result, "c/Cargo.toml"), ["manifest-limit"]);
  assert.ok(!JSON.stringify(result).includes(marker));
  for (const path of ["linked.py", "nested/Cargo.toml"]) {
    assert.deepEqual(facts(result, path), []);
    assert.deepEqual(file(result, path).ownership, { kind: "opaque" });
  }
  const limited = discoverSnapshot(
    snapshot({ a: "#!/bin/sh", b: "#!/bin/sh", "x.md": "" }),
    9,
  );
  assert.equal(limited.inspectedBytes, 9);
  assert.deepEqual(issues(limited, "b"), ["byte-budget"]);
  assert.deepEqual(facts(limited, "x.md"), ["language/markdown/suffix"]);
  assert.throws(
    () => discoverSnapshot(input, Infinity),
    /Invalid discovery byte budget/,
  );
  const unavailable: RepositorySnapshot = {
    ...input,
    readContent() {
      throw new Error(marker);
    },
  };
  assert.throws(() => discoverSnapshot(unavailable), {
    message: "Discovery content unavailable",
  });
});

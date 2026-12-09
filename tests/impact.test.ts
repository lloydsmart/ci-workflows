import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { discoverSnapshot } from "../src/adapters/discovery.ts";
import { SnapshotBuilder } from "../src/adapters/snapshot.ts";
import { directory } from "../src/core/discovery/model.ts";
import { assessImpact, type ImpactAssessment } from "../src/core/impact.ts";
import { objectId, type TreeEntry } from "../src/core/revision.ts";
import { compareTrees } from "../src/core/tree-changes.ts";

type Files = Record<
  string,
  string | { mode: "100755" | "120000"; text: string }
>;

function hash(value: string) {
  const id = objectId(createHash("sha256").update(value).digest("hex"));
  assert.ok(id);
  return id;
}

// Build bounded snapshots and comparable tree metadata from the same fixture.
// Directory fingerprints change only when their children do.
function fixture(files: Files, budget?: number) {
  const builder = new SnapshotBuilder();
  const entries: TreeEntry[] = [];
  const children = new Map<string, string[]>();
  for (const [path, value] of Object.entries(files)) {
    const mode = typeof value === "string" ? "100644" : value.mode;
    const content = typeof value === "string" ? value : value.text;
    builder.addBlob(path, mode, Buffer.from(content));
    const oid = hash(content);
    entries.push({ path, mode, oid, type: "blob" });
    for (let root = directory(path); ; root = directory(root)) {
      const items = children.get(root) ?? [];
      items.push(JSON.stringify([path, mode, oid]));
      children.set(root, items);
      if (!root) break;
    }
  }
  function tree(root: string) {
    return hash(JSON.stringify(children.get(root)?.sort() ?? []));
  }
  for (const root of children.keys()) {
    if (root)
      entries.push({
        path: root,
        type: "tree",
        mode: "040000",
        oid: tree(root),
      });
  }
  const revision = {
    repository: "example/project",
    tree: tree(""),
    commit: hash(tree("")),
  };
  const snapshot = builder.finish({ kind: "committed", revision });
  return { discovery: discoverSnapshot(snapshot, budget), revision, entries };
}

function comparison(
  before: ReturnType<typeof fixture>,
  after: ReturnType<typeof fixture>,
) {
  return {
    kind: "compared",
    tested: after.revision,
    comparisons: [
      {
        purpose: "previous",
        before: before.revision,
        after: after.revision,
        changes: compareTrees(before.entries, after.entries),
      },
    ],
  } as const;
}
function diff(
  old: Files,
  next: Files,
  beforeBudget?: number,
  afterBudget?: number,
) {
  const before = fixture(old, beforeBudget);
  const after = fixture(next, afterBudget);
  return assessImpact(comparison(before, after), after.discovery, [
    before.discovery,
  ]);
}
function target(report: ImpactAssessment, module: string, path: string) {
  const assessment = report.targets.find(
    (t) => t.target.module === module && t.target.scope.path === path,
  );
  assert.ok(assessment, `Expected ${module} at ${path}`);
  return assessment;
}
function selected(report: ImpactAssessment) {
  return report.targets
    .filter((t) => t.status === "affected")
    .map(({ target: t }) => [t.module, t.scope.path]);
}
const project = "[project]\nname='sample'\n";
const mixed: Files = {
  "docs/main.md": "A",
  "docs/extra.md": "B",
  "alpha/pyproject.toml": project,
  "alpha/src/main.py": "pass",
  "alpha/src/other.py": "# other",
  "alpha/uv.lock": "",
  "alphabet/pyproject.toml": project,
  "alphabet/src/main.py": "pass",
  check: "#!/bin/bash\n",
  ".github/workflows/build.yml": "on: push",
};

test("documentation and project source changes stay selective across mixed independent roots", () => {
  const docs = diff(mixed, { ...mixed, "docs/main.md": "Changed" });
  assert.deepEqual(selected(docs), [
    ["markdown.lint", "docs/main.md"],
    ["secrets.scan", ""],
  ]);
  assert.deepEqual(docs.fallbacks, []);
  assert.deepEqual(target(docs, "markdown.lint", "docs/main.md").reason, {
    code: "source",
    purpose: "previous",
    path: "docs/main.md",
    side: "before",
    change: "modified",
    transition: "content",
  });
  for (const path of ["alpha/src/main.py", "alpha/uv.lock"]) {
    const python = diff(mixed, { ...mixed, [path]: "changed" });
    assert.deepEqual(selected(python), [
      ["python.format", "alpha"],
      ["python.lint", "alpha"],
      ["secrets.scan", ""],
    ]);
    assert.equal(
      target(python, "python.lint", "alpha").target.sources.length,
      2,
    );
    assert.equal(
      target(python, "python.lint", "alphabet").reason.code,
      "disjoint-inputs",
    );
  }
});

test("added and deleted native configuration and shared orchestration use both endpoints", () => {
  const withConfig = { ...mixed, ".shellcheckrc": "severity=warning" };
  for (const [old, next] of [
    [withConfig, mixed],
    [mixed, withConfig],
  ] as const) {
    const report = diff(old, next);
    assert.equal(target(report, "shell.lint", "check").status, "affected");
    assert.equal(target(report, "python.lint", "alpha").status, "unaffected");
    const reason = target(report, "shell.lint", "check").reason;
    assert.ok(reason.code === "dependency");
    assert.equal(reason.relationship, "native-config");
    assert.equal(reason.side, old === withConfig ? "before" : "after");
  }
  for (const path of [
    ".github/workflows/build.yml",
    ".github/ci-workflows.yml",
  ]) {
    const report = diff(mixed, { ...mixed, [path]: "name: proposed" });
    assert.ok(report.targets.every((t) => t.status === "affected"));
    assert.ok(
      report.dependencies.some(
        (d) => d.path === path && d.kind === "orchestration",
      ),
    );
  }
});

test("a workspace lock reaches members and possible implicit members, preserving an independent sibling", () => {
  const files = {
    "work/Cargo.toml": '[workspace]\nmembers=["one","two"]',
    "work/Cargo.lock": "one",
    "work/one/Cargo.toml": '[package]\nname="one"',
    "work/one/file.md": "one",
    "work/two/Cargo.toml": '[package]\nname="two"',
    "work/two/check": "#!/bin/bash",
    "work/implicit/file.md": "implicit",
    "workbench/file.md": "independent",
  };
  const report = diff(files, { ...files, "work/Cargo.lock": "two" });
  for (const path of ["work/one/file.md", "work/implicit/file.md"])
    assert.equal(target(report, "markdown.lint", path).status, "affected");
  assert.equal(
    target(report, "shell.format", "work/two/check").status,
    "affected",
  );
  assert.equal(
    target(report, "markdown.lint", "workbench/file.md").status,
    "unaffected",
  );
});

test("deleted and renamed scripts and changed interpreters reach surviving targets on both sides", () => {
  const old = {
    utility: "#!/bin/bash",
    other: "#!/bin/bash",
    "sibling.py": "pass",
    "guide.md": "",
  };
  const { utility, ...remaining } = old;
  for (const next of [
    remaining,
    { ...remaining, moved: utility },
    { ...old, utility: "#!/usr/bin/env python3" },
  ]) {
    const report = diff(old, next);
    assert.equal(target(report, "shell.lint", "other").status, "affected");
    assert.ok(
      !report.targets.some(
        (t) =>
          t.target.module === "shell.lint" && t.target.scope.path === "utility",
      ),
    );
    assert.equal(
      target(report, "markdown.lint", "guide.md").status,
      "unaffected",
    );
    if ("moved" in next)
      assert.equal(target(report, "shell.lint", "moved").status, "affected");
    if ("utility" in next)
      assert.equal(target(report, "python.lint", "utility").status, "affected");
  }
});

test("removing or relocating a manifest reassigns unchanged candidate files", () => {
  const { "alpha/pyproject.toml": manifest, ...without } = mixed;
  assert.ok(manifest);
  for (const next of [
    without,
    { ...without, "alpha/src/pyproject.toml": manifest },
  ]) {
    const report = diff(mixed, next);
    for (const file of ["alpha/src/main.py", "alpha/src/other.py"]) {
      const python = report.targets.find(
        (t) =>
          t.target.module === "python.lint" &&
          t.target.sources.some((s) => s.path === file),
      );
      assert.ok(python);
      assert.equal(python.status, "affected");
      assert.notEqual(python.target.scope.path, "alpha");
    }
    assert.equal(
      target(report, "python.lint", "alphabet").status,
      "unaffected",
    );
    assert.ok(
      !report.targets.some((t) =>
        t.target.sources.some((s) => s.path === "alpha/pyproject.toml"),
      ),
    );
  }
});

test("mode-only and entry-type transitions are visible and structural directories broaden scope", () => {
  const modes = diff(mixed, {
    ...mixed,
    check: { mode: "100755", text: "#!/bin/bash\n" },
  });
  const mode = target(modes, "shell.lint", "check").reason;
  assert.ok("transition" in mode && mode.transition === "mode");
  const link = diff(mixed, {
    ...mixed,
    check: { mode: "120000", text: "docs/main.md" },
  });
  assert.ok(
    link.fallbacks.some((r) => "transition" in r && r.transition === "type"),
  );
  assert.ok(!link.targets.some((t) => t.target.scope.path === "check"));
  const dir = diff(mixed, { ...mixed, "new/file.md": "new" });
  assert.ok(
    dir.fallbacks.some(
      (r) => r.code === "structural-directory" && r.path === "new",
    ),
  );
  assert.ok(dir.targets.every((t) => t.status === "affected"));
});

test("uncertain evidence broadens impact and retains candidate and historical coverage gaps", () => {
  const uncertain = {
    ...mixed,
    mystery: "opaque",
    "alpha/src/nested/pyproject.toml": project,
    "alpha/src/nested/src/tool.py": "pass",
    "other/Cargo.toml": '[workspace]\nmembers=["**/crates"]',
  };
  const report = diff(uncertain, { ...uncertain, mystery: "changed" });
  assert.ok(report.targets.every((t) => t.status === "affected"));
  const codes = report.unresolved.flatMap((group) =>
    group.gaps.map((g) => g.code),
  );
  for (const code of [
    "unknown-input",
    "ambiguous-ownership",
    "unsupported-workspace-selector",
  ])
    assert.ok(
      codes.some((c) => c === code),
      code,
    );
  const budget = diff(
    { script: "#!/bin/bash", "keep.md": "" },
    { script: "#!/usr/bin/env python3", "keep.md": "" },
    0,
    0,
  );
  assert.ok(budget.targets.every((t) => t.status === "affected"));
  assert.equal(
    budget.unresolved.filter((r) =>
      r.gaps.some((g) => g.code === "byte-budget"),
    ).length,
    2,
  );
  const malformed = { ...mixed, "pyproject.toml": "[private-" };
  const doc = diff(malformed, { ...malformed, "docs/main.md": "updated" });
  assert.ok(doc.targets.every((t) => t.status === "affected"));
  assert.ok(
    doc.fallbacks.some(
      (r) => r.code === "uncertain-input" && r.issue === "invalid-toml",
    ),
  );
  assert.ok(!JSON.stringify(doc).includes("private-"));
});

test("unparsed native references broaden only their module, even if only the referenced file changes", () => {
  const files = { ...mixed, "compose.yaml": "include: [docs/main.md]" };
  const report = diff(files, { ...files, "docs/main.md": "changed" });
  assert.equal(
    target(report, "compose.validate", "compose.yaml").status,
    "affected",
  );
  assert.equal(
    target(report, "yaml.lint", "compose.yaml").status,
    "unaffected",
  );
  assert.equal(
    target(report, "actions.security", ".github/workflows/build.yml").status,
    "unaffected",
  );
  assert.ok(
    report.unresolved.some((group) =>
      group.gaps.some((g) => g.code === "unresolved-references"),
    ),
  );
});

test("full and fallback select every known target, missing evidence cannot narrow and invalid identity fails", () => {
  const old = fixture({ "guide.md": "before" });
  const next = fixture({ "guide.md": "after", "config.yaml": "field: value" });
  const { discovery, revision: tested } = next;
  const compared = comparison(old, next);
  const missing = assessImpact(compared, discovery, []);
  const mismatched = {
    ...old.discovery,
    identity: {
      kind: "committed",
      revision: { ...old.revision, repository: "wrong/project" },
    },
  } as const;
  for (const report of [
    missing,
    assessImpact(compared, discovery, [mismatched]),
    assessImpact({ kind: "full", tested }, discovery),
    assessImpact(
      { kind: "fallback", tested, reason: "ambiguous-merge-base" },
      discovery,
    ),
    assessImpact({ ...compared, comparisons: [] }, discovery),
    assessImpact(
      {
        ...compared,
        comparisons: [{ ...compared.comparisons[0], changes: [] }],
      },
      discovery,
      [old.discovery],
    ),
    assessImpact(
      {
        ...compared,
        comparisons: [{ ...compared.comparisons[0], purpose: "proposal" }],
      },
      discovery,
    ),
  ]) {
    assert.ok(report.targets.every((t) => t.status === "affected"));
    assert.ok(
      report.unresolved.some((group) =>
        group.gaps.some((g) => g.code === "unresolved-yaml-purpose"),
      ),
    );
    assert.equal(
      target(report, "secrets.scan", "").reason.code,
      "unconditional",
    );
  }
  assert.equal(missing.fallbacks[0]?.code, "incomplete-history");
  const duplicate = assessImpact(compared, discovery, [
    old.discovery,
    old.discovery,
  ]);
  assert.equal(duplicate.fallbacks[0]?.code, "ambiguous-history");
  assert.ok(duplicate.targets.every((t) => t.status === "affected"));
  const full = assessImpact({ kind: "full", tested }, discovery);
  assert.equal(full.comparisonMode, "full");
  assert.deepEqual(full.fallbacks, []);
  assert.equal(
    target(full, "markdown.lint", "guide.md").reason.code,
    "full-validation",
  );
  assert.throws(() => assessImpact(compared, old.discovery), /tested revision/);
  assert.throws(
    () =>
      assessImpact({ kind: "invalid-revision", reason: "private" }, discovery),
    /Invalid tested revision/,
  );
  const unchanged = assessImpact(comparison(next, next), discovery);
  assert.deepEqual(selected(unchanged), [["secrets.scan", ""]]);
  assert.deepEqual(
    assessImpact(compared, discovery, [old.discovery]),
    assessImpact(
      {
        ...compared,
        comparisons: [
          {
            ...compared.comparisons[0],
            changes: compared.comparisons[0].changes.toReversed(),
          },
        ],
      },
      { ...discovery, files: discovery.files.toReversed() },
      [old.discovery],
    ),
  );
});

test("a project source reaches unchanged files whose membership of that project is uncertain", () => {
  const files = {
    ...mixed,
    "alpha/other/helper.py": "pass",
    "alpha/src/inner/pyproject.toml": project,
    "alpha/src/inner/src/ambiguous.py": "pass",
  };
  const result = diff(files, { ...files, "alpha/src/main.py": "updated" });
  for (const path of [
    "alpha/other/helper.py",
    "alpha/src/inner/src/ambiguous.py",
  ]) {
    assert.equal(target(result, "python.lint", path).status, "affected");
  }
  assert.equal(target(result, "python.lint", "alphabet").status, "unaffected");
});

test("a possible include can name a changed path outside its dependent project", () => {
  const files = { ...mixed, "alpha/requirements.txt": "-r ../docs/main.md" };
  const report = diff(files, { ...files, "docs/main.md": "updated" });
  assert.equal(target(report, "python.lint", "alpha").status, "affected");
  assert.equal(target(report, "python.lint", "alphabet").status, "unaffected");
  assert.ok(
    report.fallbacks.some(
      (r) =>
        r.code === "uncertain-input" &&
        r.evidencePath === "alpha/requirements.txt" &&
        r.root === "alpha",
    ),
  );
});

test("a changed unknown file or incomplete old script header cannot establish disjoint inputs", () => {
  const unknown = diff(
    { ...mixed, "records.custom": "old" },
    { ...mixed, "records.custom": "new" },
  );
  assert.ok(unknown.targets.every((t) => t.status === "affected"));
  assert.ok(
    unknown.fallbacks.some(
      (r) => r.code === "uncertain-input" && r.issue === "unknown-input",
    ),
  );
  const before = { ...mixed, runner: "# comment\n".repeat(9) };
  const after = { ...mixed, runner: "#!/bin/bash\n" };
  const report = diff(before, after);
  assert.ok(report.targets.every((t) => t.status === "affected"));
  assert.ok(
    report.unresolved.some(
      (group) =>
        group.revision.commit !== report.tested.commit &&
        group.gaps.some(
          (g) => g.code === "header-limit" && g.detector === "script-header",
        ),
    ),
  );
  assert.ok(
    report.fallbacks.some(
      (r) =>
        r.code === "uncertain-input" &&
        r.issue === "header-limit" &&
        r.side === "before",
    ),
  );
});

test("missing historical classification on an unchanged file prevents an unaffected verdict", () => {
  const files = { "notes.md": "one", utility: "#!/bin/bash\n" };
  const report = diff(files, { ...files, "notes.md": "two" }, 0);
  const candidate = target(report, "shell.lint", "utility");
  assert.equal(candidate.status, "affected");
  assert.ok(candidate.reason.code === "uncertain-input");
  assert.equal(candidate.reason.evidencePath, "utility");
  assert.equal(candidate.reason.issue, "byte-budget");
  assert.notEqual(
    candidate.reason.evidenceRevision.commit,
    report.tested.commit,
  );
});

test("nested requirements and constraints select enclosing consumers on either side of the change", () => {
  for (const name of ["requirements.txt", "constraints-prod.txt"]) {
    const path = `alpha/requirements/${name}`;
    const base = {
      ...mixed,
      "alpha/pyproject.toml":
        project +
        `[tool.setuptools.dynamic]\ndependencies = {file = ["requirements/${name}"]}\n`,
      // Keep the directory on both sides and provide a possible target within
      // it. Neither directory churn nor an input-without-target gap is needed.
      "alpha/requirements/helper.py": "pass",
    };
    const present = { ...base, [path]: "-r ../../docs/main.md" };
    for (const [before, after, side] of [
      [base, present, "after"],
      [present, { ...present, [path]: "demo==1" }, "before"],
      [present, base, "before"],
    ] as const) {
      const report = diff(before, after);
      for (const module of ["python.lint", "python.format"]) {
        const { status, reason } = target(report, module, "alpha");
        assert.equal(status, "affected");
        assert.ok(reason.code === "dependency");
        assert.equal(reason.path, path);
        assert.equal(reason.side, side);
        assert.ok(
          report.unresolved.some((group) =>
            group.gaps.some(
              (gap) =>
                gap.code === "unresolved-dependency-owner" &&
                gap.module === module &&
                gap.path === path,
            ),
          ),
        );
      }
      assert.equal(target(report, "shell.lint", "check").status, "unaffected");
    }
    const indirect = diff(present, { ...present, "docs/main.md": "changed" });
    for (const module of ["python.lint", "python.format"]) {
      const reason = target(indirect, module, "alpha").reason;
      assert.ok(
        reason.code === "uncertain-input" &&
          reason.issue === "unresolved-references",
      );
      assert.equal(reason.evidencePath, path);
      assert.equal(reason.root, "");
    }
  }
});

test("dependency ownership bounds Python impact only where project evidence supports it", () => {
  for (const name of [
    "constraints.txt",
    "requirements-dev.txt",
    "uv.lock",
    "Pipfile.lock",
    "poetry.lock",
    "pdm.lock",
  ]) {
    for (const [root, siblingAffected] of [
      ["alpha", false],
      ["shared/pins", true],
    ] as const) {
      const path = `${root}/${name}`;
      const before = { ...mixed, [path]: "old" };
      const report = diff(before, { ...before, [path]: "new" });
      for (const module of ["python.lint", "python.format"]) {
        assert.equal(target(report, module, "alpha").status, "affected");
        assert.equal(
          target(report, module, "alphabet").status,
          siblingAffected ? "affected" : "unaffected",
        );
      }
      assert.equal(
        target(report, "markdown.lint", "docs/main.md").status,
        "unaffected",
      );
    }
  }
});

test("a lock beside a nested project reaches both enclosing project roots", () => {
  const files = {
    ...mixed,
    "alpha/nested/pyproject.toml": project,
    "alpha/nested/src/inner.py": "pass",
    "alpha/nested/uv.lock": "old",
  };
  const report = diff(files, { ...files, "alpha/nested/uv.lock": "new" });
  for (const module of ["python.lint", "python.format"]) {
    assert.equal(target(report, module, "alpha/nested").status, "affected");
    assert.equal(target(report, module, "alpha").status, "affected");
    assert.equal(target(report, module, "alphabet").status, "unaffected");
  }
});

test("an unused directory-local native configuration retains its coverage gap", () => {
  const files = { ...mixed, "elsewhere/.editorconfig": "root=true" };
  const report = diff(files, {
    ...files,
    "elsewhere/.editorconfig": "root=false",
  });
  assert.deepEqual(selected(report), [["secrets.scan", ""]]);
  assert.ok(
    report.unresolved.some((group) =>
      group.gaps.some(
        (gap) =>
          gap.path === "elsewhere/.editorconfig" &&
          gap.module === "shell.format" &&
          gap.code === "input-without-target",
      ),
    ),
  );
});

import {
  ancestors,
  type Discovery,
  directory,
  type FileDiscovery,
  type ProjectRef,
} from "../discovery/model.ts";
import type {
  Capability,
  Dependency,
  Gap,
  Projection,
  Scope,
  Source,
  Target,
} from "./model.ts";
import { moduleRegistry } from "./registry.ts";

export type {
  Capability,
  Dependency,
  Gap,
  Projection,
  Registry,
  Scope,
  Target,
} from "./model.ts";
export { createRegistry, moduleRegistry } from "./registry.ts";

const orchestrationFiles = new Set([
  ".github/ci-workflows.yml",
  ".github/ci-workflows.yaml",
  ".gitmodules",
  ".gitattributes",
  ".gitignore",
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
]);

const orchestrationDirectories = [
  ".github/workflows/",
  ".github/actions/",
  ".github/scripts/",
  "ci/",
  "scripts/ci/",
  "tools/ci/",
];

function orchestration(file: FileDiscovery): boolean {
  return (
    orchestrationFiles.has(file.path) ||
    orchestrationDirectories.some((prefix) => file.path.startsWith(prefix)) ||
    file.findings.some(
      (f) =>
        (f.kind === "definition" && f.value === "action") ||
        (f.kind === "build-system" && f.value === "make"),
    )
  );
}

function uncertainProjectRoots(
  gaps: Iterable<Gap>,
  files: ReadonlyMap<string, FileDiscovery>,
) {
  const projects = new Map<string, Set<string>>();
  for (const gap of gaps) {
    if (
      !gap.module ||
      (gap.code !== "ambiguous-ownership" &&
        gap.code !== "unresolved-ownership")
    )
      continue;
    const ownership = files.get(gap.path)?.ownership;
    if (ownership?.kind !== "ambiguous" && ownership?.kind !== "unresolved")
      continue;
    const roots = projects.get(gap.module) ?? new Set<string>();
    for (const path of ownership.boundaries) roots.add(directory(path));
    if (ownership.kind === "ambiguous")
      for (const association of ownership.associations)
        roots.add(association.project.root);
    projects.set(gap.module, roots);
  }
  return projects;
}

function hasSourceBelow(paths: readonly string[], root: string) {
  if (!root) return paths.length > 0;
  const prefix = `${root}/`;
  let start = 0;
  let end = paths.length;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    const path = paths[middle];
    if (path !== undefined && path < prefix) start = middle + 1;
    else end = middle;
  }
  return paths[start]?.startsWith(prefix) === true;
}

function compareText(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function byPathAndModule(a: Gap | Dependency, b: Gap | Dependency) {
  return (
    compareText(a.path, b.path) || compareText(a.module ?? "", b.module ?? "")
  );
}

export function projectTargets(
  discovery: Discovery,
  registry = moduleRegistry,
): Projection {
  const targets = new Map<string, Target & { sources: Source[] }>();
  const dependencies = new Map<string, Dependency>();
  const gaps = new Map<string, Gap>();
  const inputs = new Set<string>();
  const projectInputs: {
    path: string;
    module: string;
    ecosystem: ProjectRef["ecosystem"];
    references: boolean;
  }[] = [];
  const sources = new Map<string, string[]>();
  function addGap(
    path: string,
    code: Gap["code"],
    module: string | null = null,
    details: Pick<Gap, "root" | "detector"> = {},
  ) {
    const key = JSON.stringify([
      path,
      code,
      module,
      details.root,
      details.detector,
    ]);
    gaps.set(key, { path, code, module, ...details });
  }
  function depend(
    path: string,
    kind: Dependency["kind"],
    root: string,
    module: string | null = null,
  ) {
    // An orchestration path is a reason to broaden impact even if discovery
    // has no idea what capability could validate the file itself.
    if (kind !== "orchestration") inputs.add(path);
    dependencies.set(JSON.stringify([path, kind, root, module]), {
      path,
      kind,
      root,
      module,
    });
  }
  function target(module: Capability, scope: Scope) {
    const id = JSON.stringify([module.id, scope.kind, scope.path]);
    let t = targets.get(id);
    if (!t) {
      t = {
        id,
        module: module.id,
        scope,
        sources: [],
        unconditional: module.applicability.kind === "unconditional",
      };
      targets.set(id, t);
    }
    return t;
  }

  for (const module of registry.modules) {
    if (module.applicability.kind === "unconditional")
      target(module, { kind: "repository", path: "" });
  }

  // Reuse the discovered project/workspace graph. A workspace lock belongs
  // to each evidenced member even when the lock sits outside its subtree.
  const files = new Map(discovery.files.map((f) => [f.path, f]));
  for (const project of discovery.projects)
    for (const manifest of project.evidence)
      depend(manifest.path, "project-manifest", project.root);
  // An explicit package.workspace pointer can refer outside its subtree.
  // Discovery withholds the pointer value; no particular destination is proven.
  const workspacePointer = discovery.files.some((f) =>
    f.issues.some((i) => i.code === "workspace-boundary"),
  );
  for (const workspace of discovery.workspaces) {
    const uncertain = files
      .get(workspace.evidence.path)
      ?.issues.some((i) => i.detector === "manifest");
    const extent = uncertain || workspacePointer ? "" : workspace.root;
    addGap(workspace.evidence.path, "incomplete-workspace-membership", null, {
      root: extent,
    });
    for (const path of workspace.inputs) {
      const kind =
        path === workspace.evidence.path
          ? "workspace-manifest"
          : "workspace-lock";
      for (const member of workspace.members) depend(path, kind, member.root);
      // Cargo can add implicit path-dependency members. Include plausible
      // descendants even if only the explicit member list could be resolved.
      depend(path, kind, extent);
    }
  }

  for (const file of discovery.files) {
    if (file.type !== "file") {
      addGap(file.path, "opaque-entry");
      continue;
    }
    if (orchestration(file)) depend(file.path, "orchestration", "");
    if (file.issues.some((i) => i.detector === "manifest"))
      depend(file.path, "boundary", directory(file.path));
    if (/(?:^|\/)Cargo\.lock$/.test(file.path) && !inputs.has(file.path)) {
      depend(file.path, "dependency", directory(file.path));
      if (
        file.ownership.kind !== "associated" ||
        !file.ownership.associations.some(
          (a) => a.project.ecosystem === "cargo",
        )
      )
        addGap(file.path, "unresolved-ownership");
    }
    for (const issue of file.issues)
      addGap(file.path, issue.code, null, { detector: issue.detector });
    const uncovered = new Set(
      file.findings.filter(
        (f) =>
          f.kind === "language" ||
          f.kind === "build-system" ||
          (f.kind === "toolchain" && f.value === "rustup"),
      ),
    );

    let hasTarget = false;
    for (const module of registry.modules) {
      for (const link of module.dependencies(file)) {
        if ("project" in link) {
          inputs.add(file.path);
          projectInputs.push({
            path: file.path,
            module: module.id,
            ecosystem: link.project,
            references: !!link.unresolvedReferences,
          });
          continue;
        }
        depend(file.path, link.kind, link.root, module.id);
        if (link.unresolvedReferences)
          addGap(file.path, "unresolved-references", module.id, {
            root: link.root,
          });
      }
      const rule = module.applicability;
      if (rule.kind === "unconditional") continue;
      const evidence = rule.evidence(file, discovery);
      if (!evidence.length) continue;
      const findings = file.findings.filter(
        (f) =>
          evidence.includes(f) || f.kind === "role" || f.kind === "dialect",
      );
      hasTarget = true;
      const paths = sources.get(module.id) ?? [];
      paths.push(file.path);
      sources.set(module.id, paths);
      for (const f of findings) uncovered.delete(f);
      for (const code of module.concerns?.(file) ?? [])
        addGap(file.path, code, module.id);
      const scope = rule.scope?.(file, discovery) ?? {
        kind: "file",
        path: file.path,
      };
      target(module, scope).sources.push({
        path: file.path,
        findings,
        ownership: file.ownership,
      });
    }
    if (uncovered.size) addGap(file.path, "unsupported-capability");
    else if (!hasTarget && !inputs.has(file.path))
      addGap(file.path, "unknown-input");
  }
  // A project target is backed by discovery's source-to-project relationship.
  // A source somewhere below an input directory alone cannot prove ownership.
  const projectsAt = Map.groupBy(discovery.projects, (project) => project.root);
  for (const input of projectInputs) {
    const local = directory(input.path);
    const hasLocalTarget = targets.has(
      JSON.stringify([input.module, "project", local]),
    );
    const hasProject = (root: string) =>
      projectsAt.get(root)?.some((p) => p.ecosystem === input.ecosystem);
    let root = "";
    if (hasLocalTarget && hasProject(local)) {
      // Nested project roots can both consume the input.
      for (const ancestor of ancestors(input.path))
        if (hasProject(ancestor)) root = ancestor;
    } else {
      addGap(input.path, "unresolved-dependency-owner", input.module);
    }
    depend(input.path, "dependency", root, input.module);
    if (input.references)
      addGap(input.path, "unresolved-references", input.module, { root });
  }
  // Discovery returns paths in snapshot order. Sort here as well so that
  // independently constructed/internal discovery fixtures can be permuted.
  for (const paths of sources.values()) paths.sort(compareText);
  const uncertainProjects = uncertainProjectRoots(gaps.values(), files);
  for (const target of targets.values()) {
    target.sources.sort((a, b) => compareText(a.path, b.path));
    // Membership uncertainty works in both directions. A known project
    // source can affect a separate file target that may belong to it.
    if (
      target.scope.kind === "project" &&
      uncertainProjects.get(target.module)?.has(target.scope.path)
    )
      for (const source of target.sources)
        depend(source.path, "boundary", target.scope.path, target.module);
  }
  for (const input of dependencies.values()) {
    if (
      input.module &&
      !hasSourceBelow(sources.get(input.module) ?? [], input.root)
    )
      addGap(input.path, "input-without-target", input.module);
  }
  return {
    targets: [...targets.values()].sort((a, b) => compareText(a.id, b.id)),
    dependencies: [...dependencies.values()].sort(
      (a, b) =>
        byPathAndModule(a, b) ||
        compareText(a.kind, b.kind) ||
        compareText(a.root, b.root),
    ),
    gaps: [...gaps.values()].sort(
      (a, b) =>
        byPathAndModule(a, b) ||
        compareText(a.code, b.code) ||
        compareText(a.root ?? "", b.root ?? "") ||
        compareText(a.detector ?? "", b.detector ?? ""),
    ),
  };
}

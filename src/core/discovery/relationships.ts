import type { InventoryEntry } from "../snapshot.ts";
import { cargoWorkspaces } from "./workspaces.ts";
import {
  ancestors,
  child,
  directory,
  type Association,
  type FileDiscovery,
  type ManifestEvidence,
  type Ownership,
  type Project,
  type ProjectRef,
  type WorkspaceDeclaration,
} from "./model.ts";

function reference({ ecosystem, root }: ProjectRef): ProjectRef {
  return { ecosystem, root };
}
function layout(
  file: FileDiscovery,
  project: Project,
  packageChain: boolean,
): Association["basis"] | undefined {
  const relative = file.path.slice(project.root ? project.root.length + 1 : 0);
  if (project.ecosystem === "python") {
    if (
      /^(?:pyproject\.toml|setup\.cfg|requirements\.txt|\.?ruff\.toml)$/.test(
        relative,
      )
    )
      return "local-input";
    if (
      file.findings.some(
        (f) => f.kind === "language" && f.value === "python",
      ) &&
      (packageChain || /^(?:src|tests)\//.test(relative))
    )
      return "source-layout";
  } else {
    if (relative === "Cargo.lock") return "local-input";
    if (
      file.findings.some((f) => f.kind === "language" && f.value === "rust") &&
      (relative === "build.rs" ||
        /^(?:src|tests|examples|benches)\//.test(relative))
    )
      return "source-layout";
  }
}

export function resolveRelationships(
  files: Map<string, FileDiscovery>,
  manifests: Map<string, ManifestEvidence>,
  entries: readonly InventoryEntry[],
) {
  const projects: Project[] = [];
  const byRoot = new Map<string, Project[]>();
  const packages = new Map<string, Project>();
  const declarations = new Map<string, WorkspaceDeclaration>();
  for (const [path, manifest] of manifests) {
    const root = directory(path);
    if (manifest.workspace) declarations.set(root, manifest.workspace);
    if (!manifest.project) continue;
    const group = byRoot.get(root) ?? [];
    let project = group.find((p) => p.ecosystem === manifest.project);
    if (!project) {
      project = { root, ecosystem: manifest.project, evidence: [] };
      group.push(project);
      byRoot.set(root, group);
      projects.push(project);
      if (manifest.project === "cargo") packages.set(root, project);
    }
    project.evidence.push({
      path,
      detector: "manifest",
      basis: path.endsWith(".toml") ? "manifest-table" : "filename",
    });
  }
  const { workspaces, shared } = cargoWorkspaces(
    entries,
    files,
    declarations,
    packages,
    manifests,
  );
  const nonRootMembers = new Set(
    workspaces.flatMap((w) =>
      w.members.filter((p) => p.root !== w.root).map((p) => p.root),
    ),
  );
  const workspaceInputs = new Map(
    workspaces.flatMap((w) => w.inputs.map((path) => [path, w.root] as const)),
  );
  function ownership(file: FileDiscovery): Ownership {
    if (file.type !== "file") return { kind: "opaque" };
    const associations = [...(shared.get(file.path) ?? [])];
    const boundaries = new Set<string>();
    const language = (value: "rust" | "python") =>
      file.findings.some((f) => f.kind === "language" && f.value === value);
    const closerMarkers = new Set<ProjectRef["ecosystem"]>();
    let layoutMatches = 0;
    let uncertain = false;
    let packageChain = true;
    for (const root of ancestors(file.path)) {
      const group = byRoot.get(root) ?? [];
      if (declarations.has(root)) boundaries.add(child(root, "Cargo.toml"));
      for (const name of ["Cargo.toml", "pyproject.toml"]) {
        const marker = files.get(child(root, name));
        if (
          marker &&
          (marker.type !== "file" ||
            (marker.issues.some((i) => i.detector === "manifest") &&
              !manifests.get(marker.path)?.project))
        ) {
          boundaries.add(marker.path);
          if (language(name === "Cargo.toml" ? "rust" : "python"))
            closerMarkers.add(name === "Cargo.toml" ? "cargo" : "python");
        }
      }
      for (const project of group) {
        const anchor = project.evidence[0];
        if (!anchor) throw new Error("Missing project evidence");
        boundaries.add(anchor.path);
        const direct = project.evidence.find((e) => e.path === file.path);
        const basis = direct ? "manifest" : layout(file, project, packageChain);
        if (basis === "source-layout") {
          layoutMatches++;
          if (closerMarkers.has(project.ecosystem)) uncertain = true;
        }
        closerMarkers.add(project.ecosystem);
        if (
          basis === "local-input" &&
          project.ecosystem === "cargo" &&
          nonRootMembers.has(root)
        )
          continue;
        const evidence = direct ?? anchor;
        if (!basis) continue;
        if (
          basis === "local-input" &&
          associations.some(
            (a) =>
              a.project.root === root &&
              a.project.ecosystem === project.ecosystem,
          )
        )
          continue;
        associations.push({
          project: reference(project),
          manifest: evidence.path,
          basis,
        });
      }
      packageChain =
        packageChain && files.get(child(root, "__init__.py"))?.type === "file";
    }
    if (associations.length) {
      if (layoutMatches > 1 || uncertain)
        return { kind: "ambiguous", associations, boundaries: [...boundaries] };
      return { kind: "associated", associations };
    }
    const workspace = workspaceInputs.get(file.path);
    if (workspace !== undefined) return { kind: "workspace-input", workspace };
    return boundaries.size
      ? { kind: "unresolved", boundaries: [...boundaries] }
      : { kind: "standalone" };
  }
  for (const file of files.values()) file.ownership = ownership(file);
  return { projects, workspaces };
}

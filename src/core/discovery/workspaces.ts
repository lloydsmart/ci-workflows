import type { InventoryEntry } from "../snapshot.ts";
import {
  ancestors,
  child,
  directory,
  type Association,
  type Evidence,
  type FileDiscovery,
  type IssueCode,
  type ManifestEvidence,
  type Project,
  type Workspace,
  type WorkspaceDeclaration,
} from "./model.ts";

function manifestIssue(file: FileDiscovery, code: IssueCode) {
  if (!file.issues.some((i) => i.detector === "manifest" && i.code === code))
    file.issues.push({ detector: "manifest", code });
}

// Support literal descendants and a single complete final '*' component.
// Unsupported exclusions can invalidate every positive member declaration.
function selector(value: string): boolean {
  return (
    value === "." ||
    value
      .split("/")
      .every((part, index, parts) =>
        part === "*"
          ? index === parts.length - 1
          : /^[a-zA-Z0-9._-]+$/.test(part) &&
            ![".", "..", ".git"].includes(part.toLowerCase()),
      )
  );
}
export function cargoWorkspaces(
  entries: readonly InventoryEntry[],
  files: Map<string, FileDiscovery>,
  declarations: Map<string, WorkspaceDeclaration>,
  packages: Map<string, Project>,
  manifests: Map<string, ManifestEvidence>,
) {
  const children = new Map<string, string[]>();
  for (const entry of entries) {
    if (entry.type === "file") continue;
    const parent = directory(entry.path);
    const siblings = children.get(parent) ?? [];
    siblings.push(entry.path);
    children.set(parent, siblings);
  }
  const workspaces: Workspace[] = [];
  const shared = new Map<string, Association[]>();
  let visited = 0;
  for (const [root, declaration] of declarations) {
    const path = child(root, "Cargo.toml");
    const file = files.get(path);
    if (!file) throw new Error("Missing workspace manifest");
    const evidence: Evidence = {
      path,
      detector: "manifest",
      basis: "manifest-table",
    };
    const lock = child(root, "Cargo.lock");
    const inputs = files.get(lock)?.type === "file" ? [path, lock] : [path];
    const workspace: Workspace = { root, evidence, inputs, members: [] };
    workspaces.push(workspace);
    const excluded = new Set(declaration.exclude);
    const members = new Set<Project>();
    const rootPackage = packages.get(root);
    if (rootPackage && !manifests.get(path)?.workspaceOverride)
      members.add(rootPackage);
    if (declaration.exclude.some((item) => !selector(item))) {
      manifestIssue(file, "unsupported-workspace-selector");
    } else {
      for (const item of new Set(declaration.members)) {
        if (!selector(item)) {
          manifestIssue(file, "unsupported-workspace-selector");
          continue;
        }
        const target = item === "." ? root : child(root, item);
        const matches =
          item === "*" || item.endsWith("/*")
            ? (children.get(directory(target)) ?? [])
            : [target];
        if (!matches.length) manifestIssue(file, "missing-workspace-member");
        for (const match of matches) {
          if (++visited > 65536)
            throw new Error("Discovery relationship limit exceeded");
          const relative = match.slice(root ? root.length + 1 : 0) || ".";
          if (
            excluded.has(relative) ||
            excluded.has(child(directory(relative), "*"))
          )
            continue;
          const project = packages.get(match);
          if (!project) {
            manifestIssue(file, "missing-workspace-member");
            continue;
          }
          if (project === rootPackage) continue;
          const memberManifest = child(project.root, "Cargo.toml");
          // An explicit pointer, an intervening workspace or an unreadable
          // manifest can change which workspace Cargo would use.
          let blocked = manifests.get(memberManifest)?.workspaceOverride;
          for (const ancestor of ancestors(memberManifest)) {
            if (ancestor === root) break;
            const intermediate = files.get(child(ancestor, "Cargo.toml"));
            if (
              declarations.has(ancestor) ||
              (intermediate &&
                (!manifests.get(intermediate.path)?.project ||
                  intermediate.issues.some(
                    (issue) => issue.code === "invalid-manifest-field",
                  )))
            ) {
              blocked = true;
              break;
            }
          }
          if (blocked) manifestIssue(file, "workspace-boundary");
          else members.add(project);
        }
      }
    }
    for (const project of members) {
      workspace.members.push({
        ecosystem: project.ecosystem,
        root: project.root,
      });
      for (const input of inputs) {
        const links = shared.get(input) ?? [];
        links.push({
          project: { ecosystem: project.ecosystem, root: project.root },
          manifest: path,
          basis: input === lock ? "workspace-lock" : "workspace-manifest",
        });
        shared.set(input, links);
      }
    }
  }
  return { workspaces, shared };
}

import type { InventoryEntry, SnapshotIdentity } from "../snapshot.ts";

export type DetectorId =
  | "conventions"
  | "script-header"
  | "manifest"
  | "file-role";
export type Dialect =
  | "sh"
  | "bash"
  | "dash"
  | "ksh"
  | "mksh"
  | "ash"
  | "bats"
  | "zsh";
export type Classification =
  | { kind: "language"; value: "markdown" | "python" | "shell" | "rust" }
  | { kind: "format"; value: "yaml" | "toml" | "ini" | "json" | "jsonc" }
  | {
      kind: "definition";
      value: "workflow" | "action" | "compose" | "pyproject" | "cargo-manifest";
    }
  | { kind: "dialect"; value: Dialect }
  | { kind: "build-system"; value: "cargo" | "python-packaging" | "make" }
  | {
      kind: "toolchain";
      value:
        | "ruff"
        | "shellcheck"
        | "markdownlint"
        | "yamllint"
        | "actionlint"
        | "zizmor"
        | "pip"
        | "rustup";
    }
  | {
      kind: "role";
      value: "potential-generated" | "potential-vendored" | "potential-fixture";
    };

export type Basis =
  | "suffix"
  | "filename"
  | "repository-path"
  | "directory-name"
  | "shebang"
  | "directive"
  | "manifest-table";
export interface Evidence {
  detector: DetectorId;
  path: string;
  basis: Basis;
}
export type Finding = Classification & { evidence: Evidence };
export type IssueCode =
  | "ambiguous-dialect"
  | "conflicting-script-evidence"
  | "unsupported-interpreter"
  | "unsupported-directive"
  | "header-limit"
  | "binary-header"
  | "byte-budget"
  | "manifest-limit"
  | "invalid-utf8"
  | "invalid-toml"
  | "invalid-manifest-field"
  | "unresolved-yaml-purpose"
  | "unresolved-manifest"
  | "unsupported-workspace-selector"
  | "missing-workspace-member"
  | "workspace-boundary";
export interface Issue {
  detector: DetectorId;
  code: IssueCode;
}
export interface ProjectRef {
  ecosystem: "python" | "cargo";
  root: string;
}
export interface Project extends ProjectRef {
  evidence: Evidence[];
}

export interface Association {
  project: ProjectRef;
  basis:
    | "manifest"
    | "source-layout"
    | "local-input"
    | "workspace-manifest"
    | "workspace-lock";
  // Identifies the manifest that supports this edge, including for shared files.
  manifest: string;
}
export type Ownership =
  | { kind: "standalone" | "opaque" }
  | { kind: "unresolved"; boundaries: string[] }
  | { kind: "workspace-input"; workspace: string }
  | { kind: "associated"; associations: Association[] }
  | { kind: "ambiguous"; associations: Association[]; boundaries: string[] };

export interface FileDiscovery {
  path: string;
  type: Exclude<InventoryEntry["type"], "directory">;
  findings: Finding[];
  issues: Issue[];
  ownership: Ownership;
}
export interface Workspace {
  root: string;
  evidence: Evidence;
  // Only evidenced members; Cargo can also add implicit path dependencies.
  members: ProjectRef[];
  inputs: string[];
}
export interface Discovery {
  identity: SnapshotIdentity;
  files: FileDiscovery[];
  projects: Project[];
  workspaces: Workspace[];
  inspectedBytes: number;
}

// Detector-side declarations live only until relationships have been resolved.
export interface WorkspaceDeclaration {
  members: string[];
  exclude: string[];
}
export interface ManifestEvidence {
  project?: ProjectRef["ecosystem"];
  workspace?: WorkspaceDeclaration;
  workspaceOverride?: boolean;
}

export interface DetectorInput {
  path: string;
  name: string;
  size: number;
  executable: boolean;
  read(maxBytes: number): Uint8Array | undefined;
  decodeUtf8(bytes: Uint8Array): string;
  observe(classification: Classification, basis: Basis): void;
  issue(code: IssueCode): void;
}
export interface Detector<Result = undefined> {
  id: DetectorId;
  inspect(input: DetectorInput): Result;
}
export function directory(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash < 0 ? "" : path.slice(0, slash);
}
export function child(root: string, name: string): string {
  return root ? `${root}/${name}` : name;
}

export function* ancestors(path: string) {
  let root = directory(path);
  for (;;) {
    yield root;
    if (!root) return;
    root = directory(root);
  }
}

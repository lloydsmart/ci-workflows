import type {
  DetectorId,
  Discovery,
  FileDiscovery,
  Finding,
  IssueCode,
  ProjectRef,
} from "../discovery/model.ts";

// Internal contracts. A declaration has no executable entry point.
export interface ExecutionRequirements {
  readonly candidateTool: string;
  readonly runtime: "native" | "node" | "python" | "compose-cli";
  readonly platform: "pending-review";
  readonly inputs: "read-only";
  readonly network: "offline";
  readonly credentials: "none";
  readonly projectCode: "excluded";
}

export interface Capability {
  readonly id: string;
  readonly implementation: "declaration-only";
  readonly requirements: ExecutionRequirements;
  readonly applicability:
    | { readonly kind: "unconditional" }
    | {
        readonly kind: "discovery";
        readonly evidence: (
          file: FileDiscovery,
          discovery: Discovery,
        ) => readonly Finding[];
        readonly scope?: (file: FileDiscovery, discovery: Discovery) => Scope;
      };
  // A fixed root bounds potential dependants. Project inputs need the
  // snapshot's project and target evidence before they can be bounded.
  readonly dependencies: (file: FileDiscovery) => readonly ScopedInput[];
  readonly concerns?: (file: FileDiscovery) => readonly Gap["code"][];
}

type ScopedInput = (
  | { readonly root: string; readonly kind: Dependency["kind"] }
  | { readonly project: ProjectRef["ecosystem"]; readonly kind: "dependency" }
) & { readonly unresolvedReferences?: boolean };

export interface Registry {
  readonly version: number;
  readonly modules: readonly Capability[];
}

export type Scope =
  | { readonly kind: "repository"; readonly path: "" }
  | { readonly kind: "file" | "project" | "workspace"; readonly path: string };
export interface Source {
  readonly path: string;
  readonly findings: readonly Finding[];
  readonly ownership: FileDiscovery["ownership"];
}
export interface Target {
  readonly id: string;
  readonly module: string;
  readonly scope: Scope;
  readonly sources: readonly Source[];
  readonly unconditional: boolean;
}

// Store an input edge once. Consumers can index roots and match target
// sources on directory component boundaries, including for project targets.
export interface Dependency {
  readonly path: string;
  readonly module: string | null;
  readonly root: string;
  readonly kind:
    | "native-config"
    | "project-manifest"
    | "workspace-manifest"
    | "workspace-lock"
    | "dependency"
    | "boundary"
    | "orchestration";
}
export interface Gap {
  readonly detector?: DetectorId;
  // A bounded scope for potential dependants, if established. The location
  // of an unidentified referenced input itself can be anywhere.
  readonly root?: string;
  readonly path: string;
  readonly module: string | null;
  readonly code:
    | IssueCode
    | "unknown-input"
    | "opaque-entry"
    | "unsupported-capability"
    | "ambiguous-ownership"
    | "unresolved-ownership"
    | "unresolved-dependency-owner"
    | "unverified-dialect"
    | "input-without-target"
    | "unresolved-references"
    | "incomplete-workspace-membership";
}
export interface Projection {
  readonly targets: readonly Target[];
  readonly dependencies: readonly Dependency[];
  readonly gaps: readonly Gap[];
}

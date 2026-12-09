import {
  type Classification,
  directory,
  type FileDiscovery,
} from "../discovery/model.ts";
import type {
  Capability,
  Dependency,
  ExecutionRequirements,
  Registry,
  Scope,
} from "./model.ts";

export function createRegistry(
  version: number,
  declarations: readonly Capability[],
): Registry {
  if (!Number.isSafeInteger(version) || version < 1)
    throw new Error("Invalid registry version");
  const ids = new Set<string>();
  const modules = declarations.map((declaration) => {
    const { id } = declaration;
    if (
      typeof id !== "string" ||
      !/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/.test(id)
    )
      throw new Error("Invalid capability identity");
    if (ids.has(id)) throw new Error("Duplicate capability identity");
    ids.add(id);
    return Object.freeze({
      ...declaration,
      applicability: Object.freeze({ ...declaration.applicability }),
      requirements: Object.freeze({ ...declaration.requirements }),
    });
  });
  return Object.freeze({ version, modules: Object.freeze(modules) });
}

type Tool = Extract<Classification, { kind: "toolchain" }>["value"];
type DependencyRule = Capability["dependencies"];

function native(tool: Tool, unresolvedReferences = false): DependencyRule {
  return (file) =>
    file.findings.some((f) => f.kind === "toolchain" && f.value === tool)
      ? [{ kind: "native-config", root: "", unresolvedReferences }]
      : [];
}

function inputs(
  files: RegExp,
  kind: Dependency["kind"],
  unresolvedReferences = false,
): DependencyRule {
  return (file) =>
    files.test(file.path)
      ? [{ kind, root: directory(file.path), unresolvedReferences }]
      : [];
}

const ruffConfig = native("ruff", true);
const pythonManifest = inputs(
  /(?:^|\/)(?:pyproject\.toml|setup\.cfg)$/,
  "native-config",
);
const pythonDependency = inputs(
  /(?:^|\/)(?:requirements|constraints)(?:[-.][^/]*)?\.txt$/,
  "dependency",
  true,
);
const pythonLock = inputs(
  /(?:^|\/)(?:Pipfile(?:\.lock)?|poetry\.lock|pdm\.lock|uv\.lock)$/,
  "dependency",
);
function pythonInputs(file: FileDiscovery) {
  // A tool-only or malformed pyproject can still be shared configuration.
  return [
    ...ruffConfig(file),
    ...pythonManifest(file),
    ...pythonDependency(file),
    ...pythonLock(file),
  ];
}
function shellConcerns(file: FileDiscovery): readonly "unverified-dialect"[] {
  return file.findings.some(
    (f) => f.kind === "dialect" && f.value !== "sh" && f.value !== "bash",
  )
    ? ["unverified-dialect"]
    : [];
}
function declare(
  id: string,
  candidateTool: string,
  runtime: ExecutionRequirements["runtime"],
  applicability: Capability["applicability"],
  dependencies: DependencyRule = () => [],
  concerns?: Capability["concerns"],
): Capability {
  return {
    id,
    implementation: "declaration-only",
    requirements: {
      candidateTool,
      runtime,
      platform: "pending-review",
      inputs: "read-only",
      network: "offline",
      credentials: "none",
      projectCode: "excluded",
    },
    applicability,
    dependencies,
    ...(concerns && { concerns }),
  };
}
function observe(...accepted: Classification[]) {
  return {
    kind: "discovery" as const,
    evidence(file: FileDiscovery) {
      return file.findings.filter((f) =>
        accepted.some((fact) => f.kind === fact.kind && f.value === fact.value),
      );
    },
  };
}
function ownershipConcerns(
  file: FileDiscovery,
): readonly ("ambiguous-ownership" | "unresolved-ownership")[] {
  if (file.ownership.kind === "ambiguous") return ["ambiguous-ownership"];
  return file.ownership.kind === "unresolved" ? ["unresolved-ownership"] : [];
}
const python = {
  ...observe({ kind: "language", value: "python" }),
  scope(file: FileDiscovery): Scope {
    if (file.ownership.kind === "associated") {
      const projects = file.ownership.associations.filter(
        (a) => a.project.ecosystem === "python",
      );
      if (projects.length === 1 && projects[0])
        return { kind: "project", path: projects[0].project.root };
    }
    return { kind: "file", path: file.path };
  },
};
const shell = observe({ kind: "language", value: "shell" });

export const moduleRegistry = createRegistry(1, [
  declare("secrets.scan", "Gitleaks", "native", { kind: "unconditional" }),
  declare(
    "markdown.lint",
    "markdownlint-cli2",
    "node",
    observe({ kind: "language", value: "markdown" }),
    native("markdownlint", true),
  ),
  declare(
    "yaml.lint",
    "yamllint",
    "python",
    observe({ kind: "format", value: "yaml" }),
    native("yamllint", true),
  ),
  declare(
    "actions.lint",
    "actionlint",
    "native",
    observe({ kind: "definition", value: "workflow" }),
    native("actionlint"),
  ),
  declare(
    "actions.security",
    "zizmor",
    "native",
    observe(
      { kind: "definition", value: "workflow" },
      { kind: "definition", value: "action" },
    ),
    native("zizmor"),
  ),
  declare(
    "compose.validate",
    "Docker Compose",
    "compose-cli",
    observe({ kind: "definition", value: "compose" }),
    (file) => {
      const definition = file.findings.some(
        (f) => f.kind === "definition" && f.value === "compose",
      );
      return definition || /(?:^|\/)\.env$/.test(file.path)
        ? [
            {
              kind: "dependency",
              root: directory(file.path),
              unresolvedReferences: definition,
            },
          ]
        : [];
    },
  ),
  declare(
    "python.lint",
    "Ruff",
    "native",
    python,
    pythonInputs,
    ownershipConcerns,
  ),
  declare(
    "python.format",
    "Ruff",
    "native",
    python,
    pythonInputs,
    ownershipConcerns,
  ),
  declare(
    "shell.lint",
    "ShellCheck",
    "native",
    shell,
    native("shellcheck", true),
    shellConcerns,
  ),
  declare(
    "shell.format",
    "shfmt",
    "native",
    shell,
    inputs(/(?:^|\/)\.editorconfig$/, "native-config"),
    shellConcerns,
  ),
]);

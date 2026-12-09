import { parse } from "smol-toml";
import type {
  Detector,
  DetectorInput,
  ManifestEvidence,
  WorkspaceDeclaration,
} from "./model.ts";

function table(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === null
  );
}
function manifestTable(input: DetectorInput) {
  if (input.size > 32768) {
    input.issue("manifest-limit");
    return;
  }
  const bytes = input.read(input.size);
  if (!bytes) return;
  let text: string;
  try {
    text = input.decodeUtf8(bytes);
  } catch {
    input.issue("invalid-utf8");
    return;
  }
  try {
    return parse(text, { maxDepth: 32, unsafeKeyBehaviour: "throw" });
  } catch {
    input.issue("invalid-toml");
  }
}
function workspaceFields(
  input: DetectorInput,
  workspace: Record<string, unknown>,
): WorkspaceDeclaration | undefined {
  const lists = {
    members: workspace.members ?? [],
    exclude: workspace.exclude ?? [],
  };
  for (const value of Object.values(lists)) {
    if (
      !Array.isArray(value) ||
      !value.every((item) => typeof item === "string")
    ) {
      input.issue("invalid-manifest-field");
      return;
    }
    if (value.length > 128 || value.some((item: string) => item.length > 512)) {
      input.issue("manifest-limit");
      return;
    }
  }
  return lists as WorkspaceDeclaration;
}

export const manifest: Detector<ManifestEvidence | undefined> = {
  id: "manifest",
  inspect(input) {
    const { name, observe, issue } = input;
    if (name === "setup.py") {
      observe({ kind: "build-system", value: "python-packaging" }, "filename");
      return { project: "python" };
    }
    if (name !== "Cargo.toml" && name !== "pyproject.toml") return;
    observe(
      {
        kind: "definition",
        value: name === "pyproject.toml" ? "pyproject" : "cargo-manifest",
      },
      "filename",
    );
    const data = manifestTable(input);
    if (name === "pyproject.toml") {
      if (!data) return;
      if (table(data.tool) && table(data.tool.ruff))
        observe({ kind: "toolchain", value: "ruff" }, "manifest-table");
      if (table(data.project) || table(data["build-system"])) {
        observe(
          { kind: "build-system", value: "python-packaging" },
          "manifest-table",
        );
        return { project: "python" };
      }
      if (data.project !== undefined || data["build-system"] !== undefined)
        issue("invalid-manifest-field");
      return;
    }
    observe({ kind: "build-system", value: "cargo" }, "filename");
    if (!data) return;
    const result: ManifestEvidence = {};
    if (
      table(data.package) &&
      typeof data.package.name === "string" &&
      data.package.name.trim()
    ) {
      result.project = "cargo";
      result.workspaceOverride = data.package.workspace !== undefined;
      if (result.workspaceOverride) issue("workspace-boundary");
    } else if (data.package !== undefined) issue("invalid-manifest-field");
    if (table(data.workspace)) {
      // Retain the workspace boundary even when its selectors cannot be used.
      result.workspace = workspaceFields(input, data.workspace) ?? {
        members: [],
        exclude: [],
      };
    } else if (data.workspace !== undefined) issue("invalid-manifest-field");
    if (!result.project && !result.workspace) issue("unresolved-manifest");
    return result;
  },
};

import type { Classification, Detector, DetectorInput } from "./model.ts";

type Tool = Extract<Classification, { kind: "toolchain" }>["value"];

const toolFiles = new Map<string, Tool>([
  ["ruff.toml", "ruff"],
  [".ruff.toml", "ruff"],
  [".shellcheckrc", "shellcheck"],
  ["shellcheckrc", "shellcheck"],
  [".yamllint", "yamllint"],
  [".yamllint.yaml", "yamllint"],
  [".yamllint.yml", "yamllint"],
  ["requirements.txt", "pip"],
  ["rust-toolchain.toml", "rustup"],
  ["rust-toolchain", "rustup"],
]);

export const conventions: Detector = {
  id: "conventions",
  inspect(input: DetectorInput) {
    const { name, path } = input;
    let yaml = false;
    let specialised = false;
    function observe(
      fact: Classification,
      basis: "suffix" | "filename" | "repository-path",
    ) {
      if (fact.kind === "format" && fact.value === "yaml") yaml = true;
      if (fact.kind === "definition" || fact.kind === "toolchain")
        specialised = true;
      input.observe(fact, basis);
    }
    const suffix = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    if (name.includes(".")) {
      switch (suffix) {
        case "md":
        case "markdown":
        case "mdown":
          observe({ kind: "language", value: "markdown" }, "suffix");
          break;
        case "py":
        case "pyi":
        case "pyw":
          observe({ kind: "language", value: "python" }, "suffix");
          break;
        case "rs":
          observe({ kind: "language", value: "rust" }, "suffix");
          break;
        case "yml":
        case "yaml":
          observe({ kind: "format", value: "yaml" }, "suffix");
          break;
        case "toml":
        case "json":
        case "ini":
        case "jsonc":
          observe({ kind: "format", value: suffix }, "suffix");
          break;
      }
    }
    if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(path))
      observe({ kind: "definition", value: "workflow" }, "repository-path");
    if (/^action\.ya?ml$/.test(name))
      observe({ kind: "definition", value: "action" }, "filename");
    if (/^(?:docker-)?compose(?:\.override)?\.ya?ml$/.test(name))
      observe({ kind: "definition", value: "compose" }, "filename");
    if (name === ".yamllint")
      observe({ kind: "format", value: "yaml" }, "filename");
    if (name === "setup.cfg" || name === ".editorconfig")
      observe({ kind: "format", value: "ini" }, "filename");
    if (/^(?:Makefile|makefile|GNUmakefile)$/.test(name))
      observe({ kind: "build-system", value: "make" }, "filename");
    const tool = toolFiles.get(name);
    if (tool) observe({ kind: "toolchain", value: tool }, "filename");
    if (
      /^\.markdownlint(?:-cli2\.(?:jsonc|yaml|[cm]js)|\.(?:jsonc?|ya?ml|[cm]js))$/.test(
        name,
      )
    )
      observe({ kind: "toolchain", value: "markdownlint" }, "filename");
    if (/^\.github\/actionlint\.ya?ml$/.test(path))
      observe({ kind: "toolchain", value: "actionlint" }, "repository-path");
    if (/^(?:\.github\/)?zizmor\.ya?ml$/.test(path))
      observe({ kind: "toolchain", value: "zizmor" }, "repository-path");
    if (yaml && !specialised) input.issue("unresolved-yaml-purpose");
  },
};

export const fileRole: Detector = {
  id: "file-role",
  inspect({ path, observe }) {
    const dirs = path.split("/").slice(0, -1);
    if (dirs.some((d) => d === "generated" || d === "__generated__"))
      observe({ kind: "role", value: "potential-generated" }, "directory-name");
    if (dirs.some((d) => ["vendor", "vendored", "third_party"].includes(d)))
      observe({ kind: "role", value: "potential-vendored" }, "directory-name");
    if (dirs.some((d) => ["fixtures", "__fixtures__", "testdata"].includes(d)))
      observe({ kind: "role", value: "potential-fixture" }, "directory-name");
  },
};

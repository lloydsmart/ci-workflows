import { freezeEvidence } from "../immutable.ts";
import { provisioningLimits as limits } from "./limits.ts";

export interface ArchiveEntry {
  readonly path: string;
  readonly kind: "file" | "directory";
  readonly size: number;
}

export interface ToolFile {
  readonly path: string;
  readonly name: string;
  readonly size: number;
  readonly sha256: string;
  readonly role: "native-executable";
}

export interface ToolDescriptor {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly version: string;
  readonly platform: "linux";
  readonly arch: "x64";
  readonly publisher: string;
  readonly repository: string;
  readonly repositoryId: number;
  readonly sourceCommit: string;
  readonly releaseTag: string;
  readonly url: string;
  readonly redirectPolicy:
    | "github-release-asset"
    | "ghcr-public-layer"
    | "none";
  readonly size: number;
  readonly sha256: string;
  readonly format: "raw" | "tar.gz";
  readonly archiveEntries: readonly ArchiveEntry[];
  readonly files: readonly ToolFile[];
  // The platform-owned synthetic image is covered by the repository licence.
  // Upstream catalogue admission below retains its reviewed licence set.
  readonly licence: "MIT" | "BSD-3-Clause" | "AGPL-3.0-only";
  readonly licencePath: string;
  readonly redistribution: "acquire-only";
}

// Validate platform-maintained plain records before installing catalogue entries.
// Passing this check alone never makes a descriptor eligible for acquisition.
function fields(
  value: unknown,
  keys: string,
): value is Record<string, unknown> {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return false;
  const required = keys.split(" ");
  return (
    Reflect.ownKeys(value).length === required.length &&
    required.every((key) => {
      const property = Object.getOwnPropertyDescriptor(value, key);
      return property?.enumerable && Object.hasOwn(property, "value");
    })
  );
}

function list(
  value: unknown,
  min: number,
  max: number,
): value is readonly unknown[] {
  if (
    !Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Array.prototype ||
    !bounded(value.length, min, max) ||
    Reflect.ownKeys(value).length !== value.length + 1
  )
    return false;
  for (let i = 0; i < value.length; i++) {
    const property = Object.getOwnPropertyDescriptor(value, i);
    if (!property?.enumerable || !Object.hasOwn(property, "value"))
      return false;
  }
  return true;
}

function bounded(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

function digest(value: unknown, length: number): value is string {
  return (
    typeof value === "string" &&
    value.length === length &&
    !/[^0-9a-f]/.test(value)
  );
}

function component(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 100 &&
    /^[a-zA-Z0-9]/.test(value) &&
    !/[^a-zA-Z0-9._-]/.test(value) &&
    !value.endsWith(".")
  );
}

function memberPath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 100 &&
    value.split("/").every(component)
  );
}

function validEntry(value: unknown): value is ArchiveEntry {
  return (
    fields(value, "path kind size") &&
    memberPath(value.path) &&
    (value.kind === "file"
      ? bounded(value.size, 0, limits.fileBytes)
      : value.kind === "directory" && value.size === 0)
  );
}

function validFile(value: unknown): value is ToolFile {
  return (
    fields(value, "path name size sha256 role") &&
    memberPath(value.path) &&
    component(value.name) &&
    bounded(value.size, 1, limits.fileBytes) &&
    digest(value.sha256, 64) &&
    value.role === "native-executable"
  );
}

function inventory(value: Record<string, unknown>): boolean {
  if (
    !list(value.archiveEntries, 0, limits.entries) ||
    !list(value.files, 1, limits.files)
  )
    return false;
  const members = new Map<string, ArchiveEntry>();
  let tarBytes = 1024;
  for (const entry of value.archiveEntries) {
    if (!validEntry(entry) || members.has(entry.path)) return false;
    members.set(entry.path, entry);
    tarBytes += 512 + Math.ceil(entry.size / 512) * 512;
  }
  if (tarBytes > limits.decompressedBytes) return false;
  for (const path of members.keys()) {
    for (let i = path.indexOf("/"); i >= 0; i = path.indexOf("/", i + 1)) {
      if (members.get(path.slice(0, i))?.kind === "file") return false;
    }
  }
  const inputs = new Set<string>();
  const outputs = new Set<string>();
  for (const file of value.files) {
    if (!validFile(file) || inputs.has(file.path) || outputs.has(file.name))
      return false;
    inputs.add(file.path);
    outputs.add(file.name);
    if (value.format === "raw") {
      if (
        value.files.length !== 1 ||
        members.size !== 0 ||
        file.sha256 !== value.sha256 ||
        file.size !== value.size ||
        file.path !== file.name
      )
        return false;
    } else {
      const entry = members.get(file.path);
      if (entry?.kind !== "file" || entry.size !== file.size) return false;
    }
  }
  return true;
}

export function isToolDescriptor(value: unknown): value is ToolDescriptor {
  if (
    !fields(
      value,
      "schemaVersion id version platform arch publisher repository repositoryId sourceCommit releaseTag url redirectPolicy size sha256 format archiveEntries files licence licencePath redistribution",
    )
  )
    return false;
  if (
    value.schemaVersion !== 1 ||
    value.platform !== "linux" ||
    value.arch !== "x64" ||
    !component(value.id) ||
    /[^a-z0-9-]/.test(value.id) ||
    !component(value.version) ||
    !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(
      value.version,
    ) ||
    !component(value.publisher) ||
    typeof value.repository !== "string" ||
    value.repository.length > 201 ||
    !bounded(value.repositoryId, 1, Number.MAX_SAFE_INTEGER) ||
    !digest(value.sourceCommit, 40) ||
    !component(value.releaseTag) ||
    value.releaseTag !== `v${value.version}` ||
    typeof value.url !== "string" ||
    value.url.length > 512 ||
    (value.redirectPolicy !== "none" &&
      value.redirectPolicy !== "github-release-asset") ||
    !bounded(value.size, 1, limits.downloadBytes) ||
    !digest(value.sha256, 64) ||
    (value.format !== "raw" && value.format !== "tar.gz") ||
    (value.licence !== "MIT" && value.licence !== "BSD-3-Clause") ||
    !memberPath(value.licencePath) ||
    value.redistribution !== "acquire-only"
  )
    return false;
  const repository = value.repository.split("/");
  if (
    repository.length !== 2 ||
    repository[0] !== value.publisher ||
    !component(repository[1])
  )
    return false;
  const prefix = `https://github.com/${value.repository}/releases/download/${value.releaseTag}/`;
  if (
    !value.url.startsWith(prefix) ||
    !component(value.url.slice(prefix.length))
  )
    return false;
  return inventory(value);
}

const reviewed = [
  {
    schemaVersion: 1,
    id: "gitleaks",
    version: "8.30.1",
    platform: "linux",
    arch: "x64",
    publisher: "gitleaks",
    repository: "gitleaks/gitleaks",
    repositoryId: 119190187,
    sourceCommit: "83d9cd684c87d95d656c1458ef04895a7f1cbd8e",
    releaseTag: "v8.30.1",
    url: "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz",
    redirectPolicy: "github-release-asset",
    size: 8230402,
    sha256: "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb",
    format: "tar.gz",
    archiveEntries: [
      { path: "LICENSE", kind: "file", size: 1069 },
      { path: "README.md", kind: "file", size: 29998 },
      { path: "gitleaks", kind: "file", size: 21958840 },
    ],
    files: [
      {
        path: "gitleaks",
        name: "gitleaks",
        size: 21958840,
        sha256:
          "88f91962aa2f93ac6ab281d553b9e125f5197bbbce38f9f2437f7299c32e5509",
        role: "native-executable",
      },
    ],
    licence: "MIT",
    licencePath: "LICENSE",
    redistribution: "acquire-only",
  },
  {
    schemaVersion: 1,
    id: "shfmt",
    version: "3.12.0",
    platform: "linux",
    arch: "x64",
    publisher: "mvdan",
    repository: "mvdan/sh",
    repositoryId: 49766020,
    sourceCommit: "8202166b7d1e3473a7c65eeac53ddbdb55d5b808",
    releaseTag: "v3.12.0",
    url: "https://github.com/mvdan/sh/releases/download/v3.12.0/shfmt_v3.12.0_linux_amd64",
    redirectPolicy: "github-release-asset",
    size: 2916536,
    sha256: "d9fbb2a9c33d13f47e7618cf362a914d029d02a6df124064fff04fd688a745ea",
    format: "raw",
    archiveEntries: [],
    files: [
      {
        path: "shfmt",
        name: "shfmt",
        size: 2916536,
        sha256:
          "d9fbb2a9c33d13f47e7618cf362a914d029d02a6df124064fff04fd688a745ea",
        role: "native-executable",
      },
    ],
    licence: "BSD-3-Clause",
    licencePath: "LICENSE",
    redistribution: "acquire-only",
  },
] as const satisfies readonly ToolDescriptor[];

const identities = new Set<string>();
for (const entry of reviewed) {
  const key = [entry.id, entry.version, entry.platform, entry.arch].join("/");
  if (!isToolDescriptor(entry) || identities.has(key))
    throw new Error("invalid-platform-catalogue");
  identities.add(key);
}
freezeEvidence(reviewed);
export const toolCatalogue: readonly ToolDescriptor[] = reviewed;

// Only the exact, recursively frozen objects installed by this platform release
// carry eligibility. A serialised or independently constructed copy cannot.
export function isApprovedTool(value: unknown): value is ToolDescriptor {
  return toolCatalogue.some((entry) => entry === value);
}

export function selectTool(
  id: string,
  version: string,
  platform: string,
  arch: string,
): ToolDescriptor | undefined {
  return toolCatalogue.find(
    (entry) =>
      entry.id === id &&
      entry.version === version &&
      entry.platform === platform &&
      entry.arch === arch,
  );
}

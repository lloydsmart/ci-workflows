import { moduleRegistry } from "../modules/registry.ts";

export interface CapabilitySettings {
  readonly requirement?: "required" | "advisory";
  readonly findings?: "error" | "warning";
  readonly exclusions?: readonly string[];
  readonly adoption?: "all" | "changed";
  readonly lineLength?: number;
}

export type CapabilitySettingsMap = Readonly<
  Record<string, CapabilitySettings>
>;

export interface ProjectConfiguration {
  readonly root: string;
  readonly capabilities: CapabilitySettingsMap;
}

export interface DiscoveryHint {
  readonly path: string;
  readonly capability: string;
}

export interface Grant {
  readonly capability: string;
  readonly project: string;
  readonly operation: "project-code" | "network" | "credential";
  readonly target: string;
}

export interface Configuration {
  readonly version: 1;
  readonly defaults: CapabilitySettingsMap;
  readonly projects: readonly ProjectConfiguration[];
  readonly hints: readonly DiscoveryHint[];
  readonly grants: readonly Grant[];
}

export class SchemaError extends Error {}

export const maximumCollectionEntries = 64;

type Fields = Record<string, unknown>;
const capabilityIds = new Set(moduleRegistry.modules.map(({ id }) => id));
const unsafeKeys = new Set(["__proto__", "prototype", "constructor"]);

function fields(value: unknown, allowed?: readonly string[]): Fields {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new SchemaError("invalid-field");
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype)
    throw new SchemaError("invalid-field");
  const keys = Object.keys(value);
  if (keys.length > maximumCollectionEntries) throw new SchemaError("limit");
  if (
    keys.some(
      (key) => unsafeKeys.has(key) || (allowed && !allowed.includes(key)),
    )
  )
    throw new SchemaError("unknown-field");
  return value as Fields;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new SchemaError("invalid-field");
  if (value.length > maximumCollectionEntries) throw new SchemaError("limit");
  return value;
}

function choice<const T extends string>(value: unknown, ...allowed: T[]): T {
  for (const option of allowed) if (value === option) return option;
  throw new SchemaError("invalid-field");
}

function capabilityId(value: unknown): string {
  if (typeof value !== "string" || !capabilityIds.has(value))
    throw new SchemaError("unsupported-capability");
  return value;
}

function pathSelector(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length > 1024 ||
    /[^a-zA-Z0-9._/-]/.test(value) ||
    value
      .split("/")
      .some(
        (part) =>
          !part ||
          part.length > 255 ||
          part === "." ||
          part === ".." ||
          part.toLowerCase() === ".git",
      )
  )
    throw new SchemaError("invalid-selector");
  return value;
}

function projectRoot(value: unknown): string {
  return value === "." ? "" : pathSelector(value);
}

export function withinProject(path: string, root: string): boolean {
  return !root || path === root || path.startsWith(`${root}/`);
}

function orderedUnique<T>(values: T[], key: (item: T) => string): readonly T[] {
  const byKey = new Map<string, T>();
  for (const item of values) {
    const id = key(item);
    if (byKey.has(id)) throw new SchemaError("duplicate");
    byKey.set(id, item);
  }
  return Object.freeze(
    [...byKey]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([, item]) => item),
  );
}

function settings(
  value: unknown,
  id: string,
  root: string,
): CapabilitySettings {
  const allowed = ["requirement", "findings"];
  if (id !== "secrets.scan") allowed.push("exclusions");
  if (id === "python.format" || id === "shell.format") allowed.push("adoption");
  if (id === "python.format") allowed.push("lineLength");
  const input = fields(value, allowed);
  let exclusions: readonly string[] | undefined;
  if (Object.hasOwn(input, "exclusions")) {
    const paths = list(input.exclusions).map(pathSelector);
    if (paths.some((path) => path === root || !withinProject(path, root)))
      throw new SchemaError("invalid-selector");
    exclusions = orderedUnique(paths, (path) => path);
  }
  let lineLength: number | undefined;
  if (Object.hasOwn(input, "lineLength")) {
    const n = input.lineLength;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 40 || n > 200)
      throw new SchemaError("invalid-field");
    lineLength = n;
  }
  return Object.freeze({
    ...(Object.hasOwn(input, "requirement") && {
      requirement: choice(input.requirement, "required", "advisory"),
    }),
    ...(Object.hasOwn(input, "findings") && {
      findings: choice(input.findings, "error", "warning"),
    }),
    ...(exclusions !== undefined && { exclusions }),
    ...(Object.hasOwn(input, "adoption") && {
      adoption: choice(input.adoption, "all", "changed"),
    }),
    ...(lineLength !== undefined && { lineLength }),
  });
}

function capabilitySettingsMap(
  value: unknown,
  project?: string,
): CapabilitySettingsMap {
  const input = fields(value);
  const entries = Object.keys(input)
    .sort()
    .map((key) => {
      const id = capabilityId(key);
      if (project !== undefined && id === "secrets.scan")
        throw new SchemaError("invalid-field");
      return [id, settings(input[id], id, project ?? "")] as const;
    });
  return Object.freeze(Object.fromEntries(entries));
}

function project(value: unknown): ProjectConfiguration {
  const input = fields(value, ["root", "capabilities"]);
  const root = projectRoot(input.root);
  return Object.freeze({
    root,
    capabilities: capabilitySettingsMap(input.capabilities, root),
  });
}

function hint(value: unknown): DiscoveryHint {
  const input = fields(value, ["path", "capability"]);
  const capability = capabilityId(input.capability);
  const path = pathSelector(input.path);
  if (
    capability !== "shell.lint" &&
    capability !== "shell.format" &&
    !(capability === "compose.validate" && /\.ya?ml$/i.test(path))
  )
    throw new SchemaError("invalid-field");
  return Object.freeze({ path, capability });
}

function readGrant(value: unknown, rootSpelling: "." | ""): Grant {
  const input = fields(value, ["capability", "project", "operation", "target"]);
  const capability = capabilityId(input.capability);
  const target = input.target;
  if (
    capability === "secrets.scan" ||
    typeof target !== "string" ||
    target.length > 63 ||
    !/^[a-z]/.test(target) ||
    /[^a-z0-9-]/.test(target)
  )
    throw new SchemaError("invalid-field");
  return Object.freeze({
    capability,
    project: input.project === rootSpelling ? "" : pathSelector(input.project),
    operation: choice(input.operation, "project-code", "network", "credential"),
    target,
  });
}

// Operator intent and grant lookups use canonical internal project identities.
export function validateGrant(value: unknown): Grant {
  return readGrant(value, "");
}

// Receives bounded plain data from the YAML reader. The document cannot carry
// authority, shell commands, native configuration or executable module code.
export function parseConfiguration(value: unknown): Configuration {
  const input = fields(value, [
    "version",
    "defaults",
    "projects",
    "hints",
    "grants",
  ]);
  if (input.version !== 1) throw new SchemaError("unsupported-version");
  function items<T>(
    name: string,
    decode: (value: unknown) => T,
    key: (item: T) => string,
  ) {
    return orderedUnique(
      Object.hasOwn(input, name) ? list(input[name]).map(decode) : [],
      key,
    );
  }
  const projects = items("projects", project, (p) => p.root);
  for (const [index, p] of projects.entries())
    if (
      projects
        .slice(index + 1)
        .some((other) => withinProject(other.root, p.root))
    )
      throw new SchemaError("overlap");
  return Object.freeze({
    version: 1,
    defaults: capabilitySettingsMap(
      Object.hasOwn(input, "defaults") ? input.defaults : {},
    ),
    projects,
    hints: items("hints", hint, (h) => JSON.stringify([h.path, h.capability])),
    grants: items(
      "grants",
      (value) => readGrant(value, "."),
      (g) => JSON.stringify([g.capability, g.project, g.operation, g.target]),
    ),
  });
}

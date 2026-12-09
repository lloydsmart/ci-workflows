import { ancestors, directory, type Discovery } from "../discovery/model.ts";
import type { Dependency, Scope, Source, Target } from "../modules/model.ts";
import { moduleRegistry } from "../modules/registry.ts";
import {
  assertResolvedPolicy,
  assessGrant,
  type EffectivePolicy,
} from "../policy/resolve.ts";
import {
  type Grant,
  maximumCollectionEntries,
  validateGrant,
  withinProject,
} from "../policy/schema.ts";
import {
  type PolicyRun,
  samePolicyRun,
  sameSnapshot,
} from "../policy/trust.ts";
import { objectId } from "../revision.ts";
import { validateSnapshotPath } from "../snapshot.ts";

// An internal platform integration may provide reviewed bindings. The production
// catalogue is empty. Each binding describes one operation in its original
// native context and enumerates the only source paths for which it was reviewed.
export interface ReviewedInvocation {
  readonly id: string;
  readonly capability: string;
  readonly scope: Scope;
  readonly sources: readonly string[];
  readonly contextInputs: readonly string[];
  readonly selection: "whole-target" | "exact-sources";
  readonly toolDigest: string;
  readonly runtimeDigest: string;
  readonly operations: readonly Grant[];
}

const commonConditions = [
  "verified-tool",
  "verified-runtime",
  "read-only-inputs",
  "scope-and-context",
  "network-boundary",
  "credential-boundary",
  "native-configuration",
  "findings-threshold",
] as const;
const conditions = [
  ...commonConditions,
  "data-only",
  "isolated-project-code",
  "read-only-services",
  "line-length",
] as const;
type Condition = (typeof conditions)[number];

// A condition attests the control for this contract and run, e.g. enforcing
// exactly the contract's allowed network targets (offline for an empty set).
// Scope-and-context means the original native working context, with only the
// exact selected files and approved ancillary inputs readable. Project code
// isolation permits only the named operation targets. Native configuration
// includes implicit hooks, rules, suppressions, references and ignore files.
// Threshold and style attestations cover every admissible v1 setting.
// Read-only-services covers the permitted operations at each external resource,
// including effective credential permissions and available service operations.
// Publication, deployment, release and repository writes cannot be granted.
export interface InvocationEvidence {
  readonly platform: string;
  readonly registryVersion: number;
  readonly run: PolicyRun;
  readonly contracts: readonly ReviewedInvocation[];
  readonly conditions: readonly {
    readonly contract: string;
    readonly established: readonly Condition[];
  }[];
}

function invalid(): never {
  throw new Error("Invalid reviewed invocation evidence");
}

function exactFields(value: unknown, names: readonly string[]) {
  if (typeof value !== "object" || !value || Array.isArray(value)) invalid();
  const prototype = Object.getPrototypeOf(value);
  if (
    (prototype !== Object.prototype && prototype !== null) ||
    Object.keys(value).length !== names.length ||
    !names.every((name) => Object.hasOwn(value, name))
  )
    invalid();
}

function boundedList<T>(values: readonly T[]): readonly T[] {
  if (
    !Array.isArray(values) ||
    values.length > maximumCollectionEntries ||
    Object.keys(values).length !== values.length
  )
    invalid();
  return values;
}

function sortedUnique<T>(values: readonly T[], key: (value: T) => string) {
  const map = new Map<string, T>();
  for (const value of values) {
    const id = key(value);
    if (map.has(id)) invalid();
    map.set(id, value);
  }
  return Object.freeze([...map.keys()].sort().map((id) => map.get(id) as T));
}

function resourcePath(path: string) {
  if (typeof path !== "string" || path.length > 1024) invalid();
  validateSnapshotPath(path);
  return path;
}

function validDigest(value: string) {
  return (
    typeof value === "string" &&
    value.length === 64 &&
    !/[^0-9a-f]/u.test(value)
  );
}

const modules = new Map(
  moduleRegistry.modules.map((module) => [module.id, module]),
);
function review(contract: ReviewedInvocation): ReviewedInvocation {
  exactFields(contract, [
    "id",
    "capability",
    "scope",
    "sources",
    "contextInputs",
    "selection",
    "toolDigest",
    "runtimeDigest",
    "operations",
  ]);
  const { id, capability, scope, selection, toolDigest, runtimeDigest } =
    contract;
  if (
    typeof id !== "string" ||
    id.length > 63 ||
    !/^[a-z]/u.test(id) ||
    /[^a-z0-9-]/u.test(id) ||
    !modules.has(capability) ||
    capability === "secrets.scan" ||
    (selection !== "whole-target" && selection !== "exact-sources") ||
    !validDigest(toolDigest) ||
    !validDigest(runtimeDigest)
  )
    invalid();
  exactFields(scope, ["kind", "path"]);
  if (
    scope.kind !== "project" &&
    scope.kind !== "workspace" &&
    scope.kind !== "file"
  )
    invalid();
  if (scope.kind === "file" || scope.path !== "") resourcePath(scope.path);
  const sources = sortedUnique(
    boundedList(contract.sources).map(resourcePath),
    (path) => path,
  );
  if (
    !sources.length ||
    !sources.every((path) =>
      scope.kind === "file"
        ? path === scope.path
        : withinProject(directory(path), scope.path),
    )
  )
    invalid();
  const contextInputs = sortedUnique(
    boundedList(contract.contextInputs).map(resourcePath),
    (path) => path,
  );
  if (contextInputs.some((path) => sources.includes(path))) invalid();
  const operations = sortedUnique(
    boundedList(contract.operations).map(validateGrant),
    (g) => JSON.stringify([g.capability, g.project, g.operation, g.target]),
  );
  if (
    operations.some(
      (g) =>
        g.capability !== capability || g.project !== operations[0]?.project,
    ) ||
    (capability === "compose.validate" && operations.length)
  )
    invalid();
  return Object.freeze({
    id,
    capability,
    scope: Object.freeze({ ...scope }),
    sources,
    contextInputs,
    selection,
    toolDigest,
    runtimeDigest,
    operations,
  });
}

function ownsSource(grant: Grant, target: Target, source: Source): boolean {
  if (
    source.ownership.kind !== "associated" ||
    (target.scope.kind !== "file" &&
      (target.scope.kind !== "project" ||
        target.scope.path !== grant.project)) ||
    !withinProject(directory(source.path), grant.project)
  )
    return false;
  const owners = source.ownership.associations;
  return owners.length === 1 && owners[0]?.project.root === grant.project;
}

// Manifest and native inputs are associated with a module and a component-boundary
// root in the registry. An orchestration change or uncertain ownership can widen
// impact without granting the invocation read access to the triggering file.
function contextMatcher(
  discovery: Discovery,
  dependencies: readonly Dependency[],
) {
  const regular = new Set(
    discovery.files.filter((f) => f.type === "file").map((f) => f.path),
  );
  const roots = new Map<string | null, Map<string, Set<string>>>();
  for (const dependency of dependencies) {
    if (dependency.kind === "orchestration" || dependency.kind === "boundary")
      continue;
    const module =
      roots.get(dependency.module) ?? new Map<string, Set<string>>();
    const paths = module.get(dependency.root) ?? new Set<string>();
    paths.add(dependency.path);
    module.set(dependency.root, paths);
    roots.set(dependency.module, module);
  }
  return (contract: ReviewedInvocation, paths: readonly string[]) => {
    if (paths.some((path) => !regular.has(path))) return false;
    const selected = new Set(paths);
    const allowed = new Set(contract.contextInputs);
    const observed = new Set<string>();
    const visited = new Set<Set<string>>();
    for (const source of paths) {
      for (const root of ancestors(source)) {
        for (const module of [contract.capability, null]) {
          const inputs = roots.get(module)?.get(root);
          if (!inputs || visited.has(inputs)) continue;
          visited.add(inputs);
          for (const path of inputs) {
            if (selected.has(path)) continue;
            if (!allowed.has(path) || !regular.has(path)) return false;
            observed.add(path);
          }
        }
      }
    }
    return observed.size === allowed.size;
  };
}

type Reason =
  | Condition
  | "no-reviewed-invocation"
  | "context-inputs"
  | "unresolved-coverage"
  | "partition-unsupported"
  | "project-boundary"
  | "missing-standing-grant"
  | "missing-operator-opt-in";

export function prepareInvocations(
  policy: EffectivePolicy,
  platform: string,
  supplied?: InvocationEvidence,
) {
  assertResolvedPolicy(policy);
  if (!objectId(platform) || policy.registryVersion !== moduleRegistry.version)
    invalid();
  if (supplied !== undefined) {
    exactFields(supplied, [
      "platform",
      "registryVersion",
      "run",
      "contracts",
      "conditions",
    ]);
    if (
      supplied.platform !== platform ||
      supplied.registryVersion !== moduleRegistry.version ||
      !samePolicyRun(supplied.run, policy.run)
    )
      invalid();
  }
  const contracts = sortedUnique(
    boundedList(supplied ? supplied.contracts : []).map(review),
    (c) => c.id,
  );
  const byId = new Map(contracts.map((contract) => [contract.id, contract]));
  const bindings = new Map<string, Map<string, string>>();
  for (const { id, capability, scope, sources } of contracts) {
    const target = JSON.stringify([capability, scope.kind, scope.path]);
    const paths = bindings.get(target) ?? new Map<string, string>();
    for (const path of sources) {
      if (paths.has(path)) invalid();
      paths.set(path, id);
    }
    bindings.set(target, paths);
  }
  const observations = sortedUnique(
    boundedList(supplied ? supplied.conditions : []).map((entry) => {
      exactFields(entry, ["contract", "established"]);
      if (!byId.has(entry.contract)) invalid();
      const established = sortedUnique(
        boundedList(entry.established),
        (condition) => {
          if (!conditions.includes(condition)) invalid();
          return condition;
        },
      );
      return Object.freeze({ contract: entry.contract, established });
    }),
    (entry) => entry.contract,
  );
  const established = new Map(
    observations.map((entry) => [entry.contract, new Set(entry.established)]),
  );
  const evidence: InvocationEvidence = Object.freeze({
    run: policy.run,
    registryVersion: moduleRegistry.version,
    platform,
    contracts,
    conditions: observations,
  });
  function authorityKey(target: Target, source: Source): string | null {
    const id = bindings.get(target.id)?.get(source.path);
    if (id === undefined) return null;
    const request = byId.get(id)?.operations[0];
    // Split a reviewed scope at evidenced ownership boundaries as well as at
    // contract boundaries. Keep the contract identity on the denied partition.
    return request && !ownsSource(request, target, source)
      ? `${id}:boundary`
      : id;
  }
  function bindContext(
    discovery: Discovery,
    dependencies: readonly Dependency[],
  ) {
    if (!sameSnapshot(discovery.identity, policy.run.candidate)) invalid();
    const matchesContext = contracts.length
      ? contextMatcher(discovery, dependencies)
      : undefined;
    const indexed = new WeakMap<Target, ReadonlyMap<string, Source>>();
    return function assess(
      target: Target,
      paths: readonly string[],
      key: string | null,
      settings: { readonly lineLength: number | null },
      unresolved = false,
    ) {
      const declaration = modules.get(target.module)?.requirements;
      if (
        !declaration ||
        target.unconditional ||
        target.id !==
          JSON.stringify([
            target.module,
            target.scope.kind,
            target.scope.path,
          ]) ||
        !paths.length ||
        paths.length > target.sources.length ||
        new Set(paths).size !== paths.length
      )
        invalid();
      let sources = indexed.get(target);
      if (!sources) {
        sources = new Map(target.sources.map((s) => [s.path, s]));
        if (sources.size !== target.sources.length) invalid();
        indexed.set(target, sources);
      }
      const partition = paths.map((path) => {
        const source = sources.get(path);
        if (!source || authorityKey(target, source) !== key) invalid();
        return source;
      });
      const contract =
        key === null ? undefined : byId.get(key.replace(/:boundary$/, ""));
      if (!contract) {
        return {
          contract: null,
          declaration,
          grants: [],
          authority: "unassessed",
          readiness: "unavailable",
          reasons: ["no-reviewed-invocation"],
        } as const;
      }
      const reasons = new Set<Reason>();
      const grants = contract.operations.map((request) => {
        const { standing, operator } = assessGrant(policy, request);
        const projectMatches = partition.every((source) =>
          ownsSource(request, target, source),
        );
        if (!projectMatches) reasons.add("project-boundary");
        if (!standing) reasons.add("missing-standing-grant");
        if (operator === "missing") reasons.add("missing-operator-opt-in");
        return { request, standing, operator, projectMatches };
      });
      const authorised = reasons.size === 0;
      const required: Condition[] = [
        ...commonConditions,
        contract.operations.some((g) => g.operation === "project-code")
          ? "isolated-project-code"
          : "data-only",
      ];
      if (!matchesContext?.(contract, paths)) reasons.add("context-inputs");
      if (contract.operations.some((g) => g.operation !== "project-code"))
        required.push("read-only-services");
      if (unresolved) reasons.add("unresolved-coverage");
      if (settings.lineLength !== null) required.push("line-length");
      const controls = established.get(contract.id);
      for (const condition of required)
        if (!controls?.has(condition)) reasons.add(condition);
      if (
        contract.selection === "whole-target" &&
        (paths.length !== target.sources.length ||
          paths.length !== contract.sources.length)
      )
        reasons.add("partition-unsupported");
      return {
        contract: contract.id,
        declaration,
        grants,
        authority: authorised ? "authorised" : "not-authorised",
        readiness: !authorised
          ? "not-authorised"
          : reasons.size
            ? "unavailable"
            : "ready",
        reasons: [...reasons],
      } as const;
    };
  }
  return { evidence, contracts, authorityKey, bindContext };
}

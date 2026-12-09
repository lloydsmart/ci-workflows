import { ancestors, directory } from "../discovery/model.ts";
import type { Gap, Scope, Source, Target } from "../modules/model.ts";
import { observePolicyCoverage } from "../policy/coverage.ts";
import { configurationPath } from "../policy/load.ts";
import {
  type EffectiveCapability,
  type EffectivePolicy,
  type EffectiveScope,
  policyScopeForDirectory,
} from "../policy/resolve.ts";
import { withinProject } from "../policy/schema.ts";
import { sameSnapshot } from "../policy/trust.ts";
import type { SnapshotIdentity } from "../snapshot.ts";

interface ScopeInputs {
  readonly targets: readonly {
    readonly target: Target;
    readonly status: "affected" | "unaffected";
  }[];
  readonly changedPaths: readonly string[] | null;
  readonly unresolved: readonly {
    readonly identity: SnapshotIdentity;
    readonly gaps: readonly Gap[];
  }[];
}

type InvocationSettings = {
  readonly [K in
    | "requirement"
    | "findings"
    | "adoption"
    | "lineLength"]: EffectiveCapability[K]["value"];
};

export interface ScopePartition {
  readonly targetId: string;
  readonly capability: string;
  readonly scope: Scope;
  readonly sources: readonly string[];
  readonly wholeTarget: boolean;
  readonly settings: InvocationSettings;
  readonly authorityKey: string | null;
  // A declared requirement still needs an enforceable capability even when
  // the comparison excuses execution for this partition.
  readonly requiresSupport: boolean;
  readonly disposition:
    | "selected"
    | "excluded"
    | "unaffected"
    | "adoption-unchanged"
    | "adoption-unavailable";
  readonly unresolved: boolean;
  // The full evidence, including all other witnesses, stays in the plan.
  readonly witness: Gap | null;
}

function sourceDisposition(
  path: string,
  policy: EffectiveCapability,
  status: "affected" | "unaffected",
  changed: ReadonlySet<string> | null,
): ScopePartition["disposition"] {
  if (policy.exclusions.value.includes(path)) return "excluded";
  if (policy.adoption.value === "changed") {
    if (changed === null) return "adoption-unavailable";
    if (!changed.has(path)) return "adoption-unchanged";
  }
  return status === "affected" ? "selected" : "unaffected";
}

// Index the candidate's unresolved relationships once. A historical gap can
// widen impact. Only candidate evidence can prevent a candidate invocation
// from establishing its own source, interpreter or dependency boundary.
function coverageBoundaries(gaps: readonly Gap[]) {
  const exact = new Map<string, Gap>();
  const dependencies = new Map<string, Gap>();
  const scripts = new Map<string, Gap>();
  const projects = new Map<string, Gap>();
  const key = (module: string, path: string) => JSON.stringify([module, path]);
  for (const gap of gaps) {
    if (gap.module !== null) {
      if (
        gap.code === "unresolved-references" ||
        gap.code === "unresolved-dependency-owner"
      ) {
        dependencies.set(key(gap.module, gap.root ?? ""), gap);
      } else if (gap.code !== "input-without-target") {
        exact.set(key(gap.module, gap.path), gap);
      }
    } else if (gap.detector === "script-header") {
      scripts.set(gap.path, gap);
    } else if (
      gap.detector === "manifest" ||
      gap.code === "incomplete-workspace-membership"
    ) {
      projects.set(gap.root ?? directory(gap.path), gap);
    }
  }
  return (target: Target, source: Source) => {
    const path = source.path;
    const direct = exact.get(key(target.module, path));
    if (direct) return direct;
    if (
      target.module.startsWith("shell.") ||
      target.module.startsWith("python.")
    ) {
      const script = scripts.get(path);
      if (script) return script;
    }
    const projectContext =
      target.scope.kind !== "file" || source.ownership.kind !== "standalone";
    if (!dependencies.size && (!projects.size || !projectContext)) return null;
    for (const root of ancestors(path)) {
      const dependency = dependencies.get(key(target.module, root));
      if (dependency) return dependency;
      if (projectContext) {
        const project = projects.get(root);
        if (project) return project;
      }
    }
    return null;
  };
}

function gapDisposition(gap: Gap) {
  if (gap.code === "unknown-input") return "unknown-input";
  if (gap.code === "unsupported-capability") return "unsupported";
  return "unresolved";
}

// Registry v1 discovers shell and Python from script headers. A failed header
// read can leave either language unidentified. A shell directive or dialect
// issue is specific to shell. A generic YAML document can have Compose use at
// an unconventional path; Actions discovery instead requires fixed locations.
function possibleSourceCapabilities(gap: Gap): readonly string[] {
  if (gap.detector === "script-header") {
    if (
      gap.code === "unsupported-directive" ||
      gap.code === "ambiguous-dialect"
    )
      return ["shell.lint", "shell.format"];
    return ["python.lint", "python.format", "shell.lint", "shell.format"];
  }
  if (gap.code === "unresolved-yaml-purpose" && gap.path !== configurationPath)
    return ["compose.validate"];
  return [];
}

export function resolveScopes(
  policy: EffectivePolicy,
  impact: ScopeInputs,
  authorityKey: (target: Target, source: Source) => string | null,
) {
  const observed = observePolicyCoverage(policy, impact.targets);
  const requirements = observed.requirements.map((r) => ({
    ...r,
    blocking: !r.included,
  }));
  const declarations = Map.groupBy(requirements, (r) => r.capability);
  function explicitlyRequired(capability: string, dir: string) {
    return (
      declarations
        .get(capability)
        ?.some(
          (r) => r.source.root === null || withinProject(dir, r.source.root),
        ) === true
    );
  }
  const hints = observed.hints.map((hint) => ({
    ...hint,
    blocking:
      hint.evidence === "requires-discovery-review" &&
      explicitlyRequired(hint.value.capability, directory(hint.value.path)),
  }));
  const changed =
    impact.changedPaths === null ? null : new Set(impact.changedPaths);
  const candidate = impact.unresolved.find((group) =>
    sameSnapshot(group.identity, policy.run.candidate),
  );
  const coverageGap = coverageBoundaries(candidate?.gaps ?? []);
  const directories = new Map<string, EffectiveScope>();
  function effectiveAt(dir: string, capability: string) {
    let row = directories.get(dir);
    if (!row) {
      row = policyScopeForDirectory(policy, dir);
      directories.set(dir, row);
    }
    const effective = row.capabilities.find((c) => c.capability === capability);
    if (!effective) throw new Error("Missing capability policy for target");
    return effective;
  }
  const observedSources = new Map<string, Set<string>>();
  const partitions: ScopePartition[] = [];
  for (const { target, status } of impact.targets) {
    if (target.unconditional) continue;
    let supported = observedSources.get(target.module);
    if (!supported && declarations.has(target.module)) {
      supported = new Set<string>();
      observedSources.set(target.module, supported);
    }
    const groups = new Map<
      string,
      Omit<ScopePartition, "wholeTarget" | "sources"> & { sources: string[] }
    >();
    for (const source of target.sources) {
      const dir = directory(source.path);
      supported?.add(source.path);
      const effective = effectiveAt(dir, target.module);
      const settings = {
        requirement: effective.requirement.value,
        findings: effective.findings.value,
        adoption: effective.adoption.value,
        lineLength: effective.lineLength.value,
      };
      const disposition = sourceDisposition(
        source.path,
        effective,
        status,
        changed,
      );
      const binding = authorityKey(target, source);
      const witness = coverageGap(target, source);
      const requiresSupport =
        (disposition === "unaffected" ||
          disposition === "adoption-unchanged") &&
        settings.requirement === "required" &&
        explicitlyRequired(target.module, dir);
      // An identical effective invocation can cover multiple policy rows.
      // The original rows still identify exclusions and each field's origin.
      const groupKey = JSON.stringify([
        settings,
        disposition,
        binding,
        !!witness,
        requiresSupport,
      ]);
      let group = groups.get(groupKey);
      if (!group) {
        group = {
          targetId: target.id,
          capability: target.module,
          scope: target.scope,
          sources: [],
          settings,
          disposition,
          authorityKey: binding,
          requiresSupport,
          unresolved: !!witness,
          witness,
        };
        groups.set(groupKey, group);
      }
      group.sources.push(source.path);
    }
    for (const group of groups.values()) {
      partitions.push({
        ...group,
        wholeTarget: group.sources.length === target.sources.length,
      });
    }
  }
  function unresolvedRequiredSources(gap: Gap) {
    const dir = directory(gap.path);
    return possibleSourceCapabilities(gap).filter((capability) => {
      if (
        !explicitlyRequired(capability, dir) ||
        observedSources.get(capability)?.has(gap.path)
      )
        return false;
      const effective = effectiveAt(dir, capability);
      // Adoption limits execution. A plausible, non-excluded candidate still
      // needs applicability evidence for an explicit coverage declaration.
      return (
        effective.requirement.value === "required" &&
        !effective.exclusions.value.includes(gap.path)
      );
    });
  }
  const gaps = impact.unresolved.map((group) => ({
    identity: group.identity,
    observations: group.gaps.map((evidence) => ({
      evidence,
      disposition: gapDisposition(evidence),
      blockingFor:
        group === candidate ? unresolvedRequiredSources(evidence) : [],
    })),
  }));
  return { partitions, requirements, hints, gaps };
}

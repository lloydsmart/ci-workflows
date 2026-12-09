import { directory } from "../discovery/model.ts";
import type { ImpactAssessment } from "../impact.ts";
import {
  type EffectivePolicy,
  type EffectiveScope,
  policyScopeForDirectory,
} from "./resolve.ts";
import { withinProject } from "./schema.ts";
import { sameSnapshot } from "./trust.ts";

function compatibleComparison(
  event: EffectivePolicy["run"]["event"],
  impact: ImpactAssessment,
) {
  if (impact.comparisonMode === "full") return impact.comparisons.length === 0;
  if (event === "schedule" || event === "workflow_dispatch") return false;
  if (impact.comparisonMode === "fallback")
    return impact.comparisons.length === 0;
  const purposes = impact.comparisons.map((c) => c.purpose).join(",");
  switch (event) {
    case "pull_request":
      return purposes === "proposal,from-base,from-head";
    case "merge_group":
      return purposes === "group";
    case "push":
      return purposes === "previous";
    default:
      return false;
  }
}

// This joins internal evidence. A target observed in a scope establishes
// applicability evidence only; it does not satisfy a validation requirement.
export function policyCoverage(
  policy: EffectivePolicy,
  impact: ImpactAssessment,
) {
  if (
    policy.registryVersion !== impact.registryVersion ||
    !sameSnapshot(policy.run.candidate, {
      kind: "committed",
      revision: impact.tested,
    }) ||
    !compatibleComparison(policy.run.event, impact)
  )
    throw new Error("Policy and impact identify different inputs");

  const requiredScopes = new Map<string, Map<string | null, boolean>>();
  for (const { capability, source } of policy.requirements) {
    const roots =
      requiredScopes.get(capability) ?? new Map<string | null, boolean>();
    roots.set(source.root, false);
    requiredScopes.set(capability, roots);
  }
  const observedHints = new Map<string, Map<string, boolean>>();
  for (const { value } of policy.hints) {
    const paths =
      observedHints.get(value.capability) ?? new Map<string, boolean>();
    paths.set(value.path, false);
    observedHints.set(value.capability, paths);
  }
  const scopesByDirectory = new Map<string, EffectiveScope>();
  for (const { target } of impact.targets) {
    const roots = requiredScopes.get(target.module);
    const paths = observedHints.get(target.module);
    if (!roots && !paths) continue;
    if (target.unconditional && roots?.has(null)) roots.set(null, true);
    for (const { path } of target.sources) {
      if (paths?.has(path)) paths.set(path, true);
      if (!roots) continue;
      const dir = directory(path);
      let scope = scopesByDirectory.get(dir);
      if (!scope) {
        scope = policyScopeForDirectory(policy, dir);
        scopesByDirectory.set(dir, scope);
      }
      if (
        scope.capabilities.find((c) => c.capability === target.module)
          ?.requirement.value !== "required"
      )
        continue;
      for (const root of roots.keys())
        if (root === null || withinProject(dir, root)) roots.set(root, true);
    }
  }
  return {
    policy,
    impact,
    requirements: policy.requirements.map((declaration) => ({
      ...declaration,
      evidence: requiredScopes
        .get(declaration.capability)
        ?.get(declaration.source.root)
        ? ("candidate-target-present" as const)
        : ("no-candidate-target" as const),
    })),
    hints: policy.hints.map((hint) => ({
      ...hint,
      evidence: observedHints.get(hint.value.capability)?.get(hint.value.path)
        ? ("observed-source" as const)
        : ("requires-discovery-review" as const),
    })),
  };
}

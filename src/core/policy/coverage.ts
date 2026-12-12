import { directory } from "../discovery/model.ts";
import type { ImpactAssessment } from "../impact.ts";
import type { Target } from "../modules/model.ts";
import {
  type EffectivePolicy,
  type EffectiveScope,
  policyScopeForDirectory,
} from "./resolve.ts";
import { withinProject } from "./schema.ts";
import { sameSnapshot } from "./trust.ts";

export function compatibleComparison(
  event: EffectivePolicy["run"]["event"],
  impact: ImpactAssessment,
) {
  if (impact.comparisonMode === "full") return impact.comparisons.length === 0;
  if (
    event === "pre-push" ||
    event === "schedule" ||
    event === "workflow_dispatch"
  )
    return false;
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
  return { policy, impact, ...observePolicyCoverage(policy, impact.targets) };
}

// A matching but completely excluded target remains visible as discovery
// evidence. It cannot discharge a separate explicit coverage requirement.
export function observePolicyCoverage(
  policy: EffectivePolicy,
  targets: readonly { readonly target: Target }[],
) {
  interface Match {
    observed: boolean;
    required: boolean;
    included: boolean;
  }
  const requiredScopes = new Map<string, Map<string | null, Match>>();
  for (const { capability, source } of policy.requirements) {
    const roots =
      requiredScopes.get(capability) ?? new Map<string | null, Match>();
    roots.set(source.root, {
      observed: false,
      required: false,
      included: false,
    });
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
  for (const { target } of targets) {
    const roots = requiredScopes.get(target.module);
    const paths = observedHints.get(target.module);
    if (!roots && !paths) continue;
    if (target.unconditional && roots?.has(null))
      roots.set(null, { observed: true, required: true, included: true });
    for (const { path } of target.sources) {
      if (paths?.has(path)) paths.set(path, true);
      if (!roots) continue;
      const dir = directory(path);
      let scope = scopesByDirectory.get(dir);
      if (!scope) {
        scope = policyScopeForDirectory(policy, dir);
        scopesByDirectory.set(dir, scope);
      }
      const settings = scope.capabilities.find(
        (c) => c.capability === target.module,
      );
      if (!settings) throw new Error("Missing capability policy for target");
      const required = settings.requirement.value === "required";
      const included = required && !settings.exclusions.value.includes(path);
      for (const [root, match] of roots) {
        if (root !== null && !withinProject(dir, root)) continue;
        match.observed = true;
        match.required ||= required;
        match.included ||= included;
      }
    }
  }
  return {
    requirements: policy.requirements.map((declaration) => {
      const match = requiredScopes
        .get(declaration.capability)
        ?.get(declaration.source.root);
      return {
        ...declaration,
        evidence: match?.required
          ? ("candidate-target-present" as const)
          : match?.observed
            ? ("advisory-targets-only" as const)
            : ("no-candidate-target" as const),
        included: match?.included === true,
      };
    }),
    hints: policy.hints.map((hint) => ({
      ...hint,
      evidence: observedHints.get(hint.value.capability)?.get(hint.value.path)
        ? ("observed-source" as const)
        : ("requires-discovery-review" as const),
    })),
  };
}

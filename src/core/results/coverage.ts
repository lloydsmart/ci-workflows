import type { ValidationPlan } from "../planning/index.ts";

type Coverage = ValidationPlan["coverage"];
type Support = Coverage["unavailableSupport"][number];
type Gap = Coverage["gaps"][number]["observations"][number];
type Omission = Exclude<
  ValidationPlan["partitions"][number]["disposition"],
  "selected"
>;

// Ordinals refer to the verified plan named by the aggregate. They preserve
// the exact source lists, policy origins and snapshot identities without
// copying candidate-controlled filenames into a diagnostic or rendered text.
export type CoverageOutcome = {
  readonly blocking: boolean;
  readonly capability: string | null;
} & (
  | {
      readonly kind: "omission";
      readonly partition: number;
      readonly disposition: Omission;
      readonly outcome:
        | Exclude<Omission, "adoption-unavailable">
        | "unavailable";
      readonly requirement: "advisory" | "required";
    }
  | {
      readonly kind: "unavailable-support";
      readonly support: number;
      readonly partition: number;
      readonly outcome: "not-authorised" | "unavailable";
      readonly reasons: Support["invocation"]["reasons"];
    }
  | {
      readonly kind: "requirement";
      readonly declaration: number;
      readonly outcome: "included" | "unavailable";
      readonly reason:
        | Coverage["requirements"][number]["evidence"]
        | "all-required-sources-excluded";
    }
  | {
      readonly kind: "hint";
      readonly hint: number;
      readonly outcome: "observed" | "unresolved";
      readonly reason: Coverage["hints"][number]["evidence"];
    }
  | {
      readonly kind: "observation";
      readonly group: number;
      readonly observation: number;
      readonly outcome: Gap["disposition"];
      readonly reason: Gap["evidence"]["code"];
    }
);

// The caller has verified the planning receipt, identities and relationships.
// Selected partitions (including denied and unavailable tasks) have task rows.
export function reconcileCoverage(
  plan: ValidationPlan,
): readonly CoverageOutcome[] {
  const rows: CoverageOutcome[] = [];
  for (const [partition, scope] of plan.partitions.entries()) {
    const { disposition, capability, settings } = scope;
    if (disposition === "selected") continue;
    const unavailable = disposition === "adoption-unavailable";
    rows.push({
      kind: "omission",
      partition,
      capability,
      disposition,
      requirement: settings.requirement,
      outcome: unavailable ? "unavailable" : disposition,
      blocking: unavailable && settings.requirement === "required",
    });
  }
  for (const [support, item] of plan.coverage.unavailableSupport.entries()) {
    const scope = plan.partitions[item.partition];
    const outcome = item.invocation.readiness;
    if (!scope?.requiresSupport || outcome === "ready")
      throw new Error("Invalid coverage support reference");
    rows.push({
      kind: "unavailable-support",
      support,
      partition: item.partition,
      capability: scope.capability,
      outcome,
      reasons: item.invocation.reasons,
      blocking: true,
    });
  }
  for (const [declaration, item] of plan.coverage.requirements.entries()) {
    rows.push({
      kind: "requirement",
      declaration,
      capability: item.capability,
      outcome: item.included ? "included" : "unavailable",
      reason:
        !item.included && item.evidence === "candidate-target-present"
          ? "all-required-sources-excluded"
          : item.evidence,
      blocking: item.blocking,
    });
  }
  for (const [hint, item] of plan.coverage.hints.entries()) {
    rows.push({
      kind: "hint",
      hint,
      capability: item.value.capability,
      outcome: item.evidence === "observed-source" ? "observed" : "unresolved",
      reason: item.evidence,
      blocking: item.blocking,
    });
  }
  for (const [group, gaps] of plan.coverage.gaps.entries()) {
    for (const [observation, item] of gaps.observations.entries()) {
      const record = {
        kind: "observation",
        group,
        observation,
        outcome: item.disposition,
        reason: item.evidence.code,
      } as const;
      if (item.blockingFor.length === 0) {
        rows.push({
          ...record,
          capability: item.evidence.module,
          blocking: false,
        });
      } else {
        for (const capability of item.blockingFor)
          rows.push({ ...record, capability, blocking: true });
      }
    }
  }
  return rows;
}

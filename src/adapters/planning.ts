import {
  buildValidationPlan,
  identifyPlanningRequest,
  planningFailure,
  scannerExpectation,
} from "../core/planning/index.ts";
import type {
  PlanningContext,
  PlanningImpactInput,
} from "../core/planning/impact.ts";
import type { ConfigurationInput } from "../core/policy/load.ts";
import type { LocalOperatorOptIn } from "../core/policy/resolve.ts";
import {
  checkProvenance,
  type PolicyRun,
  sameSnapshot,
} from "../core/policy/trust.ts";
import type { RevisionSelection } from "../core/revision.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";
import { discoverSnapshot } from "./discovery.ts";
import type { GitRepository } from "./git.ts";
import { acquireImpactDiscovery } from "./impact.ts";
import { planDigest } from "./plan-digest.ts";
import { loadConfiguration } from "./policy.ts";

interface PlanningRequest {
  readonly run: PolicyRun;
  readonly platform: string;
  readonly provenance: unknown;
  readonly operator?: LocalOperatorOptIn;
}

type PlanningSource =
  | { readonly kind: "local"; readonly snapshot: RepositorySnapshot }
  | {
      readonly kind: "hosted";
      readonly selection: RevisionSelection;
      readonly baselines?: readonly PlanningContext[];
    };

// Internal acquisition boundary. The caller selects the checkout, invocation,
// local capture or hosted ranges, immutable platform and authority channel.
// Reuse a candidate or history capture when it also identifies the policy pin.
export async function planRepositoryValidation(
  reader: Pick<GitRepository, "snapshot">,
  request: PlanningRequest,
  source: PlanningSource,
) {
  let scanner = scannerExpectation(null, planDigest);
  let phase: "invalid-identity" | "policy-provenance" | "input-acquisition" =
    "invalid-identity";
  try {
    const binding = identifyPlanningRequest(request.run, request.platform);
    scanner = scannerExpectation(binding, planDigest);
    phase = "policy-provenance";
    const provenance = checkProvenance(binding.run, request.provenance);
    const pin = { kind: "committed", revision: provenance.revision } as const;
    phase = "input-acquisition";
    let candidate: ConfigurationInput | undefined;
    let trusted: ConfigurationInput | undefined;
    let impact: PlanningImpactInput;
    if (source.kind === "local") {
      if (
        Object.keys(source).length !== 2 ||
        !Object.hasOwn(source, "snapshot") ||
        source.snapshot.identity.kind === "committed" ||
        !sameSnapshot(source.snapshot.identity, binding.run.candidate)
      )
        throw new Error("Unexpected local snapshot");
      candidate = loadConfiguration(source.snapshot);
      impact = { kind: "local", discovery: discoverSnapshot(source.snapshot) };
    } else {
      const selection = source.selection;
      if (
        source.kind !== "hosted" ||
        !Object.hasOwn(source, "selection") ||
        Object.keys(source).some(
          (key) => !["kind", "selection", "baselines"].includes(key),
        ) ||
        selection.kind === "invalid-revision" ||
        !sameSnapshot(
          { kind: "committed", revision: selection.tested },
          binding.run.candidate,
        )
      )
        throw new Error("Unexpected revision selection");
      const discoveries = await acquireImpactDiscovery(
        reader,
        selection,
        {},
        (snapshot) => {
          if (sameSnapshot(snapshot.identity, binding.run.candidate))
            candidate = loadConfiguration(snapshot);
          if (sameSnapshot(snapshot.identity, pin))
            trusted = sameSnapshot(pin, binding.run.candidate)
              ? candidate
              : loadConfiguration(snapshot);
        },
      );
      impact = {
        kind: "hosted",
        selection,
        ...discoveries,
        ...(source.baselines && { baselines: source.baselines }),
      };
    }
    if (!candidate) throw new Error("Missing candidate capture");
    trusted ??= loadConfiguration(await reader.snapshot(pin));
    return buildValidationPlan(
      binding.run,
      binding.implementation.commit,
      {
        provenance,
        candidate,
        trusted,
        impact,
        ...(request.operator && { operator: request.operator }),
      },
      planDigest,
    );
  } catch {
    return planningFailure(scanner, phase);
  }
}

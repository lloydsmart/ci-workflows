import { isMainThread } from "node:worker_threads";
import { freezeEvidence } from "../core/immutable.ts";
import {
  isApprovedTool,
  type ToolDescriptor,
} from "../core/provisioning/catalogue.ts";
import type { ProvisioningEvidence } from "../core/provisioning/evidence.ts";
import { provisioningLimits } from "../core/provisioning/limits.ts";
import { planDigest } from "./plan-digest.ts";
import {
  acquireToolArtefact,
  type AcquisitionFailure,
  type AcquisitionResult,
} from "./tool-acquisition.ts";
import {
  verifyToolArtefact,
  type ArtefactFailure,
  type VerifiedFile,
} from "./tool-artefact.ts";
import type { CacheRead, ToolCache } from "./tool-cache.ts";

type AcquisitionPolicy = "cache-only" | "allow-upstream";
type CacheDisposition = "verified-hit" | "stored" | "occupied" | "rejected";
type Failure =
  | AcquisitionFailure
  | ArtefactFailure
  | "cache-miss"
  | "cache-incompatible"
  | "cache-unsafe"
  | "cache-unavailable"
  | "invalid-request"
  | "capacity";
export type ProvisioningResult =
  | { readonly status: "unavailable"; readonly code: Failure }
  | {
      readonly status: "provisioned";
      readonly cache: CacheDisposition;
      readonly evidence: ProvisioningEvidence;
      readonly payload: PrivateToolFiles;
    };

class PrivateToolFiles {
  #files: readonly VerifiedFile[] | undefined;
  constructor(files: readonly VerifiedFile[]) {
    this.#files = files;
  }

  // One ownership transfer to a trusted backend. No executable path, temp
  // installation or buffer appears in ordinary inspection or serialisation.
  takeFiles() {
    const files = this.#files;
    this.#files = undefined;
    return files;
  }
}

function unavailable(code: Failure): ProvisioningResult {
  return { status: "unavailable", code };
}

const selections = new WeakMap<object, ToolDescriptor>();
export function provisionedFor(
  result: ProvisioningResult,
  descriptor: ToolDescriptor,
) {
  return selections.get(result) === descriptor;
}

function handOff(
  descriptor: ToolDescriptor,
  cacheKey: string,
  cache: CacheDisposition,
  verified: readonly VerifiedFile[],
): ProvisioningResult {
  const files = verified.map((file) => ({
    name: file.path,
    size: file.bytes.length,
    sha256: file.sha256,
    role: "native-executable" as const,
    native: file.native,
  }));
  const toolDigest = planDigest([
    "provisioned-tool-v1",
    descriptor.id,
    descriptor.version,
    descriptor.platform,
    descriptor.arch,
    files.map(({ name, role, size, sha256 }) => [name, role, size, sha256]),
  ]);
  const evidence: ProvisioningEvidence = {
    version: 1,
    tool: descriptor.id,
    upstreamVersion: descriptor.version,
    platform: descriptor.platform,
    arch: descriptor.arch,
    artefactSha256: descriptor.sha256,
    cacheKey,
    toolDigest,
    runtimeDigest: null,
    files,
  };
  freezeEvidence(evidence);
  const payload = new PrivateToolFiles(verified);
  Object.freeze(payload);
  const result = Object.freeze({
    status: "provisioned",
    cache,
    evidence,
    payload,
  } as const);
  selections.set(result, descriptor);
  return result;
}

let occupied = 0;

// Authority and acquisition are bound by trusted platform composition.
// Offline fixtures substitute both. Neither is an input on a tool request.
export function createToolProvisioner(
  eligible: (value: unknown) => value is ToolDescriptor,
  acquire: (
    descriptor: ToolDescriptor,
    signal: AbortSignal,
  ) => Promise<AcquisitionResult>,
) {
  return async function provision(
    descriptor: unknown,
    cache: ToolCache,
    policy: AcquisitionPolicy,
    cancellation?: AbortSignal,
  ): Promise<ProvisioningResult> {
    if (!eligible(descriptor)) return unavailable("unapproved-tool");
    if (
      process.platform !== "linux" ||
      process.arch !== "x64" ||
      !isMainThread ||
      !process.versions.node.startsWith("24.")
    )
      return unavailable("unsupported-host");
    if (
      (policy !== "cache-only" && policy !== "allow-upstream") ||
      (cancellation !== undefined && !(cancellation instanceof AbortSignal))
    )
      return unavailable("invalid-request");
    let signal: AbortSignal;
    try {
      signal = AbortSignal.any(cancellation ? [cancellation] : []);
    } catch {
      return unavailable("invalid-request");
    }
    if (signal.aborted) return unavailable("cancelled");
    if (occupied >= provisioningLimits.concurrent)
      return unavailable("capacity");
    occupied++;
    try {
      const key = planDigest(["tool-cache-v1", descriptor]);
      const restored: CacheRead = await cache.restore(
        key,
        descriptor.size,
        signal,
      );
      if (signal.aborted) return unavailable("cancelled");
      if (restored.status === "unsafe") return unavailable("cache-unsafe");
      if (restored.status === "captured") {
        const result = await verifyToolArtefact(
          descriptor,
          restored.bytes,
          signal,
        );
        if (signal.aborted) return unavailable("cancelled");
        if (result.status === "verified")
          return handOff(descriptor, key, "verified-hit", result.files);
        if (
          result.code !== "artefact-digest-mismatch" &&
          result.code !== "download-limit"
        )
          return unavailable(result.code);
      }
      if (policy === "cache-only")
        return unavailable(
          restored.status === "missing" ? "cache-miss" : "cache-incompatible",
        );
      let acquired: AcquisitionResult;
      try {
        acquired = await acquire(descriptor, signal);
      } catch {
        return unavailable(
          signal.aborted ? "cancelled" : "acquisition-transport",
        );
      }
      if (signal.aborted) return unavailable("cancelled");
      if (!acquired.ok) return unavailable(acquired.code);
      if (acquired.bytes.length !== descriptor.size)
        return unavailable("artefact-digest-mismatch");
      // Keep one private image for both verification and later publication.
      // A transport retaining its own view cannot alter the cache write.
      const bytes = Buffer.alloc(descriptor.size);
      bytes.set(acquired.bytes);
      const verified = await verifyToolArtefact(descriptor, bytes, signal);
      if (verified.status !== "verified") return unavailable(verified.code);
      if (signal.aborted) return unavailable("cancelled");
      const disposition =
        restored.status === "missing"
          ? await cache.publish(key, bytes, signal)
          : "rejected";
      if (signal.aborted) return unavailable("cancelled");
      return handOff(descriptor, key, disposition, verified.files);
    } catch {
      return unavailable(signal.aborted ? "cancelled" : "cache-unavailable");
    } finally {
      occupied--;
    }
  };
}

export const provisionTool = createToolProvisioner(
  isApprovedTool,
  acquireToolArtefact,
);

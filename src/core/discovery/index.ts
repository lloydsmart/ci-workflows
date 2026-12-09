import { freezeEvidence } from "../immutable.ts";
import type { RepositorySnapshot } from "../snapshot.ts";
import { conventions, fileRole } from "./conventions.ts";
import { manifest } from "./manifests.ts";
import type {
  Detector,
  Discovery,
  FileDiscovery,
  ManifestEvidence,
} from "./model.ts";
import { resolveRelationships } from "./relationships.ts";
import { scriptHeader } from "./scripts.ts";

export const detectors: readonly Detector<ManifestEvidence | undefined>[] =
  Object.freeze([conventions, scriptHeader, manifest, fileRole]);

const inspectionCeiling = 2 * 1024 * 1024;
// Keep only bounded inventory metadata with the internal discovery product.
// This lets planning cross-check complete leaf deltas without retaining a
// snapshot's content reader or reacquiring files.
const inventories = new WeakMap<Discovery, RepositorySnapshot["entries"]>();
export function discoveryInventory(discovery: Discovery) {
  const entries = inventories.get(discovery);
  if (!entries) throw new Error("Discovery has no matching captured inventory");
  return entries;
}
export function discover(
  snapshot: RepositorySnapshot,
  decodeUtf8: (bytes: Uint8Array) => string,
  byteBudget = inspectionCeiling,
): Discovery {
  if (
    !Number.isSafeInteger(byteBudget) ||
    byteBudget < 0 ||
    byteBudget > inspectionCeiling
  )
    throw new Error("Invalid discovery byte budget");
  const files = new Map<string, FileDiscovery>();
  const manifests = new Map<string, ManifestEvidence>();
  let inspectedBytes = 0;
  for (const entry of snapshot.entries) {
    if (entry.type === "directory") continue;
    const path = entry.path;
    const file: FileDiscovery = {
      path,
      type: entry.type,
      findings: [],
      issues: [],
      ownership: { kind: "opaque" },
    };
    files.set(path, file);
    if (entry.type !== "file") continue;
    const name = path.slice(path.lastIndexOf("/") + 1);
    for (const detector of detectors) {
      const issue = (code: FileDiscovery["issues"][number]["code"]) => {
        if (
          !file.issues.some(
            (i) => i.detector === detector.id && i.code === code,
          )
        )
          file.issues.push({ detector: detector.id, code });
      };
      const result = detector.inspect({
        path,
        name,
        size: entry.size,
        executable: entry.mode === "100755",
        decodeUtf8,
        issue,
        read(maxBytes) {
          const length = Math.min(maxBytes, entry.size);
          if (length > byteBudget - inspectedBytes) {
            issue("byte-budget");
            return;
          }
          let bytes: Uint8Array;
          try {
            bytes = snapshot.readContent(path, length);
          } catch {
            throw new Error("Discovery content unavailable");
          }
          if (bytes.length !== length)
            throw new Error("Incomplete discovery read");
          inspectedBytes += length;
          return bytes;
        },
        observe(classification, basis) {
          if (
            !file.findings.some(
              (f) =>
                f.kind === classification.kind &&
                f.value === classification.value &&
                f.evidence.detector === detector.id &&
                f.evidence.basis === basis,
            )
          )
            file.findings.push({
              ...classification,
              evidence: { path, detector: detector.id, basis },
            });
        },
      });
      if (result) manifests.set(path, result);
    }
  }
  const relationships = resolveRelationships(
    files,
    manifests,
    snapshot.entries,
  );
  const result = {
    identity:
      snapshot.identity.kind === "committed"
        ? {
            kind: snapshot.identity.kind,
            revision: { ...snapshot.identity.revision },
          }
        : { ...snapshot.identity },
    files: [...files.values()],
    inspectedBytes,
    ...relationships,
  };
  freezeEvidence(result);
  // Builder-produced entries are frozen and contain only scalar fields.
  // Copy mutable fixture/adapter metadata without retaining its source.
  inventories.set(
    result,
    Object.freeze(
      snapshot.entries.map((entry) =>
        Object.isFrozen(entry) ? entry : Object.freeze({ ...entry }),
      ),
    ),
  );
  return result;
}

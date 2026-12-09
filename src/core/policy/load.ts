import type { RepositorySnapshot, SnapshotIdentity } from "../snapshot.ts";
import type { Configuration } from "./schema.ts";

export const configurationPath = ".github/ci-workflows.yml";
export const maximumConfigurationBytes = 16 * 1024;

type ParsedConfiguration =
  | { readonly status: "loaded"; readonly configuration: Configuration }
  | { readonly status: "invalid" | "unavailable"; readonly reason: string };

export type ConfigurationInput = { readonly identity: SnapshotIdentity } & (
  | ParsedConfiguration
  | { readonly status: "absent" }
);

// Record successful in-process captures without accepting a caller-supplied
// claim of absence. The snapshot already identifies each regular file's bytes.
const capturedDigests = new WeakMap<ConfigurationInput, string | null>();
export function configurationDigest(input: ConfigurationInput): string | null {
  const digest = capturedDigests.get(input);
  if (digest === undefined) throw new Error("Missing configuration capture");
  return digest;
}

export function loadSnapshotConfiguration(
  snapshot: RepositorySnapshot,
  parse: (bytes: Uint8Array) => ParsedConfiguration,
): ConfigurationInput {
  const { identity } = snapshot;
  const parent = snapshot.entries.find((entry) => entry.path === ".github");
  if (parent && parent.type !== "directory")
    return { identity, status: "unavailable", reason: "inaccessible-parent" };

  const file = snapshot.entries.find(
    (entry) => entry.path === configurationPath,
  );
  if (!file) {
    const absent = Object.freeze({ identity, status: "absent" } as const);
    capturedDigests.set(absent, null);
    return absent;
  }
  if (file.type !== "file")
    return { identity, status: "invalid", reason: "non-regular-file" };
  if (file.size > maximumConfigurationBytes)
    return { identity, status: "invalid", reason: "byte-limit" };
  let bytes: Uint8Array;
  try {
    bytes = snapshot.readContent(
      configurationPath,
      maximumConfigurationBytes + 1,
    );
  } catch {
    return { identity, status: "unavailable", reason: "read-failure" };
  }
  if (bytes.byteLength !== file.size)
    return {
      identity,
      status: "unavailable",
      reason: "content-length-mismatch",
    };
  const result = Object.freeze({ identity, ...parse(bytes) });
  if (result.status === "loaded") capturedDigests.set(result, file.digest);
  return result;
}

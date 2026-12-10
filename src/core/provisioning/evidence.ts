// Evidence about captured bytes. Only the execution host can bind them to a
// running workload and attest its runtime, scope and enforcement conditions.
export interface NativeImage {
  readonly format: "elf64-x86_64";
  readonly interpreter:
    | "/lib64/ld-linux-x86-64.so.2"
    | "/lib/ld-musl-x86_64.so.1"
    | null;
  readonly dynamic: boolean;
}

export interface ProvisioningEvidence {
  readonly version: 1;
  readonly tool: string;
  readonly upstreamVersion: string;
  readonly platform: "linux";
  readonly arch: "x64";
  readonly cacheKey: string;
  readonly artefactSha256: string;
  readonly toolDigest: string;
  readonly runtimeDigest: null;
  readonly files: readonly {
    readonly name: string;
    readonly size: number;
    readonly sha256: string;
    readonly role: "native-executable";
    readonly native: NativeImage;
  }[];
}

import { release } from "node:os";
import { freezeEvidence } from "../core/immutable.ts";
import type { ToolDescriptor } from "../core/provisioning/catalogue.ts";
import {
  provisionedFor,
  type ProvisioningResult,
} from "./tool-provisioning.ts";
import { inspectNativeImage } from "./tool-elf.ts";
import { planDigest } from "./plan-digest.ts";
import {
  shfmtGate,
  shfmtTool,
  shfmtArguments,
  type ShfmtDialect,
} from "./shfmt.ts";
import { imageTool, scannerFilters } from "./gitleaks-image-tool.ts";
import { imageScannerPolicy } from "./gitleaks-snapshot.ts";
import { sha256 } from "./execution-tree.ts";

// The synthetic probe retains its original closure. The platform revision
// binds the implementation sources. The host independently checks its live
// package, image, helper, namespaces, mounts and empty executable registry.
export const inputProbeDigest =
  "e0a9071c772f52eeda8c7d25ff63a74ab635143c021d8c86ba942fff796ac9b5";
// One coordinator per attempt. Local fixture tests on other kernels must
// neither claim a reviewed profile nor make hosted admission possible.
const kernel = release();
export const runtimeManifest = {
  version: 1,
  platform: "linux",
  architecture: "x86_64",
  abi: "linux-syscall-x86_64",
  backend: "crun-delegated-independent-recovery-v1",
  profile: {
    image: "ubuntu24",
    version: "20261129.29.1",
    kernel:
      kernel === "7.0.0-1018-aws" || kernel === "7.0.0-1020-azure"
        ? kernel
        : "unreviewed",
    manager: "255.4-1ubuntu8.19",
    crunSha256:
      "bd8ad7e7798edd5a857476c33bbef463b8b60ca2db43d7feb77698a703060c84",
  },
  lookup: "held-file-through-private-proc",
  dependencyLookup: "none",
  interpreter: null,
  dependencies: [],
  cwd: "/",
  environment: [],
  arguments: ["/leader"],
  files: [
    {
      name: "input-probe",
      role: "native-executable",
      destination: "/leader",
      mode: 0o500,
      sha256: inputProbeDigest,
      size: 310,
    },
    {
      name: "observation-helper",
      role: "observation-helper",
      destination: "/gate",
      mode: 0o500,
      sha256:
        "e6814e2a2d7c4d1d44a8f443784de707a4b932d690e30c735c515a3f6b4be3c0",
    },
  ],
} as const;
freezeEvidence(runtimeManifest);
export const runtimeDigest = planDigest(runtimeManifest);
export function shfmtManifest(dialect: ShfmtDialect) {
  if (!shfmtTool) throw new Error("runtime-unavailable");
  const manifest = {
    ...runtimeManifest,
    version: 2,
    arguments: ["/leader", ...shfmtArguments(dialect)],
    environment: ["GOMAXPROCS=1"],
    files: [
      {
        ...runtimeManifest.files[0],
        name: "shfmt",
        size: shfmtTool.size,
        sha256: shfmtTool.sha256,
      },
      { ...runtimeManifest.files[1], sha256: shfmtGate },
    ] as const,
  };
  freezeEvidence(manifest);
  return manifest;
}
export const scannerRuntime = {
  ...runtimeManifest,
  version: 3,
  arguments: ["/leader", ...imageScannerPolicy.args],
  operand: imageScannerPolicy.operand,
  environment: imageScannerPolicy.environment,
  cwd: imageScannerPolicy.cwd,
  filters: scannerFilters,
  configuration: {
    destination: "/scanner.toml",
    mode: 0o400,
    content: imageScannerPolicy.configuration,
  },
  hostWitness:
    "c5a8bb2a265d022f7378c83e13c3d2d5bc7ef2dfc0d2582f38d16c62d65ec1c8",
  operandVerification:
    "mounted read-only input subtree, held source identity, per-thread kernel reads to EOF",
  retirement:
    "same activation independent holder, original leaf empty or offlined",

  files: [
    {
      ...runtimeManifest.files[0],
      name: "gitleaks",
      size: imageTool.files[0].size,
      sha256: imageTool.files[0].sha256,
    },
    { ...runtimeManifest.files[1], sha256: scannerFilters.gate },
  ],
} as const;
freezeEvidence(scannerRuntime);
export const historyRuntime = {
  ...scannerRuntime,
  version: 4,
  operand:
    "single verified added hunk at original path, or empty directory for an empty parent contribution",
  subprocesses: "none",
  historyService:
    "513057159c11ddf73d8390a7b9f529382b94036689e2ee2db2bbf96449a92f68",
  readWitness:
    "one positive original-inode read for a hunk, then EOF. Enumerate an empty projection through EOF",
  sourceMode: "record Git mode separately, project regular data as 0644",
} as const;
freezeEvidence(historyRuntime);
export function takeHistoryClosure(supplied: ProvisioningResult) {
  return verifyClosure(imageTool, supplied, historyRuntime);
}
export function takeStaticClosure(
  selected: ToolDescriptor,
  supplied: ProvisioningResult,
  dialect?: ShfmtDialect,
) {
  if (dialect && selected !== shfmtTool) throw new Error("runtime-unavailable");
  return verifyClosure(
    selected,
    supplied,
    dialect ? shfmtManifest(dialect) : runtimeManifest,
  );
}

export function takeScannerClosure(supplied: ProvisioningResult) {
  return verifyClosure(imageTool, supplied, scannerRuntime);
}

function verifyClosure(
  selected: ToolDescriptor,
  supplied: ProvisioningResult,
  manifest:
    | typeof scannerRuntime
    | typeof historyRuntime
    | typeof runtimeManifest
    | ReturnType<typeof shfmtManifest>,
) {
  const refuse = (): never => {
    throw new Error("runtime-unavailable");
  };
  if (supplied.status !== "provisioned" || !provisionedFor(supplied, selected))
    return refuse();
  const files = supplied.payload.takeFiles();
  const expected = manifest.files[0];
  const evidence = supplied.evidence;
  const metadata = evidence.files[0];
  const descriptor = selected.files[0];
  const file = files?.[0];
  if (
    !file ||
    files?.length !== 1 ||
    evidence.files.length !== 1 ||
    selected.files.length !== 1 ||
    !descriptor ||
    !metadata ||
    evidence.version !== 1 ||
    evidence.runtimeDigest !== null ||
    evidence.tool !== selected.id ||
    evidence.arch !== "x64" ||
    evidence.platform !== "linux" ||
    evidence.upstreamVersion !== selected.version ||
    evidence.artefactSha256 !== selected.sha256 ||
    evidence.cacheKey !== planDigest(["tool-cache-v1", selected]) ||
    descriptor.name !== expected.name ||
    metadata.name !== expected.name ||
    file.path !== expected.name ||
    descriptor.size !== expected.size ||
    metadata.size !== expected.size ||
    file.bytes.length !== expected.size ||
    descriptor.sha256 !== expected.sha256 ||
    metadata.sha256 !== expected.sha256 ||
    file.sha256 !== expected.sha256 ||
    descriptor.role !== expected.role ||
    metadata.role !== expected.role
  )
    return refuse();
  const bytes = Buffer.from(file.bytes);
  const native = inspectNativeImage(bytes);
  if (
    sha256(bytes) !== expected.sha256 ||
    !native ||
    native.dynamic ||
    native.interpreter !== null ||
    planDigest(native) !== planDigest(metadata.native) ||
    planDigest(native) !== planDigest(file.native)
  )
    return refuse();
  const toolDigest = planDigest([
    "provisioned-tool-v1",
    selected.id,
    selected.version,
    selected.platform,
    selected.arch,
    [[metadata.name, metadata.role, metadata.size, metadata.sha256]],
  ]);
  if (toolDigest !== evidence.toolDigest) return refuse();
  return { bytes, toolDigest, runtimeDigest: planDigest(manifest) };
}

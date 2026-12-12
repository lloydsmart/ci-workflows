import { freezeEvidence } from "../core/immutable.ts";
import {
  selectTool,
  type ToolDescriptor,
} from "../core/provisioning/catalogue.ts";

const release = selectTool("gitleaks", "8.30.1", "linux", "x64");
if (!release) throw new Error("release-identity-unavailable");
const layer =
  "61fdfd7c017596d0815635bb8ae7dff0221723c481f12f265c9a9c91a3fe03ad";
export const imageTool = {
  ...release,
  id: "gitleaks-stdlib-image",
  manifest: "b109bc5f8f76a38196a3e413704fc5b9e3c32360bce4e4b603bd6f45b3721dbb",
  url: `https://ghcr.io/v2/gitleaks/gitleaks/blobs/sha256:${layer}`,
  redirectPolicy: "ghcr-public-layer",
  size: 12696540,
  sha256: layer,
  format: "tar.gz",
  archiveEntries: [
    { path: "usr", kind: "directory", size: 0 },
    { path: "usr/bin", kind: "directory", size: 0 },
    { path: "usr/bin/gitleaks", kind: "file", size: 23294237 },
  ],
  files: [
    {
      path: "usr/bin/gitleaks",
      name: "gitleaks",
      size: 23294237,
      sha256:
        "09d435057df51b800201bc3bbe0820554b1cac3cd98162e9e02b20c8b441b5bd",
      role: "native-executable",
    },
  ],
} as const satisfies ToolDescriptor & { manifest: string };
freezeEvidence(imageTool);

export const scannerFilters = {
  inheritedInstaller:
    "ffcbec8945f879251bcdec0f30700987206f2a4bcc529472e78ffa4a5b6229ec",
  libseccomp:
    "b4d9140a7797ccf3ac14f5d9d579b64f157111662940cb8330c632b11a8cea8e",
  oci: "a917f9d8bdb5cd5e14daa7996c2336f601fd405881a247e55a1e91d456a82ee5",
  payload: "8af6d91e3265486f8256deb34038c854d621e2bb53b4f0fff785679c56c7cb5b",
  gate: "c0e0bcd329eb59761309577d4d54a7097a7451b66a7687b10c5f83363e5ac266",
} as const;
freezeEvidence(scannerFilters);

// This image member has its own acquisition identity in the controlled trial.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { ToolDescriptor } from "../src/core/provisioning/catalogue.ts";
import { createToolProvisioner } from "../src/adapters/tool-provisioning.ts";
import {
  imageTool,
  scannerFilters,
} from "../src/adapters/gitleaks-image-tool.ts";
export { imageTool };
import { planDigest } from "../src/adapters/plan-digest.ts";
import { snapshotScannerPolicy as policy } from "../src/adapters/gitleaks-snapshot.ts";

// Identity of the ordinary-user cumulative-filter control. A service runtime
// also needs the mounted root, held objects, release and retirement bindings.
export const imageFilterTrialDigest = planDigest({
  profile: "linux-x64-gitleaks-stdlib-filter-trial-v1",
  executable: imageTool.files[0].sha256,
  filters: scannerFilters,
  argv: policy.args,
  operand: policy.operand,
  cwd: "private inputs directory",
  environment: policy.environment,
});

export const provisionImage = createToolProvisioner(
  (v): v is ToolDescriptor => v === imageTool,
  async (_descriptor, signal) => {
    try {
      const { stdout } = await promisify(execFile)(
        "/usr/bin/python3",
        [
          "-ISB",
          fileURLToPath(new URL("./gitleaks-image-fetch.py", import.meta.url)),
        ],
        {
          env: {},
          encoding: "buffer",
          signal,
          timeout: 60_000,
          maxBuffer: imageTool.size,
        },
      );
      return { ok: true, bytes: stdout };
    } catch {
      return {
        ok: false,
        code: signal?.aborted
          ? "acquisition-cancelled"
          : "acquisition-transport",
      };
    }
  },
);

import { freezeEvidence } from "../core/immutable.ts";
import type { FileDiscovery } from "../core/discovery/model.ts";
import type { ProcessOutput } from "../core/process.ts";
import { selectTool } from "../core/provisioning/catalogue.ts";

export const shfmtTool = selectTool("shfmt", "3.12.0", "linux", "x64");
export const shfmtPath = "-check file";
export const shfmtOperand = `inputs/${shfmtPath}`;
export const shfmtGate =
  "b46811101053df96e846cf0d7c2ac3d204288448054a091e600d09f2292480e4";
export const shfmtCases = [
  {
    source: "#!/bin/sh\nprintf '%s\\n' ok\n",
    dialect: "posix",
    result: "formatted",
  },
  {
    source: "#!/bin/bash\nif true;then echo ok;fi\n",
    dialect: "bash",
    result: "formatting",
  },
  { source: "#!/bin/bash\nif then\n", dialect: "bash", result: "syntax" },
  { source: "#!/bin/mksh\nprint ok\n", dialect: "mksh", result: "formatted" },
  {
    source: '#!/usr/bin/env bats\n@test "check" {\n\ttrue\n}\n',
    dialect: "bats",
    result: "formatted",
  },
  {
    source: `#!/bin/sh\n# PRIVATE_FIXTURE_${"x".repeat(520)}\n`,
    dialect: "posix",
    result: "output-limit",
  },
] as const;
freezeEvidence(shfmtCases);
export function shfmtDialect(file: FileDiscovery | undefined) {
  if (file?.type !== "file" || file.issues.length) return;
  const dialects = new Set(
    file.findings.flatMap((f) => (f.kind === "dialect" ? [f.value] : [])),
  );
  if (dialects.size !== 1) return;
  const [value] = dialects;
  if (value === "sh") return "posix";
  if (value === "bash" || value === "mksh" || value === "bats") return value;
}
export type ShfmtDialect = NonNullable<ReturnType<typeof shfmtDialect>>;
export function shfmtArguments(dialect: ShfmtDialect) {
  return [`-ln=${dialect}`, "-i=0", "--", shfmtOperand];
}

// Called only after exact mounted source, native exec, complete streams and
// independent retirement. The formatter writes a single rendered source on
// stdout. An empty render gives us no positive evidence of processing.
export function readShfmt(source: Buffer, output: ProcessOutput) {
  const { exitCode, stdout, stderr } = output;
  if (
    stdout.length > 512 ||
    stderr.length > 256 ||
    stdout.length + stderr.length > 512
  )
    return { code: "tool-error" } as const;
  if (exitCode === 0 && stderr.length === 0 && stdout.length)
    return {
      code: source.equals(stdout) ? "formatted" : "formatting",
    } as const;
  if (exitCode === 1 && stdout.length === 0) {
    const text = Buffer.from(stderr).toString("latin1");
    if (text.startsWith(`${shfmtOperand}:`)) {
      const match = /^([1-9][0-9]{0,5}):([1-9][0-9]{0,5}): [^\r\n]+\n$/.exec(
        text.slice(shfmtOperand.length + 1),
      );
      if (match) {
        const line = Number(match[1]);
        const content = source.toString("latin1").split("\n")[line - 1];
        if (content !== undefined && Number(match[2]) <= content.length + 1)
          return { code: "syntax", line } as const;
      }
    }
  }
  return { code: "tool-error" } as const;
}

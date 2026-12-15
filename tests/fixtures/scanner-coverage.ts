import { createHash } from "node:crypto";
import { planDigest as digest } from "../../src/adapters/plan-digest.ts";
import {
  reconcileScanner,
  type Operand,
  type ScannerTrial,
} from "../../src/core/experimental/scanner-coverage.ts";
import { freezeEvidence } from "../../src/core/immutable.ts";

export function sha(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

// Explicit expectations use lengths, origins and content digests. Observations
// below come from a second script of raw inputs, never by walking these rows.
export function file(path: string, bytes: number, sha256: string): Operand {
  return {
    role: "source",
    mode: "100644",
    path,
    bytes,
    sha256,
    eligibility: "required",
    contribution: null,
  };
}

export function fragment(
  edge: number,
  line: number,
  path: string,
  bytes: number,
  sha256: string,
): Operand {
  return {
    ...file(path, bytes, sha256),
    role: "fragment",
    contribution: { edge, line },
  };
}

export function directory(edge?: number): Operand {
  return {
    ...file(".", 0, sha("empty-directory-v1")),
    mode: "040000",
    role: edge === undefined ? "empty-snapshot" : "empty-comparison",
    contribution: edge === undefined ? null : { edge, line: 0 },
  };
}

export function trial(
  operands: readonly Operand[],
  overrides: Partial<ScannerTrial> = {},
): ScannerTrial {
  const value: ScannerTrial = {
    repository: "owner/sample",
    tested: digest("working-capture"),
    attempt: "fixture/42/1",
    mode: "working-tree",
    policy: digest("review"),
    tool: digest("detector"),
    runtime: digest("closure"),
    inventory: digest(["snapshot", operands]),
    release: "fixture-release-1",
    operands,
    ...overrides,
  };
  freezeEvidence(value);
  return value;
}

export interface Sample {
  path: string;
  raw: string;
  edge?: number;
  line?: number;
  directory?: boolean;
  eligibility?: Operand["eligibility"];
  state?: string;
  findings?: number;
}

// The observer records the input it actually saw, including its ordinal in
// the release. All observations and execution statuses here are invented.
export function observed(binding: string, ordinal: number, sample: Sample) {
  const { path, raw, edge, directory } = sample;
  const id = digest([
    binding,
    ordinal,
    {
      path,
      bytes: Buffer.byteLength(raw),
      sha256: sha(directory ? "empty-directory-v1" : raw),
      mode: directory ? "040000" : "100644",
      eligibility: sample.eligibility ?? "required",
      role: directory
        ? edge === undefined
          ? "empty-snapshot"
          : "empty-comparison"
        : edge === undefined
          ? "source"
          : "fragment",
      contribution:
        edge === undefined ? null : { edge, line: sample.line ?? 0 },
    },
  ]);
  return {
    worker: {
      processed: id,
      findings: sample.findings ?? 0,
      state: sample.state ?? (raw.length ? "processed" : "verified-empty"),
    },
    host: {
      presented: id,
      consumed: id,
      witness: directory
        ? "directory-eof"
        : raw.length
          ? "read-eof"
          : "verified-size",
    },
  };
}

export function trace(
  expected: ScannerTrial,
  samples: readonly Sample[],
  exit = 0,
) {
  const peers = { worker: {}, host: {} };
  const binding = digest(["synthetic-scanner-v1", expected]);
  const rows = samples.map((sample, i) => observed(binding, i, sample));
  const units = rows.length;
  const worker = {
    source: peers.worker,
    binding,
    rows: rows.map((row) => row.worker),
    end: {
      binding,
      units,
      findings: samples.reduce((n, s) => n + (s.findings ?? 0), 0),
    },
  };
  const host = {
    source: peers.host,
    binding,
    rows: rows.map((row) => row.host),
    end: { binding, units, exit, stopped: false, retired: true },
  };
  function check(w: unknown = worker, h: unknown = host, scope = expected) {
    return reconcileScanner(scope, peers, w, h, digest);
  }
  return { worker, host, check, peers, expected };
}

export function pair() {
  return trace(trial([file("a", 2, sha("aa")), file("b", 2, sha("bb"))]), [
    { path: "a", raw: "aa" },
    { path: "b", raw: "bb" },
  ]);
}

// L edits two lines of a, B retains the root tree. M removes a and adds
// key.pfx against both parents. Both additions must survive projection.
export const inventory = {
  refs: [
    ["refs/heads/main", "M"],
    ["refs/tags/v1", "T", "R"],
  ],
  tested: "M",
  updates: [
    ["refs/heads/replaced", "X", "L"],
    ["refs/heads/gone", "Y", null],
    ["refs/heads/new", null, "B"],
  ],
  edges: [
    [null, "R"],
    ["R", "L"],
    ["R", "B"],
    ["L", "M"],
    ["B", "M"],
  ],
} as const;

export function merge() {
  return trace(
    trial(
      [
        fragment(0, 1, "a", 17, sha("1\n2\n3\n4\n5\n6\n7\n8\n9")),
        fragment(1, 2, "a", 3, sha("x\r\n")),
        fragment(1, 9, "a", 1, sha("y")),
        directory(2),
        fragment(3, 1, "key.pfx", 1, sha("z")),
        fragment(4, 1, "key.pfx", 1, sha("z")),
      ],
      { mode: "full-history", inventory: digest(inventory), tested: "M" },
    ),
    [
      { edge: 0, line: 1, path: "a", raw: "1\n2\n3\n4\n5\n6\n7\n8\n9" },
      { edge: 1, line: 2, path: "a", raw: "x\r\n" },
      { edge: 1, line: 9, path: "a", raw: "y" },
      { edge: 2, directory: true, path: ".", raw: "" },
      { edge: 3, line: 1, path: "key.pfx", raw: "z", findings: 1 },
      { edge: 4, line: 1, path: "key.pfx", raw: "z", findings: 1 },
    ],
    1,
  );
}

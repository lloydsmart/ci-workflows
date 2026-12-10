import { createHash } from "node:crypto";
import { addAbortSignal } from "node:stream";
import { createGunzip } from "node:zlib";
import type { ToolDescriptor } from "../core/provisioning/catalogue.ts";
import { provisioningLimits as limits } from "../core/provisioning/limits.ts";
import type { NativeImage } from "../core/provisioning/evidence.ts";
import { inspectNativeImage } from "./tool-elf.ts";

type ReviewedLayout = Pick<
  ToolDescriptor,
  "sha256" | "size" | "format" | "archiveEntries" | "files"
>;

export interface VerifiedFile {
  readonly path: string;
  readonly bytes: Buffer;
  readonly sha256: string;
  readonly native: NativeImage;
}

export type ArtefactFailure =
  | "cancelled"
  | "processing-timeout"
  | "download-limit"
  | "artefact-digest-mismatch"
  | "archive-invalid"
  | "archive-limit"
  | "file-identity-mismatch"
  | "executable-format";

export type ArtefactVerification =
  | { readonly status: "verified"; readonly files: readonly VerifiedFile[] }
  | { readonly status: "unavailable"; readonly code: ArtefactFailure };

class ReviewFailure extends Error {
  readonly code: ArtefactFailure;
  constructor(code: ArtefactFailure) {
    super(code);
    this.code = code;
  }
}

function fail(code: ArtefactFailure): never {
  throw new ReviewFailure(code);
}

function digest(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

// Output buffers never share their backing store with caller/cache bytes or
// with ignored archive members.
function privateCopy(bytes: Buffer) {
  const copy = Buffer.alloc(bytes.length);
  copy.set(bytes);
  return copy;
}

const block = 512;
const maximumEndBytes = (2 + 19) * block;
const allZero = (bytes: Buffer) => bytes.every((byte) => byte === 0);

function maximumTarBytes(layout: ReviewedLayout) {
  if (layout.archiveEntries.length > limits.entries) fail("archive-limit");
  let total = 0;
  for (const { size } of layout.archiveEntries) {
    if (!Number.isSafeInteger(size) || size < 0 || size > limits.fileBytes)
      fail("archive-limit");
    total += block + Math.ceil(size / block) * block;
  }
  if (total + 2 * block > limits.decompressedBytes) fail("archive-limit");
  return Math.min(limits.decompressedBytes, total + maximumEndBytes);
}

async function inflate(
  bytes: Buffer,
  maximum: number,
  signal: AbortSignal,
  checkpoint: () => void,
) {
  const result = Buffer.alloc(maximum);
  let length = 0;
  const reader = addAbortSignal(signal, createGunzip({ chunkSize: 32 * 1024 }));
  try {
    reader.end(bytes);
    for await (const chunk of reader) {
      checkpoint();
      if (chunk.length > maximum - length) fail("archive-limit");
      result.set(chunk, length);
      length += chunk.length;
    }
    checkpoint();
    // Gunzip may ignore trailing input after a zero byte.
    if (reader.bytesWritten !== bytes.length) fail("archive-invalid");
    return result.subarray(0, length);
  } finally {
    reader.destroy();
  }
}

function octal(header: Buffer, start: number, end: number): number {
  const value = header.toString("latin1", start, end);
  const match = /^ *([0-7]+)[\0 ]+$/.exec(value);
  if (!match?.[1]) fail("archive-invalid");
  return Number.parseInt(match[1], 8);
}

function memberHeader(header: Buffer) {
  const checksum = octal(header, 148, 156);
  let actual = 8 * 32;
  for (let i = 0; i < block; i++) {
    if (i < 148 || i >= 156) actual += header[i] ?? 0;
  }
  if (
    actual !== checksum ||
    header.toString("latin1", 257, 265) !== "ustar\x0000" ||
    !allZero(header.subarray(157, 257)) ||
    !allZero(header.subarray(345)) ||
    octal(header, 100, 108) > 0o777
  )
    fail("archive-invalid");
  // Accept canonical octal metadata only. None of it is applied on the host.
  octal(header, 108, 116);
  octal(header, 116, 124);
  octal(header, 136, 148);
  for (const start of [329, 337]) {
    if (
      !allZero(header.subarray(start, start + 8)) &&
      octal(header, start, start + 8) !== 0
    )
      fail("archive-invalid");
  }
  for (const start of [265, 297]) {
    if (!/^[\x20-\x7e]*\0*$/.test(header.toString("latin1", start, start + 32)))
      fail("archive-invalid");
  }
  const type = header[156];
  if (type !== 48 && type !== 53) fail("archive-invalid");
  const kind = type === 48 ? "file" : "directory";
  const name = header.toString("latin1", 0, 100).replace(/\0+$/u, "");
  const path =
    kind === "directory" && name.endsWith("/") ? name.slice(0, -1) : name;
  if (
    !path
      .split("/")
      .every(
        (part) =>
          /^[A-Za-z0-9][A-Za-z0-9._-]*$/u.test(part) && !part.endsWith("."),
      )
  )
    fail("archive-invalid");
  const size = octal(header, 124, 136);
  if (size > limits.fileBytes) fail("archive-limit");
  if (kind === "directory" && size !== 0) fail("archive-invalid");
  return { path, kind, size };
}

// Deliberately accepts only the short-name ustar subset used by the
// catalogue. No filesystem extractor, path normalisation or PAX/GNU overrides.
function selectedMembers(
  tar: Buffer,
  layout: ReviewedLayout,
  checkpoint: () => void,
) {
  const remaining = new Map(
    layout.archiveEntries.map((entry) => [entry.path, entry]),
  );
  const wanted = new Set(layout.files.map((file) => file.path));
  const selected = new Map<string, Buffer>();
  if (tar.length % block !== 0) fail("archive-invalid");
  let offset = 0;
  let count = 0;
  while (offset + block <= tar.length) {
    checkpoint();
    const header = tar.subarray(offset, offset + block);
    if (allZero(header)) {
      const end = tar.subarray(offset);
      if (
        remaining.size ||
        end.length < 2 * block ||
        end.length > maximumEndBytes ||
        !allZero(end)
      )
        fail("archive-invalid");
      return selected;
    }
    if (++count > limits.entries) fail("archive-limit");
    const member = memberHeader(header);
    const expected = remaining.get(member.path);
    if (
      !expected ||
      expected.kind !== member.kind ||
      expected.size !== member.size
    )
      fail("archive-invalid");
    remaining.delete(member.path);
    const start = offset + block;
    const end = start + member.size;
    offset = start + Math.ceil(member.size / block) * block;
    if (offset > tar.length || !allZero(tar.subarray(end, offset)))
      fail("archive-invalid");
    if (wanted.has(member.path) && member.kind === "file")
      selected.set(member.path, tar.subarray(start, end));
  }
  fail("archive-invalid");
}

export async function verifyToolArtefact(
  layout: ReviewedLayout,
  acquired: Buffer,
  signal?: AbortSignal,
): Promise<ArtefactVerification> {
  const deadline = performance.now() + limits.processingMs;
  const timeout = AbortSignal.timeout(limits.processingMs);
  const processing = signal ? AbortSignal.any([signal, timeout]) : timeout;
  function checkpoint() {
    if (signal?.aborted) fail("cancelled");
    if (timeout.aborted || performance.now() >= deadline)
      fail("processing-timeout");
  }
  try {
    checkpoint();
    if (acquired.length > limits.downloadBytes) fail("download-limit");
    if (acquired.length !== layout.size) fail("artefact-digest-mismatch");
    const bytes = privateCopy(acquired);
    if (digest(bytes) !== layout.sha256) fail("artefact-digest-mismatch");
    if (!layout.files.length || layout.files.length > limits.files)
      fail("archive-limit");

    let members: Map<string, Buffer> | undefined;
    if (layout.format === "tar.gz") {
      const tar = await inflate(
        bytes,
        maximumTarBytes(layout),
        processing,
        checkpoint,
      );
      members = selectedMembers(tar, layout, checkpoint);
    } else if (
      layout.format !== "raw" ||
      layout.files.length !== 1 ||
      layout.archiveEntries.length
    ) {
      fail("archive-invalid");
    }

    const files: VerifiedFile[] = [];
    for (const file of layout.files) {
      checkpoint();
      const contents = members ? members.get(file.path) : bytes;
      if (
        !contents ||
        contents.length !== file.size ||
        digest(contents) !== file.sha256
      )
        fail("file-identity-mismatch");
      if (contents.length > limits.fileBytes) fail("archive-limit");
      const native = inspectNativeImage(contents);
      if (!native || file.role !== "native-executable")
        fail("executable-format");
      files.push({
        path: file.name,
        bytes: members ? privateCopy(contents) : bytes,
        sha256: file.sha256,
        native,
      });
    }
    checkpoint();
    return { status: "verified", files };
  } catch (error) {
    const code = signal?.aborted
      ? "cancelled"
      : timeout.aborted || performance.now() >= deadline
        ? "processing-timeout"
        : error instanceof ReviewFailure
          ? error.code
          : "archive-invalid";
    return { status: "unavailable", code };
  }
}

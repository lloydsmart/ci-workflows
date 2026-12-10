import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { verifyToolArtefact } from "../src/adapters/tool-artefact.ts";
import { inspectNativeImage } from "../src/adapters/tool-elf.ts";
import type {
  ArchiveEntry,
  ToolFile,
} from "../src/core/provisioning/catalogue.ts";
import { provisioningLimits as limits } from "../src/core/provisioning/limits.ts";
import { nativeFixture } from "./fixtures/tool-artefact.ts";

function digest(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}
function file(path: string, bytes: Buffer): ToolFile {
  return {
    path,
    name: "tool",
    size: bytes.length,
    sha256: digest(bytes),
    role: "native-executable",
  };
}

const image = nativeFixture();
const entry: ArchiveEntry = { path: "tool", kind: "file", size: image.length };
const tarEnd = Buffer.alloc(1024);

function member(
  path: string,
  content: Buffer,
  type = "0",
  edit?: (header: Buffer) => void,
) {
  const header = Buffer.alloc(512);
  header.write(path, 0, 100, "latin1");
  for (const [offset, length, value] of [
    [100, 8, 0o755],
    [108, 8, 0],
    [116, 8, 0],
    [124, 12, content.length],
    [136, 12, 0],
    [329, 8, 0],
    [337, 8, 0],
  ] as const)
    header.write(value.toString(8).padStart(length - 1, "0"), offset);
  header.write(type, 156, 1, "latin1");
  header.write("ustar\x0000", 257, "latin1");
  edit?.(header);
  header.fill(32, 148, 156);
  const checksum = header.reduce((sum, byte) => sum + byte, 0);
  header.write(`${checksum.toString(8).padStart(6, "0")}\0 `, 148);
  return Buffer.concat([
    header,
    content,
    Buffer.alloc((512 - (content.length % 512)) % 512),
  ]);
}

function layout(
  bytes: Buffer,
  entries: readonly ArchiveEntry[],
  files = [file("tool", image)],
) {
  return {
    format: "tar.gz" as const,
    sha256: digest(bytes),
    size: bytes.length,
    archiveEntries: entries,
    files,
  };
}

function verifyTar(tar: Buffer, entries = [entry], files?: ToolFile[]) {
  const bytes = gzipSync(tar);
  return verifyToolArtefact(layout(bytes, entries, files), bytes);
}

test("raw tool verification captures independent bytes and fixed format evidence", async () => {
  const bytes = nativeFixture();
  const review = { ...layout(bytes, []), format: "raw" as const };
  const result = await verifyToolArtefact(review, bytes);
  assert.equal(result.status, "verified");
  bytes.fill(3);
  const output = result.files[0];
  assert.deepEqual(output?.bytes, image);
  assert.notEqual(output?.bytes.buffer, bytes.buffer);
  assert.deepEqual(output?.native, {
    format: "elf64-x86_64",
    interpreter: null,
    dynamic: false,
  });
  assert.deepEqual(await verifyToolArtefact(review, bytes), {
    status: "unavailable",
    code: "artefact-digest-mismatch",
  });
});

test("ustar exact inventory and selected regular file digest gate independent output bytes", async () => {
  const extra = Buffer.from("ignored fixture text");
  const archiveEntries: ArchiveEntry[] = [
    { path: "bin", kind: "directory", size: 0 },
    { path: "bin/tool", kind: "file", size: image.length },
    { path: "README", kind: "file", size: extra.length },
  ];
  const tar = Buffer.concat([
    member("bin/", Buffer.alloc(0), "5"),
    member("bin/tool", image),
    member("README", extra),
    tarEnd,
  ]);
  const bytes = gzipSync(tar);
  const review = layout(bytes, archiveEntries, [file("bin/tool", image)]);
  const pending = verifyToolArtefact(review, bytes);
  bytes.fill(1);
  const result = await pending;
  assert.equal(result.status, "verified");
  assert.equal(result.files.length, 1);
  assert.equal(result.files[0]?.path, "tool");
  assert.deepEqual(result.files[0]?.bytes, image);
  assert.equal(result.files[0]?.bytes.buffer.byteLength, image.length);

  assert.deepEqual(
    await verifyTar(tar, archiveEntries, [
      { ...file("bin/tool", image), sha256: "f".repeat(64) },
    ]),
    {
      status: "unavailable",
      code: "file-identity-mismatch",
    },
  );
});

test("the acquired size and digest are checked before decompression, and failures discard transport details", async () => {
  const bytes = Buffer.from("private diagnostic fixture");
  const review = layout(bytes, [entry]);
  for (const change of [{ size: 0 }, { sha256: "0".repeat(64) }]) {
    assert.deepEqual(
      await verifyToolArtefact({ ...review, ...change }, bytes),
      { status: "unavailable", code: "artefact-digest-mismatch" },
    );
  }
  assert.deepEqual(await verifyToolArtefact(review, bytes), {
    status: "unavailable",
    code: "archive-invalid",
  });
  const valid = gzipSync(Buffer.concat([member("tool", image), tarEnd]));
  for (const corrupt of [
    valid.subarray(0, valid.length - 4),
    Buffer.concat([valid, Buffer.alloc(4)]),
  ]) {
    assert.deepEqual(
      await verifyToolArtefact(layout(corrupt, [entry]), corrupt),
      { status: "unavailable", code: "archive-invalid" },
    );
  }
});

test("unsafe paths, aliases and unsupported archive record types are rejected before selection", async () => {
  for (const path of [
    "../tool",
    "/abs",
    "a/./tool",
    "a//tool",
    "tool/",
    "w\\tool",
    "a:tool",
    "t\0ool",
    "\xe1",
  ]) {
    const tar = Buffer.concat([member(path, image), tarEnd]);
    assert.deepEqual(
      await verifyTar(tar, [{ ...entry, path }]),
      { status: "unavailable", code: "archive-invalid" },
      path,
    );
  }
  for (const type of ["1", "2", "3", "4", "6", "7", "g", "x", "L", "K", "S"]) {
    const tar = Buffer.concat([member("tool", image, type), tarEnd]);
    assert.deepEqual(
      await verifyTar(tar),
      { status: "unavailable", code: "archive-invalid" },
      type,
    );
  }
});

test("tar checksum, numeric metadata, padding, terminal records and inventory must agree", async () => {
  const good = member("tool", image);
  const brokenChecksum = Buffer.from(good);
  brokenChecksum[0] = 120;
  const padding = member("extra", Buffer.from("x"));
  padding[padding.length - 1] = 1;
  for (const tar of [
    Buffer.concat([good, good, tarEnd]),
    Buffer.concat([member("extra", image), tarEnd]),
    Buffer.from(tarEnd),
    Buffer.concat([brokenChecksum, tarEnd]),
    Buffer.concat([
      member("tool", image, "0", (h) => h.write("0004755", 100)),
      tarEnd,
    ]),
    Buffer.concat([
      member("tool", image, "0", (h) => h.write("prefix", 345)),
      tarEnd,
    ]),
    Buffer.concat([
      member("tool", image, "0", (h) => h.write("linked", 157)),
      tarEnd,
    ]),
    Buffer.concat([
      member("tool", image, "0", (h) => {
        h[124] = 0x80;
      }),
      tarEnd,
    ]),
    Buffer.concat([
      member("tool", image, "0", (h) => h.write("ustar ", 257)),
      tarEnd,
    ]),
    Buffer.concat([member("tool", image.subarray(0, 16)), tarEnd]),
    Buffer.concat([good, Buffer.alloc(512)]),
    Buffer.concat([good, tarEnd, good]),
    Buffer.concat([good, tarEnd, Buffer.alloc(1)]),
  ]) {
    assert.deepEqual(await verifyTar(tar), {
      status: "unavailable",
      code: "archive-invalid",
    });
  }
  const tar = Buffer.concat([good, padding, tarEnd]);
  assert.deepEqual(
    await verifyTar(tar, [entry, { path: "extra", kind: "file", size: 1 }]),
    { status: "unavailable", code: "archive-invalid" },
  );
});

test("inflation is bounded by the reviewed layout, platform bytes, entries, files and individual size", async () => {
  assert.deepEqual(await verifyTar(Buffer.alloc(64 * 1024)), {
    status: "unavailable",
    code: "archive-limit",
  });
  const bytes = gzipSync(tarEnd);
  for (const entries of [
    Array.from({ length: limits.entries + 1 }, () => entry),
    [{ ...entry, size: limits.fileBytes + 1 }],
    [
      { ...entry, size: limits.fileBytes },
      { ...entry, size: limits.fileBytes },
    ],
  ])
    assert.deepEqual(await verifyToolArtefact(layout(bytes, entries), bytes), {
      status: "unavailable",
      code: "archive-limit",
    });
  const files = Array.from({ length: limits.files + 1 }, () =>
    file("tool", image),
  );
  assert.deepEqual(
    await verifyToolArtefact(layout(bytes, [entry], files), bytes),
    { status: "unavailable", code: "archive-limit" },
  );
  const oversizeHeader = member("tool", image, "0", (h) =>
    h.write((limits.fileBytes + 1).toString(8).padStart(11, "0"), 124),
  );
  assert.deepEqual(await verifyTar(Buffer.concat([oversizeHeader, tarEnd])), {
    status: "unavailable",
    code: "archive-limit",
  });
});

test("caller cancellation and processing deadlines have fixed outcomes", async (t) => {
  const bytes = gzipSync(Buffer.concat([member("tool", image), tarEnd]));
  const review = layout(bytes, [entry]);
  const controller = new AbortController();
  const pending = verifyToolArtefact(review, bytes, controller.signal);
  controller.abort("private diagnostic fixture");
  assert.deepEqual(await pending, { status: "unavailable", code: "cancelled" });
  let clock = 0;
  t.mock.method(performance, "now", () => {
    const now = clock;
    clock += limits.processingMs;
    return now;
  });
  assert.deepEqual(await verifyToolArtefact(review, bytes), {
    status: "unavailable",
    code: "processing-timeout",
  });
});

test("only supported load images with a file-backed executable entry point pass the native format check", async () => {
  const corruptions = [
    (bytes: Buffer) => {
      bytes[4] = 1;
    },
    (bytes: Buffer) => {
      bytes[5] = 2;
    },
    (bytes: Buffer) => bytes.writeUInt16LE(183, 18),
    (bytes: Buffer) => bytes.writeUInt16LE(1, 16),
    (bytes: Buffer) => bytes.writeUInt16LE(0xffff, 56),
    (bytes: Buffer) => bytes.writeBigUInt64LE(1024n, 32),
    (bytes: Buffer) => bytes.writeBigUInt64LE(0x401000n, 24),
    (bytes: Buffer) => bytes.writeUInt32LE(4, 68),
    (bytes: Buffer) => bytes.writeBigUInt64LE(16n, 104),
    (bytes: Buffer) => bytes.writeBigUInt64LE(1024n, 96),
    (bytes: Buffer) => bytes.writeBigUInt64LE(11n, 112),
  ];
  const invalid = [
    Buffer.from("#!fixture"),
    image.subarray(0, 16),
    nativeFixture("/candidate/loader"),
  ];
  for (const change of corruptions) {
    const bytes = nativeFixture();
    change(bytes);
    invalid.push(bytes);
  }
  for (const bytes of invalid) {
    const review = {
      ...layout(bytes, [], [file("tool", bytes)]),
      format: "raw" as const,
    };
    assert.deepEqual(await verifyToolArtefact(review, bytes), {
      status: "unavailable",
      code: "executable-format",
    });
  }
  const loader = "/lib64/ld-linux-x86-64.so.2";
  assert.deepEqual(inspectNativeImage(nativeFixture(loader)), {
    format: "elf64-x86_64",
    interpreter: loader,
    dynamic: true,
  });
});

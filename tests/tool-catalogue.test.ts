import assert from "node:assert/strict";
import test from "node:test";
import {
  isApprovedTool,
  isToolDescriptor,
  selectTool,
  toolCatalogue,
} from "../src/core/provisioning/catalogue.ts";
import { provisioningLimits as limits } from "../src/core/provisioning/limits.ts";

const archive = selectTool("gitleaks", "8.30.1", "linux", "x64");
const raw = selectTool("shfmt", "3.12.0", "linux", "x64");
assert.ok(archive && raw);
const gitleaks = archive;
const shfmt = raw;

test("only exact platform selections return eligible immutable descriptors", () => {
  for (const item of toolCatalogue) {
    assert.equal(
      selectTool(item.id, item.version, item.platform, item.arch),
      item,
    );
    assert.ok(isApprovedTool(item));
    assert.ok(isToolDescriptor(item));
    const copy = structuredClone(item);
    assert.ok(isToolDescriptor(copy));
    assert.equal(isApprovedTool(copy), false);
    assert.ok(
      Object.isFrozen(item) &&
        Object.isFrozen(item.files) &&
        Object.isFrozen(item.files[0]),
    );
    assert.ok(
      Object.isFrozen(item.archiveEntries) &&
        item.archiveEntries.every(Object.isFrozen),
    );
  }
  assert.ok(Object.isFrozen(toolCatalogue));
  assert.equal(selectTool("shfmt", "latest", "linux", "x64"), undefined);
  assert.equal(selectTool("shfmt", "3.12.0", "darwin", "x64"), undefined);
  assert.equal(selectTool("shfmt", "3.12.0", "linux", "arm64"), undefined);
  assert.equal(selectTool("shell.format", "3.12.0", "linux", "x64"), undefined);
  assert.equal(
    isApprovedTool({ id: "shfmt", url: shfmt.url, sha256: shfmt.sha256 }),
    false,
  );
});

test("catalogue schema rejects unsupported identities, destinations and requirements", () => {
  for (const overrides of [
    { id: "../other" },
    { version: "latest" },
    { version: "^3.1.0" },
    { schemaVersion: 2 },
    { platform: "win32" },
    { arch: "arm64" },
    { sourceCommit: "main" },
    { repository: "../gitleaks" },
    { repositoryId: 0 },
    { version: "8.30.1\n" },
    { releaseTag: "latest" },
    { publisher: "other" },
    { licence: "unknown" },
    { licencePath: "../../LICENSE" },
    { format: "zip" },
    { executable: "/usr/bin/sh" },
    { sha256: "A".repeat(64) },
    { size: limits.downloadBytes + 1 },
    { url: `${gitleaks.url}?token=test` },
    { url: gitleaks.url.replace("https:", "http:") },
    { url: gitleaks.url.replace("github.com", "github.example") },
    { url: gitleaks.url.replace("/v8.30.1/", "/v8.30.0/") },
    { redirectPolicy: "any-https" },
    { files: [] },
    { redistribution: "bundled" },
  ]) {
    assert.equal(isToolDescriptor({ ...gitleaks, ...overrides }), false);
  }
  const accessor = Object.defineProperty({ ...gitleaks }, "url", {
    get: () => {
      throw new Error();
    },
  });
  assert.equal(isToolDescriptor(accessor), false);
  assert.equal(isApprovedTool(accessor), false);
  assert.equal(isToolDescriptor(Object.create(gitleaks)), false);
});

test("raw and archive inventories bind bounded regular members to unique flat outputs", () => {
  const [file] = gitleaks.files;
  assert.ok(file);
  for (const overrides of [
    { archiveEntries: [] },
    {
      archiveEntries: [...gitleaks.archiveEntries, ...gitleaks.archiveEntries],
    },
    {
      archiveEntries: [
        ...gitleaks.archiveEntries,
        { kind: "link", size: 0, path: "link" },
      ],
    },
    {
      archiveEntries: [
        ...gitleaks.archiveEntries,
        { kind: "file", size: 3, path: "gitleaks/child" },
      ],
    },
    {
      archiveEntries: [
        ...gitleaks.archiveEntries,
        { kind: "directory", size: 2, path: "docs" },
      ],
    },
    { archiveEntries: Array(limits.entries + 1) },
    { files: Array(limits.files + 1) },
    { files: [file, file] },
    { files: [{ ...file, size: 1 }] },
    { files: [{ ...file, role: "script" }] },
    { files: [{ ...file, path: "../gitleaks" }] },
    { files: [{ ...file, name: "/gitleaks" }] },
    { files: [{ ...file, name: "a/b" }] },
    { files: [{ ...file, sha256: "invalid" }] },
  ])
    assert.equal(isToolDescriptor({ ...gitleaks, ...overrides }), false);
  assert.equal(isToolDescriptor({ ...shfmt, files: gitleaks.files }), false);
  assert.equal(isToolDescriptor({ ...shfmt, size: shfmt.size - 1 }), false);
  assert.equal(
    isToolDescriptor({ ...shfmt, archiveEntries: gitleaks.archiveEntries }),
    false,
  );
});

test("schema rejects array methods, accessors and hidden data before visiting members", () => {
  const copy = () => Array.from(gitleaks.files);
  const getter = () => {
    throw new Error("unexpected-access");
  };
  for (const files of [
    Object.defineProperty(copy(), "0", { get: getter }),
    Object.defineProperty(copy(), "0", { enumerable: false }),
    Object.defineProperty(copy(), "extra", { get: getter }),
    Object.defineProperty(copy(), Symbol.iterator, { get: getter }),
    Array(2),
  ])
    assert.equal(isToolDescriptor({ ...gitleaks, files }), false);
});

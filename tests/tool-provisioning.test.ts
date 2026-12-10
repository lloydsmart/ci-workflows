import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  chmod,
  link,
  mkdir,
  mkdtemp,
  open,
  readFile,
  readdir,
  rm,
  stat,
  symlink,
  truncate,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { inspect } from "node:util";
import { planDigest } from "../src/adapters/plan-digest.ts";
import { localToolCache, type ToolCache } from "../src/adapters/tool-cache.ts";
import {
  createToolProvisioner,
  provisionTool,
} from "../src/adapters/tool-provisioning.ts";
import {
  selectTool,
  type ToolDescriptor,
} from "../src/core/provisioning/catalogue.ts";
import { provisioningLimits } from "../src/core/provisioning/limits.ts";
import { nativeFixture } from "./fixtures/tool-artefact.ts";

async function fixture(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "ciw-cache-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bytes = nativeFixture("/lib64/ld-linux-x86-64.so.2");
  const real = selectTool("shfmt", "3.12.0", "linux", "x64");
  assert.ok(real?.files[0]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const descriptor = {
    ...real,
    id: "fixture",
    size: bytes.length,
    sha256,
    files: [{ ...real.files[0], size: bytes.length, sha256 }],
  };
  const eligible = (value: unknown): value is ToolDescriptor =>
    value === descriptor;
  let count = 0;
  const acquire = async () => {
    count++;
    return { ok: true as const, bytes };
  };
  const provision = createToolProvisioner(eligible, acquire);
  const key = planDigest(["tool-cache-v1", descriptor]);
  return {
    root,
    cache: localToolCache(root),
    bytes,
    descriptor,
    key,
    path: join(root, key),
    provision,
    eligible,
    count: () => count,
  };
}

test("cold publication and cache-only restore return independent owned files and stable evidence", async (t) => {
  const f = await fixture(t);
  const miss = await f.provision(f.descriptor, f.cache, "cache-only");
  assert.deepEqual(miss, { status: "unavailable", code: "cache-miss" });
  assert.equal(f.count(), 0);
  const cold = await f.provision(f.descriptor, f.cache, "allow-upstream");
  const warm = await f.provision(f.descriptor, f.cache, "cache-only");
  assert.equal(cold.status, "provisioned");
  assert.equal(warm.status, "provisioned");
  assert.equal(cold.cache, "stored");
  assert.equal(warm.cache, "verified-hit");
  assert.equal(f.count(), 1);
  assert.deepEqual(await readdir(f.root), [f.key]);
  assert.equal((await stat(f.path)).mode & 0o777, 0o600);
  assert.deepEqual(warm.evidence, cold.evidence);
  assert.equal(warm.evidence.runtimeDigest, null);
  assert.equal(warm.evidence.files[0]?.native.dynamic, true);
  assert.equal(
    warm.evidence.files[0]?.native.interpreter,
    "/lib64/ld-linux-x86-64.so.2",
  );
  assert.equal(Object.isFrozen(warm.evidence.files[0]?.native), true);
  assert.notEqual(warm.evidence.toolDigest, f.descriptor.sha256);
  assert.doesNotMatch(inspect(warm), /Buffer|Uint8Array|https:/);
  assert.equal(JSON.stringify(warm.payload), "{}");
  await writeFile(f.path, "changed");
  const first = cold.payload.takeFiles()?.[0];
  const second = warm.payload.takeFiles()?.[0];
  assert.deepEqual(first?.bytes, f.bytes);
  first.bytes.fill(0);
  assert.deepEqual(second?.bytes, f.bytes);
  assert.equal(warm.payload.takeFiles(), undefined);
  assert.equal(cold.payload.takeFiles(), undefined);
});

test("only a selected platform identity reaches any adapter, and malformed requests fail closed", async (t) => {
  const f = await fixture(t);
  for (const value of [
    f.descriptor,
    { ...selectTool("shfmt", "3.12.0", "linux", "x64") },
    null,
    { url: "https://example.invalid", sha256: "x" },
  ]) {
    assert.deepEqual(await provisionTool(value, f.cache, "allow-upstream"), {
      status: "unavailable",
      code: "unapproved-tool",
    });
  }
  const invalidSignal = Object.create(AbortSignal.prototype);
  assert.equal(
    (await f.provision(f.descriptor, f.cache, "allow-upstream", invalidSignal))
      .status,
    "unavailable",
  );
  assert.deepEqual(
    await f.provision(f.descriptor, f.cache, "enabled" as "allow-upstream"),
    { status: "unavailable", code: "invalid-request" },
  );
  assert.deepEqual(await readdir(f.root), []);
  assert.equal(f.count(), 0);
});

test("forged markers, abandoned stages, corrupt and partial occupants never establish a hit", async (t) => {
  const f = await fixture(t);
  await writeFile(
    join(f.root, "verified.json"),
    JSON.stringify({ verified: true, sha256: f.descriptor.sha256 }),
  );
  await writeFile(join(f.root, ".stage-crashed"), f.bytes);
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "cache-only"), {
    status: "unavailable",
    code: "cache-miss",
  });
  for (const bad of [Buffer.alloc(1), Buffer.alloc(f.bytes.length)]) {
    await writeFile(f.path, bad);
    assert.deepEqual(await f.provision(f.descriptor, f.cache, "cache-only"), {
      status: "unavailable",
      code: "cache-incompatible",
    });
    const result = await f.provision(f.descriptor, f.cache, "allow-upstream");
    assert.equal(result.status, "provisioned");
    assert.equal(result.cache, "rejected");
    assert.deepEqual(result.payload.takeFiles()?.[0]?.bytes, f.bytes);
    assert.deepEqual(await readFile(f.path), bad);
  }
  assert.deepEqual(await readFile(join(f.root, ".stage-crashed")), f.bytes);
});

test("substituted paths, unsafe occupants and cache root permissions", async (t) => {
  const f = await fixture(t);
  const target = join(f.root, "unrelated");
  await writeFile(target, f.bytes);
  await symlink(target, f.path);
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "allow-upstream"), {
    status: "unavailable",
    code: "cache-unsafe",
  });
  assert.equal(f.count(), 0);
  assert.deepEqual(await readFile(target), f.bytes);
  await rm(f.path);
  await link(target, f.path);
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "cache-only"), {
    status: "unavailable",
    code: "cache-incompatible",
  });
  await rm(f.path);
  await mkdir(f.path);
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "cache-only"), {
    status: "unavailable",
    code: "cache-unsafe",
  });
  const alias = join(f.root, "alias");
  await symlink(f.root, alias);
  for (const root of [
    alias,
    join(alias, f.key),
    `${f.root}/../${f.root.split("/").at(-1)}`,
    "relative",
  ]) {
    const result = await f.provision(
      f.descriptor,
      localToolCache(root),
      "allow-upstream",
    );
    assert.deepEqual(result, {
      status: "unavailable",
      code: "cache-unavailable",
    });
  }
  await chmod(f.root, 0o755);
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "cache-only"), {
    status: "unavailable",
    code: "cache-unavailable",
  });
});

test("two concurrent cold acquisitions publish once and keep independent verified payloads", async (t) => {
  const f = await fixture(t);
  const both = Promise.withResolvers<void>();
  let entrants = 0;
  const provision = createToolProvisioner(f.eligible, async () => {
    if (++entrants === 2) both.resolve();
    await both.promise;
    return { ok: true, bytes: f.bytes };
  });
  const results = await Promise.all([
    provision(f.descriptor, f.cache, "allow-upstream"),
    provision(f.descriptor, localToolCache(f.root), "allow-upstream"),
  ]);
  const dispositions = results.map((result) => {
    assert.equal(result.status, "provisioned");
    assert.deepEqual(result.payload.takeFiles()?.[0]?.bytes, f.bytes);
    return result.cache;
  });
  assert.deepEqual(dispositions.sort(), ["occupied", "stored"]);
  assert.deepEqual(await readdir(f.root), [f.key]);
  assert.deepEqual(await readFile(f.path), f.bytes);
});

test("capacity and cancellation cover restore and acquisition through cleanup", async (t) => {
  const f = await fixture(t);
  const wait = Promise.withResolvers<void>();
  const holding: ToolCache = {
    ...f.cache,
    async restore() {
      await wait.promise;
      return { status: "missing" };
    },
  };
  const controller = new AbortController();
  const held = Array.from({ length: provisioningLimits.concurrent }, () =>
    f.provision(f.descriptor, holding, "allow-upstream", controller.signal),
  );
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "cache-only"), {
    status: "unavailable",
    code: "capacity",
  });
  controller.abort("sensitive cancellation details");
  wait.resolve();
  const cancelled = { status: "unavailable", code: "cancelled" };
  for (const result of await Promise.all(held))
    assert.deepEqual(result, cancelled);
  assert.deepEqual(
    await f.provision(
      f.descriptor,
      f.cache,
      "allow-upstream",
      controller.signal,
    ),
    cancelled,
  );
  assert.equal(f.count(), 0);
  const stop = new AbortController();
  const provision = createToolProvisioner(f.eligible, async () => {
    stop.abort("sensitive");
    return { ok: true, bytes: f.bytes };
  });
  assert.deepEqual(
    await provision(f.descriptor, f.cache, "allow-upstream", stop.signal),
    cancelled,
  );
  assert.deepEqual(await readdir(f.root), []);
});

test("cache namespace accounts for retained entries, bytes and stage, bounded reads reject paths", async (t) => {
  const f = await fixture(t);
  const signal = new AbortController().signal;
  for (const key of [
    "../unrelated",
    `${f.key}/foo`,
    "A".repeat(64),
    ".publication",
  ]) {
    await assert.rejects(
      f.cache.restore(key, 10, signal),
      /^Error: cache-unavailable$/,
    );
  }
  const junk = join(f.root, "old");
  await writeFile(junk, "");
  await truncate(junk, provisioningLimits.retainedBytes);
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "allow-upstream"), {
    status: "unavailable",
    code: "cache-unavailable",
  });
  assert.deepEqual(await readdir(f.root), ["old"]);
  await rm(junk);
  await Promise.all(
    Array.from({ length: provisioningLimits.cacheEntries }, (_, i) =>
      writeFile(join(f.root, `old-${i}`), ""),
    ),
  );
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "allow-upstream"), {
    status: "unavailable",
    code: "cache-unavailable",
  });
  assert.equal((await readdir(f.root)).length, provisioningLimits.cacheEntries);
});

test("cancellation with an open stage cleans only the writer's private names", async (t) => {
  const f = await fixture(t);
  const keep = join(f.root, "keep");
  const handle = await open(keep, "wx");
  const prototype = Object.getPrototypeOf(handle);
  await handle.close();
  const controller = new AbortController();
  const original = prototype.write;
  t.mock.method(
    prototype,
    "write",
    async function (this: typeof handle, ...args: unknown[]) {
      const result = await original.apply(this, args);
      controller.abort("private details");
      return result;
    },
  );
  assert.deepEqual(
    await f.provision(
      f.descriptor,
      f.cache,
      "allow-upstream",
      controller.signal,
    ),
    { status: "unavailable", code: "cancelled" },
  );
  assert.deepEqual(await readdir(f.root), ["keep"]);
});

test("cache and acquisition faults are distinct and suppress native diagnostics", async (t) => {
  const f = await fixture(t);
  const fail = async (): Promise<never> => {
    throw new Error("signed-url-or-private-path");
  };
  for (const cache of [
    { ...f.cache, restore: fail },
    { ...f.cache, publish: fail },
  ]) {
    assert.deepEqual(await f.provision(f.descriptor, cache, "allow-upstream"), {
      status: "unavailable",
      code: "cache-unavailable",
    });
  }
  const provision = createToolProvisioner(f.eligible, fail);
  assert.deepEqual(await provision(f.descriptor, f.cache, "allow-upstream"), {
    status: "unavailable",
    code: "acquisition-transport",
  });
  assert.deepEqual(await readdir(f.root), []);
});

test("an undecodable cache filename cannot alias a different quota entry", async (t) => {
  const f = await fixture(t);
  const name = Buffer.concat([Buffer.from(`${f.root}/`), Buffer.from([0xff])]);
  await writeFile(name, "keep");
  await writeFile(join(f.root, "\uFFFD"), "");
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "allow-upstream"), {
    status: "unavailable",
    code: "cache-unavailable",
  });
  assert.deepEqual(await readFile(name), Buffer.from("keep"));
});

test("a substituted stage survives cleanup and can never be published", async (t) => {
  const f = await fixture(t);
  const handle = await open(join(f.root, "probe"), "wx");
  const prototype = Object.getPrototypeOf(handle);
  await handle.close();
  const original = prototype.write;
  let replacement: string | undefined;
  t.mock.method(
    prototype,
    "write",
    async function (this: typeof handle, ...args: unknown[]) {
      const result = await original.apply(this, args);
      const stage = (await readdir(f.root)).find((name) =>
        name.startsWith(".stage-"),
      );
      assert.ok(stage);
      replacement = join(f.root, stage);
      await rm(replacement);
      await writeFile(replacement, "unrelated entry");
      return result;
    },
  );
  assert.deepEqual(await f.provision(f.descriptor, f.cache, "allow-upstream"), {
    status: "unavailable",
    code: "cache-unavailable",
  });
  assert.ok(replacement);
  assert.equal(await readFile(replacement, "utf8"), "unrelated entry");
  assert.ok(!(await readdir(f.root)).includes(f.key));
});

test("matching an acquired or cached digest still requires the selected native format", async (t) => {
  const f = await fixture(t);
  const bytes = Buffer.from("plain data");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const sourceFile = f.descriptor.files[0];
  assert.ok(sourceFile);
  const pin = {
    ...f.descriptor,
    size: bytes.length,
    sha256,
    files: [{ ...sourceFile, size: bytes.length, sha256 }],
  };
  let attempts = 0;
  const provision = createToolProvisioner(
    (v): v is ToolDescriptor => v === pin,
    async () => {
      attempts++;
      return { ok: true, bytes };
    },
  );
  const unavailable = { status: "unavailable", code: "executable-format" };
  assert.deepEqual(
    await provision(pin, f.cache, "allow-upstream"),
    unavailable,
  );
  assert.deepEqual(await readdir(f.root), []);
  await writeFile(join(f.root, planDigest(["tool-cache-v1", pin])), bytes);
  assert.deepEqual(
    await provision(pin, f.cache, "allow-upstream"),
    unavailable,
  );
  assert.equal(attempts, 1);
});

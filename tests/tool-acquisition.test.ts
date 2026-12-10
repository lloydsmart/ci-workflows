import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import https from "node:https";
import { Readable } from "node:stream";
import { test, type TestContext } from "node:test";
import {
  acquireThroughTransport,
  acquireToolArtefact,
  type AcquisitionFailure,
} from "../src/adapters/tool-acquisition.ts";
import {
  toolCatalogue,
  type ToolDescriptor,
} from "../src/core/provisioning/catalogue.ts";
import { provisioningLimits } from "../src/core/provisioning/limits.ts";

const bytes = Buffer.from("an offline transfer fixture");
const pin = {
  url: "https://github.com/example/tool/releases/download/v1.0.0/tool",
  repositoryId: 12345,
  size: bytes.length,
  sha256: createHash("sha256").update(bytes).digest("hex"),
  redirectPolicy: "github-release-asset",
} as const;
const assetUrl =
  "https://release-assets.githubusercontent.com/github-production-release-asset/12345/00000000-abcd-abcd-abcd-000000000000?sig=private-fixture";

function response(
  statusCode = 200,
  headersDistinct: Record<string, string[]> = {},
  chunks: Iterable<Buffer> | AsyncIterable<Buffer> = [bytes],
  complete = true,
) {
  return Object.assign(Readable.from(chunks), {
    statusCode,
    headersDistinct,
    complete,
  });
}

const failed = (code: AcquisitionFailure) => ({ ok: false, code });

test("a released catalogue entry is required by the native download entry point", async () => {
  assert.deepEqual(
    await acquireToolArtefact(pin as ToolDescriptor),
    failed("unapproved-tool"),
  );
  const [approved] = toolCatalogue;
  assert.ok(approved);
  assert.deepEqual(
    await acquireToolArtefact({ ...approved }),
    failed("unapproved-tool"),
  );
});

test("native GETs use explicit TLS and bounded headers on both release hosts", async (t) => {
  if (process.platform !== "linux" || process.arch !== "x64") return t.skip();
  const [approved] = toolCatalogue;
  assert.ok(approved);
  const location = assetUrl.replace("/12345/", `/${approved.repositoryId}/`);
  const requests: { url: URL; options: https.RequestOptions }[] = [];
  t.mock.method(
    https,
    "get",
    (
      url: URL,
      options: https.RequestOptions,
      received: (res: ReturnType<typeof response>) => void,
    ) => {
      requests.push({ url, options });
      received(
        requests.length === 1
          ? response(302, {
              location: [location],
              "set-cookie": ["session=private-fixture"],
            })
          : response(403),
      );
      return new EventEmitter();
    },
  );
  assert.deepEqual(
    await acquireToolArtefact(approved),
    failed("acquisition-transport"),
  );
  assert.deepEqual(
    requests.map(({ url }) => url.href),
    [approved.url, location],
  );
  for (const { options } of requests) {
    assert.equal(options.rejectUnauthorized, true);
    assert.equal(options.maxHeaderSize, provisioningLimits.headerBytes);
    assert.equal(options.insecureHTTPParser, false);
    assert.ok(
      options.agent instanceof https.Agent &&
        options.agent !== https.globalAgent,
    );
    assert.equal(options.agent.options.proxyEnv, undefined);
    assert.equal(options.agent.maxTotalSockets, provisioningLimits.concurrent);
    assert.equal(options.auth, undefined);
    assert.equal(options.key, undefined);
    assert.equal(options.cert, undefined);
    assert.deepEqual(options.headers, {
      Accept: "application/octet-stream",
      "Accept-Encoding": "identity",
      Connection: "close",
    });
  }
});

test("captures and hashes all response bytes with or without a length header", async () => {
  for (const headers of [
    {},
    { "content-length": [String(pin.size)] },
  ] as Record<string, string[]>[]) {
    const body = response(200, headers, [
      bytes.subarray(0, 10),
      bytes.subarray(10),
    ]);
    assert.deepEqual(await acquireThroughTransport(pin, async () => body), {
      ok: true,
      bytes,
    });
    assert.ok(body.destroyed);
  }
});

test("follows a single approved release-asset redirect and discards its body", async () => {
  const locations: string[] = [];
  const first = response(302, {
    location: [assetUrl],
    "set-cookie": ["session=private-fixture"],
  });
  assert.deepEqual(
    await acquireThroughTransport(pin, async (url) => {
      locations.push(url.href);
      return locations.length === 1 ? first : response();
    }),
    { ok: true, bytes },
  );
  assert.deepEqual(locations, [pin.url, assetUrl]);
  assert.ok(first.destroyed);
  assert.equal(first.readableEnded, false);
});

test("refuses unapproved origins, release paths, additional hops and encodings", async () => {
  for (const location of [
    "http://localhost/",
    assetUrl.replace("https:", "http:"),
    assetUrl.replace("https://", "https://user:password@"),
    assetUrl.replace(".com/", ".com.attacker.invalid/"),
    assetUrl.replace(".com/", ".com:444/"),
    assetUrl.replace("12345/", "54321/"),
    assetUrl.replace("12345/", "12345/../12345/"),
    assetUrl.replace("12345/", "12345/%2e%2e/"),
    assetUrl.replace("asset/", "assets/"),
    `${assetUrl}#private`,
    "/relative",
    "",
  ]) {
    let calls = 0;
    assert.deepEqual(
      await acquireThroughTransport(pin, async () => {
        calls++;
        return response(302, { location: [location] });
      }),
      failed("acquisition-redirect"),
    );
    assert.equal(calls, 1);
  }
  assert.deepEqual(
    await acquireThroughTransport(pin, async () =>
      response(302, { location: [assetUrl, assetUrl] }),
    ),
    failed("acquisition-redirect"),
  );
  assert.deepEqual(
    await acquireThroughTransport(
      { ...pin, redirectPolicy: "none" },
      async () => response(302, { location: [assetUrl] }),
    ),
    failed("acquisition-redirect"),
  );
  let calls = 0;
  assert.deepEqual(
    await acquireThroughTransport(pin, async () => {
      calls++;
      return response(302, { location: [assetUrl] });
    }),
    failed("acquisition-redirect"),
  );
  assert.equal(calls, 2);
  for (const body of [
    response(206),
    response(301, { location: [assetUrl] }),
    response(200, { "content-encoding": ["gzip"] }),
  ])
    assert.deepEqual(
      await acquireThroughTransport(pin, async () => body),
      failed("acquisition-transport"),
    );
});

test("enforces pinned size on actual streaming bytes and verifies their digest", async () => {
  const cases: [ReturnType<typeof response>, AcquisitionFailure][] = [
    [response(200, { "content-length": ["123456789"] }), "acquisition-limit"],
    [
      response(200, { "content-length": [String(pin.size - 1)] }),
      "acquisition-incomplete",
    ],
    [response(200, {}, [bytes, Buffer.alloc(1)]), "acquisition-limit"],
    [
      response(200, { "content-length": [String(pin.size)] }, [
        bytes,
        Buffer.alloc(1),
      ]),
      "acquisition-limit",
    ],
    [response(200, {}, [bytes.subarray(1)]), "acquisition-incomplete"],
    [response(200, {}, [bytes], false), "acquisition-incomplete"],
    [response(200, {}, [Buffer.alloc(pin.size)]), "download-integrity"],
  ];
  for (const [body, code] of cases) {
    assert.deepEqual(
      await acquireThroughTransport(pin, async () => body),
      failed(code),
    );
    assert.ok(body.destroyed);
  }
  for (const size of [0, -1, 1.5, NaN, provisioningLimits.downloadBytes + 1]) {
    let opened = false;
    assert.deepEqual(
      await acquireThroughTransport({ ...pin, size }, async () => {
        opened = true;
        return response();
      }),
      failed("acquisition-limit"),
    );
    assert.equal(opened, false);
  }
});

test("connection errors and interrupted streams expose only fixed diagnostics", async () => {
  assert.deepEqual(
    await acquireThroughTransport(pin, async () => {
      throw new Error(assetUrl);
    }),
    failed("acquisition-transport"),
  );
  async function* interrupted() {
    yield bytes.subarray(0, 4);
    throw new Error("private response data");
  }
  assert.deepEqual(
    await acquireThroughTransport(pin, async () =>
      response(200, {}, interrupted()),
    ),
    failed("acquisition-incomplete"),
  );
});

function clock(t: TestContext) {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  return (ms: number) => {
    now += ms;
    t.mock.timers.tick(ms);
  };
}

function untilAbort(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    if (signal.aborted) reject();
    else signal.addEventListener("abort", () => reject(), { once: true });
  });
}

test("caps concurrent acquisitions and cancels without releasing arbitrary reasons", async () => {
  const controller = new AbortController();
  const wait = () =>
    acquireThroughTransport(
      pin,
      (_, signal) => untilAbort(signal),
      controller.signal,
    );
  const pending = Array.from({ length: provisioningLimits.concurrent }, wait);
  assert.deepEqual(await wait(), failed("acquisition-capacity"));
  controller.abort("sensitive reason");
  for (const outcome of await Promise.all(pending))
    assert.deepEqual(outcome, failed("acquisition-cancelled"));
  assert.deepEqual(await wait(), failed("acquisition-cancelled"));
  assert.deepEqual(await acquireThroughTransport(pin, async () => response()), {
    ok: true,
    bytes,
  });
});

test("header deadline aborts a request still waiting for a connection or response", async (t) => {
  const advance = clock(t);
  const outcome = acquireThroughTransport(pin, (_, signal) =>
    untilAbort(signal),
  );
  advance(provisioningLimits.connectMs);
  assert.deepEqual(await outcome, failed("acquisition-timeout"));
});

test("total transfer deadline includes redirects and destroys stalled bodies", async (t) => {
  const advance = clock(t);
  let began!: () => void;
  const reading = new Promise<void>((resolve) => {
    began = resolve;
  });
  let body: ReturnType<typeof response> | undefined;
  let hops = 0;
  const outcome = acquireThroughTransport(pin, async (_, signal) => {
    hops++;
    advance(provisioningLimits.connectMs - 1);
    if (hops === 1) return response(302, { location: [assetUrl] });
    async function* stall() {
      yield bytes.subarray(0, 4);
      began();
      await untilAbort(signal);
    }
    body = response(200, {}, stall());
    return body;
  });
  await reading;
  advance(
    provisioningLimits.transferMs - 2 * (provisioningLimits.connectMs - 1),
  );
  assert.deepEqual(await outcome, failed("acquisition-timeout"));
  assert.ok(body?.destroyed);
});

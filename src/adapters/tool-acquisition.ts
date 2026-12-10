import { createHash } from "node:crypto";
import https from "node:https";
import { debuglog } from "node:util";
import { isMainThread } from "node:worker_threads";
import {
  isApprovedTool,
  type ToolDescriptor,
} from "../core/provisioning/catalogue.ts";
import { provisioningLimits } from "../core/provisioning/limits.ts";

export type AcquisitionFailure =
  | "unapproved-tool"
  | "unsupported-host"
  | "acquisition-capacity"
  | "acquisition-cancelled"
  | "acquisition-timeout"
  | "acquisition-transport"
  | "acquisition-redirect"
  | "acquisition-incomplete"
  | "acquisition-limit"
  | "download-integrity";

export type AcquisitionResult =
  | { readonly ok: true; readonly bytes: Buffer }
  | { readonly ok: false; readonly code: AcquisitionFailure };

type DownloadPin = Pick<
  ToolDescriptor,
  "url" | "repositoryId" | "redirectPolicy" | "size" | "sha256"
>;

interface Response extends AsyncIterable<Uint8Array> {
  readonly statusCode?: number | undefined;
  readonly headersDistinct: Record<string, string[] | undefined>;
  readonly complete: boolean;
  destroy(): void;
}

// The trusted transport owns the request and must destroy it on abort,
// including while waiting for DNS, TLS, response headers or body bytes.
type Open = (url: URL, signal: AbortSignal) => Promise<Response>;

const agent = new https.Agent({
  keepAlive: false,
  maxCachedSessions: 0,
  maxSockets: provisioningLimits.concurrent,
  maxTotalSockets: provisioningLimits.concurrent,
});
const nativeOpen: Open = (url, signal) =>
  new Promise((resolve, reject) => {
    const request = https.get(
      url,
      {
        agent,
        signal,
        rejectUnauthorized: true,
        maxHeaderSize: provisioningLimits.headerBytes,
        insecureHTTPParser: false,
        headers: {
          Accept: "application/octet-stream",
          "Accept-Encoding": "identity",
          Connection: "close",
        },
      },
      resolve,
    );
    request.once("error", reject);
    // Also settle on a closed connection that produced no ordinary response.
    request.once("close", () => reject());
  });

function redirect(location: string | undefined, pin: DownloadPin) {
  if (
    pin.redirectPolicy !== "github-release-asset" ||
    !location ||
    location.length > provisioningLimits.headerBytes ||
    /[^\x21-\x7e]|[#\\]/u.test(location)
  )
    return undefined;
  const origin = "https://release-assets.githubusercontent.com";
  const prefix = `${origin}/github-production-release-asset/${pin.repositoryId}/`;
  if (!location.startsWith(prefix)) return undefined;
  const asset = location.slice(prefix.length).split("?", 1)[0];
  if (!asset || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u.test(asset))
    return undefined;
  return new URL(location);
}

const failure = (code: AcquisitionFailure) => ({ ok: false, code }) as const;

async function capture(
  response: Response,
  pin: DownloadPin,
  stopped: () => AcquisitionFailure | undefined,
): Promise<AcquisitionResult> {
  const headers = response.headersDistinct;
  const encoding = headers["content-encoding"];
  if (encoding && (encoding.length !== 1 || encoding[0] !== "identity"))
    return failure("acquisition-transport");
  const length = headers["content-length"];
  if (length && (length.length !== 1 || length[0] !== String(pin.size))) {
    return failure(
      Number(length[0]) > pin.size
        ? "acquisition-limit"
        : "acquisition-incomplete",
    );
  }
  const bytes = Buffer.alloc(pin.size);
  const hash = createHash("sha256");
  let count = 0;
  try {
    for await (const chunk of response) {
      const stop = stopped();
      if (stop) return failure(stop);
      if (chunk.length > bytes.length - count)
        return failure("acquisition-limit");
      bytes.set(chunk, count);
      hash.update(bytes.subarray(count, count + chunk.length));
      count += chunk.length;
    }
  } catch {
    return failure(stopped() ?? "acquisition-incomplete");
  }
  const stop = stopped();
  if (stop) return failure(stop);
  if (!response.complete || count !== pin.size)
    return failure("acquisition-incomplete");
  if (hash.digest("hex") !== pin.sha256) return failure("download-integrity");
  return { ok: true, bytes };
}

let occupied = 0;

// A supplied transport permits deterministic offline exercises of the same
// redirect, deadline and byte processing. Only acquireToolArtefact has
// access to the native transport.
export async function acquireThroughTransport(
  pin: DownloadPin,
  open: Open,
  signal?: AbortSignal,
): Promise<AcquisitionResult> {
  if (
    !Number.isSafeInteger(pin.size) ||
    pin.size <= 0 ||
    pin.size > provisioningLimits.downloadBytes
  )
    return failure("acquisition-limit");
  if (occupied >= provisioningLimits.concurrent)
    return failure("acquisition-capacity");
  const caller = signal && AbortSignal.any([signal]);
  if (caller?.aborted) return failure("acquisition-cancelled");
  const deadline = performance.now() + provisioningLimits.transferMs;
  const controller = new AbortController();
  const abort = () => controller.abort();
  function stopped(): AcquisitionFailure | undefined {
    if (caller?.aborted) return "acquisition-cancelled";
    if (controller.signal.aborted || performance.now() >= deadline)
      return "acquisition-timeout";
    return undefined;
  }

  occupied++;
  caller?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, provisioningLimits.transferMs);
  try {
    let url = new URL(pin.url);
    let followed = false;
    for (;;) {
      const connectDeadline = performance.now() + provisioningLimits.connectMs;
      const connectTimer = setTimeout(abort, provisioningLimits.connectMs);
      let response: Response;
      try {
        response = await open(url, controller.signal);
      } finally {
        clearTimeout(connectTimer);
      }
      try {
        const stop = stopped();
        if (stop) return failure(stop);
        if (performance.now() >= connectDeadline)
          return failure("acquisition-timeout");
        if (response.statusCode === 200)
          return await capture(response, pin, stopped);
        if (response.statusCode === 302) {
          const locations = response.headersDistinct.location;
          const next =
            !followed && locations?.length === 1 && redirect(locations[0], pin);
          if (!next) return failure("acquisition-redirect");
          url = next;
          followed = true;
          continue;
        }
        return failure("acquisition-transport");
      } finally {
        // Redirect and error responses are never drained or exposed.
        response.destroy();
      }
    }
  } catch {
    return failure(stopped() ?? "acquisition-transport");
  } finally {
    clearTimeout(timer);
    caller?.removeEventListener("abort", abort);
    occupied--;
  }
}

const debugChannels = ["http", "https", "net", "tls", "stream"].map((channel) =>
  debuglog(channel),
);

export async function acquireToolArtefact(
  descriptor: ToolDescriptor,
  signal?: AbortSignal,
): Promise<AcquisitionResult> {
  if (!isApprovedTool(descriptor)) return failure("unapproved-tool");
  if (
    process.platform !== "linux" ||
    process.arch !== "x64" ||
    !isMainThread ||
    !process.versions.node.startsWith("24.") ||
    debugChannels.some((channel) => channel.enabled)
  )
    return failure("unsupported-host");
  try {
    return await acquireThroughTransport(descriptor, nativeOpen, signal);
  } catch {
    return failure("acquisition-transport");
  }
}

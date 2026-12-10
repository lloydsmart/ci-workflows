// A trusted Linux coordinator shares these ceilings across all tool requests.
export const provisioningLimits = Object.freeze({
  concurrent: 2,
  connectMs: 10_000,
  transferMs: 60_000,
  headerBytes: 16 * 1024,
  downloadBytes: 32 * 1024 * 1024,
  processingMs: 5_000,
  cacheMs: 5_000,
  cacheEntries: 64,
  retainedBytes: 128 * 1024 * 1024,
  decompressedBytes: 64 * 1024 * 1024,
  entries: 512,
  fileBytes: 32 * 1024 * 1024,
  files: 8,
});

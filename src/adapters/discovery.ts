import { discover } from "../core/discovery/index.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";

const utf8 = new TextDecoder("utf-8", { fatal: true });
export function discoverSnapshot(
  snapshot: RepositorySnapshot,
  byteBudget?: number,
) {
  return discover(snapshot, (bytes) => utf8.decode(bytes), byteBudget);
}

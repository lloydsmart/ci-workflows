import { createHash } from "node:crypto";

// Internal encoding v1: compact JSON, keys in UTF-16 code-unit order,
// ordered arrays, UTF-8, safe integers only. Stream to a bounded hash so a
// large target cannot require a second full serialisation in memory.
export function planDigest(value: unknown): string {
  const hash = createHash("sha256");
  const limit = 32 * 1024 * 1024;
  let remaining = limit;
  let nodes = 0;
  function write(token: string) {
    remaining -= Buffer.byteLength(token);
    if (remaining < 0) throw new Error("Planning evidence exceeds byte limit");
    hash.update(token);
  }
  function string(value: string) {
    if (value.length > remaining || !value.isWellFormed())
      throw new Error("Invalid planning string");
    write(JSON.stringify(value));
  }
  function field(record: object, key: string): unknown {
    const entry = Object.getOwnPropertyDescriptor(record, key);
    if (!entry?.enumerable || !Object.hasOwn(entry, "value"))
      throw new Error("Invalid planning field");
    return entry.value;
  }
  function encode(item: unknown, depth: number) {
    if (++nodes > 2_000_000 || depth > 64)
      throw new Error("Planning evidence exceeds structural limits");
    if (typeof item === "string") return string(item);
    if (
      item === null ||
      typeof item === "boolean" ||
      (typeof item === "number" &&
        Number.isSafeInteger(item) &&
        !Object.is(item, -0))
    )
      return write(JSON.stringify(item));
    if (Array.isArray(item)) {
      if (
        item.length > 2_000_000 - nodes ||
        Reflect.ownKeys(item).length !== item.length + 1
      )
        throw new Error("Invalid planning array");
      write("[");
      for (let i = 0; i < item.length; i++) {
        if (i) write(",");
        encode(field(item, String(i)), depth + 1);
      }
      return write("]");
    }
    if (
      typeof item !== "object" ||
      (Object.getPrototypeOf(item) !== Object.prototype &&
        Object.getPrototypeOf(item) !== null)
    )
      throw new Error("Invalid planning evidence");
    write("{");
    const keys = Object.keys(item);
    if (
      keys.length > 2_000_000 - nodes ||
      Reflect.ownKeys(item).length !== keys.length
    )
      throw new Error("Invalid planning fields");
    for (const [index, key] of keys.sort().entries()) {
      if (index) write(",");
      string(key);
      write(":");
      encode(field(item, key), depth + 1);
    }
    write("}");
  }
  encode(value, 0);
  return hash.digest("hex");
}

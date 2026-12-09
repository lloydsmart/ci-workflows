import { objectId, type TreeEntry } from "../core/revision.ts";

const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function decodeUtf8(bytes: Buffer): string {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new Error("Unsupported non-UTF-8 Git path");
  }
}

// -r -t emits each directory before its contents, including empty trees.
export function parseTree(
  bytes: Buffer,
  width: number,
  maxEntries = Infinity,
): TreeEntry[] {
  const entries: TreeEntry[] = [];
  const seen = new Set<string>();
  const directories = new Set([""]);
  let offset = 0;
  while (offset < bytes.length) {
    if (entries.length >= maxEntries)
      throw new Error("Snapshot entry limit exceeded");
    const end = bytes.indexOf(0, offset);
    const tab = bytes.indexOf(9, offset);
    if (end < 0 || tab < offset || tab >= end)
      throw new Error("Malformed Git tree record");
    const fields = bytes.toString("latin1", offset, tab).split(" ");
    const [mode, type, name] = fields;
    const oid = objectId(name);
    if (fields.length !== 3 || !oid || oid.length !== width)
      throw new Error("Invalid tree object identity");
    const path = decodeUtf8(bytes.subarray(tab + 1, end));
    const slash = path.lastIndexOf("/");
    const leaf = path.slice(slash + 1);
    const parent = slash < 0 ? "" : path.slice(0, slash);
    if (
      !leaf ||
      leaf === "." ||
      leaf === ".." ||
      path.startsWith("/") ||
      seen.has(path) ||
      !directories.has(parent)
    )
      throw new Error("Invalid or duplicate Git tree path");
    seen.add(path);
    if (mode === "040000" && type === "tree") {
      directories.add(path);
      entries.push({ path, oid, mode, type });
    } else if (mode === "160000" && type === "commit")
      entries.push({ path, oid, mode, type });
    else if (
      (mode === "100644" || mode === "100755" || mode === "120000") &&
      type === "blob"
    )
      entries.push({ path, oid, mode, type });
    else throw new Error("Unexpected Git tree mode or type");
    offset = end + 1;
  }
  return entries;
}

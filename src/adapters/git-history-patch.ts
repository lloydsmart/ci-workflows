// Host-only interpretation of Git's zero-context, two-blob diff. Check all
// changed lines AND the intervening and trailing unchanged regions against
// independently rehashed objects. No log headers or candidate paths to parse.
import { decodeUtf8 } from "./git-tree.ts";

function invalid(): never {
  throw new Error("history-patch-incomplete");
}

function lines(bytes: Buffer) {
  return decodeUtf8(bytes).match(/[^\n]*\n|[^\n]+$/gu) ?? [];
}

export function addedHunks(
  before: { id: string; bytes: Buffer },
  after: { id: string; bytes: Buffer },
  patch: Buffer,
) {
  const old = lines(before.bytes);
  const next = lines(after.bytes);
  const records = lines(patch);
  const a = before.id,
    b = after.id;
  let i = 0,
    left = 0,
    right = 0;
  for (const expected of [
    `diff --git a/${a} b/${b}`,
    `index ${a}..${b} 100644`,
    `--- a/${a}`,
    `+++ b/${b}`,
  ])
    if (records[i++] !== `${expected}\n`) invalid();
  function match(op: string, expected: string | undefined) {
    if (expected === undefined) invalid();
    const lf = expected.endsWith("\n");
    if (
      records[i++] !== op + expected + (lf ? "" : "\n") ||
      (!lf && records[i++] !== "\\ No newline at end of file\n")
    )
      invalid();
  }
  function unchanged(end: number) {
    if (end < left || end > old.length) invalid();
    while (left < end) if (old[left++] !== next[right++]) invalid();
  }
  const hunks = [];
  while (i < records.length) {
    const header =
      /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: [^\n]*)?\n$/u.exec(
        records[i++] ?? "",
      );
    if (!header) invalid();
    const minus = Number(header[2] ?? 1),
      plus = Number(header[4] ?? 1);
    const start = Number(header[3]);
    unchanged(Number(header[1]) - Number(minus > 0));
    if (
      right !== start - Number(plus > 0) ||
      (!minus && !plus) ||
      left + minus > old.length ||
      right + plus > next.length
    )
      invalid();
    for (let j = 0; j < minus; j++) match("-", old[left++]);
    const offset = right;
    for (let j = 0; j < plus; j++) match("+", next[right++]);
    hunks.push({
      start,
      bytes: Buffer.from(next.slice(offset, right).join("")),
    });
  }
  unchanged(old.length);
  if (right !== next.length || !hunks.length) invalid();
  return hunks;
}

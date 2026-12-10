import type { NativeImage } from "../core/provisioning/evidence.ts";

// The load image is inspected as data. No kernel loader or interpreter runs.
const interpreters = [
  "/lib64/ld-linux-x86-64.so.2",
  "/lib/ld-musl-x86_64.so.1",
] as const;

export function inspectNativeImage(bytes: Buffer): NativeImage | null {
  if (
    bytes.length < 64 ||
    bytes.readUInt32BE(0) !== 0x7f454c46 ||
    bytes[4] !== 2 || // ELFCLASS64
    bytes[5] !== 1 || // little endian
    bytes[6] !== 1 ||
    (bytes[7] !== 0 && bytes[7] !== 3) || // System V or Linux
    !bytes.subarray(8, 16).every((byte) => byte === 0) ||
    ![2, 3].includes(bytes.readUInt16LE(16)) || // ET_EXEC or ET_DYN
    bytes.readUInt16LE(18) !== 62 || // EM_X86_64
    bytes.readUInt32LE(20) !== 1 ||
    bytes.readUInt32LE(48) !== 0 ||
    bytes.readUInt16LE(52) !== 64 ||
    bytes.readUInt16LE(54) !== 56
  )
    return null;

  const entry = bytes.readBigUInt64LE(24);
  const table = bytes.readBigUInt64LE(32);
  const count = bytes.readUInt16LE(56);
  const length = BigInt(bytes.length);
  if (
    !entry ||
    table < 64n ||
    count < 1 ||
    count > 128 ||
    table + BigInt(count * 56) > length
  )
    return null;

  let executableEntry = false;
  let dynamic = false;
  let interpreter: NativeImage["interpreter"] = null;
  let lastLoad: bigint | null = null;
  for (let i = 0; i < count; i++) {
    const header = Number(table) + 56 * i;
    const type = bytes.readUInt32LE(header);
    if (type === 0) continue;
    const flags = bytes.readUInt32LE(header + 4);
    const offset = bytes.readBigUInt64LE(header + 8);
    const address = bytes.readBigUInt64LE(header + 16);
    const size = bytes.readBigUInt64LE(header + 32);
    const memory = bytes.readBigUInt64LE(header + 40);
    if (size && offset + size > length) return null;
    if (type === 1) {
      const alignment = bytes.readBigUInt64LE(header + 48);
      if (
        size > memory ||
        address + memory > 1n << 64n ||
        (lastLoad !== null && address < lastLoad) ||
        (address - offset) % 4096n !== 0n ||
        (alignment > 1n &&
          ((alignment & (alignment - 1n)) !== 0n ||
            (address - offset) % alignment !== 0n))
      )
        return null;
      lastLoad = address;
      if (flags & 1 && entry >= address && entry < address + size)
        executableEntry = true;
    } else if (type === 2) {
      if (dynamic || !size || size % 16n !== 0n) return null;
      dynamic = true;
    } else if (type === 3) {
      if (interpreter || lastLoad !== null || !size || size > 128n) return null;
      const value = bytes.toString(
        "latin1",
        Number(offset),
        Number(offset + size),
      );
      const known = interpreters.find((path) => value === `${path}\0`);
      if (!known) return null;
      interpreter = known;
    }
  }
  return executableEntry
    ? { format: "elf64-x86_64", interpreter, dynamic }
    : null;
}

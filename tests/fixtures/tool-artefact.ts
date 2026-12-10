// A synthetic, never-executed ELF load image. Its entry is in a file-backed
// segment. All bytes beyond the fixture metadata are zero.
export function nativeFixture(interpreter?: string): Buffer {
  const bytes = Buffer.alloc(512);
  bytes.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1]);
  bytes.writeUInt16LE(2, 16);
  bytes.writeUInt16LE(62, 18);
  bytes.writeUInt32LE(1, 20);
  bytes.writeBigUInt64LE(0x400180n, 24);
  bytes.writeBigUInt64LE(64n, 32);
  bytes.writeUInt16LE(64, 52);
  bytes.writeUInt16LE(56, 54);
  bytes.writeUInt16LE(interpreter ? 3 : 1, 56);
  let header = 64;
  if (interpreter) {
    bytes.writeUInt32LE(3, header);
    bytes.writeBigUInt64LE(256n, header + 8);
    bytes.writeBigUInt64LE(BigInt(interpreter.length + 1), header + 32);
    bytes.write(interpreter, 256, "latin1");
    header += 56;
  }
  bytes.writeUInt32LE(1, header);
  bytes.writeUInt32LE(5, header + 4);
  bytes.writeBigUInt64LE(0x400000n, header + 16);
  bytes.writeBigUInt64LE(BigInt(bytes.length), header + 32);
  bytes.writeBigUInt64LE(BigInt(bytes.length), header + 40);
  bytes.writeBigUInt64LE(4096n, header + 48);
  if (interpreter) {
    header += 56;
    bytes.writeUInt32LE(2, header);
    bytes.writeBigUInt64LE(400n, header + 8);
    bytes.writeBigUInt64LE(16n, header + 32);
    bytes.writeBigUInt64LE(16n, header + 40);
  }
  return bytes;
}

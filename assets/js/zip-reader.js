(function (T) {
  "use strict";

  const maxEntryBytes = 5 * 1024 * 1024;
  const invalid = () => new Error("El archivo ZIP está dañado o incompleto.");
  const zip64 = () => new Error("Los archivos ZIP64 no son compatibles.");
  const tooLarge = () => new Error("El ZIP contiene un archivo de más de 5 MB descomprimido.");
  const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }

  async function inflate(bytes, size) {
    if (typeof DecompressionStream !== "function") {
      throw new Error("Este navegador no admite ZIP comprimidos.");
    }
    let decompressor;
    try { decompressor = new DecompressionStream("deflate-raw"); }
    catch { throw new Error("Este navegador no admite ZIP comprimidos."); }
    const stream = new Blob([bytes]).stream().pipeThrough(decompressor);
    const reader = stream.getReader();
    const output = new Uint8Array(size);
    let offset = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (offset + value.length > maxEntryBytes) throw tooLarge();
        if (offset + value.length > size) throw invalid();
        output.set(value, offset);
        offset += value.length;
      }
      if (offset !== size) throw invalid();
      return output;
    } catch (error) {
      await reader.cancel().catch(() => {});
      if (error instanceof Error && (error.message === tooLarge().message || error.message === invalid().message)) throw error;
      throw invalid();
    } finally {
      reader.releaseLock();
    }
  }

  function readZip(buffer) {
    const bytes = new Uint8Array(buffer);
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u16 = offset => data.getUint16(offset, true);
    const u32 = offset => data.getUint32(offset, true);
    const endSignature = 0x06054b50;
    const minimum = Math.max(0, bytes.length - 22 - 0xffff);
    let end = bytes.length - 22;
    while (end >= minimum && (u32(end) !== endSignature || end + 22 + u16(end + 20) !== bytes.length)) end--;
    if (end < minimum) throw invalid();

    const count = u16(end + 10), length = u32(end + 12), start = u32(end + 16);
    if (count === 0xffff || length === 0xffffffff || start === 0xffffffff ||
      (end >= 20 && u32(end - 20) === 0x07064b50)) throw zip64();
    if (u16(end + 4) || u16(end + 6) || u16(end + 8) !== count) {
      throw new Error("Los archivos ZIP divididos en varias partes no son compatibles.");
    }
    if (count > 300) throw new Error("El ZIP contiene más de 300 entradas.");
    if (start + length !== end) throw invalid();

    function checkExtra(offset, size) {
      const limit = offset + size;
      while (offset < limit) {
        if (offset + 4 > limit) throw invalid();
        const id = u16(offset), extraLength = u16(offset + 2);
        if (id === 1) throw zip64();
        offset += 4 + extraLength;
        if (offset > limit) throw invalid();
      }
    }

    const files = [];
    const seen = new Set();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let cursor = start;
    for (let index = 0; index < count; index++) {
      if (cursor + 46 > end || u32(cursor) !== 0x02014b50) throw invalid();
      const flags = u16(cursor + 8), method = u16(cursor + 10), checksum = u32(cursor + 16);
      const packed = u32(cursor + 20), size = u32(cursor + 24), local = u32(cursor + 42);
      const nameLength = u16(cursor + 28), extraLength = u16(cursor + 30);
      const nameStart = cursor + 46;
      const next = nameStart + nameLength + extraLength + u16(cursor + 32);
      if (next > end || !nameLength || u16(cursor + 34)) throw invalid();
      if (size === 0xffffffff || packed === 0xffffffff || local === 0xffffffff) throw zip64();
      checkExtra(nameStart + nameLength, extraLength);
      if (flags & 0x2041) throw new Error("Los archivos ZIP cifrados no son compatibles.");
      if (method !== 0 && method !== 8) throw new Error("El ZIP usa un método de compresión incompatible.");
      if (size > maxEntryBytes) throw tooLarge();

      let name;
      const nameBytes = bytes.subarray(nameStart, nameStart + nameLength);
      try {
        if (!(flags & 0x800) && nameBytes.some(value => value > 127)) throw invalid();
        name = decoder.decode(nameBytes);
      } catch { throw new Error("El ZIP contiene un nombre que no está en UTF-8."); }
      if (name.startsWith("/") || /[\u0000-\u001f\\]/.test(name) || name.split("/").includes("..") || seen.has(name)) throw invalid();
      seen.add(name);
      cursor = next;

      if (local + 30 > start || u32(local) !== 0x04034b50 ||
        u16(local + 6) !== flags || u16(local + 8) !== method || u16(local + 26) !== nameLength) throw invalid();
      const localExtra = u16(local + 28), offset = local + 30 + nameLength + localExtra;
      if (offset + packed > start || (method === 0 && size !== packed)) throw invalid();
      if (nameBytes.some((byte, i) => bytes[local + 30 + i] !== byte)) throw invalid();
      checkExtra(local + 30 + nameLength, localExtra);
      if (name.endsWith("/")) continue;

      files.push({ name, size, async read() {
        const stored = bytes.subarray(offset, offset + packed);
        const result = method === 0 ? stored : await inflate(stored, size);
        if (crc32(result) !== checksum) throw invalid();
        return method === 0 ? result.slice() : result;
      } });
    }
    if (cursor !== end) throw invalid();
    return files;
  }

  T.readZip = readZip;
})(globalThis.TexNotes);

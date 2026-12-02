import test from "node:test";
import assert from "node:assert/strict";
import { crc32, deflateRawSync } from "node:zlib";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes([
  "block-types.js", "block-tree.js", "references.js", "file-download.js", "versions.js",
  "zip-reader.js", "overleaf-sync.js",
], { TextDecoder, Blob, DecompressionStream });

function zip(rows) {
  const files = [], directory = [];
  let offset = 0;
  for (const { name, text = "", method = 0, flags = 0x800, size } of rows) {
    const filename = Buffer.from(name), contents = Buffer.from(text);
    const packed = method === 8 ? deflateRawSync(contents) : contents;
    const local = Buffer.alloc(30), central = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0);
    central.writeUInt32LE(0x02014b50, 0);
    for (const [header, start] of [[local, 6], [central, 8]]) {
      header.writeUInt16LE(flags, start);
      header.writeUInt16LE(method, start + 2);
      header.writeUInt32LE(crc32(contents), start + 8);
      header.writeUInt32LE(packed.length, start + 12);
      header.writeUInt32LE(size ?? contents.length, start + 16);
      header.writeUInt16LE(filename.length, start + 20);
    }
    central.writeUInt32LE(offset, 42);
    files.push(local, filename, packed);
    directory.push(central, filename);
    offset += local.length + filename.length + packed.length;
  }
  const end = Buffer.alloc(22), entries = Buffer.concat(directory);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(rows.length, 8);
  end.writeUInt16LE(rows.length, 10);
  end.writeUInt32LE(entries.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...files, entries, end]);
}

test("el ZIP lee contenido almacenado y deflate con rutas UTF-8 e ignora carpetas", async () => {
  const files = T.readZip(zip([
    { name: "main.tex", text: "alfa", flags: 0 },
    { name: "imágenes/" },
    { name: "imágenes/ñ.txt", method: 8, text: "Revisión\n🙂" },
  ]));
  assert.deepEqual(Array.from(files, file => file.name), ["main.tex", "imágenes/ñ.txt"]);
  assert.equal(Buffer.from(await files[0].read()).toString(), "alfa");
  assert.equal(Buffer.from(await files[1].read()).toString(), "Revisión\n🙂");
});

test("el ZIP rechaza cifrado, ZIP64, exceso de tamaño o entradas y datos corruptos", async () => {
  assert.throws(() => T.readZip(zip([{ name: "main.tex", flags: 1 }])), /cifrados/);
  assert.throws(() => T.readZip(zip([{ name: "main.tex", size: 0xffffffff }])), /ZIP64/);
  assert.throws(() => T.readZip(zip([{ name: "main.tex", size: 6 * 1024 ** 2 }])), /más de 5 MB/);
  assert.throws(() => T.readZip(zip(Array.from({ length: 301 }, (_, i) => ({ name: String(i) })))), /más de 300 entradas/);
  const corrupt = zip([{ name: "main.tex", text: "alfa" }]);
  corrupt[38] ^= 1;
  await assert.rejects(T.readZip(corrupt)[0].read(), /dañado/);
  assert.throws(() => T.readZip(corrupt.subarray(0, -6)), /dañado/);
});

const documentId = "d00000001";
const date = "2026-12-01T20:00:00.000Z";
const oldDate = "2026-12-01T19:00:00.000Z";
const tex = "\\documentclass{article}\n% documento";
const state = title => ({ documentId, metadata: { title }, blocks: [] });
const makeProject = (snapshot, content, when) => JSON.parse(T.overleafPackage(snapshot, content, when).files[1].text);

function uploaded(name, bytes) {
  const buffer = Buffer.from(bytes);
  return { name, size: buffer.length,
    arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length) };
}

test("al traer archivos, se prioriza el nombre del recibo, después main.tex y luego documentclass", async () => {
  const project = makeProject({ ...state("Recibido"), overleaf: {
    url: "https://www.overleaf.com/project/0123456789abcdef01234567", file: "curso.tex",
  } }, tex, date);
  const result = await T.readOverleafFiles([uploaded("project.zip", zip([
    { name: "fuente/main.tex", text: "otro" },
    { name: "fuente/notas.json", text: JSON.stringify(project) },
    { name: "fuente/curso.tex", text: tex },
    { name: "figura.png" },
  ]))]);
  assert.equal(result.tex, tex);
  assert.equal(result.archivo, "fuente/curso.tex");
  assert.deepEqual(Array.from(result.extra), ["fuente/main.tex", "figura.png"]);
  const main = await T.readOverleafFiles([uploaded("project.zip", zip([
    { name: "main.tex", text: tex },
    { name: "auxiliar.tex", text: "contenido" },
  ]))]);
  assert.equal(main.archivo, "main.tex");
  const pair = await T.readOverleafFiles([
    uploaded("otro.tex", tex), uploaded("notas.json", JSON.stringify(project)),
  ]);
  assert.equal(pair.archivo, "otro.tex");
  await assert.rejects(T.readOverleafFiles([uploaded("notas.json", "{}")]), /selecciona juntos/);
  await assert.rejects(T.readOverleafFiles([uploaded("project.zip", zip([
    { name: "a.tex", text: tex }, { name: "b.tex", text: tex },
  ]))]), /varios documentos/);
});

test("traer de Overleaf identifica las copias y detecta las ediciones LaTeX por separado", () => {
  const base = state("Base"), local = state("Local"), incoming = state("En Overleaf");
  const receipt = { tex, enviadoEn: oldDate, versionId: "version" };
  const inspect = (project, snapshot, actual = tex, known = receipt) =>
    T.inspectOverleaf({ project, tex: actual, extra: [] }, snapshot, known, base);
  const project = makeProject(incoming, tex, date);
  assert.equal(inspect(null, local).kind, "unknown");
  assert.equal(inspect(null, local, tex + "%", null).edited, false);
  assert.equal(inspect(null, local, tex + "%").edited, true);
  assert.equal(inspect({ ...project, documentId: "d00000002" }, local).kind, "other");
  assert.equal(inspect(project, incoming).kind, "current");
  assert.equal(inspect(project, incoming, tex + "%").edited, true);
  assert.equal(inspect(project, base).kind, "continue");
  assert.equal(inspect(project, local).kind, "conflict");
  assert.equal(inspect(makeProject(base, tex, oldDate), local).kind, "local");
});

/** Uso: node bin/catalogo-paquetes.mjs texlive.tlpdb URL FECHA > assets/js/packages/catalog.file.js */
import { readFileSync } from "node:fs";

const [input, fuente, generatedAt = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
if (!input || !fuente || !/^\d{4}-\d\d-\d\d$/.test(generatedAt)) {
  throw new Error("Indica el archivo texlive.tlpdb, su URL de origen y, opcionalmente, la fecha ISO.");
}
const database = readFileSync(input, "utf8");
const texlive = /^depend release\/(\d{4})$/m.exec(database)?.[1];
if (!texlive) throw new Error("No se encontró la versión de TeX Live.");
const packages = new Map();
for (const record of database.split(/\r?\n\r?\n/)) {
  const distribution = /^name ([\w.+-]+)$/m.exec(record)?.[1];
  const runtime = /^runfiles[^\n]*\n((?: [^\n]*\n?)*)/m.exec(record)?.[1] || "";
  if (!distribution) continue;
  for (const match of runtime.matchAll(/^ .*\/([a-z0-9][a-z0-9-]{0,63})\.sty$/gim)) {
    const style = match[1];
    if (!packages.has(style) || distribution === style) packages.set(style, distribution);
  }
}
if (!packages.size) throw new Error("La base no contiene archivos .sty.");
const entries = Object.fromEntries([...packages].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
console.log("/** Generado por bin/catalogo-paquetes.mjs a partir de texlive.tlpdb. */");
console.log("globalThis.TexNotes.TEXLIVE_CATALOG = Object.freeze(" + JSON.stringify({ fuente, texlive, generatedAt }) + ");");
console.log("globalThis.TexNotes.TEXLIVE_PACKAGES = Object.freeze(" + JSON.stringify(entries) + ");");

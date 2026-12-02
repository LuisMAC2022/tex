import test from "node:test";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes(["block-types.js", "block-tree.js", "outline.js", "build-document.js",
  "latex-generator.js", "math-symbols.js", "math-preview.js", "list-outline.js", "cross-references.js",
  "references.js", "content-check.js", "completion.js", "config-parts.js", "versions.js", "packages/manager.js"]);
const plain = value => structuredClone(value);
const declared = (id, options = [], source = "ctan") => ({ id, source, enabled: true, options });
const cleveref = declared("cleveref", ["capitalise"], "native");
const packages = (...entries) => ({ ...T.normalizePackages(), declared: entries });
const lesson = { metadata: { title: "Prueba" }, blocks: [{ type: "text", content: "\\href{u}{v} \\citep{r}" }] };

test("el plan solo emite paquetes activos válidos y conserva el orden canónico", () => {
  const state = { ...lesson, packages: packages(
    cleveref, declared("geometry", ["margin=2cm"]), { ...declared("xcolor"), slot: "afterLinks" },
    declared("babel", ["english"]), declared("natbib"), declared("hyperref"), declared("geometry"),
    { ...declared("cancel"), enabled: false }, declared("fontspec"), declared("biblatex"),
  ) };
  const latex = T.generateLatex(state);
  const lines = latex.match(/^\\usepackage.+/gm);
  assert.deepEqual(lines.slice(-5), [
    "\\usepackage[numbers,square,sort&compress]{natbib}", "\\usepackage[margin=2cm]{geometry}",
    "\\usepackage[hidelinks]{hyperref}", "\\usepackage{xcolor}", "\\usepackage[spanish,capitalise]{cleveref}",
  ]);
  assert.equal(lines.length, 12);
  assert.ok(lines.includes("\\usepackage[spanish]{babel}"));
  assert.ok(latex.indexOf("{cleveref}") < latex.indexOf("\\newtheorem"));
  assert.equal(T.generateLatex(state, { safe: true }), T.generateLatex(lesson));
});

test("las opciones admiten claves y llaves equilibradas y rechazan caracteres de control", () => {
  for (const option of ["draft", "margin=2cm", "label={uno dos}", "value={a={b}}"])
    assert.ok(T.validPackageOption(option), option);
  for (const option of ["draft%", "draft]", "draft^^", "draft\n", "draft\u0000", "a={b", "a=}", "a=\\b", "a=#1", "a=3,4"])
    assert.ok(!T.validPackageOption(option), JSON.stringify(option));
  assert.ok(!T.validPackageName("geometry\n"));
  assert.ok(T.validatePackageEntry(declared("geometry", ["margin=1cm", "margin=2cm"])).errors.length);
});

test("v8 conserva el estado y los v1 a v7 sin paquetes mantienen la misma salida", () => {
  for (let version = 1; version < 8; version++) {
    const draft = T.normalizeDraft({ version, ...lesson });
    assert.equal(draft.version, T.DRAFT_VERSION);
    assert.equal(draft.packages.declared.length, 0);
    assert.equal(T.generateLatex(draft), T.generateLatex(lesson));
  }
  const state = { ...lesson, packages: packages(cleveref), documentId: "d12345678" };
  const current = T.documentSnapshot(state);
  const project = { kind: "notas-latex-proyecto", version: 1, documentId: state.documentId,
    exportedAt: "2026-11-30T00:00:00Z", current, versions: [] };
  const restored = T.validateProject(project);
  assert.equal(restored.error, null);
  assert.equal(T.generateLatex(restored.project.current), T.generateLatex(state));
  assert.match(T.describeDiff(T.diffDocuments(T.documentSnapshot(lesson), current)), /Paquetes cleveref/);
  assert.ok(T.validateProject({ ...project, current: { ...current, packages: packages(declared("babel")) } }).error);
  assert.equal(T.normalizeDraft({ ...current, version: T.DRAFT_VERSION + 1 }), null);
});

test("el catálogo reproducible indexa nombres de estilo y respeta el presupuesto", async () => {
  assert.equal(T.TEXLIVE_PACKAGES.tikz, "pgf");
  assert.equal(T.TEXLIVE_PACKAGES.amssymb, "amsfonts");
  assert.ok(!Object.hasOwn(T.TEXLIVE_PACKAGES, "biber"));
  assert.equal(T.searchPackages("referencias")[0].id, "cleveref");
  assert.equal(T.searchPackages("geometry")[0].distribution, "geometry");
  assert.ok((await stat(new URL("../assets/js/packages/catalog.file.js", import.meta.url))).size < 180_000);
});

test("el archivo propio permanece al desactivar y el modo seguro lo excluye", () => {
  const content = "\\ProvidesPackage{misapuntes}\r\n\\newcommand{\\tal}{Hola}";
  const scan = T.scanStyFile(content);
  assert.deepEqual(plain(scan.errors), []);
  assert.ok(!scan.content.includes("\r"));
  assert.ok(T.scanStyFile(content + "\n\\end{filecontents*}").errors.length);
  assert.ok(T.scanStyFile("\\ProvidesPackage{geometry}").errors.length);
  assert.ok(T.scanStyFile(content + "a".repeat(T.MAX_STY_BYTES)).errors.length);
  const file = { name: "misapuntes.sty", id: "misapuntes", sha256: "a".repeat(64), content };
  const entry = { ...declared(file.id, [], "embedded"), file: file.id };
  const state = { ...lesson, packages: { ...packages(entry), files: [file] } };
  const tex = T.generateLatex(state);
  assert.match(tex, /^\\documentclass\[11pt\]\{article\}\n\\begin\{filecontents\*\}\[overwrite\]\{misapuntes.sty\}/);
  assert.match(tex, /\\usepackage\{misapuntes\}/);
  assert.equal(T.generateLatex(state, { safe: true }), T.generateLatex(lesson));
  const prefs = { favorites: ["misapuntes"], defaults: [entry], library: [file] };
  const restored = T.validateConfig(T.buildConfig({ packages: prefs }));
  assert.deepEqual(plain(restored.errors), []);
  assert.equal(T.generateLatex({ ...lesson, packages: T.packageDefaults(restored.values.packages) }), tex);
});

test("los avisos respetan comentarios y detectan referencias múltiples y rangos", () => {
  const blocks = [
    { type: "theorem", label: "teo:a", content: "A" },
    { type: "equation", label: "ec:b", content: "b=b" },
    { type: "text", content: "\\cref{teo:a,no} \\crefrange{teo:a}{ec:b} % \\cancel{x}" },
  ];
  const checks = T.checkDocument({ blocks }).flatMap(row => row.issues);
  assert.ok(checks.some(issue => issue.code === "missing-package" && issue.pkg === "cleveref"));
  assert.ok(checks.some(issue => issue.code === "missing-label" && issue.message.includes("no")));
  assert.ok(checks.some(issue => issue.code === "crefrange-type"));
  assert.ok(checks.every(issue => issue.pkg !== "cancel"));
  assert.ok(!T.checkDocument({ blocks, packages: packages(cleveref) }).flatMap(row => row.issues).some(issue => issue.pkg));
  const value = "\\cref{teo:a,ec";
  const token = T.completionToken({ value, selectionStart: value.length, selectionEnd: value.length });
  assert.equal(token.query, "ec");
  assert.equal(T.referenceOptions(T.referenceTargets({ blocks }), token, value, "text")[1].insert, "ec:b}");
});

test("el registro local reconoce diagnósticos y el mapa conserva la salida original", () => {
  const log = "! LaTeX Error: File `geometry.sty' not found.\n" +
    "! LaTeX Error: Option clash for package xcolor.\n" +
    "! LaTeX Error: Unknown option `r' for package `cleveref'.\n" +
    "! Undefined control sequence.\nl.38 \\cref\n! Package babel Error: Español.\n! TeX capacity exceeded.";
  const entries = T.parseLatexLog(log);
  assert.deepEqual(entries.map(item => item.kind).join(), "missing-file,option-clash,unknown-option,undefined-command,package-error,capacity");
  assert.equal(entries[3].package, "cleveref");
  assert.equal(entries[3].line, 38);
  const state = { ...lesson, blocks: [{ type: "theorem", content: "Padre", children: [{ type: "text", content: "Hijo" }] }] };
  const { source, lines } = T.latexWithLineMap(state);
  assert.equal(source, T.generateLatex(state));
  assert.deepEqual(plain(lines.get(source.split("\n").indexOf("Hijo") + 1)), [0, 0]);
});

import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes([
  "block-types.js", "block-tree.js", "outline.js", "build-document.js", "latex-generator.js",
  "file-download.js", "math-preview.js", "math-symbols.js", "list-outline.js",
  "cross-references.js", "references.js", "completion.js", "reference-picker.js", "templates.js",
]);
const block = (n, type, title, content, label) =>
  ({ id: "b0000000" + n, type, title, content, label, children: [] });

test("el selector encuentra destinos emitidos por número, palabras, título o etiqueta sin acentos", () => {
  const state = { blocks: [
    block(1, "definition", "Funciones contínuas", "Primera línea\nSegunda", ""),
    block(2, "theorem", "Teorema", "Prueba", "teo:gamma"),
    block(3, "equation", "", "$p$", ""),
    block(4, "equation", "", "", ""),
    block(5, "image", "Sin archivo", "", ""),
    block(6, "image", "", "figura.png", ""),
  ] };
  const targets = T.pickerTargets(state);
  assert.deepEqual(Array.from(targets, item => item.id), ["b00000001", "b00000002", "b00000003", "b00000006"]);
  assert.equal(targets[0].preview, "Primera línea");
  assert.equal(T.filterPickerTargets(targets, "definicion continua 1")[0].id, "b00000001");
  assert.equal(T.filterPickerTargets(targets, "teo:gamma", "theorem").length, 1);
  assert.equal(T.filterPickerTargets(targets, "teo:gamma", "definition").length, 0);
  assert.equal(T.referenceTargets(state).length, 1);
});

test("la selección crea etiquetas únicas y comparte las reglas de referencia y de rango", () => {
  const state = { blocks: [
    block(1, "definition", "Álgebra", "Uno", ""),
    block(2, "definition", "Álgebra", "Dos", ""),
    block(3, "equation", "Fórmula", "x", "ec:formula"),
    block(4, "definition", "Cuatro", "Cuatro", "def:algebra"),
  ] };
  const ids = state.blocks.slice(0, 3).map(item => item.id);
  const plan = T.planReference(state, ids, "Usa la Definición ", "text");
  assert.equal(plan.text, "\\ref{def:algebra-2}, Definición~\\ref{def:algebra-3} y \\eqref{ec:formula}");
  assert.equal(state.blocks[0].label, "");
  assert.equal(plan.blocks[0].label, "def:algebra-2");
  const clever = { ...state, packages: { declared: [{ id: "cleveref", enabled: true }] } };
  assert.equal(T.planReference(clever, ids.slice(0, 2), "Por las ", "text").text,
    "\\crefrange{def:algebra-2}{def:algebra-3}");
  assert.equal(T.planReference(clever, [ids[0], ids[2]], "", "text").text, "\\Cref{def:algebra-2,ec:formula}");
  assert.equal(T.planReference(clever, [ids[0]], "Ve la Definición ", "text").text, "\\labelcref{def:algebra-2}");
});

test("el selector combina claves bibliográficas en ambos formatos y aparece en /ref", () => {
  const entries = [{ key: "a", authors: [], text: "Primera" }, { key: "b", authors: [], text: "Segunda" }];
  assert.equal(T.planCitation(entries, ["cite:b", "cite:a"], false), "\\citep{a,b}");
  assert.equal(T.planCitation(entries, ["cite:b"], true), "\\citet{b}");
  assert.equal(T.slashCompletions({ value: "/ref", selectionStart: 4, selectionEnd: 4 }).entries[0].kind, "picker");
});

import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";
import { exampleState } from "./example-state.mjs";

const T = await loadTexNotes([
  "block-types.js", "block-tree.js", "outline.js", "build-document.js", "latex-generator.js",
  "image-options.js", "list-outline.js", "cross-references.js", "references.js",
  "math-preview.js", "content-check.js", "referenced-files.js",
]);
const scan = state => structuredClone(T.referencedFiles(state));

const images = {
  ...exampleState,
  blocks: [
    { id: "root", type: "image", content: "  figuras/Recinto 1.pdf  " },
    { id: "theorem", type: "theorem", content: "En el recinto:", children: [
      { id: "nested", type: "image", content: "figuras/niveles.png" },
      { id: "list", type: "itemize", content: "Cortes verticales", children: [
        { id: "inside-list", type: "image", content: "figuras/cortes.jpeg" },
      ] },
    ] },
    { id: "empty", type: "image", content: "  " },
  ],
};

test("enumera imágenes de la raíz, un teorema y una lista en orden del árbol", () => {
  assert.deepEqual(scan(images), [
    { path: "figuras/Recinto 1.pdf", kind: "image", source: "block", blockId: "root", route: [0] },
    { path: "figuras/niveles.png", kind: "image", source: "block", blockId: "nested", route: [1, 0] },
    { path: "figuras/cortes.jpeg", kind: "image", source: "block", blockId: "inside-list", route: [1, 1, 0] },
  ]);
});

test("detecta archivos en el contenido literal y omite los comentarios de LaTeX", () => {
  const content = [
    String.raw`Se conserva 50\% y se ve \includegraphics[width=.5\textwidth]{figuras/recta.pdf}.`,
    String.raw`% \includegraphics{omitida.png} \input{omitido}`,
    String.raw`\input {cap.2/demostracion} \include{anexos/datos.tex}`,
    String.raw`\\input{literal} \\% \input{comentado}`,
    String.raw`\includegraphics% fin de línea`,
    "{figuras/plano}",
  ].join("\r\n");
  const state = { blocks: [{ id: "text", type: "text", content }] };
  assert.deepEqual(scan(state), [
    { path: "figuras/recta.pdf", kind: "image", source: "content", blockId: "text", route: [0] },
    { path: "cap.2/demostracion.tex", kind: "tex", source: "content", blockId: "text", route: [0] },
    { path: "anexos/datos.tex", kind: "tex", source: "content", blockId: "text", route: [0] },
    { path: "figuras/plano", kind: "image", source: "content", blockId: "text", route: [0] },
  ]);
  assert.equal(state.blocks[0].content, content);
});

test("conserva la primera referencia por ruta y devuelve la misma lista en cada llamada", () => {
  const state = { blocks: [
    { id: "image", type: "image", content: "grafica.pdf" },
    { id: "text", type: "text", content: "\\includegraphics{grafica.pdf} \\input{apendice} \\include{apendice.tex}" },
    { id: "proof", type: "proof", content: "\\includegraphics{anterior.pdf}" },
    { id: "last", type: "image", content: "anterior.pdf" },
  ] };
  const entries = scan(state);
  assert.deepEqual(entries, scan(state));
  assert.deepEqual(entries, [
    { path: "grafica.pdf", kind: "image", source: "block", blockId: "image", route: [0] },
    { path: "apendice.tex", kind: "tex", source: "content", blockId: "text", route: [1] },
    { path: "anterior.pdf", kind: "image", source: "content", blockId: "proof", route: [2] },
  ]);
});

test("las rutas de bloques de imagen coinciden con las que emite el generador", () => {
  const paths = [...T.generateLatex(images).matchAll(/\\includegraphics\[[^\]]*\]\{([^{}]*)\}/g)]
    .map(match => match[1]);
  assert.deepEqual(scan(images).filter(file => file.source === "block").map(file => file.path), paths);
  assert.deepEqual(scan(exampleState), []);
});

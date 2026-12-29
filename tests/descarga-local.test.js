import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";
import { exampleState } from "./example-state.mjs";

test("la descarga local regenera el documento y conserva sus bytes UTF-8 sin transporte externo", async () => {
  const handlers = new Map();
  const output = { value: "resultado anterior" };
  const link = { click() { this.clicked = true; }, remove() {} };
  const document = {
    querySelector: id => id === "#latex-output" ? output : {
      addEventListener: (event, fn) => handlers.set(id + ":" + event, fn),
    },
    createElement: () => link, body: { append() {} },
  };
  let blob;
  const URL = { createObjectURL(file) { blob = file; return "blob:test"; }, revokeObjectURL() {} };
  const T = await loadTexNotes(["block-types.js", "block-tree.js", "outline.js", "build-document.js",
    "latex-generator.js", "file-download.js", "image-options.js", "list-outline.js", "cross-references.js",
    "references.js", "content-check-ui.js"], { document, Blob, URL, setTimeout: fn => fn() });
  const note = structuredClone(exampleState);
  T.bindDocumentOutput(document, { state: () => note, beforeGenerateHooks: [], saveVersion() {}, announce() {} });
  note.metadata.title = "Álgebra y cálculo";
  handlers.get("#download-tex:click")();
  assert.ok(link.clicked);
  assert.equal(link.download, "algebra-y-calculo.tex");
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), Buffer.from(T.generateLatex(note), "utf8"));
});

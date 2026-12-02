import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes([
  "block-types.js", "block-tree.js", "outline.js", "build-document.js", "latex-generator.js",
  "file-download.js", "image-options.js", "list-outline.js", "cross-references.js", "references.js",
  "versions.js", "text-diff.js", "overleaf-sync.js",
]);
const plain = value => JSON.parse(JSON.stringify(value));
const changes = (a, b) => Array.from(T.diffTextLines(a, b), line => [line.kind, line.text]);

test("Myers conserva líneas repetidas y produce un camino mínimo con extremos vacíos y CRLF", () => {
  assert.deepEqual(changes("a\nb\na\nc", "a\na\nc\nd"), [
    ["same", "a"], ["removed", "b"], ["same", "a"], ["same", "c"], ["added", "d"],
  ]);
  assert.deepEqual(changes("", "a\nb\n"), [["added", "a"], ["added", "b"]]);
  assert.deepEqual(changes("a\r\nb\r\n", ""), [["removed", "a"], ["removed", "b"]]);
  assert.deepEqual(changes("a\r\nb\r\n", "a\nb\n"), [["same", "a"], ["same", "b"]]);
  assert.deepEqual(changes("", ""), []);
  const repeated = changes("abaaca".split("").join("\n"), "baabca".split("").join("\n"));
  assert.equal(repeated.filter(([kind]) => kind === "removed").length, 1);
  assert.equal(repeated.filter(([kind]) => kind === "added").length, 1);
});

test("las diferencias agrupan cambios cercanos y conservan tres líneas de contexto", () => {
  const ids = Array.from({ length: 25 }, (_, i) => "línea " + (i + 1));
  const changed = [...ids];
  changed[4] = "nueva cinco";
  changed[9] = "nueva diez";
  changed[20] = "nueva veintiuno";
  const groups = plain(T.diffLineGroups(T.diffTextLines(ids.join("\n"), changed.join("\n"))));
  assert.equal(groups.length, 2);
  assert.equal(groups[0].oldLine, 2);
  assert.equal(groups[0].lines.at(-1).text, "línea 13");
  assert.equal(groups[1].oldLine, 18);
  assert.equal(groups[1].lines.at(-1).text, "línea 24");
});

test("el informe ubica por id los bloques movidos y distingue los borrados y el preámbulo", () => {
  const first = { id: "b00000001", type: "text", title: "Primer bloque", content: "Primera frase", children: [] };
  const second = { id: "b00000002", type: "definition", title: "Segundo bloque", content: "Segunda frase", children: [] };
  const original = { metadata: { title: "Curso" }, blocks: [first, second] };
  const baselineTex = T.generateLatex(original);
  const tex = baselineTex.replace("11pt", "12pt").replace("Primera frase", "Cambio 1").replace("Segunda frase", "Cambio 2");
  const result = { baselineState: original, baselineTex, tex };
  const review = plain(T.overleafReview(result, { ...original, blocks: [second, first] }));
  assert.equal(review.located, true);
  assert.deepEqual(review.groups.map(({ title, blockId }) => [title, blockId]), [
    ["Preámbulo", null], ["Primer bloque", first.id], ["Segundo bloque", second.id],
  ]);
  const removed = plain(T.overleafReview(result, { ...original, blocks: [first] }));
  assert.equal(removed.groups.at(-1).missing, true);
  assert.equal(removed.groups.at(-1).blockId, null);
  const fallback = plain(T.overleafReview({ ...result, baselineTex: "% antiguo\n" + baselineTex }, original));
  assert.equal(fallback.located, false);
  assert.equal(fallback.groups[0].title, "Cambios por línea");
  assert.equal(fallback.groups[0].changes[0].oldLine, 1);
});

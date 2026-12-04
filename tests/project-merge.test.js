import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes(["block-types.js", "block-tree.js", "cross-references.js", "references.js", "versions.js", "project-merge.js"]);
const [base, local, incoming] = T.mergeProjectExample();
const equation = "b00000003:content";
const use = (id, side, text) => new Map([[id, { side, text }]]);
const date = "2026-12-04T00:00:00.000Z";

test("una fusión combina el movimiento con el texto y espera la resolución de la ecuación", () => {
  const originals = JSON.stringify([base, local, incoming]);
  const pending = T.mergeProjectStates(base, local, incoming);
  assert.equal(pending.result, null);
  assert.deepEqual(Array.from(pending.conflicts, c => c.id), [equation]);
  const merged = T.mergeProjectStates(base, local, incoming, use(equation, "manual", String.raw`\lim_{x\to 2} x^2 = 4`));
  assert.equal(merged.result.blocks[0].children[0].id, "b00000002");
  assert.match(merged.result.blocks[0].children[0].content, /mismo punto/);
  assert.equal(merged.result.blocks[1].content, String.raw`\lim_{x\to 2} x^2 = 4`);
  assert.equal(JSON.stringify([base, local, incoming]), originals);
  const output = T.mergeProjectExport([base, local, incoming], merged.result, date);
  assert.equal(T.validateProject(output).error, null);
  assert.equal(output.versions.length, 3);
  assert.equal(new Set(Array.from(output.versions, row => row.id)).size, 3);
  assert.equal(T.readMergeProject(JSON.stringify(output)).current.blocks[1].content, merged.result.blocks[1].content);
});

test("borrar un bloque editado exige decidir la estructura y no pierde sus cambios si se conserva", () => {
  const edited = structuredClone(base);
  edited.current.blocks[1].content = "Una demostración corregida.";
  const deleted = structuredClone(base);
  deleted.current.blocks.splice(1, 1);
  const first = T.mergeProjectStates(base, deleted, edited);
  assert.equal(first.conflicts[0].id, "tree");
  assert.match(first.conflicts[0].title, /eliminado/);
  assert.equal(first.result, null);
  assert.equal(T.mergeProjectStates(base, deleted, edited, use("tree", "incoming")).result.blocks[1].content, "Una demostración corregida.");
  assert.equal(T.mergeProjectStates(base, deleted, edited, use("tree", "local")).result.blocks.length, 2);
});

test("dos órdenes incompatibles no se resolvieron mediante el último guardado", () => {
  const moved = structuredClone(base);
  moved.current.blocks.reverse();
  const plan = T.mergeProjectStates(base, local, moved);
  assert.equal(plan.result, null);
  assert.equal(plan.conflicts[0].id, "tree");
  assert.equal(T.mergeProjectStates(base, local, moved, use("tree", "local")).result.blocks[0].children[0].id, "b00000002");
});

test("la fusión se bloquea si introduce etiquetas duplicadas o entradas de otros documentos", () => {
  const root = structuredClone(base);
  root.current.blocks[2].type = "theorem";
  const a = structuredClone(root), b = structuredClone(root);
  a.current.blocks[1].label = "teo:continuidad";
  b.current.blocks[2].label = "teo:continuidad";
  assert.match(T.mergeProjectStates(root, a, b).error, /duplicadas/);
  assert.throws(() => T.mergeProjectStates(base, local, { ...incoming, documentId: "dotro0001" }), /mismo documento/);
  const output = T.mergeProjectExport([base, local, incoming], base.current, date);
  const raw = JSON.parse(JSON.stringify(output));
  raw.current.blocks[1].id = raw.current.blocks[0].id;
  assert.throws(() => T.readMergeProject(JSON.stringify(raw)), /identificadores/);
});

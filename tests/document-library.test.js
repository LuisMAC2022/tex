import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes(["block-types.js","block-tree.js","cross-references.js","references.js","versions.js","document-library.js"]);
const key = "tex-notes:documents:v1";
function browser() {
  const entries = new Map(), win = { localStorage: { getItem: k => entries.get(k) ?? null, setItem: (k, v) => entries.set(k,v) } };
  const library = T.createDocumentLibrary(win);
  const id = library.initialId();
  return { win, entries, library, id };
}
function doc(documentId, content = "") {
  return { ...T.documentSnapshot({ metadata:{title:"",date:"2026-12-03"}, blocks:[] }), documentId, editor:{content} };
}

test("la biblioteca guarda el documento que se deja y la selección con una sola escritura", () => {
  const { library, id, entries } = browser();
  library.activate(doc(id), null);
  const other = library.switchTo(doc(id,"sin confirmar"), doc("dsecond01"), true);
  assert.equal(other.documentId, "dsecond01");
  const data = JSON.parse(entries.get(key));
  assert.equal(data.active, "dsecond01");
  assert.equal(data.documents[0].editor.content, "sin confirmar");
  assert.equal(library.switchTo(doc(other.documentId,"otro"), doc(id)).editor.content, "sin confirmar");
});

test("la cuota y las pestañas desactualizadas no descartan ni pisan un documento", () => {
  const { win, library, id, entries } = browser();
  library.activate(doc(id,"antes"), null);
  const bytes = entries.get(key), write = win.localStorage.setItem;
  win.localStorage.setItem = () => { throw Error("cuota"); };
  assert.throws(() => library.switchTo(doc(id,"actual"), doc("dsecond01"), true), /cuota/);
  assert.equal(entries.get(key), bytes);
  assert.equal(library.current().documentId, id);
  win.localStorage.setItem = write;
  const other = T.createDocumentLibrary(win);
  other.initialId();
  other.hydrate(() => {});
  other.save(doc(id,"otra pestaña"));
  assert.throws(() => library.save(doc(id,"atrasado")), /Otra pestaña/);
  assert.equal(other.current().editor.content, "otra pestaña");
});

test("la adopción conserva el autosave antiguo y no elige entre borradores incompatibles", () => {
  const { library, id, entries } = browser();
  const before = doc(id,"recuperado");
  entries.set("tex-notes:autosave:v1", JSON.stringify(before));
  assert.throws(() => library.activate(doc(id,"cambios propios"), before), /borrador anterior/);
  assert.equal(entries.has(key), false);
  const opened = library.activate(doc(id), before);
  assert.equal(opened.editor.content, "recuperado");
  assert.equal(entries.get("tex-notes:autosave:v1"), JSON.stringify(before));
});

test("una nota de formato futuro no se reescribe al abrir otra y conserva sus campos", () => {
  const { win, entries, id } = browser();
  const future = { ...doc(id), version: T.DRAFT_VERSION + 1, feature: { preserve: "esto" } };
  entries.set(key, JSON.stringify({version:1,active:id,documents:[future]}));
  const library = T.createDocumentLibrary(win);
  library.initialId();
  assert.equal(library.canOpen(library.current()), false);
  library.hydrate(() => {});
  assert.throws(() => library.save(doc(id,"no")), /no es editable/);
  library.switchTo(doc(id), doc("dsecond01"), true);
  assert.deepEqual(JSON.parse(entries.get(key)).documents[0], JSON.parse(JSON.stringify(future)));
});

test("importar en otra nota no duplica identificadores de bloques de la biblioteca", () => {
  const { library, id } = browser();
  const block = { id:"b00000001", type:"text", title:"", content:"Texto", children:[] };
  library.activate({ ...doc(id), blocks:[block] }, null);
  assert.throws(() => library.checkImport({ ...doc("dsecond01"), blocks:[block] }), /identificadores/);
  assert.doesNotThrow(() => library.checkImport({ ...doc(id), blocks:[block] }));
});

test("el editor todavía vacío no sobrescribe la nota mientras se está abriendo", () => {
  const { win, library, id, entries } = browser();
  library.activate(doc(id,"frase que se va a restaurar"), null);
  const before = entries.get(key), reopened = T.createDocumentLibrary(win);
  reopened.initialId();
  reopened.save(doc(id));
  reopened.hydrate(() => {
    reopened.save(doc(id));
    assert.equal(reopened.current().editor.content, "frase que se va a restaurar");
  });
  assert.equal(entries.get(key), before);
  reopened.save(doc(id,"edición posterior"));
  assert.equal(reopened.current().editor.content, "edición posterior");
});

test("un bloque con datos desconocidos se conserva sin normalizarlo a escondidas", () => {
  const { win, entries, id } = browser();
  const raw = { ...doc(id), blocks:[{ id:"b00000001", type:"text", title:"", content:"Texto", children:[], extra:{ futuro:true } }] };
  entries.set(key, JSON.stringify({version:1,active:id,documents:[raw]}));
  const library = T.createDocumentLibrary(win);
  library.initialId();
  assert.ok(!library.canOpen(library.current()));
  library.switchTo(doc(id), doc("dsecond01"), true);
  assert.deepEqual(JSON.parse(entries.get(key)).documents[0], JSON.parse(JSON.stringify(raw)));
});

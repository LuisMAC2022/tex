import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";
const T=await loadTexNotes(["block-types.js","block-tree.js","outline.js", "latex-generator.js","image-options.js","list-outline.js", "cross-references.js", "references.js","versions.js"]);
const doc="d00000001", other="d00000002", when="2026-11-22T00:00:00.000Z";
const block=(id,content,other={})=>({id,type:"text",title:"",content,children:[],...other});
const state=(title="Uno",blocks=[])=>({version:4,documentId:doc,metadata:{title},blocks,macros:[]});
const options=(id,origin="manual")=>({id,origin,label:id,createdAt:when});
const plain=x=>structuredClone(x);
class MemoryStore {
  rows=[];
  async read(){return structuredClone(this.rows);}
  async update(change){this.rows=plain(change(await this.read()));return this.read();}
}
test("el historial limita cien pasos, restaura en ambas direcciones y descarta la rama rehecha", () => {
  let h={past:[],future:[]};
  for(let i=0;i<103;i++) h=T.rememberHistory(h,T.historyEntry(state(String(i)),"b00000001"));
  assert.equal(h.past.length,100); assert.equal(h.past[0].state.metadata.title,"3");
  const current=T.historyEntry(state("fin"),null), undo=T.travelHistory(h,current,"undo");
  assert.equal(undo.entry.state.metadata.title,"102");
  const redo=T.travelHistory(undo.history,undo.entry,"redo");
  assert.equal(redo.entry.state.metadata.title,"fin");
  assert.equal(T.rememberHistory(undo.history,current).future.length,0);
});
test("las diferencias por id abarcan posición, padre, opciones, lista, macros y líneas", () => {
  const a=state("Uno",[block("b00000001","a\nb"),block("b00000002","quito"),block("b00000003","muevo")]);
  const b=state("Dos",[block("b00000004","nuevo"),block("b00000001","a\nc",{type:"itemize",title:"T",options:{width:.4},listFormat:"outline",children:[a.blocks[2]]})]);
  b.macros=[{name:"R",params:0,body:"R"}];
  const diff=T.diffDocuments(a,b);
  assert.equal(diff.added[0].id,"b00000004");assert.equal(diff.removed[0].id,"b00000002");
  assert.equal(diff.moved.length,2);assert.equal(diff.moved[1].to.parent,"b00000001");
  assert.deepEqual(plain(diff.modified[0].fields),["type","title","content","options","listFormat"]);
  assert.deepEqual(plain(diff.modified[0].lines.changes),[{kind:"removed",line:2,text:"b"},{kind:"added",line:2,text:"c"}]);
  assert.equal(diff.metadata[0].key,"title");assert.equal(diff.macros[0].key,"R");
  assert.ok(T.diffLines("a\n".repeat(300),"x").truncated);
});
test("la retención conserva las manuales y cuenta las automáticas por documento", () => {
  let rows=[];
  for (const documentId of [doc,other]) {
    rows=T.addVersion(rows,{...state(),documentId},options("m"+documentId));
    for(let i=0;i<35;i++) rows=T.addVersion(rows,{...state(String(i)),documentId},options(documentId+i,"respaldo"));
  }
  assert.equal(rows.length,62);
  const few=T.pruneVersions(rows,8);assert.equal(few.length,18);
  assert.ok(few.some(v=>v.id===doc+34));assert.ok(!few.some(v=>v.id===doc+1));
});
test("las exportaciones se deduplican por contenido y la migración del borrador es idempotente", async () => {
  const store=new MemoryStore(), raw={version:2,metadata:{title:"Viejo"},blocks:[]};
  for (let i=0;i<2;i++) await store.update(rows=>T.migrateSingleDraft(rows,raw,{documentId:doc,createdAt:when}).rows);
  assert.equal(store.rows.length,1);assert.equal(store.rows[0].label,"Borrador guardado (migrado)");
  for (const [id,title] of [["a","Uno"],["b","Uno"],["c","Dos"]]) {
    await store.update(rows=>T.addVersion(rows,state(title),options(id,"exportación")));
  }
  assert.equal(store.rows.length,3);assert.ok(!store.rows.some(v=>v.id==="b"));
});
test("el proyecto valida, informa qué versiones omite y combina por id sin sobrescribir", () => {
  const current=state(), [v]=T.addVersion([],current,options("v"));
  const project={kind:"notas-latex-proyecto",version:1,documentId:doc,exportedAt:when,current,versions:[v,v,null,{...v,id:"dañada",state:{version:7}}]};
  const checked=T.validateProject(JSON.stringify(project));
  assert.equal(checked.error,null);assert.deepEqual(plain(checked.skipped),["v","posición 3","dañada"]);
  assert.equal(checked.project.versions.length,1);
  assert.equal(T.mergeVersions([v],[{...v,label:"sustituto"}])[0].label,"v");
  const collision=T.addVersion([v],state("Respaldo previo"),options(v.id,"respaldo"));
  assert.equal(collision.length,2);
  assert.equal(collision.find(r=>r.id!==v.id).state.metadata.title,"Respaldo previo");
  assert.ok(T.validateProject({...project,exportedAt:"22"}).error);
  assert.deepEqual(plain(T.validateProject({...project,versions:[{...v,createdAt:"2026"}]}).skipped),["v"]);
  for(const raw of ["{",null,{...project,version:7},{...project,current:{version:7}},{...project,current:{version:4,metadata:{},blocks:"texto",macros:[]}}]) assert.ok(T.validateProject(raw).error);
});

test("el autoguardado distingue cambios pendientes, guardado correcto y error sin perder la copia previa", () => {
  const previous = { ...state("Anterior"), editor: { content: "Antes" } };
  const current = { ...state("Actual"), editor: { content: "Ahora" } };
  const status = { textContent: "" };
  const items = new Map();
  const form = new EventTarget();
  const document = new EventTarget();
  let pending;
  let blocked = true;
  document.querySelector = () => status;
  document.defaultView = Object.assign(new EventTarget(), {
    localStorage: {
      setItem(key, value) {
        if (blocked) throw new Error("Almacenamiento bloqueado");
        items.set(key, value);
      },
      getItem: key => items.get(key),
    },
    setTimeout(callback) { pending = callback; },
    clearTimeout() { pending = undefined; },
  });
  const { schedule } = T.session.bind(document, form, () => previous, () => current);
  schedule();
  assert.equal(status.textContent, "Cambios pendientes de guardar");
  pending();
  assert.equal(status.textContent, "No se pudo guardar la sesión en este navegador");
  blocked = false;
  schedule();
  pending();
  assert.equal(status.textContent, "Sesión guardada en este navegador");
  assert.equal(T.session.read(document.defaultView).editor.content, "Ahora");
  const backup = items.get("tex-notes:autosave:previous");
  assert.deepEqual(JSON.parse(backup), previous);
  previous.editor.content = "Otro borrador previo";
  current.editor.content = "Segunda escritura";
  schedule();
  pending();
  assert.equal(JSON.parse(items.get("tex-notes:autosave:v1")).editor.content, "Segunda escritura");
  assert.equal(items.get("tex-notes:autosave:previous"), backup);
});

test("las opciones de numeración se conservan en versiones, historial y proyectos", () => {
  const numbering = { levels: 5, theoremsBySection: true };
  const before = state();
  const after = { ...before, numbering };
  assert.equal(T.sameDocument(before, after), false);
  assert.deepEqual(plain(T.diffDocuments(before, after).numbering), [
    { key: "levels", before: 3, after: 5 },
    { key: "theoremsBySection", before: false, after: true },
  ]);
  assert.deepEqual(plain(T.historyEntry(after, null).state.numbering), numbering);
  const [version] = T.addVersion([], after, options("numeración"));
  const project = { kind: "notas-latex-proyecto", version: 1, documentId: doc,
    exportedAt: when, current: T.documentSnapshot(after), versions: [version] };
  const checked = T.validateProject(JSON.stringify(project));
  assert.equal(checked.error, null);
  assert.deepEqual(plain(checked.project.current.numbering), numbering);
  assert.deepEqual(plain(checked.project.versions[0].state.numbering), numbering);
});

test("leer una sesión antigua normaliza el borrador y conserva el editor y la fecha", () => {
  const raw = { ...state(), version: 2, editor: { content: "Pendiente" }, savedAt: when };
  const win = { localStorage: { getItem: key => key === "tex-notes:autosave:v1" ? JSON.stringify(raw) : null } };
  const session = T.session.read(win);
  assert.equal(session.version, T.DRAFT_VERSION);
  assert.equal(session.migratedFrom, 2);
  assert.equal(session.metadata.title, "Uno");
  assert.deepEqual(plain(session.editor), raw.editor);
  assert.equal(session.savedAt, when);
});

test("leer una sesión ausente, ilegible o bloqueada devuelve null sin restaurar el respaldo previo", () => {
  for (const actual of [null, "{", JSON.stringify({ version: 999 })]) {
    const win = { localStorage: { getItem: key => key === "tex-notes:autosave:previous" ? JSON.stringify(state()) : actual } };
    assert.equal(T.session.read(win), null);
  }
  assert.equal(T.session.read({ get localStorage() { throw Error("Bloqueado"); } }), null);
});

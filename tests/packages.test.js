import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes();
const pkg = (name, ...options) => ({ name, options });
test("valida nombres, recorta opciones y conserva solo la primera declaración", () => {
  const result = T.validatePackages([pkg("foo", " a={b,c} "), pkg("foo", "x"), null,
    pkg("a_b"), pkg("a", ""), pkg("b", "\\bad"), pkg("c", "}{"), pkg("d", "{"), pkg("good-2")]);
  assert.deepEqual(Array.from(result.valid, p => [p.name, ...p.options]), [["foo","a={b,c}"],["good-2"]]);
  assert.equal(result.errors.length, 7);
  for (const value of [42, {}, null, [{name:"x",options:5}]]) assert.ok(T.validatePackages(value).errors.length);
});
test("un paquete expreso prevalece y los adaptadores ordenan solo las dependencias presentes", () => {
  const state = {blocks:[{type:"text", content:"\\url{url}"}], packages:[pkg("cleveref"),pkg("xcolor"),pkg("hyperref","colorlinks")]};
  const tex = T.generateLatex(state);
  assert.equal(tex.match(/\\usepackage[^\n]*\{hyperref\}/g).length, 1);
  assert.ok(tex.includes("\\usepackage{xcolor}\n\\usepackage[colorlinks]{hyperref}\n\\usepackage{cleveref}"));
  assert.equal(T.packageRegistry.isPreviewed("cleveref"), false);
  assert.equal(T.packageRegistry.get("fontspec").engine, "xelatex");
  assert.ok(!T.generateLatex({packages:[pkg("cleveref")]}).includes("{hyperref}"));
});
test("los ciclos conservan el orden declarado y avisan en la exportación", () => {
  T.packageRegistry.register({name:"cycleA",after:["cycleB"]});
  T.packageRegistry.register({name:"cycleB",after:["cycleA"]});
  const tex = T.generateLatex({packages:[pkg("cycleB"),pkg("cycleA")]});
  assert.match(tex, /% Dependencias cíclicas/);
  assert.ok(tex.includes("\\usepackage{cycleB}\n\\usepackage{cycleA}"));
});
test("los paquetes viajan en la sesión, la versión y el proyecto, y son opcionales en borradores anteriores", async () => {
  const V = await loadTexNotes(["block-types.js","block-tree.js","outline.js","latex-generator.js","references.js","versions.js"]);
  const state = {version:7,documentId:"d12345678",metadata:{},blocks:[],macros:[],packages:[pkg("fontspec")]};
  const draft = V.normalizeDraft(state);
  assert.equal(draft.packages[0].name,"fontspec");
  assert.ok(V.sessionHasContent(draft));
  assert.equal(V.normalizeDraft({...state,packages:undefined}).packages.length,0);
  const snapshot = V.documentSnapshot(draft);
  const project = V.validateProject({kind:"notas-latex-proyecto",version:1,documentId:state.documentId,
    current:snapshot,versions:[],exportedAt:"2026-11-30T00:00:00Z"});
  assert.equal(project.project.current.packages[0].name,"fontspec");
});

test("el catálogo de doble clic contiene los mismos nombres que el catálogo de Pages", async () => {
  const { readFile } = await import("node:fs/promises");
  const { runInNewContext } = await import("node:vm");
  const read = name => readFile(new URL("../data/" + name, import.meta.url), "utf8");
  const names = JSON.parse(await read("ctan-packages.json"));
  const context = { TexNotes: {} };
  runInNewContext(await read("ctan-packages.file.js"), context);
  assert.deepEqual(Array.from(context.TexNotes.ctanPackageNames), names);
  assert.ok(names.includes("hyperref"));
});

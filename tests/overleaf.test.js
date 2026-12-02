import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { loadTexNotes } from "./load-app.mjs";
import { exampleState } from "./example-state.mjs";

const T = await loadTexNotes(["block-types.js", "block-tree.js", "references.js", "file-download.js", "overleaf.js", "versions.js", "overleaf-sync.js"]);
const url = "https://www.overleaf.com/project/0123456789abcdef01234567";

test("usa pdfLaTeX sin aviso hasta que existan perfiles de motor", () => {
  const settings = T.selectOverleafEngine([{ name: "fontspec" }]);
  assert.equal(settings.engine, "pdflatex");
  assert.equal(settings.warning, "");
});

test("un borrador v8 migra sin vínculo de Overleaf", () => {
  const old = { ...T.documentSnapshot(exampleState), version: 8, overleaf: { url, file: "main.tex" } };
  const draft = T.normalizeDraft(old);
  assert.equal(draft.version, T.DRAFT_VERSION);
  assert.equal(draft.migratedFrom, 8);
  assert.equal(draft.overleaf, null);
  assert.equal(draft.metadata.title, old.metadata.title);
});

test("solo acepta URLs exactas de proyectos y normaliza el archivo sin duplicar la extensión", () => {
  const state = T.documentSnapshot(exampleState);
  for (const invalid of [
    undefined, "", url.replace("https:", "http:"), url.replace("www.", ""),
    url.replace("overleaf.com", "overleaf.com.example.org"), url.replace("/project/", "/read/"),
    url + "/", url + "?x=1", url + "#editor", url + "\n", url.slice(0, -1),
    url.replace("abcdef", "ABCDEF"), "javascript:alert(1)",
  ]) {
    assert.equal(T.normalizeDraft({ ...state, overleaf: { url: invalid, file: "main.tex" } }).overleaf, null);
  }
  const draft = T.normalizeDraft({ ...state, overleaf: { url, file: "  Tema N.º 2.TEX " } });
  assert.equal(draft.overleaf.url, url);
  assert.equal(draft.overleaf.file, "tema-n-2.tex");
  assert.equal(T.documentSnapshot(draft).overleaf.file, draft.overleaf.file);
  assert.equal(T.normalizeOverleaf({ url, file: 123 }).file, "");
  const long = "a".repeat(79) + " b";
  const named = T.normalizeOverleaf({ url, file: long });
  assert.equal(T.normalizeOverleaf(named).file, named.file);
});

test("solo un clic en línea envía el código generado y el formulario siempre se retira", async () => {
  const generator = await loadTexNotes();
  const snapshot = { ...exampleState, documentId: "d00000001" };
  const source = generator.generateLatex(snapshot) + "\nÁlgebra, 5%, \\LaTeX{} 🙂".repeat(1000);
  const bundle = T.overleafPackage(snapshot, source);
  const win = new EventTarget();
  win.navigator = {onLine:false};
  const button = new EventTarget();
  button.ownerDocument = {defaultView:win};
  const submissions = [];
  let attached, failure = false, prepared = 0;
  const document = {
    body:{append(form) { attached = form; }},
    createElement(tag) {
      if (tag === "input") return {};
      assert.equal(tag, "form");
      return {fields:[], append(input) { this.fields.push(input); },
        submit() {
          assert.equal(attached, this);
          if (failure) throw Error("Falló el envío");
          submissions.push(this);
        },
        remove() { attached = null; }};
    }
  };
  const code = await readFile(new URL("../assets/js/overleaf.js", import.meta.url), "utf8");
  vm.runInNewContext(code, {TexNotes:T, document, TextEncoder, btoa});
  T.bindOverleaf(button, () => {
    prepared++;
    return bundle;
  }, () => {});
  assert.ok(button.disabled && button.title);
  button.dispatchEvent(new Event("click"));
  assert.equal(prepared, 0);
  win.navigator.onLine = true;
  win.dispatchEvent(new Event("online"));
  assert.equal(button.disabled, false);
  assert.equal(submissions.length, 0);
  button.dispatchEvent(new Event("click"));
  assert.equal(prepared, 1);
  assert.equal(submissions.length, 1);
  const [form] = submissions;
  assert.equal(form.hidden, true);
  assert.equal(form.action, "https://www.overleaf.com/docs");
  assert.equal(form.method, "POST");
  assert.equal(form.target, "_blank");
  assert.equal(form.rel, "noopener");
  assert.ok(form.fields.every(input => input.type === "hidden"));
  const values = name => form.fields.filter(field => field.name === name).map(field => field.value);
  assert.deepEqual(values("snip_name[]"), ["main.tex", "notas.json"]);
  assert.deepEqual(values("engine"), ["pdflatex"]);
  assert.deepEqual(values("main_document"), ["main.tex"]);
  const decoded = values("snip_uri[]").map(value => Buffer.from(value.split(",")[1], "base64").toString("utf8"));
  assert.deepEqual(decoded, [source, bundle.files[1].text]);
  assert.equal(T.validateProject(decoded[1]).project.envio.tex, source);
  assert.equal(attached, null);
  win.navigator.onLine = false;
  win.dispatchEvent(new Event("offline"));
  assert.ok(button.disabled);
  failure = true;
  assert.throws(() => T.openInOverleaf(bundle), /Falló el envío/);
  assert.equal(attached, null);
});


test("el archivo LaTeX del paquete es byte a byte igual al documento generado", async () => {
  const generator = await loadTexNotes();
  const snapshot = { ...exampleState, documentId: "d00000001", overleaf: { url, file: "algebra.tex" } };
  const sentAt = "2026-12-01T18:00:00.000Z";
  const tex = generator.generateLatex(snapshot);
  const bundle = T.overleafPackage(snapshot, tex, sentAt);
  const [latex, json] = bundle.files;
  assert.equal(latex.name, "algebra.tex");
  assert.deepEqual(Buffer.from(latex.text), Buffer.from(generator.generateLatex(snapshot)));
  assert.equal(json.name, "notas.json");
  const { error, project } = T.validateProject(json.text);
  assert.equal(error, null);
  assert.equal(project.envio.tex, latex.text);
  assert.equal(project.envio.archivo, latex.name);
  assert.equal(project.envio.enviadoEn, sentAt);
  assert.equal(project.versions.length, 0);
  const parsed = JSON.parse(json.text);
  assert.ok(T.validateProject({ ...parsed, envio: { ...parsed.envio, archivo: "../algebra.tex" } }).error);
});

test("cada envío crea una versión y el recibo local vive fuera del estado del documento", () => {
  const snapshot = { ...exampleState, documentId: "d00000001" };
  const sentAt = "2026-12-01T18:00:00.000Z";
  const { envio } = T.overleafPackage(snapshot, "tex literal", sentAt);
  const options = { origin: "exportación", label: "Enviado a Overleaf", createdAt: sentAt, id: "v1", deduplicate: false };
  const first = T.addVersion([], snapshot, options);
  const twice = T.addVersion(first, snapshot, { ...options, id: "v2" });
  assert.equal(twice.length, 2);
  const stored = new Map();
  T.saveOverleafReceipt({ setItem: (key, value) => stored.set(key, value) }, snapshot.documentId, "v2", envio);
  assert.deepEqual(JSON.parse(stored.get("tex-notes:overleaf-receipt:d00000001")), {
    enviadoEn: sentAt, versionId: "v2", tex: "tex literal",
  });
  assert.ok(!Object.hasOwn(T.documentSnapshot({ ...snapshot, envio }), "envio"));
});

test("Overleaf recibe los bytes del gráfico y un modelo 2D editable en notas.json", async () => {
  const generator = await loadTexNotes();
  const graphic = {schema:1,mode:"structured",preset:"area",input:"sin(x)",interval:{min:0,max:2}};
  const snapshot = {...exampleState,documentId:"d00000001",blocks:[{id:"b12345678",type:"graphic",content:"",graphic}],
    packages:{rules:1,engine:"pdflatex",native:{},files:[],declared:
      ["tikz","pgfplots"].map(id=>({id,source:"ctan",enabled:true,options:[]}))}};
  const tex = generator.generateLatex(snapshot);
  const {files} = T.overleafPackage(snapshot,tex,"2026-12-02T18:00:00.000Z");
  assert.equal(files[0].text,tex);
  const {project,error} = T.validateProject(files[1].text);
  assert.equal(error,null);
  assert.equal(project.current.blocks[0].graphic.input,"sin(x)");
  assert.equal(project.current.blocks[0].content,"");
  assert.equal(project.envio.tex,tex);
});

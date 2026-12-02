import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { loadTexNotes } from "./load-app.mjs";
import { exampleState } from "./example-state.mjs";

const T = await loadTexNotes(["block-types.js", "block-tree.js", "references.js", "file-download.js", "overleaf.js", "versions.js"]);
const url = "https://www.overleaf.com/project/0123456789abcdef01234567";

test("usa pdfLaTeX sin aviso hasta que existan perfiles de motor", () => {
  const settings = T.selectOverleafEngine([{ name: "fontspec" }]);
  assert.equal(settings.engine, "pdflatex");
  assert.equal(settings.warning, "");
});

test("un borrador v8 migra a v9 sin vínculo de Overleaf", () => {
  const old = { ...T.documentSnapshot(exampleState), version: 8, overleaf: { url, file: "main.tex" } };
  const draft = T.normalizeDraft(old);
  assert.equal(draft.version, 9);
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
  const T = await loadTexNotes();
  const source = T.generateLatex(exampleState);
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
  vm.runInNewContext(code, {TexNotes:T, document});
  T.bindOverleaf(button, () => {
    prepared++;
    return {source, packages:[{name:"fontspec"}]};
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
  assert.deepEqual(Object.fromEntries(form.fields.map(i => [i.name,i.value])),
    {encoded_snip:encodeURIComponent(source), engine:"pdflatex"});
  assert.equal(attached, null);
  win.navigator.onLine = false;
  win.dispatchEvent(new Event("offline"));
  assert.ok(button.disabled);
  failure = true;
  assert.throws(() => T.openInOverleaf(source), /Falló el envío/);
  assert.equal(attached, null);
});

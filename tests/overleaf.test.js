import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { loadTexNotes } from "./load-app.mjs";
import { exampleState } from "./example-state.mjs";

test("elige el motor de los paquetes y avisa si hay conflicto", async () => {
  const T = await loadTexNotes(["block-types.js", "packages/registry.js", "overleaf.js"]);
  assert.equal(T.selectOverleafEngine([]).engine, "pdflatex");
  assert.equal(T.selectOverleafEngine([{name:"fontspec"}]).engine, "xelatex");
  T.packageRegistry.register({name:"lua-test", after:[], engine:"lualatex"});
  assert.equal(T.selectOverleafEngine([{name:"lua-test"}]).engine, "lualatex");
  const conflict = T.selectOverleafEngine([{name:"fontspec"}, {name:"lua-test"}]);
  assert.equal(conflict.engine, "xelatex");
  assert.ok(conflict.warning);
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
  assert.ok(form.fields.every(input => input.type === "hidden"));
  assert.deepEqual(Object.fromEntries(form.fields.map(i => [i.name,i.value])),
    {encoded_snip:encodeURIComponent(source), engine:"xelatex"});
  assert.equal(attached, null);
  win.navigator.onLine = false;
  win.dispatchEvent(new Event("offline"));
  assert.ok(button.disabled);
  failure = true;
  assert.throws(() => T.openInOverleaf(source), /Falló el envío/);
  assert.equal(attached, null);
});

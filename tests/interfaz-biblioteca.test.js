import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cerrar, desplegar, irAlPanel, omitir, paleta, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
const options = {skip:omitir};
const library = p => p.getByRole("dialog",{name:"Mis documentos"});
async function openLibrary(p) { await p.getByRole("button",{name:"Mis documentos",exact:true}).click(); }
async function select(p,name) { await openLibrary(p); await library(p).getByRole("button",{name,exact:true}).click(); }

for (const device of [undefined, "Pixel 7"]) {
  test("cambiar de documento y recargar conservan los bloques y el borrador" + (device ? " · teléfono" : " · escritorio"), options, async t => {
    const {pagina:p} = await sesionDePrueba(t,device);
    if (device) await p.setViewportSize({width:320,height:568});
    const field = p.locator("#block-content");
    await field.fill("Nota de cálculo");
    await p.click(device ? "#thumb-add" : "#add-block");
    await field.fill("Borrador de cálculo");
    await openLibrary(p);
    await library(p).getByRole("button",{name:"Nuevo documento"}).click();
    assert.equal(await field.inputValue(),"");
    await field.fill("Nota de álgebra");
    await p.click(device ? "#thumb-add" : "#add-block");
    await select(p,"Nota de cálculo");
    assert.equal(await field.inputValue(),"Borrador de cálculo");
    await p.reload();
    assert.equal(await field.inputValue(),"Borrador de cálculo");
    assert.ok(await p.locator("#block-list").getByText("Nota de cálculo",{exact:true}).count());
    await select(p,"Nota de álgebra");
    assert.equal(await field.inputValue(),"");
    assert.ok(await p.locator("#block-list").getByText("Nota de álgebra",{exact:true}).count());
  });
}

test("la biblioteca conserva la sesión heredada y muestra solo las versiones de la nota abierta", options, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  const raw = await p.evaluate(() => {
    const data = { ...TexNotes.documentSnapshot({metadata:{title:"Heredada"},blocks:[]}),
      documentId:"dlegacy01",savedAt:"2026-12-03T00:00:00Z",editor:{type:"text",content:"Pendiente de la app anterior"} };
    const raw = JSON.stringify(data);
    localStorage.setItem("tex-notes:autosave:v1",raw);
    return raw;
  });
  await p.reload();
  await openLibrary(p);
  await library(p).getByRole("button",{name:"Cerrar"}).click();
  assert.equal(await p.inputValue("#block-content"),"Pendiente de la app anterior");
  await irAlPanel(p,"Resultado");
  await desplegar(p,"#project-versions");
  await p.fill("#version-label","Versión de la nota anterior");
  await p.click("#save-version");
  await p.locator("#version-list").getByText(/Versión de la nota anterior/).waitFor();

  await openLibrary(p);
  await library(p).getByRole("button",{name:"Nuevo documento"}).click();
  assert.equal(await p.evaluate(() => localStorage.getItem("tex-notes:autosave:v1")),raw);
  await irAlPanel(p,"Resultado");
  assert.doesNotMatch(await p.locator("#version-list").innerText(),/Versión de la nota anterior/);
  await select(p,"Heredada");
  await irAlPanel(p,"Resultado");
  await p.locator("#version-list").getByText(/Versión de la nota anterior/).waitFor();
});

test("la exportación sin título funciona desde la biblioteca sin crear una versión automática", options, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  await openLibrary(p);
  await library(p).getByRole("button",{name:"Nuevo documento"}).click();
  await p.fill("#block-content","Sin portada");
  await p.click("#add-block");
  await paleta(p);
  const [file] = await Promise.all([p.waitForEvent("download"),p.click("#download-tex")]);
  const tex = await readFile(await file.path(),"utf8");
  assert.match(tex,/Sin portada/);
  assert.doesNotMatch(tex,/\\(?:title\{|maketitle)/);
  await irAlPanel(p,"Resultado");
  await desplegar(p,"#project-versions");
  assert.match(await p.locator("#version-list").textContent(),/Todavía no hay versiones/);
});

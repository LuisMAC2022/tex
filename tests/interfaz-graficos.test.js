import assert from "node:assert/strict";
import test, { after } from "node:test";
import { cerrar, omitir, desplegar, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
for (const device of [undefined, "Pixel 7"]) test("TikZ libre: alta, advertencia y descarga con autorización" + " · " + (device || "portátil"), {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t, device);
  await p.click(device ? "#tab-document" : "#workspace-document");
  await p.fill("#note-title", "Una figura");
  await p.click(device ? "#tab-write" : "#workspace-write");
  await p.selectOption("#block-type", "graphic");
  const raw = String.raw`\begin{tikzpicture}\draw (0,0) -- (1,1);\end{tikzpicture}`;
  await p.fill("#block-content", raw);
  await p.click(device ? "#thumb-add" : "#add-block");
  assert.equal(await p.locator("#block-list article").count(), 1);
  await p.click(device ? "#tab-document" : "#workspace-export");
  await p.click("#download-tex");
  assert.match(await p.locator("#app-status").textContent(), /autorizar.*tikz/i);
  await desplegar(p, "#export-options");
  await p.click("#open-packages");
  await p.fill("#package-query", "tikz");
  await p.locator('[role="option"]').filter({hasText:/^tikz ·/}).click();
  await p.getByRole("switch", {name:"Activar tikz", exact:true}).check();
  await p.getByRole("dialog", {name:"Paquetes"}).getByRole("button", {name:"Cerrar", exact:true}).click();
  const download = p.waitForEvent("download");
  await p.click("#download-tex");
  assert.match((await download).suggestedFilename(), /\.tex$/);
  assert.ok((await p.locator("#latex-output").inputValue()).includes(raw));
  await p.click("#download-safe");
  assert.match(await p.locator("#app-status").textContent(), /modo seguro desactiva TikZ/);
});

test("plantillas: SVG local, conversión confirmada y deshacer recuperan parámetros", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  await p.selectOption("#block-type","graphic");
  await p.selectOption("#graphic-mode","structured");
  await p.selectOption("#graphic-preset","tangent");
  await p.fill("#block-content","sin(x)");
  await p.locator("#math-preview .graphic-svg").waitFor({state:"visible"});
  await desplegar(p,"#graphic-source");
  await p.waitForFunction(() => document.querySelector("#graphic-code").value.length > 0);
  assert.match(await p.inputValue("#graphic-code"), /\\begin\{axis\}/);
  p.once("dialog",dialog=>dialog.accept());
  await p.click("#graphic-convert");
  assert.equal(await p.inputValue("#graphic-mode"),"raw");
  assert.match(await p.inputValue("#block-content"),/\\begin\{tikzpicture\}/);
  await desplegar(p,"#structure-options");
  await p.click("#undo-structure");
  assert.equal(await p.inputValue("#graphic-mode"),"structured");
  assert.equal(await p.inputValue("#graphic-preset"),"tangent");
  assert.equal(await p.inputValue("#block-content"),"sin(x)");
});

test("plantillas en teléfono: un error no borra el borrador y una figura se puede reeditar", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t,"Pixel 7");
  await p.selectOption("#block-type","graphic");
  await p.selectOption("#graphic-mode","structured");
  await p.selectOption("#graphic-preset","vectors");
  await p.fill("#block-content","texto inválido");
  await p.tap("#thumb-add");
  assert.equal(await p.locator("#block-list article").count(),0);
  assert.equal(await p.inputValue("#block-content"),"texto inválido");
  await p.fill("#block-content","0,0;2,1");
  await p.tap("#thumb-add");
  await p.tap("#tab-tree");
  await p.getByRole("button",{name:/^Editar Gráfico TikZ/}).tap();
  assert.equal(await p.inputValue("#graphic-preset"),"vectors");
  assert.equal(await p.inputValue("#block-content"),"0,0;2,1");
  await p.fill("#block-content","0,0;3,2");
  await p.locator("#app-status").waitFor({state:"attached"});
  // El autoguardado se fuerza al abandonar la página.
  await p.reload();
  await p.tap("#recover-session");
  assert.equal(await p.inputValue("#graphic-preset"),"vectors");
  assert.equal(await p.inputValue("#block-content"),"0,0;3,2");
});

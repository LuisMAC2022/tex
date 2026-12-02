import test, { after } from "node:test";
import assert from "node:assert/strict";
import { cerrar, desplegar, foco, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

test("escribir deja las opciones de vista y de estructura cerradas pero alcanzables con el teclado", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  assert.ok(await p.locator("#block-content").isVisible());
  assert.equal(await p.locator("#focus-writing").isVisible(), false);
  assert.equal(await p.locator("#structure-search").isVisible(), false);
  const vista = p.locator("#workspace-view-options > summary");
  await vista.press("Enter");
  await p.keyboard.press("Tab");
  assert.equal(await foco(p), "focus-writing");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator("#workspace-view-options").getAttribute("open"), null);
  assert.ok(await vista.evaluate(el => document.activeElement === el));
  await desplegar(p, "#structure-options");
  await p.fill("#structure-search", "integral");
});

test("Exportar muestra la descarga antes que el código y las copias de proyecto", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  await p.getByRole("tab", {name:"Documento", exact:true}).click();
  await p.fill("#note-title", "Apuntes");
  await p.getByRole("tab", {name:"Exportar", exact:true}).click();
  assert.ok(await p.locator("#download-tex").isVisible());
  assert.ok(await p.locator("#open-overleaf").isVisible());
  assert.equal(await p.locator("#latex-output").isVisible(), false);
  assert.equal(await p.locator("#save-version").isVisible(), false);
  await desplegar(p, "#export-options");
  assert.match(await p.locator("#latex-output").inputValue(), /Apuntes/);
  await desplegar(p, "#project-versions");
  assert.ok(await p.locator("#save-version").isVisible());
});

test("la barra táctil muestra el cursor al escribir y devuelve Añadir al formulario si queda inactiva", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t, "Pixel 7");
  assert.equal(await p.locator("#thumb-next").isVisible(), false);
  assert.equal(await p.locator("#add-block").isVisible(), false);
  await p.fill("#block-content", "Texto");
  assert.ok(await p.locator("#thumb-next").isVisible());
  await p.locator("#thumb-add").evaluate(el => el.inert = true);
  assert.ok(await p.locator("#add-block").isVisible());
  await p.tap("#add-block");
  assert.equal(await p.locator("#block-list article").count(), 1);
});

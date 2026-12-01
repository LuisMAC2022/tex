import test, { after } from "node:test";
import assert from "node:assert/strict";
import { cerrar, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
test("cada acción del catálogo tiene un manejador en la página", { skip: omitir }, async t => {
  const { pagina } = await sesionDePrueba(t);
  const [catalogo, manejadores] = await pagina.evaluate(() => [
    TexNotes.ACTIONS.map(a => a.id).sort(), Object.keys(TexNotes.actionHandlers).sort(),
  ]);
  assert.deepEqual(manejadores, catalogo);
});

test("el pulgar y el menú general anuncian qué historial deshacen", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  const personal = p.locator("#thumb-personal");
  assert.equal(await personal.getAttribute("title"), "Deshacer texto");
  assert.match(await personal.getAttribute("aria-label"), /Deshacer texto/);
  await p.focus("#block-content");
  await p.keyboard.type("x");
  await personal.tap();
  assert.equal(await p.inputValue("#block-content"), "");
  assert.equal(await p.locator("#app-status").textContent(), "Cambio de texto deshecho.");
  await p.fill("#block-content", "Bloque");
  await p.tap("#thumb-add");
  await p.tap("#tab-tree");
  await p.locator("#global-menu").press("Enter");
  const deshacer = p.getByRole("menuitem", { name: "Deshacer cambio de estructura" });
  assert.equal(await deshacer.getAttribute("title"), "Deshacer cambio de estructura");
  assert.equal(await deshacer.locator("span").last().textContent(), "Deshacer");
  await deshacer.tap();
  assert.equal(await p.locator("#block-list article").count(), 0);
  assert.equal(await p.locator("#app-status").textContent(), "Cambio de estructura deshecho.");
});

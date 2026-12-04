import test, { after } from "node:test";
import assert from "node:assert/strict";
import { irAlPanel, cerrar, desplegar, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

test("la barra de escritura mantiene visibles los tres modos y colorea solo los activos", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  assert.ok(await p.locator("#block-content").isVisible());
  const concentracion = p.getByRole("button", {name:"Concentración", exact:true});
  const estructura = p.getByRole("button", {name:"Estructura", exact:true});
  const previa = p.getByRole("button", {name:"Vista previa", exact:true});
  const fondo = boton => boton.evaluate(el => getComputedStyle(el).backgroundColor);
  for (const boton of [concentracion, estructura, previa]) assert.ok(await boton.isVisible());
  const apagado = await fondo(concentracion);
  await estructura.press("Enter");
  const encendido = await fondo(estructura);
  assert.notEqual(apagado, encendido);
  await concentracion.press("Enter");
  await p.mouse.move(1, 1);
  for (const boton of [concentracion, estructura, previa]) assert.ok(await boton.isVisible());
  assert.equal(await fondo(concentracion), encendido);
  assert.equal(await fondo(estructura), apagado);
  await previa.press("Enter");
  assert.equal(await concentracion.getAttribute("aria-pressed"), "false");
  assert.equal(await previa.getAttribute("aria-expanded"), "true");
  assert.equal(await fondo(previa), encendido);
  assert.equal(await p.locator("#structure-search").isVisible(), false);
  await irAlPanel(p, "Estructura");
  await desplegar(p, "#structure-options");
  await p.fill("#structure-search", "integral");
});

test("Resultado conserva código y copias sin mostrar los comandos hasta abrir la paleta", {skip: omitir}, async t => {
  const {pagina:p} = await sesionDePrueba(t);
  await irAlPanel(p, "Documento");
  await p.fill("#note-title", "Apuntes");
  await irAlPanel(p, "Resultado");
  assert.ok(await p.locator("#open-export-palette").isVisible());
  assert.ok(await p.locator("#download-tex").isHidden());
  assert.ok(await p.locator("#open-overleaf").isHidden());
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

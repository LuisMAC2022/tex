import test, { after } from "node:test";
import assert from "node:assert/strict";
import { irAlPanel, paleta, cerrar, foco, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
const opt = { skip: omitir };
const tab = (p, name) => p.getByRole("tab", { name: name === "Estructura" ? /^Estructura · \d+$/ : name, exact: true });
const actual = p => p.locator('#mobile-navigation [aria-selected="true"]').textContent();

test("las cuatro pestañas alternan con flechas, Inicio y Fin y recuerdan la vista matemática", opt, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  assert.equal(await p.locator("#mobile-navigation [role=tab]:visible").count(), 2);
  assert.equal(await actual(p), "Escribir");
  const preview = p.locator(".math-preview-panel");
  assert.equal(await preview.getAttribute("open"), null);
  await p.tap("#mobile-review-writing");
  await p.reload();
  assert.notEqual(await preview.getAttribute("open"), null);
  await tab(p, "Escribir").press("ArrowRight");
  assert.equal(await actual(p), "Estructura · 0");
  assert.equal(await p.getByRole("tabpanel").count(), 1);
  assert.equal(await p.locator("#thumb-bar").isVisible(), false);
  await tab(p, "Estructura").press("End");
  assert.equal(await foco(p), "tab-more");
  await tab(p, "Más").press("Enter");
  assert.equal(await actual(p), "Más");
  await p.locator("#mobile-file-menu summary").press("Enter");
  await tab(p, "Más").press("Home");
  assert.equal(await actual(p), "Escribir");
});

test("Ir a, el editor de una tarjeta y los avisos revelan y enfocan su destino", opt, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  assert.equal(await p.locator("#mobile-navigation [role=tab]:visible").count(), 2);
  await irAlPanel(p, "Documento");
  await p.fill("#note-title", "Navegación");
  await tab(p, "Escribir").tap();
  await p.fill("#block-content", "\\ref{no-existe}");
  await p.tap("#thumb-add");
  for (const [name, panel, selector] of [["Contenido","Escribir","#block-content"],["Estructura","Estructura","#global-menu"],
    ["Resultado","Documento","#resultado-heading"],["Versiones","Más","#project-versions > summary"],["Preferencias","Más","#writing-preferences > summary"]]) {
    await tab(p, "Estructura").tap();
    await p.tap("#global-menu");
    await p.getByRole("menuitem", { name: "Ir a…" }).tap();
    await p.getByRole("menuitem", { name, exact: true }).tap();
    assert.equal(await actual(p), panel === "Estructura" ? "Estructura · 1" : panel);
    assert.ok(await p.locator(selector).evaluate(el => el === document.activeElement));
  }
  await irAlPanel(p, "Documento");
  await paleta(p);
  await p.tap("#generate");
  await p.getByRole("link", { name: "Ir al bloque Texto" }).tap();
  assert.equal(await actual(p), "Estructura · 1");
  await p.getByRole("button", { name: /^Editar Texto,/ }).tap();
  assert.equal(await actual(p), "Escribir");
  assert.equal(await foco(p), "block-content");
});

test("los cuatro paneles caben en dos pantallas con cinco bloques de una línea", opt, async t => {
  const { pagina: p } = await sesionDePrueba(t,"Pixel 7");
  assert.equal(await p.locator("#mobile-navigation [role=tab]:visible").count(), 2);
  await irAlPanel(p, "Documento");
  await p.fill("#note-title","Dimensiones");
  await tab(p, "Escribir").tap();
  for (let i=0; i<5; i++) { await p.fill("#block-content", "Línea " + i); await p.tap("#thumb-add"); }
  for (const name of ["Escribir","Estructura","Documento","Más"]) {
    await irAlPanel(p, name);
    assert.ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight * 2), name);
  }
});

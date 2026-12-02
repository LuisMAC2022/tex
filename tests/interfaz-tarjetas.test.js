import test, { after } from "node:test";
import assert from "node:assert/strict";
import { desplegar, cerrar, irAlPanel, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
const opts = { skip: omitir };
async function crear(p, value) {
  await p.fill("#block-content", value);
  await p.tap("#thumb-add");
  await irAlPanel(p, "Estructura");
}
const tarjetas = p => p.locator("#block-list article");
const acciones = card => card.getByRole("button", { name: /^Acciones para / });
test("la tarjeta de una línea cabe en 140 px y presenta ocho acciones en posiciones fijas", opts, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  await crear(p, "Una línea.");
  const card = tarjetas(p).first();
  assert.ok((await card.boundingBox()).height <= 140);
  assert.deepEqual(await card.locator(".block-actions > button:visible").evaluateAll(nodes => nodes.map(n => n.dataset.action)), ["edit", "child", "context"]);
  assert.equal(await card.locator(".block-actions summary").count(), 0);
  await acciones(card).press("Enter");
  const items = p.getByRole("menu", { name: "Menú del bloque" }).getByRole("menuitem");
  assert.deepEqual(await items.locator("span:last-child").allTextContents(),
    ["Subir", "Duplicar", "Copiar bloque", "Otras acciones", "Bajar", "Mover…", "Eliminar", "Pegar dentro"]);
  assert.equal(await items.first().evaluate(n => n === document.activeElement), true);
  for (const i of [0,4,7]) assert.equal(await items.nth(i).getAttribute("aria-disabled"), "true");
  await items.nth(1).click();
  assert.equal(await tarjetas(p).count(), 2);
  assert.match(await p.locator(":focus").getAttribute("aria-label"), /^Editar Texto,/);
  assert.equal(await p.locator(":focus").getAttribute("data-path"), "1");
  await acciones(tarjetas(p).nth(1)).tap();
  await p.getByRole("menuitem", { name: "Eliminar", exact: true }).tap();
  assert.match(await p.locator(":focus").getAttribute("aria-label"), /^Editar Texto,/);
  assert.equal(await p.locator(":focus").getAttribute("data-path"), "0");
});

test("Ver todo expande una vista de más de tres líneas y pegar dentro respeta la bandeja", opts, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  await crear(p, "Contenido que ocupa varias líneas. ".repeat(15));
  const card = tarjetas(p).first(), ver = card.getByRole("button", { name: "Ver todo" });
  const compacta = await card.locator(".block-preview").boundingBox();
  await ver.tap();
  assert.ok((await card.locator(".block-preview").boundingBox()).height > compacta.height);
  await acciones(card).tap();
  await p.getByRole("menuitem", { name: "Copiar bloque" }).tap();
  await acciones(card).tap();
  await p.getByRole("menuitem", { name: "Pegar dentro" }).tap();
  assert.equal(await p.locator("#block-list .block-children article").count(), 1);
});

test("una ecuación de una línea conserva sus límites de integral en la tarjeta compacta", opts, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  await p.selectOption("#block-type", "equation");
  await crear(p, "\\int_a^b f(x)\\,dx");
  const card = tarjetas(p).first();
  await card.locator(".katex-display").waitFor();
  assert.ok((await card.boundingBox()).height <= 140);
});

async function moverYDeshacer(t, dispositivo) {
  const { pagina: p } = await sesionDePrueba(t, dispositivo);
  const contenido = p.locator("#block-content");
  const guardar = p.locator(dispositivo ? "#thumb-add" : "#add-block");
  const seccion = async nombre => {
    if (!(await p.locator("#block-title").isVisible())) await p.click("#title-chip");
    await p.fill("#block-title", nombre);
    await contenido.fill("Texto de " + nombre);
    await guardar.click();
  };
  await seccion("Primera");
  await seccion("Segunda");
  await irAlPanel(p, "Estructura");
  const primera = p.locator('article[data-path="0"]');
  await primera.locator('[data-action="child"]').click();
  await p.selectOption("#block-type", "theorem");
  await contenido.fill("Enunciado inicial");
  await guardar.click();
  await irAlPanel(p, "Estructura");
  const original = p.locator('article[data-path="0.0"]');
  const id = await original.getAttribute("data-block-id");
  const tarjeta = p.locator('article[data-block-id="' + id + '"]');
  await tarjeta.locator('[data-action="edit"]').press("Enter");
  await contenido.fill("Enunciado pendiente");
  async function estructura() {
    const tab = p.getByRole("tab", { name: /^Estructura ·/ });
    if (await tab.isVisible()) await tab.press("Enter");
  }
  await estructura();
  await acciones(tarjeta).press("Enter");
  for (let i = 0; i < 5; i++) await p.keyboard.press("ArrowDown");
  assert.equal(await p.getByRole("menuitem", { name: "Mover…" }).evaluate(n => n === document.activeElement), true);
  await p.keyboard.press("Enter");
  await p.locator("#move-block-destination").press("End");
  await p.locator("#move-block-form").getByRole("button", {name:"Mover bloque"}).press("Enter");

  async function comprobar(ruta) {
    assert.equal(await tarjeta.getAttribute("data-path"), ruta);
    assert.equal(await p.locator("#editing-path").inputValue(), ruta);
    assert.equal(await contenido.inputValue(), "Enunciado pendiente");
    assert.equal(await contenido.evaluate(n => n === document.activeElement), true);
    assert.match(await tarjeta.locator(".block-preview").textContent(), /Enunciado inicial/);
  }
  await comprobar("1.0");
  await estructura();
  await desplegar(p, "#structure-options");
  await p.getByRole("button", { name: "Deshacer cambio de estructura", exact: true }).press("Enter");
  await comprobar("0.0");
  await contenido.press("Control+z");
  assert.equal(await contenido.inputValue(), "Enunciado inicial");
}

test("mover y deshacer conserva la edición por id y el foco en portátil", opts, async t => {
  await moverYDeshacer(t);
});
test("mover y deshacer conserva la edición por id y el foco en móvil", opts, async t => {
  await moverYDeshacer(t, "Pixel 7");
});

test("deshacer la creación cancela el borrador huérfano y enfoca Añadir bloque", opts, async t => {
  for (const dispositivo of [undefined, "Pixel 7"]) {
    const { pagina: p } = await sesionDePrueba(t, dispositivo);
    await p.fill("#block-content", "Primero");
    await p.click(dispositivo ? "#thumb-add" : "#add-block");
    await irAlPanel(p, "Estructura");
    await tarjetas(p).first().locator('[data-action="edit"]').press("Enter");
    await p.fill("#block-content", "Pendiente");
    await irAlPanel(p, "Estructura");
    await desplegar(p, "#structure-options");
    await p.locator("#undo-structure").press("Enter");
    assert.equal(await p.locator("#editing-path").inputValue(), "");
    assert.equal(await p.locator("#block-content").inputValue(), "");
    assert.equal(await p.locator(":focus").getAttribute("id"), dispositivo ? "thumb-add" : "add-block");
    assert.match(await p.locator("#app-status").textContent(), /estructura deshecho.*canceló la edición/);
  }
});

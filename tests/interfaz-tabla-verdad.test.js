import test, { after } from "node:test";
import assert from "node:assert/strict";
import { cerrar, irAlPanel, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

for (const device of [undefined, "Pixel 7"]) {
  test("la tabla de verdad respeta el orden y pide confirmar la regeneración" + (device ? " · " + device : ""), { skip: omitir }, async t => {
    const { pagina: p } = await sesionDePrueba(t, device);
    await irAlPanel(p, "Escribir");
    const field = p.locator("#block-content");
    if (device) {
      await field.focus();
      await p.keyboard.type("/verdad");
      await p.locator("#assist-list").getByText("Tabla de verdad", { exact: true }).click();
    } else {
      await p.click("#writing-tools-menu > summary");
      await p.click("#open-truth-table");
    }
    const dialog = p.locator("#truth-dialog");
    await dialog.locator("#truth-formulas").fill("p → (q ∧ p)");
    await dialog.getByRole("button", { name: "Bajar p", exact: true }).click();
    await dialog.locator("#truth-subformulas").check();
    await dialog.locator("#truth-values").selectOption("10");
    await dialog.getByRole("button", { name: "Crear tabla", exact: true }).click();
    const grid = p.getByRole("grid", { name: "Celdas de la tabla" });
    assert.equal(await grid.getByRole("gridcell").count(), 20);
    assert.match(await grid.getByRole("gridcell").first().getAttribute("aria-label"), /Fila 1, columna 1\. \$q\$/);
    await grid.getByRole("gridcell", { name: /^Fila 2, columna 4/ }).click();
    await field.fill("Manual");
    await p.click("#table-regenerate");
    const regenerate = dialog.getByRole("button", { name: "Regenerar", exact: true });
    p.once("dialog", confirmation => confirmation.dismiss());
    await regenerate.click();
    assert.ok(await dialog.isVisible());
    p.once("dialog", confirmation => confirmation.accept());
    await regenerate.click();
    assert.ok(await dialog.isHidden());
    assert.match(await grid.getByRole("gridcell", { name: /^Fila 2, columna 4/ }).getAttribute("aria-label"), /\. 1$/);
  });
}

test("el menú de tipos del teléfono abre la tabla de verdad", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  await irAlPanel(p, "Escribir");
  await p.tap("#type-chip");
  await p.getByRole("menuitem", { name: "Tabla de verdad", exact: true }).tap();
  const dialog = p.locator("#truth-dialog");
  assert.ok(await dialog.isVisible());
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).tap();
  assert.ok(await dialog.isHidden());
});

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { cerrar, desplegar, irAlPanel, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

for (const device of [undefined, "Pixel 7"]) {
  test("crear una tabla, editar y pegar celdas, deshacer y referir el bloque" + (device ? " · " + device : ""), { skip: omitir }, async t => {
    const { pagina: p } = await sesionDePrueba(t, device);
    await irAlPanel(p, "Escribir");
    const field = p.locator("#block-content");
    if (device) {
      await field.focus();
      await p.keyboard.type("/tab");
      await p.locator("#assist-list").getByText("Tabla", { exact: true }).click();
    } else await p.selectOption("#block-type", "table");
    await p.getByRole("button", { name: "2 × 2", exact: true }).click();
    await p.getByRole("button", { name: "Crear tabla", exact: true }).click();
    const grid = p.getByRole("grid", { name: "Celdas de la tabla" });
    assert.equal(await grid.getByRole("gridcell").count(), 4);
    await field.fill("$x$");
    await field.press("Enter");
    assert.match(await field.getAttribute("aria-label"), /Fila 1, columna 2/);
    await field.fill("Encabezado");
    if (device) {
      await grid.getByRole("gridcell", { name: /^Fila 2, columna 1/ }).tap();
      await p.tap("#table-menu");
      await p.getByRole("menuitem", { name: "Fila abajo", exact: true }).waitFor();
      await p.keyboard.press("Escape");
    } else {
      await grid.getByRole("gridcell", { name: /^Fila 2, columna 1/ }).click();
    }
    await field.evaluate(input => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", "a\tb\nc\td");
      input.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    });
    assert.equal(await grid.getByRole("gridcell").count(), 6);
    assert.equal(await field.inputValue(), "a");
    if (device) {
      await irAlPanel(p, "Estructura");
      await p.tap("#global-menu");
      await p.getByRole("menuitem", { name: "Deshacer cambio de estructura", exact: true }).tap();
      await irAlPanel(p, "Escribir");
    } else {
      await irAlPanel(p, "Estructura");
      await desplegar(p, "#structure-options");
      await p.locator("#undo-structure").press("Enter");
    }
    assert.equal(await grid.getByRole("gridcell").count(), 4);
    assert.equal(await field.inputValue(), "");
    if (device) await p.tap("#title-chip");
    if (await p.locator("#block-title").isHidden()) await p.click("#title-chip");
    await p.fill("#block-title", "Resultados");
    if (device) await p.tap("#thumb-add");
    else await p.click("#add-block");
    await p.selectOption("#block-type", "text");
    await field.focus();
    await p.keyboard.type("/ref");
    await p.locator("#assist-list").getByText("Referir", { exact: true }).click();
    const picker = p.locator("#reference-picker");
    await picker.getByRole("option", { name: /Tabla 1.*Resultados/ }).click();
    await picker.getByRole("button", { name: "Insertar", exact: true }).click();
    assert.equal(await field.inputValue(), "Tabla~\\ref{tab:resultados}");
  });
}

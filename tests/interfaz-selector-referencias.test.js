import test, { after } from "node:test";
import assert from "node:assert/strict";
import { cerrar, desplegar, irAlPanel, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

for (const device of [undefined, "Pixel 7"]) {
  test("el selector vuelve al cursor e inserta y deshace la etiqueta con la referencia" + (device ? " · " + device : ""), { skip: omitir }, async t => {
    const { pagina: p } = await sesionDePrueba(t, device);
    await irAlPanel(p, "Escribir");
    const field = p.locator("#block-content");
    await p.selectOption("#block-type", "definition");
    if (device) await p.tap("#title-chip");
    if (await p.locator("#block-title").isHidden()) await p.click("#title-chip");
    await p.fill("#block-title", "Límite uniforme");
    await field.fill("Sea $x$ un valor.");
    if (device) await p.tap("#thumb-add");
    else await p.click("#add-block");
    await p.selectOption("#block-type", "text");
    await field.fill("Antes después");
    await field.evaluate(input => input.setSelectionRange(6, 6));
    if (device) await p.tap("#thumb-menu");
    else await field.press("Shift+F10");
    await p.getByRole("menuitem", { name: "Referir" }).click();
    const picker = p.locator("#reference-picker");
    await picker.getByRole("searchbox").waitFor();
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => document.activeElement.id), "block-content");
    assert.equal(await field.evaluate(input => input.selectionStart), 6);
    if (device) await p.tap("#thumb-menu");
    else await field.press("Shift+F10");
    await p.getByRole("menuitem", { name: "Referir" }).click();
    const search = picker.getByRole("searchbox");
    await search.fill("limite");
    await picker.getByRole("option", { name: /Definición 1.*Límite uniforme.*sin etiqueta/ }).waitFor();
    await search.press("ArrowDown");
    await picker.getByRole("listbox").press("Space");
    await picker.getByRole("button", { name: "Insertar", exact: true }).click();
    assert.equal(await field.inputValue(), "Antes Definición~\\ref{def:limite-uniforme}después");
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
    assert.equal(await field.inputValue(), "Antes después");
    assert.equal(await field.evaluate(input => input.selectionStart), 6);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("tex-notes:autosave:v1")).blocks[0].label), undefined);
  });
}

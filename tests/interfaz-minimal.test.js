import test, { after } from "node:test";
import assert from "node:assert/strict";
import { cerrar, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

test("el editor empieza sin paneles y abre las opciones de Archivo solo cuando se piden", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t);
  const campo = p.locator("#block-content");
  assert.ok(await p.locator("#structure-panel").isHidden());
  assert.ok(await p.locator("#math-preview-panel").isHidden());
  assert.ok(await p.locator("#workspace-document").isHidden());
  assert.ok(await p.locator("#open-truth-table").isHidden());
  assert.ok((await campo.boundingBox()).height >= 400);
  await campo.fill("Derivada $x^2$");
  await campo.evaluate(el => el.setSelectionRange(1, 5));
  await p.click("#toggle-structure");
  await p.click("#review-writing");
  assert.ok(await p.locator("#structure-panel").isVisible());
  assert.ok(await p.locator("#math-preview").isVisible());
  await p.click("#focus-writing");
  assert.ok(await p.locator("#math-preview-panel").isHidden());
  await p.locator("#desktop-file-menu summary").press("Enter");
  assert.ok(await p.locator("#workspace-document").isVisible());
  await p.locator("#workspace-document").press("Escape");
  assert.ok(await p.locator("#workspace-document").isHidden());
  assert.equal(await p.locator("#desktop-file-menu summary").evaluate(el => el === document.activeElement), true);
  assert.equal(await campo.inputValue(), "Derivada $x^2$");
  assert.deepEqual(await campo.evaluate(el => [el.selectionStart, el.selectionEnd]), [1, 5]);
});

test("a 320 px los controles principales siguen arriba y Fórmulas no reemplaza Escribir", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t, "Pixel 7");
  await p.setViewportSize({ width: 320, height: 650 });
  const campo = p.locator("#block-content");
  assert.ok(await p.locator("#math-preview-panel").isHidden());
  assert.ok(await p.locator("#tab-document").isHidden());
  assert.ok((await campo.boundingBox()).y < 135);
  await campo.fill("Integral $x^2$");
  await p.tap("#mobile-review-writing");
  assert.equal(await p.locator("#tab-write").getAttribute("aria-selected"), "true");
  await p.locator("#math-preview .katex").first().waitFor({ state: "visible" });
  await p.tap("#mobile-export-palette");
  assert.ok(await p.locator("#export-palette").isVisible());
  await p.locator("#close-export-palette").tap();
  await p.tap("#mobile-file-menu summary");
  await p.tap("#tab-document");
  assert.equal(await p.locator("#tab-document").getAttribute("aria-selected"), "true");
  assert.ok(await p.locator("#mobile-file-menu").evaluate(el => !el.open));
  await p.tap("#tab-write");
  assert.equal(await campo.inputValue(), "Integral $x^2$");
});

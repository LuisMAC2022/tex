import test, { after } from "node:test";
import assert from "node:assert/strict";
import { desplegar, abrir, cerrar, codigo, foco, omitir, paleta, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
const options = { skip: omitir };

async function abrirPaquetes(page) {
  const mobile = page.locator("#tab-document");
  if (await mobile.isVisible()) await mobile.click();
  else if (await page.locator("#workspace-export").isVisible()) await page.locator("#workspace-export").click();
  await paleta(page);
  await page.locator("#open-packages").click();
  return page.getByRole("dialog", { name: "Paquetes" });
}

test("el diálogo de paquetes conserva el foco y cabe en escritorio, tableta y teléfono", options, async () => {
  for (const { width, height, touch, font } of [
    { width: 1366, height: 768 }, { width: 1024, height: 768 }, { width: 1024, height: 768, touch: true },
    { width: 412, height: 839, touch: true }, { width: 320, height: 568, touch: true, font: true },
  ]) {
    const { pagina: p, contexto, errores } = await abrir(touch ? "Pixel 7" : undefined, undefined, {
      viewport: { width, height }, isMobile: Boolean(touch && width <= 480),
    });
    try {
      p.setDefaultTimeout(6000);
      if (font) await p.addStyleTag({ content: "* { font-family: 'DejaVu Sans', sans-serif !important }" });
      const dialog = await abrirPaquetes(p);
      assert.ok(await dialog.evaluate(el => el.matches(":modal")));
      assert.equal(await foco(p), "package-query");
      const query = dialog.getByRole("combobox");
      await query.fill("clev");
      assert.equal(await query.getAttribute("aria-expanded"), "true");
      await query.press("ArrowDown");
      assert.match(await query.getAttribute("aria-activedescendant"), /^package-choice-/);
      await query.press("Enter");
      const toggle = dialog.getByRole("switch", { name: "Activar cleveref" });
      assert.equal(await toggle.isChecked(), false);
      const box = await toggle.boundingBox();
      assert.ok(box.height >= (touch ? 44 : 36));
      assert.equal(await dialog.evaluate(el => el.scrollWidth), await dialog.evaluate(el => el.clientWidth));
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth === innerWidth), true);
      assert.equal(await p.locator("#mobile-navigation [role=tab]").count(), 4);
      for (let i = 0; i < 4; i++) {
        await p.keyboard.press("Tab");
        assert.ok(await p.evaluate(() => document.activeElement.closest("#package-dialog") !== null));
      }
      await p.keyboard.press("Escape");
      assert.equal(await dialog.count(), 0);
      await p.waitForFunction(() => document.activeElement.id === (innerWidth < 768 ? "mobile-export-palette" : "open-export-palette"));
      assert.deepEqual(errores, []);
    } finally { await contexto.close(); }
  }
});

test("cleveref conserva las opciones en recarga, versiones y proyecto", options, async t => {
  const { pagina: p } = await sesionDePrueba(t);
  await p.getByRole("tab", { name: "Documento", exact: true }).click();
  await p.fill("#note-title", "Referencias");
  const dialog = await abrirPaquetes(p);
  await dialog.getByRole("combobox").fill("cleveref");
  await dialog.getByRole("option", { name: /^cleveref ·/ }).click();
  await dialog.getByRole("switch", { name: "Activar cleveref" }).check();
  await dialog.getByLabel("capitalise").check();
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  const original = await codigo(p);
  assert.match(original, /\\usepackage\[spanish,capitalise\]\{cleveref\}/);
  await desplegar(p, "#project-versions");
  await p.fill("#version-label", "Con cleveref");
  await p.click("#save-version");
  const version = p.locator("#version-list li").filter({ hasText: "Con cleveref" }).first();
  await version.waitFor();
  await p.reload();
  await p.click("#recover-session");
  assert.equal(await codigo(p), original);
  await abrirPaquetes(p);
  await dialog.getByRole("combobox").fill("cleveref");
  await dialog.getByRole("option", { name: /^cleveref ·/ }).click();
  await dialog.getByRole("switch", { name: "Activar cleveref" }).uncheck();
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  assert.doesNotMatch(await codigo(p), /\{cleveref\}/);
  p.once("dialog", event => event.accept());
  await desplegar(p, "#project-versions");
  await version.getByRole("button", { name: /^Restaurar/ }).click();
  await p.getByRole("tab", { name: "Resultado", exact: true }).click();
  await p.getByText(/Versión restaurada\. Se guardó un respaldo/).waitFor();
  assert.equal(await codigo(p), original);
  const download = p.waitForEvent("download");
  await desplegar(p, "#project-versions");
  await p.click("#export-project");
  const file = await (await download).path();
  const { pagina: other } = await sesionDePrueba(t);
  await other.getByRole("tab", { name: "Resultado", exact: true }).click();
  await desplegar(other, "#project-versions");
  await other.setInputFiles("#import-project", file);
  await other.locator("#version-status").filter({ hasText: /Proyecto importado con respaldo/ }).waitFor({ state: "attached" });
  assert.equal(await codigo(other), original);
});

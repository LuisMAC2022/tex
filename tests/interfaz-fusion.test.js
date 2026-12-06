import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cerrar, desplegar, irAlPanel, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
for (const device of [undefined, "Pixel 7"]) {
  test("el ejemplo fusiona dos ediciones y descarga un proyecto sin alterar la nota abierta" + (device ? " · teléfono" : " · portátil"), { skip: omitir }, async t => {
    const { pagina:p } = await sesionDePrueba(t, device);
    if (device) await p.setViewportSize({ width:320, height:568 });
    await p.fill("#block-content", "Mi borrador sigue abierto.");
    await irAlPanel(p, device ? "Más" : "Resultado");
    await desplegar(p, "#project-versions");
    await p.click("#open-project-merge");
    const dialog = p.getByRole("dialog", { name:"Fusionar versiones" });
    await dialog.getByRole("button", {name:"Cargar ejemplo"}).click();
    await dialog.getByText("Conflictos por resolver: 1", {exact:false}).waitFor();
    assert.match(await p.locator("#merge-changes").innerText(), /Orden y ubicación.*Mi copia/);
    assert.match(await p.locator("#merge-changes").innerText(), /Continuidad de una suma.*Otra copia/);
    assert.ok(await p.locator("#merge-download").isDisabled());
    await dialog.getByRole("radio", {name:"Escribir mi versión"}).check();
    await dialog.getByLabel("Texto de la fusión").fill("x^2 = 4");
    assert.match(await p.locator("#merge-outline").textContent(), /mismo punto/);
    assert.match(await p.locator("#merge-outline").textContent(), /x\^2 = 4/);
    const [file] = await Promise.all([p.waitForEvent("download"), p.click("#merge-download")]);
    assert.equal(file.suggestedFilename(), "notas-fusionadas.json");
    const exported = JSON.parse(await readFile(await file.path(), "utf8"));
    assert.equal(exported.versions.length, 3);
    assert.equal(exported.current.blocks[0].children[0].id, "b00000002");
    assert.equal(exported.current.blocks[1].content, "x^2 = 4");
    await p.click("#close-project-merge");
    await irAlPanel(p, "Escribir");
    assert.equal(await p.inputValue("#block-content"), "Mi borrador sigue abierto.");
  });
}

test("mis tres archivos JSON usan el mismo flujo, con validación por identidad", { skip: omitir }, async t => {
  const { pagina:p } = await sesionDePrueba(t);
  await irAlPanel(p, "Resultado");
  await desplegar(p, "#project-versions");
  await p.click("#open-project-merge");
  await desplegar(p, "#merge-files");
  const files = await p.evaluate(() => TexNotes.mergeProjectExample().map(project => ({
    ...project, kind: "notas-latex-proyecto", version: 1, exportedAt: "2026-12-04T00:00:00.000Z", versions: [],
  })));
  for (const [i, side] of ["base","local","incoming"].entries()) {
    await p.setInputFiles("#merge-" + side, { name:side + ".json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(files[i])) });
  }
  await p.click("#merge-read");
  await p.getByText("Tus archivos · Conflictos por resolver: 1").waitFor();
  await p.getByRole("radio", {name:"Usar la otra copia"}).check();
  assert.ok(await p.locator("#merge-download").isEnabled());
  await p.setInputFiles("#merge-incoming", { name:"otra.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify({...files[2],documentId:"dotro0001"})) });
  await p.click("#merge-read");
  await p.getByText(/Los tres archivos deben pertenecer al mismo documento/).waitFor();
  assert.ok(await p.locator("#merge-download").isDisabled());
});

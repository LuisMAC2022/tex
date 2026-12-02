import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { desplegar, cerrar, irAlPanel, omitir, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
const urlA = "https://www.overleaf.com/project/0123456789abcdef01234567";
const urlB = "https://www.overleaf.com/project/fedcba9876543210fedcba98";

test("el vínculo válido se desactiva sin conexión y la descarga utiliza el nombre vinculado", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t);
  await irAlPanel(p, "Documento");
  await p.fill("#note-title", "Mi documento");
  await irAlPanel(p, "Exportar");
  await p.click("#overleaf-project > summary");
  const linked = p.getByRole("link", { name: "Abrir proyecto vinculado" });
  const create = p.getByRole("button", { name: "Crear proyecto en Overleaf" });
  await p.fill("#overleaf-url", urlA + "?editor=1");
  await p.locator("#overleaf-url-error").waitFor();
  assert.equal(await linked.getAttribute("href"), null);
  await p.fill("#overleaf-url", urlA);
  assert.equal(await linked.getAttribute("href"), urlA);
  assert.equal(await linked.getAttribute("target"), "_blank");
  assert.equal(await linked.getAttribute("rel"), "noopener");

  const setOnline = online => p.evaluate(online => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: online });
    window.dispatchEvent(new Event(online ? "online" : "offline"));
  }, online);
  await setOnline(false);
  assert.ok(await create.isDisabled());
  assert.ok(await linked.isDisabled());
  assert.equal(await linked.getAttribute("href"), null);
  await p.fill("#overleaf-file", "Tema Álgebra.TEX");
  const download = p.waitForEvent("download");
  await p.getByRole("button", { name: "Descargar .tex actualizado", exact: true }).click();
  assert.equal((await download).suggestedFilename(), "tema-algebra.tex");
  await setOnline(true);
  assert.ok(await create.isEnabled());
  assert.equal(await linked.getAttribute("href"), urlA);
});

test("el proyecto JSON y la recuperación conservan el vínculo propio de cada documento", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t);
  await irAlPanel(p, "Documento");
  await p.fill("#note-title", "Documento A");
  await irAlPanel(p, "Exportar");
  await p.click("#overleaf-project > summary");
  await p.fill("#overleaf-url", urlA);
  await p.fill("#overleaf-file", "apuntes-a.tex");
  const download = p.waitForEvent("download");
  await desplegar(p, "#project-versions");
  await p.click("#export-project");
  const project = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(project.kind, "notas-latex-proyecto");
  assert.deepEqual(project.current.overleaf, { url: urlA, file: "apuntes-a.tex" });

  const other = {
    ...project, documentId: "d87654321", versions: [],
    current: { ...project.current, metadata: { ...project.current.metadata, title: "Documento B" },
      overleaf: { url: urlB, file: "apuntes-b.tex" } },
  };
  await p.setInputFiles("#import-project", {
    name: "documento-b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(other)),
  });
  await irAlPanel(p, "Exportar");
  await p.getByText(/Proyecto importado con respaldo/).waitFor();
  assert.equal(await p.inputValue("#overleaf-url"), urlB);
  assert.equal(await p.inputValue("#overleaf-file"), "apuntes-b.tex");

  p.once("dialog", dialog => dialog.accept());
  await p.getByRole("button", { name: /^Restaurar .*Antes de importar.*Documento A/ }).click();
  await irAlPanel(p, "Exportar");
  await p.getByText(/Versión restaurada\. Se guardó un respaldo/).waitFor();
  assert.equal(await p.inputValue("#overleaf-url"), urlA);
  assert.equal(await p.inputValue("#overleaf-file"), "apuntes-a.tex");

  await p.reload();
  await p.click("#recover-session");
  await irAlPanel(p, "Exportar");
  assert.equal(await p.inputValue("#overleaf-url"), urlA);
  assert.equal(await p.inputValue("#overleaf-file"), "apuntes-a.tex");
});

for (const [device, keepLocal] of [[undefined, false], ["Pixel 7", true]]) {
  test("resolver el conflicto de Overleaf conserva la otra copia como respaldo" + " · " + (device || "portátil"), { skip: omitir }, async t => {
    const { pagina: p } = await sesionDePrueba(t, device);
    await irAlPanel(p, "Documento");
    await p.fill("#note-title", "Copia local");
    await irAlPanel(p, "Exportar");
    const latex = "\\documentclass{article}\n";
    const project = await p.evaluate(tex => {
      const documentId = localStorage.getItem("tex-notes:active-document");
      return TexNotes.overleafPackage({ documentId, metadata: { title: "Copia de Overleaf" }, blocks: [] },
        tex, "2026-12-01T20:00:00.000Z").files[1].text;
    }, latex);
    await p.setInputFiles("#overleaf-intake-files", [
      { name: "main.tex", mimeType: "application/x-tex", buffer: Buffer.from(latex) },
      { name: "notas.json", mimeType: "application/json", buffer: Buffer.from(project) },
    ]);
    await p.getByText("Hay cambios en los dos lados").waitFor();
    assert.equal(await p.inputValue("#note-title"), "Copia local");
    const chosen = keepLocal ? "Conservar la copia local" : "Conservar la copia de Overleaf";
    await p.getByRole("button", { name: chosen }).click();
    await p.locator("#overleaf-intake").waitFor({ state: "hidden" });
    assert.equal(await p.inputValue("#note-title"), keepLocal ? "Copia local" : "Copia de Overleaf");
    await irAlPanel(p, "Exportar");
    const backup = keepLocal ? /Copia de Overleaf.*respaldo/ : /Antes de importar.*Copia local/;
    await p.locator("#version-list li").filter({ hasText: backup }).waitFor({ state: "attached" });
  });
}

test("revisar un cambio de Overleaf indica el bloque y permite volver a su tarjeta", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t);
  await irAlPanel(p, "Exportar");
  const bundle = await p.evaluate(url => {
    const documentId = localStorage.getItem("tex-notes:active-document");
    const snapshot = { documentId, metadata: { title: "Envío" }, overleaf: { url, file: "main.tex" },
      blocks: [{ id: "b00000001", type: "text", title: "Demostración propia", content: "Frase enviada", children: [] }] };
    const current = TexNotes.documentSnapshot(snapshot);
    return TexNotes.overleafPackage(snapshot, TexNotes.generateLatex(current));
  }, urlA);
  await p.setInputFiles("#import-project", {
    name: "notas.json", mimeType: "application/json", buffer: Buffer.from(bundle.files[1].text),
  });
  await irAlPanel(p, "Exportar");
  await p.getByText(/Proyecto importado con respaldo/).waitFor();
  await p.click("#overleaf-project > summary");
  await p.click("#update-overleaf");
  const chooser = p.waitForEvent("filechooser");
  await p.click("#overleaf-check");
  await (await chooser).setFiles([
    { name: "notas.json", mimeType: "application/json", buffer: Buffer.from(bundle.files[1].text) },
    { name: "main.tex", mimeType: "application/x-tex", buffer: Buffer.from(bundle.files[0].text.replace("Frase enviada", "Cambio externo")) },
  ]);
  const report = p.locator("#overleaf-report");
  await report.getByText("Demostración propia · Texto").waitFor();
  assert.match(await report.textContent(), /− Frase enviada/);
  assert.match(await report.textContent(), /\+ Cambio externo/);
  assert.equal(await p.locator("#overleaf-unreviewed").getAttribute("hidden"), null);
  await report.getByRole("button", { name: "Revisado" }).click();
  assert.notEqual(await p.locator("#overleaf-unreviewed").getAttribute("hidden"), null);
  await report.getByRole("button", { name: "Ir al bloque" }).click();
  assert.equal(await p.evaluate(() => document.activeElement.closest("article")?.dataset.blockId), "b00000001");
  assert.match(await p.locator("#block-list article").textContent(), /Frase enviada/);
});

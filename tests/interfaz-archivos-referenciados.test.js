import test, { after } from "node:test";
import assert from "node:assert/strict";
import { exampleState } from "./example-state.mjs";
import { cerrar, desplegar, irAlPanel, omitir, paleta, sesionDePrueba } from "./navegador.mjs";

after(cerrar);

test("al generar el ejemplo con una imagen aparecen las rutas y sus enlaces a la estructura", { skip: omitir }, async t => {
  const { pagina: p } = await sesionDePrueba(t);
  const tab = () => irAlPanel(p, "Resultado");
  await tab();
  const files = p.getByRole("region", { name: "Archivos que debes subir a Overleaf" });
  assert.ok(await files.isHidden());

  const current = {
    ...exampleState, version: 1,
    blocks: [...exampleState.blocks,
      { type: "image", title: "Recinto", content: "figuras/recinto.pdf" },
      { type: "text", content: "\\input{capitulos/ampliacion} % \\input{borrador}" }],
  };
  const project = { kind: "notas-latex-proyecto", version: 1, documentId: "d12345678",
    exportedAt: "2026-12-01T12:00:00Z", versions: [], current };
  await p.setInputFiles("#import-project", {
    name: "calculo-3.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project)),
  });
  await tab();
  await p.getByText(/Proyecto importado con respaldo/).waitFor();
  await desplegar(p, "#export-options");
  await (await paleta(p)).getByRole("button", { name: "Regenerar", exact: true }).click();
  await files.waitFor();
  const items = files.getByRole("listitem");
  assert.equal(await items.count(), 2);
  assert.match(await items.nth(0).innerText(), /figuras\/recinto\.pdf/);
  assert.match(await items.nth(1).innerText(), /capitulos\/ampliacion\.tex.*detectado en el contenido/);

  await p.click("#overleaf-project > summary");
  const upload = p.getByText("Súbelos al proyecto vinculado con estas mismas rutas");
  assert.ok(await upload.isHidden());
  await p.fill("#overleaf-url", "https://www.overleaf.com/project/0123456789abcdef01234567");
  await upload.waitFor();

  const link = items.nth(0).getByRole("link", { name: "Ir al bloque 7", exact: true });
  const destination = await link.getAttribute("href");
  await link.click();
  assert.equal(await p.locator(destination).evaluate(button => button === document.activeElement), true);
});

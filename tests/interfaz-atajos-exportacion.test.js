import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { abrir, cerrar, foco, irAlPanel, omitir, paleta, sesionDePrueba } from "./navegador.mjs";

after(cerrar);
const opts = { skip: omitir };
const comandos = [
  ["#download-tex", "Descargar .tex actualizado", "D"],
  ["#open-overleaf", "Crear proyecto en Overleaf", "O"],
  ["#copy-code", "Copiar código", "C"],
  ["#generate", "Regenerar", "R"],
  ["#download-safe", "Descargar .tex en modo seguro", "M"],
  ["#open-packages", "Gestionar paquetes", "P"],
];
async function nota(p) {
  await irAlPanel(p, "Documento");
  await p.fill("#note-title", "Nota con atajos");
  await irAlPanel(p, "Escribir");
  await p.fill("#block-content", "Párrafo confirmado");
  await p.click("#add-block");
  await p.fill("#block-content", "Texto todavía en edición");
}
async function descarga(p, action) {
  const [file] = await Promise.all([p.waitForEvent("download"), action()]);
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}

test("la paleta filtra, conserva los nombres accesibles y devuelve el foco al cerrar", opts, async t => {
  const { pagina:p } = await sesionDePrueba(t);
  await irAlPanel(p, "Resultado");
  const dialog = await paleta(p);
  assert.equal(await foco(p), "export-command-query");
  for (const [id, label, key] of comandos) {
    const button = dialog.getByRole("button", { name: label, exact:true });
    assert.equal(await button.getAttribute("id"), id.slice(1));
    assert.equal(await button.getAttribute("aria-keyshortcuts"), "Alt+Shift+" + key);
    const hint = button.locator("kbd");
    assert.equal(await hint.textContent(), "Alt+Mayús+" + key);
    assert.equal(await hint.getAttribute("aria-hidden"), "true");
    assert.ok(await hint.isVisible());
  }
  const search = dialog.getByRole("searchbox", { name:"Buscar un comando" });
  await search.fill("xyz");
  assert.ok(await dialog.getByRole("status").isVisible());
  await search.press("Enter");
  assert.ok(await dialog.isVisible());
  await search.fill("codigo");
  await search.press("ArrowDown");
  assert.equal(await foco(p), "copy-code");
  await p.keyboard.press("ArrowUp");
  assert.equal(await foco(p), "export-command-query");
  await search.press("Escape");
  assert.ok(await dialog.isHidden());
  assert.equal(await foco(p), "open-export-palette");
  await paleta(p);
  assert.equal(await search.inputValue(), "");
  await search.fill("paquetes");
  await search.press("Enter");
  assert.ok(await dialog.isHidden());
  await p.locator("#package-dialog").waitFor();
  await p.click("#package-close");
  await p.waitForFunction(() => document.activeElement.id === "open-export-palette");
});

test("descargar y copiar por teclado o clic producen los mismos bytes sin alterar el borrador", opts, async t => {
  const { pagina:p, contexto } = await sesionDePrueba(t);
  await contexto.grantPermissions(["clipboard-read", "clipboard-write"]);
  await nota(p);
  await paleta(p);
  const clicked = await descarga(p, () => p.click("#download-tex"));
  assert.match(clicked.bytes.toString(), /Párrafo confirmado/);
  assert.doesNotMatch(clicked.bytes.toString(), /Texto todavía/);
  await paleta(p);
  await p.click("#copy-code");
  assert.equal(await p.locator("#workspace-write").getAttribute("aria-selected"), "true");
  await p.waitForFunction(() => document.querySelector("#app-status").textContent === "Código LaTeX copiado.");
  const readClipboard = () => p.evaluate(() => navigator.clipboard.readText());
  assert.equal(await readClipboard(), clicked.bytes.toString());
  await p.evaluate(() => navigator.clipboard.writeText("antes del atajo"));

  await irAlPanel(p, "Escribir");
  const field = p.locator("#block-content");
  await field.focus();
  await field.evaluate(el => el.setSelectionRange(2, 7));
  const shortcut = await descarga(p, () => p.keyboard.press("Alt+Shift+KeyD"));
  assert.deepEqual(shortcut, clicked);
  await p.keyboard.press("Alt+Shift+KeyC");
  await p.waitForFunction(async expected => await navigator.clipboard.readText() === expected, clicked.bytes.toString());
  assert.equal(await foco(p), "block-content");
  assert.equal(await field.inputValue(), "Texto todavía en edición");
  assert.deepEqual(await field.evaluate(el => [el.selectionStart, el.selectionEnd]), [2, 7]);
});

test("los atajos ceden ante modales, símbolos, anillo, un evento consumido o un botón desactivado", opts, async t => {
  const { pagina:p } = await sesionDePrueba(t);
  await nota(p);
  await p.evaluate(() => {
    window.executed = [];
    for (const button of document.querySelectorAll("[data-export-action]")) {
      button.addEventListener("click", () => window.executed.push(button.id));
    }
  });
  await p.focus("#block-content");
  await p.keyboard.press("Alt+Shift+KeyP");
  await p.locator("#package-dialog").waitFor();
  await p.keyboard.press("Alt+Shift+KeyC");
  await p.keyboard.press("Alt+Shift+KeyD");
  await p.click("#package-close");
  await p.selectOption("#block-type", "equation");
  await p.click("#symbol-details > summary");
  await p.focus("#symbol-search");
  assert.equal(await foco(p), "symbol-search");
  await p.keyboard.press("Alt+Shift+KeyR");
  await p.focus("#block-content");
  await p.keyboard.press("Shift+F10");
  assert.ok(await p.locator(".radial-layer").isVisible());
  await p.keyboard.press("Alt+Shift+KeyM");
  await p.keyboard.press("Escape");
  await p.evaluate(() => {
    document.querySelector("#open-overleaf").disabled = true;
    document.querySelector("#block-content").addEventListener("keydown", e => {
      if (e.code === "KeyD") e.preventDefault();
    });
  });
  await p.focus("#block-content");
  await p.keyboard.press("Alt+Shift+KeyO");
  await p.keyboard.press("Alt+Shift+KeyD");
  assert.deepEqual(await p.evaluate(() => window.executed), ["open-packages"]);
  await p.keyboard.press("Alt+Shift+KeyR");
  assert.match(await p.inputValue("#latex-output"), /Párrafo confirmado/);
  assert.deepEqual(await p.evaluate(() => window.executed), ["open-packages", "generate"]);
});

test("los atajos con Opción en Mac reutilizan el envío de Overleaf y la descarga segura", opts, async t => {
  const sesion = await abrir(undefined, () => {
    Object.defineProperty(navigator, "userAgentData", { value: { platform:"macOS" } });
    const nativeSubmit = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function () {
      if (this.action === "https://www.overleaf.com/docs") {
        window.overleafSubmissions ??= [];
        window.overleafSubmissions.push([...new FormData(this)]);
      } else nativeSubmit.call(this);
    };
  });
  t.after(async () => { await sesion.contexto.close(); assert.deepEqual(sesion.errores, []); });
  const p = sesion.pagina;
  p.setDefaultTimeout(6000);
  await nota(p);
  await paleta(p);
  assert.equal(await p.locator("#open-overleaf kbd").textContent(), "⌥⇧O");
  await p.click("#open-overleaf");
  await irAlPanel(p, "Escribir");
  await p.focus("#block-content");
  await p.keyboard.press("Alt+Shift+KeyO");
  const submissions = await p.evaluate(() => window.overleafSubmissions);
  assert.equal(submissions.length, 2);
  const [files1, files2] = submissions.map(rows => rows.filter(([name]) => name === "snip_uri[]"));
  assert.equal(files1.length, 2);
  assert.equal(files2.length, 2);
  // El .tex es idéntico; notas.json tiene la fecha de cada envío.
  assert.deepEqual(files1[0], files2[0]);
  const safe = await descarga(p, () => p.keyboard.press("Alt+Shift+KeyM"));
  assert.match(safe.name, /modo-seguro\.tex$/);
  assert.match(safe.bytes.toString(), /Párrafo confirmado/);
});

test("en 320 px las pistas no ocupan espacio y Generar documento conserva su pista", opts, async t => {
  const { pagina:p } = await sesionDePrueba(t,"Pixel 7");
  await p.setViewportSize({ width:320, height:568 });
  await irAlPanel(p,"Documento");
  await p.fill("#note-title", "Nota móvil");
  const dialog = await paleta(p);
  assert.notEqual(await foco(p), "export-command-query", "el teclado no debe abrirse con el primer toque");
  const box = await dialog.boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 320 && box.y + box.height <= 568);
  for (const [id] of comandos) assert.ok(await p.locator(id + " kbd").isHidden());
  const generar = dialog.getByRole("button",{ name:"Generar documento", exact:true });
  await generar.tap();
  await dialog.waitFor({ state:"hidden" });
  assert.match(await p.inputValue("#latex-output"), /Nota móvil/);
  await paleta(p);
  assert.equal(await generar.getAttribute("aria-keyshortcuts"), "Alt+Shift+R");
  assert.equal(await generar.locator("kbd").textContent(), "Alt+Mayús+R");
  assert.ok(await generar.locator("kbd").isHidden());
});

test("la exportación sin título conserva el editor y omite la portada", opts, async t => {
  const { pagina:p } = await sesionDePrueba(t);
  await p.fill("#block-content", "Borrador no confirmado");
  const result = await descarga(p, () => p.keyboard.press("Alt+Shift+KeyD"));
  assert.doesNotMatch(result.bytes.toString(), /\\(?:maketitle|title\{)/);
  assert.doesNotMatch(result.bytes.toString(), /Borrador no confirmado/);
  assert.equal(await foco(p), "block-content");
  assert.equal(await p.locator("#workspace-write").getAttribute("aria-selected"), "true");
  await irAlPanel(p, "Resultado");
  await paleta(p);
  assert.equal(await p.locator("#generate > span").textContent(), "Regenerar");
  await p.click("#generate");
  assert.equal(await foco(p), "open-export-palette");
  await p.setViewportSize({ width:400, height:736 });
  await irAlPanel(p, "Documento");
  await paleta(p);
  assert.equal(await p.locator("#generate > span").textContent(), "Generar documento");
  assert.equal(await p.locator("#generate kbd").textContent(), "Alt+Mayús+R");
});

for (const device of [undefined, "Pixel 7"]) {
  test("Exportar se despliega en Escribir sin guardar ni perder el borrador" + (device ? " · teléfono" : " · portátil"), opts, async t => {
    const { pagina:p } = await sesionDePrueba(t, device);
    if (device) await p.setViewportSize({width:320,height:568});
    const writing = p.getByRole("tab", {name:"Escribir", exact:true});
    const editor = p.locator("#block-content");
    await editor.fill("Un borrador que todavía no confirmé");
    await editor.evaluate(el => el.setSelectionRange(3, 10));
    const trigger = p.getByRole("button", {name:"Exportar", exact:true});
    const anchor = await trigger.boundingBox();
    const dialog = await paleta(p);
    const bounds = await dialog.boundingBox();
    assert.ok(bounds.y >= anchor.y + anchor.height && bounds.y - anchor.y - anchor.height <= 10);
    assert.equal(await writing.getAttribute("aria-selected"), "true");
    assert.ok(await p.locator("#resultado-heading").isHidden());
    assert.equal(await p.inputValue("#latex-output"), "", "abrir la paleta no genera un documento");
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    if (device) await dialog.getByRole("button", {name:"Cerrar",exact:true}).tap();
    else await p.mouse.click(12, 190);
    await dialog.waitFor({state:"hidden"});
    await p.waitForFunction(() => document.activeElement.getAttribute("aria-expanded") === "false");
    assert.equal(await writing.getAttribute("aria-selected"), "true");
    assert.equal(await editor.inputValue(), "Un borrador que todavía no confirmé");
    assert.deepEqual(await editor.evaluate(el => [el.selectionStart, el.selectionEnd]), [3, 10]);
  });
}

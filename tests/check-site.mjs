import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir, access } from "node:fs/promises";
import { loadTexNotes } from "./load-app.mjs";

const { BLOCK_TYPES, acceptsChildren, blockToLatex } = await loadTexNotes();

const html = await readFile("index.html", "utf8");
assert.match(html, /^<!doctype html>/i, "Falta doctype");
assert.equal((html.match(/<main\b/g) || []).length, 1, "Debe existir un único main");
assert.equal((html.match(/<h1\b/g) || []).length, 1, "Debe existir un único h1");
assert.match(html, /href="#contenido-principal"/, "Falta el enlace de salto");
assert.match(html, /<main id="contenido-principal" tabindex="-1">/, "El destino del enlace de salto debe poder recibir foco sin entrar en la secuencia de Tab");
// Restricción file://: scripts clásicos en orden de dependencia, nunca módulos ES.
assert.doesNotMatch(html, /<script[^>]+type="module"/, "los scripts no deben ser módulos ES");
assert.match(html, /<button\b[^>]*\bid="download-tex"[^>]*>/, "Falta el botón de descarga local .tex");
const scripts = [...html.matchAll(/<script src="(assets\/[^"]+)"><\/script>/g)].map((match) => match[1]);
assert.ok(scripts.includes("assets/js/file-download.js") && existsSync("assets/js/file-download.js"), "Falta el script de descarga local");
assert.deepEqual(scripts, ["assets/js/clipboard.js", "assets/js/error-report.js", "assets/js/local-errors.js", "assets/vendor/katex/katex.min.js", "assets/js/block-types.js", "assets/js/packages/catalog.file.js", "assets/js/packages/native-packages.js", "assets/js/packages/validate.js", "assets/js/packages/sty.js", "assets/js/packages/state.js", "assets/js/packages/plan.js", "assets/js/packages/search.js", "assets/js/packages/log.js", "assets/js/table-model.js", "assets/js/graphics/expression.js", "assets/js/graphics/spatial.js", "assets/js/graphics/geometry.js", "assets/js/graphics/model.js", "assets/js/block-tree.js", "assets/js/outline.js", "assets/js/build-document.js", "assets/js/latex-generator.js", "assets/js/file-download.js", ...(scripts.includes("assets/js/overleaf.js") ? ["assets/js/overleaf.js"] : []), "assets/js/math-symbols.js", "assets/js/text-insertion.js", "assets/js/math-preview.js", "assets/js/shortcuts.js", "assets/js/actions.js", "assets/js/image-options.js", "assets/js/list-outline.js", "assets/js/cross-references.js", "assets/js/references.js", "assets/js/content-check.js", "assets/js/referenced-files.js", "assets/js/content-check-ui.js", "assets/js/editing-assist.js", "assets/js/completion.js", "assets/js/reference-picker.js", "assets/js/templates.js", "assets/js/macros.js", "assets/js/config-parts.js", "assets/js/menus.js", "assets/js/radial.js", "assets/js/versions.js", "assets/js/document-library.js", "assets/js/document-library-ui.js", "assets/js/project-merge.js", "assets/js/project-merge-ui.js", "assets/js/zip-reader.js", "assets/js/text-diff.js", "assets/js/overleaf-sync.js", "assets/js/version-storage.js", "assets/js/selection-scope.js", "assets/js/menu-config.js", "assets/js/radial-controller.js", "assets/js/block-actions.js", "assets/js/action-bindings.js", "assets/js/thumb-bar.js", "assets/js/desktop-cards.js", "assets/js/block-form.js", "assets/js/structure-view.js", "assets/js/mobile-panels.js", "assets/js/portable-config.js", "assets/js/alias-editor.js", "assets/js/menu-editor.js", "assets/js/suggestion-sources.js", "assets/js/suggestion-list.js", "assets/js/move-dialog.js", "assets/js/packages/manager.js", "assets/js/graphics/svg.js", "assets/js/graphics/editor.js", "assets/js/table-editor.js", "assets/js/truth-table.js", "assets/js/app.js", "assets/js/export-palette.js", "assets/js/desktop-frame.js", "assets/js/desktop-editor.js"], "faltan scripts o el orden de carga es incorrecto");
assert.match(html, /<link rel="stylesheet" href="assets\/vendor\/katex\/katex\.min\.css">/, "Falta la hoja vendorizada de KaTeX");
assert.match(html, /<input id="course"[^>]+value="Cálculo III \(1352\)">/, "El curso debe aparecer prellenado desde el temario");
assert.match(html, /<input id="teacher"[^>]+value="Guzmán Fuentes Ricardo">/, "El profesor debe aparecer prellenado desde el temario");
assert.match(html, /<input id="date"[^>]+type="date">/, "La fecha no debe ir fija en el HTML: app.js escribe la de hoy");
for (const page of [html, ...await Promise.all((await readdir("diagnostico")).filter(name => name.endsWith(".html")).map(name => readFile("diagnostico/" + name, "utf8")))]) {
  assert.doesNotMatch(page, /(?:src|href)\s*=\s*["']\/(?!\/)|url\(\s*["']?\/(?!\/)/i, "Las rutas internas no deben partir de la raíz");
}
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
assert(ids.has("math-preview") && ids.has("math-preview-status"), "Falta la vista previa matemática o su estado");
assert.doesNotMatch(html, /id="math-preview"[^>]*aria-live/, "La vista matemática no debe anunciar cada renderizado");
for (const match of html.matchAll(/<label\s+for="([^"]+)"/g)) assert(ids.has(match[1]), `label apunta a id inexistente: ${match[1]}`);
for (const match of html.matchAll(/(?:src|href)="((?:assets|examples)\/[^"#]+)"/g)) await access(match[1]);
const katexDir = "assets/vendor/katex";
const katexCss = await readFile(`${katexDir}/katex.min.css`, "utf8");
const katexFonts = [...katexCss.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)];
assert(katexFonts.length, "La hoja de KaTeX debe referenciar fuentes locales WOFF2");
for (const [, font] of katexFonts) await access(`${katexDir}/${font}`);
await access(`${katexDir}/LICENSE`);

// El editor apunta a un nodo por ruta, no por índice de primer nivel, y dice
// siempre dónde caerá el bloque siguiente.
assert(ids.has("editing-path"), "Falta el campo de ruta en edición");
assert(ids.has("parent-path"), "Falta el campo de ruta del bloque padre");
assert(ids.has("block-target"), "Falta el texto que indica dónde se añadirá el bloque");
assert.doesNotMatch(html, /id="editing-index"/, "el índice plano de edición fue sustituido por la ruta");
// La ayuda visible tiene que decir que el contenido se copia tal cual y que
// los caracteres reservados los escribe la persona: es la diferencia con el
// contrato anterior y lo que evita que alguien espere un escapado automático.
const help = html.match(/<small id="block-help">([\s\S]*?)<\/small>/);
assert(help, "Falta la ayuda del campo de contenido");
assert.match(help[1], /tal cual/i, "La ayuda debe decir que el contenido se copia tal cual");
for (const fragment of ["\\%", "\\&amp;", "\\$"]) assert(help[1].includes(fragment), `La ayuda debe mostrar el escape ${fragment}`);
assert.match(help[1], /título del bloque y los metadatos se escapan/i, "La ayuda debe distinguir el contenido de los metadatos y títulos");
// Ninguna ayuda visible puede seguir prometiendo el escapado que se retiró.
for (const [id, texto] of [["block-help", help[1]], ["symbol-board-intro", html.match(/<p id="symbol-board-intro">([\s\S]*?)<\/p>/)[1]]]) {
  assert.doesNotMatch(texto, /se escapan\.|Fuera de esos delimitadores/i, `La ayuda «${id}» conserva una afirmación obsoleta sobre el escapado`);
}

// Copiar, duplicar y pegar son tres acciones distintas y se explican como tales.
assert(ids.has("paste-block"), "Falta el botón de pegar el bloque de la bandeja");
assert(ids.has("tray-summary"), "Falta el resumen visible de la bandeja de copia");
assert.match(html, /<button id="paste-block"[^>]*\bhidden\b[^>]*>Pegar bloque<\/button>/, "«Pegar bloque» debe existir oculto hasta que haya algo en la bandeja");
const estructura = html.match(/<details id="structure-options"[^>]*>\s*<summary>Buscar y organizar<\/summary>\s*<details class="structure-help"><summary>Cómo funciona la estructura<\/summary><p>([\s\S]*?)<\/p>/);
assert(estructura, "Falta la explicación de la estructura actual");
for (const accion of ["Duplicar", "Copiar bloque", "Copiar texto", "Pegar bloque"]) {
  assert(estructura[1].includes(accion), `La explicación de la estructura debe distinguir «${accion}»`);
}

// Todo tipo ofrecido por la interfaz tiene que producir salida en el generador.
// La paridad entre el selector y la tabla la comprueba tests/generator.test.js.
for (const type of BLOCK_TYPES) {
  const latex = blockToLatex({ type: type.id, title: "Título", content: "Contenido de prueba" });
  assert(latex, `El generador no produce salida para el tipo «${type.id}»`);
  // La misma regla de anidamiento en la tabla, el generador y la interfaz: un
  // tipo contenedor emite a sus hijos, y uno que no lo es jamás los mete dentro.
  const anidado = blockToLatex({ type: type.id, title: "", content: "Contenido de prueba", children: [{ type: "text", content: "Hijo", children: [] }] });
  assert(anidado.includes("Hijo"), `El tipo «${type.id}» pierde a sus hijos`);
  assert.equal(acceptsChildren(type.id), type.container === true, `«${type.id}» debe respetar la regla de anidamiento declarada`);
  if (type.kind === "equation") {
    const [, cola = ""] = anidado.split(type.inline ? "\\)" : "\\]");
    assert(cola.includes("Hijo"), `Una fórmula no anida: los hijos de «${type.id}» deben emitirse tras su cierre`);
  }
  if (type.kind === "bibliography") {
    const [, cola = ""] = anidado.split("\\end{thebibliography}");
    assert(cola.includes("Hijo"), "Los hijos de una bibliografía deben emitirse tras su cierre");
  }
}

// Tablero de símbolos: plegable, buscable y con un contenedor propio para los grupos.
assert.match(html, /<details id="symbol-details">\s*<summary><h3 id="simbolos-heading">Símbolos matemáticos<\/h3><\/summary>/, "El tablero debe empezar plegado y tener encabezado");
assert.match(html, /<input id="symbol-search"[^>]+type="search"[^>]+aria-describedby="symbol-search-help">/, "Falta la búsqueda de símbolos descrita");
assert.match(html, /<p id="symbol-results" class="status" role="status">/, "Falta la región de resultados de la búsqueda");
assert(ids.has("symbol-groups"), "Falta el contenedor de grupos de símbolos");
assert.match(html, /id="symbol-category-picker"[^>]+aria-label=/, "Falta el selector de categorías");
assert.match(html, /id="symbol-groups"[^>]+role="toolbar"[^>]+aria-orientation="horizontal"/, "La rejilla debe ser una barra de herramientas horizontal");
assert.match(html, /id="symbol-detail" aria-hidden="true"/, "El detalle visual no debe duplicar anuncios");
assert(ids.has("app-status"), "Falta la región de anuncios de la aplicación");

// Todo color vive en :root y en su redefinición oscura; ninguna regla puede
// llevar un literal. Un literal en una regla sobrevive al cambio de tema y es
// lo que dejaba el tablero de símbolos con texto claro sobre panel claro.
const css = await readFile("assets/css/styles.css", "utf8");
const bloquesDeTokens = [...css.matchAll(/:root\s*\{[^}]*\}/g)].map((match) => match[0]);
let reglas = css;
for (const bloque of bloquesDeTokens) reglas = reglas.replace(bloque, "");
const literales = [...reglas.matchAll(/#[0-9a-fA-F]{3,8}(?![\w-])/g)].map((match) => match[0]);
assert.deepEqual(literales, [], `Colores literales fuera de :root: ${literales.join(", ")}. Declara un token y redefínelo en el bloque oscuro.`);
// El bloque oscuro tiene que redefinir cada token de color, o el tema claro se
// filtra al oscuro en las reglas que lo usan.
const [claro, oscuro] = bloquesDeTokens;
const nombres = (bloque) => new Set([...bloque.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]));
const sinColor = new Set(["--shadow"]);
const faltantes = [...nombres(claro)].filter((token) => !nombres(oscuro).has(token) && !sinColor.has(token));
assert.deepEqual(faltantes, [], `El bloque oscuro no redefine: ${faltantes.join(", ")}`);

console.log("HTML estructural, tipos de bloque, anidamiento, copia de bloques, tablero de símbolos y rutas internas: correctos");

const thumb = html.match(/<div id="thumb-bar" role="toolbar" aria-label="Acciones de escritura">([\s\S]*?)<\/fieldset>/);
assert.ok(thumb, "Falta la barra de acciones de escritura");
const thumbButtons = [...thumb[1].matchAll(/<button ([^>]+)>/g)].map(m => m[1]);
assert.deepEqual(thumbButtons.map(b => /id="thumb-([^"]+)"/.exec(b)?.[1]), ["menu", "prev", "selection", "next", "symbols", "personal", "add"]);
assert.ok(thumbButtons.every(b => b.includes('type="button"') && b.includes('aria-label=')), "Cada acción de la barra tiene nombre y no envía el formulario");

const { actionById } = await loadTexNotes(["shortcuts.js", "actions.js"]);
for (const [, id] of html.matchAll(/data-action-id="([^"]+)"/g)) assert.ok(actionById(id), "Falta la acción " + id);
const controller = await readFile("assets/js/radial-controller.js", "utf8");
assert.match(controller, /listen\(blockContent, "keydown", e => \{\s*if \(!matchShortcut\(e, "content-widget"\)/);
assert.match(thumb[1], /id="thumb-selection"[^>]*aria-pressed="false"/, "Selección expone su modo inicial");

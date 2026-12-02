/** Avisos del editor, las tarjetas y la comprobación previa de exportación. */
(function (T) {
  "use strict";
  T.bindContentCheck = function (document, deps) {
    const $ = selector => document.querySelector(selector);
    const editorContentCheck = $("#editor-content-check");
    const resultContentCheck = $("#result-content-check");
    const contentCheckSummary = $("#content-check-summary");
    const contentCheckBlocks = $("#content-check-blocks");
    let badgedState = {};
    let issuesByPath;
    let generatedBlocks = null;

    function issueCount(count) { return `${count} ${T.plural(count, "aviso", "avisos")}`; }
    function issueText({ severity, line, column, message }) {
      return `${severity === "error" ? "Error" : "Aviso"} en línea ${line}, columna ${column}. ${message}`;
    }
    function editButtonId(path) { return `content-check-edit-${T.pathToKey(path)}`; }

    function resultLink(path, label) {
      const link = document.createElement("a");
      link.className = "content-check-link";
      link.href = path.length ? "#" + editButtonId(path) : "#document-references";
      link.textContent = label;
      link.addEventListener("click", event => {
        event.preventDefault();
        if (generatedBlocks !== deps.getState().blocks) return;
        if (path.length) deps.focusAction("edit", path);
        else deps.showReferencePanel();
      });
      return link;
    }
    const files = T.bindReferencedFiles(document, resultLink);

    deps.editorPreviewHooks.push((block, { parentPath }) => {
      const { blocks, macros, packages } = deps.getState();
      const savedBlock = T.blockAtPath(blocks, deps.editorTarget().editing);
      const issues = T.checkBlock({ ...block, children: savedBlock?.children }, blocks, parentPath, { macros, packages });
      deps.showIssues(editorContentCheck, issues, issueText);
    });

    deps.blockItemExtensions.push((block, path, { article, actions }) => {
      const editButton = actions.querySelector('[data-action="edit"]');
      editButton.id = editButtonId(path);
      const state = deps.getState();
      if (Object.keys(state).some(key => badgedState[key] !== state[key])) {
        issuesByPath = new Map(T.checkDocument(state).map(({ path, issues }) => [T.pathToKey(path), issues.length]));
        badgedState = state;
      }
      const count = issuesByPath.get(T.pathToKey(path));
      if (!count) return;
      const badge = document.createElement("p");
      badge.className = "block-warning-count";
      badge.textContent = issueCount(count);
      article.insertBefore(badge, actions);
    });

    deps.beforeGenerateHooks.push((documentState) => {
      const checked = T.checkDocument(documentState);
      const total = checked.reduce((count, { issues }) => count + issues.length, 0);
      const found = `Se ${T.plural(total, "encontró", "encontraron")} ${issueCount(total)}`;
      generatedBlocks = deps.getState().blocks;
      contentCheckSummary.textContent = total ? found + "." : "No se encontraron avisos.";
      contentCheckBlocks.replaceChildren();
      contentCheckBlocks.hidden = !total;
      for (const { path, issues } of checked) {
        const item = document.createElement("li");
        const link = resultLink(path, path.length ? "Ir al bloque " + deps.describeBlock(null, path) : "Ir a referencias del documento");
        const details = document.createElement("ul");
        for (const issue of issues) {
          const detail = document.createElement("li");
          detail.textContent = issueText(issue);
          if (issue.referenceKey) {
            const edit = document.createElement("button");
            edit.type = "button"; edit.textContent = "Editar referencia";
            edit.addEventListener("click", () => deps.editReference(issue.referenceKey));
            detail.append(" ", edit);
          }
          details.append(detail);
        }
        item.append(link, details);
        if (issues.some(issue => issue.canConvert)) {
          const convert = deps.actionButton("Convertir en referencias del documento", "convert-bibliography", path, "Convertir la bibliografía del bloque " + deps.describeBlock(null, path));
          convert.addEventListener("click", () => { if (generatedBlocks === deps.getState().blocks) deps.convertLegacyBlock(path); });
          item.append(convert);
        }
        contentCheckBlocks.append(item);
      }
      files.render(documentState);
      resultContentCheck.hidden = false;
      if (total) document.defaultView.queueMicrotask(() => deps.announce(`Documento generado. ${found}.`));
    });

    // Las rutas del resumen solo identifican el árbol con el que se generó.
    new document.defaultView.MutationObserver(() => {
      if (generatedBlocks && generatedBlocks !== deps.getState().blocks) {
        resultContentCheck.hidden = true;
        generatedBlocks = null;
        files.reset();
      }
    }).observe(deps.blockList, { childList: true });
    return function resetContentCheck() {
      badgedState = {};
      generatedBlocks = null;
      resultContentCheck.hidden = true;
      files.reset();
    };
  };
})(globalThis.TexNotes);

(function (T) {
  "use strict";

  // Consume también los demás comandos para que \\input no se lea como \input.
  const fileCommands = new RegExp([
    /\\includegraphics\*?\s*(?:\[(?:[^\]{}]|\{[^{}]*\})*\]\s*)?\{([^{}\n]*)\}/.source,
    /\\(?:input|include)\s*\{([^{}\n]*)\}/.source,
    /\\[A-Za-z]+|\\[^\n]/.source,
  ].join("|"), "g");

  function texPath(path) {
    const name = path.split("/").at(-1);
    const dot = name.lastIndexOf(".");
    return dot > 0 && dot < name.length - 1 ? path : path + ".tex";
  }

  function referencedFiles(state = {}) {
    const files = new Map();
    for (const { block, path: route } of T.flattenBlocks(state.blocks)) {
      const content = T.contentToLatex(block.content);
      const add = (path, kind, source) => {
        if (!path) return;
        const key = kind === "tex" ? texPath(path) : path;
        if (!files.has(key)) files.set(key, { path: key, kind, source, blockId: block.id, route });
      };

      if (T.blockType(block.type)?.kind === "image") add(content.trim(), "image", "block");
      for (const [, image, tex] of T.maskLatexComments(content).matchAll(fileCommands)) {
        if (image !== undefined) add(image.trim(), "image", "content");
        if (tex !== undefined) add(tex.trim(), "tex", "content");
      }
    }
    return [...files.values()];
  }

  function bindReferencedFiles(document, resultLink) {
    const region = document.querySelector("#referenced-files");
    const list = document.querySelector("#referenced-files-list");
    const url = document.querySelector("#overleaf-url");
    const upload = document.querySelector("#referenced-files-upload");

    function syncUpload() {
      upload.hidden = region.hidden || !T.normalizeOverleaf({ url: url.value });
    }
    url.addEventListener("input", syncUpload);

    function render(state) {
      const items = referencedFiles(state).map(({ path, source, route }) => {
        const item = document.createElement("li");
        const name = document.createElement("code");
        name.textContent = path;
        const link = resultLink(route, "Ir al bloque " + T.pathLabel(route));
        item.append(name, " · ", link);
        if (source === "content") item.append(" (detectado en el contenido)");
        return item;
      });
      list.replaceChildren(...items);
      region.hidden = !items.length;
      syncUpload();
    }
    function reset() {
      region.hidden = true;
      list.replaceChildren();
      syncUpload();
    }

    return { render, reset };
  }

  Object.assign(T, { referencedFiles, bindReferencedFiles });
})(globalThis.TexNotes);

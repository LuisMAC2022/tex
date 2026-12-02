/** Controles de escritura de figuras: no interpreta ni renderiza código TikZ. */
(function (T) {
  "use strict";
  T.bindGraphicEditor = function (doc, hooks, previews, changed) {
    const $ = selector => doc.querySelector(selector);
    const panel = $("#graphic-editor"), type = $("#block-type"), field = $("#block-content"), error = $("#block-error");
    const width = $("#graphic-width"), align = $("#graphic-align"), placement = $("#graphic-placement");
    const tikz = $("#graphic-tikz-libraries"), pgfplots = $("#graphic-pgfplots-libraries"), pgf = $("#graphic-use-pgfplots");
    const help = $("#graphic-library-help");
    function read() {
      return T.normalizeGraphic({ schema: 1, layout: { width: Number(width.value) / 100, align: align.value, placement: placement.value },
        libraries: { tikz: tikz.value, pgfplots: pgfplots.value }, usePgfplots: pgf.checked });
    }
    function fill(block) {
      panel.hidden = block.type !== "graphic";
      if (panel.hidden) return;
      const { layout, libraries, usePgfplots } = T.normalizeGraphic(block.graphic);
      width.value = layout.width * 100;
      align.value = layout.align;
      placement.value = layout.placement;
      tikz.value = libraries.tikz.join(", ");
      pgfplots.value = libraries.pgfplots.join(", ");
      pgf.checked = usePgfplots;
    }
    help.textContent = "TikZ: " + T.GRAPHIC_LIBRARIES.tikz.join(", ") + ". PGFPlots: " + T.GRAPHIC_LIBRARIES.pgfplots.join(", ") + ".";
    type.addEventListener("change", () => fill({ type: type.value }));
    panel.addEventListener("input", changed);
    hooks.push({
      appliesTo: value => value === "graphic",
      read: value => value === "graphic" ? { graphic: read() } : {},
      session: value => value === "graphic" ? { graphic: read() } : {},
      fill,
      clear: () => fill({ type: type.value }),
      validate() {
        const invalid = [width, placement].find(el => !el.checkValidity());
        if (invalid) { invalid.reportValidity(); return false; }
        const bodyError = !T.graphicBodyStatus(field.value);
        const library = [tikz, pgfplots].find(el => T.graphicLibraries(el.value, el === tikz ? "tikz" : "pgfplots").unknown.length);
        const message = bodyError ? "Escribe un entorno tikzpicture completo, sin preámbulo." :
          library ? "Usa únicamente las bibliotecas admitidas." : "";
        error.textContent = message;
        field.toggleAttribute("aria-invalid", bodyError);
        if (bodyError) field.setAttribute("aria-invalid", "true");
        if (message) (bodyError ? field : library).focus();
        return !message;
      },
    });
    previews.set("graphic", (node, block) => {
      node.textContent = "TikZ libre: se ve al compilar el PDF.";
      return { failures: [] };
    });
  };
})(globalThis.TexNotes);

/** Edición de figuras. El campo de escritura guarda TeX o parámetros, nunca ambos. */
(function (T) {
  "use strict";
  T.bindGraphicEditor = function (doc, hooks, previews, changed, remember, copy) {
    const $ = selector => doc.querySelector(selector);
    const panel = $("#graphic-editor"), type = $("#block-type"), field = $("#block-content"), error = $("#block-error");
    const width = $("#graphic-width"), align = $("#graphic-align"), placement = $("#graphic-placement");
    const tikz = $("#graphic-tikz-libraries"), pgfplots = $("#graphic-pgfplots-libraries"), pgf = $("#graphic-use-pgfplots");
    const help = $("#graphic-library-help"), modePicker = $("#graphic-mode"), presetPicker = $("#graphic-preset");
    const instruction = $("#graphic-instructions"), rawHint = instruction.textContent;
    const parameters = $("#graphic-parameters"), source = $("#graphic-source"), code = $("#graphic-code"), status = $("#graphic-status");
    const preview = $("#math-preview-panel"), viewButton = $("#graphic-view"), copyButton = $("#graphic-copy"), convertButton = $("#graphic-convert");
    const axes = Object.fromEntries(["xmin","xmax","ymin","ymax"].map(key => [key, $("#graphic-" + key)]));
    const extras = { area: [$("#graphic-area-min"),$("#graphic-area-max")], tangent: [$("#graphic-x0"),$("#graphic-slope")] };
    const spatialNumbers = Object.fromEntries(["zmin","zmax","azimuth","elevation","tmin","tmax"].map(key => [key,$("#graphic-"+key)]));
    const detail = $("#graphic-resolution"), displayMode = $("#graphic-display"), palette = $("#graphic-palette"), filled = $("#graphic-filled");
    const plane=$("#graphic-plane"), planeFields=$("#graphic-plane-fields");
    const partials=Object.fromEntries(["x","y","dx","dy"].map(key=>[key,$("#graphic-plane-"+key)]));
    let mode = "raw", preset = "plot2d";
    const syncPlane=()=>{ planeFields.hidden=preset!=="surface3d" || !plane.checked; };
    plane.addEventListener("change",syncPlane);
    for (const [id, {label}] of Object.entries(T.GRAPHIC_PRESETS)) {
      const option = doc.createElement("option");
      option.value = id; option.textContent = label; presetPicker.append(option);
    }

    const number = field => field.value === "" ? 1001 : Number(field.value);
    function read() {
      return T.normalizeGraphic({ schema: 1, mode, preset, input: field.value,
        viewport: Object.fromEntries(Object.entries(axes).map(([key, el]) => [key, number(el)])),
        interval: {min:number(extras.area[0]), max:number(extras.area[1])}, x0:number(extras.tangent[0]), slope:number(extras.tangent[1]),
        spatial: { ...Object.fromEntries(Object.entries(spatialNumbers).map(([key, el])=>[key,number(el)])),
          resolution:Number(detail.value), display:displayMode.value, palette:palette.value,
          tangent:preset==="surface3d" && plane.checked ? Object.fromEntries(Object.entries(partials).map(([key,el])=>[key,number(el)])) : null },
        filled:filled.checked,
        layout: { width: Number(width.value) / 100, align: align.value, placement: placement.value },
        libraries: { tikz: tikz.value, pgfplots: pgfplots.value }, usePgfplots: pgf.checked });
    }
    function display(graph, setText = true) {
      mode = graph.mode;
      preset = graph.preset || "plot2d";
      modePicker.value = mode;
      presetPicker.value = preset;
      const structured = mode === "structured";
      $("#graphic-preset-field").hidden = parameters.hidden = source.hidden = viewButton.hidden = !structured;
      $("#graphic-mode").setAttribute("aria-describedby", "graphic-instructions");
      pgf.disabled = structured;
      for (const label of parameters.querySelectorAll("[data-graphic-param]")) {
        const owner = label.dataset.graphicParam;
        label.hidden = owner === "spatial" ? !T.GRAPHIC_PRESETS[preset].spatial : owner !== preset;
      }
      instruction.textContent = structured ? T.GRAPHIC_PRESETS[preset].hint : rawHint;
      if (structured) {
        for (const [key, element] of Object.entries(axes)) element.value = graph.viewport[key];
        extras.area[0].value = graph.interval?.min ?? -1;
        extras.area[1].value = graph.interval?.max ?? 2;
        extras.tangent[0].value = graph.x0 ?? 1;
        extras.tangent[1].value = graph.slope ?? 2;
        filled.checked = graph.filled === true;
        const spatial = graph.spatial || T.normalizeSpatial();
        for (const [key, el] of Object.entries(spatialNumbers)) el.value = spatial[key];
        detail.value = spatial.resolution; displayMode.value = spatial.display; palette.value = spatial.palette;
        plane.checked=Boolean(spatial.tangent);
        for (const [key,el] of Object.entries(partials)) el.value=spatial.tangent?.[key] ?? 0;
        syncPlane();
        if (setText) field.value = graph.input;
      } else source.open = false;
      width.value = Math.round(graph.layout.width * 100);
      align.value = graph.layout.align;
      placement.value = graph.layout.placement;
      tikz.value = graph.libraries.tikz.join(", ");
      pgfplots.value = graph.libraries.pgfplots.join(", ");
      pgf.checked = graph.usePgfplots;
      status.textContent = "";
    }
    function fill(block) {
      panel.hidden = block.type !== "graphic";
      source.hidden = panel.hidden;
      if (panel.hidden) return;
      display(T.normalizeGraphic(block.graphic));
    }
    function updateSource(geometry = T.resolveGraphicGeometry(read())) {
      copyButton.disabled = convertButton.disabled = Boolean(geometry.error);
      if (source.open) code.value = T.graphicGeometryToLatex(geometry);
    }
    function apply(graph, raw = "") {
      display(graph);
      if (mode === "raw") field.value = raw;
      else preview.open = true;
      changed();
      field.dispatchEvent(new Event("input", { bubbles:true }));
      field.focus({preventScroll:true});
    }
    function convert() {
      const graph = read(), geometry = T.resolveGraphicGeometry(graph);
      if (geometry.error || !doc.defaultView.confirm("¿Convertir a TikZ libre? Podrás deshacer el cambio, pero el código libre no se convierte en parámetros.")) return false;
      remember(graph);
      apply(T.normalizeGraphic({ ...graph, mode:"raw" }), T.graphicGeometryToLatex(geometry));
      return true;
    }
    modePicker.addEventListener("change", () => {
      if (modePicker.value === "raw") {
        const graph = read();
        if (!T.resolveGraphicGeometry(graph).error) {
          if (!convert()) modePicker.value = mode;
        } else if (doc.defaultView.confirm("¿Cambiar a TikZ libre? El borrador incompleto se conserva en Deshacer.")) {
          remember(graph);
          apply(T.normalizeGraphic({ ...graph, mode:"raw" }));
        } else modePicker.value = mode;
        return;
      }
      if (field.value.trim() && !doc.defaultView.confirm("¿Reemplazar el borrador libre por una plantilla? Puedes deshacer este cambio.")) {
        modePicker.value = mode;
        return;
      }
      const graph = read();
      remember(graph);
      apply(T.normalizeGraphic({ ...graph, mode:"structured" }));
    });
    presetPicker.addEventListener("change", () => {
      const graph = read(), next = presetPicker.value;
      if (graph.input.trim() && graph.input !== T.GRAPHIC_PRESETS[preset].input &&
          !doc.defaultView.confirm("¿Cambiar de plantilla y sustituir sus datos? Puedes deshacer este cambio.")) {
        presetPicker.value = preset; return;
      }
      remember(graph);
      const { input, viewport } = T.GRAPHIC_PRESETS[next];
      apply(T.normalizeGraphic({ ...graph, preset:next, input, viewport:viewport || graph.viewport }));
    });
    help.textContent = "TikZ: " + T.GRAPHIC_LIBRARIES.tikz.join(", ") + ". PGFPlots: " + T.GRAPHIC_LIBRARIES.pgfplots.join(", ") + ".";
    type.addEventListener("change", () => {
      if ((type.value === "graphic") === !panel.hidden) return;
      fill({ type: type.value });
    });
    // La sesión escucha input en el formulario, incluida la configuración.
    panel.addEventListener("input", changed);
    source.addEventListener("toggle", () => { if (source.open && mode === "structured") updateSource(); });
    viewButton.addEventListener("click", () => {
      // En Concentración la vista está cerrada por diseño: salir usando su
      // mismo control antes de revelar el gráfico.
      const focus = $("#focus-writing");
      if (focus.getAttribute("aria-pressed") === "true") focus.click();
      preview.open = true;
      const summary = preview.querySelector("summary");
      summary.focus();
      summary.scrollIntoView({ block:"nearest" });
    });
    convertButton.addEventListener("click", convert);
    copyButton.addEventListener("click", async () => {
      const geometry = T.resolveGraphicGeometry(read());
      if (geometry.error) { status.textContent = geometry.error; return; }
      try { await copy(T.graphicGeometryToLatex(geometry), code); status.textContent = "Código TikZ copiado."; }
      catch { code.focus(); code.select(); status.textContent = "Copia el código seleccionado."; }
    });
    hooks.push({
      appliesTo: value => value === "graphic",
      read: value => value === "graphic" ? { graphic: read(), ...(mode === "structured" ? {content:""} : {}) } : {},
      session: value => value === "graphic" ? { graphic: read(), ...(mode === "structured" ? {content:""} : {}) } : {},
      fill,
      clear: () => fill({ type: type.value }),
      validate() {
        const invalid = [width, placement].find(el => !el.checkValidity());
        if (invalid) { invalid.closest("details").open = true; invalid.reportValidity(); return false; }
        const library = [tikz, pgfplots].find(el => T.graphicLibraries(el.value, el === tikz ? "tikz" : "pgfplots").unknown.length);
        const message = library ? "Usa únicamente las bibliotecas admitidas." : mode === "structured"
          ? T.resolveGraphicGeometry(read()).error : T.graphicBodyStatus(field.value) ? "" : "Escribe un entorno tikzpicture completo, sin preámbulo.";
        error.textContent = message;
        if (message && !library) field.setAttribute("aria-invalid", "true");
        else field.removeAttribute("aria-invalid");
        if (library) { library.closest("details").open = true; library.focus(); }
        else if (message) field.focus();
        return !message;
      },
    });
    previews.set("graphic", (node, block, context) => {
      node.replaceChildren();
      if (block.graphic?.mode !== "structured") node.textContent = "TikZ libre: se ve al compilar el PDF.";
      else {
        const geometry = T.resolveGraphicGeometry(block.graphic);
        if (!context.structure) updateSource(geometry);
        if (geometry.error) node.textContent = geometry.error;
        else {
          T.drawGraphicSvg(node, geometry);
          const note = doc.createElement("small");
          note.textContent = "Vista previa aproximada. El PDF puede diferir.";
          node.append(note);
        }
      }
      return { failures: [] };
    });
    return { snapshot: read, restore: graphic => display(T.normalizeGraphic(graphic), false) };
  };
})(globalThis.TexNotes);

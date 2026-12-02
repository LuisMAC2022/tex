/** Entrada declarativa del gráfico y contrato con el preámbulo. */
(function (T) {
  "use strict";
  const catalog = Object.freeze({
    tikz: ["angles", "arrows.meta", "calc", "decorations.pathmorphing", "fit", "intersections",
      "matrix", "patterns", "positioning", "quotes", "shapes.geometric"],
    pgfplots: ["colorbrewer", "dateplot", "fillbetween", "groupplots", "polar", "statistics"],
  });
  for (const names of Object.values(catalog)) Object.freeze(names);
  const own = (object, key) => Object.hasOwn(object, key);
  function graphicLibraries(value, engine) {
    const tokens = typeof value === "string" ? value.split(/[,\s]+/) : Array.isArray(value) ? value : [];
    const names = [...new Set(tokens.filter(name => typeof name === "string" && name))].sort();
    const supported = own(catalog, engine) ? catalog[engine] : [];
    return { valid: names.filter(name => supported.includes(name)), unknown: names.filter(name => !supported.includes(name)) };
  }
  function normalizeGraphic(raw) {
    const data = raw?.schema === 1 ? raw : {};
    const width = typeof data.layout?.width === "number" && Number.isFinite(data.layout.width) ? data.layout.width : 0.8;
    const placement = data.layout?.placement;
    const layout = {
      width: Math.round(Math.min(1, Math.max(.2, width)) * 100) / 100,
      align: ["left", "center", "right"].includes(data.layout?.align) ? data.layout.align : "center",
      placement: typeof placement === "string" && /^(?:[htbp!]{1,5})$/.test(placement) && /[htbp]/.test(placement) ? placement : "htbp",
    };
    const libraries = Object.fromEntries(Object.keys(catalog).map(engine => {
      const { valid, unknown } = graphicLibraries(data.libraries?.[engine], engine);
      return [engine, [...new Set([...valid, ...unknown.map(name => name.slice(0, 48)).slice(0, 12)])].sort()];
    }));
    const structured = data.mode === "structured";
    return { schema: 1, mode: structured ? "structured" : "raw", layout, libraries,
      usePgfplots: structured || data.usePgfplots === true, ...(structured ? T.normalizeGraphicParams(data) : {}) };
  }
  const uncomment = text => T.normalizeLineBreaks(text).replace(/\\[^\n]|%[^\n]*/g, token => token.startsWith("%") ? " " : token);
  function graphicBodyStatus(body) {
    const visible = uncomment(body).trim();
    // Solo comprobación de la envoltura. No es un parser de TeX.
    return /^\\begin\s*\{tikzpicture\}[\s\S]*\\end\s*\{tikzpicture\}$/.test(visible);
  }
  function graphicRequirements(block) {
    const data = normalizeGraphic(block.graphic);
    const pgfplots = data.usePgfplots || data.libraries.pgfplots.length > 0 ||
      typeof block.content === "string" && /\\begin\s*\{(?:axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis|groupplot)\}/.test(uncomment(block.content));
    return { packages: pgfplots ? ["tikz", "pgfplots"] : ["tikz"], libraries: data.libraries };
  }
  function graphicPreamble(blocks, packages) {
    const libraries = { tikz: new Set(), pgfplots: new Set() };
    let usesPgfplots = false;
    for (const { block } of T.flattenBlocks(blocks)) if (block.type === "graphic" && T.blockIsEmitted(block)) {
      const requirements = graphicRequirements(block);
      // La biblioteca integrada corrige las abreviaturas activas de Babel
      // español dentro de TikZ (por ejemplo el signo > de las flechas).
      libraries.tikz.add("babel");
      usesPgfplots ||= requirements.packages.includes("pgfplots");
      for (const engine of Object.keys(libraries)) {
        for (const name of graphicLibraries(requirements.libraries[engine], engine).valid) libraries[engine].add(name);
      }
    }
    const lines = [];
    if (packages.includes("tikz") && libraries.tikz.size) lines.push("\\usetikzlibrary{" + [...libraries.tikz].sort() + "}");
    if (packages.includes("pgfplots")) {
      if (usesPgfplots) lines.push("\\pgfplotsset{compat=1.18}");
      if (libraries.pgfplots.size) lines.push("\\usepgfplotslibrary{" + [...libraries.pgfplots].sort() + "}");
    }
    return lines;
  }
  function graphicIssues(block, active = new Set()) {
    const requirements = graphicRequirements(block), issues = [];
    const add = (code, message, pkg) => issues.push({ code, message, pkg, severity: "error", line: 1, column: 1 });
    const graph = normalizeGraphic(block.graphic);
    if (graph.mode === "structured") {
      const geometry = T.resolveGraphicGeometry(graph);
      if (geometry.error) add("graphic-parameters", geometry.error);
    } else if (!graphicBodyStatus(block.content)) add("graphic-body", "Escribe un entorno tikzpicture completo, sin preámbulo.");
    for (const [engine, names] of Object.entries(requirements.libraries)) {
      const { unknown } = graphicLibraries(names, engine);
      if (unknown.length) add("graphic-library", "Bibliotecas no admitidas de " + engine + ": " + unknown.join(", ") + ".");
    }
    for (const pkg of requirements.packages) if (!active.has(pkg)) {
      add("missing-package", "El gráfico necesita autorizar el paquete " + pkg + ".", pkg);
    }
    return issues;
  }
  function graphicExportProblem({ blocks, packages }, safe = false) {
    const figures = T.flattenBlocks(blocks).filter(({block}) => block.type === "graphic" && T.blockIsEmitted(block));
    if (!figures.length) return "";
    if (safe) return "El modo seguro desactiva TikZ. Usa la exportación normal para conservar los gráficos.";
    const active = new Set(T.normalizePackages(packages).declared.filter(pkg => pkg.enabled && pkg.source === "ctan").map(pkg => pkg.id));
    return figures.flatMap(({block}) => graphicIssues(block, active))[0]?.message || "";
  }
  function graphicToLatex(block, floating) {
    const graph = normalizeGraphic(block.graphic), { layout } = graph;
    const body = graph.mode === "structured"
      ? T.graphicGeometryToLatex(T.resolveGraphicGeometry(graph)) : T.normalizeLineBreaks(block.content);
    if (!body.trim()) return "";
    const title = T.escapeMetadata(block.title).trim(), label = T.labelOf(block);
    const anchor = label ? "\\label{" + label + "}" : "";
    const counter = title || label ? "\\refstepcounter{figure}" : "";
    const alignment = { center: "\\centering", left: "\\raggedright", right: "\\raggedleft" }[layout.align];
    const drawing = ["\\begin{minipage}{" + layout.width + "\\linewidth}", alignment, body, "\\par", "\\end{minipage}"].join("\n");
    return (floating
      ? ["\\begin{figure}[" + layout.placement + "]", alignment, drawing, title ? "\\caption{" + title + "}" : counter, anchor, "\\end{figure}"]
      : ["\\par\\begingroup", alignment, counter, anchor, drawing, title && "\\par\\figurename~\\thefigure: " + title, "\\par\\endgroup"])
      .filter(Boolean).join("\n");
  }
  Object.assign(T, { GRAPHIC_LIBRARIES: catalog, normalizeGraphic, graphicLibraries, graphicRequirements, graphicPreamble,
    graphicBodyStatus, graphicIssues, graphicExportProblem, graphicToLatex,
    graphicEditorText: block => block.type === "graphic" && block.graphic?.mode === "structured"
      ? T.normalizeGraphic(block.graphic).input : block.content });
})(globalThis.TexNotes);

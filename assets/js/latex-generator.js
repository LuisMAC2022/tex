/** Generación determinista de LaTeX. Ninguna función de este módulo modifica su entrada. */
(function (global) {
  "use strict";
  const TexNotes = global.TexNotes || (global.TexNotes = {});

  /**
   * Escapes para METADATOS Y TÍTULOS únicamente. Esos valores se interpolan
   * dentro de argumentos que genera la aplicación (\title{}, \section{},
   * \begin{teorema}[...]), donde un carácter reservado rompe el argumento y la
   * persona no tiene forma de repararlo desde la interfaz.
   *
   * El CONTENIDO de un bloque no pasa por aquí: ver contentToLatex().
   */
  const ESCAPES = { "\\": "\\textbackslash{}", "#": "\\#", "$": "\\$", "%": "\\%", "&": "\\&", "_": "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
  const METADATA_KEYS = ["title", "author", "course", "teacher", "date", "topic"];
  const STYLE_ORDER = ["plain", "definition", "remark"];

  function normalizeLineBreaks(value = "") {
    return String(value).replace(/\r\n?/g, "\n");
  }

  /** Escapado completo. Solo para metadatos y títulos. */
  function escapeMetadata(value = "") {
    return normalizeLineBreaks(value).replace(/[\\#$%&_{}~^]/g, (character) => ESCAPES[character]);
  }

  /** @decision DEC-004 ancla:03f12fa0 tramo:3
   * El CONTENIDO de un bloque llega al .tex tal cual se escribió: la aplicación
   * no inserta ni un solo carácter de escape.
   *
   * El motivo es que el contenido es LaTeX, no prosa mecanografiada. En cuanto
   * se admite `\textbf{...}` o `\mathbb{R}` —y el tablero de símbolos los
   * inserta— el contenido es código, y escapar «solo algunos» reservados rompe
   * ese código a la mitad: `a &= b` de un `align` saldría como `a \&= b`, y un
   * `\begin{tabular}` sería inservible. Media transparencia es peor que
   * ninguna, porque falla justo en lo que invita a escribir.
   *
   * A cambio, un `%` literal desaparece del PDF (comenta su línea) y un `_`
   * suelto no compila. Esa corrección se hace en Overleaf, que es la copia
   * maestra, o escribiendo `\%` al teclear. Quien escribe decide.
   */
  function contentToLatex(value = "") {
    return normalizeLineBreaks(value);
  }

  function optionalTitle(title) {
    const clean = escapeMetadata(title).trim();
    return clean ? `[${clean}]` : "";
  }

  /**
   * Un hijo de prosa necesita una línea en blanco para ser su propio párrafo;
   * un entorno o una fórmula se pegan a la línea anterior. La regla depende
   * solo del tipo del hijo, así que la salida sigue siendo determinista.
   */
  function childSeparator(child = {}) {
    const type = TexNotes.blockType(child.type) || TexNotes.blockType("text");
    return type.kind === "text" ? "\n\n" : "\n";
  }

  function emissionContext(block, context) {
    const type = TexNotes.blockType(block.type) || TexNotes.blockType("text");
    const outline = type.kind === "list" ? TexNotes.parseListOutline(contentToLatex(block.content), type.listEnvironment, block.listFormat) : null;
    const depth = context.depthContext;
    const childDepth = outline ? TexNotes.listOutlineDepthContext(outline, depth) :
      type.kind === "theorem" ? TexNotes.listDepthWithEnvironment(depth, type.environment) : depth;
    return { type, outline, childContext: childDepth === depth ? context : { ...context, parentType: type.id, depthContext: childDepth } };
  }

  const floatingImage = context => !context.parentType || context.parentType === "text";

  function blockToLatex(block = {}, context = {}, path = []) {
    if (!TexNotes.blockIsEmitted(block)) return "";
    const latex = renderBlock(block, context, path);
    return latex && context.annotate ? context.annotate(latex, path) : latex;
  }

  function renderBlock(block, context, path) {
    const { type, outline, childContext } = emissionContext(block, context);
    const { depthContext } = context;
    const content = contentToLatex(block.content);
    const label = TexNotes.labelOf(block);
    const anchor = label ? `\\label{${label}}` : "";
    const children = (Array.isArray(block.children) ? block.children : [])
      .map((child, index) => ({ separator: childSeparator(child), latex: blockToLatex(child, childContext, [...path, index]) }))
      .filter((child) => child.latex);
    const withChildren = (base) => children.reduce((text, child) => (text ? `${text}${child.separator}${child.latex}` : child.latex), base);

    if (type.kind === "equation") {
      const formula = content.trim();
      if (formula && anchor) return withChildren(`\\begin{equation}${anchor}\n${content}\n\\end{equation}`);
      const [open, close] = type.delimiters || ["\\[", "\\]"];
      const math = formula ? (type.inline ? `${open}${formula}${close}` : `${open}\n${content}\n${close}`) : "";
      // Una fórmula no admite hijos. Si un estado manipulado los trae, se
      // emiten después del cierre; dentro producirían LaTeX inválido.
      return withChildren(math);
    }
    if (type.kind === "image") {
      const path = content.trim();
      if (!path) return withChildren("");
      const { width, height, angle, align, placement } = TexNotes.normalizeImageOptions(block.options);
      const limits = [`width=${width}\\textwidth`];
      if (height) limits.push(`height=${height}cm`, "keepaspectratio");
      if (angle) limits.push(`angle=${angle}`);
      const graphics = `\\includegraphics[${limits.join(",")}]{${path}}`;
      const caption = escapeMetadata(block.title).trim();
      const countFigure = label ? "\\refstepcounter{figure}" : "";
      const alignment = { center: "\\centering", left: "\\raggedright", right: "\\raggedleft" }[align];
      let lines;
      if (floatingImage(context)) {
        lines = [`\\begin{figure}[${placement}]`, alignment, graphics,
          caption ? `\\caption{${caption}}` : countFigure, anchor, "\\end{figure}"];
      } else {
        const body = [graphics, caption && `\\par\n${caption}`, countFigure, anchor];
        lines = align === "center"
          ? ["\\begin{center}", ...body, "\\end{center}"]
          : ["\\par\\begingroup", alignment, ...body, "\\par\\endgroup"];
      }
      return withChildren(lines.filter(Boolean).join("\n"));
    }
    if (type.kind === "graphic") return withChildren(TexNotes.graphicToLatex(block, floatingImage(context)));
    if (type.kind === "table") return withChildren(TexNotes.tableToLatex(block, floatingImage(context)));
    if (type.kind === "list") {
      return TexNotes.outlineToLatex(outline, depthContext, withChildren);
    }
    if (type.kind === "bibliography") {
      const items = content.split("\n").map((line) => line.trim()).filter(Boolean);
      if (!items.length) return withChildren("");
      const labelWidth = "9".repeat(String(items.length).length);
      const body = items.map((item, index) => `\\bibitem{ref${index + 1}} ${item}`).join("\n");
      return withChildren(`\\begin{thebibliography}{${labelWidth}}\n${body}\n\\end{thebibliography}`);
    }
    const body = content.trim();
    if (type.kind === "text") {
      /** @decision DEC-035 ancla:08385163 tramo:4
       * El documento toma el encabezado de su esquema común. Un bloque suelto
       * carece de posición en el documento y conserva la subsección histórica.
       */
      const entry = context.entries?.get(TexNotes.pathToKey(path));
      const title = escapeMetadata(context.entries ? entry?.title : block.title).trim();
      const command = context.entries ? entry?.command : "subsection";
      return withChildren(title ? [`\\${command}{${title}}`, body].filter(Boolean).join("\n") : body);
    }
    return `\\begin{${type.environment}}${optionalTitle(block.title)}${anchor}\n${withChildren(body)}\n\\end{${type.environment}}`;
  }

  /**
   * Deriva las declaraciones amsthm de la tabla de bloques, de modo que el
   * preámbulo no pueda desincronizarse de los tipos disponibles.
   */
  function buildTheoremDefs(theoremsBySection = false) {
    const parent = theoremsBySection ? "[section]" : "";
    const declared = TexNotes.BLOCK_TYPES.filter((type) => type.kind === "theorem" && !type.predefined);
    const styles = [...STYLE_ORDER, ...declared.map((type) => type.style)].filter((style, index, all) => all.indexOf(style) === index);
    const lines = [];
    let current = null;
    for (const style of styles) {
      for (const type of declared.filter((entry) => entry.style === style)) {
        if (style !== current) { lines.push(`\\theoremstyle{${style}}`); current = style; }
        lines.push(`\\newtheorem{${type.environment}}{${type.heading}}${parent}`);
      }
    }
    return lines.join("\n");
  }

  function macrosToPreamble(macros = []) {
    if (!Array.isArray(macros) || !macros.length) return "";
    return ["% Macros personales definidas en el editor.", ...macros.map(m => `\\newcommand{\\${m.name}}${m.params ? `[${m.params}]` : ""}{${m.body}}`)].join("\n");
  }

  function hasDocumentLinks(blocks) {
    return Array.isArray(blocks) && blocks.some(block => {
      const content = block.type === "table" ? TexNotes.normalizeTable(block.table).rows.flat().join("\n") : block.content;
      const tokens = String(content || "").match(/%[^\n]*|\\[a-zA-Z]+|\\[\s\S]/g) || [];
      return (block.type !== "image" && tokens.some(token => token === "\\href" || token === "\\url")) || hasDocumentLinks(block.children);
    });
  }
  function buildPreamble(macros = [], blocks = [], references = [], bibliography = {}, info = TexNotes.citationInfo({ blocks, references }), numbering, packages, options = {}) {
    const { levels, theoremsBySection } = TexNotes.normalizeNumbering(numbering);
    const plan = TexNotes.planPackages({ packages, blocks, references, bibliography }, info,
      { ...options, hasLinks: hasDocumentLinks(blocks) });
    const hasTables = TexNotes.flattenBlocks(blocks).some(({ block }) => block.type === "table");
    const tableNames = hasTables && plan.packages.some(pkg => pkg.id === "cleveref")
      ? "\\crefname{table}{tabla}{tablas}\n\\Crefname{table}{Tabla}{Tablas}" : "";
    const declarations = [
      macrosToPreamble(macros),
      hasTables ? "\\addto\\captionsspanish{\\renewcommand{\\tablename}{Tabla}}" : "",
      tableNames,
      ...TexNotes.graphicPreamble(blocks, plan.packages.map(pkg => pkg.id)),
      levels === TexNotes.DEFAULT_NUMBERED_LEVELS ? "" : `\\setcounter{secnumdepth}{${levels}}`,
      "% Los entornos siguientes se derivan de la tabla de tipos de bloque.",
      buildTheoremDefs(theoremsBySection),
    ].filter(Boolean).join("\n");
    return TexNotes.documentPreamble({ plan, declarations });
  }

  function buildMetadata(metadata = {}) {
    const title = escapeMetadata(metadata.title).trim();
    if (!title) return "";
    const authorParts = [metadata.author, metadata.course, metadata.teacher && `Profesor: ${metadata.teacher}`]
      .filter(Boolean).map((value) => escapeMetadata(value).trim());
    const date = metadata.date ? escapeMetadata(metadata.date) : "";
    return [`\\title{${title}}`, `\\author{${authorParts.join(" \\\\ ")}}`, `\\date{${date}}`].join("\n");
  }

  function documentContent(state = {}, info, annotate) {
    const entries = new Map(TexNotes.outlineEntries(state).map(entry => [entry.key, entry]));
    const topic = entries.get(null);
    const blocks = (Array.isArray(state.blocks) ? state.blocks : [])
      .map((block, index) => blockToLatex(block, { entries, annotate }, [index])).filter(Boolean);
    return [state.metadata?.title?.trim() ? "\\maketitle" : "", topic ? `\\${topic.command}{${escapeMetadata(topic.title)}}` : "", ...blocks,
      TexNotes.bibliographyLatex(state, info)].filter(Boolean).join("\n\n");
  }

  function buildBody(state, info) {
    return "\\begin{document}\n\n" + documentContent(state, info);
  }

  function generateLatex(state = {}, options = {}) {
    const problem = options.safe && TexNotes.graphicExportProblem(state, true);
    if (problem) throw new Error(problem);
    const { macros, blocks, references, bibliography, numbering, packages } = state;
    const info = TexNotes.citationInfo(state);
    return TexNotes.buildDocument({
      preamble: buildPreamble(macros, blocks, references, bibliography, info, numbering, packages, options),
      metadata: buildMetadata(state.metadata),
      body: documentContent(state, info, options.annotate),
    });
  }

  function latexWithLineMap(state, options = {}) {
    const source = generateLatex(state, options);
    let marker = "\u0000!";
    while (source.includes(marker)) marker += "!";
    const paths = [];
    const tagged = generateLatex(state, { ...options, annotate(latex, path) {
      const index = paths.push(path) - 1;
      return marker + index + marker + latex + marker + "-" + marker;
    } });
    const events = tagged.split(marker), lines = new Map(), active = [];
    let line = 1;
    for (let i = 0; i < events.length; i++) {
      if (i % 2) {
        if (events[i] === "-") active.pop();
        else active.push(paths[Number(events[i])]);
        continue;
      }
      const path = active.at(-1);
      const pieces = events[i].split("\n");
      for (let offset = 0; offset < pieces.length; offset++) {
        if (path && pieces[offset] && (lines.get(line + offset)?.length || 0) < path.length) lines.set(line + offset, path);
      }
      line += pieces.length - 1;
    }
    return { source, lines };
  }

  Object.assign(TexNotes, {
    hasDocumentLinks, latexWithLineMap, METADATA_KEYS, normalizeLineBreaks, escapeMetadata, contentToLatex, emissionContext, floatingImage, blockToLatex,
    macrosToPreamble, buildTheoremDefs, buildPreamble, buildMetadata, buildBody, generateLatex,
  });
})(typeof globalThis !== "undefined" ? globalThis : this);

/** Ensambla el archivo .tex a partir de sus partes ya preparadas. */
(function (T) {
  "use strict";

  function documentPreamble({ documentClass = "article", classOptions = ["11pt"], packages = [], declarations = "" }) {
    const options = classOptions.length ? `[${classOptions.join(",")}]` : "";
    const lines = [`\\documentclass${options}{${documentClass}}`];
    for (const { name, options = [], comment } of packages) {
      if (comment) lines.push(comment);
      const packageOptions = options.length ? `[${options.join(",")}]` : "";
      lines.push(`\\usepackage${packageOptions}{${name}}`);
    }
    if (declarations) lines.push(declarations);
    return lines.join("\n");
  }

  function buildDocumentEnd() { return "\\end{document}"; }

  function buildDocument({ metadata, body, ...preamble }) {
    return [documentPreamble(preamble), metadata, "\\begin{document}", body, buildDocumentEnd()].filter(Boolean).join("\n\n") + "\n";
  }

  Object.assign(T, { documentPreamble, buildDocumentEnd, buildDocument });
})(globalThis.TexNotes);

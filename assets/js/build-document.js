/** Ensambla el archivo .tex a partir de sus partes ya preparadas. */
(function (T) {
  "use strict";
  function documentPreamble({ plan, declarations }) {
    return ["\\documentclass[11pt]{article}", ...T.packagePreambleLines(plan), declarations].filter(Boolean).join("\n");
  }
  function buildDocumentEnd() { return "\\end{document}"; }
  function buildDocument({ metadata, body, preamble }) {
    return [preamble, metadata, "\\begin{document}", body, buildDocumentEnd()].filter(Boolean).join("\n\n") + "\n";
  }
  Object.assign(T, { documentPreamble, buildDocumentEnd, buildDocument });
})(globalThis.TexNotes);

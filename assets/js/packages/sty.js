/** Inspección local y escritura de archivos de estilo incluidos en el proyecto. */
(function (T) {
  "use strict";
  const catalogNames = new Set(Object.keys(T.TEXLIVE_PACKAGES || {}).map(name => name.toLowerCase()));
  const isCatalogPackageName = name => catalogNames.has(name.toLowerCase());
  const MAX_STY_BYTES = 128 * 1024;
  const MAX_DOCUMENT_STY_BYTES = 256 * 1024;
  function utf8Size(text) {
    let bytes = 0;
    for (const char of text) {
      const code = char.codePointAt(0);
      bytes += code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    }
    return bytes;
  }
  function scanStyFile(text) {
    const errors = [], warnings = [];
    if (typeof text !== "string") return { errors: ["El contenido del archivo no es válido."], warnings };
    const content = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const bytes = utf8Size(content);
    const visible = content.replace(/\\[^\n]|%[^\n]*/g, token => token[0] === "%" ? " ".repeat(token.length) : token);
    const name = visible.match(/(?:^|\n)\s*\\ProvidesPackage\s*\{([^{}]+)\}/)?.[1];
    if (!T.validPackageName(name)) errors.push("El archivo debe declarar un nombre válido con \\ProvidesPackage.");
    else if (T.nativePackage(name.toLowerCase()) || T.isCatalogPackageName(name))
      errors.push("El archivo coincide con un paquete de la aplicación o de TeX Live.");
    if (/[\u0000\uFFFD\uD800-\uDFFF]/u.test(content)) errors.push("El archivo debe contener texto UTF-8 válido.");
    if (bytes > MAX_STY_BYTES) errors.push("Cada archivo .sty admite hasta 128 KiB.");
    if (/\\end\s*\{filecontents\*?\}/i.test(content)) errors.push("El archivo contiene un cierre de filecontents.");
    for (const m of visible.matchAll(/\\(?:immediate\s*\\write\b|write\s*18\b|openout\b|directlua\b|input\s*\{?\s*(?:\/|[A-Za-z]:))/g)) {
      warnings.push(m[0] + " en la línea " + visible.slice(0, m.index).split("\n").length);
    }
    return { name, content, bytes, errors, warnings };
  }
  function embeddedFileLines(files) {
    return files.flatMap(file => [
      `\\begin{filecontents*}[overwrite]{${file.name}}`,
      file.content.endsWith("\n") ? file.content.slice(0, -1) : file.content,
      "\\end{filecontents*}",
    ]);
  }
  Object.assign(T, { MAX_STY_BYTES, MAX_DOCUMENT_STY_BYTES, scanStyFile, embeddedFileLines, isCatalogPackageName });
})(globalThis.TexNotes);

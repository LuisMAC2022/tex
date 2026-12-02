/** Paquetes que administra la aplicación y sus opciones compatibles. */
(function (T) {
  "use strict";
  const core = [
    ["fontenc", ["T1"], "% fontenc genera PDF con caracteres latinos copiables."],
    ["inputenc", ["utf8"], "% inputenc permite que el archivo fuente esté codificado en UTF-8."],
    ["babel", ["spanish"], "% babel adapta al español los nombres y la separación silábica."],
    ["amsmath", [], "% amsmath proporciona los entornos matemáticos habituales."],
    ["amssymb", [], "% amssymb aporta los conjuntos numéricos \\mathbb del tablero de símbolos."],
    ["amsthm", [], "% amsthm permite declarar teoremas y bloques relacionados."],
    ["graphicx", [], "% graphicx permite \\includegraphics para insertar imágenes."],
  ].map(([id, defaultOptions, comment]) => ({ id, tier: "core", slot: "core", defaultOptions, comment }));
  const NATIVE_PACKAGES = [
    ...core,
    { id: "natbib", tier: "conditional", slot: "bibliography", label: "Citas y bibliografía",
      comment: "% natbib permite citas numéricas o de autor y año.",
      defaultOptions: ["numbers", "square", "sort&compress"], apaOptions: ["round", "authoryear"] },
    { id: "hyperref", tier: "conditional", slot: "links", label: "Enlaces", defaultOptions: ["hidelinks"],
      allowedOptions: ["hidelinks", "colorlinks"] },
    { id: "booktabs", tier: "conditional", slot: "tables", label: "Reglas tipográficas de tablas",
      defaultOptions: [], allowedOptions: [], comment: "% booktabs traza las reglas superiores, medias e inferiores de las tablas." },
    { id: "cleveref", tier: "optional", slot: "afterLinks", label: "Referencias inteligentes",
      defaultOptions: ["spanish"], allowedOptions: ["capitalise", "noabbrev", "nameinlink"],
      commands: ["cref", "Cref", "crefrange", "Crefrange", "cpageref", "Cpageref", "cpagerefrange",
        "Cpagerefrange", "labelcref", "labelcpageref", "namecref", "nameCref", "namecrefs", "nameCrefs"],
      help: "Agrupa referencias y escribe el nombre de cada destino. Se ve al compilar el PDF." },
  ];
  const providers = Object.freeze({ mathscr: "mathrsfs", bm: "bm", cancel: "cancel", bcancel: "cancel",
    xcancel: "cancel", cancelto: "cancel", textcolor: "xcolor", color: "xcolor", SI: "siunitx", ce: "mhchem",
    ...Object.fromEntries(NATIVE_PACKAGES.flatMap(p => (p.commands || []).map(command => [command, p.id]))) });
  for (const pkg of NATIVE_PACKAGES) {
    for (const value of Object.values(pkg)) if (Array.isArray(value)) Object.freeze(value);
    Object.freeze(pkg);
  }
  Object.assign(T, {
    NATIVE_PACKAGES: Object.freeze(NATIVE_PACKAGES),
    nativePackage: id => NATIVE_PACKAGES.find(p => p.id === id) || null,
    packageForCommand: name => Object.hasOwn(providers, name) ? providers[name] : null,
    packageForEnvironment: name => ({ tabularx: "tabularx", longtable: "longtable" })[name] === name ? name : null,
  });
})(globalThis.TexNotes);

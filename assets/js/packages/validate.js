/** Valida declaraciones antes de componer instrucciones LaTeX. */
(function (T) {
  "use strict";
  const validPackageName = name => typeof name === "string" && /^[a-z0-9][a-z0-9-]{0,63}(?![\s\S])/i.test(name);
  const blocked = new Map([
    ["biblatex", "La bibliografía del documento la gestiona natbib."],
    ["fontspec", "Requiere un perfil de motor XeLaTeX o LuaLaTeX."],
    ["unicode-math", "Requiere un perfil de motor XeLaTeX o LuaLaTeX."],
    ["polyglossia", "Requiere un perfil de motor XeLaTeX o LuaLaTeX."],
    ["filecontents", "La aplicación usa el entorno filecontents del núcleo de LaTeX."],
  ]);
  function validPackageOption(option) {
    if (typeof option !== "string" || option.length > 160 ||
        !/^[A-Za-z][A-Za-z0-9.-]*(?:=[A-Za-z0-9 .:+/=\-{}]+)?(?![\s\S])/.test(option)) return false;
    let depth = 0;
    for (const character of option) {
      if (character === "{") depth++;
      if (character === "}" && --depth < 0) return false;
    }
    return depth === 0;
  }
  function validatePackageEntry(entry) {
    const errors = [], warnings = [];
    if (!validPackageName(entry?.id)) return { errors: ["Escribe un nombre de paquete válido, sin extensión."], warnings };
    const { id, source, options, enabled, slot, file } = entry;
    const lower = id.toLowerCase();
    const native = T.nativePackage(lower);
    if (blocked.has(lower)) errors.push(blocked.get(lower));
    if (!["native", "ctan", "embedded"].includes(source) || typeof enabled !== "boolean")
      errors.push("El origen o el estado del paquete es inválido.");
    if (native && (source !== "native" || id !== lower || native.tier !== "optional"))
      errors.push("La aplicación administra este paquete.");
    if (source === "native" && !native) errors.push("El paquete nativo no existe.");
    if (!Array.isArray(options) || options.length > 24 || !options.every(validPackageOption)) {
      errors.push("Usa una opción por línea con la forma clave o clave=valor y llaves equilibradas.");
    } else {
      const keys = options.map(option => option.split("=")[0]);
      if (new Set(keys).size !== keys.length) errors.push("Cada clave de opción debe aparecer una sola vez.");
      if (native && !options.every(option => native.allowedOptions?.includes(option)))
        errors.push("El paquete incluye una opción no admitida.");
    }
    if (source === "native" ? slot !== undefined : slot !== undefined && !["beforeLinks", "afterLinks"].includes(slot))
      errors.push("La posición de carga es inválida.");
    if (source === "embedded" ? file !== id : file !== undefined)
      errors.push("El vínculo con el archivo .sty es inválido.");
    if (source === "ctan" && !Object.hasOwn(T.TEXLIVE_PACKAGES || {}, id)) warnings.push("El nombre no figura en el catálogo local. Debe existir en la distribución de TeX donde compiles.");
    if (id !== lower) warnings.push("La distribución puede distinguir mayúsculas y minúsculas.");
    if (["minted", "pythontex", "sagetex"].includes(lower)) warnings.push("Este paquete puede necesitar ejecución externa durante la compilación.");
    return { errors, warnings };
  }
  Object.assign(T, { validPackageName, validPackageOption, validatePackageEntry });
})(globalThis.TexNotes);

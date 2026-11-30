(function (T) {
  "use strict";

  function validOption(option) {
    if (typeof option !== "string" || !option.trim() || option.includes("\\")) return false;
    let depth = 0;
    for (const char of option) {
      if (char === "{") depth++;
      if (char === "}" && --depth < 0) return false;
    }
    return depth === 0;
  }

  function validate(packages = []) {
    const valid = [], errors = [], seen = new Set();
    if (!Array.isArray(packages)) return { valid, errors: [{ name: "", reason: "Se esperaba una lista de paquetes." }] };
    for (const entry of packages) {
      const name = typeof entry?.name === "string" ? entry.name : "";
      let reason = "";
      if (!/^[A-Za-z0-9-]+$/.test(name)) reason = "Usa letras, números o guiones en el nombre.";
      else if (seen.has(name)) reason = "Paquete duplicado.";
      else {
        seen.add(name);
        if (!Array.isArray(entry.options) || !Array.from(entry.options).every(validOption))
          reason = "Cada opción debe tener contenido, llaves equilibradas y ninguna barra inversa.";
      }
      if (reason) errors.push({ name, reason });
      else valid.push({ name, options: entry.options.map(option => option.trim()) });
    }
    return { valid, errors };
  }

  T.validatePackages = validate;
})(globalThis.TexNotes);

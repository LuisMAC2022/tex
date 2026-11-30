/** Estado v8 y configuración portátil de paquetes. */
(function (T) {
  "use strict";
  const empty = () => ({ rules: 1, engine: "pdflatex", native: {}, declared: [], files: [] });
  const object = value => value && typeof value === "object" && !Array.isArray(value);
  function readPackages(raw) {
    const state = empty();
    const errors = [], warnings = [];
    if (!object(raw) || raw.rules !== 1 || raw.engine !== "pdflatex" ||
        !object(raw.native) || !Array.isArray(raw.declared) || !Array.isArray(raw.files))
      return { state, errors: ["El formato de paquetes es incompatible."], warnings };
    for (const [id, rule] of Object.entries(raw.native)) {
      if (id !== "hyperref" || !Array.isArray(rule?.replace) || rule.replace.length !== 1 ||
          !T.nativePackage(id).allowedOptions.includes(rule.replace[0])) errors.push("Las opciones de " + id + " son inválidas.");
      else state.native.hyperref = { replace: [...rule.replace] };
    }
    const files = new Map(), names = new Set();
    let bytes = 0;
    for (const file of raw.files) {
      const scan = T.scanStyFile(file?.content);
      if (scan.errors.length || file.id !== scan.name || file.name !== scan.name + ".sty" ||
          !/^[a-f0-9]{64}$/.test(file.sha256) || files.has(file.id.toLowerCase())) {
        errors.push(...(scan.errors.length ? scan.errors : ["El archivo .sty es inválido o está repetido."]));
        continue;
      }
      if ((bytes += scan.bytes) > T.MAX_DOCUMENT_STY_BYTES) {
        errors.push("Los archivos .sty admiten hasta 256 KiB en total.");
        break;
      }
      files.set(file.id.toLowerCase(), { id: file.id, name: file.name, content: scan.content, sha256: file.sha256,
        bytes: scan.bytes, scan: { warnings: scan.warnings } });
    }
    for (const entry of raw.declared) {
      const check = T.validatePackageEntry(entry);
      if (check.errors.length) { errors.push(...check.errors); continue; }
      const { id, source, enabled, options, slot, file } = entry;
      const key = id.toLowerCase();
      if (names.has(key) || (source === "embedded" && files.get(key)?.id !== file)) {
        errors.push("El paquete " + id + " está repetido o le falta su archivo .sty.");
        continue;
      }
      names.add(key);
      state.declared.push({ id, source, enabled, options: [...options],
        ...(source !== "native" ? { slot: slot || "beforeLinks" } : {}),
        ...(source === "embedded" ? { file } : {}) });
      warnings.push(...check.warnings.map(warning => id + " · " + warning));
    }
    state.files = [...files.values()];
    return { state, errors, warnings };
  }
  function normalizePackages(raw) {
    if (Array.isArray(raw)) {
      const declared = raw.map(entry => ({
        id: entry?.name, source: T.nativePackage(entry?.name) ? "native" : "ctan", enabled: true, options: entry?.options,
      }));
      return readPackages({ ...empty(), declared }).state;
    }
    return raw === undefined ? empty() : readPackages(raw).state;
  }
  const packagePreferences = () => ({ favorites: [], defaults: [], library: [] });
  function validatePackagePreferences(value) {
    if (!object(value) || !Array.isArray(value.favorites) || !value.favorites.every(T.validPackageName) ||
        new Set(value.favorites).size !== value.favorites.length || !Array.isArray(value.defaults) || !Array.isArray(value.library))
      return ["Los favoritos, predeterminados o biblioteca son inválidos."];
    return readPackages({ ...empty(), declared: value.defaults, files: value.library }).errors;
  }
  function packageDefaults(prefs) {
    return normalizePackages({ ...empty(), declared: prefs.defaults,
      files: prefs.library.filter(file => prefs.defaults.some(entry => entry.file === file.id)) });
  }
  function packageSettingsByName(raw) {
    const { declared, native, files } = normalizePackages(raw);
    return { ...Object.fromEntries(declared.map(({ id, ...entry }) => [id, {
      ...entry, ...(entry.file ? { file: files.find(file => file.id === entry.file)?.sha256 } : {}),
    }])), ...native };
  }
  Object.assign(T, { readPackages, normalizePackages, packagePreferences, validatePackagePreferences, packageDefaults, packageSettingsByName });
})(globalThis.TexNotes);

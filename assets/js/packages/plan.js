/** Orden canónico de carga y representación del preámbulo. */
(function (T) {
  "use strict";
  function planPackages(state = {}, info = T.citationInfo(state), { safe = false, hasLinks = false } = {}) {
    const settings = T.normalizePackages(state.packages);
    const active = safe ? [] : settings.declared.filter(entry => entry.enabled);
    const plan = [];
    const hasBooktabs = T.flattenBlocks(state.blocks).some(({ block }) => block.type === "table" &&
      T.normalizeTable(block.table).rules === "booktabs");
    for (const pkg of T.NATIVE_PACKAGES) {
      if (pkg.id === "natbib" && !info.natbib || pkg.id === "hyperref" && !hasLinks ||
        pkg.id === "booktabs" && !hasBooktabs) continue;
      const declaration = active.find(entry => entry.id === pkg.id);
      if (pkg.tier === "optional" && !declaration) continue;
      const options = (pkg.id === "natbib" && state.bibliography?.style === "apa" ? pkg.apaOptions :
        (!safe && settings.native[pkg.id]?.replace) || pkg.defaultOptions).concat(declaration?.options || []);
      plan.push({ id: pkg.id, options, slot: pkg.slot, comment: pkg.comment,
        reason: declaration ? "declarado" : pkg.tier === "core" ? "núcleo" : "contenido" });
    }
    const custom = active.filter(entry => entry.source !== "native").map(entry => ({ ...entry, reason: "declarado" }));
    const graphics = T.flattenBlocks(state.blocks).some(({block}) => block.type === "graphic" && T.blockIsEmitted(block))
      ? ["tikz", "pgfplots"].flatMap(id => custom.filter(pkg => pkg.id === id && pkg.source === "ctan")) : [];
    const remainder = custom.filter(pkg => !graphics.includes(pkg));
    return {
      packages: [
        ...plan.filter(pkg => ["core", "bibliography", "tables"].includes(pkg.slot)),
        ...graphics,
        ...remainder.filter(pkg => pkg.slot === "beforeLinks"),
        ...plan.filter(pkg => pkg.slot === "links"),
        ...remainder.filter(pkg => pkg.slot === "afterLinks"),
        ...plan.filter(pkg => pkg.slot === "afterLinks"),
      ],
      files: settings.files.filter(file => custom.some(pkg => pkg.file === file.id)),
    };
  }
  function packageLine({ id, options }) {
    return `\\usepackage${options.length ? "[" + options.join(",") + "]" : ""}{${id}}`;
  }
  function packagePreambleLines(plan) {
    return [...T.embeddedFileLines(plan.files), ...plan.packages.flatMap(pkg => [
      ...(pkg.comment ? [pkg.comment] : []), packageLine(pkg),
    ])];
  }
  Object.assign(T, { planPackages, packageLine, packagePreambleLines });
})(globalThis.TexNotes);

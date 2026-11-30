(function (T) {
  "use strict";
  const normalize = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  function searchPackages(query, { declared = [], favorites = [], library = [] } = {}) {
    const q = normalize(query.trim());
    const entries = new Map(T.NATIVE_PACKAGES.map(pkg => [pkg.id, { ...pkg, group: "Nativo" }]));
    for (const pkg of declared) if (!entries.has(pkg.id)) entries.set(pkg.id, { ...pkg, group: "Documento" });
    for (const file of library) if (!entries.has(file.id)) entries.set(file.id, { id: file.id, group: "Biblioteca" });
    for (const id of favorites) if (!entries.has(id)) entries.set(id, { id, group: "Favorito" });
    if (q) for (const [id, distribution] of Object.entries(T.TEXLIVE_PACKAGES)) {
      if (!entries.has(id) && normalize(id).includes(q)) entries.set(id, { id, distribution, group: "TeX Live" });
    }
    return [...entries.values()].filter(entry => normalize(entry.id + " " + (entry.label || "")).includes(q))
      .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)) ||
        Number(a.group === "TeX Live") - Number(b.group === "TeX Live") ||
        Number(normalize(b.id).startsWith(q)) - Number(normalize(a.id).startsWith(q)))
      .slice(0, 40);
  }
  Object.assign(T, { searchPackages });
})(globalThis.TexNotes);

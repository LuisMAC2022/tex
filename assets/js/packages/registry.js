(function (T) {
  "use strict";

  const adapters = new Map();
  function register(adapter) {
    adapters.set(adapter.name, Object.freeze({ ...adapter, after: Object.freeze([...adapter.after]) }));
  }
  const get = name => adapters.get(name);
  const isPreviewed = name => Boolean(get(name)?.preview && Object.keys(get(name).preview).length);

  register({ name: "hyperref", after: [] });
  register({ name: "cleveref", after: ["hyperref"] });
  register({ name: "fontspec", after: [], engine: "xelatex" });

  // Kahn: entre los paquetes disponibles se elige el primero del orden original.
  function planPackages(packages, after) {
    const remaining = new Map(packages.map(pkg => [pkg.name, pkg]));
    const ordered = [];
    while (remaining.size) {
      const next = Array.from(remaining.values()).find(pkg =>
        !(Object.hasOwn(after, pkg.name) ? after[pkg.name] : []).some(name => remaining.has(name)));
      if (!next) return { packages, warnings: ["Dependencias cíclicas: se conserva el orden declarado."] };
      ordered.push(next);
      remaining.delete(next.name);
    }
    return { packages: ordered, warnings: [] };
  }
  function constraints(packages) {
    return Object.fromEntries(packages.map(({ name }) => [name, get(name)?.after || []]));
  }
  const defaultConstraints = Object.freeze(constraints(Array.from(adapters.values())));
  T.packageRegistry = { defaultConstraints, register, get, isPreviewed, constraints, planPackages };
})(globalThis.TexNotes);

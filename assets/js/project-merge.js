/** Prototipo puro: combinar tres estados editables sin escribir en el editor. */
(function (T) {
  "use strict";
  const sides = ["base", "local", "incoming"];
  const labels = { metadata: "Datos del documento", macros: "Macros", references: "Referencias",
    bibliography: "Bibliografía", numbering: "Numeración", packages: "Paquetes" };
  const canonical = value => Array.isArray(value) ? value.map(canonical) :
    value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
  const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

  function index(blocks) {
    const byId = new Map(), usedLabels = new Set();
    function walk(list, parent, depth) {
      if (!Array.isArray(list) || depth > 40) throw Error("La estructura excede el alcance del prototipo o es inválida.");
      return list.map(({ children, ...block }, position) => {
        if (byId.size >= 1000) throw Error("El prototipo admite hasta 1 000 bloques por copia.");
        if (!/^b[0-9a-z]{8}$/.test(block.id) || byId.has(block.id)) throw Error("Los bloques deben tener identificadores únicos y estables.");
        if (block.label && T.labelOf(block) !== block.label) throw Error("Hay una etiqueta que no corresponde al tipo de bloque.");
        if (block.label && usedLabels.has(block.label)) throw Error("Hay etiquetas de bloque duplicadas.");
        if (block.label) usedLabels.add(block.label);
        if (!Array.isArray(children) || (children.length && !T.acceptsChildren(block.type))) throw Error("Hay un bloque con una estructura inválida.");
        byId.set(block.id, { block, parent, position });
        return { id: block.id, children: walk(children, block.id, depth + 1) };
      });
    }
    const tree = walk(blocks, null, 0);
    return { tree, byId };
  }

  function readMergeProject(text) {
    const raw = JSON.parse(text);
    const original = index(raw?.current?.blocks);
    const checked = T.validateProject(raw);
    if (checked.error) throw Error(checked.error);
    const normalized = index(checked.project.current.blocks);
    if (!same(original.tree, normalized.tree)) throw Error("La lectura cambiaría los identificadores o la estructura.");
    for (const [id, { block }] of original.byId) {
      if (block.label !== normalized.byId.get(id).block.label) throw Error("La lectura cambiaría una etiqueta de bloque.");
    }
    return checked.project;
  }

  function blockName(block) {
    return block.title || T.blockLabel(block.type);
  }
  function removedWhileEdited(base, removed, retained) {
    for (const [id, ancestor] of base.byId) {
      const kept = retained.byId.get(id);
      if (!removed.byId.has(id) && kept && !same(ancestor, kept)) return true;
    }
    return false;
  }

  /* @decision DEC-044 ancla:36d781cd tramo:4
   * El árbol se resuelve primero y por separado. Los cambios simultáneos
   * de estructura o borrar frente a editar requieren una decisión.
   */
  function mergeProjectStates(base, local, incoming, choices = new Map()) {
    if (!T.validDocumentId(base.documentId) || local.documentId !== base.documentId || incoming.documentId !== base.documentId) {
      throw Error("Los tres archivos deben pertenecer al mismo documento y partir de una base común.");
    }
    const inputs = [base.current, local.current, incoming.current];
    const [ancestor, ours, theirs] = inputs.map(state => index(state.blocks));
    const conflicts = [], changes = [];
    function pick(id, title, values, { manual = false, force = false, pretty } = {}) {
      const [before, a, b] = values;
      if (!force && same(a, b)) {
        if (!same(a, before)) changes.push({ title, source: "Ambas copias" });
        return a;
      }
      if (!force && (same(before, a) || same(before, b))) {
        const fromLocal = same(before, b);
        changes.push({ title, source: fromLocal ? "Mi copia" : "Otra copia" });
        return fromLocal ? a : b;
      }
      const choice = choices.get(id);
      const selected = choice && sides.includes(choice.side) && choice.side !== "base";
      const edited = manual && choice?.side === "manual" && typeof choice.text === "string";
      conflicts.push({ id, title, values: pretty || values, manual, resolved: Boolean(selected || edited) });
      return selected ? values[sides.indexOf(choice.side)] : edited ? choice.text : undefined;
    }
    const trees = [ancestor, ours, theirs].map(variant => variant.tree);
    function outline(tree, variant, showContents = false, depth = 0) {
      const indent = "  ".repeat(depth);
      return tree.flatMap(node => {
        const block = variant.byId.get(node.id).block;
        const body = showContents && block.content ? indent + "  " + block.content.slice(0, 600).replace(/\n/g, "\n" + indent + "  ")
          + (block.content.length > 600 ? "…" : "") : "";
        return [indent + blockName(block), ...(body ? [body] : []), ...outline(node.children, variant, showContents, depth + 1)];
      });
    }
    const deleteConflict = removedWhileEdited(ancestor, ours, theirs) || removedWhileEdited(ancestor, theirs, ours);
    const structure = pick("tree", deleteConflict ? "Estructura: un bloque eliminado también se editó o se movió" : "Orden y ubicación de los bloques", trees,
      { force: deleteConflict, pretty: trees.map((tree, i) => outline(tree, [ancestor, ours, theirs][i]).join("\n")) });
    if (!structure) return { conflicts, changes, result: null, outline: "", error: "" };

    const indexes = [ancestor, ours, theirs];
    function combine(tree) {
      return tree.map(({ id, children }) => {
        const [baseBlock, localBlock, incomingBlock] = indexes.map(value => value.byId.get(id)?.block);
        let merged = localBlock || incomingBlock;
        if (localBlock && incomingBlock) {
          const blocks = [baseBlock, localBlock, incomingBlock], name = blockName(baseBlock || localBlock);
          const fields = ["title", "label"];
          const ordinaryText = blocks.every(b => !b || !["image", "table", "graphic", "itemize", "enumerate"].includes(b.type))
            && localBlock.type === incomingBlock.type && (!baseBlock || baseBlock.type === localBlock.type);
          if (ordinaryText) fields.push("content");
          const payloads = blocks.map(b => b && Object.fromEntries(Object.entries(b).filter(([key]) => key !== "id" && !fields.includes(key))));
          merged = { id, ...(pick(id + ":data", name + " · tipo y datos del bloque", payloads) || payloads[1]) };
          for (const key of fields) {
            const title = name + " · " + { title: "título", label: "etiqueta", content: "contenido" }[key];
            const chosen = pick(id + ":" + key, title, blocks.map(b => b?.[key]),
              { manual: key !== "label" && typeof localBlock[key] === "string" && typeof incomingBlock[key] === "string" });
            if (chosen !== undefined) merged[key] = chosen;
          }
        }
        return { ...merged, children: combine(children) };
      });
    }
    const current = { ...local.current, blocks: combine(structure) };
    for (const [key, label] of Object.entries(labels)) {
      if (key !== "metadata") current[key] = pick(key, label, inputs.map(state => state[key]));
      else {
        const keys = new Set(inputs.flatMap(state => Object.keys(state.metadata)));
        current.metadata = Object.fromEntries([...keys].map(field =>
          [field, pick("metadata:" + field, label + " · " + field, inputs.map(state => state.metadata[field]))])
          .filter(([, value]) => value !== undefined));
      }
    }
    if (conflicts.some(conflict => !conflict.resolved)) return { conflicts, changes, result: null, outline: "", error: "" };
    try {
      const checked = index(current.blocks);
      return { conflicts, changes, result: current, outline: outline(checked.tree, checked, true).join("\n"), error: "" };
    } catch (e) {
      return { conflicts, changes, result: null, outline: "", error: e.message + " Cambia una decisión o revisa las copias de origen." };
    }
  }

  function mergeProjectExport(projects, current, exportedAt) {
    const documentId = projects[0].documentId;
    const names = ["Base de la fusión", "Mi copia antes de fusionar", "Otra copia antes de fusionar"];
    // Las copias originales no se modifican. El resultado lleva sus tres estados como versiones.
    const versions = projects.reduce((rows, p, i) => T.addVersion(rows, { ...p.current, documentId },
      { id: T.newId("v") + T.newId(""), createdAt: exportedAt, label: names[i], origin: "manual" }), []);
    return { kind: "notas-latex-proyecto", version: 1, documentId, exportedAt, current: T.documentSnapshot(current), versions };
  }

  function mergeProjectExample() {
    const block = (id, type, title, content) => ({ id, type, title, content, children: [] });
    const sample = (blocks, title = "Límites y continuidad") => ({
      documentId: "dfusion01",
      current: T.documentSnapshot({ metadata: { title }, blocks }),
    });
    const section = block("b00000001", "text", "Continuidad", "");
    const theorem = block("b00000002", "theorem", "Continuidad de una suma", "La suma de dos funciones continuas es continua.");
    const equation = block("b00000003", "equation", "Ejemplo de límite", "\\lim_{x\\to 1} x = 1");
    return [
      sample([section, theorem, equation]),
      sample([{ ...section, children: [theorem] }, { ...equation, content: "\\lim_{x\\to 2} x = 2" }]),
      sample([section, { ...theorem, content: theorem.content + " Ambas deben ser continuas en el mismo punto." },
        { ...equation, content: "\\lim_{x\\to 1} x^2 = 1" }]),
    ];
  }

  Object.assign(T, { readMergeProject, mergeProjectStates, mergeProjectExport, mergeProjectExample });
})(globalThis.TexNotes);

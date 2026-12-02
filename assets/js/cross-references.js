/** Destinos, contadores y comandos que se emiten desde el árbol. */
(function (T) {
  "use strict";
  const numberedMath = new Set(["equation", "align", "gather", "multline", "flalign", "alignat"]);

  function emittedBlocks(state) {
    const entries = [];
    function visit(blocks, path, context) {
      (blocks || []).forEach((block, index) => {
        if (!T.blockIsEmitted(block)) return;
        const position = [...path, index];
        const { childContext, type } = T.emissionContext(block, context);
        entries.push({ block, type, path: position, context });
        visit(block.children, position, childContext);
      });
    }
    visit(state.blocks, [], {});
    return entries;
  }

  // Se conservan los índices de origen incluso al ignorar comentarios entre
  // un comando y su argumento. Una barra escapada no inicia otro comando.
  function documentCommands(block) {
    if (block.type === "image") return [];
    if (block.type === "graphic" && block.graphic?.mode === "structured") return [];
    const source = block.type === "table" ? T.normalizeTable(block.table).rows.flat().join("\n") : block.content;
    const content = T.normalizeLineBreaks(source);
    const visible = content.replace(/\\[^\n]|%[^\n]*/g, token => token[0] === "%" ? " ".repeat(token.length) : token);
    const argument = /\s*(?:\[(?:[^\]\\]|\\.)*\]\s*){0,2}\{([^{}]*)\}/y;
    const commands = [];
    for (const match of visible.matchAll(/\\([A-Za-z]+)\*?|\\[\s\S]/g)) {
      if (!match[1]) continue;
      argument.lastIndex = match.index + match[0].length;
      const arg = argument.exec(visible);
      const second = arg && /^(?:[cC]ref|[cC]pageref)range$/.test(match[1]) ? argument.exec(visible) : null;
      commands.push({ ...(second ? { second: second[1].trim() } : {}), name: match[1], index: match.index, arg: arg?.[1]?.trim(), rawArg: arg?.[1],
        argStart: arg ? arg.index + arg[0].length - arg[1].length - 1 : null });
    }
    return commands;
  }

  function counterForEnvironment(name) {
    if (numberedMath.has(name)) return "equation";
    if (name === "table") return "table";
    if (name === "figure") return "image";
    return T.BLOCK_TYPES.find(type => type.labelPrefix && type.environment === name)?.id;
  }

  function referenceTargets(state, { includeUnlabeled = false } = {}) {
    const counters = new Map(), uncertain = new Set(), targets = [];
    const outline = state.numbering?.theoremsBySection === true
      ? new Map(T.outlineEntries(state).filter(entry => entry.kind === "theorem").map(entry => [entry.key, entry.number]))
      : null;
    for (const { block, type, path, context } of emittedBlocks(state)) {
      for (const { name, arg } of documentCommands(block)) {
        if (name === "begin") uncertain.add(counterForEnvironment(arg));
        if (name === "caption" && !/\\begin\{table\}/.test(block.content)) uncertain.add("image");
      }
      if (!type.labelPrefix) continue;
      const label = T.labelOf(block);
      if (type.kind === "equation" && ((!label && !includeUnlabeled) || !block.content?.trim())) continue;
      if (type.kind === "image" && (!block.content?.trim() || !(includeUnlabeled || label || (T.floatingImage(context) && block.title?.trim())))) continue;
      if (type.kind === "table" && !(includeUnlabeled || label || (T.floatingImage(context) && block.title?.trim()))) continue;
      if (type.kind === "graphic" && !(includeUnlabeled || label || block.title?.trim())) continue;
      const counter = type.kind === "graphic" ? "image" : type.id;
      const count = (counters.get(counter) || 0) + 1;
      // Una figura sin etiqueta ni pie puede aparecer en el selector,
      // pero no consume un número hasta recibir uno de los dos.
      if (type.kind === "image" ? label || T.floatingImage(context) && block.title?.trim() : type.kind !== "graphic" || label || block.title?.trim()) counters.set(counter, count);
      const number = outline?.get(T.pathToKey(path)) ?? count;
      if (label || includeUnlabeled) targets.push({ label, typeId: type.id, word: type.heading, number, path, title: block.title || "" });
    }
    for (const target of targets) if (uncertain.has(target.typeId === "graphic" ? "image" : target.typeId)) target.number = null;
    return targets;
  }

  function crossReferenceIssues(state) {
    const labels = new Map(), uses = [], issues = [];
    const add = (block, path, index, code, severity, message) => {
      const lines = T.normalizeLineBreaks(block.content).slice(0, index).split("\n");
      issues.push({ path, issue: { code, severity, line: lines.length, column: Array.from(lines.at(-1)).length + 1,
        message, guide: "docs/guia-de-uso.md#etiquetas-y-referencias-cruzadas" } });
    };
    function define(label, type, block, path, index) {
      if (labels.has(label)) add(block, path, index, "duplicate-label", "error", `La etiqueta ${label} está repetida.`);
      else labels.set(label, type);
    }
    for (const { block, path, type } of emittedBlocks(state)) {
      const label = T.labelOf(block);
      if (label && (type.kind === "theorem" || type.kind === "table" || type.kind === "graphic" || block.content?.trim())) define(label, type.id, block, path, 0);
      const environments = [];
      for (const { name, arg, second, index } of documentCommands(block)) {
        if (name === "begin" && arg) environments.push(arg);
        if (name === "end") environments.pop();
        if (arg === undefined) continue;
        if (name === "label") {
          const manualType = environments.map(counterForEnvironment).filter(Boolean).at(-1);
          if (arg.includes(",")) add(block, path, index, "label-comma", "aviso", "Usa una etiqueta sin comas.");
          define(arg, manualType || type.id, block, path, index);
          if ((type.kind === "text" || type.kind === "list") && !manualType &&
              T.mathContextAt(block.content, index, type.id) === "text") {
            add(block, path, index, "section-label", "aviso", `La etiqueta ${arg} remitiría a la sección.`);
          }
        } else if (name === "ref" || name === "eqref" || T.packageForCommand(name) === "cleveref") {
          uses.push({ name, arg, second, block, path, index });
        }
      }
    }
    for (const { name, arg, second, block, path, index } of uses) {
      const clever = T.packageForCommand(name) === "cleveref";
      const args = clever ? arg.split(",").map(label => label.trim()) : [arg];
      if (second !== undefined) args.push(second);
      if (args.includes("")) add(block, path, index, "label-comma", "aviso", "Falta una etiqueta junto a la coma.");
      for (const key of args.filter(Boolean)) if (!labels.has(key))
        add(block, path, index, "missing-label", "error", `La referencia ${key} no tiene destino.`);
      const types = new Set(args.filter(key => labels.has(key)).map(key => labels.get(key)));
      if (second !== undefined && types.size > 1)
        add(block, path, index, "crefrange-type", "aviso", "Los extremos del rango deben ser del mismo tipo.");
      if (name === "labelcref" && types.size > 1)
        add(block, path, index, "labelcref-mixed", "aviso", "Usa referencias separadas para los distintos tipos.");
      if (name === "eqref" && labels.has(arg) && labels.get(arg) !== "equation")
        add(block, path, index, "eqref-type", "aviso", `La etiqueta ${arg} apunta a un bloque distinto de una ecuación.`);
    }
    return issues;
  }

  function crefFor(labels, targets = [], { capital = false, range = false, command } = {}) {
    const keys = [...new Set(labels)].filter(label => typeof label === "string" && T.normalizeLabel(label, label.split(":")[0]) === label && label);
    if (!keys.length) return "";
    const first = targets.find(target => target.label === keys[0]);
    const last = targets.find(target => target.label === keys.at(-1));
    const prefix = capital ? "Cref" : "cref";
    if (range && keys.length >= 2 && first?.typeId === last?.typeId && first?.number != null && last?.number != null)
      return "\\" + prefix + "range{" + keys[0] + "}{" + keys.at(-1) + "}";
    return "\\" + (command === "labelcref" ? command : prefix) + "{" + keys.join(",") + "}";
  }

  Object.assign(T, { emittedBlocks, documentCommands, referenceTargets, crossReferenceIssues, crefFor });
})(globalThis.TexNotes);

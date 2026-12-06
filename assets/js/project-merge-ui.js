/** Ensayo de fusión: no toca la sesión, las versiones locales ni Overleaf. */
(function (T, doc) {
  "use strict";
  const $ = selector => doc.querySelector(selector);
  const dialog = $("#project-merge-dialog"), opener = $("#open-project-merge");
  const files = ["base", "local", "incoming"].map(id => $("#merge-" + id));
  const status = $("#merge-status"), review = $("#merge-review"), list = $("#merge-conflicts");
  const changes = $("#merge-changes"), preview = $("#merge-preview"), download = $("#merge-download");
  const sides = ["Base común", "Mi copia", "Otra copia"];
  const choices = new Map(), rendered = new Map();
  let projects, ready, source, readToken = 0;

  function node(tag, text, parent) {
    const element = doc.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (parent) parent.append(element);
    return element;
  }
  function excerpt(value) {
    const full = value === undefined ? "(Sin valor)" : typeof value === "string" ? value || "(Vacío)" : JSON.stringify(value, null, 2);
    return full.length > 12000 ? full.slice(0, 12000) + "\n[Vista previa parcial]" : full;
  }
  function addConflict(conflict) {
    const card = node("fieldset", undefined, list);
    node("legend", conflict.title, card);
    const columns = node("div", undefined, card);
    columns.className = "merge-columns";
    conflict.values.forEach((value, i) => {
      const column = node("section", undefined, columns);
      node("h4", sides[i], column);
      node("pre", excerpt(value), column).tabIndex = 0;
    });
    const group = node("div", undefined, card);
    group.className = "merge-options";
    let field;
    for (const [side, title] of [["local", "Usar mi copia"], ["incoming", "Usar la otra copia"], ...(conflict.manual ? [["manual", "Escribir mi versión"]] : [])]) {
      const label = node("label", undefined, group), radio = node("input", undefined, label);
      radio.type = "radio";
      radio.name = "merge-choice-" + conflict.id;
      radio.value = side;
      radio.checked = choices.get(conflict.id)?.side === side;
      label.append(" " + title);
      radio.addEventListener("change", () => {
        choices.set(conflict.id, { side, text: field?.value });
        if (field) field.parentElement.hidden = side !== "manual";
        paint();
        if (side === "manual") field.focus();
      });
    }
    if (conflict.manual) {
      const label = node("label", "Texto de la fusión", card);
      label.hidden = choices.get(conflict.id)?.side !== "manual";
      field = node("textarea", undefined, label);
      field.value = choices.get(conflict.id)?.text ?? conflict.values[1];
      field.rows = 4;
      field.spellcheck = false;
      field.addEventListener("input", () => {
        choices.set(conflict.id, { side: "manual", text: field.value });
        paint();
      });
    }
    return card;
  }
  function paint() {
    const result = T.mergeProjectStates(...projects, choices);
    ready = result.result;
    review.hidden = false;
    for (const [id, element] of rendered) if (!result.conflicts.some(c => c.id === id)) {
      element.remove();
      rendered.delete(id);
      choices.delete(id);
    }
    for (const conflict of result.conflicts) if (!rendered.has(conflict.id)) rendered.set(conflict.id, addConflict(conflict));
    changes.replaceChildren();
    for (const entry of result.changes) node("li", entry.title + " · " + entry.source, changes);
    if (!result.changes.length) node("li", "Aún no hay cambios compatibles para mostrar.", changes);
    const pending = result.conflicts.filter(conflict => !conflict.resolved).length;
    status.textContent = source + " · " + (result.error || (pending ? "Conflictos por resolver: " + pending : "Lista para descargar."));
    preview.hidden = !ready;
    $("#merge-outline").textContent = ready ? ready.metadata.title + "\n\n" + result.outline : "";
    download.disabled = !ready;
  }

  function reset() {
    readToken++;
    projects = ready = undefined;
    review.hidden = true;
    download.disabled = true;
    choices.clear();
    rendered.clear();
    list.replaceChildren();
    status.textContent = "";
  }
  opener.addEventListener("click", () => { reset(); dialog.showModal(); });
  $("#close-project-merge").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", reset);
  $("#merge-example").addEventListener("click", () => {
    reset();
    projects = T.mergeProjectExample();
    source = "Ejemplo: un teorema movido y editado, y dos cambios en la misma ecuación";
    paint();
  });
  for (const field of files) field.addEventListener("change", reset);
  $("#merge-read").addEventListener("click", async () => {
    reset();
    const token = readToken;
    try {
      const selected = files.map(field => field.files[0]);
      if (selected.some(file => !file)) throw Error("Selecciona los tres archivos para comparar.");
      if (selected.some(file => file.size > 5000000)) throw Error("El límite del prototipo es de 5 MB por archivo.");
      status.textContent = "Leyendo los tres archivos…";
      const checked = await Promise.all(selected.map(async file => T.readMergeProject(await file.text())));
      if (token !== readToken || !dialog.open) return;
      projects = checked;
      source = "Tus archivos";
      paint();
    } catch (error) {
      if (token === readToken) status.textContent = "No se pudo comparar: " + error.message;
    }
  });
  download.addEventListener("click", () => {
    if (!ready) return;
    const output = T.mergeProjectExport(projects, ready, new Date().toISOString());
    if (T.validateProject(output).error) { status.textContent = "La copia fusionada no es válida."; return; }
    T.downloadFile(JSON.stringify(output, null, 2), "notas-fusionadas.json", "application/json;charset=utf-8");
    status.textContent = "Descarga iniciada. Tu nota abierta no cambió.";
  });
})(globalThis.TexNotes, document);

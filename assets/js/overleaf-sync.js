(function (T) {
  "use strict";

  const receiptKey = id => "tex-notes:overleaf-receipt:" + id;

  function overleafPackage(snapshot, tex, enviadoEn = new Date().toISOString()) {
    const archivo = snapshot.overleaf?.file || "main.tex";
    const envio = { enviadoEn, archivo, tex };
    const project = {
      kind: "notas-latex-proyecto", version: 1, exportedAt: enviadoEn,
      documentId: snapshot.documentId, current: T.documentSnapshot(snapshot), versions: [], envio,
    };
    return { envio, files: [
      { name: archivo, text: tex, type: "application/x-tex" },
      { name: "notas.json", text: JSON.stringify(project, null, 2), type: "application/json" },
    ] };
  }

  function saveOverleafReceipt(storage, documentId, versionId, { enviadoEn, tex }) {
    storage.setItem(receiptKey(documentId), JSON.stringify({ enviadoEn, versionId, tex }));
  }

  function readOverleafReceipt(storage, documentId) {
    try {
      const receipt = JSON.parse(storage.getItem(receiptKey(documentId)));
      return typeof receipt?.versionId === "string" && typeof receipt.tex === "string" &&
        Number.isFinite(Date.parse(receipt.enviadoEn)) ? receipt : null;
    } catch { return null; }
  }

  async function readOverleafFiles(files) {
    const zip = files.length === 1 && /\.zip$/i.test(files[0].name);
    const pair = files.length === 2 && files.some(file => file.name === "notas.json") &&
      files.some(file => /\.tex$/i.test(file.name));
    if (!zip && !pair) throw new Error("Elige un ZIP de Overleaf o selecciona juntos el archivo .tex y notas.json.");
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    const decode = async file => {
      if (file.size > 5 * 1024 * 1024) throw new Error("Hay un archivo de más de 5 MB.");
      try { return decoder.decode(await file.read()); }
      catch (error) {
        if (error?.code === "ERR_ENCODING_INVALID_ENCODED_DATA" || error instanceof TypeError) {
          throw new Error("El archivo " + file.name + " no está en UTF-8.");
        }
        throw error;
      }
    };
    const entries = zip ? T.readZip(await files[0].arrayBuffer()) :
      files.map(file => ({ name: file.name, size: file.size, read: () => file.arrayBuffer() }));
    const named = (name, near = "") => {
      if (!name) return null;
      const exact = entries.find(file => file.name === near + name) || entries.find(file => file.name === name);
      if (exact) return exact;
      const candidates = entries.filter(file => file.name.split("/").at(-1) === name);
      return candidates.length === 1 ? candidates[0] : null;
    };
    const json = named("notas.json");
    if (!json && entries.some(file => file.name.endsWith("/notas.json"))) {
      throw new Error("Hay más de un archivo notas.json en el ZIP.");
    }
    const checked = json ? T.validateProject((await decode(json)).replace(/^\uFEFF/, "")) : { project: null, skipped: [] };
    if (checked.error) throw new Error(checked.error);
    const folder = json?.name.slice(0, -("notas.json".length)) || "";
    let main = named(checked.project?.envio?.archivo, folder) || named("main.tex", folder);
    let tex = main ? await decode(main) : null;
    if (!main) {
      for (const file of entries.filter(entry => /\.tex$/i.test(entry.name))) {
        const text = await decode(file);
        if (!text.includes("\\documentclass")) continue;
        if (main) throw new Error("Hay varios documentos LaTeX principales en el paquete.");
        main = file;
        tex = text;
      }
    }
    return { ...checked, tex, archivo: main?.name || "",
      extra: entries.filter(file => file !== main && file !== json).map(file => file.name) };
  }

  function inspectOverleaf(input, local, receipt, sentState) {
    const { project, tex } = input;
    const comparable = (a, b) => T.sameDocument({ ...a, overleaf: null }, { ...b, overleaf: null });
    const envio = project?.envio;
    const sameId = project?.documentId === local.documentId;
    const baselineTex = envio?.tex ?? ((!project || sameId) ? receipt?.tex : undefined);
    const baselineState = envio ? project.current : ((!project || sameId) ? sentState : null);
    const edited = typeof baselineTex === "string" && typeof tex === "string" && baselineTex !== tex;
    let kind;
    if (!project) kind = "unknown";
    else if (!sameId) kind = "other";
    else if (comparable(project.current, local)) kind = "current";
    else {
      const newer = envio && receipt && Date.parse(envio.enviadoEn) > Date.parse(receipt.enviadoEn);
      if (newer && sentState && comparable(local, sentState)) kind = "continue";
      else if (envio && receipt && !newer && envio.tex === receipt.tex && sentState &&
        comparable(project.current, sentState)) kind = "local";
      else kind = "conflict";
    }
    return { ...input, kind, edited, baselineTex, baselineState };
  }

  /* @decision DEC-038 ancla:829a0131 tramo:8
   * El informe compara el LaTeX enviado con el de Overleaf. La ruta solo
   * se obtiene al regenerar la misma fuente. Las ediciones se muestran
   * para consulta y se corrigen en la aplicación.
   */
  function overleafReview(result, local) {
    const { baselineTex, baselineState, tex } = result;
    const map = baselineState ? T.latexWithLineMap(baselineState) : null;
    const located = map?.source === baselineTex;
    const lines = T.diffTextLines(baselineTex, tex);
    const preambleEnd = baselineTex.slice(0, baselineTex.indexOf("\\begin{document}")).split("\n").length;
    const locations = located ? reviewLineLocations(lines, map.lines, preambleEnd) : [];
    const groups = new Map();
    for (const change of T.diffLineGroups(lines, locations)) {
      const key = change.key;
      if (!groups.has(key)) {
        const block = key && /^\d/.test(key) ? T.blockAtPath(baselineState.blocks, T.keyToPath(key)) : null;
        const exists = block?.id && (!result.project || result.project.documentId === local.documentId) &&
          T.pathOfId(local.blocks, block.id) !== null;
        groups.set(key, {
          title: block?.title?.trim() || (block && T.blockType(block.type)?.label) ||
            (key === "preamble" ? "Preámbulo" : located ? "Documento" : "Cambios por línea"),
          type: block ? T.blockType(block.type)?.label : "",
          blockId: exists ? block.id : null, missing: Boolean(block && !exists), preamble: key === "preamble", changes: [],
        });
      }
      groups.get(key).changes.push(change);
    }
    return { located, groups: [...groups.values()] };
  }

  function reviewLineLocations(lines, map, preambleEnd) {
    const pathAt = line => map.has(line) ? T.pathToKey(map.get(line)) : null;
    const locations = [];
    for (let i = 0; i < lines.length;) {
      if (lines[i].kind === "same") { i++; continue; }
      const start = i, removed = new Set();
      while (i < lines.length && lines[i].kind !== "same") {
        const line = lines[i++];
        if (line.kind === "removed") removed.add(pathAt(line.oldLine) || (line.oldLine <= preambleEnd ? "preamble" : "body"));
      }
      for (let index = start; index < i; index++) {
        const line = lines[index];
        if (line.kind === "removed") {
          locations[index] = pathAt(line.oldLine) || (line.oldLine <= preambleEnd ? "preamble" : "body");
        } else if (removed.size === 1) {
          locations[index] = removed.values().next().value;
        } else {
          const above = pathAt(line.oldLine - 1), below = pathAt(line.oldLine);
          locations[index] = above && below && above !== below ? "body" :
            above || below || (line.oldLine <= preambleEnd ? "preamble" : "body");
        }
      }
    }
    return locations;
  }

  function bindOverleafReview(doc, root, { state, goToBlock, goToMacros, copy, announce, changed }) {
    const panel = root.querySelector("#overleaf-report");
    const list = root.querySelector("#overleaf-report-groups");
    const note = root.querySelector("#overleaf-report-note");
    let previous = null, active = null;

    function add(tag, text, parent) {
      const node = doc.createElement(tag);
      if (text) node.textContent = text;
      parent.append(node);
      return node;
    }
    function button(label, parent, action) {
      const control = add("button", label, parent);
      control.type = "button";
      control.addEventListener("click", action);
      return control;
    }
    function leave(action) {
      root.close();
      doc.querySelector("#overleaf-update[open]")?.close();
      action();
    }
    function snippet(change, added) {
      const hidden = added ? "removed" : "added";
      return change.lines.filter(line => line.kind !== hidden)
        .map(line => (line.kind === "same" ? "  " : added ? "+ " : "− ") + line.text).join("\n");
    }
    function load(result, local) {
      active = null;
      list.replaceChildren();
      panel.hidden = !result.edited;
      if (!result.edited) { changed(); return; }
      const report = overleafReview(result, local);
      const sameReview = previous?.documentId === local.documentId && previous.tex === result.tex &&
        previous.baseline === result.baselineTex && previous.keys === JSON.stringify(report.groups.map(group => group.title));
      const reviewed = sameReview ? previous.reviewed : new Set();
      active = previous = {
        ...report, documentId: local.documentId, tex: result.tex, baseline: result.baselineTex, reviewed,
        affectsLocal: result.kind !== "other",
        keys: JSON.stringify(report.groups.map(group => group.title)),
      };
      panel.open = true;
      note.textContent = report.located ? "" : "No se puede ubicar el bloque: la aplicación cambió desde el envío";
      if (!report.groups.length) note.textContent += (note.textContent ? ". " : "") +
        "El texto solo difiere en los finales de línea.";
      report.groups.forEach((group, index) => {
        const row = add("section", "", list);
        add("h5", group.type && group.type !== group.title ? group.title + " · " + group.type : group.title, row);
        if (group.missing) add("p", "El bloque ya no está en la copia local.", row);
        for (const change of group.changes) {
          const diff = add("div", "", row);
          diff.className = "overleaf-diff";
          for (const [heading, number, added] of [["Enviado", change.oldLine, false], ["En Overleaf", change.newLine, true]]) {
            const column = add("div", "", diff);
            add("h6", heading + " · línea " + number, column);
            add("pre", snippet(change, added), column);
          }
        }
        const controls = add("div", "", row);
        controls.className = "button-row";
        if (group.preamble) {
          button("Paquetes", controls, () => leave(() => doc.querySelector("#open-packages").click()));
          button("Macros", controls, () => leave(goToMacros));
        }
        if (group.blockId) button("Ir al bloque", controls, () => {
          if (T.pathOfId(state().blocks, group.blockId) === null) {
            announce("El bloque ya no está en la copia local.");
            return;
          }
          leave(() => goToBlock(group.blockId));
        });
        button("Copiar de Overleaf", controls, async () => {
          const text = group.changes.map(change => change.lines.filter(line => line.kind !== "removed")
            .map(line => line.text).join("\n")).join("\n");
          try { await copy(text); announce("Fragmento de Overleaf copiado."); }
          catch { announce("No se pudo copiar el fragmento de Overleaf."); }
        });
        const marked = button("Revisado", controls, () => {
          if (!reviewed.delete(index)) reviewed.add(index);
          marked.setAttribute("aria-pressed", String(reviewed.has(index)));
          changed();
        });
        marked.setAttribute("aria-pressed", String(reviewed.has(index)));
      });
      changed();
    }

    return { load, pending: () => Boolean(active?.affectsLocal && active.reviewed.size < active.groups.length),
      clear() { active = null; changed(); } };
  }

  const intakeLabels = {
    unknown: "Este proyecto no se creó desde la aplicación",
    other: "Este proyecto pertenece a otro documento",
    current: "Al día",
    continue: "Continuar desde Overleaf",
    local: "La copia local tiene cambios",
    conflict: "Hay cambios en los dos lados",
  };

  function bindOverleafIntake(doc, { state, versions, importProject, announce, onCheck, review }) {
    const root = doc.querySelector("#overleaf-intake");
    const input = doc.querySelector("#overleaf-intake-files");
    const status = doc.querySelector("#overleaf-intake-status");
    const details = doc.querySelector("#overleaf-intake-details");
    const actions = doc.querySelector("#overleaf-intake-actions");
    const edits = doc.querySelector("#overleaf-intake-edits");
    const extra = doc.querySelector("#overleaf-intake-extra");
    const target = doc.querySelector("#overleaf-intake-target");
    let fromUpdate = false;
    let read = 0;
    function pick(update) {
      fromUpdate = update;
      input.value = "";
      input.click();
    }

    function button(label, operation) {
      const control = doc.createElement("button");
      control.type = "button";
      control.textContent = label;
      control.addEventListener("click", operation);
      actions.append(control);
    }

    function paint(result, local) {
      status.textContent = intakeLabels[result.kind];
      target.textContent = result.archivo ? "Documento principal: " + result.archivo : "No se encontró un documento LaTeX principal.";
      details.hidden = false;
      edits.hidden = !result.edited;
      extra.querySelector("ul").replaceChildren(...result.extra.map(name => {
        const li = doc.createElement("li");
        li.textContent = name;
        return li;
      }));
      extra.hidden = !result.extra.length;
      async function apply(keepLocal = false) {
        if (actions.inert) return;
        actions.inert = true;
        try {
          const ok = await importProject(result.project, result.skipped, { expected: local, keepLocal });
          if (!ok) {
            status.textContent = "No se cambió el documento. Revisa Versiones y vuelve a comprobar el paquete.";
            return;
          }
          if (root.open) root.close();
        } finally { actions.inert = false; }
      }
      if (result.kind === "other") button("Importar como otro documento", () => apply());
      if (result.kind === "continue") button("Continuar desde Overleaf", () => apply());
      if (result.kind === "conflict") {
        button("Conservar la copia local", () => apply(true));
        button("Conservar la copia de Overleaf", () => apply());
      }
    }

    doc.querySelector("#bring-overleaf").addEventListener("click", () => pick(false));
    doc.querySelector("#overleaf-check").addEventListener("click", () => pick(true));
    root.querySelector("[data-close]").addEventListener("click", () => root.close());
    root.addEventListener("close", () => { read++; });
    input.addEventListener("change", async () => {
      if (!input.files.length) return;
      const files = [...input.files];
      const check = fromUpdate;
      const generation = ++read;
      actions.replaceChildren();
      status.textContent = "Leyendo el paquete de Overleaf…";
      details.hidden = true;
      if (!root.open) root.showModal();
      try {
        const project = await readOverleafFiles(files);
        const known = await versions();
        if (generation !== read) return;
        const local = state();
        const receipt = readOverleafReceipt(doc.defaultView.localStorage, local.documentId);
        const sent = known.find(row => row.id === receipt?.versionId && row.documentId === local.documentId);
        const result = inspectOverleaf(project, local, receipt, sent?.state);
        paint(result, local);
        review.load(result, local);
        if (check && result.kind !== "other" && (result.project || result.baselineTex !== undefined) && result.tex !== null) onCheck(result);
      } catch (error) {
        if (generation !== read) return;
        status.textContent = error.message || "No se pudo leer el paquete de Overleaf.";
        announce(status.textContent);
      }
    });
  }

  function bindOverleafUpdate(doc, { get, prepare, revealTitle, sent, announce, pendingReview }) {
    const button = doc.querySelector("#update-overleaf");
    const panel = doc.querySelector("#overleaf-update");
    const skip = doc.querySelector("#overleaf-skip-check");
    const warning = doc.querySelector("#overleaf-unchecked");
    const pending = doc.querySelector("#overleaf-unreviewed");
    const download = doc.querySelector("#overleaf-download-package");
    const open = doc.querySelector("#overleaf-open-update");
    const steps = [...panel.querySelectorAll("[data-overleaf-step]")];
    let checked = false, downloaded = false, opened = false;

    function paint() {
      const project = get();
      const ready = checked || skip.checked;
      button.disabled = !project;
      warning.hidden = !skip.checked || checked;
      pending.hidden = !pendingReview();
      download.disabled = !ready;
      const canOpen = downloaded && project && doc.defaultView.navigator.onLine;
      if (canOpen) open.href = project.url;
      else open.removeAttribute("href");
      open.setAttribute("aria-disabled", String(!canOpen));
      [checked ? "Comprobado" : skip.checked ? "Omitido" : "Pendiente",
        downloaded ? "Descargado" : "Pendiente", opened ? "Abierto" : "Pendiente"]
        .forEach((status, index) => { steps[index].textContent = status; });
    }

    function reset() {
      checked = downloaded = opened = skip.checked = false;
      paint();
    }

    button.addEventListener("click", () => {
      if (panel.open) return;
      reset();
      panel.showModal();
    });
    panel.querySelector("[data-close]").addEventListener("click", () => panel.close());
    skip.addEventListener("change", paint);
    download.addEventListener("click", () => {
      if (!get() || (!checked && !skip.checked)) return;
      const bundle = prepare(() => { panel.close(); revealTitle(); });
      if (!bundle) return;
      for (const file of bundle.files) T.downloadFile(file.text, file.name, file.type + ";charset=utf-8");
      sent(bundle);
      downloaded = true;
      paint();
      announce("Descarga del paquete de Overleaf iniciada.");
    });
    open.addEventListener("click", () => {
      if (!open.hasAttribute("href")) return;
      opened = true;
      paint();
    });
    return { paint, reset, checked() { checked = true; paint(); } };
  }

  Object.assign(T, { overleafPackage, saveOverleafReceipt, readOverleafReceipt, readOverleafFiles, inspectOverleaf, overleafReview, bindOverleafReview, bindOverleafUpdate, bindOverleafIntake });
})(globalThis.TexNotes);

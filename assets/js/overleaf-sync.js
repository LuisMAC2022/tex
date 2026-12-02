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

  const intakeLabels = {
    unknown: "Este proyecto no se creó desde la aplicación",
    other: "Este proyecto pertenece a otro documento",
    current: "Al día",
    continue: "Continuar desde Overleaf",
    local: "La copia local tiene cambios",
    conflict: "Hay cambios en los dos lados",
  };

  function bindOverleafIntake(doc, { state, versions, importProject, announce, onCheck }) {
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
        if (check && result.kind !== "other" && (result.project || result.baselineTex !== undefined) && result.tex !== null) onCheck(result);
      } catch (error) {
        if (generation !== read) return;
        status.textContent = error.message || "No se pudo leer el paquete de Overleaf.";
        announce(status.textContent);
      }
    });
  }

  function bindOverleafUpdate(doc, { get, prepare, revealTitle, sent, announce }) {
    const button = doc.querySelector("#update-overleaf");
    const panel = doc.querySelector("#overleaf-update");
    const skip = doc.querySelector("#overleaf-skip-check");
    const warning = doc.querySelector("#overleaf-unchecked");
    const download = doc.querySelector("#overleaf-download-package");
    const open = doc.querySelector("#overleaf-open-update");
    const steps = [...panel.querySelectorAll("[data-overleaf-step]")];
    let checked = false, downloaded = false, opened = false;

    function paint() {
      const project = get();
      const ready = checked || skip.checked;
      button.disabled = !project;
      warning.hidden = !skip.checked || checked;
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

  Object.assign(T, { overleafPackage, saveOverleafReceipt, readOverleafReceipt, readOverleafFiles, inspectOverleaf, bindOverleafUpdate, bindOverleafIntake });
})(globalThis.TexNotes);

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
    return { paint, reset };
  }

  Object.assign(T, { overleafPackage, saveOverleafReceipt, bindOverleafUpdate });
})(globalThis.TexNotes);

(function (T) {
  "use strict";

  function selectOverleafEngine() {
    return { engine: "pdflatex", warning: "" };
  }

  function overleafDataUri({ text, type }) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 8192) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    }
    return `data:${type};base64,${btoa(binary)}`;
  }

  function openInOverleaf({ files, envio }, engine = "pdflatex") {
    const form = document.createElement("form");
    form.hidden = true;
    form.method = "POST";
    form.action = "https://www.overleaf.com/docs";
    form.target = "_blank";
    form.rel = "noopener";
    const fields = files.flatMap(file => [["snip_uri[]", overleafDataUri(file)], ["snip_name[]", file.name]]);
    fields.push(["main_document", envio.archivo], ["engine", engine]);
    for (const [name, value] of fields) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    document.body.append(form);
    try { form.submit(); } finally { form.remove(); }
  }

  function bindOverleaf(button, prepare, announce, updateLinkedProject, sent) {
    const win = button.ownerDocument.defaultView;
    function syncOnline() {
      const online = win.navigator.onLine;
      button.disabled = !online;
      button.title = button.disabled ? "El navegador indica que no hay conexión a Internet." : "";
      updateLinkedProject?.(online, button.title);
    }
    win.addEventListener("online", syncOnline);
    win.addEventListener("offline", syncOnline);
    syncOnline();
    button.addEventListener("click", () => {
      if (button.disabled) return;
      const bundle = prepare();
      if (!bundle) return;
      const { engine, warning } = selectOverleafEngine();
      if (warning) announce(warning);
      try { openInOverleaf(bundle, engine); }
      catch { announce("No se pudo abrir Overleaf."); return; }
      sent?.(bundle);
      announce("Envío a Overleaf iniciado.");
    });
    return syncOnline;
  }

  function bindOverleafExports(doc, { prepare, source, revealTitle, saveVersion, announce, state, versions, importProject, goToBlock, panels, copy }) {
    const button = doc.querySelector("#open-overleaf");
    const url = doc.querySelector("#overleaf-url");
    const file = doc.querySelector("#overleaf-file");
    const error = doc.querySelector("#overleaf-url-error");
    const linked = doc.querySelector("#linked-overleaf");
    const get = () => T.normalizeOverleaf({ url: url.value, file: file.value });

    function preparePackage(onMissing = revealTitle) {
      const snapshot = prepare();
      if (snapshot) return { ...T.overleafPackage(snapshot, source()), snapshot };
      onMissing();
      return null;
    }
    const sent = bundle => saveVersion(bundle.snapshot, bundle.envio);
    const review = T.bindOverleafReview(doc, doc.querySelector("#overleaf-intake"), {
      state, goToBlock, copy, announce, changed: () => update.paint(),
      goToMacros() {
        doc.querySelector("#document-macros").open = true;
        panels().focusTarget(doc.querySelector("#macro-name"));
      },
    });
    const update = T.bindOverleafUpdate(doc, { get, prepare: preparePackage, revealTitle, sent, announce, pendingReview: review.pending });
    T.bindOverleafIntake(doc, { state, versions, importProject, announce, review, onCheck: update.checked });

    const syncOnline = bindOverleaf(button, preparePackage, announce, (online, offlineMessage) => {
      const project = get();
      const enabled = online && Boolean(project);
      if (enabled) linked.href = project.url;
      else linked.removeAttribute("href");
      linked.setAttribute("aria-disabled", String(!enabled));
      linked.title = offlineMessage;
      const invalid = Boolean(url.value && !project);
      if (invalid) url.setAttribute("aria-invalid", "true");
      else url.removeAttribute("aria-invalid");
      error.hidden = !invalid;
      update.paint();
    }, sent);

    url.addEventListener("input", () => { review.clear(); update.reset(); syncOnline(); });
    function load(project) {
      url.value = project?.url || "";
      file.value = project?.file || "";
      review.clear();
      update.reset();
      syncOnline();
    }

    doc.querySelector("#download-safe").addEventListener("click", () => {
      const problem = T.graphicExportProblem(state(), true);
      if (problem) { announce(problem); return; }
      const snapshot = prepare();
      if (!snapshot) return;
      T.downloadTex(T.generateLatex(snapshot, { safe: true }), snapshot.metadata.title + " - modo seguro");
      announce("Descarga del archivo .tex en modo seguro iniciada.");
    });
    doc.querySelector("#download-tex").addEventListener("click", () => {
      const snapshot = prepare();
      if (!snapshot) return;
      const title = snapshot.overleaf?.file ? snapshot.overleaf.file.slice(0, -4) : snapshot.metadata.title;
      T.downloadTex(source(), title);
      saveVersion(snapshot);
      announce("Descarga del archivo .tex iniciada.");
    });
    return { get, load };
  }

  Object.assign(T, { openInOverleaf, selectOverleafEngine, bindOverleaf, bindOverleafExports });
})(globalThis.TexNotes);

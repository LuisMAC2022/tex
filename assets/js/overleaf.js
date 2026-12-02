(function (T) {
  "use strict";

  function selectOverleafEngine() {
    return { engine: "pdflatex", warning: "" };
  }

  function openInOverleaf(texSource, engine = "pdflatex") {
    const form = document.createElement("form");
    form.hidden = true;
    form.method = "POST";
    form.action = "https://www.overleaf.com/docs";
    form.target = "_blank";
    form.rel = "noopener";
    for (const [name, value] of [["encoded_snip", encodeURIComponent(texSource)], ["engine", engine]]) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    document.body.append(form);
    try { form.submit(); } finally { form.remove(); }
  }

  function bindOverleaf(button, prepare, announce, updateLinkedProject) {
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
      const snapshot = prepare();
      if (!snapshot) return;
      const { engine, warning } = selectOverleafEngine();
      if (warning) announce(warning);
      openInOverleaf(snapshot.source, engine);
    });
    return syncOnline;
  }

  function bindOverleafExports(doc, { prepare, source, revealTitle, saveVersion, announce }) {
    const button = doc.querySelector("#open-overleaf");
    const url = doc.querySelector("#overleaf-url");
    const file = doc.querySelector("#overleaf-file");
    const error = doc.querySelector("#overleaf-url-error");
    const linked = doc.querySelector("#linked-overleaf");
    const get = () => T.normalizeOverleaf({ url: url.value, file: file.value });

    const syncOnline = bindOverleaf(button, () => {
      if (prepare()) return { source: source() };
      revealTitle();
      return null;
    }, announce, (online, offlineMessage) => {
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
    });

    url.addEventListener("input", syncOnline);
    function load(project) {
      url.value = project?.url || "";
      file.value = project?.file || "";
      syncOnline();
    }

    doc.querySelector("#download-safe").addEventListener("click", () => {
      const snapshot = prepare();
      if (snapshot) T.downloadTex(T.generateLatex(snapshot, { safe: true }), snapshot.metadata.title + " - modo seguro");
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

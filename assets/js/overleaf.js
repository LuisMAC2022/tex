(function (T) {
  "use strict";

  function selectOverleafEngine(packages = []) {
    const engines = new Set(packages.map(pkg => T.packageRegistry.get(pkg.name)?.engine).filter(Boolean));
    if (engines.size > 1) return { engine: "xelatex", warning: "Los paquetes solicitan motores distintos. Se usará XeLaTeX." };
    return { engine: engines.values().next().value || "pdflatex", warning: "" };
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

  function bindOverleaf(button, prepare, announce) {
    const win = button.ownerDocument.defaultView;
    function syncOnline() {
      button.disabled = !win.navigator.onLine;
      button.title = button.disabled ? "El navegador indica que no hay conexión a Internet." : "";
    }
    win.addEventListener("online", syncOnline);
    win.addEventListener("offline", syncOnline);
    syncOnline();
    button.addEventListener("click", () => {
      if (button.disabled) return;
      const snapshot = prepare();
      if (!snapshot) return;
      const { engine, warning } = selectOverleafEngine(snapshot.packages);
      if (warning) announce(warning);
      openInOverleaf(snapshot.source, engine);
    });
  }

  Object.assign(T, { openInOverleaf, selectOverleafEngine, bindOverleaf });
})(globalThis.TexNotes);

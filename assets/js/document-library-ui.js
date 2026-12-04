(function (T) {
  "use strict";
  T.bindDocumentLibrary = function (doc, { library, snapshot, pending, open, blank, announce }) {
    const $ = selector => doc.querySelector(selector);
    const dialog = $("#document-library-dialog"), trigger = $("#open-document-library");
    const list = $("#document-library-list"), message = $("#document-library-status");
    const add = $("#new-library-document");
    function paint() {
      const current = library.current();
      const rows = library.list().sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
      list.replaceChildren();
      for (const row of rows) {
        const li = doc.createElement("li"), button = doc.createElement("button");
        button.type = "button";
        button.className = "secondary";
        button.textContent = library.name(row);
        li.append(button);
        if (!library.canOpen(row)) {
          button.disabled = true;
          li.append(" · Versión no editable");
        } else if (row.documentId === current.documentId) {
          button.setAttribute("aria-current", "true");
          li.append(" · Abierto");
          button.addEventListener("click", () => dialog.close());
        } else button.addEventListener("click", () => change(row));
        list.append(li);
      }
    }
    function showError(error) {
      message.textContent = error?.message || "No se pudo guardar en este navegador.";
    }
    function change(row, create = false) {
      try {
        const next = library.switchTo(snapshot(), row, create);
        dialog.close();
        open(next);
        announce(create ? "Documento nuevo." : "Documento abierto.");
      } catch (e) { showError(e); }
    }
    trigger.addEventListener("click", () => {
      message.textContent = "";
      list.replaceChildren();
      add.disabled = true;
      dialog.showModal();
      try {
        if (!library.active()) {
          const before = snapshot(), next = library.activate(before, pending());
          if (next.documentId !== before.documentId || pending()) open(next, false);
        }
        paint();
        add.disabled = false;
      } catch (e) { showError(e); }
    });
    add.addEventListener("click", () => change(blank(), true));
    $("#close-document-library").addEventListener("click", () => dialog.close());
    if (library.active()) {
      try {
        const row = library.current();
        if (!library.canOpen(row)) {
          $("#document-form").inert = true;
          announce("El documento guardado no es editable en esta versión. Abre otro desde Mis documentos.");
        } else open(row, false);
      } catch (error) { showError(error); }
    }
  };
})(globalThis.TexNotes);

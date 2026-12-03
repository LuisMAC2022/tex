/** Paleta de exportación y atajos globales; cada acción activa el botón real. */
(function (T) {
  "use strict";
  T.bindExportPalette = function (doc) {
    const dialog = doc.querySelector("#export-palette");
    const trigger = doc.querySelector("#open-export-palette");
    const query = doc.querySelector("#export-command-query");
    const empty = doc.querySelector("#export-command-empty");
    const isMac = T.isMacPlatform(doc.defaultView.navigator);
    const shortcuts = T.SHORTCUTS.filter(s => s.scope === "document");
    const buttons = new Map(Array.from(dialog.querySelectorAll("[data-export-action]"), b => [b.dataset.exportAction, b]));
    const fold = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

    for (const shortcut of shortcuts) {
      const button = buttons.get(shortcut.id);
      const hint = doc.createElement("kbd");
      hint.className = "shortcut-hint";
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = T.shortcutLabel(shortcut, isMac);
      button.setAttribute("aria-keyshortcuts", T.ariaKeyshortcuts(shortcut, isMac));
      button.append(hint);
      if (shortcut.id !== "packages.open") T.registerActionHandlers({ [shortcut.id]: () => button.click() });
    }

    function filter() {
      const words = fold(query.value).trim().split(/\s+/);
      for (const shortcut of shortcuts) {
        const button = buttons.get(shortcut.id);
        const text = fold(button.firstElementChild.textContent + " " + shortcut.label + " " + T.shortcutLabel(shortcut, isMac));
        button.hidden = !words.every(word => text.includes(word));
      }
      empty.hidden = Array.from(buttons.values()).some(b => !b.hidden);
    }

    trigger.addEventListener("click", () => {
      query.value = "";
      filter();
      trigger.focus({ preventScroll: true });
      dialog.showModal();
      if (doc.defaultView.matchMedia("(pointer: fine)").matches) query.focus();
    });
    doc.querySelector("#close-export-palette").addEventListener("click", () => dialog.close());
    query.addEventListener("input", filter);
    // Cerrar antes del manejador real: debe poder enfocar un campo u otro diálogo,
    // y ejecutar la descarga, la copia o la apertura aún con activación de usuario.
    dialog.addEventListener("click", event => {
      if (event.target.closest("[data-export-action]")) dialog.close();
    }, true);

    dialog.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.isComposing || !T.unmodified(event)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        dialog.close();
        return;
      }
      const results = Array.from(buttons.values()).filter(b => !b.hidden && !b.matches(":disabled"));
      const current = results.indexOf(event.target);
      if (event.target !== query && current < 0) return;
      if (event.key === "Enter" && event.target === query) {
        event.preventDefault();
        if (!event.repeat) results[0]?.click();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const items = [query, ...results];
        const step = event.key === "ArrowDown" ? 1 : -1;
        items[(current + 1 + step + items.length) % items.length].focus();
      }
    });

    doc.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.repeat || event.target.closest?.(".symbol-board, .radial-layer")) return;
      const shortcut = T.matchShortcut(event, "document", isMac);
      if (!shortcut || doc.querySelector("dialog:modal")) return;
      const button = buttons.get(shortcut.id);
      if (button.matches(":disabled")) return;
      event.preventDefault();
      if (shortcut.id === "packages.open") button.click();
      else T.runAction(shortcut.id, {}, { source: "global" });
      // Los manejadores anuncian su resultado real, incluso errores y tareas asíncronas.
    });
  };
})(globalThis.TexNotes);

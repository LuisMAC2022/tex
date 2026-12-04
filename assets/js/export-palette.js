/** Paleta de exportación y atajos globales; cada acción activa el botón real. */
(function (T) {
  "use strict";
  T.bindExportPalette = function (doc) {
    const dialog = doc.querySelector("#export-palette");
    const win = doc.defaultView;
    const triggers = Array.from(doc.querySelectorAll('[aria-controls="export-palette"]'));
    let opener;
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

    function place() {
      if (!dialog.open) return;
      const anchor = (opener.getClientRects().length ? opener : triggers.find(b => b.getClientRects().length))?.getBoundingClientRect();
      if (!anchor) return;
      const gutter = 8, gap = 6, width = dialog.offsetWidth;
      const height = win.visualViewport?.height ?? win.innerHeight;
      const below = height - anchor.bottom - gutter;
      const top = below < dialog.scrollHeight + gap && anchor.top > below
        ? Math.max(gutter, anchor.top - gap - dialog.scrollHeight)
        : Math.max(gutter, anchor.bottom + gap);
      const left = Math.max(gutter, Math.min(anchor.right - width, win.innerWidth - width - gutter));
      dialog.style.setProperty("--export-top", top + "px");
      dialog.style.setProperty("--export-left", left + "px");
    }

    for (const trigger of triggers) trigger.addEventListener("click", () => {
      opener = trigger;
      query.value = "";
      filter();
      trigger.focus({ preventScroll: true });
      dialog.showModal();
      trigger.setAttribute("aria-expanded", "true");
      place();
      if (win.matchMedia("(pointer: fine)").matches) query.focus({ preventScroll: true });
    });
    dialog.addEventListener("close", () => {
      if (!dialog.open) for (const trigger of triggers) trigger.setAttribute("aria-expanded", "false");
    });
    win.addEventListener("resize", place);
    win.visualViewport?.addEventListener("resize", place);
    doc.querySelector("#close-export-palette").addEventListener("click", () => dialog.close());
    query.addEventListener("input", filter);
    // Cerrar antes del manejador real: debe poder enfocar un campo u otro diálogo,
    // y ejecutar la descarga, la copia o la apertura aún con activación de usuario.
    dialog.addEventListener("click", event => {
      if (event.target.closest("[data-export-action]")) {
        dialog.close();
      } else if (event.target === dialog) {
        const { left, right, top, bottom } = dialog.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
      }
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

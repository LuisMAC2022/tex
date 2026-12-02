(function (T) {
  "use strict";
  function renderShortcutPanel(document) {
    const $ = selector => document.querySelector(selector);
    const isMac = T.isMacPlatform(document.defaultView.navigator);
    const commitShortcut = T.SHORTCUTS.find(s => s.id === "block.commit");
    $("#commit-key-label").textContent = T.shortcutLabel(commitShortcut, isMac);
    $("#add-block").setAttribute("aria-keyshortcuts", T.ariaKeyshortcuts(commitShortcut, isMac));
    const items = T.SHORTCUTS.map((shortcut) => {
      const item = document.createElement("li");
      const keys = document.createElement("kbd");
      keys.textContent = T.shortcutLabel(shortcut, isMac);
      item.append(keys, ` · ${shortcut.label}`);
      return item;
    });
    $("#keyboard-shortcuts").replaceChildren(...items);
  }
  T.renderShortcutPanel = renderShortcutPanel;
  T.createActionBindings = function (doc, d) {
    const $ = selector => doc.querySelector(selector);
    function cardAction(id, args) {
      const path = args.path || d.editorTarget().editing;
      const card = Array.from($("#block-list").querySelectorAll("article")).find(a => a.dataset.path === T.pathToKey(path));
      const button = args.button || card?.querySelector('[data-action="' + id + '"]') || card?.querySelector('[data-action="context"]');
      if (button) return d.handleBlockAction(id, path, button, args.keyboard);
    }
    function textHistory(command, message) {
      if (doc.execCommand(command)) d.announce(message);
    }
    function openMenu(args, source = "editor") {
      const button = args.button || $(source === "global" ? "#global-menu" : "#content-menu");
      d.radial.openAtButton(button, args.target || { source, button }, args.keyboard);
    }
    function deleteImage() {
      const path = d.editorTarget().editing, block = d.getBlock(path);
      if (T.blockType(block?.type)?.kind !== "image") return d.announce("Guarda la imagen antes de eliminarla de la estructura.");
      if (!block.children.length && !doc.defaultView.confirm("¿Eliminar " + d.describeBlock(block, path) + "?")) return;
      return cardAction("delete", { path });
    }
    const handlers = Object.fromEntries(T.actionsFor("card").map(a => [a.id, args => cardAction(a.id.slice(6), args)]));
    for (const action of T.actionsFor("table")) handlers[action.id] = () => d.tableAction(action.id.slice(6));
    return Object.assign(handlers, {
      "block.move": args => d.openMove(args.path || d.editorTarget().editing),
      "block.template": args => d.saveBlockTemplate(args.path || d.editorTarget().editing),
      "block.pasteInside": args => d.pasteBlock(args.path || d.editorTarget().editing),
      "radial.menu": args => openMenu(args),
      "radial.shiftMenu": args => openMenu(args),
      "radial.global": args => openMenu(args, "global"),
      "block.commit": args => { d.closeAssistMenu(); if (args.keepFieldFocus) d.closeSymbolSheet(); d.commitBlock(args.keepFieldFocus); },
      "write.previous": () => d.thumbStep(-1),
      "write.next": () => d.thumbStep(1),
      "write.scope": d.toggleScope,
      "write.symbols": args => d.toggleSymbols(args.keyboard),
      "write.list": () => T.blockType($("#block-type").value)?.kind === "list" ? d.shiftListSelection(1) : d.putSnippet("\\begin{itemize}\n\\item #1\n\\end{itemize}#0"),
      "truth.open": () => d.openTruth(),
      "reference.open": ({ value }) => d.openReferencePicker(value),
      "write.title": d.blockForm.showTitle,
      "edit.undo": () => textHistory("undo", "Cambio de texto deshecho."),
      "edit.redo": () => textHistory("redo", "Cambio de texto rehecho."),
      "structure.undo": () => d.travelStructure("undo"),
      "structure.redo": () => d.travelStructure("redo"),
      "image.width": ({ value = 80 }) => { const field = $("#image-width"); field.value = value; field.dispatchEvent(new Event("input", { bubbles: true })); },
      "image.align": ({ value = "center" }) => Array.from(doc.getElementsByName("imageAlign")).find(n => n.value === value)?.click(),
      "image.file": () => $("#image-file").click(),
      "image.delete": deleteImage,
      "block.type": ({ value }, origin) => { if (!value) return d.blockForm.pickType(); if (origin.source === "global") d.resetBlockEditor(); d.selectBlockType(value); d.focusBlockContent(); d.announce("Tipo: " + T.blockLabel(value)); },
      "block.typePicker": d.blockForm.pickType,
      "navigation.go": ({ value = "content" }) => d.goTo(value),
      "packages.open": args => d.openPackages(args.button),
      "navigation.preferences": () => d.goTo("preferences"),
      "list.indent": () => d.shiftListSelection(1),
      "list.outdent": () => d.shiftListSelection(-1),
      "symbols.open": ({ value }) => { d.openSymbolSearch($("#block-content")); if (value) d.selectSymbolCategory(value); },
      "symbols.toggle": ({ field = doc.activeElement }) => {
        d.closeAssistMenu();
        if (field.closest(".symbol-board")) d.returnToSymbolOrigin(); else d.openSymbolSearch(field);
      },
      "symbols.escape": ({ field = doc.activeElement }) => {
        if (field.id === "symbol-search" && field.value) { field.value = ""; d.updateSymbolSearch(); }
        else d.returnToSymbolOrigin();
      },
      "symbols.firstResult": () => d.focusSymbolAt(0),
      "symbols.search": () => $("#symbol-search").focus(),
      "symbols.previousGroup": ({ index = 0 }) => d.changeSymbolGroup(-1, index),
      "symbols.nextGroup": ({ index = 0 }) => d.changeSymbolGroup(1, index),
    });
  };
})(globalThis.TexNotes);

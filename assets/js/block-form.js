(function (T) {
  "use strict";
  T.createBlockForm = function (doc, deps) {
    const $ = selector => doc.querySelector(selector);
    const { getBlock, describeBlock, describeLocation, updateTrayControls, blockFieldHooks, renderEditorPreview, cancelTemplateForStructuralChange } = deps;
    const { keyToPath, pathToKey } = T;
    const mobile = doc.defaultView.matchMedia("(pointer: coarse)");
    const desktop = T.desktopCardsMedia(doc);
    const type = $("#block-type"), title = $("#block-title"), typeChip = $("#type-chip"), titleChip = $("#title-chip");
    const nativeType = $("#native-type-field"), nativeTitle = $("#native-title-field");
    let titleExpanded = false, nativePicker = false;
    function refresh() {
      const label = T.blockLabel(type.value), image = T.blockType(type.value)?.kind === "image";
      typeChip.textContent = "¶ " + label + " ▾";
      typeChip.setAttribute("aria-label", "Tipo de bloque: " + label);
      titleChip.textContent = image ? "＋ Pie" : "＋ Título";
      titleChip.setAttribute("aria-label", image ? "Añadir pie" : "Añadir título");
      nativeTitle.hidden = mobile.matches && !title.value && !titleExpanded;
      titleChip.hidden = !nativeTitle.hidden;
      const clipped = mobile.matches && !nativePicker;
      nativeType.classList.toggle("native-clipped", clipped);
      if (clipped) { type.tabIndex = -1; type.setAttribute("aria-hidden", "true"); }
      else { type.removeAttribute("tabindex"); type.removeAttribute("aria-hidden"); }
    }
    function showTitle() { deps.reveal(title); titleExpanded = true; refresh(); title.focus(); }
    function focusType(editing = false) {
      let field = mobile.matches ? typeChip : type;
      if (mobile.matches && editing) field = $(T.blockType(type.value)?.kind === "image" ? "#image-path" : "#block-content");
      deps.reveal(field);
      if (desktop.matches) T.focusWithinDesktopPanel(field, field.closest(".block-editor"));
      else field.focus();
    }
    function pickType() {
      if (mobile.matches && typeof type.showPicker === "function") {
        try { type.showPicker(); return; } catch { /* Se ofrece el control nativo visible. */ }
      }
      nativePicker = mobile.matches; refresh(); type.focus();
    }
    const events = new AbortController(), options = { signal: events.signal };
    titleChip.addEventListener("click", showTitle, options);
    title.addEventListener("blur", () => { titleExpanded = Boolean(title.value); refresh(); }, options);
    type.addEventListener("change", () => { nativePicker = false; refresh(); }, options);
    type.addEventListener("blur", () => { nativePicker = false; refresh(); }, options);
    mobile.addEventListener("change", refresh, options);
    refresh();
    function editorTarget() {
      return { editing: keyToPath($("#editing-path").value), parent: keyToPath($("#parent-path").value) };
    }
    function setEditorTarget({ editing = [], parent = [] } = {}) {
      refresh();
      const editingBlock = editing.length ? getBlock(editing) : null;
      // Una ruta que ya no resuelve se descarta: el formulario nunca queda
      // apuntando a un nodo inexistente tras un borrado o un movimiento.
      const parentPath = !editingBlock && parent.length && getBlock(parent) ? parent : [];
      $("#editing-path").value = editingBlock ? pathToKey(editing) : "";
      $("#parent-path").value = pathToKey(parentPath);
      const commit = $("#thumb-add"), label = editingBlock ? "Guardar" : "Añadir";
      commit.lastElementChild.textContent = label;
      commit.firstElementChild.textContent = editingBlock ? "✓" : "＋";
      commit.setAttribute("aria-label", label);
      if (editingBlock) {
        $("#return-card").hidden = true;
        const subject = describeBlock(editingBlock, editing);
        $("#block-form-heading").textContent = `Editar bloque ${subject}`;
        $("#block-target").textContent = `Editas ${subject}. Sus bloques anidados se conservan.`;
        $("#add-block-label").textContent = "Guardar cambios";
        $("#cancel-edit").textContent = "Cancelar edición";
        $("#cancel-edit").hidden = false;
        updateTrayControls();
        return;
      }
      $("#block-form-heading").textContent = "Nuevo bloque";
      $("#block-target").textContent = `El bloque se añadirá ${describeLocation(parentPath)}.`;
      $("#add-block-label").textContent = "Añadir bloque";
      $("#cancel-edit").textContent = "Añadir en la raíz";
      $("#cancel-edit").hidden = !parentPath.length;
      updateTrayControls();
    }
    // La ruta puede cambiar. Los campos y su historial nativo se quedan en el DOM.
    function followEdit() {
      const id = getBlock(editorTarget().editing)?.id;
      if (!id) return null;
      const field = deps.lastField();
      return function (blocks) {
        const editing = T.pathOfId(blocks, id);
        if (!editing) {
          resetBlockEditor();
          deps.reveal($("#add-block"));
          const touchAdd = $("#thumb-add");
          (touchAdd.getClientRects().length && !touchAdd.inert ? touchAdd : $("#add-block")).focus();
          return " Se canceló la edición porque el bloque ya no existe.";
        }
        setEditorTarget({ editing });
        deps.reveal(field);
        if (field.getClientRects().length && !field.disabled) field.focus();
        else focusType(true);
        return "";
      };
    }

    function clearBlockFields() {
      $("#block-title").value = ""; $("#block-content").value = "";
      titleExpanded = false; refresh();
      for (const hook of blockFieldHooks) hook.clear?.();
      $("#block-error").textContent = ""; $("#block-content").removeAttribute("aria-invalid");
      renderEditorPreview();
    }
    function resetBlockEditor() { clearBlockFields(); setEditorTarget({}); }

    /* @decision DEC-018 ancla:a8b1aa78 tramo:4
     * Asignar el selector no emite change. El evento explícito sincroniza imagen,
     * herramientas de listas y vista previa cuando el tipo viene del menú /.
     */
    function selectBlockType(typeId) {
      $("#block-type").value = typeId;
      $("#block-type").dispatchEvent(new Event("change", { bubbles: true }));
    }

    function loadBlockEditor(block, path) {
      cancelTemplateForStructuralChange();
      $("#block-type").value = block.type; $("#block-title").value = block.title; $("#block-content").value = block.content;
      titleExpanded = Boolean(block.title); refresh();
      for (const hook of blockFieldHooks) hook.fill?.(block);
      $("#block-error").textContent = ""; $("#block-content").removeAttribute("aria-invalid");
      setEditorTarget({ editing: path }); renderEditorPreview();
    }
    function sessionDraft() {
      const selected = type.value, target = editorTarget();
      return Object.assign({ type: selected, title: title.value, content: $("#block-content").value,
        label: $("#block-label").value, editingPath: target.editing, parentPath: target.parent,
        image: blockFieldHooks.find(hook => hook.appliesTo?.("image"))?.read("image"),
      }, ...blockFieldHooks.map(hook => hook.session?.(selected)));
    }
    function restoreFields(editor) {
      type.value = T.blockType(editor.type) ? editor.type : "text";
      title.value = typeof editor.title === "string" ? editor.title : "";
      $("#block-content").value = typeof editor.content === "string" ? editor.content : "";
      for (const hook of blockFieldHooks) hook.fill?.({ ...(editor.image || {}), table: editor.table?.table,
        cell: editor.table, graphic: editor.graphic, label: editor.label, type: type.value });
      const editing = Array.isArray(editor.editingPath) ? editor.editingPath : [];
      const parent = Array.isArray(editor.parentPath) ? editor.parentPath : [];
      return { editing, parent: T.acceptsChildren(getBlock(parent)?.type) ? parent : [] };
    }
    return { restoreFields, followEdit, sessionDraft, refresh, dispose: () => events.abort(), focusType, showTitle, pickType, loadBlockEditor, editorTarget, setEditorTarget, clearBlockFields, resetBlockEditor, selectBlockType };
  };
})(globalThis.TexNotes);

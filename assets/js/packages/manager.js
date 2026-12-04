/** Diálogo de paquetes y control de su configuración portátil. */
(function (T) {
  "use strict";
  const key = "tex-notes:packages:v1";
  T.registerConfigPart({ key: "packages", version: 1, defaults: T.packagePreferences, validate: T.validatePackagePreferences });

  function describeStyles(files) {
    const descriptions = new Map();
    for (const file of files) {
      const { warnings } = T.scanStyFile(file.content);
      const detail = file.name + (warnings.length ? " · " + warnings.join(", ") : "");
      descriptions.set(detail, detail);
    }
    return descriptions.size ? ["Compila archivos .sty solo si confías en su origen.", ...descriptions.values()] : [];
  }

  function createPackageManager(doc, deps) {
    const $ = selector => doc.querySelector(selector);
    const dialog = $("#package-dialog"), query = $("#package-query"), results = $("#package-results");
    const detail = $("#package-detail"), message = $("#package-message"), add = $("#package-custom");
    const fileInput = $("#package-file"), win = doc.defaultView;
    let preferences = deps.readWritingStorage(key, T.packagePreferences());
    if (T.validatePackagePreferences(preferences).length) preferences = T.packagePreferences();
    let selection = "", cursor = -1, matches = [], invoker;
    const make = (tag, text) => Object.assign(doc.createElement(tag), { textContent: text });
    function button(text, action) {
      const control = Object.assign(make("button", text), { type: "button", className: "secondary" });
      control.addEventListener("click", action);
      return control;
    }
    function apply(value) {
      preferences = value;
      deps.writeWritingStorage(key, value);
    }
    function commit(next) {
      const checked = T.readPackages(next);
      const totalBytes = checked.state.files.reduce((total, file) => total + file.bytes, 0);
      message.textContent = [...checked.errors, ...checked.warnings,
        ...(totalBytes >= 200 * 1024 ? ["Los .sty ocupan " + Math.ceil(totalBytes / 1024) + " KiB de la cuota del navegador."] : []),
      ].join(" ");
      if (checked.errors.length) return false;
      const active = new Set(checked.state.declared.filter(entry => entry.enabled).map(entry => entry.id));
      const conflict = deps.document().macros.find(macro => active.has(T.packageForCommand(macro.name)));
      if (conflict) {
        message.textContent = "El paquete ya define la macro " + conflict.name + ". Cambia el nombre de la macro antes de activarlo.";
        return false;
      }
      deps.write(checked.state);
      return true;
    }
    function saveEntry(entry, file) {
      const current = deps.read();
      const declared = current.declared.some(pkg => pkg.id === entry.id)
        ? current.declared.map(pkg => pkg.id === entry.id ? entry : pkg) : [...current.declared, entry];
      const files = file ? [...current.files.filter(item => item.id !== file.id), file] : current.files;
      if (!commit({ ...current, declared, files })) return false;
      selection = entry.id;
      return true;
    }
    function toggle(id, enabled) {
      const current = deps.read().declared.find(entry => entry.id === id);
      return saveEntry({ ...(current || { id, options: [], source: T.nativePackage(id) ? "native" : "ctan" }), enabled });
    }
    function select(id) {
      selection = id;
      cursor = -1;
      query.removeAttribute("aria-activedescendant");
      renderDetail();
    }
    function optionControl(label, name, checked, change, disabled = false) {
      const wrap = make("label", "");
      wrap.className = "package-option";
      const input = Object.assign(doc.createElement("input"), { type: "checkbox", checked, disabled, name });
      input.addEventListener("change", () => change(input.checked));
      wrap.append(input, doc.createTextNode(label));
      return wrap;
    }
    function renderDetail() {
      const focus = detail.contains(doc.activeElement) ? doc.activeElement.name : "";
      detail.replaceChildren();
      if (!selection) return;
      const id = selection, state = deps.read(), pkg = T.nativePackage(id);
      const entry = state.declared.find(item => item.id === id);
      const file = state.files.find(item => item.id === entry?.file) ||
        preferences.library.find(item => item.id === id);
      detail.append(make("h3", id));
      if (!pkg && !entry && !file && Object.hasOwn(T.TEXLIVE_PACKAGES, id)) {
        detail.append(make("p", "Distribución TeX Live " + T.TEXLIVE_CATALOG.texlive + " · " + T.TEXLIVE_PACKAGES[id]));
      }
      if (pkg?.label) detail.append(make("p", pkg.label));
      if (pkg?.help) detail.append(make("p", pkg.help));
      if (pkg?.tier === "core") {
        const control = optionControl("Siempre incluido", "active", true, () => {}, true);
        control.firstChild.setAttribute("role", "switch");
        detail.append(control);
      } else if (pkg?.tier === "conditional") {
        detail.append(make("p", "La aplicación lo carga cuando el documento lo necesita."));
        if (id === "hyperref") {
          detail.append(optionControl("Mostrar enlaces en color", "colorlinks", state.native.hyperref?.replace[0] === "colorlinks", enabled => {
            const native = enabled ? { hyperref: { replace: ["colorlinks"] } } : {};
            commit({ ...state, native }); renderDetail();
          }));
        }
      } else {
        const toggleControl = optionControl("Activar " + id, "active", Boolean(entry?.enabled), enabled => {
          const changed = !entry && file ? addEmbedded(file) : toggle(id, enabled);
          if (changed) render();
          else toggleControl.firstChild.checked = Boolean(entry?.enabled);
        });
        toggleControl.firstChild.setAttribute("role", "switch");
        detail.append(toggleControl);
        if (pkg) for (const option of pkg.allowedOptions) {
          detail.append(optionControl(option, option, entry?.options.includes(option) || false, enabled => {
            const options = new Set(entry?.options || []);
            if (enabled) options.add(option);
            else options.delete(option);
            saveEntry({ id, source: "native", enabled: Boolean(entry?.enabled), options: [...options] });
            renderDetail();
          }));
        }
        if (file) {
          detail.append(make("p", file.name + " · " + T.scanStyFile(file.content).bytes + " bytes"));
          if (!preferences.library.some(item => item.id === file.id)) {
            detail.append(button("Guardar en mi biblioteca", event => {
              const next = { ...preferences, library: [...preferences.library, file] };
              const errors = T.validatePackagePreferences(next);
              if (errors.length) { message.textContent = errors.join(" "); return; }
              apply(next);
              message.textContent = file.name + " se guardó en la biblioteca.";
              event.currentTarget.disabled = true;
            }));
          }
        }
        if (entry && entry.source !== "native") {
          detail.append(button("Editar opciones", () => showCustom(entry)));
          detail.append(make("p", T.validatePackageEntry(entry).warnings.join(" ")));
        }
        if (entry) detail.append(button("Quitar del documento", () => {
          if (commit({ ...state, declared: state.declared.filter(item => item.id !== id),
            files: state.files.filter(item => item.id !== entry.file) })) { select(""); render(); query.focus(); }
        }));
        detail.append(optionControl("Favorito", "favorite", preferences.favorites.includes(id), enabled => {
          const favorites = preferences.favorites.filter(item => item !== id);
          apply({ ...preferences, favorites: enabled ? [...favorites, id] : favorites }); renderResults();
        }));
      }
      const documentState = deps.document();
      const line = T.planPackages(documentState, undefined, { hasLinks: T.hasDocumentLinks(documentState.blocks) })
        .packages.find(item => item.id === id);
      if (line) detail.append(make("code", T.packageLine(line)));
      if (focus) [...detail.querySelectorAll("input")].find(control => control.name === focus)?.focus();
    }
    function renderResults() {
      matches = T.searchPackages(query.value, { declared: deps.read().declared, ...preferences });
      cursor = -1;
      query.removeAttribute("aria-activedescendant");
      results.replaceChildren(...matches.map((item, index) => {
        const row = make("li", item.id + " · " + (item.label || item.distribution || item.group));
        row.id = "package-choice-" + index;
        row.dataset.index = index;
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", item.id === selection);
        return row;
      }));
      $("#package-no-results").hidden = matches.length > 0;
      query.setAttribute("aria-expanded", String(matches.length > 0));
      results.hidden = !matches.length;
    }
    function render() { renderResults(); renderDetail(); }
    function choose(index) {
      if (!matches[index]) return;
      select(matches[index].id);
      renderResults();
      detail.querySelector("input:not(:disabled), button")?.focus();
    }
    results.addEventListener("pointerdown", event => event.preventDefault());
    results.addEventListener("click", event => {
      const option = event.target.closest("[role=option]");
      if (option) choose(Number(option.dataset.index));
    });
    query.addEventListener("input", renderResults);
    query.addEventListener("keydown", event => {
      if (event.key === "Enter" && matches.length) { event.preventDefault(); choose(Math.max(cursor, 0)); }
      if (!matches.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      cursor = Math.min(matches.length - 1, Math.max(0, cursor + step));
      const row = results.children[cursor];
      query.setAttribute("aria-activedescendant", row.id);
      for (const option of results.children) option.setAttribute("aria-selected", String(option === row));
      row.scrollIntoView({ block: "nearest" });
    });

    const name = $("#package-name"), options = $("#package-options"), slot = $("#package-slot");
    let editing = null;
    function showCustom(entry = null) {
      editing = entry;
      name.value = entry?.id || (!T.nativePackage(selection) ? selection : "");
      name.readOnly = Boolean(entry);
      options.value = entry?.options.join("\n") || "";
      slot.value = entry?.slot || "beforeLinks";
      add.hidden = false;
      (editing ? options : name).focus();
    }
    $("#package-add").addEventListener("click", () => showCustom());
    $("#package-save").addEventListener("click", () => {
      const id = name.value.trim();
      if (!editing && deps.read().declared.some(pkg => pkg.id.toLowerCase() === id.toLowerCase())) {
        message.textContent = "El paquete ya está en el documento. Selecciónalo para cambiar sus opciones.";
        return;
      }
      const entry = { id, source: "ctan", enabled: true, ...editing,
        options: options.value.split("\n").map(option => option.trim()).filter(Boolean), slot: slot.value };
      if (saveEntry(entry)) { add.hidden = true; query.value = id; render(); query.focus(); }
    });
    $("#package-cancel").addEventListener("click", () => { add.hidden = true; $("#package-add").focus(); });
    $("#package-defaults").addEventListener("click", () => {
      const { declared, files } = deps.read();
      const ids = new Set(files.map(file => file.id));
      const next = { ...preferences, defaults: declared, library: [...preferences.library.filter(file => !ids.has(file.id)), ...files] };
      const errors = T.validatePackagePreferences(next);
      if (errors.length) { message.textContent = errors.join(" "); return; }
      apply(next);
      message.textContent = "Paquetes predeterminados guardados para documentos nuevos.";
    });
    function addEmbedded(file) {
      if (deps.read().declared.some(entry => entry.id.toLowerCase() === file.id.toLowerCase())) {
        message.textContent = "El nombre de ese archivo ya está en el documento.";
        return false;
      }
      return saveEntry({ id: file.id, source: "embedded", enabled: true, options: [], file: file.id }, file);
    }
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0], startingState = deps.read();
      fileInput.value = "";
      if (!file) return;
      if (file.size > T.MAX_STY_BYTES) { message.textContent = "Cada archivo .sty admite hasta 128 KiB."; return; }
      try {
        const bytes = await file.arrayBuffer();
        let text;
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
        catch {
          if (!win.confirm("El archivo no es UTF-8. ¿Quieres leerlo como Latin-1?")) return;
          text = Array.from(new Uint8Array(bytes), byte => String.fromCharCode(byte)).join("");
        }
        const scan = T.scanStyFile(text);
        if (scan.errors.length) { message.textContent = scan.errors.join(" "); return; }
        const content = scan.content, name = scan.name + ".sty";
        if (!win.confirm(["¿Incluir " + name + " en el documento?", ...describeStyles([{ name, content }])].join("\n"))) return;
        const hash = await win.crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
        const sha256 = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
        if (startingState !== deps.read() || !dialog.open) return;
        if (addEmbedded({ id: scan.name, name, content, sha256 })) { query.value = scan.name; render(); query.focus(); }
      } catch { message.textContent = "No se pudo leer el archivo .sty."; }
    });

    function open(id = "", from = doc.activeElement) {
      if (dialog.open) return;
      invoker = from;
      query.value = id;
      selection = id;
      message.textContent = "";
      add.hidden = true;
      render();
      dialog.showModal();
      query.focus();
    }
    $("#open-packages").addEventListener("click", () => T.runAction("packages.open", { button: doc.activeElement }));
    $("#package-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      $("#package-log").value = "";
      $("#package-log-results").replaceChildren();
      if (invoker?.isConnected) invoker.focus({ preventScroll: true });
      else deps.focusEditor();
    });
    T.bindPackageLog(doc, { ...deps, message, select, query, renderResults, toggle, close: () => dialog.close() });

    function showEditorIssues(element, issues, issueText) {
      element.replaceChildren(doc.createTextNode(issues.map(issueText).join("\n")));
      element.hidden = !issues.length;
      for (const pkg of new Set(issues.filter(issue => issue.code === "missing-package").map(issue => issue.pkg))) {
        const actions = make("span", "");
        actions.className = "package-issue-actions";
        actions.append(button("Activar " + pkg, () => {
          if (toggle(pkg, true)) deps.focusEditor();
          else deps.announce(message.textContent);
        }), button("Paquetes…", event => open(pkg, event.currentTarget)));
        element.append(actions);
      }
    }
    return { open, toggle, read: () => preferences, apply, defaults: () => T.packageDefaults(preferences), showEditorIssues };
  }
  Object.assign(T, { createPackageManager, describeStyles });
})(globalThis.TexNotes);

(function (T) {
  "use strict";

  function bindPackagePanel(doc, read, change) {
    const fieldset = doc.querySelector("#package-fields");
    const name = doc.querySelector("#package-name");
    const options = doc.querySelector("#package-options");
    const list = doc.querySelector("#package-list");
    const error = doc.querySelector("#package-error");
    const warnings = doc.querySelector("#package-warnings");
    const save = doc.querySelector("#add-package");
    const cancel = doc.querySelector("#cancel-package");
    let editing = null;
    let catalog = null;

    function render() {
      const packages = read();
      const plan = T.packageRegistry.planPackages(packages, T.packageRegistry.constraints(packages));
      warnings.textContent = plan.warnings.join(" ");
      list.replaceChildren();
      packages.forEach((pkg, index) => {
        const item = doc.createElement("li");
        const code = doc.createElement("code");
        code.textContent = pkg.name + (pkg.options.length ? " [" + pkg.options.join(", ") + "]" : "");
        const edit = doc.createElement("button");
        edit.type = "button";
        edit.className = "secondary";
        edit.textContent = "Editar";
        edit.setAttribute("aria-label", "Editar " + pkg.name);
        edit.addEventListener("click", () => {
          editing = pkg.name;
          name.value = pkg.name;
          options.value = pkg.options.join("\n");
          error.textContent = "";
          save.textContent = "Guardar cambios";
          cancel.hidden = false;
          name.focus();
        });
        const remove = doc.createElement("button");
        remove.type = "button";
        remove.className = "secondary";
        remove.textContent = "Quitar";
        remove.setAttribute("aria-label", "Quitar " + pkg.name);
        remove.addEventListener("click", () => {
          change(read().filter(entry => entry.name !== pkg.name));
          error.textContent = "";
          if (editing === pkg.name) reset();
          else render();
          (list.children[Math.min(index, list.children.length - 1)]?.querySelector("button") || name).focus();
        });
        item.append(code, T.packageRegistry.isPreviewed(pkg.name) ? " · preview " : " · export only ", edit, " ", remove);
        if (catalog && !catalog.has(pkg.name)) item.append(" · Nombre no encontrado en el catálogo CTAN.");
        list.append(item);
      });
    }

    function savePackage() {
      const entry = { name: name.value, options: options.value ? options.value.split("\n") : [] };
      const next = editing === null ? [...read(), entry] : read().map(pkg => pkg.name === editing ? entry : pkg);
      const result = T.validatePackages(next);
      if (result.errors.length) {
        error.textContent = result.errors.map(issue => issue.reason).join(" ");
        return;
      }
      change(result.valid);
      reset();
      name.focus();
    }
    function reset() {
      editing = null;
      save.textContent = "Añadir paquete";
      cancel.hidden = true;
      name.value = options.value = error.textContent = "";
      render();
    }
    save.addEventListener("click", savePackage);
    cancel.addEventListener("click", () => { reset(); name.focus(); });
    name.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); savePackage(); }
    });
    fieldset.addEventListener("input", () => { error.textContent = ""; });

    async function loadCatalog() {
      if (doc.location.protocol === "file:") {
        // Un script clásico local también funciona en navegadores que bloquean fetch en file://.
        const script = doc.createElement("script");
        script.src = "data/ctan-packages.file.js";
        await new Promise(resolve => {
          script.onload = script.onerror = resolve;
          doc.head.append(script);
        });
        script.remove();
        return T.ctanPackageNames;
      }
      const response = await doc.defaultView.fetch("data/ctan-packages.json");
      return response.ok ? response.json() : null;
    }

    // El catálogo es local y opcional. Se lee al abrir el panel.
    doc.querySelector("#document-packages").addEventListener("toggle", async function load() {
      if (!this.open) return;
      this.removeEventListener("toggle", load);
      try {
        const names = await loadCatalog();
        if (Array.isArray(names) && names.length && names.every(n => typeof n === "string")) {
          catalog = new Set(names);
          render();
        }
      } catch { /* El editor sigue disponible sin el catálogo. */ }
    });
    render();
    return { reset };
  }

  T.bindPackagePanel = bindPackagePanel;
})(globalThis.TexNotes);

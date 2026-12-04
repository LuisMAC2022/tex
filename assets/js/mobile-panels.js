(function (T) {
  "use strict";
  // Cada sección indica su panel en teléfono y en portátil. Las secciones
  // anidadas sin destino propio en portátil viajan con su contenedor.
  const sections = [
    ['section[aria-labelledby="contenido-heading"]', "write", "write"],
    [".structure-panel", "tree"],
    ['section[aria-labelledby="datos-heading"]', "document", "document"],
    ['section[aria-labelledby="resultado-heading"]', "document", "export"],
    ['section[aria-labelledby="versions-heading"]', "more", "export"],
    ['section[aria-labelledby="writing-heading"]', "more", "document"],
    [".shortcut-panel", "more"],
  ];
  T.createPanels = function (doc, deps) {
    const $ = selector => doc.querySelector(selector), win = doc.defaultView;
    const media = win.matchMedia("(width < 64rem), (not (pointer: fine))");
    const events = new AbortController(), options = { signal: events.signal };
    const navigation = $("#mobile-navigation"), mobileTabs = Array.from(navigation.querySelectorAll('[role="tab"]'));
    const desktopTabs = ["write", "document", "export"].map(key => $("#workspace-" + key));
    let tabs = [], mode = null;
    const panels = new Map(), positions = new Map(), original = [];
    const preview = $(".math-preview-panel"), previewKey = "tex-notes:mobile-preview:v1";
    let active = null, desktopPreview = preview.open;

    const concentration = $("#focus-writing"), structure = $(".structure-panel");
    const structureToggle = $("#toggle-structure"), review = $("#review-writing");
    const mobileReview = $("#mobile-review-writing"), compactMenu = $("#mobile-file-menu");
    const workspace = $(".editor-workspace");
    const desktop = win.matchMedia("(min-width: 64rem) and (pointer: fine)");
    const inlinePreview = win.matchMedia("(min-width: 64rem) and (width < 80rem) and (pointer: fine)");
    const previewPosition = doc.createComment("posición de la vista previa");
    const contentField = $("#block-content").closest(".field");
    const contentError = $("#block-error"), imageFields = $("#image-fields");
    const contentObserver = new win.MutationObserver(placeInlinePreview);
    const layoutKey = "tex-notes:workspace:v1";
    let layout = {};
    try { layout = JSON.parse(win.localStorage.getItem(layoutKey)) || {}; } catch { /* Sesión en memoria. */ }
    function saveLayout() {
      try { win.localStorage.setItem(layoutKey, JSON.stringify(layout)); } catch { /* Sesión en memoria. */ }
    }
    function paintLayout() {
      const focused = Boolean(layout.focus);
      doc.body.classList.toggle("writing-focus", focused);
      concentration.setAttribute("aria-pressed", String(focused));
      structure.hidden = !media.matches && (focused || layout.hideStructure !== false);
      structureToggle.setAttribute("aria-expanded", String(!structure.hidden));
      workspace.classList.toggle("structure-folded", structure.hidden);
      for (const trigger of [review, mobileReview]) trigger.setAttribute("aria-expanded", String(preview.open && !focused));
      mobileReview.textContent = deps.imageType($("#block-type").value) ? "Imagen" : "Fórmulas";
    }
    function placeInlinePreview() {
      const anchor = contentField.hidden ? imageFields : contentError;
      if (anchor.nextElementSibling === preview) return;
      const focused = doc.activeElement;
      anchor.after(preview);
      if (preview.contains(focused)) focused.focus({ preventScroll: true });
    }
    function restorePreview() {
      contentObserver.disconnect();
      if (!previewPosition.isConnected) return;
      const focused = doc.activeElement;
      previewPosition.replaceWith(preview);
      if (preview.contains(focused)) focused.focus({ preventScroll: true });
    }
    function syncPreviewPlacement() {
      if (!inlinePreview.matches && !media.matches) { restorePreview(); return; }
      if (!previewPosition.isConnected) preview.before(previewPosition);
      placeInlinePreview();
      contentObserver.observe(contentField, { attributes: true, attributeFilter: ["hidden"] });
    }
    concentration.addEventListener("click", () => {
      layout.focus = !layout.focus;
      paintLayout(); saveLayout();
    }, options);
    structureToggle.addEventListener("click", () => {
      layout.hideStructure = layout.focus ? false : !structure.hidden;
      layout.focus = false;
      paintLayout(); saveLayout();
    }, options);
    function toggleReview() {
      preview.open = layout.focus || !preview.open;
      if (layout.focus) { layout.focus = false; saveLayout(); }
      if (mode === "mobile" && active !== "write") select("write", { speak: false });
      paintLayout();
      if (preview.open) preview.querySelector("summary").focus({ preventScroll: mode === "desktop" && !inlinePreview.matches });
    }
    for (const trigger of [review, mobileReview]) trigger.addEventListener("click", toggleReview, options);
    $("#block-type").addEventListener("change", paintLayout, options);
    preview.addEventListener("toggle", paintLayout, options);
    $("#workspace-document").addEventListener("click", () => {
      if (desktop.matches) return;
      const details = $("#metadata-details");
      details.open = true;
      focusTarget($("#note-title"));
    }, options);
    $("#workspace-export").addEventListener("click", () => { if (!desktop.matches) goTo("result"); }, options);

    function syncMetadataSummary(reset = false) {
      const data = deps.metadata(), parts = [data.title, data.course, data.date].map(value => value.trim()).filter(Boolean);
      $("#datos-heading").textContent = ["Datos del documento", ...parts].join(" · ");
      if (reset || !data.title.trim()) $("#metadata-details").open = !data.title.trim();
    }
    function select(key, { speak = true, focus = false } = {}) {
      if (!panels.has(key)) return;
      if (active !== key) {
        if (active && mode === "mobile") {
          positions.set(active, win.scrollY);
          if (active === "document" && $("#note-title").value.trim()) $("#metadata-details").open = false;
          if (active === "write") deps.closeWriting();
        }
        active = key;
        for (const [id, panel] of panels) panel.hidden = id !== key;
        for (const tab of tabs) {
          const selected = tab.dataset.panel === key;
          tab.setAttribute("aria-selected", String(selected)); tab.tabIndex = selected || tab.closest(".command-menu") || tab.id === "tab-write" ? 0 : -1;
        }
        if (mode === "mobile") {
          $("#panel-menu").hidden = key === "write" || key === "tree";
          const compactTab = mobileTabs.find(t => t.dataset.panel === key);
          const externalTab = compactTab.closest("details") ? compactMenu.querySelector("summary") : compactTab;
          externalTab.scrollIntoView({ inline: "nearest", block: "nearest" });
          const fileTitle = compactMenu.querySelector("summary");
          const inFile = compactTab !== externalTab;
          compactMenu.dataset.active = String(inFile);
          if (inFile) fileTitle.setAttribute("aria-label", "Archivo: " + compactTab.textContent);
          else fileTitle.removeAttribute("aria-label");
          win.scrollTo({ top: positions.get(key) || 0, behavior: "instant" });
        } else {
          doc.body.dataset.workspaceView = key;
          if (key === "export") {
            if ($("#note-title").value.trim()) $("#generate").click();
            else $("#latex-output").value = "";
          }
        }
      }
      const tab = tabs.find(t => t.dataset.panel === key);
      if (focus) {
        let target = tab;
        if (mode === "desktop") {
          target = panels.get(key);
          if (key === "document") {
            $("#metadata-details").open = true;
            target = $("#note-title");
          }
        }
        if (mode === "mobile" && target.closest("details")) target = compactMenu.querySelector("summary");
        target.focus({ preventScroll: true });
      }
      if (mode === "mobile" && compactMenu.open && tab.closest("details")) compactMenu.open = false;
      if (speak) {
        const count = $("#block-list").querySelectorAll("article").length;
        deps.announce(key === "tree" ? "Panel Estructura, " + count + (count === 1 ? " bloque." : " bloques.") : "Panel " + tab.textContent + ".");
      }
    }
    function reveal(element) {
      const panel = element?.closest('[role="tabpanel"]');
      if (panel && panel.hidden) select(panel.dataset.panel, { speak: false });
      if (!media.matches && element && (structure.contains(element) || element.closest("section") !== workspace.closest("section"))) {
        layout.focus = false;
        if (structure.contains(element)) layout.hideStructure = false;
        paintLayout(); saveLayout();
      }
    }
    function focusTarget(target) {
      reveal(target);
      for (let parent = target.parentElement; parent; parent = parent.parentElement) {
        if (parent.tagName === "DETAILS" && !parent.firstElementChild?.contains(target)) parent.open = true;
      }
      target.focus(); target.scrollIntoView({ block: "nearest" });
    }
    $("#empty-write").addEventListener("click", event => {
      event.preventDefault();
      goTo("content");
    }, options);
    function goTo(destination) {
      if (destination === "preferences") $("#writing-preferences").open = true;
      const selector = { content: deps.imageType($("#block-type").value) ? "#image-path" : "#block-content",
        tree: "#global-menu", result: "#resultado-heading", versions: "#project-versions > summary", preferences: "#writing-preferences > summary" }[destination];
      if (selector) focusTarget($(selector));
    }
    function unmount() {
      if (!panels.size) return;
      for (const { node, marker } of original.splice(0).reverse()) marker.replaceWith(node);
      for (const panel of panels.values()) panel.remove();
      panels.clear(); active = null; navigation.hidden = true;
      if (mode === "mobile") {
        preview.open = desktopPreview;
      }
      if (mode === "desktop") {
        delete doc.body.dataset.workspaceView;
        $("#workspace-write").hidden = true;
        $("#generate > span").textContent = "Generar documento";
        for (const tab of desktopTabs) {
          for (const name of ["role", "aria-selected", "aria-controls", "tabindex", "data-panel"]) tab.removeAttribute(name);
        }
      }
      mode = null;
    }
    function syncLayout() {
      const next = desktop.matches ? "desktop" : media.matches ? "mobile" : null;
      if (mode === next && mode) return;
      const focused = doc.activeElement;
      unmount();
      mode = next;
      doc.body.toggleAttribute("data-compact-workspace", mode === "mobile");
      if (!mode) { paintLayout(); return; }
      tabs = mode === "mobile" ? mobileTabs : desktopTabs;
      if (mode === "desktop") {
        $("#workspace-write").hidden = false;
        $("#generate > span").textContent = "Regenerar";
        for (const tab of tabs) {
          tab.dataset.panel = tab.id.slice("workspace-".length);
          tab.setAttribute("role", "tab");
          tab.setAttribute("aria-controls", "workspace-panel-" + tab.dataset.panel);
        }
      }
      paintLayout();
      desktopPreview = preview.open;
      for (const tab of tabs) {
        const key = tab.dataset.panel, panel = doc.createElement("div");
        panel.id = tab.getAttribute("aria-controls"); panel.dataset.panel = key;
        panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", tab.id); panel.tabIndex = -1;
        $("#document-form").append(panel); panels.set(key, panel);
        for (const [selector, mobileKey, desktopKey] of sections) {
          if ((mode === "mobile" ? mobileKey : desktopKey) !== key) continue;
          const node = $(selector), marker = doc.createComment("posición de " + selector);
          node.before(marker); original.push({ node, marker }); panel.append(node);
        }
      }
      if (mode === "desktop") {
        const footer = $("footer"), marker = doc.createComment("posición del pie");
        footer.before(marker); original.push({ node: footer, marker }); panels.get("export").append(footer);
      } else {
        navigation.hidden = false;
        try { preview.open = win.localStorage.getItem(previewKey) === "open"; } catch { preview.open = false; }
      }
      const previous = focused.closest?.('[role="tabpanel"]');
      select(previous?.dataset.panel || "write", { speak: false });
      if (focused.closest?.('[role="tabpanel"]:not([hidden])')) focused.focus({ preventScroll: true });
    }
    for (const group of [mobileTabs, desktopTabs]) for (const [i, tab] of group.entries()) {
      tab.addEventListener("click", () => select(tab.dataset.panel, { focus: true }), options);
      tab.addEventListener("keydown", event => {
        if (tabs !== group || !mode) return;
        const next = { Home: 0, End: tabs.length - 1, ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const target = tabs[next];
        const menu = target.closest(".command-menu");
        if (menu) menu.open = true;
        if (mode === "desktop" || menu) target.focus();
        else select(target.dataset.panel, { focus: true });
      }, options);
    }
    $(".skip-link").addEventListener("click", event => {
      if (!media.matches) return;
      event.preventDefault(); panels.get(active)?.focus();
    }, options);
    $("#metadata-details").addEventListener("input", () => syncMetadataSummary(), options);
    function savePreview() {
      if (media.matches) try { win.localStorage.setItem(previewKey, preview.open ? "open" : "closed"); } catch { /* Solo para esta sesión. */ }
    }
    preview.querySelector("summary").addEventListener("click", () => {
      if (preview.open) (media.matches ? mobileReview : review).focus({ preventScroll: true });
    }, options);
    preview.addEventListener("toggle", savePreview, options);
    win.addEventListener("pagehide", savePreview, options);
    desktop.addEventListener("change", syncLayout, options);
    media.addEventListener("change", syncPreviewPlacement, options);
    inlinePreview.addEventListener("change", syncPreviewPlacement, options);
    syncLayout();
    syncPreviewPlacement();
    return { refresh: syncMetadataSummary, goTo, reveal, focusTarget, current: () => active,
      focusMetadata: () => focusTarget($($("#metadata-details").open ? "#note-title" : "#metadata-details > summary")),
      dispose() { events.abort(); restorePreview(); unmount(); },
    };
  };
})(globalThis.TexNotes);

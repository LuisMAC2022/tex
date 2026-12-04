(function (doc, win) {
  "use strict";
  const desktop = win.matchMedia("(min-width: 64rem) and (pointer: fine)");
  const $ = selector => doc.querySelector(selector);
  const header = $(".site-header");
  const tools = $(".workspace-tools");
  const sessionStatus = $("#session-status");
  const recovery = $("#autosave-banner");
  const contentField = $("#block-content").closest(".field");
  const status = $("#app-status");
  const noteTitle = $("#note-title");
  const modeButtons = [$("#focus-writing"), $("#toggle-structure"), $("#review-writing")];
  const navigationButtons = [$("#workspace-write"), $("#workspace-document"), $("#workspace-export")];
  const exportButton = $("#open-export-palette");
  const buttons = [...modeButtons, ...navigationButtons, exportButton];
  const toolsPosition = doc.createComment("posición de los controles de escritura");
  const sessionPosition = doc.createComment("posición del estado de la sesión");
  const recoveryPosition = doc.createComment("posición del aviso de recuperación");
  const identity = doc.createElement("div");
  const title = doc.createElement("strong");
  const modes = doc.createElement("div");
  const navigation = doc.createElement("nav");
  const actions = doc.createElement("div");
  const fileMenu = doc.createElement("details");
  const fileTitle = doc.createElement("summary");
  const fileItems = doc.createElement("div");
  fileMenu.id = "desktop-file-menu";
  fileMenu.className = "command-menu";
  fileTitle.textContent = "Archivo";
  fileItems.className = "command-items";
  fileMenu.append(fileTitle, fileItems);
  const writingTools = $("#writing-tools-menu");
  const mobileFile = $("#mobile-file-menu");
  const mobileItems = mobileFile.querySelector(".command-items");
  const menus = [fileMenu, mobileFile, writingTools];
  actions.className = "workspace-actions";
  identity.className = "workspace-identity";
  identity.append(title);
  modes.className = "workspace-modes";
  modes.setAttribute("role", "group");
  modes.setAttribute("aria-label", "Modos de escritura");
  navigation.setAttribute("role", "tablist");
  navigation.className = "workspace-navigation";
  navigation.setAttribute("aria-label", "Navegación del documento");
  let timer;

  function showTitle() {
    title.textContent = noteTitle.value.trim() || "Sin título";
    title.title = title.textContent;
  }

  function showStatus() {
    status.classList.add("toast-visible");
    win.clearTimeout(timer);
    timer = win.setTimeout(() => status.classList.remove("toast-visible"), desktop.matches ? 4000 : 3000);
  }

  // El resumen de Datos se actualiza también al abrir, importar o recuperar una nota.
  const titleObserver = new MutationObserver(showTitle);
  const statusObserver = new MutationObserver(showStatus);

  function syncFrame() {
    const focused = doc.activeElement;
    if (desktop.matches) {
      tools.before(toolsPosition);
      sessionStatus.before(sessionPosition);
      recovery.before(recoveryPosition);
      contentField.after(recovery);
      identity.append(sessionStatus);
      modes.append(...modeButtons);
      fileItems.append(...navigationButtons.slice(1));
      navigation.append(navigationButtons[0], fileMenu);
      for (const button of navigationButtons) button.classList.add("tertiary");
      actions.append(navigation, exportButton);
      tools.append(identity, modes, actions);
      header.append(tools);
      showTitle();
      showStatus();
      titleObserver.observe($("#datos-heading"), { childList: true });

    } else if (toolsPosition.isConnected) {
      titleObserver.disconnect();
      win.clearTimeout(timer);
      status.classList.remove("toast-visible");
      for (const button of navigationButtons) button.classList.remove("tertiary");
      tools.replaceChildren(...buttons);
      toolsPosition.replaceWith(tools);
      sessionPosition.replaceWith(sessionStatus);
      recoveryPosition.replaceWith(recovery);
    }
    if (!desktop.matches) mobileItems.append(modeButtons[0]);
    if (buttons.includes(focused) || recovery.contains(focused)) focused.focus({ preventScroll: true });
  }

  function closeMenu(menu, restoreFocus = false) {
    if (!menu.open) return;
    menu.open = false;
    if (restoreFocus) menu.querySelector("summary").focus({ preventScroll: true });
  }

  doc.addEventListener("pointerdown", event => {
    for (const menu of menus) if (!menu.contains(event.target)) closeMenu(menu);
  });
  doc.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const open = menus.find(menu => menu.open && menu.contains(event.target));
    if (open) { event.preventDefault(); closeMenu(open, true); }
  });
  doc.addEventListener("focusin", event => {
    for (const menu of menus) if (!menu.contains(event.target)) closeMenu(menu);
  });
  modeButtons[0].addEventListener("click", () => {
    if (!desktop.matches) closeMenu(mobileFile, true);
  });
  $("#quick-symbol-search").addEventListener("click", () => {
    closeMenu(writingTools);
    $("#symbol-toggle").click();
  });
  // Los diálogos devuelven el foco a un control visible, no a un elemento plegado.
  $("#open-truth-table").addEventListener("click", () => closeMenu(writingTools, true), { capture: true });
  $("#panel-menu").addEventListener("click", () => closeMenu(mobileFile, true), { capture: true });
  win.addEventListener("resize", () => {
    if (desktop.matches) closeMenu(mobileFile);
    else closeMenu(fileMenu);
  });

  statusObserver.observe(status, { childList: true, characterData: true, subtree: true });
  desktop.addEventListener("change", syncFrame);
  syncFrame();
  if (!desktop.matches) showStatus();
})(document, window);

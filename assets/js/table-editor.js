(function (T) {
  "use strict";

  const alignments = ["l", "c", "r"];
  const alignmentLabels = { l: "Izquierda", c: "Centro", r: "Derecha" };
  const cellPosition = (r, c) => "Fila " + (r + 1) + ", columna " + (c + 1);
  const actions = {
    "row-above": (table, r, c) => [T.insertTableRow(table, r), r + 1, c],
    "row-below": (table, r, c) => [T.insertTableRow(table, r + 1), r, c],
    "column-left": (table, r, c) => [T.insertTableColumn(table, c), r, c + 1],
    "column-right": (table, r, c) => [T.insertTableColumn(table, c + 1), r, c],
    "delete-row": (table, r, c) => [T.deleteTableRow(table, r), r, c],
    "delete-column": (table, r, c) => [T.deleteTableColumn(table, c), r, c],
    "align-column": (table, r, c) => {
      const i = alignments.indexOf(table.columns[c].align);
      return [T.alignTableColumn(table, c, alignments[(i + 1) % alignments.length]), r, c];
    },
    header: (table, r, c) => [{ ...table, header: !table.header }, r, c],
  };

  function createTableEditor(document, { field, type, preview, announce, remember, changed, openMenu, selectType, openTruth }) {
    const panel = document.querySelector("#table-editor");
    const grid = document.querySelector("#table-grid");
    const rules = document.querySelector("#table-rules");
    const separator = document.querySelector("#table-column-rule");
    const heading = document.querySelector("#table-cell-label");
    const fieldLabel = document.querySelector('label[for="block-content"]');
    const menu = document.querySelector("#table-menu");
    const regenerate = document.querySelector("#table-regenerate");
    const dialog = document.querySelector("#table-size");
    const rowCount = dialog.querySelector("#table-row-count");
    const columnCount = dialog.querySelector("#table-column-count");
    const choices = dialog.querySelector("#table-size-choices");
    let table = T.createTable(), row = 0, column = 0, active = false;
    let priorType = type.value, priorContent = "";
    let acceptedSize = false, enteringType = false;

    function make(tag, text, parent) {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      parent.append(node);
      return node;
    }

    function showCell(node, text, r, c) {
      preview(node, text, "text", true);
      node.setAttribute("aria-label", cellPosition(r, c) + (text ? ". " + text : ". Vacía"));
    }

    function renderGrid() {
      const body = document.createElement("tbody");
      table.rows.forEach((cells, r) => {
        const line = make("tr", "", body);
        cells.forEach((text, c) => {
          const selected = r === row && c === column;
          const cell = make(table.header && r === 0 ? "th" : "td", "", line);
          cell.dataset.row = r;
          cell.dataset.column = c;
          cell.style.textAlign = { l: "left", c: "center", r: "right" }[table.columns[c].align];
          cell.toggleAttribute("data-rule-before", table.columns[c].ruleBefore);
          cell.tabIndex = selected ? 0 : -1;
          cell.setAttribute("role", "gridcell");
          cell.setAttribute("aria-selected", String(selected));
          showCell(cell, text, r, c);
        });
      });
      grid.dataset.rules = table.rules;
      grid.replaceChildren(body);
      rules.value = table.rules;
      regenerate.hidden = !table.truth;
      panel.querySelector('[data-table-op="header"]').setAttribute("aria-pressed", String(table.header));
      panel.querySelector('[data-table-op="delete-row"]').disabled = table.rows.length === 1;
      panel.querySelector('[data-table-op="delete-column"]').disabled = table.columns.length === 1;
      for (const key of ["row-above", "row-below"]) panel.querySelector('[data-table-op="' + key + '"]').disabled = table.rows.length >= T.TABLE_MAX_ROWS;
      for (const key of ["column-left", "column-right"]) panel.querySelector('[data-table-op="' + key + '"]').disabled = table.columns.length >= T.TABLE_MAX_COLUMNS;
    }

    function cellAt(r, c) { return grid.querySelector('[data-row="' + r + '"][data-column="' + c + '"]'); }
    function showSelection(r, c, destination) {
      const previous = cellAt(row, column);
      const old = row === r && column === c;
      row = Math.min(Math.max(r, 0), table.rows.length - 1);
      column = Math.min(Math.max(c, 0), table.columns.length - 1);
      const current = cellAt(row, column);
      if (previous && previous !== current) {
        previous.tabIndex = -1;
        previous.setAttribute("aria-selected", "false");
      }
      if (current) {
        current.tabIndex = 0;
        current.setAttribute("aria-selected", "true");
      }
      separator.checked = table.columns[column].ruleBefore;
      heading.textContent = cellPosition(row, column) + " · " + alignmentLabels[table.columns[column].align];
      field.setAttribute("aria-label", "Celda · " + cellPosition(row, column));
      field.value = table.rows[row][column];
      if (destination === "field") {
        field.focus({ preventScroll: true });
        if (!old) field.setSelectionRange(0, 0);
      } else if (destination === "grid") current?.focus();
      if (destination) changed();
    }

    function readCell() { if (active) table = T.writeTableCell(table, row, column, field.value); }
    function snapshot() { readCell(); return { table, row, column }; }

    function load(next, r = 0, c = 0, destination) {
      table = T.normalizeTable(next);
      row = Math.min(r, table.rows.length - 1);
      column = Math.min(c, table.columns.length - 1);
      renderGrid();
      showSelection(row, column, destination);
    }

    function replace(next, r = row, c = column, focus = "field") {
      if (next === table) return false;
      remember(snapshot());
      load(next, r, c, focus);
      return true;
    }

    function useAction(key) {
      if (!active || !Object.hasOwn(actions, key)) return;
      readCell();
      const [next, r, c] = actions[key](table, row, column);
      replace(next, r, c);
    }

    function toggle(enabled) {
      if (active === enabled) return;
      active = enabled;
      panel.hidden = !active;
      field.classList.toggle("table-cell-input", active);
      fieldLabel.textContent = active ? "Celda" : "Contenido";
      if (!active) field.removeAttribute("aria-label");
    }

    function showSize(entering) {
      enteringType = entering;
      acceptedSize = false;
      rowCount.value = columnCount.value = "3";
      updateSize();
      if (!dialog.open) dialog.showModal();
    }

    function updateSize() {
      for (const cell of choices.children) {
        const selected = Number(cell.dataset.rows) <= Number(rowCount.value) && Number(cell.dataset.columns) <= Number(columnCount.value);
        cell.setAttribute("aria-pressed", String(selected));
      }
    }

    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 6; c++) {
      const choice = make("button", r + " × " + c, choices);
      choice.type = "button";
      choice.dataset.rows = r;
      choice.dataset.columns = c;
      choice.addEventListener("click", () => { rowCount.value = r; columnCount.value = c; updateSize(); });
    }
    rowCount.addEventListener("input", updateSize);
    columnCount.addEventListener("input", updateSize);
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.querySelector("#table-size-create").addEventListener("click", () => {
      if (!rowCount.reportValidity() || !columnCount.reportValidity()) return;
      acceptedSize = true;
      dialog.close();
      const next = T.createTable(Number(rowCount.value), Number(columnCount.value));
      if (enteringType) load(next, 0, 0, "field");
      else replace(next, 0, 0);
    });
    dialog.addEventListener("close", () => {
      if (!acceptedSize && enteringType) {
        selectType(priorType === "table" ? "text" : priorType);
        field.value = priorContent;
        changed();
        field.focus();
      } else if (!acceptedSize) field.focus();
    });
    type.addEventListener("change", () => {
      if (type.value === "table" && !active) {
        priorContent = field.value;
        toggle(true);
        load(T.createTable());
        showSize(true);
      } else if (type.value === "table") showSize(false);
      else {
        toggle(false);
        priorType = type.value;
      }
    });

    field.addEventListener("input", () => {
      if (!active) return;
      readCell();
      const cell = cellAt(row, column);
      if (cell) showCell(cell, table.rows[row][column], row, column);
    });
    grid.addEventListener("click", event => {
      const cell = event.target.closest("[data-row]");
      if (cell) showSelection(Number(cell.dataset.row), Number(cell.dataset.column), "field");
    });
    grid.addEventListener("keydown", event => {
      const move = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
      if (move) showSelection(row + move[0], column + move[1], "grid");
      else if (event.key === "Enter" || event.key === " ") showSelection(row, column, "field");
      else return;
      event.preventDefault();
    });
    field.addEventListener("keydown", event => {
      if (!active || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== "Tab" && (event.key !== "Enter" || event.shiftKey)) return;
      event.preventDefault();
      readCell();
      const width = table.columns.length;
      const position = row * width + column + (event.shiftKey ? -1 : 1);
      if (position < 0) return;
      if (position >= table.rows.length * width) {
        if (event.key === "Enter") replace(T.insertTableRow(table, table.rows.length), table.rows.length, 0);
        return;
      }
      showSelection(Math.floor(position / width), position % width, "field");
    });
    field.addEventListener("paste", event => {
      if (!active) return;
      const matrix = T.tableClipboard(event.clipboardData);
      if (!matrix) return;
      readCell();
      const pasted = T.pasteTableMatrix(table, matrix, row, column);
      if (!replace(pasted.table)) return;
      event.preventDefault();
      announce("Se pegaron " + pasted.rows + " × " + pasted.columns + " celdas.");
    });
    rules.addEventListener("change", () => {
      readCell();
      replace({ ...table, rules: rules.value }, row, column, null);
      changed();
    });
    separator.addEventListener("change", () => {
      readCell();
      const columns = table.columns.with(column, { ...table.columns[column], ruleBefore: separator.checked });
      replace({ ...table, columns }, row, column, null);
      changed();
    });
    panel.querySelector("#table-toolbar").addEventListener("click", event => useAction(event.target.closest("[data-table-op]")?.dataset.tableOp));
    regenerate.addEventListener("click", () => openTruth(snapshot().table));
    menu.addEventListener("click", event => openMenu(menu, !T.isPointerClick(event)));

    function renderPreview(container, block) {
      const normalized = T.normalizeTable(block.table);
      const view = document.createElement("table");
      view.className = "table-preview";
      const body = make("tbody", "", view);
      for (const [i, cells] of normalized.rows.slice(0, 5).entries()) {
        const line = make("tr", "", body);
        for (const cell of cells) preview(make(normalized.header && i === 0 ? "th" : "td", "", line), cell, "text", true);
      }
      container.replaceChildren(view);
      if (normalized.rows.length > 5) make("p", normalized.rows.length + " filas", container);
      return { failures: [] };
    }

    return {
      appliesTo: value => value === "table", validate: () => true,
      read(value) { return value === "table" ? { content: "", table: snapshot().table } : {}; },
      session(value) { return value === "table" ? { table: snapshot() } : {}; },
      fill(block) {
        toggle(block.type === "table");
        if (active) load(block.table, block.cell?.row, block.cell?.column);
        else priorType = block.type;
      },
      clear() { if (active) load(T.createTable()); },
      restore(data) { load(data.table, data.row, data.column, "field"); },
      snapshot, useAction, renderPreview,
      focus(r, c) { showSelection(r, c, "field"); },
      location() { return { row, column }; },
      dimensions() { return { rows: table.rows.length, columns: table.columns.length }; },
      captureField(cell) {
        if (!cell || cell.row === row && cell.column === column) return T.fieldSnapshot(field);
        return { value: table.rows[cell.row]?.[cell.column] || "", selectionStart: 0, selectionEnd: 0 };
      },
      replace,

    };
  }

  T.createTableEditor = createTableEditor;
})(globalThis.TexNotes);

(function (T) {
  "use strict";

  const TABLE_MAX_ROWS = 100, TABLE_MAX_COLUMNS = 20;
  const tableAlignments = ["l", "c", "r"];
  const tableRules = ["booktabs", "grid", "none"];
  const cellText = value => typeof value === "string" ? value : "";
  const blankColumn = () => ({ align: "l", ruleBefore: false });
  const dimension = (count, max) => Number.isInteger(count) ? Math.max(1, Math.min(count, max)) : 3;

  function createTable(rowCount = 3, columnCount = 3) {
    const columns = Array.from({ length: dimension(columnCount, TABLE_MAX_COLUMNS) }, blankColumn);
    const rows = Array.from({ length: dimension(rowCount, TABLE_MAX_ROWS) }, () => columns.map(() => ""));
    return { columns, rows, header: true, rules: "booktabs", placement: "htbp" };
  }

  function normalizeTable(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return createTable();
    const inputRows = Array.isArray(raw.rows) ? raw.rows.slice(0, TABLE_MAX_ROWS) : [];
    const inputColumns = Array.isArray(raw.columns) ? raw.columns.slice(0, TABLE_MAX_COLUMNS) : [];
    const columns = Math.min(TABLE_MAX_COLUMNS, Math.max(inputColumns.length,
      ...inputRows.map(row => Array.isArray(row) ? row.length : 0)));
    const table = createTable(inputRows.length || (columns ? 1 : 3), columns || 3);
    table.columns = table.columns.map((column, index) => {
      const input = inputColumns[index];
      return { align: tableAlignments.includes(input?.align) ? input.align : column.align,
        ruleBefore: input?.ruleBefore === true };
    });
    table.rows = table.rows.map((row, r) => row.map((_, c) => cellText(Array.isArray(inputRows[r]) ? inputRows[r][c] : "")));
    table.header = raw.header !== false;
    table.rules = tableRules.includes(raw.rules) ? raw.rules : table.rules;
    table.placement = typeof raw.placement === "string" && /^!?[htbp]{1,4}$/.test(raw.placement) ? raw.placement : table.placement;
    const truth = raw.truth;
    if (Array.isArray(truth?.formulas) && truth.formulas.length && truth.formulas.length <= TABLE_MAX_COLUMNS &&
      truth.formulas.every(source => typeof source === "string" && source.trim()) &&
      Array.isArray(truth.variables) && truth.variables.length <= 5 && truth.variables.every(name => typeof name === "string")) {
      table.truth = { formulas: [...truth.formulas], variables: [...new Set(truth.variables)],
        values: truth.values === "10" ? "10" : "VF", subformulas: truth.subformulas === true };
    }
    return table;
  }

  function insertTableRow(table, row) {
    if (table.rows.length >= TABLE_MAX_ROWS || row < 0 || row > table.rows.length) return table;
    return { ...table, rows: table.rows.toSpliced(row, 0, table.columns.map(() => "")) };
  }

  function deleteTableRow(table, row) {
    if (table.rows.length <= 1 || row < 0 || row >= table.rows.length) return table;
    return { ...table, rows: table.rows.toSpliced(row, 1) };
  }

  function moveTableRow(table, row, destination) {
    if (!table.rows[row] || !table.rows[destination] || row === destination) return table;
    return { ...table, rows: table.rows.toSpliced(row, 1).toSpliced(destination, 0, table.rows[row]) };
  }

  function insertTableColumn(table, column) {
    if (table.columns.length >= TABLE_MAX_COLUMNS || column < 0 || column > table.columns.length) return table;
    return { ...table, columns: table.columns.toSpliced(column, 0, blankColumn()),
      rows: table.rows.map(row => row.toSpliced(column, 0, "")) };
  }

  function deleteTableColumn(table, column) {
    if (table.columns.length <= 1 || column < 0 || column >= table.columns.length) return table;
    return { ...table, columns: table.columns.toSpliced(column, 1), rows: table.rows.map(row => row.toSpliced(column, 1)) };
  }

  function alignTableColumn(table, column, align) {
    if (!table.columns[column] || !tableAlignments.includes(align) || table.columns[column].align === align) return table;
    return { ...table, columns: table.columns.with(column, { ...table.columns[column], align }) };
  }

  function writeTableCell(table, row, column, text) {
    if (!table.rows[row] || column < 0 || column >= table.columns.length || table.rows[row][column] === text) return table;
    return { ...table, rows: table.rows.with(row, table.rows[row].with(column, cellText(text))) };
  }

  function pasteTableMatrix(table, matrix, row, column) {
    if (!Number.isInteger(row) || row < 0 || row >= TABLE_MAX_ROWS || !Number.isInteger(column) ||
      column < 0 || column >= TABLE_MAX_COLUMNS || !Array.isArray(matrix)) return { table, rows: 0, columns: 0 };
    const rows = Math.min(matrix.length, TABLE_MAX_ROWS - row);
    const columns = Math.min(TABLE_MAX_COLUMNS - column, Math.max(0,
      ...matrix.slice(0, rows).map(values => Array.isArray(values) ? values.length : 0)));
    if (!rows || !columns) return { table, rows: 0, columns: 0 };
    const next = { ...table, columns: Array.from({ length: Math.max(table.columns.length, column + columns) },
      (_, c) => table.columns[c] || blankColumn()) };
    next.rows = Array.from({ length: Math.max(table.rows.length, row + rows) }, (_, r) =>
      next.columns.map((_, c) => r >= row && r < row + rows && c >= column && c < column + columns
        ? cellText(matrix[r - row]?.[c - column]) : table.rows[r]?.[c] || ""));
    return { table: next, rows, columns };
  }

  function tableClipboard(clipboard) {
    const html = clipboard?.getData("text/html");
    if (html) {
      const table = new DOMParser().parseFromString(html, "text/html").querySelector("table");
      if (table) return Array.from(table.rows, row => Array.from(row.cells, cell => cell.textContent));
    }
    const text = clipboard?.getData("text/plain") || "";
    return text.includes("\t") ? text.replace(/(?:\r\n|\r|\n)$/, "").split(/\r\n?|\n/).map(row => row.split("\t")) : null;
  }

  function tableToLatex(block, floating) {
    const table = normalizeTable(block.table);
    const caption = T.escapeMetadata(block.title).trim(), label = T.labelOf(block);
    const grid = table.rules === "grid", booktabs = table.rules === "booktabs";
    const columns = table.columns.map(column => (grid || column.ruleBefore ? "|" : "") + column.align).join("") + (grid ? "|" : "");
    const lines = [floating ? "\\begin{table}[" + table.placement + "]" : "\\begin{center}"];
    if (floating) lines.push("\\centering");
    if (floating && caption) lines.push("\\caption{" + caption + "}");
    else if (label) lines.push("\\refstepcounter{table}");
    if (label) lines.push("\\label{" + label + "}");
    if (caption && !floating) lines.push(caption + "\\par");
    lines.push("\\begin{tabular}{" + columns + "}");
    if (booktabs || grid) lines.push(booktabs ? "\\toprule" : "\\hline");
    table.rows.forEach((cells, index) => {
      lines.push(cells.map(T.contentToLatex).join(" & ") + " \\\\");
      if (grid) lines.push("\\hline");
      else if (booktabs && table.header && index === 0 && table.rows.length > 1) lines.push("\\midrule");
    });
    if (booktabs) lines.push("\\bottomrule");
    lines.push("\\end{tabular}", floating ? "\\end{table}" : "\\end{center}");
    return lines.join("\n");
  }

  function tableCellWarnings(table) {
    const warnings = [];
    table.rows.forEach((row, r) => row.forEach((cell, c) => {
      const position = "Fila " + (r + 1) + ", columna " + (c + 1);
      for (const match of cell.matchAll(/\\\\|&/g)) {
        if (T.isEscaped(cell, match.index)) continue;
        const ampersand = match[0] === "&";
        if (ampersand && T.mathContextAt(cell, match.index, "text") !== "text") continue;
        warnings.push({ code: ampersand ? "table-ampersand" : "table-row-break", severity: "aviso",
          cellRow: r + 1, cellColumn: c + 1, line: 1, column: match.index + 1,
          message: position + (ampersand ? ". Un & suelto separa celdas. Usa \\& para imprimirlo." :
            ". Dos barras inversas cierran una fila de la tabla."),
          guide: "docs/guia-de-uso.md#tablas" });
      }
    }));
    return warnings;
  }

  Object.assign(T, { TABLE_MAX_ROWS, TABLE_MAX_COLUMNS, createTable, normalizeTable,
    insertTableRow, deleteTableRow, moveTableRow, insertTableColumn, deleteTableColumn,
    alignTableColumn, writeTableCell, pasteTableMatrix, tableClipboard, tableToLatex, tableCellWarnings });
})(globalThis.TexNotes);

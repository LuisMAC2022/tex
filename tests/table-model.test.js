import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes([
  "block-types.js", "block-tree.js", "outline.js", "build-document.js", "latex-generator.js",
  "file-download.js", "math-preview.js", "list-outline.js", "cross-references.js", "references.js",
  "content-check.js", "versions.js",
]);
const plain = value => JSON.parse(JSON.stringify(value));

test("las operaciones de tabla son puras y mantienen una matriz rectangular", () => {
  const base = T.createTable(2, 2);
  const filled = T.writeTableCell(base, 1, 1, "x");
  const reordered = T.moveTableRow(filled, 1, 0);
  const added = T.insertTableColumn(T.insertTableRow(reordered, 1), 1);
  const aligned = T.alignTableColumn(added, 2, "r");
  assert.deepEqual(plain(aligned.rows), [["", "", "x"], ["", "", ""], ["", "", ""]]);
  assert.deepEqual(Array.from(aligned.columns, column => column.align), ["l", "l", "r"]);
  assert.deepEqual(plain(T.deleteTableColumn(T.deleteTableRow(aligned, 1), 0).rows), [["", "x"], ["", ""]]);
  assert.equal(base.rows[1][1], "");
  const max = T.createTable(1000, 999);
  assert.equal(max.rows.length, 100);
  assert.equal(max.columns.length, 20);
  assert.equal(T.insertTableRow(max, 2), max);
  assert.equal(T.insertTableColumn(max, 2), max);
});

test("pegar una matriz desde una celda amplía la tabla y limita el tamaño", () => {
  const base = T.createTable(1, 1);
  const pasted = T.pasteTableMatrix(base, [["α", ""] , ["b", "c"]], 1, 1);
  assert.deepEqual(plain(pasted.table.rows), [["", "", ""], ["", "α", ""], ["", "b", "c"]]);
  assert.equal(pasted.rows, 2);
  assert.equal(pasted.columns, 2);
  const capped = T.pasteTableMatrix(base, [["x", "y"], ["z"]], 99, 19);
  assert.equal(capped.rows, 1);
  assert.equal(capped.columns, 1);
  assert.equal(capped.table.rows[99][19], "x");
  const clip = text => ({ getData: type => type === "text/plain" ? text : "" });
  assert.deepEqual(plain(T.tableClipboard(clip("a\tb\r\nc\td\r\n"))), [["a", "b"], ["c", "d"]]);
  assert.equal(T.tableClipboard(clip("texto normal\nen dos líneas")), null);
});

test("el borrador v9 migra a v10 y la tabla se sanea y se conserva en el historial", () => {
  const raw = { version: 9, metadata: { title: "Apuntes" }, blocks: [{ id: "b00000001", type: "table",
    title: "Mediciones", label: "tab:mediciones", table: {
      columns: [{ align: "r", ruleBefore: true }, { align: "x" }],
      rows: [["a", 3], ["b"], ["c", "$x$", "\\textbf{y}"]],
      header: false, rules: "otro", placement: "H", invalid: true,
    } }] };
  const normalized = T.normalizeDraft(raw);
  const table = normalized.blocks[0].table;
  assert.equal(normalized.version, T.DRAFT_VERSION);
  assert.equal(normalized.migratedFrom, 9);
  assert.equal(table.columns[0].ruleBefore, true);
  assert.equal(table.columns[1].align, "l");
  assert.deepEqual(plain(table.rows), [["a", "", ""], ["b", "", ""], ["c", "$x$", "\\textbf{y}"]]);
  assert.equal(table.header, false);
  assert.equal(table.rules, "booktabs");
  assert.equal(table.placement, "htbp");
  assert.equal(table.invalid, undefined);
  const before = T.documentSnapshot(normalized);
  const newTable = T.writeTableCell(table, 1, 2, "nuevo");
  const after = T.documentSnapshot({ ...normalized, blocks: T.updateBlock(normalized.blocks, [0], { table: newTable }) });
  assert.match(T.describeDiff(T.diffDocuments(before, after)), /Fila 2, columna 3: .*nuevo/);
  assert.equal(before.blocks[0].table.rows[1][2], "");
});

test("las tablas generan los tres estilos, conservan la celda literal y numeran pies y etiquetas", () => {
  const model = { ...T.createTable(2, 2),
    columns: [{ align: "c", ruleBefore: false }, { align: "r", ruleBefore: true }],
    rows: [["Cabecera & literal", "$x$"], ["\\textbf{y}", "50\\%"]] };
  const block = { type: "table", title: "A & B", label: "tab:datos", table: model };
  const floated = T.blockToLatex(block);
  assert.ok(floated.includes("\\caption{A \\& B}\n\\label{tab:datos}\n\\begin{tabular}{c|r}"));
  assert.ok(floated.includes("Cabecera & literal & $x$"));
  assert.ok(floated.includes("\\textbf{y} & 50\\%"));
  for (const command of ["toprule", "midrule", "bottomrule"]) assert.ok(floated.includes("\\" + command));
  assert.match(T.generateLatex({ blocks: [block] }), /\\usepackage\{booktabs\}/);
  const grid = { ...block, table: { ...model, rules: "grid" } };
  assert.match(T.blockToLatex(grid), /\\begin\{tabular\}\{\|c\|r\|\}\n\\hline/);
  assert.doesNotMatch(T.generateLatex({ blocks: [grid] }), /\\usepackage\{booktabs\}/);
  const none = { ...block, table: { ...model, rules: "none" } };
  assert.doesNotMatch(T.blockToLatex(none), /\\(?:hline|toprule|midrule|bottomrule)/);
  const nested = T.blockToLatex({ type: "theorem", content: "Ejemplo", children: [block] });
  assert.match(nested, /\\begin\{center\}\n\\refstepcounter\{table\}\n\\label\{tab:datos\}/);
  assert.doesNotMatch(nested, /\\begin\{table\}/);
  assert.doesNotMatch(T.blockToLatex({ ...block, label: "" }, { parentType: "itemize" }), /\\refstepcounter/);
  assert.equal(T.referenceTargets({ blocks: [block] })[0].word, "Tabla");
});

test("la comprobación previa sitúa los separadores literales y saltos de fila en sus celdas", () => {
  const table = { ...T.createTable(2, 2), rows: [["Un & suelto", "Un \\& permitido"], ["$a & b$", "x \\\\ y"]] };
  const warnings = T.checkBlock({ type: "table", table });
  assert.deepEqual(Array.from(warnings.filter(item => item.code.startsWith("table-")), item => [item.code, item.cellRow, item.cellColumn]),
    [["table-ampersand", 1, 1], ["table-row-break", 2, 2]]);
});

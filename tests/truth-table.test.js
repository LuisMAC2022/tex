import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes([
  "block-types.js", "block-tree.js", "references.js", "completion.js", "templates.js", "truth-table.js",
]);
const plain = value => JSON.parse(JSON.stringify(value));
const evaluate = (formula, values) => T.evalTruth(T.parseTruthFormula(formula).ast, values);

test("las fórmulas respetan precedencia, implicación por la derecha y equivalencias conocidas", () => {
  const parsed = T.parseTruthFormula("\\lnot p \\land q \\lor r \\oplus s \\to t \\iff u").ast;
  assert.equal(parsed.op, "iff");
  assert.equal(parsed.left.op, "implies");
  assert.equal(parsed.left.left.op, "xor");
  assert.equal(parsed.left.left.left.op, "or");
  assert.equal(parsed.left.left.left.left.op, "and");
  assert.equal(parsed.left.left.left.left.left.op, "not");
  assert.equal(evaluate("p → q → r", { p: false, q: false, r: false }), true);
  assert.equal(evaluate("(p \\to q) \\rightarrow r", { p: false, q: false, r: false }), false);
  for (const p of [true, false]) for (const q of [true, false]) {
    assert.equal(evaluate("p \\implies q", { p, q }), evaluate("\\neg p \\vee q", { p, q }));
  }
});

test("el analizador reconoce las grafías de los conectivos y localiza los errores", () => {
  const values = { p: true, q: false, p_1: false };
  for (const operator of ["\\land", "\\wedge", "∧"]) assert.equal(evaluate("p " + operator + " q", values), false);
  for (const operator of ["\\lor", "\\vee", "∨", "\\oplus", "\\veebar", "⊕"]) assert.equal(evaluate("p " + operator + " q", values), true);
  for (const operator of ["\\leftrightarrow", "\\iff", "↔"]) assert.equal(evaluate("p " + operator + " q", values), false);
  for (const operator of ["\\lnot", "\\neg", "¬", "~"]) assert.equal(evaluate(operator + " p_{1}", values), true);
  assert.equal(evaluate("\\top \\land \\bot", values), false);
  assert.throws(() => T.parseTruthFormula("p \\to (q"), /paréntesis abierto en la posición 7/);
  assert.throws(() => T.parseTruthFormula("p_"), /Subíndice incompleto en la posición 2/);
  assert.throws(() => T.parseTruthFormula("p \\tal q"), /Operador desconocido.*posición 3/);
  assert.throws(() => T.parseTruthFormula("pq"), /operador en la posición 2/);
});

test("la tabla de p y q enumera primero todo verdadero y conserva la fuente en el borrador", () => {
  const table = T.createTruthTable({ formulas: ["p \\land q"] });
  assert.deepEqual(plain(table.rows), [
    ["$p$", "$q$", "$p \\land q$"], ["V", "V", "V"], ["V", "F", "F"], ["F", "V", "F"], ["F", "F", "F"],
  ]);
  assert.deepEqual(plain(table.columns), [
    { align: "c", ruleBefore: false }, { align: "c", ruleBefore: false }, { align: "c", ruleBefore: true },
  ]);
  assert.equal(table.rules, "booktabs");
  assert.deepEqual(plain(table.truth), { formulas: ["p \\land q"], variables: ["p", "q"], values: "VF", subformulas: false });
  const draft = T.normalizeDraft({ version: 10, metadata: {}, blocks: [{ type: "table", table }] });
  assert.deepEqual(plain(draft.blocks[0].table), plain(table));
  assert.equal(T.truthCellsChanged(table), false);
  assert.equal(T.truthCellsChanged(T.writeTableCell(table, 1, 2, "Manual")), true);
});

test("las subfórmulas siguen la evaluación y la tabla respeta el orden y los límites", () => {
  const table = T.createTruthTable({ formulas: ["~p ∧ (q ∨ r)"], variables: ["r", "p", "q"], values: "10", subformulas: true });
  assert.deepEqual(plain(table.rows[0]), ["$r$", "$p$", "$q$", "$\\lnot p$", "$q \\lor r$", "$\\lnot p \\land (q \\lor r)$"]);
  assert.deepEqual(plain(table.rows[1]), ["1", "1", "1", "0", "1", "0"]);
  assert.equal(table.rows.length, 9);
  assert.equal(T.createTruthTable({ formulas: ["a∧b∧c∧d∧e"] }).rows.length, 33);
  assert.throws(() => T.createTruthTable({ formulas: ["a∧b∧c∧d∧e∧f"] }), /hasta cinco variables/);
  assert.throws(() => T.createTruthTable({ formulas: Array(20).fill("p") }), /más de 20 columnas/);
  assert.equal(T.slashCompletions({ value: "/verdad", selectionStart: 7, selectionEnd: 7 }).entries[0].kind, "truth");
});

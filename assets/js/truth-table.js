(function (T) {
  "use strict";

  const operators = {
    "\\lnot": "not", "\\neg": "not", "¬": "not", "~": "not",
    "\\land": "and", "\\wedge": "and", "∧": "and",
    "\\lor": "or", "\\vee": "or", "∨": "or",
    "\\oplus": "xor", "\\veebar": "xor", "⊕": "xor",
    "\\to": "implies", "\\rightarrow": "implies", "\\implies": "implies", "→": "implies",
    "\\leftrightarrow": "iff", "\\iff": "iff", "↔": "iff",
    "\\top": "true", "\\bot": "false",
  };
  const latex = { not: "\\lnot", and: "\\land", or: "\\lor", xor: "\\oplus", implies: "\\to", iff: "\\leftrightarrow" };
  const precedence = { iff: 1, implies: 2, xor: 3, or: 4, and: 5, not: 6 };
  const evaluateBinary = {
    and: (a, b) => a && b, or: (a, b) => a || b, xor: (a, b) => a !== b,
    implies: (a, b) => !a || b, iff: (a, b) => a === b,
  };

  function tokenize(source) {
    const pattern = /\s+|\\[a-zA-Z]+|[¬~∧∨⊕→↔()]|(\p{L})(?:_(?:\{([\p{L}\p{N}]+)\}|([\p{L}\p{N}]+)))?/uy;
    const tokens = [];
    while (pattern.lastIndex < source.length) {
      const position = pattern.lastIndex + 1, match = pattern.exec(source);
      if (!match) throw new Error("Símbolo inesperado en la posición " + position + ".");
      const [raw, letter, braced, bare] = match;
      if (!raw.trim()) continue;
      if (letter) {
        const sub = braced || bare;
        if (!sub && source[pattern.lastIndex] === "_") {
          throw new Error("Subíndice incompleto en la posición " + (pattern.lastIndex + 1) + ".");
        }
        tokens.push({ kind: "variable", position, name: letter + (sub ? "_" + sub : "") });
      } else {
        if (raw.startsWith("\\") && !Object.hasOwn(operators, raw)) {
          throw new Error("Operador desconocido " + raw + " en la posición " + position + ".");
        }
        tokens.push({ kind: operators[raw] || raw, position });
      }
    }
    tokens.push({ kind: "end", position: source.length + 1 });
    return tokens;
  }

  function parseTruthFormula(source) {
    const tokens = tokenize(source), variables = new Set();
    let cursor = 0;
    function expression(minimum = 1) {
      let left = primary();
      while (Object.hasOwn(evaluateBinary, tokens[cursor].kind) && precedence[tokens[cursor].kind] >= minimum) {
        const op = tokens[cursor++].kind;
        const right = expression(precedence[op] + (op === "implies" ? 0 : 1));
        left = { op, left, right };
      }
      return left;
    }
    function primary() {
      const token = tokens[cursor++];
      if (token.kind === "not") return { op: "not", operand: primary() };
      if (token.kind === "variable") {
        variables.add(token.name);
        return { op: "variable", name: token.name };
      }
      if (token.kind === "true" || token.kind === "false") return { op: "constant", value: token.kind === "true" };
      if (token.kind === "(") {
        const value = expression();
        if (tokens[cursor].kind !== ")") {
          throw new Error("Falta cerrar el paréntesis abierto en la posición " + token.position + ".");
        }
        cursor++;
        return value;
      }
      throw new Error("Se esperaba una variable, constante o paréntesis en la posición " + token.position + ".");
    }
    const ast = expression();
    if (tokens[cursor].kind !== "end") {
      throw new Error("Se esperaba un operador en la posición " + tokens[cursor].position + ".");
    }
    return { ast, variables: [...variables] };
  }

  function evalTruth(ast, values) {
    if (ast.op === "variable") return values[ast.name];
    if (ast.op === "constant") return ast.value;
    if (ast.op === "not") return !evalTruth(ast.operand, values);
    return evaluateBinary[ast.op](evalTruth(ast.left, values), evalTruth(ast.right, values));
  }

  function variableLatex(name) {
    const [letter, sub] = name.split("_");
    return letter + (sub ? "_" + (sub.length === 1 ? sub : "{" + sub + "}") : "");
  }

  function formulaLatex(ast, minimum = 0) {
    if (ast.op === "variable") return variableLatex(ast.name);
    if (ast.op === "constant") return ast.value ? "\\top" : "\\bot";
    const level = precedence[ast.op], rightAssociative = ast.op === "implies";
    const text = ast.op === "not" ? latex.not + " " + formulaLatex(ast.operand, level) :
      formulaLatex(ast.left, level + Number(rightAssociative)) + " " + latex[ast.op] + " " +
      formulaLatex(ast.right, level + Number(!rightAssociative));
    return level < minimum ? "(" + text + ")" : text;
  }

  function subexpressions(nodes) {
    const seen = new Map();
    function visit(node, root = false) {
      if (!root && node.op === "variable") return;
      if (node.operand) visit(node.operand);
      if (node.left) { visit(node.left); visit(node.right); }
      seen.set(formulaLatex(node), node);
    }
    nodes.forEach(node => visit(node, true));
    return [...seen.values()];
  }

  function createTruthTable({ formulas, variables = [], values = "VF", subformulas = false }) {
    if (!formulas.length) throw new Error("Escribe al menos una fórmula.");
    const detected = new Set();
    const nodes = formulas.map((source, index) => {
      try {
        const { ast, variables } = parseTruthFormula(source);
        variables.forEach(variable => detected.add(variable));
        return ast;
      } catch (error) {
        throw new Error("Fórmula " + (index + 1) + ". " +
          (error instanceof RangeError ? "La fórmula tiene demasiados niveles." : error.message));
      }
    });
    if (detected.size > 5) throw new Error("La tabla de verdad admite hasta cinco variables.");
    const order = [...new Set(variables.filter(variable => detected.has(variable)).concat([...detected]))];
    const expressions = subformulas ? subexpressions(nodes) : nodes;
    const columns = order.length + expressions.length;
    if (columns > T.TABLE_MAX_COLUMNS) throw new Error("La tabla quedaría con más de 20 columnas.");
    const table = T.createTable(1, columns);
    table.columns = table.columns.map((_, i) => ({ align: "c", ruleBefore: i === order.length }));
    table.rows[0] = order.map(variableLatex).concat(expressions.map(node => formulaLatex(node))).map(text => "$" + text + "$");
    const style = values === "10" ? "10" : "VF";
    const token = value => style[value ? 0 : 1];
    for (let mask = 2 ** order.length - 1; mask >= 0; mask--) {
      const assignment = Object.fromEntries(order.map((name, i) => [name, Boolean(mask & (1 << (order.length - i - 1)))]));
      table.rows.push(order.map(name => token(assignment[name])).concat(expressions.map(node => token(evalTruth(node, assignment)))));
    }
    table.truth = { formulas: [...formulas], variables: order, values: style, subformulas: Boolean(subformulas) };
    return table;
  }

  function truthCellsChanged(table) {
    if (!table.truth) return false;
    try { return JSON.stringify(table.rows) !== JSON.stringify(createTruthTable(table.truth).rows); }
    catch { return true; }
  }

  function createTruthDialog(doc, { apply, announce }) {
    const dialog = doc.querySelector("#truth-dialog");
    const field = dialog.querySelector("#truth-formulas"), list = dialog.querySelector("#truth-variable-order");
    const include = dialog.querySelector("#truth-subformulas"), values = dialog.querySelector("#truth-values");
    const status = dialog.querySelector("#truth-status"), submit = dialog.querySelector("#truth-create");
    let original, order, generated, origin, applied;

    function paint() {
      const formulas = field.value.split(/\r\n?|\n/).filter(line => line.trim());
      generated = null;
      try {
        generated = createTruthTable({ formulas, variables: order, values: values.value, subformulas: include.checked });
        order = generated.truth.variables;
        status.textContent = (generated.rows.length - 1) + " filas de valores · " + generated.columns.length + " columnas";
      } catch (error) { status.textContent = error.message; }
      submit.disabled = !generated;
      list.replaceChildren();
      order.forEach((variable, index) => {
        const item = doc.createElement("li");
        item.append(variable);
        list.append(item);
        for (const [offset, verb, icon] of [[-1, "Subir", "↑"], [1, "Bajar", "↓"]]) {
          const button = doc.createElement("button"), next = index + offset;
          button.type = "button";
          button.textContent = icon;
          button.dataset.move = offset;
          button.setAttribute("aria-label", verb + " " + variable);
          button.disabled = next < 0 || next >= order.length;
          button.addEventListener("click", () => {
            [order[index], order[next]] = [order[next], order[index]];
            paint();
            const target = list.children[next];
            (target.querySelector('[data-move="' + offset + '"]:enabled') || target.querySelector("button:enabled"))?.focus();
          });
          item.append(button);
        }
      });
    }

    for (const control of [field, include, values]) control.addEventListener("input", paint);
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => { if (!applied) origin?.focus(); });
    submit.addEventListener("click", () => {
      if (!generated) return;
      if (original && truthCellsChanged(original) && !doc.defaultView.confirm("¿Regenerar y reemplazar las celdas editadas?")) return;
      applied = true;
      dialog.close();
      apply(generated, original);
      announce(original ? "Tabla de verdad regenerada." : "Tabla de verdad lista para incorporar.");
    });
    return function open(existing = null) {
      if (dialog.open) return;
      original = existing;
      origin = doc.activeElement;
      applied = false;
      const truth = existing?.truth;
      order = [...(truth?.variables || [])];
      field.value = truth?.formulas.join("\n") || "";
      include.checked = truth?.subformulas === true;
      values.value = truth?.values || "VF";
      submit.textContent = existing ? "Regenerar" : "Crear tabla";
      paint();
      dialog.showModal();
      field.focus();
    };
  }

  Object.assign(T, { parseTruthFormula, evalTruth, createTruthTable, truthCellsChanged, createTruthDialog });
})(globalThis.TexNotes);

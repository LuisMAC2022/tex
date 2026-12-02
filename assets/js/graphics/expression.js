/** Parser acotado de expresiones reales con variables autorizadas. No ejecuta código. */
(function (T) {
  "use strict";
  const functions = Object.freeze({
    sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt,
    abs: Math.abs, exp: Math.exp, log: Math.log,
  });
  const constants = { pi: Math.PI, e: Math.E };
  const precedence = { "+": 10, "-": 10, "*": 20, "/": 20, "^": 30 };
  function parseGraphicExpression(input, variables = ["x"]) {
    if (typeof input !== "string" || input.length > 240) throw new Error("Usa una expresión de hasta 240 caracteres.");
    const source = input.trim(), tokens = [];
    const token = /\s*(?:(\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|([a-z]+)|([+*/^()-]))/y;
    while (token.lastIndex < source.length) {
      const start = token.lastIndex, match = token.exec(source);
      if (!match) throw new Error("Símbolo no admitido en la columna " + (start + 1) + ".");
      if (tokens.length >= 128) throw new Error("La expresión es demasiado larga.");
      const value = match[1] === undefined ? match[2] || match[3] : Number(match[0].trim());
      if (typeof value === "number" && !Number.isFinite(value)) throw new Error("Usa números finitos.");
      tokens.push(value);
    }
    let i = 0;
    function take(expected) {
      if (tokens[i] !== expected) throw new Error("Falta «" + expected + "» en la expresión.");
      i++;
    }
    function parse(minimum, depth) {
      if (depth > 32) throw new Error("Reduce el anidamiento de la expresión.");
      const head = tokens[i++];
      let node;
      if (typeof head === "number") node = { kind: "number", value: head };
      else if (variables.includes(head)) node = { kind: "variable", name: head };
      else if (Object.hasOwn(constants, head)) node = { kind: "number", value: constants[head] };
      else if (head === "(") { node = parse(0, depth + 1); take(")"); }
      else if (head === "+" || head === "-") node = { kind: "unary", op: head, arg: parse(25, depth + 1) };
      else if (Object.hasOwn(functions, head)) {
        take("("); node = { kind: "call", name: head, arg: parse(0, depth + 1) }; take(")");
      } else throw new Error(head === undefined ? "Falta una expresión." : "Nombre o símbolo no admitido: " + head + ".");
      while (Object.hasOwn(precedence, tokens[i]) && precedence[tokens[i]] >= minimum) {
        const op = tokens[i++], threshold = precedence[op] + (op === "^" ? 0 : 1);
        node = { kind: "binary", op, left: node, right: parse(threshold, depth + 1) };
      }
      return node;
    }
    const ast = parse(0, 0);
    if (i !== tokens.length) throw new Error("Escribe la multiplicación con *.");
    return ast;
  }

  function sampleGraphicExpression(ast, x, y = NaN) {
    const breaks = [];
    function evaluate(node) {
      if (node.kind === "variable") return node.name === "y" ? y : x;
      if (node.kind === "number") return node.value;
      if (node.kind === "unary") {
        const arg = evaluate(node.arg);
        return node.op === "-" ? -arg : arg;
      }
      if (node.kind === "call") {
        const arg = evaluate(node.arg);
        if (node.name === "tan") {
          breaks.push(Math.floor((arg + Math.PI / 2) / Math.PI));
          if (Math.abs(Math.cos(arg)) < 1e-10) return NaN;
        }
        return functions[node.name](arg);
      }
      const a = evaluate(node.left), b = evaluate(node.right);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
      if (node.op === "+") return a + b;
      if (node.op === "-") return a - b;
      if (node.op === "*") return a * b;
      if (node.op === "/") { breaks.push(Math.sign(b)); return b === 0 ? NaN : a / b; }
      if (b < 0) breaks.push(Math.sign(a));
      return Math.pow(a, b);
    }
    const value = evaluate(ast);
    return { value, branch: breaks.join(",") };
  }
  Object.assign(T, { parseGraphicExpression, sampleGraphicExpression });
})(globalThis.TexNotes);

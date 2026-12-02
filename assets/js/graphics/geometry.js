/** Plantillas 2D y geometría compartida por SVG y LaTeX. */
(function (T) {
  "use strict";
  const presets = Object.freeze({
    plot2d: { label: "Funciones", input: "x^2\nx+1", hint: "Una función de x por línea (hasta cuatro). Ej.: x^2 o sin(x)." },
    area: { label: "Área bajo una curva", input: "x^2", hint: "Una función de x. Se sombrea hasta y = 0 en el intervalo indicado." },
    tangent: { label: "Tangente", input: "x^2", hint: "Una función de x. Indica la abscisa y la pendiente explícita." },
    vectors: { label: "Vectores", input: "0,0;2,1\n0,0;-1,2", hint: "Un vector por línea: x inicial,y inicial;x final,y final (hasta ocho)." },
    polygon: { label: "Polígono", input: "-2,-1\n2,-1\n0,2", hint: "Un vértice x,y por línea. El polígono se cierra solo (3 a 12 puntos)." },
  });
  for (const preset of Object.values(presets)) Object.freeze(preset);
  const DEFAULT_VIEW = { xmin: -3, xmax: 3, ymin: -2, ymax: 9 };
  const limit = 1000, samples = 160;
  const COLOR = Object.freeze(["blue", "red", "teal", "violet"]);
  const format = n => String(Number(n.toFixed(6)));
  const defaultNumber = (n, fallback) => typeof n === "number" && Number.isFinite(n) ? n : fallback;

  function normalizeGraphicParams(data = {}) {
    const preset = Object.hasOwn(presets, data.preset) ? data.preset : "plot2d";
    const viewport = Object.fromEntries(Object.entries(DEFAULT_VIEW).map(([key, fallback]) =>
      [key, defaultNumber(data.viewport?.[key], fallback)]));
    const result = { preset, viewport, input: typeof data.input === "string" ? data.input.slice(0, 2001) : presets[preset].input };
    if (preset === "area") result.interval = {
      min: defaultNumber(data.interval?.min, -1), max: defaultNumber(data.interval?.max, 2),
    };
    if (preset === "tangent") {
      result.x0 = defaultNumber(data.x0, 1);
      result.slope = defaultNumber(data.slope, 2);
    }
    return result;
  }

  function inRange(n) { return Number.isFinite(n) && Math.abs(n) <= limit; }
  function ordered(low, high) { return inRange(low) && inRange(high) && high - low >= 0.0001; }
  function parsePoint(input) {
    const coords = input?.split(",") || [];
    if (coords.length !== 2 || !coords.every(value => /^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?\s*$/i.test(value))) {
      throw new Error("Usa coordenadas numéricas en forma x,y.");
    }
    const point = coords.map(Number);
    if (!point.every(inRange)) throw new Error("Cada coordenada debe estar entre −1000 y 1000.");
    return point;
  }

  function sampleCurve(ast, low, high, view) {
    const segments = [];
    let segment = [], previous = null;
    const close = () => { if (segment.length > 1) segments.push(segment); segment = []; };
    const range = view.ymax - view.ymin;
    function read(x) {
      const {value, branch} = T.sampleGraphicExpression(ast, x);
      return {x, value, branch, valid: Number.isFinite(value) && Math.abs(value) <= 10000 &&
        value >= view.ymin - range * 2 && value <= view.ymax + range * 2};
    }
    for (let i = 0; i <= samples; i++) {
      const sample = read(low + i * (high - low) / samples);
      if (!sample.valid) { close(); previous = null; continue; }
      if (previous) {
        const mid = read((previous.x + sample.x) / 2);
        if (!mid.valid || mid.branch !== previous.branch || sample.branch !== mid.branch ||
            Math.abs(mid.value - (previous.value + sample.value) / 2) > range * .35) close();
      }
      segment.push([sample.x, sample.value]);
      previous = sample;
    }
    close();
    return segments;
  }

  function resolveGraphicGeometry(data) {
    const g = normalizeGraphicParams(data), v = g.viewport, error = message => ({ error: message, viewport: v, shapes: [] });
    if (!ordered(v.xmin, v.xmax) || !ordered(v.ymin, v.ymax)) return error("Los límites deben crecer y estar entre −1000 y 1000.");
    if (g.input.length > 2000) return error("Acorta la entrada a 2000 caracteres.");
    const rows = g.input.split(/\r?\n/).map(row => row.trim()).filter(Boolean);
    const shapes = [];
    if (!rows.length) return error("Escribe los datos del gráfico.");
    try {
      if (g.preset === "vectors") {
        if (rows.length > 8) throw new Error("Usa hasta ocho vectores.");
        for (const [i,row] of rows.entries()) {
          const ends = row.split(";");
          if (ends.length !== 2) throw new Error("Separa los dos extremos de cada vector con ;.");
          const points = ends.map(parsePoint);
          if (points[0].every((n,k) => n === points[1][k])) throw new Error("Los extremos de un vector deben ser distintos.");
          shapes.push({ kind: "arrow", color: COLOR[i % COLOR.length], points });
        }
      } else if (g.preset === "polygon") {
        if (rows.length < 3 || rows.length > 12) throw new Error("Usa entre tres y doce vértices.");
        shapes.push({ kind: "polygon", color: COLOR[0], points: rows.map(parsePoint) });
      } else {
        if (rows.length > (g.preset === "plot2d" ? 4 : 1)) throw new Error("Reduce el número de funciones.");
        const asts = rows.map(T.parseGraphicExpression);
        for (const [i, ast] of asts.entries()) {
          const segments = sampleCurve(ast, v.xmin, v.xmax, v);
          if (!segments.length) throw new Error("La función " + (i + 1) + " no tiene tramos visibles en estos límites.");
          for (const points of segments) shapes.push({ kind: "line", color: COLOR[i], points });
        }
        if (g.preset === "area") {
          const { min, max } = g.interval;
          if (!ordered(min, max) || min < v.xmin || max > v.xmax) throw new Error("El intervalo del área debe quedar dentro de los límites de x.");
          const segments = sampleCurve(asts[0], min, max, v);
          if (!segments.length) throw new Error("No hay un área visible en ese intervalo.");
          const regions = segments.map(points => ({ kind: "region", color: COLOR[0],
            points: [[points[0][0], 0], ...points, [points.at(-1)[0],0]] }));
          shapes.unshift(...regions);
        }
        if (g.preset === "tangent") {
          if (!inRange(g.x0) || g.x0 < v.xmin || g.x0 > v.xmax || !inRange(g.slope)) throw new Error("Indica una abscisa visible y una pendiente entre −1000 y 1000.");
          const {value} = T.sampleGraphicExpression(asts[0], g.x0);
          if (!Number.isFinite(value) || value < v.ymin || value > v.ymax) throw new Error("El punto de tangencia queda fuera de la vista.");
          const span = Math.min(v.xmax-v.xmin, (v.ymax-v.ymin) / Math.max(1, Math.abs(g.slope)));
          const coords = [Math.max(v.xmin,g.x0-span), Math.min(v.xmax,g.x0+span)];
          shapes.push({ kind:"dashed", color:COLOR[1], points:coords.map(x=>[x, value + g.slope*(x-g.x0)]) });
          shapes.push({ kind:"dot", color:COLOR[1], points:[[g.x0,value]] });
        }
      }
    } catch (problem) { return error(problem.message); }
    return { error: "", viewport: v, shapes };
  }

  function graphicGeometryToLatex({viewport: v, shapes, error}) {
    if (error) return "";
    const coord = ([x,y]) => "(" + format(x) + "," + format(y) + ")";
    const axis = keys => keys.map(key => key + "=" + format(v[key])).join(",");
    const lines = shapes.map(({kind, color, points}) => {
      if (kind === "arrow") return "\\draw[->,thick," + color + "] (axis cs:" + coord(points[0]).slice(1,-1) +
        ") -- (axis cs:" + coord(points[1]).slice(1,-1) + ");";
      const styles = { line: "no marks,thick", dashed: "no marks,thick,dashed", region: "draw=none,fill opacity=.22,fill=" + color,
        polygon: "no marks,thick,fill opacity=.12,fill=" + color, dot: "only marks,mark=*" };
      const cycle = kind === "region" ? " \\closedcycle" : "";
      const vertices = kind === "polygon" ? [...points, points[0]] : points;
      return "\\addplot[" + color + "," + styles[kind] + ",forget plot] coordinates {" + vertices.map(coord).join(" ") + "}" + cycle + ";";
    });
    return ["\\begin{tikzpicture}", "\\begin{axis}[width=\\linewidth,height=.7\\linewidth,axis lines=middle,enlargelimits=false," +
      axis(["xmin", "xmax", "ymin", "ymax"]) + "]", ...lines, "\\end{axis}", "\\end{tikzpicture}"].join("\n");
  }
  Object.assign(T, { GRAPHIC_PRESETS: presets, normalizeGraphicParams, resolveGraphicGeometry, graphicGeometryToLatex });
})(globalThis.TexNotes);

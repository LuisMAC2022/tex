import assert from "node:assert/strict";
import test from "node:test";
import { loadTexNotes } from "./load-app.mjs";

const T = await loadTexNotes(undefined);
const body = String.raw`\begin{tikzpicture}
  % conserva $ _ &
  \draw (0,0) -- (1,1);
\end{tikzpicture}`;
const graphic = { type: "graphic", content: body, title: "A & B", label: "fig:diagonal",
  graphic: { schema: 1, libraries: { tikz: ["calc", "arrows.meta", "calc"] } } };
const packages = (...ids) => ({ rules:1, engine:"pdflatex", native:{}, files:[],
  declared:ids.map(id => ({id, source:"ctan", enabled:true, options:[]})) });
const state = (blocks, ids = ["tikz"]) => ({metadata:{title:"Figuras"}, blocks, packages:packages(...ids)});

test("el bloque TikZ conserva código, bibliotecas, etiqueta y posición en el mapa", () => {
  const snapshot = state([graphic, { ...graphic, label:"fig:otro" }]);
  const result = T.generateLatex(snapshot);
  assert.ok(result.includes(body));
  assert.ok(result.includes(String.raw`\caption{A \& B}`));
  assert.ok(result.includes(String.raw`\label{fig:diagonal}`));
  assert.equal(result.match(/\\usetikzlibrary\{arrows\.meta,calc\}/g)?.length, 1);
  const {lines} = T.latexWithLineMap(snapshot);
  const row = result.split("\n").findIndex(line => line.includes("% conserva")) + 1;
  assert.equal(String(lines.get(row)), "0");
});

test("un gráfico no flota dentro de un teorema y comparte numeración con imágenes", () => {
  const nested = {type:"theorem", content:"Un teorema.", children:[{ ...graphic, title:"" }]};
  const snapshot = state([{type:"image",content:"test.pdf",title:"Imagen"}, nested]);
  const result = T.generateLatex(snapshot);
  assert.equal(result.match(/\\begin\{figure\}/g)?.length, 1);
  assert.ok(result.includes(String.raw`\refstepcounter{figure}`));
  assert.equal(T.referenceTargets(snapshot)[0].number, 2);
});

test("migrar un documento v10 no altera su TeX; las copias del gráfico son profundas", () => {
  const old = {version:10, ...state([{type:"text",id:"b87654321",content:"Texto."}], [])};
  const migrated = T.normalizeDraft(old);
  assert.equal(migrated.version, 11);
  assert.equal(T.generateLatex(migrated), T.generateLatex(old));
  const original = T.normalizeBlocks([graphic]);
  const duplicated = T.duplicateBlock(original, [0]).blocks;
  assert.notEqual(duplicated[0].id, duplicated[1].id);
  assert.equal(duplicated[1].label, undefined);
  assert.notEqual(duplicated[0].graphic.libraries.tikz, duplicated[1].graphic.libraries.tikz);
  assert.deepEqual(T.normalizeBlocks(original), original);
});

test("los paquetes faltantes y bibliotecas inválidas bloquean exportación desde el editor", () => {
  const plots = {...graphic, graphic:{schema:1, usePgfplots:true, libraries:{ pgfplots:["fillbetween"] }}};
  assert.match(T.graphicExportProblem(state([plots])), /pgfplots/);
  assert.equal(T.graphicExportProblem(state([plots], ["pgfplots", "tikz"])), "");
  assert.throws(() => T.generateLatex(state([plots]), {safe:true}), /modo seguro/);
  assert.match(T.graphicExportProblem(state([{...plots, graphic:{schema:1,libraries:{tikz:["external"]}}}])), /external/);
  const code = T.generateLatex(state([plots], ["pgfplots", "tikz"]));
  assert.ok(code.indexOf(String.raw`\usepackage{tikz}`) < code.indexOf(String.raw`\usepackage{pgfplots}`));
  assert.match(code, /\\usepgfplotslibrary\{fillbetween\}/);
});

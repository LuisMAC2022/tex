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
  assert.equal(result.match(/\\usetikzlibrary\{arrows\.meta,babel,calc\}/g)?.length, 1);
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

test("el parser respeta precedencia, potencia asociativa, radianes y logaritmo natural", () => {
  const value = exp => T.sampleGraphicExpression(T.parseGraphicExpression(exp), 2).value;
  assert.equal(value("-x^2 + 2^3^2"), 508);
  assert.equal(value("2^-2"), .25);
  assert.equal(value("log(e)+sin(pi/2)"), 2);
  assert.equal(Number.isNaN(value("sqrt(-1)")), true);
  for (const bad of ["2x","x.toString()", "window", "constructor(x)", "(".repeat(40)+"x"+")".repeat(40)]) {
    assert.throws(() => T.parseGraphicExpression(bad));
  }
});

test("la geometría corta polos y no interpola al otro lado del dominio", () => {
  const viewport={xmin:-2,xmax:2,ymin:-15,ymax:15};
  for (const [input,pole] of [["1/(x-.11)",.11],["tan(x)",Math.PI/2],["1/(x-.11)^2",.11]]) {
    const {shapes,error}=T.resolveGraphicGeometry({input,viewport});
    assert.equal(error, "");
    assert.ok(shapes.length > 1);
    assert.ok(shapes.every(({points}) => !(points[0][0] < pole && points.at(-1)[0] > pole)));
  }
  const root = T.resolveGraphicGeometry({input:"sqrt(x)",viewport});
  assert.ok(root.shapes.every(s => s.points.every(([x,y]) => x>=0 && y>=0)));
});

test("las cinco plantillas producen geometría finita y TeX sin copiar la expresión", () => {
  for (const preset of ["plot2d","area","tangent","vectors","polygon"]) {
    const graph={schema:1,mode:"structured",preset};
    const {shapes,error}=T.resolveGraphicGeometry(graph);
    assert.equal(error,"",preset);
    assert.ok(shapes.length>0);
    assert.ok(shapes.every(s=>s.points.every(p=>p.every(Number.isFinite))));
    const block=T.normalizeBlock({type:"graphic",content:"NO PERSISTIR",graphic:graph});
    assert.equal(block.content,"");
    const tex=T.generateLatex(state([block],["tikz","pgfplots"]));
    assert.match(tex,/\\begin\{axis\}/);
    assert.doesNotMatch(tex,/NO PERSISTIR|x\^2/);
  }
  assert.match(T.resolveGraphicGeometry({preset:"tangent",input:"x",slope:1001}).error,/pendiente/i);
  assert.match(T.resolveGraphicGeometry({preset:"area",interval:{min:-7,max:2}}).error,/intervalo/i);
  assert.match(T.resolveGraphicGeometry({preset:"vectors",input:"0,0;0,0"}).error,/distintos/);
});

test("círculos: centro, radio y escala uniforme pasan a TikZ sin deformación", () => {
  const result=T.resolveGraphicGeometry({preset:"circles",input:"1,-2;0.75\n0,0;2",filled:true});
  assert.equal(result.error,"");
  assert.equal(result.equalAxes,true);
  assert.equal(result.shapes[0].radius,.75);
  assert.equal(result.shapes[0].filled,true);
  const tex=T.graphicGeometryToLatex(result);
  assert.match(tex,/axis equal image/);
  assert.match(tex,/\(axis cs:1,-2\) circle\[radius=0\.75\]/);
  for (const invalid of ["0,0;0","0,0;-1","0,0;Infinity","0,0;1];x"]) {
    assert.notEqual(T.resolveGraphicGeometry({preset:"circles",input:invalid}).error,"");
  }
});

test("la superficie calcula ambos ejes, limita la malla y no une caras a través de un polo", () => {
  const flat=T.resolveGraphicGeometry({preset:"surface3d",input:"x+2*y",spatial:{zmin:-10,zmax:10,resolution:9}});
  assert.equal(flat.error,"");
  assert.equal(flat.spatial.faces.length,64);
  assert.ok(flat.spatial.faces.flat().every(([x,y,z])=>z===x+2*y));
  const pole=T.resolveGraphicGeometry({preset:"surface3d",input:"1/(x-.13)",spatial:{zmin:-50,zmax:50,resolution:17}});
  assert.equal(pole.error,"");
  assert.ok(pole.spatial.faces.every(face=>face.every(p=>p[0]<.13) || face.every(p=>p[0]>.13)));
  const bounded=T.resolveGraphicGeometry({preset:"surface3d",input:"x-y",spatial:{resolution:1000}});
  assert.equal(bounded.spatial.options.resolution,17);
  assert.match(T.resolveGraphicGeometry({preset:"surface3d",input:"0",spatial:{azimuth:181}}).error,/azimut/i);
  assert.throws(()=>T.parseGraphicExpression("y+x"));
});

test("la curva 3D valida tres expresiones en t y conserva la cámara al generar", () => {
  const data={preset:"curve3d",input:"cos(t)\nsin(t)\nt/2",spatial:{tmin:0,tmax:4*Math.PI,azimuth:-42,elevation:12}};
  const g=T.resolveGraphicGeometry(data);
  assert.equal(g.error,"");
  assert.equal(g.spatial.segments.length,1);
  assert.equal(g.spatial.segments[0].length,193);
  assert.ok(Math.abs(g.spatial.segments[0].at(-1)[2]-2*Math.PI)<1e-12);
  assert.match(T.graphicGeometryToLatex(g),/view=\{-42\}\{12\}/);
  assert.match(T.graphicGeometryToLatex(g),/\\addplot3/);
  assert.match(T.resolveGraphicGeometry({...data,input:"x\n0\n0"}).error,/símbolo no admitido/);
  assert.match(T.resolveGraphicGeometry({...data,spatial:{tmin:3,tmax:2}}).error,/intervalo de t/);
  const clone=T.normalizeBlock({type:"graphic",graphic:{schema:1,mode:"structured",...data}});
  assert.deepEqual(T.normalizeGraphic(clone.graphic),clone.graphic);
});

test("el plano tangente pasa por f(x,y), respeta las parciales y se recorta en z", () => {
  const graph={preset:"surface3d",input:"(x^2-y^2)/3",spatial:{zmin:-2,zmax:2,
    tangent:{x:1,y:0,dx:2/3,dy:0}}};
  const geometry=T.resolveGraphicGeometry(graph);
  assert.equal(geometry.error,"");
  const {center,face}=geometry.spatial.plane;
  assert.deepEqual(Array.from(center),[1,0,1/3]);
  assert.ok(face.every(([x,,z])=>z>=-2 && z<=2 && Math.abs(z-(1/3+(x-1)*2/3))<1e-12));
  assert.match(T.graphicGeometryToLatex(geometry),/fill=orange/);
  assert.match(T.resolveGraphicGeometry({...graph,spatial:{...graph.spatial,tangent:{...graph.spatial.tangent,x:5}}}).error,/punto del plano tangente/);
});

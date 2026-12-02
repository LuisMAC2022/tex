/** Vista local: etiquetas fijas y atributos numéricos, nunca HTML de usuario. */
(function (T) {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  const colors = { blue:"#1d4ed8", red:"#b91c1c", teal:"#0f766e", violet:"#6d28d9" };
  function drawGraphicSvg(node, geometry) {
    const doc = node.ownerDocument;
    const make = (name, attrs, parent) => {
      const child = doc.createElementNS(ns, name);
      for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, value);
      if (parent) parent.append(child);
      return child;
    };
    const v = geometry.viewport, left = 35, right = 386, top = 12, bottom = 212;
    const x = n => left + (n-v.xmin) * (right-left) / (v.xmax-v.xmin);
    const y = n => bottom - (n-v.ymin) * (bottom-top) / (v.ymax-v.ymin);
    const coords = points => points.map(([a,b]) => x(a).toFixed(2) + "," + y(b).toFixed(2)).join(" ");
    const svg = make("svg", { viewBox:"0 0 400 238", class:"graphic-svg", role:"img", "aria-label":"Vista previa aproximada del gráfico" });
    const plot = make("svg", {x:left, y:top, width:right-left, height:bottom-top, viewBox:[left,top,right-left,bottom-top].join(" "), overflow:"hidden"}, svg);
    make("rect", {x:left, y:top, width:right-left, height:bottom-top, fill:"#fff"}, plot);
    const line = (parent, xa, ya, xb, yb, stroke) => make("line", {x1:xa,y1:ya,x2:xb,y2:yb,stroke}, parent);
    for (let i=0;i<=4;i++) {
      const tickX = (v.xmax-v.xmin)*i/4+v.xmin, tickY = (v.ymax-v.ymin)*i/4+v.ymin;
      line(plot,x(tickX),top,x(tickX),bottom,"#dae1ec");
      line(plot,left,y(tickY),right,y(tickY),"#dae1ec");
      const tx = Math.max(14, Math.min(378, x(tickX)));
      make("text",{x:tx,y:bottom+17,"text-anchor":"middle",fill:"currentColor","font-size":9},svg).textContent = Number(tickX.toPrecision(3));
      make("text",{x:left-3,y:y(tickY)+3,"text-anchor":"end",fill:"currentColor","font-size":9},svg).textContent = Number(tickY.toPrecision(3));
    }
    if (0>=v.xmin && 0<=v.xmax) line(plot,x(0),top,x(0),bottom,"#626f84");
    if (0>=v.ymin && 0<=v.ymax) line(plot,left,y(0),right,y(0),"#626f84");
    for (const {kind,color,points} of geometry.shapes) {
      const ink = colors[color];
      if (kind==="dot") make("circle",{cx:x(points[0][0]),cy:y(points[0][1]),r:3,fill:ink},plot);
      else {
        const closed = kind==="region" || kind==="polygon";
        make(closed?"polygon":"polyline",{points:coords(points),fill:closed?ink:"none","fill-opacity":.2,
          stroke:kind==="region"?"none":ink,"stroke-width":1.8,...(kind==="dashed"?{"stroke-dasharray":"4 3"}:{})},plot);
        if (kind==="arrow") {
          const [[a,b],[c,d]] = points, hx=x(c), hy=y(d);
          const angle=Math.atan2(hy-y(b),hx-x(a));
          const head=[-1,1].map(direction=>[hx-8*Math.cos(angle+direction*.46),hy-8*Math.sin(angle+direction*.46)]);
          make("polygon",{points:[[hx,hy],...head].map(point=>point.join(",")).join(" "),fill:ink},plot);
        }
      }
    }
    node.append(svg);
  }
  T.drawGraphicSvg = drawGraphicSvg;
})(globalThis.TexNotes);

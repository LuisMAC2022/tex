/** Vista local: etiquetas fijas y atributos numéricos, nunca HTML de usuario. */
(function (T) {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  const colors = { blue:"#1d4ed8", red:"#b91c1c", teal:"#0f766e", violet:"#6d28d9" };
  function drawSpatialSvg(node, make, {viewport:v, spatial:{options,faces,segments,plane}}) {
    const a=options.azimuth*Math.PI/180, e=options.elevation*Math.PI/180;
    const ca=Math.cos(a), sa=Math.sin(a), ce=Math.cos(e), se=Math.sin(e);
    function transform([x,y,z]) {
      const u=2*(x-v.xmin)/(v.xmax-v.xmin)-1, w=2*(y-v.ymin)/(v.ymax-v.ymin)-1;
      const h=2*(z-v.zmin)/(v.zmax-v.zmin)-1, depth=-sa*u+ca*w;
      return [ca*u+sa*w, se*depth+ce*h, ce*depth-se*h];
    }
    const corners=[];
    for (const x of [v.xmin,v.xmax]) for (const y of [v.ymin,v.ymax]) for (const z of [v.zmin,v.zmax]) corners.push([x,y,z]);
    const bounds=corners.map(transform);
    const factor=Math.min(163/Math.max(...bounds.map(p=>Math.abs(p[0]))), 84/Math.max(...bounds.map(p=>Math.abs(p[1]))));
    const coords=([x,y])=>[200+x*factor,105-y*factor];
    const attrs=points=>points.map(point=>coords(point).map(n=>n.toFixed(2)).join(",")).join(" ");
    const svg=make("svg",{viewBox:"0 0 400 220",class:"graphic-svg graphic-svg-spatial",role:"img",
      "aria-label":faces?"Vista previa aproximada de la superficie 3D":"Vista previa aproximada de la curva 3D"});
    const plot=make("g",{},svg);
    make("rect",{x:0,y:0,width:400,height:220,rx:7,fill:"#f9fbff"},plot);
    for (let i=0;i<8;i++) for (const bit of [1,2,4]) if (!(i&bit)) make("polyline",{
      points:attrs([bounds[i],bounds[i+bit]]),fill:"none",stroke:"#9daabe","stroke-width":.8,"stroke-dasharray":"3 3",
    },plot);
    if (faces) {
      const patches=faces.flatMap(([a,b,c,d])=>[[a,b,c],[a,c,d]]).map(face=>{
        const points=face.map(transform);
        return {points, depth:points.reduce((s,p)=>s+p[2],0)/3, z:face.reduce((s,p)=>s+p[2],0)/3};
      }).sort((p,q)=>q.depth-p.depth);
      for (const {points,z} of patches) {
        const color=T.spatialColor(options.palette,(z-v.zmin)/(v.zmax-v.zmin));
        make("polygon",{points:attrs(points),fill:options.display==="mesh"?"none":color,stroke:color,"stroke-width":.55},plot);
      }
      if (plane) {
        make("polygon",{points:attrs(plane.face.map(transform)),fill:"#f4a742","fill-opacity":.34,stroke:"#9e4a09","stroke-width":1.5},plot);
        const [cx,cy]=coords(transform(plane.center));
        make("circle",{cx,cy,r:3,fill:"#26384c"},plot);
      }
    } else for (const segment of segments) make("polyline",{
      points:attrs(segment.map(transform)),fill:"none",stroke:colors.blue,"stroke-width":2.4,"stroke-linejoin":"round",
    },plot);
    for (const [k,letter] of [[4,"x"],[2,"y"],[1,"z"]]) {
      const end=coords(bounds[k]), start=coords(bounds[0]);
      make("line",{x1:start[0],y1:start[1],x2:end[0],y2:end[1],stroke:"#3d4d64","stroke-width":1.1},plot);
      make("text",{x:end[0]+5,y:end[1]-5,fill:"#253f5a","font-size":12,"font-weight":650},plot).textContent=letter;
    }
    node.append(svg);
  }
  function drawGraphicSvg(node, geometry) {
    const doc = node.ownerDocument;
    const make = (name, attrs, parent) => {
      const child = doc.createElementNS(ns, name);
      for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, value);
      if (parent) parent.append(child);
      return child;
    };
    if (geometry.spatial) { drawSpatialSvg(node,make,geometry); return; }
    const v = geometry.viewport;
    let left = 35, right = 386, top = 12, bottom = 212;
    if (geometry.equalAxes) {
      const sx=v.xmax-v.xmin, sy=v.ymax-v.ymin, scale=Math.min((right-left)/sx,(bottom-top)/sy);
      const dx=(right-left-sx*scale)/2, dy=(bottom-top-sy*scale)/2;
      left+=dx; right-=dx; top+=dy; bottom-=dy;
    }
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
    for (const {kind,color,points,radius,filled} of geometry.shapes) {
      const ink = colors[color];
      if (kind==="circle") make("circle",{
        cx:x(points[0][0]),cy:y(points[0][1]),r:radius*(right-left)/(v.xmax-v.xmin),
        fill:filled?ink:"none","fill-opacity":.18,stroke:ink,"stroke-width":1.8,
      },plot);
      else if (kind==="dot") make("circle",{cx:x(points[0][0]),cy:y(points[0][1]),r:3,fill:ink},plot);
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

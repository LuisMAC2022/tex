/** Muestreo y salida de gráficos cartesianos en tres dimensiones. */
(function (T) {
  "use strict";
  const DEFAULT_3D = Object.freeze({ zmin: -4, zmax: 9, azimuth: 35, elevation: 28, resolution: 17,
    display: "surface", palette: "ocean", tmin: 0, tmax: 4 * Math.PI });
  const palettes = Object.freeze({
    ocean: [[26, 61, 142], [16, 138, 155], [250, 218, 123]],
    gray: [[47, 55, 70], [133, 145, 170], [226, 231, 240]],
  });
  function normalizeSpatial(raw = {}) {
    const number = key => typeof raw?.[key] === "number" && Number.isFinite(raw[key]) ? raw[key] : DEFAULT_3D[key];
    return { zmin:number("zmin"), zmax:number("zmax"), azimuth:number("azimuth"), elevation:number("elevation"),
      resolution:[9,17,25].includes(raw?.resolution) ? raw.resolution : 17,
      display:raw?.display === "mesh" ? "mesh" : "surface", palette:raw?.palette === "gray" ? "gray" : "ocean",
      tmin:number("tmin"), tmax:number("tmax"), tangent: raw?.tangent ? Object.fromEntries(
        ["x","y","dx","dy"].map(key=>[key,typeof raw.tangent[key] === "number" && Number.isFinite(raw.tangent[key]) ? raw.tangent[key] : 0])) : null };
  }
  const ordered = (a,b) => Math.abs(a) <= 1000 && Math.abs(b) <= 1000 && b-a >= .0001;
  const lerp = (a,b,t) => a+(b-a)*t;
  const finite = point => point.every(Number.isFinite);
  function tangentPatch(v, sample, tangent) {
    const {x,y,dx,dy}=tangent, center=sample(x,y);
    if (x<v.xmin || x>v.xmax || y<v.ymin || y>v.ymax || !center.valid || Math.abs(dx)>1000 || Math.abs(dy)>1000) {
      throw new Error("El punto del plano tangente debe quedar en la vista. Usa pendientes entre −1000 y 1000.");
    }
    const sx=(v.xmax-v.xmin)/4, sy=(v.ymax-v.ymin)/4, z=center.value;
    const x0=Math.max(v.xmin,x-sx), x1=Math.min(v.xmax,x+sx);
    const y0=Math.max(v.ymin,y-sy), y1=Math.min(v.ymax,y+sy);
    let face=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([a,b])=>[a,b,z+dx*(a-x)+dy*(b-y)]);
    for (const [limit,inside] of [[v.zmin,n=>n>=v.zmin],[v.zmax,n=>n<=v.zmax]]) {
      face=face.flatMap((next,i,points)=>{
        const prior=points[(i+points.length-1)%points.length], a=inside(prior[2]), b=inside(next[2]);
        const hit=()=>[...prior.slice(0,2).map((p,k)=>lerp(p,next[k],(limit-prior[2])/(next[2]-prior[2]))),limit];
        return a===b ? (b?[next]:[]) : b?[hit(),next]:[hit()];
      });
    }
    if (face.length<3) throw new Error("El plano tangente queda fuera de la ventana de z.");
    return {face, center:center.point};
  }
  function resolveSpatial(g, rows) {
    const v = {...g.viewport, zmin:g.spatial.zmin, zmax:g.spatial.zmax}, options = g.spatial;
    const error = message => ({error:message,viewport:v,shapes:[]});
    if (!ordered(v.zmin,v.zmax)) return error("Los límites de z deben crecer y estar entre −1000 y 1000.");
    if (Math.abs(options.azimuth)>180 || Math.abs(options.elevation)>90) return error("Usa azimut entre −180° y 180° y elevación entre −90° y 90°.");
    const insideZ = z => z >= v.zmin && z <= v.zmax;
    try {
      if (g.preset === "curve3d") {
        if (rows.length !== 3) return error("Escribe exactamente tres funciones de t: x(t), y(t) y z(t), una por línea.");
        if (!ordered(options.tmin,options.tmax)) return error("El intervalo de t debe crecer y estar entre −1000 y 1000.");
        const asts = rows.map(row=>T.parseGraphicExpression(row,["t"]));
        const segments = [];
        let points = [], prior = null;
        function sample(t) {
          const values = asts.map(ast=>T.sampleGraphicExpression(ast,t));
          const point = values.map(a=>a.value);
          return {point, branch:values.map(a=>a.branch).join("|"),
            valid:finite(point) && point[0]>=v.xmin && point[0]<=v.xmax && point[1]>=v.ymin && point[1]<=v.ymax && insideZ(point[2])};
        }
        const span = [v.xmax-v.xmin,v.ymax-v.ymin,v.zmax-v.zmin];
        const flush = () => { if (points.length>1) segments.push(points); points=[]; };
        for (let i=0;i<=192;i++) {
          const t=lerp(options.tmin,options.tmax,i/192), s=sample(t);
          if (!s.valid) { flush(); prior=null; continue; }
          if (prior) {
            const m = sample((t+prior.t)/2);
            if (!m.valid || m.branch!==prior.branch || s.branch!==m.branch ||
              m.point.some((n,k)=>Math.abs(n-(prior.point[k]+s.point[k])/2)>span[k]*.35)) flush();
          }
          points.push(s.point);
          prior={...s,t};
        }
        flush();
        if (!segments.length) return error("No hay un tramo de la curva dentro de estos límites.");
        return {error:"", viewport:v, shapes:[], spatial:{options,segments}};
      }
      if (rows.length !== 1) return error("Escribe una sola expresión z = f(x,y), sin el signo igual.");
      const ast=T.parseGraphicExpression(rows[0],["x","y"]), n=options.resolution;
      function sample(x,y) {
        const z=T.sampleGraphicExpression(ast,x,y);
        return {...z,point:[x,y,z.value],valid:insideZ(z.value)};
      }
      const matrix=Array.from({length:n},(_,j)=>Array.from({length:n},(_,i)=>
        sample(lerp(v.xmin,v.xmax,i/(n-1)),lerp(v.ymin,v.ymax,j/(n-1)))));
      const faces=[];
      for (let j=0;j<n-1;j++) for(let i=0;i<n-1;i++) {
        const cells=[matrix[j][i],matrix[j][i+1],matrix[j+1][i+1],matrix[j+1][i]];
        if (cells.some(p=>!p.valid || p.branch!==cells[0].branch)) continue;
        const middle=sample((cells[0].point[0]+cells[2].point[0])/2,(cells[0].point[1]+cells[2].point[1])/2);
        if (!middle.valid || middle.branch!==cells[0].branch ||
          Math.abs(middle.value-cells.reduce((sum,p)=>sum+p.value,0)/4)>(v.zmax-v.zmin)*.35) continue;
        faces.push(cells.map(p=>p.point));
      }
      if (!faces.length) return error("La superficie no tiene caras visibles. Amplía los límites o aumenta la resolución.");
      const plane=options.tangent ? tangentPatch(v,sample,options.tangent) : null;
      return {error:"",viewport:v,shapes:[],spatial:{options,faces,plane}};
    } catch (problem) { return error(problem.message); }
  }

  function spatialToLatex({viewport:v,spatial:{options,faces,segments,plane}}) {
    const format=n=>String(Number(n.toFixed(6))), point=p=>"("+p.map(format).join(",")+")";
    const box=["xmin","xmax","ymin","ymax","zmin","zmax"].map(k=>k+"="+format(v[k])).join(",");
    const colors=palettes[options.palette].map((rgb,i)=>"rgb255("+i+"cm)=("+rgb.join(",")+")").join("; ");
    const header="\\begin{axis}[width=\\linewidth,height=.78\\linewidth,view={"+format(options.azimuth)+"}{"+
      format(options.elevation)+"},xlabel={$x$},ylabel={$y$},zlabel={$z$},grid=major,enlargelimits=false,"+box+
      ",colormap={texnotes}{"+colors+"},point meta min="+format(v.zmin)+",point meta max="+format(v.zmax)+"]";
    let lines;
    if (faces) {
      const attrs=options.display==="mesh" ? "mesh" : "surf,shader=flat";
      const patches=faces.flatMap(([a,b,c,d])=>[a,b,c,a,c,d]);
      lines=["\\addplot3["+attrs+",mesh input=patches,patch type=triangle,z buffer=sort,point meta=z] coordinates {",
        ...patches.map(point),"};"];
      if (plane) {
        const points=[...plane.face,plane.face[0]].map(point).join(" ");
        lines.push("\\addplot3[orange,thick,no marks,fill=orange,fill opacity=.30] coordinates {"+points+"};",
          "\\addplot3[black,only marks,mark=*] coordinates {"+point(plane.center)+"};");
      }
    } else {
      lines=segments.map(points=>"\\addplot3[blue,thick,no marks] coordinates {"+points.map(point).join(" ")+"};");
    }
    return ["\\begin{tikzpicture}",header,...lines,"\\end{axis}","\\end{tikzpicture}"].join("\n");
  }

  function spatialColor(palette, scaled) {
    const t=Math.min(1,Math.max(0,scaled))*2, i=Math.min(1,Math.floor(t)), c=palettes[palette];
    return "rgb("+c[i].map((n,k)=>Math.round(lerp(n,c[i+1][k],t-i))).join(",")+")";
  }
  Object.assign(T,{ normalizeSpatial, resolveSpatial, spatialToLatex, spatialColor });
})(globalThis.TexNotes);

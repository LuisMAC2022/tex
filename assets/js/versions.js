/** Instantáneas, versiones, formato de intercambio y autoguardado local. */
(function (T) {
  "use strict";
  const origins = ["manual", "exportación", "respaldo"];
  const isoDate = s => typeof s === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s) && Number.isFinite(Date.parse(s));
  const validDocumentId = id => typeof id === "string" && /^d[a-z0-9]{8}$/.test(id);
  function documentSnapshot({ metadata, blocks, macros, references, bibliography, numbering, packages, overleaf }) {
    return { version: T.DRAFT_VERSION, metadata: { ...metadata }, blocks: T.cloneBlocks(blocks), macros: T.normalizeMacros(macros),
      packages: T.normalizePackages(packages), references: T.normalizeReferences(references), bibliography: T.normalizeBibliography(bibliography), numbering: T.normalizeNumbering(numbering), overleaf: T.normalizeOverleaf(overleaf) };
  }
  function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
    return value;
  }
  const equal = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
  const sameDocument = (a,b) => equal(documentSnapshot(a), documentSnapshot(b));
  const historyEntry = (data, focusId, referenceField) => ({ documentId: data.documentId,
    state: documentSnapshot(data), focusId, ...(referenceField ? { referenceField } : {}) });
  function rememberHistory(history, entry) { return { past: [...history.past,entry].slice(-100), future: [] }; }
  function travelHistory(history,current,direction) {
    const back = direction === "undo", source = back ? history.past : history.future;
    if (!source.length) return null;
    const remaining = source.slice(0,-1);
    return { entry: source.at(-1), history: back ? { past:remaining, future:[...history.future,current] } :
      { past:[...history.past,current].slice(-100), future:remaining } };
  }
  function diffLines(before, after) {
    if (before.length + after.length > 16000) return { truncated:true, changes:[] };
    const a = before.split("\n"), b = after.split("\n");
    if (a.length > 200 || b.length > 200) return { truncated:true, changes:[] };
    const keep = Array.from({length:a.length+1}, () => new Uint16Array(b.length+1));
    for (let i=a.length-1;i>=0;i--) for (let j=b.length-1;j>=0;j--) {
      keep[i][j] = a[i] === b[j] ? 1+keep[i+1][j+1] : Math.max(keep[i+1][j],keep[i][j+1]);
    }
    const changes = [];
    let i=0,j=0;
    while (i<a.length || j<b.length) {
      if (i<a.length && j<b.length && a[i]===b[j]) { i++; j++; }
      else if (i<a.length && (j===b.length || keep[i+1][j] >= keep[i][j+1])) {
        changes.push({kind:"removed",line:i+1,text:a[i++]});
      } else changes.push({kind:"added",line:j+1,text:b[j++]});
    }
    return { truncated:false, changes };
  }
  function changedKeys(a,b) {
    return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!equal(a[k],b[k])).map(key=>({key,before:a[key],after:b[key]}));
  }
  function diffDocuments(a,b) {
    const index = doc => new Map(T.flattenBlocks(doc.blocks).map(({block,parent,position}) =>
      [block.id,{block,parent:parent?.id || null,position}]));
    const left=index(a), right=index(b);
    const byName = list => Object.fromEntries((list||[]).map(m=>[m.name,m]));
    const result={added:[],removed:[],moved:[],modified:[],metadata:changedKeys(a.metadata||{},b.metadata||{}),macros:changedKeys(byName(a.macros),byName(b.macros))};
    const refs = doc => Object.fromEntries(T.normalizeReferences(doc.references).map(r => [r.key, r]));
    result.references = changedKeys(refs(a), refs(b)).map(change => ({ ...change,
      kind: change.before === undefined ? "added" : change.after === undefined ? "removed" : "modified" }));
    result.bibliography = changedKeys(T.normalizeBibliography(a.bibliography), T.normalizeBibliography(b.bibliography));
    result.packages = changedKeys(T.packageSettingsByName(a.packages), T.packageSettingsByName(b.packages));
    result.overleaf = changedKeys(T.normalizeOverleaf(a.overleaf) || {}, T.normalizeOverleaf(b.overleaf) || {});
    result.numbering = changedKeys(T.normalizeNumbering(a.numbering), T.normalizeNumbering(b.numbering));
    const names = list => (list||[]).map(m=>m.name);
    if (!equal(names(a.macros),names(b.macros)) && equal([...names(a.macros)].sort(),[...names(b.macros)].sort())) {
      result.macros.push({key:"orden",before:names(a.macros),after:names(b.macros)});
    }
    for (const [id,{block}] of left) if (!right.has(id)) result.removed.push({id,title:block.title,type:block.type});
    for (const [id,entry] of right) {
      const old=left.get(id), block=entry.block;
      const info={id,title:block.title,type:block.type};
      if (!old) { result.added.push(info); continue; }
      if (old.parent!==entry.parent || old.position!==entry.position) result.moved.push({...info,
        from:{parent:old.parent,position:old.position},to:{parent:entry.parent,position:entry.position}});
      const fields=["type","title","content","options","listFormat","label","table","graphic"].filter(k=>!equal(old.block[k],block[k]));
      if (fields.length) result.modified.push({...info,fields,
        ...(fields.includes("content") ? {lines:diffLines(old.block.content,block.content)} : {}),
        ...(fields.includes("table") ? {table:tableDifferences(old.block.table, block.table)} : {})});
    }
    return result;
  }
  function tableDifferences(before, after) {
    if (!before || !after) return [];
    const changes = [];
    const size = table => table.rows.length + " × " + table.columns.length;
    if (size(before) !== size(after)) changes.push("Tamaño: " + size(before) + " → " + size(after));
    if (!equal(before.columns, after.columns)) changes.push("Alineación o separadores de columnas.");
    if (before.header !== after.header) changes.push(after.header ? "Encabezado activado." : "Encabezado desactivado.");
    if (before.rules !== after.rules) changes.push("Bordes: " + before.rules + " → " + after.rules);
    if (!equal(before.truth, after.truth)) changes.push("Fórmulas u opciones de la tabla de verdad.");
    if (before.placement !== after.placement) changes.push("Colocación: " + before.placement + " → " + after.placement);
    after.rows.forEach((row, r) => row.forEach((cell, c) => {
      const previous = before.rows[r]?.[c] || "";
      if (cell !== previous) changes.push("Fila " + (r + 1) + ", columna " + (c + 1) + ": " + previous + " → " + cell);
    }));
    return changes;
  }

  function describeDiff(diff) {
    const lines=[];
    for (const [key,label] of [["added","Añadido"],["removed","Eliminado"],["moved","Movido"],["modified","Modificado"]]) {
      for (const item of diff[key]) {
        lines.push(label+" · "+(item.title || T.blockLabel(item.type))+" ("+item.id+")");
        if (item.from) lines.push("  "+(item.from.parent||"Raíz")+" · "+(item.from.position+1)+" → "+(item.to.parent||"Raíz")+" · "+(item.to.position+1));
        if (item.fields) lines.push("  "+item.fields.map(k=>({title:"título",type:"tipo",content:"contenido",options:"opciones",listFormat:"formato de lista",label:"etiqueta",table:"tabla",graphic:"gráfico"})[k]).join(", "));
        for (const change of item.table || []) lines.push("  " + change);
        if (item.lines?.truncated) lines.push("  Diferencia por líneas omitida por tamaño.");
        for (const line of item.lines?.changes||[]) lines.push("  "+(line.kind==="added"?"+ ":"− ")+line.line+" "+line.text);
      }
    }
    for (const change of diff.references) {
      const action = {added:"añadida",removed:"eliminada",modified:"modificada"}[change.kind];
      lines.push("Referencia " + action + " · " + change.key);
      if (change.kind === "modified") lines.push("  " + JSON.stringify(change.before) + " → " + JSON.stringify(change.after));
    }
    for (const [key,label] of [["metadata","Metadato"],["macros","Macro"],["bibliography","Bibliografía"],["numbering","Numeración"],["packages","Paquetes"],["overleaf","Overleaf"]]) for (const change of diff[key]) {
      lines.push(label+" "+change.key+": "+JSON.stringify(change.before??null)+" → "+JSON.stringify(change.after??null));
    }
    return lines.join("\n") || "Sin cambios respecto a esta versión.";
  }
  function newestFirst(rows) {
    return [...rows].sort((a,b)=>b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  }
  function pruneVersions(rows, limit=30) {
    const count = new Map();
    return newestFirst(rows).filter(v=>{
      if (v.origin==="manual") return true;
      const n=count.get(v.documentId)||0; count.set(v.documentId,n+1); return n<limit;
    });
  }
  function mergeVersions(existing, incoming) {
    const all=new Map(existing.map(v=>[v.id,v]));
    for (const v of incoming) if (!all.has(v.id)) all.set(v.id,v);
    return [...all.values()];
  }
  function versionRecord(id, documentId, createdAt, label, origin, data) {
    const state=documentSnapshot(data);
    return {id,documentId,createdAt,label,origin,state,summary:{title:state.metadata.title||"",blocks:T.countBlocks(state.blocks)}};
  }
  function upgradeStoredVersions(rows) {
    return rows.map(row => {
      if (!row.state || row.state.version >= T.DRAFT_VERSION) return row;
      const draft = T.normalizeDraft({ ...row.state, documentId: row.documentId });
      return draft ? { ...row, state: documentSnapshot(draft) } : row;
    });
  }
  function addVersion(rows, data, options, limit=30) {
    const latest=newestFirst(rows.filter(v=>v.documentId===data.documentId))[0];
    if (options.origin==="exportación" && options.deduplicate !== false && latest && sameDocument(latest.state,data)) return rows;
    const time=Math.max(Date.parse(options.createdAt),latest ? Date.parse(latest.createdAt)+1 : 0);
    const used=new Set(rows.map(v=>v.id));
    let id=options.id, suffix=0;
    while (used.has(id)) id=options.id+"-"+(++suffix);
    const record=versionRecord(id,data.documentId,new Date(time).toISOString(),options.label||"",options.origin,data);
    return pruneVersions(mergeVersions(rows,[record]),limit);
  }
  function versionOptions(origin, label = "") {
    return { origin, label, createdAt: new Date().toISOString(), id: T.newId("v") + T.newId("") };
  }

  function migrateSingleDraft(rows, raw, options) {
    const id="borrador-guardado-migrado";
    const prior=rows.find(v=>v.id===id);
    if (prior) return {rows,documentId:prior.documentId};
    const draft=T.normalizeDraft(raw);
    if (!draft) return null;
    draft.documentId=validDocumentId(raw.documentId) ? raw.documentId : options.documentId;
    return {rows:addVersion(rows,draft,{...options,id,origin:"manual",label:"Borrador guardado (migrado)"}),documentId:draft.documentId};
  }
  function validateProject(raw) {
    const fail = error => ({error,skipped:[],project:null});
    try {
      if (typeof raw==="string") raw=JSON.parse(raw);
      if (raw?.kind!=="notas-latex-proyecto" || raw.version!==1 || !validDocumentId(raw.documentId) ||
        !Array.isArray(raw.versions) || !isoDate(raw.exportedAt)) return fail("Formato o versión de proyecto incompatible.");
      const readState = s => {
        if (!s || !Array.isArray(s.blocks) || (s.version >= 3 && !Array.isArray(s.macros))) return null;
        if (s.version >= 6 && (!Array.isArray(s.references) || !s.bibliography ||
            !["ieee","apa"].includes(s.bibliography.style) || typeof s.bibliography.includeUncited !== "boolean" ||
            T.normalizeReferences(s.references).length !== s.references.length)) return null;
        if (s.version >= 8 && T.readPackages(s.packages).errors.length) return null;
        const draft=T.normalizeDraft({...s,documentId:raw.documentId});
        return draft && documentSnapshot(draft);
      };
      const current=readState(raw.current);
      if (!current) return fail("El estado actual del proyecto es inválido.");
      if (raw.config && T.validateConfiguration(raw.config).length) return fail("La configuración incluida es inválida.");
      const envio = raw.envio;
      if (envio !== undefined && (!isoDate(envio?.enviadoEn) || typeof envio.tex !== "string" ||
        typeof envio.archivo !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}\.tex$/.test(envio.archivo))) {
        return fail("El recibo de Overleaf del proyecto es inválido.");
      }
      const skipped=[], versions=[], ids=new Set();
      raw.versions.forEach((v,index)=>{
        const state=readState(v?.state);
        if (!state || typeof v.id!=="string" || !v.id.trim() || ids.has(v.id) || v.documentId!==raw.documentId ||
          !origins.includes(v.origin) || typeof v.label!=="string" || !isoDate(v.createdAt)) {
          skipped.push(typeof v?.id==="string" ? v.id : "posición " + (index+1)); return;
        }
        ids.add(v.id); versions.push(versionRecord(v.id,v.documentId,new Date(v.createdAt).toISOString(),v.label,v.origin,state));
      });
      return {error:null,skipped,project:{kind:raw.kind,version:1,exportedAt:raw.exportedAt,documentId:raw.documentId,current,versions,
        ...(raw.config?{config:raw.config}:{}),
        ...(envio ? { envio: { enviadoEn: envio.enviadoEn, archivo: envio.archivo, tex: envio.tex } } : {})}};
    } catch { return fail("No se pudo leer el proyecto JSON."); }
  }
  function renderVersionList(list, rows, documentId, scoped = false) {
    const document = list.ownerDocument;
    const visible=T.newestFirst(rows.filter(v=>v.documentId===documentId || !scoped && (v.origin==="respaldo" || v.id==="borrador-guardado-migrado")));
    list.replaceChildren(...visible.map(v=>{
      const li=document.createElement("li"), title=document.createElement("p");
      title.textContent=[new Date(v.createdAt).toLocaleString("es-MX"), v.label || "Sin nombre", v.origin,
        v.summary.title || "Sin título", v.summary.blocks+" bloques"].join(" · ");
      li.append(title);
      for (const [key,label] of [["diff","Ver cambios"],["restore","Restaurar"],["rename","Renombrar"],["delete","Eliminar"]]) {
        const b=document.createElement("button"); b.type="button"; b.className="secondary";
        b.dataset.versionId=v.id; b.dataset.operation=key; b.textContent=label; b.setAttribute("aria-label",label+" · "+title.textContent); li.append(b);
      }
      return li;
    }));
    if (!visible.length) { const li=document.createElement("li"); li.textContent="Todavía no hay versiones."; list.append(li); }
  }
  function versionStorageStatus(element) {
    const win = element.ownerDocument.defaultView;
    let persistenceRequest = null;
    return async function reportStorage(store, request=false) {
      if (request && !persistenceRequest) {
        persistenceRequest = Promise.resolve().then(()=>win.navigator.storage?.persist?.()).catch(()=>false);
      }
      let persistent=false, estimate={};
      try { persistent=Boolean(persistenceRequest ? await persistenceRequest : await win.navigator.storage?.persisted?.()); } catch {}
      try { estimate=(await win.navigator.storage?.estimate?.()) || {}; } catch {}
      const usage = Number.isFinite(estimate.usage) ? " Uso: " + (estimate.usage/1048576).toFixed(1) + " MiB" +
        (Number.isFinite(estimate.quota) ? " de " + (estimate.quota/1048576).toFixed(1) : "") + "." : "";
      const storageNotice = store.notice ? store.notice + " " : "";
      const localLimit = store.kind === "localStorage"
        ? `IndexedDB no disponible. Se usa localStorage (${store.limit} versiones automáticas por documento). `
        : "";
      const persistenceStatus = persistent
        ? "Almacenamiento persistente concedido."
        : "Sin almacenamiento persistente confirmado. Exporta el proyecto con regularidad.";
      element.textContent = storageNotice + localLimit + persistenceStatus + usage;
    }
  }

  function bindProjectExport(doc, { state, portableConfig, withVersions, versionStatus, reportStorage }) {
    doc.querySelector("#export-project").addEventListener("click",()=>{
      const snapshot=state(), config=doc.querySelector("#project-config").checked ? JSON.parse(JSON.stringify(portableConfig())) : null;
      withVersions(async store=>{
        let versions=[], warning="";
        try { versions=T.upgradeStoredVersions((await store.read()).filter(v=>v.documentId===snapshot.documentId)); }
        catch { warning=" No se pudieron incluir las versiones almacenadas."; }
        T.downloadProject({kind:"notas-latex-proyecto",version:1,exportedAt:new Date().toISOString(),documentId:snapshot.documentId,
          current:T.documentSnapshot(snapshot),versions,...(config?{config}:{})});
        versionStatus("Proyecto exportado."+warning); void reportStorage(store,true);
      });
    });
  }

  function bindProjectImport(field, apply, status) {
    field.addEventListener("change", async () => {
      const file = field.files[0];
      if (!file) return;
      field.value = "";
      let checked;
      try { checked = validateProject(await file.text()); }
      catch { checked = { error: "No se pudo leer el archivo." }; }
      if (checked.error) status(checked.error);
      else await apply(checked.project, checked.skipped);
    });
  }

  function confirmProjectStyles(project, win) {
    const snapshots = [project.current, ...project.versions.map(row => row.state)];
    const library = (project.config && T.validateConfig(project.config).values.packages?.library) || [];
    const styles = T.describeStyles(snapshots.flatMap(snapshot => snapshot.packages.files).concat(library));
    return !styles.length || win.confirm(["¿Importar este proyecto con archivos .sty?", ...styles].join("\n"));
  }

  function projectImportRows(all, { project, current, snapshot, backup, received, keepLocal, limit }) {
    const history = mergeVersions(all, project.versions);
    const backedUp = addVersion(history, keepLocal ? current : snapshot, backup, limit);
    return keepLocal || !received ? backedUp : addVersion(backedUp, current, { ...received, deduplicate: false }, limit);
  }

  function projectImportMessage(keepLocal, skipped, warnings) {
    const message = keepLocal ? "Se conservó la copia local y se respaldó la de Overleaf." : "Proyecto importado con respaldo previo.";
    return message + (skipped.length ? " Versiones omitidas: " + skipped.join(", ") + "." : "") +
      (warnings.length ? " " + warnings.join(" ") : "");
  }
  T.bindVersionButtons = function (doc, { state, optionsFor, withVersions, paintVersions, reportStorage, getKnown,
    focusId, rememberChange, loadVersionState, versionStatus }) {
    const $ = selector => doc.querySelector(selector), win = doc.defaultView;
    $("#save-version").addEventListener("click",()=>{
      const snapshot=state(), label=$("#version-label").value.trim(), options=optionsFor("manual",label);
      withVersions(async store=>{
        paintVersions(await store.update(all=>T.addVersion(all,snapshot,options,store.limit)));
        if ($("#version-label").value.trim()===label) $("#version-label").value="";
        versionStatus("Versión guardada."); void reportStorage(store,true);
      });
    });
    $("#version-list").addEventListener("click",event=>{
      const button=event.target.closest("button[data-version-id]"); if (!button) return;
      const id=button.dataset.versionId, op=button.dataset.operation;
      if (op==="delete" && !win.confirm("¿Eliminar esta versión guardada?")) return;
      const current=getKnown().find(v=>v.id===id);
      const label=op==="rename" ? win.prompt("Nombre de la versión",current?.label || "") : null;
      if (op==="rename" && label===null) return;
      withVersions(async store=>{
        const get=all=>{const row=all.find(v=>v.id===id); if(!row) throw Error("La versión ya no existe."); return row;};
        if (op==="diff") {
          const row=get(await store.read()), panel=$("#version-diff");
          panel.textContent=T.describeDiff(T.diffDocuments(row.state,state())); panel.hidden=false; panel.focus(); return;
        }
        const snapshot=state(), currentFocus=focusId();
        let restored;
        const rows=await store.update(all=>{
          const row=get(all);
          if (op==="delete") return all.filter(v=>v.id!==id);
          if (op==="rename") return all.map(v=>v.id===id?{...v,label:label.trim()}:v);
          restored=row;
          return T.addVersion(all,snapshot,optionsFor("respaldo","Antes de restaurar"),store.limit);
        });
        if (restored) {
          rememberChange(currentFocus,snapshot); loadVersionState(restored.state,restored.documentId,currentFocus);
        }
        paintVersions(rows); versionStatus(restored?"Versión restaurada. Se guardó un respaldo.":op==="rename"?"Versión renombrada.":"Versión eliminada.");
        if (!restored) $("#save-version").focus();
      },op==="restore");
    });
  };
  T.bindLegacyRecovery = function (doc, previous, apply, announce, focus) {
    const $ = selector => doc.querySelector(selector), banner = $("#autosave-banner"), win = doc.defaultView;
    if (T.sessionHasContent(previous())) {
      banner.hidden = false;
      $("#autosave-message").textContent = T.session.recoveryNotice(previous());
    }
    $("#recover-session").addEventListener("click", () => {
      const raw = previous(), draft = T.normalizeDraft(raw);
      if (!draft) { announce("No hay una sesión válida para recuperar."); return; }
      apply({ ...draft, editor: raw.editor });
      banner.hidden = true; focus();
      $("#session-status").textContent = "Sesión recuperada";
      announce(T.session.recovered(raw.editor || {}));
    });
    $("#discard-session").addEventListener("click", () => {
      try { T.session.discard(win.localStorage); } catch { /* almacenamiento no disponible */ }
      apply(null); banner.hidden = true; focus(); announce("Sesión anterior descartada.");
    });
  };
  Object.assign(T,{validDocumentId,documentSnapshot,sameDocument,historyEntry,rememberHistory,travelHistory,diffLines,diffDocuments,describeDiff,
    newestFirst,pruneVersions,mergeVersions,addVersion,versionOptions,migrateSingleDraft,upgradeStoredVersions,validateProject,renderVersionList,versionStorageStatus,bindProjectExport,bindProjectImport,confirmProjectStyles,projectImportRows,projectImportMessage});
  const autosaveKey = "tex-notes:autosave:v1";
  T.session = {
    // Recibe la ventana: leer `localStorage` lanza si el sitio no tiene almacenamiento.
    read(win) {
      try {
        const raw = JSON.parse(win.localStorage.getItem(autosaveKey));
        const draft = T.normalizeDraft(raw);
        return draft ? { ...raw, ...draft } : null;
      } catch { return null; }
    },
    discard(storage) { storage.removeItem(autosaveKey); },
    recoveryNotice(session) {
      const time = new Date(session.savedAt);
      const date = Number.isFinite(time.getTime()) ? time.toLocaleString("es-MX") : "fecha desconocida";
      const count = T.countBlocks(session.blocks);
      return `Hay una sesión guardada en este navegador del ${date} con ${count} ${count === 1 ? "bloque" : "bloques"}.`;
    },
    recovered(editor) {
      return T.sessionHasContent({ editor }) ? "Sesión recuperada, incluido el bloque a medio escribir." : "Sesión recuperada.";
    },
    bind(document, form, previous, snapshot, announce, library) {
      const win = document.defaultView;
      const status = document.querySelector("#session-status");
      let timer, backedUp = false, linkedDocumentId = null;
      function readableLegacy(storage) {
        const raw = storage.getItem(autosaveKey);
        if (raw == null) return true;
        try { return Boolean(T.normalizeDraft(JSON.parse(raw))); } catch { return false; }
      }
      function clearEmptySession(session, discardEmpty) {
        if (!discardEmpty && session.documentId !== linkedDocumentId) return;
        try {
          const storage = win.localStorage;
          if (!readableLegacy(storage)) return;
          if (discardEmpty || JSON.parse(storage.getItem(autosaveKey))?.documentId === linkedDocumentId) {
            T.session.discard(storage);
          }
          linkedDocumentId = null;
        } catch { /* almacenamiento no disponible */ }
      }
      /* @decision DEC-019 ancla:fab6535f tramo:19
       * El autoguardado omite sesiones vacías y conserva una copia de la
       * sesión anterior antes de escribir la primera vez.
       */
      function save({ discardEmpty = false } = {}) {
        win.clearTimeout(timer);
        const session = { ...snapshot(), savedAt: new Date().toISOString() };
        if (library?.active()) {
          try { library.save(session); status.textContent = "Documento guardado en este navegador"; }
          catch (error) { status.textContent = error.message || "No se pudo guardar el documento."; }
          return;
        }
        if (!T.sessionHasContent(session)) {
          clearEmptySession(session, discardEmpty);
          status.textContent = "";
          return;
        }
        try {
          const storage = win.localStorage;
          if (!readableLegacy(storage)) {
            status.textContent = "Se conservó un autoguardado incompatible. Usa Mis documentos o exporta el proyecto.";
            return;
          }
          if (!backedUp && T.sessionHasContent(previous())) {
            storage.setItem("tex-notes:autosave:previous", JSON.stringify(previous()));
          }
          storage.setItem(autosaveKey, JSON.stringify(session));
          linkedDocumentId = session.overleaf ? session.documentId : null;
          backedUp = true;
          status.textContent = "Sesión guardada en este navegador";
        } catch {
          status.textContent = "No se pudo guardar la sesión en este navegador";
          announce?.(status.textContent + ". Usa Guardar versión o exporta el proyecto.");
        }
      }
      function schedule(event) {
        if (event?.target.closest(".structure-filters, .symbol-board")) return;
        status.textContent = "Cambios pendientes de guardar";
        win.clearTimeout(timer);
        timer = win.setTimeout(save, 800);
      }
      form.addEventListener("input", schedule);
      form.addEventListener("change", schedule);
      document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
      win.addEventListener("pagehide", save);
      return { save, schedule };
    },
  };
})(globalThis.TexNotes);

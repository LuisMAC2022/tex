/** Local documents. The old session keys remain a read-only source after activation. */
(function (T) {
  "use strict";
  const libraryKey = "tex-notes:documents:v1";
  const activeKey = "tex-notes:active-document";
  const sessionKey = "tex-notes:autosave:v1";
  const stamp = state => JSON.stringify(state);
  function preserved(raw, checked) {
    if (Array.isArray(raw)) return Array.isArray(checked) && raw.length === checked.length &&
      raw.every((value, index) => preserved(value, checked[index]));
    if (raw && typeof raw === "object") return checked && typeof checked === "object" &&
      Object.keys(raw).every(key => Object.hasOwn(checked, key) && preserved(raw[key], checked[key]));
    return raw === checked;
  }
  function name(state) {
    const first = state.blocks?.[0];
    const line = state.metadata?.title?.trim() || first?.title?.trim() || first?.content?.trim().split(/\r?\n/, 1)[0];
    return line ? line.slice(0, 80) + (line.length > 80 ? "…" : "") :
      "Sin título" + (state.metadata?.date ? " · " + state.metadata.date : "");
  }

  T.createDocumentLibrary = function (win) {
    let cursor, loaded, enabled = false, hydrating = false;
    const now = () => new Date().toISOString();
    function read() {
      const raw = win.localStorage.getItem(libraryKey);
      if (raw === null) return null;
      const data = JSON.parse(raw);
      if (data?.version !== 1 || !T.validDocumentId(data.active) || !Array.isArray(data.documents) ||
        !data.documents.every(row => row && T.validDocumentId(row.documentId)) ||
        new Set(data.documents.map(row => row.documentId)).size !== data.documents.length || !data.documents.some(row => row.documentId === data.active)) {
        throw Error("La biblioteca no se puede leer. No se sobrescribió ningún dato.");
      }
      return data;
    }
    function current(data) { return data?.documents.find(row => row.documentId === cursor); }
    function canOpen(row) {
      if (!row || row.version !== T.DRAFT_VERSION) return false;
      const normalized = T.normalizeDraft(row);
      return Boolean(normalized && preserved(row.blocks, normalized.blocks));
    }
    function store(data, target) {
      win.localStorage.setItem(libraryKey, stamp(data));
      cursor = target.documentId;
      loaded = stamp(target);
      enabled = true;
    }
    function snapshotRow(snapshot, old = {}) {
      const row = { ...old, ...snapshot };
      if (old.metadata) row.metadata = { ...old.metadata, ...snapshot.metadata };
      return { ...row, version: T.DRAFT_VERSION, savedAt: now() };
    }
    function assertCurrent(data) {
      if (!data || data.active !== cursor || stamp(current(data)) !== loaded) {
        throw Error("Otra pestaña cambió la biblioteca. Recarga antes de guardar o cambiar de documento.");
      }
    }
    function initialId() {
      let id = T.newId("d");
      try {
        const data = read();
        if (data) { cursor = data.active; loaded = stamp(current(data)); enabled = hydrating = true; return cursor; }
      } catch { /* A malformed library stays untouched. */ }
      try {
        const old = win.localStorage.getItem(activeKey) || JSON.parse(win.localStorage.getItem(sessionKey))?.documentId;
        if (T.validDocumentId(old)) id = old;
      } catch { /* offline or unavailable */ }
      return id;
    }
    function activate(snapshot, pending) {
      if (read()) throw Error("La biblioteca ya se abrió en otra pestaña. Recarga esta página.");
      const ownContent = T.sessionHasContent(snapshot) || [snapshot.metadata?.author, snapshot.metadata?.topic].some(x => x?.trim()), oldContent = T.sessionHasContent(pending);
      if (ownContent && oldContent && (pending.documentId !== snapshot.documentId ||
        !T.sameDocument(snapshot, pending) || stamp(snapshot.editor) !== stamp(pending.editor))) {
        throw Error("Hay un borrador anterior y cambios en esta nota. Guarda una copia del proyecto y resuelve el aviso de recuperación antes de activar la biblioteca.");
      }
      const row = snapshotRow(oldContent && !ownContent ? pending : snapshot);
      store({ version: 1, active: row.documentId, documents: [row] }, row);
      return row;
    }
    /* @decision DEC-044 ancla:baa159e5 tramo:5
     * Guardar el documento saliente y cambiar el activo son una sola escritura.
     * Un error de cuota nunca autoriza cambiar la nota visible.
     */
    function switchTo(snapshot, destination, create = false) {
      const data = read();
      assertCurrent(data);
      let target = data.documents.find(row => row.documentId === destination.documentId);
      if (create && target) throw Error("El documento ya está en la biblioteca. Ábrelo antes de importar sobre él.");
      if (create) target = snapshotRow(destination);
      if (!canOpen(target)) throw Error("No se puede editar esa copia. Puede pertenecer a una versión más nueva del editor.");
      const old = current(data);
      const outgoing = canOpen(old) ? snapshotRow(snapshot, old) : old;
      const documents = data.documents.map(row => row.documentId === cursor ? outgoing : row);
      if (create) documents.push(target);
      const next = { ...data, active: target.documentId, documents };
      store(next, target);
      return target;
    }
    function save(snapshot) {
      if (hydrating) return;
      const data = read();
      assertCurrent(data);
      const old = current(data);
      if (snapshot.documentId !== cursor || !canOpen(old)) throw Error("El documento activo no es editable en esta versión.");
      const row = snapshotRow(snapshot, old);
      if (stamp({ ...row, savedAt: old.savedAt }) === loaded) return;
      store({ ...data, documents: data.documents.map(doc => doc.documentId === cursor ? row : doc) }, row);
    }
    function checkImport(snapshot) {
      const ids = new Set(T.flattenBlocks(snapshot.blocks).map(({ block }) => block.id));
      for (const row of read().documents) if (row.documentId !== snapshot.documentId &&
        T.flattenBlocks(row.blocks).some(({ block }) => ids.has(block.id))) {
        throw Error("La copia tiene identificadores de bloque que ya pertenecen a otro documento de la biblioteca.");
      }
    }
    function hydrate(open) {
      hydrating = true;
      try { return open(); } finally { hydrating = false; }
    }
    return { initialId, activate, switchTo, save, checkImport, hydrate, active: () => enabled,
      current: () => current(read()), list: () => read()?.documents || [], canOpen, name };
  };
})(globalThis.TexNotes);

// Una base, un almacén y una transacción a la vez: solo la superficie que usa version-storage.
export function indexedDBDePrueba() {
  let almacen;
  let clave;
  const db = {
    objectStoreNames: { contains: nombre => nombre === "versions" && almacen !== undefined },
    createObjectStore(nombre, { keyPath }) {
      if (nombre !== "versions") throw Error("Almacén inesperado");
      almacen = new Map();
      clave = keyPath;
    },
    transaction(nombre, modo) {
      if (!db.objectStoreNames.contains(nombre)) throw Error("Almacén inexistente");
      const cambios = new Map(almacen);
      let cancelada = false;
      const store = {
        getAll() {
          const req = {};
          queueMicrotask(() => {
            req.result = structuredClone([...cambios.values()]);
            req.onsuccess();
            if (cancelada) tx.onabort();
            else {
              if (modo === "readwrite") almacen = cambios;
              tx.oncomplete();
            }
          });
          return req;
        },
        put(row) {
          if (modo !== "readwrite" || row[clave] === undefined) throw Error("Escritura inválida");
          cambios.set(row[clave], structuredClone(row));
        },
        delete(id) {
          if (modo !== "readwrite") throw Error("Transacción de lectura");
          cambios.delete(id);
        },
      };
      const tx = {
        objectStore(nombre) {
          if (!db.objectStoreNames.contains(nombre)) throw Error("Almacén inexistente");
          return store;
        },
        abort() { cancelada = true; },
      };
      return tx;
    },
  };
  return {
    open() {
      const req = { result: db };
      queueMicrotask(() => {
        if (!almacen) req.onupgradeneeded();
        req.onsuccess();
      });
      return req;
    },
  };
}

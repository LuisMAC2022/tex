import test from "node:test";
import assert from "node:assert/strict";
import { loadTexNotes } from "./load-app.mjs";
import { indexedDBDePrueba } from "./indexeddb-doble.mjs";

const T = await loadTexNotes(["block-types.js", "block-tree.js", "outline.js", "latex-generator.js",
  "image-options.js", "list-outline.js", "cross-references.js", "references.js", "versions.js", "version-storage.js"]);
const clave = "tex-notes:versions:v1";
const documento = "d00000001";

function almacenamientoLocal() {
  const datos = new Map();
  return {
    getItem: key => datos.get(key) ?? null,
    setItem: (key, value) => datos.set(key, value),
    removeItem: key => datos.delete(key),
  };
}

function version(i, origin = "respaldo", documentId = documento) {
  return { id: documentId + "-" + i, documentId, origin, createdAt: new Date(i * 1000).toISOString() };
}

test("al recuperar en IndexedDB se unen los identificadores y prevalece la versión que ya estaba allí", async () => {
  const env = { indexedDB: indexedDBDePrueba(), localStorage: almacenamientoLocal() };
  const inicial = await T.openVersionStore(env);
  assert.equal(inicial.kind, "IndexedDB");
  await inicial.update(() => [version(1), version(2)]);
  env.localStorage.setItem(clave, JSON.stringify([{ ...version(2), label: "alternativa" }, version(3)]));
  const recuperado = await T.openVersionStore(env);
  assert.deepEqual((await recuperado.read()).sort((a, b) => a.id.localeCompare(b.id)), [version(1), version(2), version(3)]);
  assert.equal(env.localStorage.getItem(clave), null);
});

test("la recuperación en IndexedDB conserva las 30 automáticas más recientes por documento y las manuales", async () => {
  const env = { indexedDB: indexedDBDePrueba(), localStorage: almacenamientoLocal() };
  const inicial = await T.openVersionStore(env);
  const automaticas = Array.from({ length: 32 }, (_, i) => version(i + 1));
  const conservadas = [version(0, "manual"), version(0, "respaldo", "d00000002")];
  await inicial.update(() => [...conservadas, ...automaticas.slice(0, 30)]);
  env.localStorage.setItem(clave, JSON.stringify(automaticas.slice(30)));
  const recuperado = await T.openVersionStore(env);
  assert.deepEqual((await recuperado.read()).map(v => v.id).sort(),
    [...conservadas, ...automaticas.slice(-30)].map(v => v.id).sort());
});

test("sin IndexedDB se guardan en localStorage las 8 automáticas más recientes y las manuales", async () => {
  const env = { localStorage: almacenamientoLocal() };
  const store = await T.openVersionStore(env);
  assert.equal(store.kind, "localStorage");
  const iniciales = [version(0, "manual"), version(0, "respaldo", "d00000002")];
  const automaticas = Array.from({ length: 9 }, (_, i) => version(i + 1));
  await store.update(() => [...iniciales, ...automaticas]);
  const data = { documentId: documento, metadata: { title: "Otra" }, blocks: [] };
  const nueva = version(10);
  await store.update(rows => T.addVersion(rows, data, nueva, store.limit));
  const reabierto = await T.openVersionStore(env);
  assert.deepEqual(Array.from(await reabierto.read(), v => v.id).sort(),
    [...iniciales, ...automaticas.slice(2), nueva].map(v => v.id).sort());
});

test("la cuota llena rechaza la actualización de localStorage y deja legible la versión anterior", async () => {
  const localStorage = almacenamientoLocal();
  localStorage.setItem(clave, JSON.stringify([version(1)]));
  const store = await T.openVersionStore({ localStorage });
  const cuota = new DOMException("Cuota llena", "QuotaExceededError");
  localStorage.setItem = () => { throw cuota; };
  await assert.rejects(store.update(rows => [...rows, version(2)]), error => error === cuota);
  assert.deepEqual(structuredClone(await store.read()), [version(1)]);
});

test("si localStorage lanza al acceder, la alternativa rechaza tanto la lectura como la actualización", async () => {
  const bloqueo = new Error("Acceso denegado");
  const store = await T.openVersionStore({ get localStorage() { throw bloqueo; } });
  await assert.rejects(store.read(), error => error === bloqueo);
  await assert.rejects(store.update(() => []), error => error === bloqueo);
});

test("si la copia alternativa es ilegible, IndexedDB sigue disponible y conserva la copia con un aviso", async () => {
  const localStorage = almacenamientoLocal();
  localStorage.setItem(clave, "{");
  const store = await T.openVersionStore({ indexedDB: indexedDBDePrueba(), localStorage });
  assert.equal(store.kind, "IndexedDB");
  assert.equal(store.notice, "No se pudo incorporar la copia alternativa de versiones.");
  assert.equal(localStorage.getItem(clave), "{");
  await store.update(() => [version(1)]);
  assert.deepEqual(await store.read(), [version(1)]);
});

test("si falla la apertura de IndexedDB, la alternativa puede releer las versiones guardadas", async () => {
  const indexedDB = {
    open() {
      const request = { error: new Error("Apertura denegada") };
      queueMicrotask(() => request.onerror());
      return request;
    },
  };
  const localStorage = almacenamientoLocal();
  const store = await T.openVersionStore({ indexedDB, localStorage });
  assert.equal(store.kind, "localStorage");
  await store.update(() => [version(1)]);
  assert.deepEqual(JSON.parse(localStorage.getItem(clave)), [version(1)]);
  assert.deepEqual(structuredClone(await store.read()), [version(1)]);
});

test("recuperar mantiene la copia local si otra escritura la cambia durante la fusión", async () => {
  const localStorage = almacenamientoLocal();
  const original = JSON.stringify([version(1)]);
  const posterior = JSON.stringify([version(1), version(2)]);
  localStorage.setItem(clave, original);
  const leer = localStorage.getItem;
  localStorage.getItem = key => {
    const valor = leer(key);
    if (key === clave && valor === original) localStorage.setItem(key, posterior);
    return valor;
  };
  const store = await T.openVersionStore({ indexedDB: indexedDBDePrueba(), localStorage });
  assert.deepEqual(await store.read(), [version(1)]);
  assert.equal(localStorage.getItem(clave), posterior);
});

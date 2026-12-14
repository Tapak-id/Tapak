// Draf foto disimpan di IndexedDB agar tetap ada saat offline.
const DB = "tapak-drafts";
const STORE = "photos";

type Draft = { id: string; blob: Blob; lat?: number; lng?: number; accuracyM?: number; at: number };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = run(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export const saveDraft = (d: Draft) => tx("readwrite", (s) => s.put(d)).then(() => undefined);
export const deleteDraft = (id: string) => tx("readwrite", (s) => s.delete(id)).then(() => undefined);
export const loadDrafts = () => tx<Draft[]>("readonly", (s) => s.getAll());

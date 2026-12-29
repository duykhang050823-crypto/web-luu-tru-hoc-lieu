/**
 * Wrapper IndexedDB tối giản (Promise-based) cho chế độ Demo cục bộ.
 * Lưu được Blob dung lượng lớn mà không làm tràn localStorage.
 */
const DB_NAME = "kho-hoc-lieu-so";
const DB_VERSION = 1;

export type StoreName = "resources" | "users" | "collections" | "collection_items" | "likes" | "files" | "meta";

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("resources")) {
        const s = db.createObjectStore("resources", { keyPath: "id" });
        s.createIndex("owner_id", "owner_id");
        s.createIndex("slug", "slug", { unique: true });
      }
      if (!db.objectStoreNames.contains("users")) {
        const s = db.createObjectStore("users", { keyPath: "id" });
        s.createIndex("email", "email", { unique: true });
      }
      if (!db.objectStoreNames.contains("collections")) {
        const s = db.createObjectStore("collections", { keyPath: "id" });
        s.createIndex("user_id", "user_id");
      }
      if (!db.objectStoreNames.contains("collection_items")) {
        const s = db.createObjectStore("collection_items", { keyPath: ["collection_id", "resource_id"] });
        s.createIndex("collection_id", "collection_id");
        s.createIndex("user_id", "user_id");
      }
      if (!db.objectStoreNames.contains("likes")) {
        const s = db.createObjectStore("likes", { keyPath: ["user_id", "resource_id"] });
        s.createIndex("user_id", "user_id");
      }
      if (!db.objectStoreNames.contains("files")) db.createObjectStore("files", { keyPath: "id" });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGetAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  return wrap(db.transaction(store, "readonly").objectStore(store).getAll()) as Promise<T[]>;
}

export async function idbGetAllByIndex<T>(store: StoreName, index: string, value: IDBValidKey): Promise<T[]> {
  const db = await openDb();
  return wrap(db.transaction(store, "readonly").objectStore(store).index(index).getAll(value)) as Promise<T[]>;
}

export async function idbGet<T>(store: StoreName, key: IDBValidKey): Promise<T | undefined> {
  const db = await openDb();
  return wrap(db.transaction(store, "readonly").objectStore(store).get(key)) as Promise<T | undefined>;
}

export async function idbGetByIndex<T>(store: StoreName, index: string, value: IDBValidKey): Promise<T | undefined> {
  const db = await openDb();
  return wrap(db.transaction(store, "readonly").objectStore(store).index(index).get(value)) as Promise<T | undefined>;
}

export async function idbPut<T>(store: StoreName, value: T): Promise<void> {
  const db = await openDb();
  await wrap(db.transaction(store, "readwrite").objectStore(store).put(value));
}

export async function idbPutMany<T>(store: StoreName, values: T[]): Promise<void> {
  if (values.length === 0) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    const os = tx.objectStore(store);
    values.forEach((v) => os.put(v));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function idbDelete(store: StoreName, key: IDBValidKey): Promise<void> {
  const db = await openDb();
  await wrap(db.transaction(store, "readwrite").objectStore(store).delete(key));
}

export async function idbClear(store: StoreName): Promise<void> {
  const db = await openDb();
  await wrap(db.transaction(store, "readwrite").objectStore(store).clear());
}

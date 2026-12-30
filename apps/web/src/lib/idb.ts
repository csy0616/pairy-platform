"use client";

// 아주 작은 IndexedDB 저장소: 찍다 만 사진(초안)과 데모 앨범. localStorage 는 5MB 라 사진을 못 넣음

const open = () =>
  new Promise<IDBDatabase>((ok, bad) => {
    const r = indexedDB.open("pairy", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, bad) => {
      const tx = db.transaction("kv", mode);
      const req = fn(tx.objectStore("kv"));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = tx.onabort = () => bad(tx.error ?? req.error);
    });
  } finally {
    db.close();
  }
}

export const idbGet = <T>(key: string) => run<T | undefined>("readonly", (s) => s.get(key));
export const idbSet = (key: string, value: unknown) => run("readwrite", (s) => s.put(value, key));
export const idbDel = (key: string) => run("readwrite", (s) => s.delete(key));
export const idbKeys = async (prefix: string) =>
  (await run("readonly", (s) => s.getAllKeys())).filter((k): k is string => typeof k === "string" && k.startsWith(prefix));

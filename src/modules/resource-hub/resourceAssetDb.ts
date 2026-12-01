import { StoredDatasetAsset } from './types';

const DB_NAME = 'pharmlab_universal_resources_db';
const DB_VERSION = 1;
const STORE_DATASETS = 'datasets';

let dbPromise: Promise<IDBDatabase> | null = null;

function openResourceDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable in this runtime.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DATASETS)) {
        const store = db.createObjectStore(STORE_DATASETS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open Resource Hub IndexedDB.'));
    };
  });

  return dbPromise;
}

function wrapReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB request failed.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted.'));
  });
}

export async function getAllDatasetAssets(): Promise<StoredDatasetAsset[]> {
  try {
    const db = await openResourceDb();
    const tx = db.transaction(STORE_DATASETS, 'readonly');
    const list = await wrapReq<StoredDatasetAsset[]>(tx.objectStore(STORE_DATASETS).getAll());
    return (list || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export async function getDatasetAssetById(id: string): Promise<StoredDatasetAsset | null> {
  try {
    const db = await openResourceDb();
    const tx = db.transaction(STORE_DATASETS, 'readonly');
    const item = await wrapReq<StoredDatasetAsset | undefined>(tx.objectStore(STORE_DATASETS).get(id));
    return item || null;
  } catch {
    return null;
  }
}

export async function saveDatasetAsset(asset: StoredDatasetAsset): Promise<StoredDatasetAsset> {
  const db = await openResourceDb();
  const tx = db.transaction(STORE_DATASETS, 'readwrite');
  tx.objectStore(STORE_DATASETS).put(asset);
  await txDone(tx);
  return asset;
}

export async function deleteDatasetAsset(id: string): Promise<void> {
  try {
    const db = await openResourceDb();
    const tx = db.transaction(STORE_DATASETS, 'readwrite');
    tx.objectStore(STORE_DATASETS).delete(id);
    await txDone(tx);
  } catch {
    // ignore cleanup failure
  }
}

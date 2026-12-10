import { SavedRegionCaptureRecord } from '../types';

const IDB_NAME = 'scholaros_region_captures_db';
const IDB_VERSION = 1;
const IDB_STORE = 'captures';
const IDB_KEY = 'history_v1';
const META_STORAGE_KEY = 'scholaros_region_captures_meta_v1';
export const REGION_CAPTURES_EVENT = 'scholaros:region-captures-changed';
const MAX_SAVED_CAPTURES = 24;

let idbPromise: Promise<IDBDatabase | null> | null = null;

function openCapturesDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

function emitChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(REGION_CAPTURES_EVENT));
  } catch {
    // ignore
  }
}

async function readFromIDB(): Promise<SavedRegionCaptureRecord[]> {
  const db = await openCapturesDB();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        resolve(Array.isArray(req.result) ? (req.result as SavedRegionCaptureRecord[]) : []);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function writeToIDB(records: SavedRegionCaptureRecord[]): Promise<void> {
  const db = await openCapturesDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(records, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function saveMetaFallback(records: SavedRegionCaptureRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    const compact = records.map((r) => ({
      id: r.id,
      sourceLabel: r.sourceLabel,
      destination: r.destination,
      capturedAt: r.capturedAt,
      width: r.width,
      height: r.height,
    }));
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // ignore
  }
}

export async function loadSavedRegionCaptures(): Promise<SavedRegionCaptureRecord[]> {
  const rows = await readFromIDB();
  return [...rows].sort((a, b) => Date.parse(b.capturedAt) - Date.parse(a.capturedAt));
}

export async function saveRegionCaptureRecord(
  record: SavedRegionCaptureRecord
): Promise<SavedRegionCaptureRecord[]> {
  const existing = await readFromIDB();
  const next = [record, ...existing.filter((r) => r.id !== record.id)].slice(
    0,
    MAX_SAVED_CAPTURES
  );
  await writeToIDB(next);
  saveMetaFallback(next);
  emitChanged();
  return next;
}

export async function deleteRegionCaptureRecord(
  id: string
): Promise<SavedRegionCaptureRecord[]> {
  const existing = await readFromIDB();
  const next = existing.filter((r) => r.id !== id);
  await writeToIDB(next);
  saveMetaFallback(next);
  emitChanged();
  return next;
}

export async function clearAllRegionCaptures(): Promise<void> {
  await writeToIDB([]);
  saveMetaFallback([]);
  emitChanged();
}

export function subscribeRegionCaptureHistory(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(REGION_CAPTURES_EVENT, cb);
  return () => window.removeEventListener(REGION_CAPTURES_EVENT, cb);
}

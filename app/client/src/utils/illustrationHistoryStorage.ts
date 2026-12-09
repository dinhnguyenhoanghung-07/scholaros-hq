import type {
  IllustrationAspectRatio,
  IllustrationTone,
  ImageEditMode,
  ImageLayerInfo,
  ImageOutputFormat,
  ImageResolution,
} from '../services/aiClient';

export type SavedIllustrationSource = 'lesson' | 'tutor' | 'drawer' | 'notes';

export interface SavedIllustrationVersion {
  id: string;
  imageUrl: string;
  caption: string;
  model: string;
  modelUsed?: string;
  prompt: string;
  userPrompt?: string;
  aspectRatio?: IllustrationAspectRatio;
  tone?: IllustrationTone;
  resolution?: ImageResolution;
  outputFormat?: ImageOutputFormat;
  transparentBg?: boolean;
  editMode?: ImageEditMode;
  hexPalette?: string[];
  svgContent?: string;
  layers?: ImageLayerInfo[];
  feedback?: string;
  createdAt?: string;
}

export interface SavedIllustrationRecord {
  id: string;
  title: string;
  source: SavedIllustrationSource;
  sourceLabel: string;
  lessonId?: string;
  activeVersionIndex: number;
  versions: SavedIllustrationVersion[];
  createdAt: string;
  updatedAt: string;
}

const DB_NAME = 'scholaros_illustrations_db';
const DB_VERSION = 1;
const STORE_NAME = 'illustrations';
const MAX_ILLUSTRATION_RECORDS = 60;
export const ILLUSTRATIONS_UPDATED_EVENT = 'scholaros-illustrations-updated';

// Graceful in-memory fallback if IndexedDB is blocked (e.g. strict private browsing / SSR)
const memoryFallbackStore = new Map<string, SavedIllustrationRecord>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function notifyIllustrationsUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(ILLUSTRATIONS_UPDATED_EVENT));
  } catch {
    // Ignore CustomEvent dispatch errors in restricted environments
  }
}

function normalizeRecord(raw: SavedIllustrationRecord): SavedIllustrationRecord {
  const now = new Date().toISOString();
  const versions = Array.isArray(raw.versions)
    ? raw.versions
        .filter((v) => v && typeof v.imageUrl === 'string' && v.imageUrl.length > 0)
        .map((v) => ({
          ...v,
          createdAt: v.createdAt || raw.updatedAt || now,
        }))
    : [];
  const maxIdx = Math.max(0, versions.length - 1);
  const clampedActive = Math.max(0, Math.min(raw.activeVersionIndex || 0, maxIdx));
  return {
    id: raw.id,
    title: (raw.title || 'Ảnh minh họa học tập').trim() || 'Ảnh minh họa học tập',
    source: raw.source,
    sourceLabel: (raw.sourceLabel || 'ScholarOS').trim() || 'ScholarOS',
    lessonId: raw.lessonId || undefined,
    activeVersionIndex: clampedActive,
    versions,
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
  };
}

function sortNewestFirst(records: SavedIllustrationRecord[]): SavedIllustrationRecord[] {
  return [...records].sort((a, b) => {
    const tB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    const tA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    if (tB !== tA) return tB - tA;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

function openDB(): Promise<IDBDatabase | null> {
  if (!isIndexedDBAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
          store.createIndex('lessonId', 'lessonId', { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function readAllFromDB(db: IDBDatabase): Promise<SavedIllustrationRecord[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rawList = Array.isArray(req.result)
          ? (req.result as SavedIllustrationRecord[])
          : [];
        const normalized = rawList
          .filter((item) => item && typeof item.id === 'string' && Array.isArray(item.versions))
          .map(normalizeRecord)
          .filter((item) => item.versions.length > 0);
        resolve(sortNewestFirst(normalized));
      };
      req.onerror = () => resolve([]);
    } catch {
      dbPromise = null;
      resolve(sortNewestFirst(Array.from(memoryFallbackStore.values())));
    }
  });
}

function pruneMemoryFallback(): void {
  const sorted = sortNewestFirst(Array.from(memoryFallbackStore.values()));
  if (sorted.length <= MAX_ILLUSTRATION_RECORDS) return;
  for (const stale of sorted.slice(MAX_ILLUSTRATION_RECORDS)) {
    memoryFallbackStore.delete(stale.id);
  }
}

export async function listIllustrations(): Promise<SavedIllustrationRecord[]> {
  const db = await openDB();
  if (!db) {
    return sortNewestFirst(Array.from(memoryFallbackStore.values()));
  }
  return readAllFromDB(db);
}

export async function getLessonIllustration(
  lessonId: string
): Promise<SavedIllustrationRecord | null> {
  const cleanId = (lessonId || '').trim();
  if (!cleanId) return null;

  const all = await listIllustrations();
  const matched = all.find(
    (rec) => rec.lessonId === cleanId || rec.id === `lesson-${cleanId}`
  );
  return matched || null;
}

export async function saveIllustrationRecord(
  record: SavedIllustrationRecord
): Promise<SavedIllustrationRecord> {
  const normalized = normalizeRecord(record);
  if (normalized.versions.length === 0) {
    return normalized;
  }

  const db = await openDB();
  if (!db) {
    memoryFallbackStore.set(normalized.id, normalized);
    pruneMemoryFallback();
    notifyIllustrationsUpdated();
    return normalized;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(normalized);

      // Keep at most MAX_ILLUSTRATION_RECORDS newest records
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const list = Array.isArray(getAllReq.result)
          ? (getAllReq.result as SavedIllustrationRecord[])
          : [];
        if (list.length > MAX_ILLUSTRATION_RECORDS) {
          const sorted = sortNewestFirst(list);
          for (const stale of sorted.slice(MAX_ILLUSTRATION_RECORDS)) {
            if (stale?.id && stale.id !== normalized.id) {
              try {
                store.delete(stale.id);
              } catch {
                // ignore individual delete errors
              }
            }
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      dbPromise = null;
      memoryFallbackStore.set(normalized.id, normalized);
      pruneMemoryFallback();
      resolve();
    }
  });

  notifyIllustrationsUpdated();
  return normalized;
}

export async function deleteIllustrationRecord(id: string): Promise<void> {
  const cleanId = (id || '').trim();
  if (!cleanId) return;

  memoryFallbackStore.delete(cleanId);

  const db = await openDB();
  if (!db) {
    notifyIllustrationsUpdated();
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(cleanId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      dbPromise = null;
      resolve();
    }
  });

  notifyIllustrationsUpdated();
}

export function subscribeIllustrationHistory(cb: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const listener = () => {
    cb();
  };
  window.addEventListener(ILLUSTRATIONS_UPDATED_EVENT, listener);
  return () => {
    window.removeEventListener(ILLUSTRATIONS_UPDATED_EVENT, listener);
  };
}

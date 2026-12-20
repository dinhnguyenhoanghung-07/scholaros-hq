import { CloudSyncConfig, ScholarData, normalizeGeminiModelId } from '../types';
import { canPersist, isCurrentGenerationAuthoritative } from '../storage/bootstrap';
import { withOrdinaryPersistLock } from '../storage/restoreJournal';

export const LS_KEY = 'scholaros_state_v1';
const IDB_NAME = 'ScholarOSDB';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'primary';

function migrateStoredScholarData(raw: ScholarData | null): {
  data: ScholarData | null;
  changed: boolean;
} {
  if (!raw) return { data: null, changed: false };
  if (!raw.settings) return { data: raw, changed: false };

  const prevModel = raw.settings.aiModel as unknown;
  const nextModel = normalizeGeminiModelId(prevModel);
  if (prevModel === nextModel) {
    return { data: raw, changed: false };
  }

  return {
    data: {
      ...raw,
      settings: {
        ...raw.settings,
        aiModel: nextModel,
      },
    },
    changed: true,
  };
}

export function buildCleanLearningSnapshot(
  existing: ScholarData | null,
  fallback: ScholarData
): ScholarData {
  const baseSettings = existing?.settings
    ? {
        ...fallback.settings,
        ...existing.settings,
        aiModel: normalizeGeminiModelId(existing.settings.aiModel),
        cloudSync: {
          ...fallback.settings.cloudSync,
          ...(existing.settings.cloudSync || {}),
        },
      }
    : {
        ...fallback.settings,
        aiModel: normalizeGeminiModelId(fallback.settings.aiModel),
      };

  return {
    ...fallback,
    version: existing?.version ?? fallback.version,
    updatedAt: new Date().toISOString(),
    notes: [],
    library: [],
    decks: [],
    cards: [],
    quizzes: [],
    mistakes: [],
    tasks: [],
    goals: [],
    schedule: [],
    sessions: [],
    reflections: [],
    scratchpad: '',
    settings: baseSettings,
  };
}

function openIDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadLocalSyncFallback(): ScholarData | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ScholarData;
    const { data, changed } = migrateStoredScholarData(parsed);
    if (data && changed) {
      try {
        window.localStorage.setItem(LS_KEY, JSON.stringify(data));
      } catch {
        // ignore quota errors during silent migration
      }
    }
    return data;
  } catch {
    return null;
  }
}

export async function loadFromIndexedDBStrict(): Promise<{
  ok: boolean;
  data: ScholarData | null;
  error?: string;
}> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return { ok: true, data: null };
  }
  const db = await openIDB();
  if (!db) {
    return { ok: false, data: null, error: 'Không mở được IndexedDB hồ sơ chính (ScholarOSDB).' };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const raw = (req.result as ScholarData) || null;
        const { data } = migrateStoredScholarData(raw);
        resolve({ ok: true, data });
      };
      req.onerror = () =>
        resolve({ ok: false, data: null, error: req.error?.message || 'Lỗi đọc ScholarOSDB.' });
      tx.onabort = () =>
        resolve({ ok: false, data: null, error: tx.error?.message || 'Giao dịch đọc ScholarOSDB bị hủy.' });
    } catch (err) {
      resolve({
        ok: false,
        data: null,
        error: err instanceof Error ? err.message : 'Ngoại lệ đọc ScholarOSDB.',
      });
    }
  });
}

export async function loadFromIndexedDB(): Promise<ScholarData | null> {
  const res = await loadFromIndexedDBStrict();
  return res.ok ? res.data : null;
}

export interface StrictSaveResult {
  ok: boolean;
  savedLocal: boolean;
  savedIdb: boolean;
  error?: string;
}

export async function saveLocalDataStrict(data: ScholarData): Promise<StrictSaveResult> {
  const { data: migrated } = migrateStoredScholarData(data);
  const payload = migrated || data;
  const serialized = JSON.stringify(payload);

  let savedLocal = false;
  let localError: string | undefined;
  if (typeof window !== 'undefined' && 'localStorage' in window) {
    try {
      window.localStorage.setItem(LS_KEY, serialized);
      const readBack = window.localStorage.getItem(LS_KEY);
      if (readBack === serialized) {
        savedLocal = true;
      } else {
        localError = 'Dữ liệu đọc lại từ localStorage không khớp.';
      }
    } catch (err) {
      localError = err instanceof Error ? err.message : 'localStorage từ chối ghi dữ liệu.';
    }
  }

  let savedIdb = false;
  let idbError: string | undefined;
  const db = await openIDB();
  if (db) {
    savedIdb = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.put(payload, IDB_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => {
          idbError = tx.error?.message || 'IndexedDB lỗi khi ghi.';
          resolve(false);
        };
        tx.onabort = () => {
          idbError = tx.error?.message || 'IndexedDB hủy giao dịch ghi.';
          resolve(false);
        };
      } catch (err) {
        idbError = err instanceof Error ? err.message : 'IndexedDB lỗi ngoại lệ.';
        resolve(false);
      }
    });
  }

  const ok = savedLocal || savedIdb;
  return {
    ok,
    savedLocal,
    savedIdb,
    error: ok ? undefined : [localError, idbError].filter(Boolean).join(' | ') || 'Không thể lưu dữ liệu.',
  };
}

export interface SaveLocalDataOptions {
  /**
   * Re-evaluated after waiting on the in-tab persist queue, acquiring the shared restore lock,
   * and checking generation authority — immediately before mutating localStorage or IndexedDB.
   * Return true to abort a superseded/stale edit without writing anything.
   */
  isSuperseded?: () => boolean;
}

export type SaveLocalDataStatus = 'saved' | 'superseded' | 'blocked';

let localDataPersistQueue: Promise<unknown> = Promise.resolve();

export async function saveLocalDataWithStatus(
  data: ScholarData,
  options?: SaveLocalDataOptions
): Promise<SaveLocalDataStatus> {
  if (options?.isSuperseded?.()) return 'superseded';
  if (!canPersist()) return 'blocked';

  const run = async (): Promise<SaveLocalDataStatus> => {
    if (options?.isSuperseded?.()) return 'superseded';
    if (!canPersist()) return 'blocked';
    const result = await withOrdinaryPersistLock<SaveLocalDataStatus>(async () => {
      if (options?.isSuperseded?.()) return 'superseded';
      if (!canPersist()) return 'blocked';
      if (!(await isCurrentGenerationAuthoritative())) return 'blocked';
      if (options?.isSuperseded?.()) return 'superseded';
      const res = await saveLocalDataStrict(data);
      return res.ok ? 'saved' : 'blocked';
    });
    return result ?? 'blocked';
  };

  const task = localDataPersistQueue.then(run, run);
  localDataPersistQueue = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}

export async function saveLocalData(
  data: ScholarData,
  options?: SaveLocalDataOptions
): Promise<boolean> {
  return (await saveLocalDataWithStatus(data, options)) === 'saved';
}

export async function restoreLegacyIdbSnapshot(snapshot: ScholarData | null): Promise<boolean> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return true;
  }
  const db = await openIDB();
  if (!db) return false;
  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (snapshot === null) {
        store.delete(IDB_KEY);
      } else {
        store.put(snapshot, IDB_KEY);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export function validateSupabaseUrl(url: string): string | null {
  try {
    const trimmed = url.trim().replace(/\/+$/, '');
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return trimmed;
  } catch {
    return null;
  }
}

/**
 * Optional Lightweight Supabase PostgREST Sync
 * Requires table `scholaros_snapshots (id text primary key, payload jsonb, updated_at timestamptz)`
 */
export async function pushToSupabase(config: CloudSyncConfig, data: ScholarData): Promise<void> {
  const baseUrl = validateSupabaseUrl(config.supabaseUrl);
  if (!baseUrl) {
    throw new Error('URL Supabase không hợp lệ (phải bắt đầu bằng https://).');
  }
  const anonKey = config.supabaseAnonKey.trim();
  const syncKey = config.syncKey.trim();
  if (!anonKey || !syncKey) {
    throw new Error('Vui lòng điền đầy đủ Supabase Anon Key và Mã đồng bộ (Sync ID).');
  }

  // Strip private credentials and lock hashes so sensitive data never leaves local device storage
  const sanitizedPayload: ScholarData = {
    ...data,
    settings: {
      ...data.settings,
      geminiApiKey: '',
      privacyLock: undefined,
      cloudSync: {
        supabaseUrl: '',
        supabaseAnonKey: '',
        syncKey: '',
        autoSync: data.settings.cloudSync.autoSync,
      },
    },
  };

  const res = await fetch(`${baseUrl}/rest/v1/scholaros_snapshots`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      id: syncKey,
      payload: sanitizedPayload,
      updated_at: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Đồng bộ lên đám mây thất bại (${res.status}): ${errText.slice(0, 140) || 'Kiểm tra bảng scholaros_snapshots và RLS.'}`);
  }
}

export async function pullFromSupabase(config: CloudSyncConfig): Promise<ScholarData> {
  const baseUrl = validateSupabaseUrl(config.supabaseUrl);
  if (!baseUrl) {
    throw new Error('URL Supabase không hợp lệ (phải bắt đầu bằng https://).');
  }
  const anonKey = config.supabaseAnonKey.trim();
  const syncKey = config.syncKey.trim();
  if (!anonKey || !syncKey) {
    throw new Error('Vui lòng điền đầy đủ Supabase Anon Key và Mã đồng bộ (Sync ID).');
  }

  const encodedId = encodeURIComponent(syncKey);
  const res = await fetch(`${baseUrl}/rest/v1/scholaros_snapshots?id=eq.${encodedId}&select=payload,updated_at`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Tải dữ liệu từ đám mây thất bại (${res.status}).`);
  }

  const rows = (await res.json()) as Array<{ payload?: ScholarData; updated_at?: string }>;
  if (!Array.isArray(rows) || rows.length === 0 || !rows[0].payload) {
    throw new Error('Không tìm thấy bản sao lưu nào với Mã đồng bộ này trên Supabase.');
  }

  const pulled = rows[0].payload;
  // Preserve local cloud sync credentials & auto-migrate legacy model IDs
  return {
    ...pulled,
    settings: {
      ...pulled.settings,
      aiModel: normalizeGeminiModelId(pulled.settings?.aiModel),
      cloudSync: {
        ...config,
        lastSyncedAt: new Date().toISOString(),
      },
    },
  };
}

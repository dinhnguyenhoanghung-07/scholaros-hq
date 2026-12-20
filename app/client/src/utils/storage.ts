import { CloudSyncConfig, ScholarData, normalizeGeminiModelId } from '../types';
import {
  canPersist,
  getActiveDriver,
  getGenerationState,
  isCurrentGenerationAuthoritative,
  registerBootResetHookForTests,
} from '../storage/bootstrap';
import { withOrdinaryPersistLock } from '../storage/restoreJournal';
import { canonicalEqual, nextMonotonicProfileIso, reconcileProfileSnapshots3Way } from './profileMerge';

export const LS_KEY = 'scholaros_state_v1';
export const PROFILE_WRITE_REVISION_LS_KEY = 'scholaros_profile_write_rev_v1';
export const PROFILE_WRITE_REVISION_META_KEY = 'profile_write_rev';
export const PROFILE_ORDINARY_WRITE_LOCK_NAME = 'scholaros_profile_ordinary_write_lock';
const IDB_NAME = 'ScholarOSDB';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'primary';

interface ProfileWriteRevisionRecord {
  generationKey: string;
  revision: number;
  updatedAt: string;
}

let inMemoryProfileWriteRev: { generationKey: string; revision: number } = {
  generationKey: '',
  revision: 0,
};

function currentProfileGenerationKey(): string {
  const { activeGeneration, activeRevision } = getGenerationState();
  return `${activeGeneration}:${activeRevision}`;
}

function parseProfileWriteRevRecord(raw: unknown, targetGenKey: string): number {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return 0;
  const obj = raw as Partial<ProfileWriteRevisionRecord>;
  if (obj.generationKey !== targetGenKey) return 0;
  return typeof obj.revision === 'number' && Number.isFinite(obj.revision) && obj.revision > 0
    ? obj.revision
    : 0;
}

export async function readDurableProfileWriteRevision(generationKey?: string): Promise<number> {
  const genKey = generationKey || currentProfileGenerationKey();
  let rev = inMemoryProfileWriteRev.generationKey === genKey ? inMemoryProfileWriteRev.revision : 0;

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(PROFILE_WRITE_REVISION_LS_KEY);
      if (raw) {
        rev = Math.max(rev, parseProfileWriteRevRecord(JSON.parse(raw), genKey));
      }
    } catch {
      // Ignore parse/storage restrictions
    }
  }

  try {
    const meta = await getActiveDriver().get<unknown>('meta', PROFILE_WRITE_REVISION_META_KEY);
    rev = Math.max(rev, parseProfileWriteRevRecord(meta, genKey));
  } catch {
    // Ignore driver unavailability
  }

  inMemoryProfileWriteRev = { generationKey: genKey, revision: rev };
  return rev;
}

async function writeDurableProfileWriteRevision(
  generationKey: string,
  revision: number
): Promise<void> {
  const rec: ProfileWriteRevisionRecord = {
    generationKey,
    revision,
    updatedAt: new Date().toISOString(),
  };
  inMemoryProfileWriteRev = { generationKey, revision };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(PROFILE_WRITE_REVISION_LS_KEY, JSON.stringify(rec));
    } catch {
      // Ignore quota restrictions; meta store retains revision
    }
  }

  try {
    await getActiveDriver().put('meta', PROFILE_WRITE_REVISION_META_KEY, rec);
  } catch {
    // Ignore driver unavailability
  }
}

export async function resetDurableProfileWriteRevisionForGeneration(
  generationKey: string
): Promise<void> {
  await writeDurableProfileWriteRevision(generationKey, 0);
}

async function withProfileWriteExclusiveLock<T>(fn: () => Promise<T>): Promise<T> {
  const lockManager =
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
      ? navigator.locks
      : null;
  if (!lockManager) {
    return fn();
  }
  return lockManager.request(PROFILE_ORDINARY_WRITE_LOCK_NAME, { mode: 'exclusive' }, async () =>
    fn()
  );
}

registerBootResetHookForTests(() => {
  inMemoryProfileWriteRev = { generationKey: '', revision: 0 };
});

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

export function pickFresherDurableProfile(
  idbData: ScholarData | null,
  lsData: ScholarData | null
): { data: ScholarData | null; idbStale: boolean } {
  if (!idbData) return { data: lsData, idbStale: Boolean(lsData) };
  if (!lsData) return { data: idbData, idbStale: false };
  const idbMs = Date.parse(idbData.updatedAt || '') || 0;
  const lsMs = Date.parse(lsData.updatedAt || '') || 0;
  if (lsMs > idbMs) {
    return { data: lsData, idbStale: true };
  }
  return { data: idbData, idbStale: false };
}

export async function saveLocalDataStrict(data: ScholarData): Promise<StrictSaveResult> {
  const { data: migrated } = migrateStoredScholarData(data);
  const payload = migrated || data;
  const serialized = JSON.stringify(payload);
  const hasIdb =
    typeof window !== 'undefined' && 'indexedDB' in window && Boolean(window.indexedDB);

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
  } else if (hasIdb) {
    idbError = 'Không mở được IndexedDB hồ sơ chính (ScholarOSDB).';
  }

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

  // Require verified IndexedDB commit whenever IndexedDB is available so partial LS-only writes
  // never advance profileWriteRevision or become a misleading reconciliation baseline.
  const ok = hasIdb ? savedIdb : savedLocal;
  return {
    ok,
    savedLocal,
    savedIdb,
    error: ok ? undefined : [idbError, localError].filter(Boolean).join(' | ') || 'Không thể lưu dữ liệu.',
  };
}

export interface SaveLocalDataOptions {
  /**
   * Re-evaluated after waiting on the in-tab persist queue, acquiring the shared restore lock,
   * and checking generation authority — immediately before mutating localStorage or IndexedDB.
   * Return true to abort a superseded/stale edit without writing anything.
   */
  isSuperseded?: () => boolean;
  /**
   * Last known durable baseline snapshot in this tab for 3-way reconciliation against newer
   * cross-tab commits within the same restore generation.
   */
  baseData?: ScholarData | null;
  /**
   * Last known durable ordinary-write revision observed in this tab for the active generation.
   */
  baseWriteRevision?: number;
  /**
   * Set true ONLY for intentional whole-profile replacements (e.g. Clean Slate reset).
   */
  replaceAll?: boolean;
  /**
   * When used with `replaceAll: true` (Clean Slate reset), reads the latest authoritative durable
   * profile under the profile write lock and preserves its settings while clearing learning data.
   */
  preserveDurableSettings?: boolean;
  /**
   * Invoked after a verified durable write commits with the exact merged payload and revision.
   */
  onCommitted?: (committed: {
    data: ScholarData;
    writeRevision: number;
    reconciledFromDurable: boolean;
  }) => void;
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
    const result = await withOrdinaryPersistLock<SaveLocalDataStatus>(async () =>
      withProfileWriteExclusiveLock<SaveLocalDataStatus>(async () => {
        if (options?.isSuperseded?.()) return 'superseded';
        if (!canPersist()) return 'blocked';
        if (!(await isCurrentGenerationAuthoritative())) return 'blocked';
        if (options?.isSuperseded?.()) return 'superseded';

        const genKey = currentProfileGenerationKey();
        const durableWriteRev = await readDurableProfileWriteRevision(genKey);
        const baseRev =
          typeof options?.baseWriteRevision === 'number' && Number.isFinite(options.baseWriteRevision)
            ? options.baseWriteRevision
            : 0;

        let payloadToSave = data;
        let reconciledFromDurable = false;

        const needsDurableRead =
          (!options?.replaceAll && Boolean(options?.baseData)) ||
          (Boolean(options?.replaceAll) && Boolean(options?.preserveDurableSettings));

        if (needsDurableRead) {
          const idbRes = await loadFromIndexedDBStrict();
          if (!idbRes.ok) {
            return 'blocked';
          }
          const { data: latestDurable } = pickFresherDurableProfile(
            idbRes.data,
            loadLocalSyncFallback()
          );

          if (options?.replaceAll && options?.preserveDurableSettings) {
            if (latestDurable) {
              const cleaned = buildCleanLearningSnapshot(latestDurable, data);
              const nextIso = nextMonotonicProfileIso(
                latestDurable.updatedAt,
                cleaned.updatedAt,
                latestDurable.updatedAt
              );
              payloadToSave = { ...cleaned, updatedAt: nextIso };
              reconciledFromDurable = !canonicalEqual(payloadToSave, data);
            }
          } else if (options?.baseData) {
            if (
              latestDurable &&
              (durableWriteRev > baseRev || !canonicalEqual(options.baseData, latestDurable))
            ) {
              payloadToSave = reconcileProfileSnapshots3Way(
                options.baseData,
                data,
                latestDurable
              );
              reconciledFromDurable = !canonicalEqual(payloadToSave, data);
            }
            const prevIso = latestDurable?.updatedAt || options.baseData.updatedAt;
            const nextIso = nextMonotonicProfileIso(prevIso, payloadToSave.updatedAt, prevIso);
            if (payloadToSave.updatedAt !== nextIso) {
              payloadToSave = { ...payloadToSave, updatedAt: nextIso };
            }
          }
        }

        if (options?.isSuperseded?.()) return 'superseded';
        const res = await saveLocalDataStrict(payloadToSave);
        if (!res.ok) return 'blocked';

        const nextWriteRev = Math.max(durableWriteRev, baseRev) + 1;
        await writeDurableProfileWriteRevision(genKey, nextWriteRev);
        options?.onCommitted?.({
          data: payloadToSave,
          writeRevision: nextWriteRev,
          reconciledFromDurable,
        });
        return 'saved';
      })
    );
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

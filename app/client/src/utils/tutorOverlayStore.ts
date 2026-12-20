import { ChatThreadMessage } from '../types';
import { canPersist } from '../storage/bootstrap';
import {
  clearChatTombstonesForRestore,
  getMessagesLatestActivityMs,
  isThreadTombstoned,
  loadChatTombstonesDurable,
  readChatTombstonesSync,
  recordDeletedChatThreadTombstone,
  recordResetAllChatTombstone,
  withChatHistoryWriteLock,
  type ChatTombstoneState,
} from './chatTombstones';
import { DurableSnapshotRetryQueue } from './durableSnapshotRetryQueue';

export const TUTOR_OVERLAY_STORAGE_KEY = 'scholaros_tutor_stream_overlay_v1';
export const TUTOR_OVERLAY_EVENT = 'scholaros:tutor-overlay-changed';

export const CHAT_HISTORY_IDB_NAME = 'scholaros_chat_history_db';
export const CHAT_HISTORY_IDB_VERSION = 1;
export const OVERLAY_IDB_STORE = 'overlay_threads';
export const CHAT_THREADS_IDB_STORE = 'chat_threads';
const OVERLAY_IDB_KEY = 'all';

export type OverlayMap = Record<string, ChatThreadMessage[]>;

export interface TutorOverlayChangedDetail {
  threadId?: string;
  messages?: ChatThreadMessage[];
  persisted?: boolean;
}

let lastMonotonicMs = 0;
let memoryCache: OverlayMap | null = null;
let idbPromise: Promise<IDBDatabase | null> | null = null;
let idbFactoryRef: IDBFactory | null = null;

/**
 * Shared IndexedDB handle for durable `Hỏi Em` chat threads and media-rich message history.
 */
export function openChatHistoryIDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  const currentFactory = window.indexedDB;
  if (idbPromise && idbFactoryRef === currentFactory) return idbPromise;
  idbFactoryRef = currentFactory;

  idbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(CHAT_HISTORY_IDB_NAME, CHAT_HISTORY_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(OVERLAY_IDB_STORE)) {
          db.createObjectStore(OVERLAY_IDB_STORE);
        }
        if (!db.objectStoreNames.contains(CHAT_THREADS_IDB_STORE)) {
          db.createObjectStore(CHAT_THREADS_IDB_STORE);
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

export async function readOverlayFromIDBStrict(): Promise<{
  ok: boolean;
  data: OverlayMap | null;
  error?: string;
}> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return { ok: true, data: null };
  }
  const db = await openChatHistoryIDB();
  if (!db) {
    return { ok: false, data: null, error: 'Không mở được IndexedDB overlay.' };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OVERLAY_IDB_STORE, 'readonly');
      const store = tx.objectStore(OVERLAY_IDB_STORE);
      const req = store.get(OVERLAY_IDB_KEY);
      req.onsuccess = () => {
        const val = req.result;
        resolve({
          ok: true,
          data: val && typeof val === 'object' && !Array.isArray(val) ? (val as OverlayMap) : null,
        });
      };
      req.onerror = () =>
        resolve({ ok: false, data: null, error: req.error?.message || 'Lỗi đọc IndexedDB overlay.' });
      tx.onabort = () =>
        resolve({ ok: false, data: null, error: tx.error?.message || 'Giao dịch đọc overlay bị hủy.' });
    } catch (err) {
      resolve({ ok: false, data: null, error: err instanceof Error ? err.message : 'Lỗi đọc overlay.' });
    }
  });
}

async function readOverlayFromIDB(): Promise<OverlayMap | null> {
  const res = await readOverlayFromIDBStrict();
  return res.ok ? res.data : null;
}

export function mergeOverlayMapsWithDurable(
  durable: OverlayMap | null,
  incoming: OverlayMap,
  tombstones: ChatTombstoneState
): OverlayMap {
  const result: OverlayMap = {};
  const allIds = new Set<string>([
    ...Object.keys(durable && typeof durable === 'object' ? durable : {}),
    ...Object.keys(incoming && typeof incoming === 'object' ? incoming : {}),
  ]);
  for (const tid of allIds) {
    const rawDurable = durable && Array.isArray(durable[tid]) ? durable[tid] : [];
    const rawIncoming = incoming && Array.isArray(incoming[tid]) ? incoming[tid] : [];
    const dAlive =
      rawDurable.length > 0 &&
      !isThreadTombstoned(tid, getMessagesLatestActivityMs(rawDurable), tombstones)
        ? rawDurable
        : [];
    const iAlive =
      rawIncoming.length > 0 &&
      !isThreadTombstoned(tid, getMessagesLatestActivityMs(rawIncoming), tombstones)
        ? rawIncoming
        : [];
    if (dAlive.length === 0 && iAlive.length === 0) continue;
    const merged = mergeAndSortThreadMessages(dAlive, iAlive);
    if (merged.length > 0) {
      result[tid] = merged;
    }
  }
  return result;
}

function overlayMapsEqualSimple(a: OverlayMap, b: OverlayMap): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

async function writeOverlayToIDB(
  next: OverlayMap,
  options?: { replace?: boolean }
): Promise<{ ok: boolean; merged?: OverlayMap; error?: string }> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return { ok: true, merged: next };
  }
  const db = await openChatHistoryIDB();
  if (!db) {
    return { ok: false, error: 'Không mở được IndexedDB overlay.' };
  }
  if (options?.replace) {
    await clearChatTombstonesForRestore();
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(OVERLAY_IDB_STORE, 'readwrite');
        const store = tx.objectStore(OVERLAY_IDB_STORE);
        store.put(next, OVERLAY_IDB_KEY);
        tx.oncomplete = () => resolve({ ok: true, merged: next });
        tx.onerror = () => resolve({ ok: false, error: tx.error?.message || 'Lỗi ghi IndexedDB overlay.' });
        tx.onabort = () => resolve({ ok: false, error: tx.error?.message || 'Giao dịch ghi overlay bị hủy.' });
      } catch (err) {
        resolve({ ok: false, error: err instanceof Error ? err.message : 'Ngoại lệ ghi IndexedDB overlay.' });
      }
    });
  }

  return withChatHistoryWriteLock(async () => {
    const tombstones = await loadChatTombstonesDurable();
    return new Promise<{ ok: boolean; merged?: OverlayMap; error?: string }>((resolve) => {
      let mergedSnapshot: OverlayMap = next;
      try {
        const tx = db.transaction(OVERLAY_IDB_STORE, 'readwrite');
        const store = tx.objectStore(OVERLAY_IDB_STORE);
        const getReq = store.get(OVERLAY_IDB_KEY);
        getReq.onerror = () =>
          resolve({ ok: false, error: getReq.error?.message || 'Lỗi đọc IndexedDB overlay trước khi gộp.' });
        getReq.onsuccess = () => {
          const val = getReq.result;
          const existingDurable =
            val && typeof val === 'object' && !Array.isArray(val) ? (val as OverlayMap) : null;
          mergedSnapshot = mergeOverlayMapsWithDurable(existingDurable, next, tombstones);
          store.put(mergedSnapshot, OVERLAY_IDB_KEY);
        };
        tx.oncomplete = () => resolve({ ok: true, merged: mergedSnapshot });
        tx.onerror = () => resolve({ ok: false, error: tx.error?.message || 'Lỗi ghi IndexedDB overlay.' });
        tx.onabort = () => resolve({ ok: false, error: tx.error?.message || 'Giao dịch ghi overlay bị hủy.' });
      } catch (err) {
        resolve({ ok: false, error: err instanceof Error ? err.message : 'Ngoại lệ ghi IndexedDB overlay.' });
      }
    });
  });
}

export async function restoreOverlayIdbSnapshot(snapshot: OverlayMap | null): Promise<boolean> {
  overlayPersistQueue.invalidateForGenerationChange();
  await clearChatTombstonesForRestore();
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    memoryCache = snapshot || {};
    return true;
  }
  const db = await openChatHistoryIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OVERLAY_IDB_STORE, 'readwrite');
      const store = tx.objectStore(OVERLAY_IDB_STORE);
      if (snapshot === null) {
        store.delete(OVERLAY_IDB_KEY);
      } else {
        store.put(snapshot, OVERLAY_IDB_KEY);
      }
      tx.oncomplete = () => {
        memoryCache = snapshot || {};
        resolve(true);
      };
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Generates a strictly monotonically increasing ISO timestamp string so rapid
 * consecutive message creations (e.g. AI image -> text prompt -> assistant reply)
 * always maintain an unambiguous chronological order.
 */
export function nextMonotonicIso(): string {
  const now = Date.now();
  const nextMs = now > lastMonotonicMs ? now : lastMonotonicMs + 1;
  lastMonotonicMs = nextMs;
  return new Date(nextMs).toISOString();
}

function readLocalStorageOverlay(): OverlayMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TUTOR_OVERLAY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as OverlayMap;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function getCache(): OverlayMap {
  if (memoryCache === null) {
    memoryCache = readLocalStorageOverlay();
  }
  return memoryCache;
}

export function resetTutorOverlayCacheForTests(): void {
  memoryCache = null;
  overlayPersistQueue.resetForTests();
}

function compactMessageForLocalStorage(m: ChatThreadMessage): ChatThreadMessage {
  const cleanAttachmentPreview =
    typeof m.attachmentPreviewUrl === 'string' && m.attachmentPreviewUrl.length <= 4096
      ? m.attachmentPreviewUrl
      : undefined;
  const cleanIllustrationUrl =
    typeof m.illustrationUrl === 'string' && m.illustrationUrl.length <= 4096
      ? m.illustrationUrl
      : undefined;

  let compactMath3d: ChatThreadMessage['math3dData'] = undefined;
  let keepMath3dKind = false;
  if (m.mediaKind === 'math3d' && m.math3dData) {
    try {
      const serialized = JSON.stringify(m.math3dData);
      if (serialized.length <= 32768) {
        compactMath3d = m.math3dData;
        keepMath3dKind = true;
      }
    } catch {
      compactMath3d = undefined;
    }
  }

  return {
    ...m,
    attachmentPreviewUrl: cleanAttachmentPreview,
    illustrationUrl: cleanIllustrationUrl,
    pastedImages: undefined,
    illustrationData: undefined,
    videoData: undefined,
    musicData: undefined,
    math3dData: compactMath3d,
    ...(keepMath3dKind
      ? { mediaKind: 'math3d' as const }
      : m.mediaKind
        ? { mediaKind: undefined }
        : {}),
  };
}

export function compactMessagesForChatThread(messages: ChatThreadMessage[]): ChatThreadMessage[] {
  return messages.map(compactMessageForLocalStorage);
}

function stripHeavyMediaForLocalStorage(map: OverlayMap, dropMediaMessages = false): OverlayMap {
  const compact: OverlayMap = {};
  for (const [tid, msgs] of Object.entries(map)) {
    if (!Array.isArray(msgs)) continue;
    const filtered = (dropMediaMessages ? msgs.filter((m) => !m.mediaKind) : msgs).map(
      compactMessageForLocalStorage
    );
    if (filtered.length > 0) {
      compact[tid] = filtered;
    }
  }
  return compact;
}

function persistLocalStorageOnly(next: OverlayMap): void {
  if (typeof window === 'undefined') return;
  try {
    const compactWithMediaMeta = stripHeavyMediaForLocalStorage(next, false);
    window.localStorage.setItem(TUTOR_OVERLAY_STORAGE_KEY, JSON.stringify(compactWithMediaMeta));
  } catch {
    try {
      window.localStorage.setItem(
        TUTOR_OVERLAY_STORAGE_KEY,
        JSON.stringify(stripHeavyMediaForLocalStorage(next, true))
      );
    } catch {
      // IndexedDB still retains full conversation history even if 5MB localStorage is full
    }
  }
}

function overlayContainsMedia(map: OverlayMap): boolean {
  for (const msgs of Object.values(map)) {
    if (!Array.isArray(msgs)) continue;
    for (const m of msgs) {
      if (
        Boolean(m.attachmentPreviewUrl) ||
        Boolean(m.illustrationUrl) ||
        Boolean(m.videoUrl) ||
        (Array.isArray(m.pastedImages) && m.pastedImages.length > 0) ||
        Boolean(m.illustrationData) ||
        Boolean(m.videoData) ||
        Boolean(m.musicData)
      ) {
        return true;
      }
    }
  }
  return false;
}

const overlayPersistQueue = new DurableSnapshotRetryQueue<OverlayMap>({
  scope: 'overlay',
  retryDelayMs: 100,
  detectHasMedia: overlayContainsMedia,
  writeDurable: async (next) => {
    const res = await writeOverlayToIDB(next);
    if (res.ok) {
      const committed = res.merged ?? next;
      memoryCache = committed;
      if (Object.keys(committed).length === 0) {
        try {
          window.localStorage.removeItem(TUTOR_OVERLAY_STORAGE_KEY);
        } catch {
          // ignore
        }
      } else {
        persistLocalStorageOnly(committed);
      }
      if (res.merged && !overlayMapsEqualSimple(res.merged, next)) {
        emitOverlayChanged({ persisted: false });
      }
    }
    return res;
  },
});

export function hasPendingTutorOverlayPersist(): boolean {
  return overlayPersistQueue.hasPending();
}

export function getTutorOverlayPersistVersionToken(): string {
  return overlayPersistQueue.getVersionToken();
}

export async function flushPendingTutorOverlayPersist(): Promise<boolean> {
  return overlayPersistQueue.flush();
}

export function invalidatePendingTutorOverlayPersist(nextGenerationKey?: string): void {
  overlayPersistQueue.invalidateForGenerationChange(nextGenerationKey);
}

function persistCache(next: OverlayMap): void {
  if (typeof window === 'undefined' || !canPersist()) return;
  // Announce pending cross-tab marker synchronously BEFORE publishing compacted records to localStorage;
  // skip publishing compacted localStorage copies when marker publication failed (e.g. QuotaExceededError).
  const announce = overlayPersistQueue.enqueue(next);
  if (announce.lsPublished) {
    const mergedLs = mergeOverlayMapsWithDurable(
      readLocalStorageOverlay(),
      next,
      readChatTombstonesSync()
    );
    persistLocalStorageOnly(mergedLs);
  }
}

function emitOverlayChanged(detail?: TutorOverlayChangedDetail): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent<TutorOverlayChangedDetail>(TUTOR_OVERLAY_EVENT, { detail }));
  } catch {
    // Ignore event dispatch failures
  }
}

export function getTutorOverlaySnapshot(): OverlayMap {
  return getCache();
}

export async function hydrateTutorOverlayFromIDBStrict(options?: {
  replace?: boolean;
}): Promise<{ ok: boolean; data: OverlayMap | null; error?: string }> {
  const res = await readOverlayFromIDBStrict();
  if (!res.ok) {
    return { ok: false, data: null, error: res.error };
  }

  const idbMap = res.data;
  if (options?.replace) {
    overlayPersistQueue.invalidateForGenerationChange();
    let nextCache: OverlayMap = {};
    if (idbMap) {
      try {
        nextCache = structuredClone(idbMap);
      } catch {
        nextCache = { ...idbMap };
      }
    }
    memoryCache = nextCache;
    emitOverlayChanged({ persisted: false });
    return { ok: true, data: nextCache };
  }

  const current = getCache();
  if (!idbMap) {
    return { ok: true, data: current };
  }

  const merged: OverlayMap = { ...current };
  let changed = false;

  for (const [tid, idbMsgs] of Object.entries(idbMap)) {
    if (!Array.isArray(idbMsgs) || idbMsgs.length === 0) continue;
    const existing = merged[tid] || [];
    const nextMsgs = mergeAndSortThreadMessages(existing, idbMsgs);
    if (
      nextMsgs.length !== existing.length ||
      nextMsgs.some((m, i) => m !== existing[i])
    ) {
      merged[tid] = nextMsgs;
      changed = true;
    }
  }

  memoryCache = merged;
  if (changed) {
    emitOverlayChanged({ persisted: false });
  }
  return { ok: true, data: merged };
}

/**
 * Hydrates the full `Hỏi Em` message history from IndexedDB and merges non-destructively
 * with any messages currently in memory / localStorage.
 */
export async function hydrateTutorOverlayFromIDB(): Promise<OverlayMap> {
  const res = await hydrateTutorOverlayFromIDBStrict();
  return res.ok && res.data ? res.data : getCache();
}

/**
 * Functional update for a single thread's overlay message list.
 * Always reads the latest authoritative snapshot to prevent stale-closure overwrites.
 */
export function updateTutorOverlayThread(
  threadId: string,
  updater: (prevMsgs: ChatThreadMessage[]) => ChatThreadMessage[],
  shouldPersist = true
): OverlayMap {
  const prevMap = getCache();
  const prevList = prevMap[threadId] || [];
  const nextList = updater(prevList);
  const allowPersist = shouldPersist && canPersist();
  const nextMap: OverlayMap = {
    ...prevMap,
    [threadId]: nextList,
  };
  memoryCache = nextMap;
  if (allowPersist) {
    persistCache(nextMap);
  }
  emitOverlayChanged({ threadId, messages: nextList, persisted: allowPersist });
  return nextMap;
}

export function replaceTutorOverlaySnapshot(nextMap: OverlayMap): OverlayMap {
  if (!canPersist()) return getCache();
  const safeMap = nextMap && typeof nextMap === 'object' && !Array.isArray(nextMap) ? nextMap : {};
  memoryCache = safeMap;
  persistCache(safeMap);
  emitOverlayChanged({ persisted: false });
  return safeMap;
}

export async function replaceTutorOverlaySnapshotDurable(nextMap: OverlayMap): Promise<OverlayMap> {
  overlayPersistQueue.invalidateForGenerationChange();
  const safeMap = nextMap && typeof nextMap === 'object' && !Array.isArray(nextMap) ? nextMap : {};
  if (typeof window !== 'undefined') {
    const idbRes = await writeOverlayToIDB(safeMap, { replace: true });
    if (!idbRes.ok) {
      throw new Error(idbRes.error || 'Không thể ghi dữ liệu overlay vào IndexedDB.');
    }
    memoryCache = safeMap;
    persistLocalStorageOnly(safeMap);
  } else {
    memoryCache = safeMap;
  }
  emitOverlayChanged({ persisted: false });
  return safeMap;
}

export function deleteTutorOverlayThread(threadId: string): OverlayMap {
  if (!canPersist()) return getCache();
  recordDeletedChatThreadTombstone(threadId);
  const prevMap = getCache();
  if (!(threadId in prevMap)) return prevMap;
  const nextMap: OverlayMap = { ...prevMap };
  delete nextMap[threadId];
  memoryCache = nextMap;
  persistCache(nextMap);
  emitOverlayChanged({ threadId, persisted: false });
  return nextMap;
}

export function clearAllTutorOverlay(): void {
  if (!canPersist()) return;
  recordResetAllChatTombstone();
  memoryCache = {};
  const announce = overlayPersistQueue.enqueue({});
  if (announce.lsPublished && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(TUTOR_OVERLAY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  emitOverlayChanged({ persisted: false });
}

function getMessageSortMs(msg: ChatThreadMessage): number {
  const parsed = Date.parse(msg.createdAt || '');
  return Number.isFinite(parsed) ? parsed : 0;
}

function mergeMessagePreservingRicherMedia(
  prev: ChatThreadMessage,
  next: ChatThreadMessage
): ChatThreadMessage {
  const merged: ChatThreadMessage = { ...prev, ...next };

  for (const field of ['attachmentPreviewUrl', 'illustrationUrl', 'videoUrl'] as const) {
    const prevVal = prev[field];
    const nextVal = next[field];
    if (
      typeof prevVal === 'string' &&
      prevVal.length > 0 &&
      (typeof nextVal !== 'string' || nextVal.length === 0 || prevVal.length > nextVal.length)
    ) {
      merged[field] = prevVal;
    }
  }

  if (
    Array.isArray(prev.pastedImages) &&
    prev.pastedImages.length > 0 &&
    (!Array.isArray(next.pastedImages) || next.pastedImages.length === 0)
  ) {
    merged.pastedImages = prev.pastedImages;
  }
  if (prev.illustrationData && !next.illustrationData) {
    merged.illustrationData = prev.illustrationData;
  }
  if (prev.videoData && !next.videoData) {
    merged.videoData = prev.videoData;
  }
  if (prev.musicData && !next.musicData) {
    merged.musicData = prev.musicData;
  }
  if (prev.math3dData && !next.math3dData) {
    merged.math3dData = prev.math3dData;
  }
  if (prev.mediaKind && !next.mediaKind) {
    merged.mediaKind = prev.mediaKind;
  }

  return merged;
}

/**
 * Merges base thread messages with live overlay messages (text + AI images/videos/music),
 * deduplicates by `id` (preserving richer media fields across compacted copies), and stably
 * sorts chronologically by `createdAt` ascending so earlier artifacts ALWAYS appear above later messages.
 */
export function mergeAndSortThreadMessages(
  base: ChatThreadMessage[],
  extra: ChatThreadMessage[]
): ChatThreadMessage[] {
  if (extra.length === 0 && base.length <= 1) return base;

  const byId = new Map<string, { msg: ChatThreadMessage; order: number }>();
  let order = 0;

  for (const m of base) {
    byId.set(m.id, { msg: m, order: order++ });
  }
  for (const m of extra) {
    const existing = byId.get(m.id);
    if (existing) {
      byId.set(m.id, {
        msg: mergeMessagePreservingRicherMedia(existing.msg, m),
        order: existing.order,
      });
    } else {
      byId.set(m.id, { msg: m, order: order++ });
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => {
      const tA = getMessageSortMs(a.msg);
      const tB = getMessageSortMs(b.msg);
      if (tA !== tB) return tA - tB;
      return a.order - b.order;
    })
    .map((entry) => entry.msg);
}

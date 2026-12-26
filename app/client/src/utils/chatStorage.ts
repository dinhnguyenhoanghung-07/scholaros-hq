import { ChatSubjectFilter, ChatThread, ChatThreadMessage, normalizeGeminiModelId } from '../types';
import { createId } from './helpers';
import { canPersist } from '../storage/bootstrap';
import {
  clearChatTombstonesForRestore,
  filterMessagesAfterTombstone,
  getThreadTombstoneCutoffMs,
  loadChatTombstonesDurable,
  readChatTombstonesSync,
  recordDeletedChatThreadTombstone,
  recordResetAllChatTombstone,
  withChatHistoryWriteLock,
  type ChatTombstoneState,
} from './chatTombstones';
import { DurableSnapshotRetryQueue } from './durableSnapshotRetryQueue';
import {
  CHAT_THREADS_IDB_STORE,
  clearAllTutorOverlay,
  compactMessagesForChatThread,
  mergeAndSortThreadMessages,
  openChatHistoryIDB,
} from './tutorOverlayStore';

export { compactMessagesForChatThread };

export const CHAT_THREADS_KEY = 'chatThreads';
export const ACTIVE_THREAD_ID_KEY = 'scholaros_active_chat_thread_v1';
export const CHAT_THREADS_RECONCILED_EVENT = 'scholaros:chat-threads-reconciled';
const CHAT_THREADS_IDB_KEY = 'threads';

function isDefaultThreadTitle(title: string): boolean {
  return title.startsWith('Cuộc trò chuyện mới') || title.startsWith('Góc hỏi đáp');
}

export function markChatThreadDeleted(threadId: string): void {
  if (typeof window === 'undefined' || !canPersist()) return;
  recordDeletedChatThreadTombstone(threadId);
}

function filterThreadByTombstone(
  t: ChatThread,
  tombstones: ChatTombstoneState
): ChatThread | null {
  const cutoff = getThreadTombstoneCutoffMs(t.id, tombstones);
  if (cutoff <= 0) return t;
  const rawMsgs = Array.isArray(t.messages) ? t.messages : [];
  if (rawMsgs.length > 0) {
    const aliveMsgs = filterMessagesAfterTombstone(t.id, rawMsgs, tombstones);
    if (aliveMsgs.length === 0) return null;
    return aliveMsgs.length === rawMsgs.length ? t : { ...t, messages: aliveMsgs };
  }
  const latestMeta = Math.max(
    Date.parse(t.createdAt || '') || 0,
    Date.parse(t.updatedAt || '') || 0
  );
  return latestMeta > cutoff ? t : null;
}

export function mergeChatThreadsWithDurable(
  durable: ChatThread[] | null,
  incoming: ChatThread[],
  tombstones: ChatTombstoneState
): ChatThread[] {
  const byId = new Map<string, ChatThread>();
  for (const t of incoming) {
    if (!t || typeof t.id !== 'string') continue;
    const filtered = filterThreadByTombstone(t, tombstones);
    if (!filtered) continue;
    byId.set(filtered.id, filtered);
  }
  if (Array.isArray(durable)) {
    for (const d of durable) {
      if (!d || typeof d.id !== 'string') continue;
      const filteredD = filterThreadByTombstone(d, tombstones);
      if (!filteredD) continue;
      const cur = byId.get(filteredD.id);
      if (!cur) {
        byId.set(filteredD.id, filteredD);
      } else {
        const mergedMsgs = mergeAndSortThreadMessages(filteredD.messages, cur.messages);
        const curTime = Date.parse(cur.updatedAt || '') || 0;
        const dTime = Date.parse(filteredD.updatedAt || '') || 0;
        let nextTitle = cur.title;
        if (isDefaultThreadTitle(cur.title) && !isDefaultThreadTitle(filteredD.title)) {
          nextTitle = filteredD.title;
        } else if (!isDefaultThreadTitle(cur.title) && isDefaultThreadTitle(filteredD.title)) {
          nextTitle = cur.title;
        } else {
          nextTitle = dTime > curTime ? filteredD.title : cur.title;
        }
        const nextUpdatedAt = dTime > curTime ? filteredD.updatedAt : cur.updatedAt;
        byId.set(filteredD.id, {
          ...filteredD,
          ...cur,
          title: nextTitle,
          updatedAt: nextUpdatedAt,
          messages: mergedMsgs,
        });
      }
    }
  }

  const incomingIds = new Set(
    incoming
      .filter((t): t is ChatThread => Boolean(t && typeof t.id === 'string'))
      .map((t) => t.id)
  );
  const nextList = Array.from(byId.values());
  const hasNonEmpty = nextList.some((t) => (t.messages?.length || 0) > 0);
  const filtered =
    hasNonEmpty && nextList.length > 1
      ? nextList.filter(
          (t) =>
            (t.messages?.length || 0) > 0 ||
            !isDefaultThreadTitle(t.title) ||
            incomingIds.has(t.id)
        )
      : nextList;
  if (filtered.length === 0 && incoming.length > 0) {
    return incoming;
  }
  return filtered;
}

export function createNewChatThread(
  domain: ChatSubjectFilter = 'it',
  title = 'Cuộc trò chuyện mới ✨'
): ChatThread {
  const now = new Date().toISOString();
  return {
    id: createId('thr'),
    title,
    domain,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function createEmptyStarterThread(): ChatThread {
  return createNewChatThread('general', 'Cuộc trò chuyện mới ✨');
}

function normalizeLoadedThreads(rawList: unknown): ChatThread[] {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  return rawList
    .filter(
      (t): t is ChatThread =>
        Boolean(t && typeof t.id === 'string' && typeof t.title === 'string' && Array.isArray(t.messages))
    )
    .map((t) => ({
      ...t,
      messages: t.messages.map((m) => ({
        ...m,
        usedModel: m.usedModel ? normalizeGeminiModelId(m.usedModel) : undefined,
      })),
    }));
}

export function loadActiveThreadId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(ACTIVE_THREAD_ID_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function saveActiveThreadId(threadId: string): void {
  if (typeof window === 'undefined' || !threadId) return;
  try {
    window.localStorage.setItem(ACTIVE_THREAD_ID_KEY, threadId);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadChatThreads(): ChatThread[] {
  try {
    const raw = window.localStorage.getItem(CHAT_THREADS_KEY);
    if (!raw) {
      return [createEmptyStarterThread()];
    }
    const parsed = JSON.parse(raw);
    const valid = normalizeLoadedThreads(parsed);
    return valid.length > 0 ? valid : [createEmptyStarterThread()];
  } catch {
    return [createEmptyStarterThread()];
  }
}

function loadChatThreadsRawFromLS(): ChatThread[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CHAT_THREADS_KEY);
    if (!raw) return [];
    return normalizeLoadedThreads(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeThreadsToIDB(
  threads: ChatThread[],
  options?: { replace?: boolean }
): Promise<{ ok: boolean; merged?: ChatThread[]; error?: string }> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return { ok: true, merged: threads };
  }
  const db = await openChatHistoryIDB();
  if (!db) {
    return { ok: false, error: 'Không mở được IndexedDB lịch sử chat.' };
  }
  if (options?.replace) {
    await clearChatTombstonesForRestore();
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(CHAT_THREADS_IDB_STORE, 'readwrite');
        const store = tx.objectStore(CHAT_THREADS_IDB_STORE);
        store.put(threads, CHAT_THREADS_IDB_KEY);
        tx.oncomplete = () => resolve({ ok: true, merged: threads });
        tx.onerror = () => resolve({ ok: false, error: tx.error?.message || 'Lỗi ghi IndexedDB lịch sử chat.' });
        tx.onabort = () => resolve({ ok: false, error: tx.error?.message || 'Giao dịch ghi lịch sử chat bị hủy.' });
      } catch (err) {
        resolve({ ok: false, error: err instanceof Error ? err.message : 'Ngoại lệ ghi IndexedDB lịch sử chat.' });
      }
    });
  }

  return withChatHistoryWriteLock(async () => {
    const tombstones = await loadChatTombstonesDurable();
    return new Promise<{ ok: boolean; merged?: ChatThread[]; error?: string }>((resolve) => {
      let mergedSnapshot: ChatThread[] = threads;
      try {
        const tx = db.transaction(CHAT_THREADS_IDB_STORE, 'readwrite');
        const store = tx.objectStore(CHAT_THREADS_IDB_STORE);
        const getReq = store.get(CHAT_THREADS_IDB_KEY);
        getReq.onerror = () =>
          resolve({ ok: false, error: getReq.error?.message || 'Lỗi đọc IndexedDB lịch sử chat trước khi gộp.' });
        getReq.onsuccess = () => {
          const existing = normalizeLoadedThreads(getReq.result);
          mergedSnapshot = mergeChatThreadsWithDurable(
            existing.length > 0 ? existing : null,
            threads,
            tombstones
          );
          store.put(mergedSnapshot, CHAT_THREADS_IDB_KEY);
        };
        tx.oncomplete = () => resolve({ ok: true, merged: mergedSnapshot });
        tx.onerror = () => resolve({ ok: false, error: tx.error?.message || 'Lỗi ghi IndexedDB lịch sử chat.' });
        tx.onabort = () => resolve({ ok: false, error: tx.error?.message || 'Giao dịch ghi lịch sử chat bị hủy.' });
      } catch (err) {
        resolve({ ok: false, error: err instanceof Error ? err.message : 'Ngoại lệ ghi IndexedDB lịch sử chat.' });
      }
    });
  });
}

export async function readRawChatThreadsFromIDBStrict(): Promise<{
  ok: boolean;
  raw: unknown;
  error?: string;
}> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return { ok: true, raw: null };
  }
  const db = await openChatHistoryIDB();
  if (!db) {
    return { ok: false, raw: null, error: 'Không mở được IndexedDB lịch sử chat.' };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CHAT_THREADS_IDB_STORE, 'readonly');
      const store = tx.objectStore(CHAT_THREADS_IDB_STORE);
      const req = store.get(CHAT_THREADS_IDB_KEY);
      req.onsuccess = () => {
        resolve({ ok: true, raw: req.result === undefined ? null : req.result });
      };
      req.onerror = () =>
        resolve({ ok: false, raw: null, error: req.error?.message || 'Lỗi đọc IndexedDB lịch sử chat.' });
      tx.onabort = () =>
        resolve({ ok: false, raw: null, error: tx.error?.message || 'Giao dịch đọc lịch sử chat bị hủy.' });
    } catch (err) {
      resolve({ ok: false, raw: null, error: err instanceof Error ? err.message : 'Lỗi đọc lịch sử chat.' });
    }
  });
}

export async function hydrateChatThreadsFromIDBStrict(): Promise<{
  ok: boolean;
  threads: ChatThread[] | null;
  error?: string;
}> {
  const rawRes = await readRawChatThreadsFromIDBStrict();
  if (!rawRes.ok) {
    return { ok: false, threads: null, error: rawRes.error };
  }
  const valid = normalizeLoadedThreads(rawRes.raw);
  return { ok: true, threads: valid.length > 0 ? valid : null };
}

export async function hydrateChatThreadsFromIDB(): Promise<ChatThread[] | null> {
  const res = await hydrateChatThreadsFromIDBStrict();
  return res.ok ? res.threads : null;
}

export async function restoreChatThreadsIdbSnapshot(snapshot: unknown): Promise<boolean> {
  chatPersistQueue.invalidateForGenerationChange();
  await clearChatTombstonesForRestore();
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return true;
  }
  const db = await openChatHistoryIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CHAT_THREADS_IDB_STORE, 'readwrite');
      const store = tx.objectStore(CHAT_THREADS_IDB_STORE);
      if (snapshot === null || snapshot === undefined) {
        store.delete(CHAT_THREADS_IDB_KEY);
      } else {
        store.put(snapshot, CHAT_THREADS_IDB_KEY);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function canonicalizeForJson(value: unknown): unknown {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : canonicalizeForJson(item)));
  }
  const src = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(src).sort()) {
    const val = src[key];
    if (val === undefined || typeof val === 'function' || typeof val === 'symbol') continue;
    sorted[key] = canonicalizeForJson(val);
  }
  return sorted;
}

export function serializeChatThreadsCanonical(threads: ChatThread[]): string {
  return JSON.stringify(canonicalizeForJson(threads));
}

export function reconcileHydratedChatThreads(
  prev: ChatThread[],
  idbThreads: ChatThread[] | null,
  overlayMap: Record<string, ChatThreadMessage[]>
): { threads: ChatThread[]; canonical: string; needsPersist: boolean } {
  const byId = new Map<string, ChatThread>();
  for (const t of prev) byId.set(t.id, t);
  if (idbThreads) {
    for (const t of idbThreads) {
      const cur = byId.get(t.id);
      if (!cur) {
        byId.set(t.id, t);
      } else {
        const mergedMsgs = mergeAndSortThreadMessages(cur.messages, t.messages);
        const useIdbMeta = t.updatedAt > cur.updatedAt;
        byId.set(t.id, {
          ...cur,
          title: useIdbMeta ? t.title : cur.title,
          updatedAt: useIdbMeta ? t.updatedAt : cur.updatedAt,
          messages: mergedMsgs,
        });
      }
    }
  }
  // Also merge persisted overlay messages into matching threads
  for (const [tid, oMsgs] of Object.entries(overlayMap)) {
    const cur = byId.get(tid);
    if (cur && Array.isArray(oMsgs) && oMsgs.length > 0) {
      const mergedMsgs = mergeAndSortThreadMessages(cur.messages, oMsgs);
      byId.set(tid, {
        ...cur,
        messages: mergedMsgs,
      });
    }
  }
  const tombstones = readChatTombstonesSync();
  const nextList = Array.from(byId.values())
    .map((t) => filterThreadByTombstone(t, tombstones))
    .filter((t): t is ChatThread => t !== null);
  // Drop redundant empty starter thread if real threads were recovered from IndexedDB
  const hasNonEmpty = nextList.some((t) => t.messages.length > 0);
  const recoveredThreads =
    hasNonEmpty && nextList.length > 1
      ? nextList.filter(
          (t) =>
            t.messages.length > 0 ||
            (!t.title.startsWith('Cuộc trò chuyện mới') && !t.title.startsWith('Góc hỏi đáp'))
        )
      : nextList.length > 0
        ? nextList
        : [createEmptyStarterThread()];

  const canonical = serializeChatThreadsCanonical(recoveredThreads);
  const matchesDurableIdb =
    idbThreads !== null &&
    idbThreads.length > 0 &&
    canonical === serializeChatThreadsCanonical(idbThreads);
  const untouchedEmptyStarter =
    (!idbThreads || idbThreads.length === 0) &&
    recoveredThreads.every((t) => (t.messages?.length || 0) === 0);

  return {
    threads: recoveredThreads,
    canonical,
    needsPersist: !matchesDurableIdb && !untouchedEmptyStarter,
  };
}

export function resetChatThreadsStorage(): ChatThread[] {
  const canWrite = typeof window !== 'undefined' && canPersist();
  let starterIso: string | null = null;
  if (canWrite) {
    const nextTombstone = recordResetAllChatTombstone();
    starterIso = new Date(nextTombstone.resetAllBeforeMs + 1).toISOString();
  }
  const starter = createEmptyStarterThread();
  if (starterIso) {
    starter.createdAt = starterIso;
    starter.updatedAt = starterIso;
  }
  const fresh = [starter];
  if (typeof window !== 'undefined') {
    saveChatThreads(fresh);
    saveActiveThreadId(fresh[0].id);
    clearAllTutorOverlay();
  }
  return fresh;
}

function saveChatThreadsLocalStorageCompact(threads: ChatThread[]): void {
  const compactThreads = threads.map((t) => ({
    ...t,
    messages: compactMessagesForChatThread(t.messages),
  }));

  try {
    window.localStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(compactThreads));
  } catch {
    // Strip non-empty message previews if localStorage 5MB quota is tight; IndexedDB retains full data
    try {
      const ultraCompact = compactThreads.map((t) => ({
        ...t,
        messages: t.messages.map((m) => ({
          ...m,
          attachmentPreviewUrl: undefined,
          illustrationUrl: undefined,
        })),
      }));
      window.localStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(ultraCompact));
    } catch {
      // IndexedDB still persists threads reliably
    }
  }
}

function threadsContainMedia(threads: ChatThread[]): boolean {
  for (const t of threads) {
    for (const m of t.messages || []) {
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

const chatPersistQueue = new DurableSnapshotRetryQueue<ChatThread[]>({
  scope: 'chat',
  retryDelayMs: 100,
  detectHasMedia: threadsContainMedia,
  writeDurable: async (threads) => {
    const res = await writeThreadsToIDB(threads);
    if (res.ok) {
      const committed = res.merged ?? threads;
      saveChatThreadsLocalStorageCompact(committed);
      if (
        res.merged &&
        typeof window !== 'undefined' &&
        typeof window.dispatchEvent === 'function' &&
        serializeChatThreadsCanonical(res.merged) !== serializeChatThreadsCanonical(threads)
      ) {
        try {
          window.dispatchEvent(
            new CustomEvent(CHAT_THREADS_RECONCILED_EVENT, {
              detail: { threads: committed },
            })
          );
        } catch {
          // ignore dispatch restrictions
        }
      }
    }
    return res;
  },
});

export function hasPendingChatThreadsPersist(): boolean {
  return chatPersistQueue.hasPending();
}

export function getChatThreadsPersistVersionToken(): string {
  return chatPersistQueue.getVersionToken();
}

export async function flushPendingChatThreadsPersist(): Promise<boolean> {
  return chatPersistQueue.flush();
}

export function invalidatePendingChatThreadsPersist(nextGenerationKey?: string): void {
  chatPersistQueue.invalidateForGenerationChange(nextGenerationKey);
}

export function resetChatPersistStateForTests(): void {
  chatPersistQueue.resetForTests();
}

export function saveChatThreads(threads: ChatThread[]): void {
  if (typeof window === 'undefined' || !canPersist()) return;
  // Announce pending cross-tab marker synchronously BEFORE publishing compacted records to localStorage;
  // skip publishing compacted localStorage copies when marker publication failed (e.g. QuotaExceededError).
  const announce = chatPersistQueue.enqueue(threads);
  if (announce.lsPublished) {
    const existingLs = loadChatThreadsRawFromLS();
    const mergedLs = mergeChatThreadsWithDurable(
      existingLs.length > 0 ? existingLs : null,
      threads,
      readChatTombstonesSync()
    );
    saveChatThreadsLocalStorageCompact(mergedLs);
  }
}

export async function saveChatThreadsDurable(threads: ChatThread[]): Promise<void> {
  if (typeof window === 'undefined') return;
  chatPersistQueue.invalidateForGenerationChange();
  const idbRes = await writeThreadsToIDB(threads, { replace: true });
  if (!idbRes.ok) {
    throw new Error(idbRes.error || 'Không thể ghi lịch sử chat vào IndexedDB.');
  }
  saveChatThreadsLocalStorageCompact(threads);
}

export function deriveThreadTitleFromPrompt(prompt: string): string {
  const clean = prompt
    .replace(/```[\s\S]*?```/g, '[Code]')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'Trao đổi cùng Em ✨';
  return clean.length > 46 ? `${clean.slice(0, 46).trim()}…` : clean;
}

export function deriveNoteTitleFromReply(replyContent: string, userQuestion?: string): string {
  const headingMatch = replyContent.match(/^#{1,3}\s+(.+)$/m);
  if (headingMatch && headingMatch[1]) {
    return headingMatch[1].replace(/[*`]/g, '').trim().slice(0, 90);
  }
  if (userQuestion) {
    return deriveThreadTitleFromPrompt(userQuestion);
  }
  const firstLine = replyContent
    .split('\n')
    .map((l) => l.replace(/[#>*`-]/g, '').trim())
    .find(Boolean);
  return (firstLine || 'Ghi chú từ Em ✨').slice(0, 90);
}

export function deriveFlashcardDraftFromPair(
  replyContent: string,
  userQuestion?: string
): { front: string; back: string; example: string } {
  const cleanFront = (userQuestion || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);

  const codeMatch = replyContent.match(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/);
  const proseLines = replyContent
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .map((l) => l.replace(/^#+\s*/, '').replace(/^[-*]\s*/, '').replace(/\*\*/g, '').trim())
    .filter((l) => l.length > 10);

  const conciseBack = proseLines.slice(0, 3).join(' ').slice(0, 360) || replyContent.slice(0, 320);

  return {
    front: cleanFront || deriveNoteTitleFromReply(replyContent),
    back: conciseBack,
    example: codeMatch ? codeMatch[1].trim().slice(0, 220) : '',
  };
}

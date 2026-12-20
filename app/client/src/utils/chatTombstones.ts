import { ChatThread, ChatThreadMessage } from '../types';
import { getActiveDriver, getGenerationState, registerBootResetHookForTests } from '../storage/bootstrap';

export const CHAT_HISTORY_WRITE_LOCK_NAME = 'scholaros_chat_history_write_lock';
export const CHAT_TOMBSTONES_LS_KEY = 'scholaros_chat_tombstones_v1';
export const CHAT_TOMBSTONES_META_KEY = 'chat_tombstones';

export interface ChatTombstoneState {
  generationKey: string;
  deletedThreads: Record<string, number>;
  resetAllBeforeMs: number;
}

function currentChatGenerationKey(): string {
  const { activeGeneration, activeRevision } = getGenerationState();
  return `${activeGeneration}:${activeRevision}`;
}

function emptyTombstones(generationKey = currentChatGenerationKey()): ChatTombstoneState {
  return { generationKey, deletedThreads: {}, resetAllBeforeMs: 0 };
}

let inMemoryTombstones: ChatTombstoneState = emptyTombstones();

function mergeTombstoneStates(
  a: ChatTombstoneState | null | undefined,
  b: ChatTombstoneState | null | undefined,
  expectedGenKey: string
): ChatTombstoneState {
  const deletedThreads: Record<string, number> = {};
  let resetAllBeforeMs = 0;
  for (const state of [a, b]) {
    if (!state || state.generationKey !== expectedGenKey) continue;
    if (state.deletedThreads && typeof state.deletedThreads === 'object' && !Array.isArray(state.deletedThreads)) {
      for (const [tid, ts] of Object.entries(state.deletedThreads)) {
        if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) continue;
        deletedThreads[tid] = Math.max(deletedThreads[tid] ?? 0, ts);
      }
    }
    if (typeof state.resetAllBeforeMs === 'number' && Number.isFinite(state.resetAllBeforeMs)) {
      resetAllBeforeMs = Math.max(resetAllBeforeMs, state.resetAllBeforeMs);
    }
  }
  return {
    generationKey: expectedGenKey,
    deletedThreads,
    resetAllBeforeMs,
  };
}

function parseRawTombstones(raw: unknown, expectedGenKey: string): ChatTombstoneState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyTombstones(expectedGenKey);
  }
  const obj = raw as Partial<ChatTombstoneState>;
  if (obj.generationKey !== expectedGenKey) {
    return emptyTombstones(expectedGenKey);
  }
  return mergeTombstoneStates(
    {
      generationKey: expectedGenKey,
      deletedThreads:
        obj.deletedThreads && typeof obj.deletedThreads === 'object' && !Array.isArray(obj.deletedThreads)
          ? obj.deletedThreads
          : {},
      resetAllBeforeMs:
        typeof obj.resetAllBeforeMs === 'number' && Number.isFinite(obj.resetAllBeforeMs)
          ? obj.resetAllBeforeMs
          : 0,
    },
    null,
    expectedGenKey
  );
}

function readLocalStorageTombstones(expectedGenKey: string): ChatTombstoneState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return emptyTombstones(expectedGenKey);
  }
  try {
    const raw = window.localStorage.getItem(CHAT_TOMBSTONES_LS_KEY);
    if (!raw) return emptyTombstones(expectedGenKey);
    return parseRawTombstones(JSON.parse(raw), expectedGenKey);
  } catch {
    return emptyTombstones(expectedGenKey);
  }
}

function writeLocalStorageTombstones(state: ChatTombstoneState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CHAT_TOMBSTONES_LS_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage quota restrictions; meta store & memory copy still preserve tombstones
  }
}

function persistTombstonesMetaAsync(state: ChatTombstoneState): void {
  try {
    void getActiveDriver()
      .put('meta', CHAT_TOMBSTONES_META_KEY, state)
      .catch(() => undefined);
  } catch {
    // Ignore driver unavailability in minimal test environments
  }
}

export function resetInMemoryChatTombstonesForGeneration(nextGenerationKey?: string): void {
  inMemoryTombstones = emptyTombstones(nextGenerationKey || currentChatGenerationKey());
}

export function readChatTombstonesSync(): ChatTombstoneState {
  const genKey = currentChatGenerationKey();
  if (inMemoryTombstones.generationKey !== genKey) {
    inMemoryTombstones = emptyTombstones(genKey);
  }
  const fromLs = readLocalStorageTombstones(genKey);
  inMemoryTombstones = mergeTombstoneStates(inMemoryTombstones, fromLs, genKey);
  return {
    generationKey: genKey,
    deletedThreads: { ...inMemoryTombstones.deletedThreads },
    resetAllBeforeMs: inMemoryTombstones.resetAllBeforeMs,
  };
}

export async function loadChatTombstonesDurable(): Promise<ChatTombstoneState> {
  const genKey = currentChatGenerationKey();
  if (inMemoryTombstones.generationKey !== genKey) {
    inMemoryTombstones = emptyTombstones(genKey);
  }
  const fromLs = readLocalStorageTombstones(genKey);
  let fromMeta = emptyTombstones(genKey);
  try {
    const stored = await getActiveDriver().get<unknown>('meta', CHAT_TOMBSTONES_META_KEY);
    fromMeta = parseRawTombstones(stored, genKey);
  } catch {
    // Ignore unavailable meta driver; fall back to memory + localStorage
  }
  inMemoryTombstones = mergeTombstoneStates(
    mergeTombstoneStates(inMemoryTombstones, fromLs, genKey),
    fromMeta,
    genKey
  );
  return {
    generationKey: genKey,
    deletedThreads: { ...inMemoryTombstones.deletedThreads },
    resetAllBeforeMs: inMemoryTombstones.resetAllBeforeMs,
  };
}

export function recordDeletedChatThreadTombstone(
  threadId: string,
  deletedAtMs = Date.now()
): ChatTombstoneState {
  const genKey = currentChatGenerationKey();
  const cleanId = threadId.trim();
  const base = readChatTombstonesSync();
  if (!cleanId) return base;
  const ts = Math.max(deletedAtMs, (base.deletedThreads[cleanId] ?? 0) + 1);
  const next: ChatTombstoneState = {
    generationKey: genKey,
    deletedThreads: { ...base.deletedThreads, [cleanId]: ts },
    resetAllBeforeMs: base.resetAllBeforeMs,
  };
  inMemoryTombstones = next;
  writeLocalStorageTombstones(next);
  persistTombstonesMetaAsync(next);
  return next;
}

export function recordResetAllChatTombstone(resetAtMs = Date.now()): ChatTombstoneState {
  const genKey = currentChatGenerationKey();
  const base = readChatTombstonesSync();
  const ts = Math.max(resetAtMs, base.resetAllBeforeMs + 1);
  const next: ChatTombstoneState = {
    generationKey: genKey,
    deletedThreads: {},
    resetAllBeforeMs: ts,
  };
  inMemoryTombstones = next;
  writeLocalStorageTombstones(next);
  persistTombstonesMetaAsync(next);
  return next;
}

export async function clearChatTombstonesForRestore(nextGenerationKey?: string): Promise<void> {
  inMemoryTombstones = emptyTombstones(nextGenerationKey || currentChatGenerationKey());
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(CHAT_TOMBSTONES_LS_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }
  try {
    await getActiveDriver().delete('meta', CHAT_TOMBSTONES_META_KEY);
  } catch {
    // Ignore driver unavailability
  }
}

export async function withChatHistoryWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const lockManager =
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
      ? navigator.locks
      : null;
  if (!lockManager) {
    return fn();
  }
  return lockManager.request(CHAT_HISTORY_WRITE_LOCK_NAME, { mode: 'exclusive' }, async () =>
    fn()
  );
}

export function getMessagesLatestActivityMs(msgs: ChatThreadMessage[]): number {
  let latest = 0;
  for (const m of msgs) {
    const parsed = Date.parse(m?.createdAt || '');
    if (Number.isFinite(parsed) && parsed > latest) latest = parsed;
  }
  return latest;
}

export function getThreadLatestActivityMs(thread: ChatThread): number {
  let latest = 0;
  for (const raw of [thread.updatedAt, thread.createdAt]) {
    const parsed = Date.parse(raw || '');
    if (Number.isFinite(parsed) && parsed > latest) latest = parsed;
  }
  const msgLatest = Array.isArray(thread.messages) ? getMessagesLatestActivityMs(thread.messages) : 0;
  return Math.max(latest, msgLatest);
}

export function getThreadTombstoneCutoffMs(
  threadId: string,
  tombstones: ChatTombstoneState
): number {
  const deletedAt = tombstones.deletedThreads[threadId];
  const threadCutoff =
    typeof deletedAt === 'number' && Number.isFinite(deletedAt) ? deletedAt : 0;
  return Math.max(tombstones.resetAllBeforeMs || 0, threadCutoff);
}

export function filterMessagesAfterTombstone(
  threadId: string,
  messages: ChatThreadMessage[],
  tombstones: ChatTombstoneState
): ChatThreadMessage[] {
  const cutoff = getThreadTombstoneCutoffMs(threadId, tombstones);
  if (cutoff <= 0) return messages;
  return messages.filter((m) => {
    const ts = Date.parse(m?.createdAt || '');
    return Number.isFinite(ts) && ts > cutoff;
  });
}

export function isThreadTombstoned(
  threadId: string,
  latestActivityMs: number,
  tombstones: ChatTombstoneState
): boolean {
  const cutoff = getThreadTombstoneCutoffMs(threadId, tombstones);
  return cutoff > 0 && latestActivityMs <= cutoff;
}

registerBootResetHookForTests(() => {
  inMemoryTombstones = emptyTombstones('');
});

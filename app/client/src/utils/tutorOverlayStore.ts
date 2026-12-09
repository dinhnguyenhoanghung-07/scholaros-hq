import { ChatThreadMessage } from '../types';

export const TUTOR_OVERLAY_STORAGE_KEY = 'scholaros_tutor_stream_overlay_v1';
export const TUTOR_OVERLAY_EVENT = 'scholaros:tutor-overlay-changed';

type OverlayMap = Record<string, ChatThreadMessage[]>;

let lastMonotonicMs = 0;
let memoryCache: OverlayMap | null = null;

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
    return parsed && typeof parsed === 'object' ? parsed : {};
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

function stripHeavyMediaForLocalStorage(map: OverlayMap): OverlayMap {
  const compact: OverlayMap = {};
  for (const [tid, msgs] of Object.entries(map)) {
    // Keep text messages in localStorage; large base64 media objects stay live in memory
    // (and are already persisted durably in IndexedDB by their respective studios).
    const filtered = msgs
      .filter((m) => !m.mediaKind)
      .map((m) => ({
        ...m,
        attachmentPreviewUrl: undefined,
        pastedImages: undefined,
      }));
    if (filtered.length > 0) {
      compact[tid] = filtered;
    }
  }
  return compact;
}

function persistCache(next: OverlayMap): void {
  if (typeof window === 'undefined') return;
  try {
    // Try persisting text messages + small previews; never fail on large media payloads
    const hasHeavyMedia = Object.values(next).some((msgs) =>
      msgs.some((m) => Boolean(m.mediaKind))
    );
    const payload = hasHeavyMedia ? stripHeavyMediaForLocalStorage(next) : next;
    window.localStorage.setItem(TUTOR_OVERLAY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    try {
      window.localStorage.setItem(
        TUTOR_OVERLAY_STORAGE_KEY,
        JSON.stringify(stripHeavyMediaForLocalStorage(next))
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }
}

function emitOverlayChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(TUTOR_OVERLAY_EVENT));
  } catch {
    // Ignore event dispatch failures
  }
}

export function getTutorOverlaySnapshot(): OverlayMap {
  return getCache();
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
  const nextMap: OverlayMap = {
    ...prevMap,
    [threadId]: nextList,
  };
  memoryCache = nextMap;
  if (shouldPersist) {
    persistCache(nextMap);
  }
  emitOverlayChanged();
  return nextMap;
}

export function deleteTutorOverlayThread(threadId: string): OverlayMap {
  const prevMap = getCache();
  if (!(threadId in prevMap)) return prevMap;
  const nextMap: OverlayMap = { ...prevMap };
  delete nextMap[threadId];
  memoryCache = nextMap;
  persistCache(nextMap);
  emitOverlayChanged();
  return nextMap;
}

function getMessageSortMs(msg: ChatThreadMessage): number {
  const parsed = Date.parse(msg.createdAt || '');
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Merges base thread messages with live overlay messages (text + AI images/videos/music),
 * deduplicates by `id` (preferring latest state), and stably sorts chronologically
 * by `createdAt` ascending so earlier artifacts ALWAYS appear above later messages.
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
      byId.set(m.id, { msg: m, order: existing.order });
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

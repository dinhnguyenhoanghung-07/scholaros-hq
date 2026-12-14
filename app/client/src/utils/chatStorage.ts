import { ChatSubjectFilter, ChatThread, normalizeGeminiModelId } from '../types';
import { createId } from './helpers';
import {
  CHAT_THREADS_IDB_STORE,
  clearAllTutorOverlay,
  compactMessagesForChatThread,
  openChatHistoryIDB,
} from './tutorOverlayStore';

export { compactMessagesForChatThread };

export const CHAT_THREADS_KEY = 'chatThreads';
export const ACTIVE_THREAD_ID_KEY = 'scholaros_active_chat_thread_v1';
const CHAT_THREADS_IDB_KEY = 'threads';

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
    .filter(
      (t) =>
        !/1\s*\+\s*1|bằng mấy/i.test(t.title) &&
        !t.messages.some((m) => /1\s*\+\s*1.*bằng mấy/i.test(m.content || ''))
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

async function writeThreadsToIDB(threads: ChatThread[]): Promise<void> {
  const db = await openChatHistoryIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CHAT_THREADS_IDB_STORE, 'readwrite');
      const store = tx.objectStore(CHAT_THREADS_IDB_STORE);
      store.put(threads, CHAT_THREADS_IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function hydrateChatThreadsFromIDB(): Promise<ChatThread[] | null> {
  const db = await openChatHistoryIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CHAT_THREADS_IDB_STORE, 'readonly');
      const store = tx.objectStore(CHAT_THREADS_IDB_STORE);
      const req = store.get(CHAT_THREADS_IDB_KEY);
      req.onsuccess = () => {
        const valid = normalizeLoadedThreads(req.result);
        resolve(valid.length > 0 ? valid : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function resetChatThreadsStorage(): ChatThread[] {
  const fresh = [createEmptyStarterThread()];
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

export function saveChatThreads(threads: ChatThread[]): void {
  if (typeof window === 'undefined') return;
  // Always persist complete threads durably to IndexedDB
  void writeThreadsToIDB(threads);
  saveChatThreadsLocalStorageCompact(threads);
}

export async function saveChatThreadsDurable(threads: ChatThread[]): Promise<void> {
  if (typeof window === 'undefined') return;
  await writeThreadsToIDB(threads);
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

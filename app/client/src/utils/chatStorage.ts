import { ChatSubjectFilter, ChatThread, normalizeGeminiModelId } from '../types';
import { createId } from './helpers';

const CHAT_THREADS_KEY = 'chatThreads';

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

export function loadChatThreads(): ChatThread[] {
  try {
    const raw = window.localStorage.getItem(CHAT_THREADS_KEY);
    if (!raw) {
      return [createEmptyStarterThread()];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptyStarterThread()];
    }
    const valid = parsed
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
    return valid.length > 0 ? valid : [createEmptyStarterThread()];
  } catch {
    return [createEmptyStarterThread()];
  }
}

export function resetChatThreadsStorage(): ChatThread[] {
  const fresh = [createEmptyStarterThread()];
  if (typeof window !== 'undefined') {
    saveChatThreads(fresh);
    try {
      window.localStorage.removeItem('scholaros_tutor_stream_overlay_v1');
      window.dispatchEvent(new CustomEvent('scholaros:tutor-overlay-changed'));
    } catch {
      // ignore
    }
  }
  return fresh;
}

export function saveChatThreads(threads: ChatThread[]): void {
  try {
    window.localStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(threads));
  } catch {
    // Strip heavy base64 preview URLs if localStorage quota is tight
    try {
      const compact = threads.map((t) => ({
        ...t,
        messages: t.messages.map((m) => ({
          ...m,
          attachmentPreviewUrl: undefined,
          illustrationUrl: undefined,
        })),
      }));
      window.localStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage failure cleanly
    }
  }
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

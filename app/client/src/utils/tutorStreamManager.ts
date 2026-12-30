import type {
  ChatAttachment,
  ChatThreadMessage,
  GeminiModelId,
  TutorMode,
  WebSearchSource,
} from '../types';
import {
  streamTutorChat,
  type AskAITutorPayload,
  type TutorChatResult,
  type TutorStreamCallbacks,
} from '../services/aiClient';
import { createId } from './helpers';
import { nextMonotonicIso, updateTutorOverlayThread } from './tutorOverlayStore';

export interface ActiveTutorStreamState {
  threadId: string;
  requestId: string;
  assistantMsgId: string;
  startedAt: number;
  promptPreview: string;
  companionName: string;
  controller: AbortController;
}

export interface TutorStreamCompletionEvent {
  threadId: string;
  assistantMsgId: string;
  status: 'done' | 'error' | 'aborted';
  companionName: string;
  promptPreview: string;
  replyPreview?: string;
  errorMessage?: string;
}

export interface TutorStreamThreadSnapshot {
  isStreaming: boolean;
  streamingMsgId: string | null;
  error: string | null;
  canRetry: boolean;
}

export interface StartTutorStreamParams {
  threadId: string;
  text: string;
  displayText?: string;
  messageForAI?: string;
  noteTitle?: string;
  noteContent?: string;
  contextLabel?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  longTermMemory: string[];
  userName: string;
  companionName: string;
  model: GeminiModelId;
  tutorMode: TutorMode;
  enableWebSearch: boolean;
  attachment?: ChatAttachment;
  pastedImages?: Array<{
    mimeType: string;
    data: string;
    name?: string;
    previewUrl: string;
  }>;
  regionCaptureSnippet?: {
    sourceLabel: string;
    extractedText: string;
  };
  /** Optional injection hook for deterministic unit testing. */
  streamFn?: (
    payload: AskAITutorPayload,
    callbacks: TutorStreamCallbacks
  ) => Promise<TutorChatResult>;
}

const DRAFTS_STORAGE_KEY = 'scholaros_tutor_drafts_v1';
const CHUNK_THROTTLE_MS = 40;

const activeStreams = new Map<string, ActiveTutorStreamState>();
const streamErrors = new Map<string, string>();
const lastFailedParams = new Map<string, StartTutorStreamParams>();
const chunkFlushTimers = new Map<string, ReturnType<typeof setTimeout>>();
const draftCache = new Map<string, string>();
let draftsLoaded = false;

const stateListeners = new Set<() => void>();
const completionListeners = new Set<(event: TutorStreamCompletionEvent) => void>();

function notifyStateListeners(): void {
  stateListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Never let a single subscriber crash active streams
    }
  });
}

function notifyCompletionListeners(event: TutorStreamCompletionEvent): void {
  completionListeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // ignore subscriber errors
    }
  });
}

function ensureDraftsLoaded(): void {
  if (draftsLoaded) return;
  draftsLoaded = true;
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.length > 0) {
          draftCache.set(k, v);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

function persistDrafts(): void {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, string> = {};
    for (const [k, v] of draftCache.entries()) {
      if (v.length > 0) obj[k] = v;
    }
    if (Object.keys(obj).length === 0) {
      window.localStorage.removeItem(DRAFTS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(obj));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function getTutorDraft(threadId: string): string {
  if (!threadId) return '';
  ensureDraftsLoaded();
  return draftCache.get(threadId) ?? '';
}

export function setTutorDraft(threadId: string, text: string): void {
  if (!threadId) return;
  ensureDraftsLoaded();
  if (text.length === 0) {
    draftCache.delete(threadId);
  } else {
    draftCache.set(threadId, text);
  }
  persistDrafts();
}

export function subscribeTutorStreams(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function subscribeTutorStreamCompletions(
  listener: (event: TutorStreamCompletionEvent) => void
): () => void {
  completionListeners.add(listener);
  return () => {
    completionListeners.delete(listener);
  };
}

export function getActiveTutorStreams(): ActiveTutorStreamState[] {
  return Array.from(activeStreams.values());
}

export function getTutorStreamSnapshot(threadId: string): TutorStreamThreadSnapshot {
  const active = activeStreams.get(threadId);
  return {
    isStreaming: Boolean(active),
    streamingMsgId: active?.assistantMsgId ?? null,
    error: streamErrors.get(threadId) ?? null,
    canRetry: lastFailedParams.has(threadId),
  };
}

export function clearTutorStreamError(threadId: string): void {
  if (streamErrors.delete(threadId)) {
    notifyStateListeners();
  }
}

export function stopTutorStream(threadId: string): void {
  const active = activeStreams.get(threadId);
  if (!active) return;
  active.controller.abort();
}

function clearPendingChunkTimer(threadId: string): void {
  const timer = chunkFlushTimers.get(threadId);
  if (timer !== undefined) {
    clearTimeout(timer);
    chunkFlushTimers.delete(threadId);
  }
}

function formatTimeVi(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function runStreamRequest(
  params: StartTutorStreamParams,
  options: { appendUserMessage: boolean }
): { started: boolean; requestId?: string; assistantMsgId?: string } {
  const { threadId } = params;
  if (!threadId) return { started: false };
  // Guard duplicate concurrent sends on the SAME thread only; other threads stay free!
  if (activeStreams.has(threadId)) {
    return { started: false };
  }

  const requestId = createId('req');
  const assistantMsgId = createId('msg');
  const timeLabel = formatTimeVi();
  const controller = new AbortController();
  const promptText = params.displayText ?? params.text;
  const promptPreview = promptText.replace(/\s+/g, ' ').trim().slice(0, 72);
  const anhLower = ((params.userName || 'Anh').trim() || 'Anh').toLowerCase();
  const em = (params.companionName || 'Em').trim() || 'Em';

  const isImageAttachment = Boolean(
    params.attachment &&
      (params.attachment.kind === 'image' ||
        params.attachment.mimeType.startsWith('image/'))
  );

  const initialAssistantMsg: ChatThreadMessage = {
    id: assistantMsgId,
    role: 'assistant',
    content: '',
    timestamp: timeLabel,
    createdAt: nextMonotonicIso(),
    tutorMode: params.tutorMode,
  };

  if (options.appendUserMessage) {
    const userMsg: ChatThreadMessage = {
      id: createId('msg'),
      role: 'user',
      content: promptText,
      timestamp: timeLabel,
      createdAt: nextMonotonicIso(),
      contextLabel: params.contextLabel,
      attachmentName: params.attachment?.name,
      attachmentMimeType: params.attachment?.mimeType,
      attachmentPreviewUrl:
        params.attachment && isImageAttachment && params.attachment.data
          ? `data:${params.attachment.mimeType};base64,${params.attachment.data}`
          : undefined,
      pastedImages:
        params.pastedImages && params.pastedImages.length > 0
          ? params.pastedImages.map((img) => img.previewUrl)
          : undefined,
      regionCaptureSnippet: params.regionCaptureSnippet,
      tutorMode: params.tutorMode,
    };
    initialAssistantMsg.createdAt = nextMonotonicIso();
    updateTutorOverlayThread(
      threadId,
      (prev) => [...prev, userMsg, initialAssistantMsg],
      true
    );
  } else {
    updateTutorOverlayThread(
      threadId,
      (prev) => [...prev, initialAssistantMsg],
      true
    );
  }

  streamErrors.delete(threadId);
  lastFailedParams.delete(threadId);
  activeStreams.set(threadId, {
    threadId,
    requestId,
    assistantMsgId,
    startedAt: Date.now(),
    promptPreview,
    companionName: em,
    controller,
  });
  notifyStateListeners();

  let latestChunkText = '';
  let lastChunkFlushAt = 0;

  const isStillActive = () => activeStreams.get(threadId)?.requestId === requestId;

  const flushChunkNow = (textToFlush: string) => {
    if (!isStillActive()) return;
    lastChunkFlushAt = Date.now();
    updateTutorOverlayThread(
      threadId,
      (prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, content: textToFlush } : m
        ),
      false
    );
  };

  const invokeStream = params.streamFn ?? streamTutorChat;

  const payload: AskAITutorPayload = {
    action: 'chat',
    message: params.messageForAI ?? params.text,
    noteTitle: params.noteTitle || '',
    noteContent: params.noteContent || '',
    history: params.history,
    longTermMemory: params.longTermMemory,
    userName: params.userName,
    companionName: em,
    model: params.model,
    tutorMode: params.tutorMode,
    hintMode: params.tutorMode === 'socratic',
    enableWebSearch: params.enableWebSearch,
    attachments: params.attachment
      ? [
          {
            mimeType: params.attachment.mimeType,
            data: params.attachment.data,
            fileName: params.attachment.name,
            textContent: params.attachment.textContent,
          },
        ]
      : undefined,
    pastedImages:
      params.pastedImages && params.pastedImages.length > 0
        ? params.pastedImages.map((img) => ({
            mimeType: img.mimeType,
            data: img.data,
            name: img.name,
          }))
        : undefined,
  };

  void (async () => {
    try {
      const result = await invokeStream(payload, {
        signal: controller.signal,
        onMeta: (meta) => {
          if (!isStillActive()) return;
          updateTutorOverlayThread(
            threadId,
            (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      usedModel: meta.usedModel || m.usedModel,
                      resolvedModel: meta.resolvedModel || m.resolvedModel,
                      routingReason: meta.routingReason ?? m.routingReason,
                      fallbackUsed: meta.fallbackUsed ?? m.fallbackUsed,
                      fallbackReason: meta.fallbackReason ?? m.fallbackReason,
                      fallbackNotice: meta.fallbackNotice ?? m.fallbackNotice,
                    }
                  : m
              ),
            false
          );
        },
        onChunk: (_delta, fullText) => {
          if (!isStillActive()) return;
          latestChunkText = fullText;
          const elapsed = Date.now() - lastChunkFlushAt;
          if (elapsed >= CHUNK_THROTTLE_MS) {
            clearPendingChunkTimer(threadId);
            flushChunkNow(latestChunkText);
          } else if (!chunkFlushTimers.has(threadId)) {
            const timer = setTimeout(() => {
              chunkFlushTimers.delete(threadId);
              flushChunkNow(latestChunkText);
            }, Math.max(8, CHUNK_THROTTLE_MS - elapsed));
            chunkFlushTimers.set(threadId, timer);
          }
        },
        onSources: (sources: WebSearchSource[]) => {
          if (!isStillActive()) return;
          updateTutorOverlayThread(
            threadId,
            (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, sources } : m
              ),
            false
          );
        },
      });

      clearPendingChunkTimer(threadId);
      if (!isStillActive()) return;

      const finalText = (result.reply || result.text || latestChunkText || '').trim();
      if (!finalText) {
        throw new Error(`${em} chưa nhận được nội dung phản hồi. ${params.userName || 'Anh'} bấm Thử lại giúp em nhé.`);
      }

      const doneTime = formatTimeVi();
      updateTutorOverlayThread(
        threadId,
        (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: result.reply || result.text || latestChunkText || m.content,
                  timestamp: doneTime,
                  usedModel: result.usedModel || m.usedModel,
                  resolvedModel: result.resolvedModel || m.resolvedModel,
                  routingReason: result.routingReason ?? m.routingReason,
                  sources:
                    result.sources && result.sources.length > 0
                      ? result.sources
                      : m.sources,
                  fallbackUsed: result.fallbackUsed ?? m.fallbackUsed,
                  fallbackReason: result.fallbackReason ?? m.fallbackReason,
                  fallbackNotice: result.fallbackNotice ?? m.fallbackNotice,
                }
              : m
          ),
        true
      );

      if (activeStreams.get(threadId)?.requestId === requestId) {
        activeStreams.delete(threadId);
      }
      streamErrors.delete(threadId);
      lastFailedParams.delete(threadId);
      notifyStateListeners();
      notifyCompletionListeners({
        threadId,
        assistantMsgId,
        status: 'done',
        companionName: em,
        promptPreview,
        replyPreview: finalText.slice(0, 80),
      });
    } catch (err) {
      clearPendingChunkTimer(threadId);
      const isAbort =
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError');

      if (isAbort) {
        // Keep any partial text already streamed; remove only empty placeholder bubble.
        updateTutorOverlayThread(
          threadId,
          (prev) =>
            prev.filter((m) => !(m.id === assistantMsgId && !m.content.trim())),
          true
        );
        if (activeStreams.get(threadId)?.requestId === requestId) {
          activeStreams.delete(threadId);
        }
        notifyStateListeners();
        notifyCompletionListeners({
          threadId,
          assistantMsgId,
          status: 'aborted',
          companionName: em,
          promptPreview,
        });
      } else {
        updateTutorOverlayThread(
          threadId,
          (prev) =>
            prev.filter((m) => !(m.id === assistantMsgId && !m.content.trim())),
          true
        );
        const errorMessage =
          err instanceof Error && err.message.trim()
            ? err.message
            : `${em} chưa kết nối được AI lúc này, ${anhLower} thử gửi lại nhé.`;
        if (activeStreams.get(threadId)?.requestId === requestId) {
          activeStreams.delete(threadId);
        }
        streamErrors.set(threadId, errorMessage);
        lastFailedParams.set(threadId, params);
        notifyStateListeners();
        notifyCompletionListeners({
          threadId,
          assistantMsgId,
          status: 'error',
          companionName: em,
          promptPreview,
          errorMessage,
        });
      }
    }
  })();

  return { started: true, requestId, assistantMsgId };
}

export function startTutorStream(
  params: StartTutorStreamParams
): { started: boolean; requestId?: string; assistantMsgId?: string } {
  return runStreamRequest(params, { appendUserMessage: true });
}

export function retryTutorStream(
  threadId: string
): { started: boolean; requestId?: string; assistantMsgId?: string } {
  const prev = lastFailedParams.get(threadId);
  if (!prev) return { started: false };
  // User message is already persisted in the thread; append only a fresh assistant bubble.
  return runStreamRequest(prev, { appendUserMessage: false });
}

export function resetTutorStreamManagerForTests(): void {
  for (const active of activeStreams.values()) {
    try {
      active.controller.abort();
    } catch {
      // ignore
    }
  }
  for (const timer of chunkFlushTimers.values()) {
    clearTimeout(timer);
  }
  activeStreams.clear();
  chunkFlushTimers.clear();
  streamErrors.clear();
  lastFailedParams.clear();
  draftCache.clear();
  draftsLoaded = false;
  stateListeners.clear();
  completionListeners.clear();
}

import {
  AIFallbackReason,
  CodeLanguage,
  CodeRunResponse,
  CodeTestCase,
  DEFAULT_GEMINI_MODEL,
  GeminiModelId,
  LanguageCoachFeedback,
  Math3DSceneSpec,
  PastedImageData,
  TutorMessage,
  TutorMode,
  UsedAIModelId,
  WebSearchSource,
  normalizeGeminiModelId,
} from '../types';

export type FallbackReason = AIFallbackReason;

export interface AIStatus {
  configured: boolean;
  geminiCustomKeyConfigured?: boolean;
  geminiKeyCount?: number;
  reachable?: boolean;
  mode?: 'backend_ready' | 'static_no_backend' | 'unreachable';
  reason?: string;
  model: GeminiModelId;
  supportedModels?: GeminiModelId[];
  fallbackPool?: UsedAIModelId[];
}

export interface PersonaNames {
  userName?: string;
  companionName?: string;
  model?: GeminiModelId;
}

export interface AIModelMeta {
  usedModel?: UsedAIModelId;
  resolvedModel?: string;
  routingReason?: string;
  sources?: WebSearchSource[];
  fallbackUsed?: boolean;
  fallbackReason?: FallbackReason;
  fallbackNotice?: string;
}

type FallbackListener = (info: {
  requestedModel: GeminiModelId;
  usedModel: UsedAIModelId;
  fallbackReason?: FallbackReason;
  fallbackNotice?: string;
}) => void;

let activeGeminiModel: GeminiModelId = DEFAULT_GEMINI_MODEL;
let activeGeminiApiKey = '';
let fallbackListener: FallbackListener | null = null;

function readClientEnv(key: string): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (env?.[key] || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function resolveAiUrl(path: string): string {
  const base = readClientEnv('VITE_AI_PROXY_URL');
  return base ? `${base}${path}` : path;
}

export function resolveJudgeUrl(path: string): string {
  const base = readClientEnv('VITE_LOCAL_JUDGE_URL');
  return base ? `${base}${path}` : path;
}

export function getScholarAuthHeaders(): Record<string, string> {
  const token = readClientEnv('VITE_SCHOLAR_TOKEN');
  return token ? { 'X-Scholar-Token': token } : {};
}

export function parseGeminiApiKeys(raw?: string): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const part of raw.split(/[\r\n,;]+/)) {
    const clean = part.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      keys.push(clean);
    }
  }
  return keys;
}

export function countCustomGeminiKeys(raw?: string): number {
  return parseGeminiApiKeys(raw).length;
}

export function setActiveGeminiModel(model: GeminiModelId | string): void {
  activeGeminiModel = normalizeGeminiModelId(model);
}

export function getActiveGeminiModel(): GeminiModelId {
  return normalizeGeminiModelId(activeGeminiModel);
}

export function setActiveGeminiApiKey(apiKey: string): void {
  activeGeminiApiKey = parseGeminiApiKeys(apiKey).join(',');
}

export function setAIFallbackHandler(listener: FallbackListener | null): void {
  fallbackListener = listener;
}

function buildAIHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    ...getScholarAuthHeaders(),
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (activeGeminiApiKey) {
    headers['x-gemini-api-keys'] = activeGeminiApiKey;
    const firstKey = activeGeminiApiKey.split(',')[0]?.trim();
    if (firstKey) {
      headers['x-gemini-api-key'] = firstKey;
    }
  }
  return headers;
}

export async function fetchAIStatus(): Promise<AIStatus> {
  const hasProxyBase = Boolean(readClientEnv('VITE_AI_PROXY_URL'));

  const attempt = async (): Promise<{ status: AIStatus; retryable: boolean }> => {
    const controller = new AbortController();
    const timer =
      typeof window !== 'undefined' ? window.setTimeout(() => controller.abort(), 8000) : null;
    try {
      const res = await fetch(resolveAiUrl('/api/ai/status'), {
        headers: buildAIHeaders(false),
        cache: 'no-store',
        signal: controller.signal,
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        return {
          retryable: false,
          status: {
            configured: false,
            reachable: false,
            mode: 'static_no_backend',
            reason: 'Static frontend không có backend AI proxy (/api/ai/status trả non-JSON).',
            model: DEFAULT_GEMINI_MODEL,
          },
        };
      }
      if (!res.ok) {
        if ((res.status === 404 || res.status === 405) && !hasProxyBase) {
          return {
            retryable: false,
            status: {
              configured: false,
              reachable: false,
              mode: 'static_no_backend',
              reason: `Static frontend không có backend AI proxy (HTTP ${res.status}).`,
              model: DEFAULT_GEMINI_MODEL,
            },
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as Partial<AIStatus> | null;
      if (!data || typeof data !== 'object' || typeof data.configured !== 'boolean') {
        return {
          retryable: false,
          status: {
            configured: false,
            reachable: false,
            mode: 'unreachable',
            reason: 'Phản hồi /api/ai/status sai định dạng.',
            model: DEFAULT_GEMINI_MODEL,
          },
        };
      }
      return {
        retryable: false,
        status: {
          ...data,
          configured: data.configured,
          model: normalizeGeminiModelId(data.model),
          supportedModels: Array.isArray(data.supportedModels)
            ? Array.from(new Set(data.supportedModels.map((m) => normalizeGeminiModelId(m))))
            : undefined,
          fallbackPool: Array.isArray(data.fallbackPool)
            ? Array.from(new Set(data.fallbackPool.map((m) => normalizeGeminiModelId(m))))
            : undefined,
          reachable: true,
          mode: 'backend_ready',
        },
      };
    } finally {
      if (timer !== null && typeof window !== 'undefined') {
        window.clearTimeout(timer);
      }
    }
  };

  try {
    const first = await attempt();
    return first.status;
  } catch {
    try {
      await new Promise((r) => setTimeout(r, 400));
      const second = await attempt();
      return second.status;
    } catch (err) {
      return {
        configured: false,
        reachable: false,
        mode: 'unreachable',
        reason: err instanceof Error ? err.message : 'Không kết nối được backend AI.',
        model: DEFAULT_GEMINI_MODEL,
      };
    }
  }
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function postJson<T extends AIModelMeta, TBody extends { model?: GeminiModelId }>(
  url: string,
  body: TBody
): Promise<T> {
  const requestedModel = normalizeGeminiModelId(body.model || activeGeminiModel);
  const rawJson = JSON.stringify({ ...body, model: requestedModel });
  const encodedBody = JSON.stringify({
    encoded: true,
    payload: utf8ToBase64(rawJson),
  });

  const res = await fetch(resolveAiUrl(url), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: encodedBody,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Yêu cầu AI tạm gián đoạn (mã ${res.status}).`);
  }
  const normalizedUsedModel = data.usedModel
    ? normalizeGeminiModelId(data.usedModel)
    : undefined;
  const normalizedResolvedModel = data.resolvedModel
    ? normalizeGeminiModelId(data.resolvedModel)
    : undefined;
  const normalizedData: T = {
    ...data,
    ...(normalizedUsedModel ? { usedModel: normalizedUsedModel } : {}),
    ...(normalizedResolvedModel ? { resolvedModel: normalizedResolvedModel } : {}),
  };

  if (normalizedData.fallbackUsed && normalizedData.usedModel && fallbackListener) {
    fallbackListener({
      requestedModel,
      usedModel: normalizedData.usedModel,
      fallbackReason: normalizedData.fallbackReason,
      fallbackNotice: normalizedData.fallbackNotice,
    });
  }
  return normalizedData;
}

export interface AITestResult {
  ok: boolean;
  statusCode: number;
  testedModel: GeminiModelId;
  fallbackModel?: UsedAIModelId;
  fallbackAvailable?: boolean;
  keyIndex?: number;
  totalKeysTested?: number;
  message: string;
}

export async function testAIConnection(model: GeminiModelId): Promise<AITestResult> {
  const requestedModel = normalizeGeminiModelId(model);
  const rawJson = JSON.stringify({ model: requestedModel });
  const encodedBody = JSON.stringify({
    encoded: true,
    payload: utf8ToBase64(rawJson),
  });

  const res = await fetch(resolveAiUrl('/api/ai/test'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: encodedBody,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<AITestResult> & { error?: string };
  return {
    ok: Boolean(data.ok),
    statusCode: data.statusCode || res.status,
    testedModel: requestedModel,
    fallbackModel: data.fallbackModel ? normalizeGeminiModelId(data.fallbackModel) : undefined,
    fallbackAvailable: data.fallbackAvailable,
    keyIndex: data.keyIndex,
    totalKeysTested: data.totalKeysTested,
    message:
      data.message ||
      data.error ||
      (res.ok ? 'Kết nối thành công ✅' : `Kiểm tra kết nối thất bại (mã ${res.status}).`),
  };
}

export interface InboxSummaryResult {
  title: string;
  tags: string[];
  markdown: string;
}

export interface InboxFlashcardsResult {
  suggestedDeckTitle: string;
  cards: Array<{ front: string; back: string; example: string }>;
}

export interface InboxQuizResult {
  title: string;
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export async function runAIInbox(
  payload: {
    mode: 'summary' | 'flashcards' | 'quiz';
    text?: string;
    youtubeUrl?: string;
    fileBase64?: string;
    fileMimeType?: string;
    fileName?: string;
    domain?: string;
  } & PersonaNames
): Promise<
  | ({ mode: 'summary'; data: InboxSummaryResult } & AIModelMeta)
  | ({ mode: 'flashcards'; data: InboxFlashcardsResult } & AIModelMeta)
  | ({ mode: 'quiz'; data: InboxQuizResult } & AIModelMeta)
> {
  return postJson('/api/ai/inbox', payload);
}

export interface AskAITutorPayload extends PersonaNames {
  noteTitle: string;
  noteContent: string;
  action: 'feynman' | 'socratic' | 'key_points' | 'chat';
  message?: string;
  history?: Array<Pick<TutorMessage, 'role' | 'content'>>;
  attachments?: Array<{ mimeType: string; data: string; fileName?: string; textContent?: string }>;
  pastedImages?: Array<PastedImageData | string>;
  longTermMemory?: string[];
  hintMode?: boolean;
  tutorMode?: TutorMode;
  enableWebSearch?: boolean;
}

export interface TutorChatResult extends AIModelMeta {
  reply: string;
  text?: string;
}

export interface TutorStreamMeta {
  resolvedModel?: string;
  usedModel?: UsedAIModelId;
  routingReason?: string;
  fallbackUsed?: boolean;
  fallbackReason?: FallbackReason;
  fallbackNotice?: string;
}

export interface TutorStreamCallbacks {
  onMeta?: (meta: TutorStreamMeta) => void;
  onChunk?: (deltaText: string, fullText: string) => void;
  onSources?: (sources: WebSearchSource[]) => void;
  onDone?: (result: TutorChatResult) => void;
  onError?: (error: string) => void;
  signal?: AbortSignal;
}

export async function askAITutor(payload: AskAITutorPayload): Promise<TutorChatResult> {
  return postJson('/api/ai/tutor', payload);
}

export async function askAIChat(payload: AskAITutorPayload): Promise<TutorChatResult> {
  return postJson('/api/ai/chat', payload);
}

interface NDJSONStreamEvent {
  type?: 'meta' | 'chunk' | 'sources' | 'done' | 'error';
  text?: string;
  reply?: string;
  resolvedModel?: string;
  usedModel?: UsedAIModelId;
  routingReason?: string;
  sources?: WebSearchSource[];
  fallbackUsed?: boolean;
  fallbackReason?: FallbackReason;
  fallbackNotice?: string;
  error?: string;
}

export async function streamTutorChat(
  payload: AskAITutorPayload,
  callbacks: TutorStreamCallbacks = {}
): Promise<TutorChatResult> {
  const requestedModel = normalizeGeminiModelId(payload.model || activeGeminiModel);
  const rawJson = JSON.stringify({ ...payload, model: requestedModel });
  const encodedBody = JSON.stringify({
    encoded: true,
    payload: utf8ToBase64(rawJson),
  });

  const runFallbackToNonStream = async (alreadyStreamedChunks: boolean): Promise<TutorChatResult> => {
    const fallbackData = await postJson<TutorChatResult, AskAITutorPayload>('/api/ai/chat', {
      ...payload,
      model: requestedModel,
    });
    const finalText = fallbackData.reply || fallbackData.text || '';
    const resolvedModel = fallbackData.resolvedModel || fallbackData.usedModel;
    const result: TutorChatResult = {
      ...fallbackData,
      reply: finalText,
      text: finalText,
      resolvedModel,
      usedModel: fallbackData.usedModel || (resolvedModel ? normalizeGeminiModelId(resolvedModel) : undefined),
      sources: fallbackData.sources || [],
    };

    callbacks.onMeta?.({
      resolvedModel: result.resolvedModel,
      usedModel: result.usedModel,
      routingReason: result.routingReason,
      fallbackUsed: result.fallbackUsed,
      fallbackReason: result.fallbackReason,
      fallbackNotice: result.fallbackNotice,
    });
    if (!alreadyStreamedChunks && finalText) {
      callbacks.onChunk?.(finalText, finalText);
    }
    if (result.sources && result.sources.length > 0) {
      callbacks.onSources?.(result.sources);
    }
    callbacks.onDone?.(result);
    return result;
  };

  let receivedAnyChunk = false;

  try {
    const res = await fetch(resolveAiUrl('/api/ai/chat-stream'), {
      method: 'POST',
      headers: buildAIHeaders(true),
      body: encodedBody,
      signal: callbacks.signal,
    });

    if (!res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        // Non-recoverable client/auth/config errors should surface directly without duplicate fallback call
        if ([400, 401, 403, 503].includes(res.status) && errBody.error) {
          callbacks.onError?.(errBody.error);
          throw new Error(errBody.error);
        }
      }
      return await runFallbackToNonStream(false);
    }

    if (!res.body) {
      return await runFallbackToNonStream(false);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulatedText = '';
    let meta: TutorStreamMeta = {};
    let latestSources: WebSearchSource[] = [];
    let finalResult: TutorChatResult | null = null;
    let streamError: string | null = null;
    let notifiedFallback = false;

    const processLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line) return;
      let event: NDJSONStreamEvent;
      try {
        event = JSON.parse(line) as NDJSONStreamEvent;
      } catch {
        return;
      }

      if (event.type === 'meta') {
        const rawResolved = event.resolvedModel || event.usedModel;
        const resolved = rawResolved ? normalizeGeminiModelId(rawResolved) : undefined;
        const used = event.usedModel ? normalizeGeminiModelId(event.usedModel) : resolved;
        meta = {
          resolvedModel: resolved,
          usedModel: used,
          routingReason: event.routingReason,
          fallbackUsed: event.fallbackUsed,
          fallbackReason: event.fallbackReason,
          fallbackNotice: event.fallbackNotice,
        };
        if (meta.fallbackUsed && meta.usedModel && fallbackListener && !notifiedFallback) {
          notifiedFallback = true;
          fallbackListener({
            requestedModel,
            usedModel: meta.usedModel,
            fallbackReason: meta.fallbackReason,
            fallbackNotice: meta.fallbackNotice,
          });
        }
        callbacks.onMeta?.(meta);
        return;
      }

      if (event.type === 'chunk') {
        if (typeof event.text === 'string' && event.text.length > 0) {
          receivedAnyChunk = true;
          accumulatedText += event.text;
          callbacks.onChunk?.(event.text, accumulatedText);
        }
        return;
      }

      if (event.type === 'sources') {
        if (Array.isArray(event.sources)) {
          latestSources = event.sources;
          callbacks.onSources?.(latestSources);
        }
        return;
      }

      if (event.type === 'done') {
        const finalText = event.text || event.reply || accumulatedText;
        const rawResolved = event.resolvedModel || meta.resolvedModel || event.usedModel;
        const resolved = rawResolved ? normalizeGeminiModelId(rawResolved) : undefined;
        const used = event.usedModel
          ? normalizeGeminiModelId(event.usedModel)
          : meta.usedModel || resolved;
        const sources = Array.isArray(event.sources) ? event.sources : latestSources;
        finalResult = {
          reply: finalText,
          text: finalText,
          usedModel: used,
          resolvedModel: resolved,
          routingReason: event.routingReason ?? meta.routingReason,
          sources,
          fallbackUsed: event.fallbackUsed ?? meta.fallbackUsed,
          fallbackReason: event.fallbackReason ?? meta.fallbackReason,
          fallbackNotice: event.fallbackNotice ?? meta.fallbackNotice,
        };
        callbacks.onDone?.(finalResult);
        return;
      }

      if (event.type === 'error') {
        streamError = event.error || 'Kết nối streaming AI tạm gián đoạn.';
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          processLine(line);
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) {
        processLine(buffer);
      }
    } finally {
      reader.releaseLock();
    }

    if (streamError) {
      if (!receivedAnyChunk && !callbacks.signal?.aborted) {
        return await runFallbackToNonStream(false);
      }
      callbacks.onError?.(streamError);
      throw new Error(streamError);
    }

    if (finalResult) {
      return finalResult;
    }

    if (accumulatedText) {
      const recoveredResult: TutorChatResult = {
        reply: accumulatedText,
        text: accumulatedText,
        usedModel: meta.usedModel,
        resolvedModel: meta.resolvedModel,
        routingReason: meta.routingReason,
        sources: latestSources,
        fallbackUsed: meta.fallbackUsed,
        fallbackReason: meta.fallbackReason,
        fallbackNotice: meta.fallbackNotice,
      };
      callbacks.onDone?.(recoveredResult);
      return recoveredResult;
    }

    return await runFallbackToNonStream(false);
  } catch (err) {
    if (callbacks.signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err;
    }
    if (!receivedAnyChunk) {
      // If it was already a server-validated error from above (400/401/403/503), rethrow directly
      const msg = err instanceof Error ? err.message : '';
      const isDirectValidationOrAuthError =
        msg.includes('GEMINI_API_KEY') ||
        msg.includes('Chưa cấu hình') ||
        msg.includes('Định dạng tệp') ||
        msg.includes('Anh nhập câu hỏi') ||
        msg.includes('Khóa AI chưa hợp lệ');
      if (isDirectValidationOrAuthError) {
        throw err;
      }
      return await runFallbackToNonStream(false);
    }
    const errMessage = err instanceof Error ? err.message : 'Kết nối streaming AI bị gián đoạn.';
    callbacks.onError?.(errMessage);
    throw err;
  }
}

export interface LectureSummaryAndCardsResult {
  title: string;
  tags: string[];
  markdown: string;
  suggestedDeckTitle: string;
  cards: Array<{ front: string; back: string; example: string }>;
}

export async function summarizeLectureAI(
  payload: {
    transcript: string;
    lectureTitle?: string;
    domain?: string;
    language?: 'vi-VN' | 'en-US';
  } & PersonaNames
): Promise<LectureSummaryAndCardsResult & AIModelMeta> {
  return postJson('/api/ai/lecture-summarize', payload);
}

export interface WeeklyReportPriority {
  title: string;
  reason: string;
  action: string;
}

export interface WeeklyReportResult {
  reportTitle: string;
  headline: string;
  highlights: string[];
  gaps: string[];
  nextWeekPriorities: WeeklyReportPriority[];
  warmClosing: string;
}

export async function generateWeeklyReportAI(
  payload: {
    weeklyMinutes: number;
    dailyTargetMinutes: number;
    streak: number;
    activeDaysLast7: number;
    quizAvgScore: number | null;
    quizAttemptsCount: number;
    unresolvedMistakesCount: number;
    totalMistakesCount: number;
    sampleMistakes: string[];
    dueCardsCount: number;
    totalCardsCount: number;
    gpa4: number | null;
    gpa10: number | null;
    gpaCredits: number;
    upcomingExams: Array<{ title: string; daysLeft: number; targetScore?: string }>;
    completedTasksCount: number;
    pendingTasksCount: number;
    topDomains: Array<{ label: string; minutes: number }>;
    milestonesUnlocked: string[];
    cppAcLast7?: number;
    cppContestsLast7?: number;
    lessonsCompletedLast7?: number;
    sm2ReviewedLast7?: number;
    voiceSessionsLast7?: number;
    voiceTurnsLast7?: number;
    treeStageLabel?: string;
    treeProgressToNext?: number;
    spacedReviewTasksPending?: number;
  } & PersonaNames
): Promise<WeeklyReportResult & AIModelMeta> {
  return postJson('/api/ai/weekly-report', payload);
}

export interface VoiceRubricResponse {
  overallScore10: number;
  gradeLabel: string;
  criteria: Array<{
    id: string;
    name: string;
    score10: number;
    weightLabel: string;
    assessment: string;
  }>;
  committeeVerdict: string;
  actionItems: Array<{
    title: string;
    detail: string;
  }>;
  turnsEvaluated: number;
  usedModel: string;
  generatedAt: string;
}

export async function generateVoiceRubricAI(
  payload: {
    scenario: string;
    topic: string;
    turns: Array<{
      transcript: string;
      reply: string;
      followUpQuestion?: string;
      feedback: {
        pronunciationScore: number;
        grammarScore: number;
        contentScore: number;
      };
    }>;
  } & PersonaNames
): Promise<VoiceRubricResponse & AIModelMeta> {
  return postJson('/api/ai/voice-rubric', payload);
}

export interface CodeCapabilities {
  cpp: boolean;
  python: boolean;
  javascript: boolean;
  reachable?: boolean;
  verifiedJson?: boolean;
  status?: 'ready_native' | 'ready_cloud' | 'ai_sandbox_only' | 'offline';
  engine?: string;
  reason?: string;
  versions?: {
    cpp?: string;
    python?: string;
    javascript?: string;
  };
}

export function parseVerifiedCodeCapabilities(input: {
  ok: boolean;
  status: number;
  contentType: string | null;
  body: unknown;
}): CodeCapabilities {
  const ct = (input.contentType || '').toLowerCase();
  if (!input.ok) {
    return {
      cpp: false,
      python: false,
      javascript: false,
      reachable: false,
      verifiedJson: false,
      status: 'offline',
      reason: `Judge endpoint trả HTTP ${input.status}.`,
    };
  }
  if (!ct.includes('application/json')) {
    return {
      cpp: false,
      python: false,
      javascript: false,
      reachable: false,
      verifiedJson: false,
      status: 'offline',
      reason: 'Phản hồi không phải JSON (chặn HTML fallback giả).',
    };
  }
  const obj = input.body as Partial<CodeCapabilities> | null;
  if (
    !obj ||
    typeof obj !== 'object' ||
    Array.isArray(obj) ||
    typeof obj.cpp !== 'boolean' ||
    typeof obj.python !== 'boolean' ||
    typeof obj.javascript !== 'boolean'
  ) {
    return {
      cpp: false,
      python: false,
      javascript: false,
      reachable: false,
      verifiedJson: false,
      status: 'offline',
      reason: 'Payload capabilities thiếu cờ boolean cpp/python/javascript.',
    };
  }

  const engineStr = typeof obj.engine === 'string' ? obj.engine : undefined;
  const computedStatus: CodeCapabilities['status'] = obj.cpp
    ? engineStr && /cloud|wandbox/i.test(engineStr)
      ? 'ready_cloud'
      : 'ready_native'
    : 'offline';

  return {
    cpp: obj.cpp,
    python: obj.python,
    javascript: obj.javascript,
    reachable: true,
    verifiedJson: true,
    status: obj.status || computedStatus,
    engine: engineStr,
    versions: obj.versions,
  };
}

export async function fetchCodeCapabilities(): Promise<CodeCapabilities> {
  const controller = new AbortController();
  const timer =
    typeof window !== 'undefined' ? window.setTimeout(() => controller.abort(), 4000) : null;
  try {
    const res = await fetch(resolveJudgeUrl('/api/code/capabilities'), {
      cache: 'no-store',
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type');
    let parsedBody: unknown = null;
    if ((contentType || '').toLowerCase().includes('application/json')) {
      parsedBody = await res.json().catch(() => null);
    }
    return parseVerifiedCodeCapabilities({
      ok: res.ok,
      status: res.status,
      contentType,
      body: parsedBody,
    });
  } catch (err) {
    return {
      cpp: false,
      python: false,
      javascript: false,
      reachable: false,
      verifiedJson: false,
      status: 'offline',
      reason: err instanceof Error ? err.message : 'Không kết nối được Judge.',
    };
  } finally {
    if (timer !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer);
    }
  }
}

export async function runCodeRemote(payload: {
  language: CodeLanguage;
  code: string;
  stdin?: string;
  testCases?: CodeTestCase[];
}): Promise<CodeRunResponse> {
  const rawJson = JSON.stringify(payload);
  const encodedBody = JSON.stringify({
    encoded: true,
    payload: utf8ToBase64(rawJson),
  });
  const res = await fetch(resolveJudgeUrl('/api/code/run'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getScholarAuthHeaders() },
    body: encodedBody,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & CodeRunResponse;
  if (!res.ok) {
    throw new Error(data.error || `Không chạy được mã nguồn (mã ${res.status}).`);
  }
  return data;
}

export async function runLanguageCoach(
  payload: {
    front: string;
    back: string;
    example?: string;
    userSentence: string;
  } & PersonaNames
): Promise<LanguageCoachFeedback & AIModelMeta> {
  return postJson('/api/ai/language-coach', payload);
}

export async function generateQuizFromDeckAI(
  payload: {
    deckTitle: string;
    cards: Array<{ front: string; back: string; example?: string }>;
    count: number;
  } & PersonaNames
): Promise<InboxQuizResult & AIModelMeta> {
  return postJson('/api/ai/quiz-from-deck', payload);
}

export interface AIRoadmapResult {
  goalTitle: string;
  summary: string;
  weeks: Array<{
    weekLabel: string;
    milestone: string;
    tasks: Array<{
      title: string;
      priority: 'high' | 'medium' | 'low';
      estimatedMinutes: number;
    }>;
  }>;
  weeklyScheduleTips: Array<{
    dayIndex: number;
    slot: 'morning' | 'afternoon' | 'evening';
    topic: string;
  }>;
}

export async function generateAIRoadmap(
  payload: {
    goal: string;
    domain: string;
    deadline: string;
    dailyMinutes: number;
    currentLevel?: string;
  } & PersonaNames
): Promise<AIRoadmapResult & AIModelMeta> {
  return postJson('/api/ai/roadmap', payload);
}

export async function analyzeMistakeAI(
  payload: {
    prompt: string;
    userWrongAnswer?: string;
    correctAnswer: string;
    explanation?: string;
    domain: string;
  } & PersonaNames
): Promise<{ analysis: string } & AIModelMeta> {
  return postJson('/api/ai/analyze-mistake', payload);
}

export interface RoleplayResponse {
  replyEnglish: string;
  correction: string;
  naturalAlternative: string;
  warmNote: string;
}

export async function sendRoleplayMessage(
  payload: {
    scenario: string;
    userMessage: string;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
  } & PersonaNames
): Promise<RoleplayResponse & AIModelMeta> {
  return postJson('/api/ai/roleplay', payload);
}

export async function generateEveningWrapUp(
  payload: {
    highlight: string;
    blocker: string;
    tomorrowPriority: string;
    todayMinutes: number;
  } & PersonaNames
): Promise<{ encouragement: string } & AIModelMeta> {
  return postJson('/api/ai/wrap-up', payload);
}

export type IllustrationAspectRatio = '16:9' | '1:1' | '4:3';
export type IllustrationTone = 'light' | 'dark';
export type ImageResolution = '1K' | '2K' | '4K' | '8K';
export type ImageOutputFormat = 'png' | 'svg';
export type ImageEditMode = 'precision' | 'cutout' | 'decompose';

export interface ImageLayerInfo {
  name: string;
  role: 'background' | 'subject' | 'text' | 'accent';
  description: string;
}

export interface IllustrateOptions {
  aspectRatio?: IllustrationAspectRatio;
  tone?: IllustrationTone;
  resolution?: ImageResolution;
  transparentBg?: boolean;
  outputFormat?: ImageOutputFormat;
  editMode?: ImageEditMode;
  hexPalette?: string[];
  referenceImageBase64?: string;
  referenceMimeType?: string;
  baseImageBase64?: string;
  baseImageMimeType?: string;
  feedback?: string;
  previousPrompt?: string;
}

export interface IllustrateResult {
  imageUrl: string;
  caption: string;
  model: string;
  modelUsed?: string;
  aspectRatio?: IllustrationAspectRatio;
  tone?: IllustrationTone;
  resolution?: ImageResolution;
  outputFormat?: ImageOutputFormat;
  transparentBg?: boolean;
  editMode?: ImageEditMode;
  hexPalette?: string[];
  svgContent?: string;
  layers?: ImageLayerInfo[];
}

export async function generateAIIllustration(
  payload: {
    prompt: string;
    topic?: string;
    contextTitle?: string;
  } & IllustrateOptions &
    PersonaNames
): Promise<IllustrateResult & AIModelMeta> {
  return postJson('/api/ai/image', {
    ...payload,
    directCinematic: false,
  });
}

export async function illustrateConcept(
  prompt: string,
  contextTitle?: string,
  persona?: PersonaNames,
  options?: IllustrateOptions
): Promise<IllustrateResult & AIModelMeta> {
  return postJson('/api/ai/image', {
    prompt,
    contextTitle,
    directCinematic: false,
    aspectRatio: options?.aspectRatio,
    tone: options?.tone,
    resolution: options?.resolution,
    transparentBg: options?.transparentBg,
    outputFormat: options?.outputFormat,
    editMode: options?.editMode,
    hexPalette: options?.hexPalette,
    referenceImageBase64: options?.referenceImageBase64,
    referenceMimeType: options?.referenceMimeType,
    baseImageBase64: options?.baseImageBase64,
    baseImageMimeType: options?.baseImageMimeType,
    feedback: options?.feedback,
    previousPrompt: options?.previousPrompt,
    userName: persona?.userName,
    companionName: persona?.companionName,
    model: persona?.model,
  });
}

export interface CinematicImageResult {
  imageUrl: string;
  model: string;
  modelUsed?: string;
  aspectRatio: IllustrationAspectRatio;
  resolution?: ImageResolution;
  outputFormat?: ImageOutputFormat;
}

export async function generateCinematicImage(payload: {
  prompt: string;
  aspectRatio?: IllustrationAspectRatio;
  resolution?: ImageResolution;
  hexPalette?: string[];
  model?: GeminiModelId;
}): Promise<CinematicImageResult & AIModelMeta> {
  return postJson('/api/ai/image', {
    prompt: payload.prompt,
    aspectRatio: payload.aspectRatio || '16:9',
    resolution: payload.resolution || '4K',
    hexPalette: payload.hexPalette,
    directCinematic: true,
    model: payload.model,
  });
}

export interface GenerateVideoPayload {
  prompt: string;
  aspectRatio?: '16:9' | '9:16';
  resolution?: '360p' | '720p' | '1080p';
  durationSeconds?: number;
  previousInteractionId?: string;
}

export interface GenerateVideoResult {
  videoUrl: string;
  interactionId?: string;
  model: string;
  duration: string;
  durationSeconds: number;
  resolution: '360p' | '720p' | '1080p';
  aspectRatio: '16:9' | '9:16';
}

export async function generateAIVideo(
  payload: GenerateVideoPayload
): Promise<GenerateVideoResult> {
  const rawJson = JSON.stringify({
    prompt: payload.prompt,
    aspectRatio: payload.aspectRatio || '16:9',
    resolution: payload.resolution || '360p',
    durationSeconds: payload.durationSeconds ?? 5,
    ...(payload.previousInteractionId
      ? { previousInteractionId: payload.previousInteractionId }
      : {}),
  });
  const encodedBody = JSON.stringify({
    encoded: true,
    payload: utf8ToBase64(rawJson),
  });

  const res = await fetch(resolveAiUrl('/api/ai/video'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: encodedBody,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<GenerateVideoResult> & {
    error?: string;
  };
  if (!res.ok || !data.videoUrl) {
    throw new Error(
      data.error || `Không thể tạo video bằng Gemini Omni 1.2 Flash (mã ${res.status}).`
    );
  }

  return {
    videoUrl: data.videoUrl,
    interactionId: data.interactionId,
    model: data.model || 'gemini-omni-1.2-flash',
    duration: data.duration || `${payload.durationSeconds ?? 5}s`,
    durationSeconds: data.durationSeconds ?? payload.durationSeconds ?? 5,
    resolution: data.resolution || payload.resolution || '360p',
    aspectRatio: data.aspectRatio || payload.aspectRatio || '16:9',
  };
}

export type DeepResearchDepth = 'standard' | 'max';

export interface DeepResearchStartPayload {
  topic: string;
  subjectName?: string;
  depth?: DeepResearchDepth;
  outputFormat?: string;
}

export interface DeepResearchStartResponse {
  interactionId: string;
  status: string;
  agent: string;
}

export interface DeepResearchStatusResponse {
  interactionId: string;
  status: string;
  reportMarkdown: string;
  progressSteps: string[];
  error: unknown;
}

export async function startDeepResearch(
  payload: DeepResearchStartPayload
): Promise<DeepResearchStartResponse> {
  const res = await fetch(resolveAiUrl('/api/ai/deep-research/start'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<DeepResearchStartResponse> & {
    error?: string;
  };
  if (!res.ok || !data.interactionId) {
    throw new Error(
      data.error || `Không thể khởi tạo phiên nghiên cứu sâu (mã ${res.status}).`
    );
  }

  return {
    interactionId: data.interactionId,
    status: data.status || 'in_progress',
    agent:
      data.agent ||
      (payload.depth === 'max'
        ? 'deep-research-max-preview-04-2026'
        : 'deep-research-preview-04-2026'),
  };
}

export async function getDeepResearchStatus(
  interactionId: string
): Promise<DeepResearchStatusResponse> {
  const res = await fetch(
    resolveAiUrl(`/api/ai/deep-research/status/${encodeURIComponent(interactionId)}`),
    {
      method: 'GET',
      headers: buildAIHeaders(false),
      cache: 'no-store',
    }
  );

  const data = (await res.json().catch(() => ({}))) as Partial<DeepResearchStatusResponse> & {
    error?: unknown;
  };
  if (!res.ok) {
    const errText =
      typeof data.error === 'string'
        ? data.error
        : `Không thể kiểm tra tiến độ nghiên cứu (mã ${res.status}).`;
    throw new Error(errText);
  }

  return {
    interactionId: data.interactionId || interactionId,
    status: data.status || 'in_progress',
    reportMarkdown: typeof data.reportMarkdown === 'string' ? data.reportMarkdown : '',
    progressSteps: Array.isArray(data.progressSteps) ? data.progressSteps : [],
    error: data.error ?? null,
  };
}

export async function cancelDeepResearch(
  interactionId: string
): Promise<{ interactionId: string; status: string; cancelled: boolean }> {
  const res = await fetch(
    resolveAiUrl(`/api/ai/deep-research/cancel/${encodeURIComponent(interactionId)}`),
    {
      method: 'POST',
      headers: buildAIHeaders(true),
      body: JSON.stringify({}),
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    interactionId?: string;
    status?: string;
    cancelled?: boolean;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(
      data.error || `Không thể dừng phiên nghiên cứu (mã ${res.status}).`
    );
  }

  return {
    interactionId: data.interactionId || interactionId,
    status: data.status || 'cancelled',
    cancelled: Boolean(data.cancelled ?? true),
  };
}

export interface DeepResearchStudyPackFlashcard {
  front: string;
  back: string;
  example?: string;
  tags?: string[];
}

export interface DeepResearchStudyPackQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DeepResearchStudyPackResult extends AIModelMeta {
  deckTitle: string;
  deckDescription: string;
  flashcards: DeepResearchStudyPackFlashcard[];
  quizTitle: string;
  quizQuestions: DeepResearchStudyPackQuizQuestion[];
}

export async function generateDeepResearchStudyPack(payload: {
  topic: string;
  subjectName: string;
  reportMarkdown: string;
  userName?: string;
  companionName?: string;
}): Promise<DeepResearchStudyPackResult> {
  const res = await fetch(resolveAiUrl('/api/ai/deep-research/study-pack'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<DeepResearchStudyPackResult> & {
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      data.error || `Không thể tạo Thẻ nhớ SM-2 & Quiz từ báo cáo (mã ${res.status}).`
    );
  }

  return {
    deckTitle: data.deckTitle || `Nghiên cứu sâu · ${payload.topic.slice(0, 60)}`,
    deckDescription:
      data.deckDescription || `Thẻ nhớ SM-2 sinh từ báo cáo nghiên cứu (${payload.subjectName}).`,
    flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
    quizTitle: data.quizTitle || `Quiz: ${payload.topic.slice(0, 64)}`,
    quizQuestions: Array.isArray(data.quizQuestions) ? data.quizQuestions : [],
    usedModel: data.usedModel ? normalizeGeminiModelId(data.usedModel) : 'gemini-4-neon',
    fallbackUsed: Boolean(data.fallbackUsed),
    fallbackNotice: typeof data.fallbackNotice === 'string' ? data.fallbackNotice : undefined,
  };
}

export type AIMusicMode = 'full' | 'clip';

export interface GenerateMusicPayload {
  prompt: string;
  mode?: AIMusicMode;
  instrumentalOnly?: boolean;
  title?: string;
  customApiKey?: string;
}

export interface GenerateMusicResult {
  audioBase64: string;
  mimeType: string;
  model: string;
  mode: AIMusicMode;
  description?: string;
  interactionId?: string;
}

export async function generateAIMusic(
  payload: GenerateMusicPayload
): Promise<GenerateMusicResult> {
  const res = await fetch(resolveAiUrl('/api/ai/music'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<GenerateMusicResult> & {
    error?: string;
  };
  if (!res.ok || !data.audioBase64) {
    throw new Error(
      data.error || `Không thể sáng tác nhạc AI lúc này (mã ${res.status}).`
    );
  }

  return {
    audioBase64: data.audioBase64,
    mimeType: data.mimeType || 'audio/mpeg',
    model: data.model || (payload.mode === 'clip' ? 'lyria-3-clip-preview' : 'lyria-3.5'),
    mode: data.mode === 'clip' ? 'clip' : 'full',
    description: typeof data.description === 'string' ? data.description : undefined,
    interactionId: typeof data.interactionId === 'string' ? data.interactionId : undefined,
  };
}

export interface StudyPackWorkedExample {
  title: string;
  problem: string;
  steps: string[];
  answer: string;
}

export interface StudyPackMindmapNode {
  label: string;
  children: string[];
}

export interface StudyPackFormulaItem {
  name: string;
  formula: string;
  usage: string;
}

export type StudyPackExerciseDifficulty = 'easy' | 'medium' | 'hard';

export interface StudyPackPracticeExercise {
  id?: string;
  title?: string;
  difficulty: StudyPackExerciseDifficulty;
  prompt: string;
  hint: string;
  detailedSolution: string;
}

export interface StudyPackLessonDraft {
  title: string;
  chapterLabel?: string;
  summary: string;
  keyConcepts: string[];
  coreMarkdown: string;
  workedExamples: StudyPackWorkedExample[];
  commonPitfalls: string[];
  mindmapNodes: StudyPackMindmapNode[];
  formulaSheet?: StudyPackFormulaItem[];
  practiceExercises?: StudyPackPracticeExercise[];
  noteSummaryMarkdown?: string;
}

export interface StudyPackFlashcardDraft {
  front: string;
  back: string;
  hint: string;
  tags: string[];
}

export interface StudyPackQuizQuestionDraft {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudyPackChapterBundle {
  lesson: StudyPackLessonDraft;
  flashcards: StudyPackFlashcardDraft[];
  quizQuestions: StudyPackQuizQuestionDraft[];
}

export interface StudyPackFileInput {
  base64: string;
  mimeType: string;
  fileName: string;
}

export type StudyPackSplitMode = 'single' | 'multi';

export interface IngestStudyPackPayload {
  subjectId: string;
  subjectName: string;
  titleHint?: string;
  textContent?: string;
  sourceUrl?: string;
  splitMode?: StudyPackSplitMode;
  files?: StudyPackFileInput[];
  // Legacy single-file fields kept for backward compatibility
  fileBase64?: string;
  mimeType?: string;
  fileName?: string;
  generateCount?: { flashcards?: number; quiz?: number };
  model?: 'gemini-4-neon' | 'gemini-4-carbon';
  deepAnalysis?: boolean;
  customApiKey?: string;
}

export interface IngestStudyPackResult extends AIModelMeta {
  splitMode?: StudyPackSplitMode;
  lessons: StudyPackChapterBundle[];
  // Top-level aliases for full backward compatibility
  lesson: StudyPackLessonDraft;
  flashcards: StudyPackFlashcardDraft[];
  quizQuestions: StudyPackQuizQuestionDraft[];
  sourceUrlTitle?: string;
  extractedFileCount?: number;
}

export async function ingestStudyPackAI(
  payload: IngestStudyPackPayload
): Promise<IngestStudyPackResult> {
  const res = await fetch(resolveAiUrl('/api/ai/ingest-study-pack'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<IngestStudyPackResult> & {
    error?: string;
  };

  const normalizedLessons: StudyPackChapterBundle[] =
    Array.isArray(data.lessons) && data.lessons.length > 0
      ? data.lessons.map((bundle) => ({
          lesson: {
            ...bundle.lesson,
            keyConcepts: Array.isArray(bundle.lesson?.keyConcepts) ? bundle.lesson.keyConcepts : [],
            workedExamples: Array.isArray(bundle.lesson?.workedExamples)
              ? bundle.lesson.workedExamples
              : [],
            commonPitfalls: Array.isArray(bundle.lesson?.commonPitfalls)
              ? bundle.lesson.commonPitfalls
              : [],
            mindmapNodes: Array.isArray(bundle.lesson?.mindmapNodes)
              ? bundle.lesson.mindmapNodes
              : [],
            formulaSheet: Array.isArray(bundle.lesson?.formulaSheet)
              ? bundle.lesson.formulaSheet
              : [],
            practiceExercises: Array.isArray(bundle.lesson?.practiceExercises)
              ? bundle.lesson.practiceExercises
              : [],
          },
          flashcards: Array.isArray(bundle.flashcards) ? bundle.flashcards : [],
          quizQuestions: Array.isArray(bundle.quizQuestions) ? bundle.quizQuestions : [],
        }))
      : data.lesson
        ? [
            {
              lesson: {
                ...data.lesson,
                keyConcepts: Array.isArray(data.lesson.keyConcepts) ? data.lesson.keyConcepts : [],
                workedExamples: Array.isArray(data.lesson.workedExamples)
                  ? data.lesson.workedExamples
                  : [],
                commonPitfalls: Array.isArray(data.lesson.commonPitfalls)
                  ? data.lesson.commonPitfalls
                  : [],
                mindmapNodes: Array.isArray(data.lesson.mindmapNodes)
                  ? data.lesson.mindmapNodes
                  : [],
                formulaSheet: Array.isArray(data.lesson.formulaSheet)
                  ? data.lesson.formulaSheet
                  : [],
                practiceExercises: Array.isArray(data.lesson.practiceExercises)
                  ? data.lesson.practiceExercises
                  : [],
              },
              flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
              quizQuestions: Array.isArray(data.quizQuestions) ? data.quizQuestions : [],
            },
          ]
        : [];

  if (!res.ok || normalizedLessons.length === 0) {
    throw new Error(
      data.error || `Không thể phân tích tài liệu lúc này (mã ${res.status}).`
    );
  }

  return {
    splitMode: data.splitMode === 'multi' ? 'multi' : 'single',
    lessons: normalizedLessons,
    lesson: normalizedLessons[0].lesson,
    flashcards: normalizedLessons.flatMap((b) => b.flashcards),
    quizQuestions: normalizedLessons.flatMap((b) => b.quizQuestions),
    usedModel: data.usedModel ? normalizeGeminiModelId(data.usedModel) : undefined,
    fallbackUsed: Boolean(data.fallbackUsed),
    sourceUrlTitle: typeof data.sourceUrlTitle === 'string' ? data.sourceUrlTitle : undefined,
    extractedFileCount:
      typeof data.extractedFileCount === 'number' ? data.extractedFileCount : undefined,
  };
}

export async function generateMath3DScene(params: {
  prompt: string;
  currentScene?: Math3DSceneSpec | null;
  subjectHint?: string;
  model?: GeminiModelId;
  imageBase64?: string;
  imageMimeType?: string;
  extractedText?: string;
}): Promise<{ scene: Math3DSceneSpec; usedModel?: UsedAIModelId }> {
  const res = await fetch(resolveAiUrl('/api/ai/math-3d'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: JSON.stringify({
      prompt: params.prompt,
      currentScene: params.currentScene || undefined,
      subjectHint: params.subjectHint,
      model: params.model || getActiveGeminiModel(),
      imageBase64: params.imageBase64 || undefined,
      imageMimeType: params.imageMimeType || undefined,
      extractedText: params.extractedText || undefined,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    scene?: Math3DSceneSpec;
    usedModel?: string;
    error?: string;
  };

  if (!res.ok || !data.scene) {
    throw new Error(data.error || `Không thể dựng hình 3D lúc này (mã ${res.status}).`);
  }

  return {
    scene: data.scene,
    usedModel: data.usedModel ? normalizeGeminiModelId(data.usedModel) : undefined,
  };
}

export async function createGenieSession(): Promise<{
  interactionId: string;
  authToken: string;
}> {
  const res = await fetch(resolveAiUrl('/api/ai/genie/session'), {
    method: 'POST',
    headers: buildAIHeaders(true),
    body: JSON.stringify({}),
  });

  const data = (await res.json().catch(() => ({}))) as {
    interactionId?: string;
    authToken?: string;
    error?: string;
  };

  if (!res.ok || !data.interactionId || !data.authToken) {
    throw new Error(
      data.error || `Không thể khởi tạo phiên Google Genie 4 (mã ${res.status}).`
    );
  }

  return {
    interactionId: data.interactionId,
    authToken: data.authToken,
  };
}

export async function cancelGenieSession(interactionId: string): Promise<void> {
  if (!interactionId) return;
  try {
    await fetch(resolveAiUrl('/api/ai/genie/cancel'), {
      method: 'POST',
      headers: buildAIHeaders(true),
      body: JSON.stringify({ interactionId }),
    });
  } catch {
    // Best-effort cancellation
  }
}





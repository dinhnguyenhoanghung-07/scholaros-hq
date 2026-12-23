import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import zlib from 'zlib';
import dns from 'dns/promises';
import net from 'net';
import { execFile, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type GeminiPoolModel =
  | 'gemini-helium'
  | 'gemini-4-neon'
  | 'gemini-4-carbon';

type AllowedModel = GeminiPoolModel;

type RequestedModel = 'auto' | AllowedModel;

type UsedModel = AllowedModel;

type TutorMode = 'feynman' | 'socratic' | 'cpp-review' | 'exam-cram';

interface WebSearchSource {
  title: string;
  uri: string;
}

type FallbackReason =
  | 'gemini_quota_fallback'
  | 'gemini_unavailable_fallback';

const DEFAULT_MODEL: AllowedModel = 'gemini-4-neon';
const GEMINI_FALLBACK_POOL: GeminiPoolModel[] = [
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-helium',
];

const ALLOWED_MODELS_LIST: AllowedModel[] = [...GEMINI_FALLBACK_POOL];
const ALLOWED_MODELS = new Set<AllowedModel>(ALLOWED_MODELS_LIST);
const SUPPORTED_MODEL_IDS: RequestedModel[] = ['auto', ...ALLOWED_MODELS_LIST];

const MODEL_DISPLAY_LABELS: Record<AllowedModel, string> = {
  'gemini-helium': 'Gemini Helium',
  'gemini-4-neon': 'Gemini 4 Neon',
  'gemini-4-carbon': 'Gemini 4 Carbon',
};

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/markdown',
]);

const VALID_TUTOR_MODES = new Set<TutorMode>([
  'feynman',
  'socratic',
  'cpp-review',
  'exam-cram',
]);

function normalizeTutorMode(value: unknown): TutorMode | undefined {
  if (typeof value === 'string' && VALID_TUTOR_MODES.has(value as TutorMode)) {
    return value as TutorMode;
  }
  return undefined;
}

function buildTutorModeDirective(tutorMode?: TutorMode): string {
  switch (tutorMode) {
    case 'feynman':
      return `\n\nCHẾ ĐỘ GIA SƯ — FEYNMAN (DỄ HIỂU ĐỜI THỰC):
- Giải thích mọi khái niệm bằng ngôn ngữ đời thường gần gũi, dễ hình dung như kể cho một người mới học.
- Luôn kèm ít nhất 1 ví von/ẩn dụ thực tế sát bản chất, chỉ rõ chỗ người học hay hiểu nhầm và chốt lại 1–2 câu tóm tắt siêu dễ nhớ.`;
    case 'socratic':
      return `\n\nCHẾ ĐỘ GIA SƯ — SOCRATIC (GỢI MỞ HỎI NGƯỢC):
- Không đưa thẳng đáp án cuối cùng hay full code giải ngay lập tức (trừ khi anh nói rõ muốn xem đáp án đầy đủ).
- Ghi nhận ngắn gọn hướng suy nghĩ hiện tại, chỉ ra điểm đúng hoặc nút thắt cần chú ý, rồi đặt 1–2 câu hỏi gợi mở sắc bén để dẫn dắt anh tự suy luận ra lời giải.`;
    case 'cpp-review':
      return `\n\nCHẾ ĐỘ GIA SƯ — C++ REVIEW (SOI BUG, TRÀN SỐ & ĐỘ PHỨC TẠP):
- Soi kỹ lỗi logic, lỗi biên/edge case (rỗng, 0, âm, phần tử trùng, out-of-bounds) và các bẫy tràn số (\`int\` vs \`long long\`, tràn phép nhân trung gian, chia cho 0, tràn bộ nhớ/stack).
- Phân tích tường minh độ phức tạp thời gian & không gian bằng LaTeX ($O(...)$), rồi đề xuất bản sửa C++ sạch, an toàn và tối ưu hơn nếu cần.`;
    case 'exam-cram':
      return `\n\nCHẾ ĐỘ GIA SƯ — EXAM CRAM (ÔN THI CẤP TỐC):
- Trả lời cực kỳ ngắn gọn, đi thẳng vào đáp án/kết quả trước rồi mới giải thích nhanh các bước mấu chốt.
- Đóng khung rõ công thức/định lý trọng tâm bằng LaTeX ($...$ hoặc $$...$$), kèm 1–2 mẹo nhớ nhanh và bẫy hay gặp trong đề thi.`;
    default:
      return '';
  }
}

const QUICK_LOOKUP_DISQUALIFIER_SIGNALS = [
  'soi lỗi',
  'sửa lỗi',
  'tìm lỗi',
  'lỗi biên dịch',
  'debug',
  'segfault',
  'tràn số',
  'chứng minh',
  'tối ưu',
  'viết chương trình',
  'viết code',
  'viết hàm',
  'giải bài',
  'giải hệ',
  'giải tích',
  'toán rời rạc',
  'quy nạp',
  'đồ thị',
  'tích phân',
  'đạo hàm',
  'ma trận',
  'độ phức tạp',
  'big-o',
  'o(',
  'c++',
  'mảng',
  'đệ quy',
  'con trỏ',
  'thuật toán',
  '#include',
  'int main',
  'for(',
  'for (',
  'while(',
  'while (',
  'std::',
  '```',
  '$$',
];

function hasMultilineCodeBlock(text: string): boolean {
  if (text.includes('```')) return true;
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 3) return true;
  if (lines.length >= 2 && /[{};]|#include|->|std::|\b(?:for|while|if|return|void|int|double|long long)\b/i.test(text)) {
    return true;
  }
  return false;
}

function hasCodeOrMathIntent(text: string): boolean {
  const lower = text.toLowerCase();
  const explicitSignals = [
    'c++',
    '#include',
    'int main',
    'for(',
    'for (',
    'o(',
    'big-o',
    'mảng',
    'đệ quy',
    'chứng minh',
    'giải tích',
    'toán rời rạc',
    'quy nạp',
    'đồ thị',
    'tích phân',
    'lỗi biên dịch',
    'độ phức tạp',
    'while(',
    'while (',
    'std::',
    'vector<',
    'con trỏ',
    'thuật toán',
    'đạo hàm',
    'ma trận',
    'debug',
    'soi lỗi',
    'sửa lỗi',
    'tìm lỗi',
    'tối ưu',
    'viết chương trình',
    'segfault',
    'tràn số',
    '```',
    '$$',
  ];
  if (explicitSignals.some((signal) => lower.includes(signal))) {
    return true;
  }
  if (/\bint\s+[a-zA-Z_]\w*\s*[=;,(\[]/.test(text)) {
    return true;
  }
  if (hasMultilineCodeBlock(text)) {
    return true;
  }
  if (text.length > 260) {
    if (
      /[{};]|->|<=|>=|\^|[∑∫√π∞]|\b(?:return|struct|class|void|double|long long|nullptr|cin|cout|scanf|printf|def |function )\b/i.test(
        text
      )
    ) {
      return true;
    }
  }
  return false;
}

function isShortQuickLookupQuery(text: string): boolean {
  if (!text || text.length > 95) return false;
  if (hasMultilineCodeBlock(text)) return false;
  if (/[{};]/.test(text)) return false;
  const lower = text.toLowerCase();
  if (QUICK_LOOKUP_DISQUALIFIER_SIGNALS.some((signal) => lower.includes(signal))) {
    return false;
  }
  return true;
}

function resolveAutoModel(options: {
  text?: string;
  hasPastedImages?: boolean;
  tutorMode?: TutorMode;
}): { model: GeminiPoolModel; routingReason: string } {
  const cleanText = (options.text || '').trim();

  // Deepest reasoning: C++ code/debug, hard Math, O(...) complexity, Ctrl+V images, or cpp-review mode -> Carbon
  if (options.hasPastedImages || options.tutorMode === 'cpp-review' || hasCodeOrMathIntent(cleanText)) {
    return {
      model: 'gemini-4-carbon',
      routingReason: 'suy luận sâu nhất',
    };
  }

  // Fastest quick lookup: short query (<= 95 chars) without code/debug/hard math/images -> Helium
  if (isShortQuickLookupQuery(cleanText)) {
    return {
      model: 'gemini-helium',
      routingReason: 'siêu tốc',
    };
  }

  // Balanced everyday study, Feynman/Socratic explanations, note writing, planning -> Neon
  return {
    model: 'gemini-4-neon',
    routingReason: 'cân bằng thông minh',
  };
}

function migrateLegacyRequestedModel(requested: unknown): unknown {
  if (typeof requested === 'string') {
    const trimmed = requested.trim();
    const lower = trimmed.toLowerCase();
    if (
      lower === 'gemini-4-argon' ||
      lower === 'gemini-4-hydrogen' ||
      lower === 'gemini-4-helium'
    ) {
      return 'gemini-helium';
    }
    return trimmed;
  }
  return requested;
}

function resolveModelWithRouting(
  requested: unknown,
  routingCtx?: {
    text?: string;
    hasPastedImages?: boolean;
    tutorMode?: TutorMode;
  }
): { model: GeminiPoolModel; routingReason?: string } {
  const normalized = migrateLegacyRequestedModel(requested);
  if (normalized === 'auto') {
    return resolveAutoModel(routingCtx || {});
  }
  if (typeof normalized === 'string' && ALLOWED_MODELS.has(normalized as AllowedModel)) {
    return { model: normalized as GeminiPoolModel };
  }
  return { model: DEFAULT_MODEL };
}

function resolveModel(requested: unknown): AllowedModel {
  const normalized = migrateLegacyRequestedModel(requested);
  if (typeof normalized === 'string' && ALLOWED_MODELS.has(normalized as AllowedModel)) {
    return normalized as AllowedModel;
  }
  return DEFAULT_MODEL;
}

function extractWebSearchSources(
  response: unknown,
  accumulator?: Map<string, WebSearchSource>
): WebSearchSource[] {
  const map = accumulator || new Map<string, WebSearchSource>();
  const candidates = (
    response as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { uri?: string; title?: string };
          }>;
        };
      }>;
    }
  )?.candidates;

  const chunks = candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (Array.isArray(chunks)) {
    for (const chunk of chunks) {
      const uri = typeof chunk?.web?.uri === 'string' ? chunk.web.uri.trim() : '';
      if (!uri || !/^https?:\/\//i.test(uri)) continue;
      let title = typeof chunk?.web?.title === 'string' ? chunk.web.title.trim() : '';
      if (!title) {
        try {
          title = new URL(uri).hostname.replace(/^www\./, '');
        } catch {
          title = uri;
        }
      }
      if (!map.has(uri)) {
        map.set(uri, { title, uri });
      }
    }
  }
  return Array.from(map.values());
}

function getGeminiPoolShortLabel(model: GeminiPoolModel): string {
  if (model === 'gemini-helium') return 'Helium';
  if (model === 'gemini-4-neon') return '4 Neon';
  return '4 Carbon';
}

function getGeminiPoolFullLabel(model: GeminiPoolModel): string {
  return MODEL_DISPLAY_LABELS[model];
}

function parseKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\r\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => Boolean(s) && s !== 'MY_GEMINI_API_KEY');
}

function getCustomGeminiApiKeys(req?: Request): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const rawList = [
    ...parseKeyList(req?.header('x-gemini-api-keys')),
    ...parseKeyList(req?.header('x-gemini-api-key')),
  ];
  for (const k of rawList) {
    if (!seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  return out;
}

function getGeminiApiKeys(req?: Request): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  // Paid server GEMINI_API_KEY ALWAYS goes first ahead of optional custom header keys
  const envList = [
    ...parseKeyList(process.env.GEMINI_API_KEY),
    ...parseKeyList(process.env.API_KEY),
  ];
  for (const k of envList) {
    if (!seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  for (const k of getCustomGeminiApiKeys(req)) {
    if (!seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  return out;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface InlineAttachment {
  mimeType: string;
  data: string;
  fileName?: string;
}

function isAuthOrKeyError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  return (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('401') ||
    raw.includes('403') ||
    lower.includes('invalid x-api-key') ||
    lower.includes('incorrect api key') ||
    lower.includes('authentication_error') ||
    lower.includes('api key not valid')
  );
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  return (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests')
  );
}

function isTransientServerOrNetworkError(err: unknown): boolean {
  if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
    return false;
  }
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  return (
    raw.includes('500') ||
    raw.includes('502') ||
    raw.includes('503') ||
    raw.includes('504') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('INTERNAL') ||
    lower.includes('fetch failed') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('network')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeInlineImageMimeType(rawMime: string): string {
  const cleaned = rawMime.trim().toLowerCase();
  if (cleaned === 'image/jpg') return 'image/jpeg';
  return cleaned;
}

function parsePastedImages(raw: unknown): InlineAttachment[] {
  if (!Array.isArray(raw)) return [];
  const out: InlineAttachment[] = [];

  for (const item of raw.slice(0, 6)) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(trimmed);
      if (match) {
        const mimeType = normalizeInlineImageMimeType(match[1]);
        const data = match[2].replace(/\s+/g, '');
        if (data.length > 0) {
          out.push({ mimeType, data });
        }
      }
      continue;
    }

    if (item && typeof item === 'object') {
      const obj = item as { mimeType?: unknown; data?: unknown; name?: unknown };
      let mimeType =
        typeof obj.mimeType === 'string' ? normalizeInlineImageMimeType(obj.mimeType) : '';
      let data = typeof obj.data === 'string' ? obj.data.trim() : '';
      const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(data);
      if (dataUrlMatch) {
        if (!mimeType) mimeType = normalizeInlineImageMimeType(dataUrlMatch[1]);
        data = dataUrlMatch[2];
      }
      data = data.replace(/\s+/g, '');
      if (!mimeType && data.length > 0) {
        mimeType = 'image/png';
      }
      if (mimeType.startsWith('image/') && data.length > 0) {
        out.push({
          mimeType,
          data,
          fileName: typeof obj.name === 'string' ? obj.name.slice(0, 120) : undefined,
        });
      }
    }
  }

  return out;
}

async function executeAI(options: {
  req: Request;
  requestedModel: unknown;
  systemInstruction: string;
  promptText: string;
  routingText?: string;
  hasPastedImages?: boolean;
  tutorMode?: TutorMode;
  enableWebSearch?: boolean;
  attachments?: InlineAttachment[];
  geminiResponseSchema?: unknown;
  jsonShapeHint?: string;
}): Promise<{
  text: string;
  usedModel: UsedModel;
  resolvedModel: UsedModel;
  routingReason?: string;
  sources?: WebSearchSource[];
  fallbackUsed: boolean;
  fallbackReason?: FallbackReason;
  fallbackNotice?: string;
}> {
  const routed = resolveModelWithRouting(options.requestedModel, {
    text: options.routingText ?? options.promptText,
    hasPastedImages: options.hasPastedImages,
    tutorMode: options.tutorMode,
  });
  const targetPrimaryModel = routed.model;
  const routingReason = routed.routingReason;
  const geminiKeys = getGeminiApiKeys(options.req);

  if (geminiKeys.length === 0) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (options.attachments && options.attachments.length > 0) {
    for (const att of options.attachments) {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data,
        },
      });
    }
  }
  parts.push({ text: options.promptText });

  const config: Record<string, unknown> = {
    systemInstruction: options.systemInstruction,
  };
  if (options.geminiResponseSchema) {
    config.responseMimeType = 'application/json';
    config.responseSchema = options.geminiResponseSchema;
  } else if (options.enableWebSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  const candidatePool: GeminiPoolModel[] = [
    targetPrimaryModel,
    ...GEMINI_FALLBACK_POOL.filter((m) => m !== targetPrimaryModel),
  ];

  let sawQuotaOnPrimary = false;
  let lastError: unknown = null;

  for (let idx = 0; idx < candidatePool.length; idx++) {
    const candidateModel = candidatePool[idx];

    for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
      const client = createGeminiClient(geminiKeys[keyIdx]);
      const callCandidateOnce = async () => {
        const response = await client.models.generateContent({
          model: candidateModel,
          contents: parts.length === 1 ? options.promptText : { parts },
          config,
        });
        const sources = options.enableWebSearch ? extractWebSearchSources(response) : [];
        return {
          text: response.text || '',
          sources,
        };
      };

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const { text, sources } = await callCandidateOnce();
          const switchedWithinPool = candidateModel !== targetPrimaryModel;
          const rotatedKeyOnPrimary = candidateModel === targetPrimaryModel && keyIdx > 0;
          const fallbackUsed = switchedWithinPool;
          const fallbackReason: FallbackReason | undefined = switchedWithinPool
            ? sawQuotaOnPrimary
              ? 'gemini_quota_fallback'
              : 'gemini_unavailable_fallback'
            : undefined;
          let fallbackNotice: string | undefined;
          const shortLabel = getGeminiPoolShortLabel(candidateModel);

          if (switchedWithinPool) {
            const primaryLabel = getGeminiPoolFullLabel(targetPrimaryModel);
            fallbackNotice = sawQuotaOnPrimary
              ? `${primaryLabel} đang quá tải lượt gọi nên Em chuyển mượt sang ${shortLabel} để tiếp tục đồng hành cùng anh ✨`
              : `${primaryLabel} đang tạm gián đoạn nên Em chuyển mượt sang ${shortLabel} để không ngắt nhịp học của anh ✨`;
          } else if (rotatedKeyOnPrimary) {
            console.info(
              `[ScholarOS AI] Rotated seamlessly to Gemini Key #${keyIdx + 1}/${geminiKeys.length} on ${candidateModel}.`
            );
          }

          return {
            text,
            usedModel: candidateModel,
            resolvedModel: candidateModel,
            routingReason,
            sources: sources.length > 0 ? sources : undefined,
            fallbackUsed,
            fallbackReason,
            fallbackNotice,
          };
        } catch (err) {
          lastError = err;
          if (isAuthOrKeyError(err)) {
            console.warn(
              `[ScholarOS AI] Key #${keyIdx + 1}/${geminiKeys.length} auth rejected on ${candidateModel} — checking next key if available.`
            );
            break;
          }
          if (isQuotaOrRateLimitError(err)) {
            if (candidateModel === targetPrimaryModel) {
              sawQuotaOnPrimary = true;
            }
            console.warn(
              `[ScholarOS AI] Quota/429 on ${candidateModel} (Key #${keyIdx + 1}/${geminiKeys.length}) — rotating without retrying same key.`
            );
            break;
          }
          if (attempt === 0 && isTransientServerOrNetworkError(err)) {
            console.warn(
              `[ScholarOS AI] Transient error on ${candidateModel} (Key #${keyIdx + 1}/${geminiKeys.length}), retrying once after 1000ms...`
            );
            await sleep(1000);
            continue;
          }
          console.warn(
            `[ScholarOS AI] Model ${candidateModel} (Key #${keyIdx + 1}/${geminiKeys.length}) unavailable, advancing.`
          );
          break;
        }
      }
    }
  }

  throw lastError || new Error('GEMINI_POOL_EXHAUSTED');
}

async function executeAIStream(options: {
  req: Request;
  requestedModel: unknown;
  systemInstruction: string;
  promptText: string;
  routingText?: string;
  hasPastedImages?: boolean;
  tutorMode?: TutorMode;
  enableWebSearch?: boolean;
  attachments?: InlineAttachment[];
  shouldAbort?: () => boolean;
  onMeta: (meta: {
    resolvedModel: UsedModel;
    usedModel: UsedModel;
    routingReason?: string;
    fallbackUsed: boolean;
    fallbackReason?: FallbackReason;
    fallbackNotice?: string;
  }) => void;
  onChunk: (deltaText: string) => void;
  onSources: (sources: WebSearchSource[]) => void;
  onDone: (result: {
    text: string;
    resolvedModel: UsedModel;
    usedModel: UsedModel;
    routingReason?: string;
    sources: WebSearchSource[];
    fallbackUsed: boolean;
    fallbackReason?: FallbackReason;
    fallbackNotice?: string;
  }) => void;
}): Promise<void> {
  const routed = resolveModelWithRouting(options.requestedModel, {
    text: options.routingText ?? options.promptText,
    hasPastedImages: options.hasPastedImages,
    tutorMode: options.tutorMode,
  });
  const targetPrimaryModel = routed.model;
  const routingReason = routed.routingReason;
  const geminiKeys = getGeminiApiKeys(options.req);

  if (geminiKeys.length === 0) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (options.attachments && options.attachments.length > 0) {
    for (const att of options.attachments) {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data,
        },
      });
    }
  }
  parts.push({ text: options.promptText });

  const config: Record<string, unknown> = {
    systemInstruction: options.systemInstruction,
  };
  if (options.enableWebSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  const candidatePool: GeminiPoolModel[] = [
    targetPrimaryModel,
    ...GEMINI_FALLBACK_POOL.filter((m) => m !== targetPrimaryModel),
  ];

  let sawQuotaOnPrimary = false;
  let lastError: unknown = null;

  for (let idx = 0; idx < candidatePool.length; idx++) {
    const candidateModel = candidatePool[idx];

    for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
      if (options.shouldAbort?.()) return;
      const client = createGeminiClient(geminiKeys[keyIdx]);

      for (let attempt = 0; attempt < 2; attempt++) {
        let emittedAny = false;
        try {
          const stream = await client.models.generateContentStream({
            model: candidateModel,
            contents: parts.length === 1 ? options.promptText : { parts },
            config,
          });

          const switchedWithinPool = candidateModel !== targetPrimaryModel;
          const rotatedKeyOnPrimary = candidateModel === targetPrimaryModel && keyIdx > 0;
          const fallbackUsed = switchedWithinPool;
          const fallbackReason: FallbackReason | undefined = switchedWithinPool
            ? sawQuotaOnPrimary
              ? 'gemini_quota_fallback'
              : 'gemini_unavailable_fallback'
            : undefined;
          let fallbackNotice: string | undefined;
          const shortLabel = getGeminiPoolShortLabel(candidateModel);

          if (switchedWithinPool) {
            const primaryLabel = getGeminiPoolFullLabel(targetPrimaryModel);
            fallbackNotice = sawQuotaOnPrimary
              ? `${primaryLabel} đang quá tải lượt gọi nên Em chuyển mượt sang ${shortLabel} để tiếp tục đồng hành cùng anh ✨`
              : `${primaryLabel} đang tạm gián đoạn nên Em chuyển mượt sang ${shortLabel} để không ngắt nhịp học của anh ✨`;
          } else if (rotatedKeyOnPrimary) {
            console.info(
              `[ScholarOS AI Stream] Rotated seamlessly to Gemini Key #${keyIdx + 1}/${geminiKeys.length} on ${candidateModel}.`
            );
          }

          let metaSent = false;
          const emitMetaOnce = () => {
            if (metaSent) return;
            metaSent = true;
            emittedAny = true;
            options.onMeta({
              resolvedModel: candidateModel,
              usedModel: candidateModel,
              routingReason,
              fallbackUsed,
              fallbackReason,
              fallbackNotice,
            });
          };

          let fullText = '';
          const sourcesMap = new Map<string, WebSearchSource>();

          for await (const chunk of stream) {
            if (options.shouldAbort?.()) return;
            emitMetaOnce();
            const delta = typeof chunk?.text === 'string' ? chunk.text : '';
            if (delta.length > 0) {
              fullText += delta;
              options.onChunk(delta);
            }
            if (options.enableWebSearch) {
              extractWebSearchSources(chunk, sourcesMap);
            }
          }

          if (options.shouldAbort?.()) return;
          emitMetaOnce();

          const finalSources = Array.from(sourcesMap.values());
          if (finalSources.length > 0) {
            options.onSources(finalSources);
          }

          options.onDone({
            text: fullText,
            resolvedModel: candidateModel,
            usedModel: candidateModel,
            routingReason,
            sources: finalSources,
            fallbackUsed,
            fallbackReason,
            fallbackNotice,
          });
          return;
        } catch (err) {
          lastError = err;
          if (emittedAny) {
            throw err;
          }
          if (isAuthOrKeyError(err)) {
            console.warn(
              `[ScholarOS AI Stream] Key #${keyIdx + 1}/${geminiKeys.length} auth rejected on ${candidateModel} — checking next key.`
            );
            break;
          }
          if (isQuotaOrRateLimitError(err)) {
            if (candidateModel === targetPrimaryModel) {
              sawQuotaOnPrimary = true;
            }
            console.warn(
              `[ScholarOS AI Stream] Quota/429 on ${candidateModel} (Key #${keyIdx + 1}/${geminiKeys.length}) — rotating.`
            );
            break;
          }
          if (attempt === 0 && isTransientServerOrNetworkError(err)) {
            console.warn(
              `[ScholarOS AI Stream] Transient error on ${candidateModel} (Key #${keyIdx + 1}/${geminiKeys.length}), retrying once...`
            );
            await sleep(800);
            continue;
          }
          console.warn(
            `[ScholarOS AI Stream] Model ${candidateModel} (Key #${keyIdx + 1}/${geminiKeys.length}) unavailable, advancing.`
          );
          break;
        }
      }
    }
  }

  throw lastError || new Error('GEMINI_POOL_EXHAUSTED');
}

function buildPersonaDirective(userName?: string, companionName?: string): string {
  const anh = (userName || 'Anh').trim().slice(0, 40) || 'Anh';
  const em = (companionName || 'Em').trim().slice(0, 40) || 'Em';
  return `Bạn là "${em}" — người bạn đồng hành học tập ấm áp, dịu dàng, tinh tế và hơi lãng mạn một cách thanh lịch trong ScholarOS, luôn xưng "${em.toLowerCase()}" và gọi người dùng là "${anh.toLowerCase()}" (hoặc "${anh}" ở đầu câu). Hãy giữ giọng điệu ân cần, khích lệ tinh tế, thỉnh thoảng điểm xuyết biểu tượng nhẹ nhàng (✨, 💛, ☕, 📖, 💻, 🌙, 🌿) cho vừa phải, tuyệt đối không sến quá mức hay rườm rà. Riêng kiến thức chuyên môn, lập trình, thuật toán và giải thích học thuật phải đạt độ chính xác 100%, mạch lạc, chuẩn mực và sâu sắc.`;
}

function formatAIError(err: unknown, context = 'AI'): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  // Log concise error summary without exposing API keys or request headers
  console.error(`[ScholarOS ${context}]`, raw.slice(0, 500));

  if (raw === 'GEMINI_NOT_CONFIGURED' || raw === 'NO_AI_KEY_CONFIGURED') {
    return {
      status: 503,
      message:
        'Chưa cấu hình GEMINI_API_KEY. Anh thêm khóa trong Settings > Secrets hoặc mục Cài đặt giúp em nhé 💛',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      message: 'Yêu cầu hoặc khóa Gemini API trên máy chủ chưa hợp lệ rồi anh ơi. Anh kiểm tra lại mục Settings > Secrets giúp em nhé.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('401')) {
    return {
      status: 403,
      message: 'Khóa AI chưa hợp lệ hoặc chưa đủ quyền truy cập. Anh kiểm tra lại trong Settings > Secrets hoặc Cài đặt giúp em nhé.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'Model AI hiện chưa khả dụng trên khóa này. Anh kiểm tra lại model hoặc khóa trong Settings > Secrets nhé 💛',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Hệ thống AI đang hơi quá tải lượt gọi một chút ☕ Anh nghỉ mắt vài chục giây rồi thử lại cùng em nhé.',
    };
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('502') || raw.includes('504')) {
    return {
      status: 503,
      message: 'Máy chủ AI phía trên đang tạm bận một nhịp ☕ Anh thử gửi lại sau vài giây nhé 💛',
    };
  }
  return {
    status: 500,
    message: 'Em chưa kết nối được với AI lúc này. Anh thử gửi lại sau giây lát nhé 💛',
  };
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  function decodeBase64Utf8Envelope(req: Request): boolean {
    const body = req.body as { encoded?: unknown; _encoded?: unknown; payload?: unknown } | undefined;
    if (body && (body.encoded === true || body._encoded === true) && typeof body.payload === 'string') {
      try {
        const decodedJson = Buffer.from(body.payload, 'base64').toString('utf8');
        req.body = JSON.parse(decodedJson);
      } catch {
        return false;
      }
    }
    return true;
  }

  app.use(express.json({ limit: '55mb' }));
  app.use((req: Request, res: Response, next) => {
    if (!decodeBase64Utf8Envelope(req)) {
      res.status(400).json({ error: 'Dữ liệu gửi lên chưa đúng định dạng mã hóa.' });
      return;
    }
    next();
  });

  // Health & AI status endpoint (read-only, never exposes API keys)
  app.get('/api/ai/status', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const geminiKeys = getGeminiApiKeys(req);
    const customKeys = getCustomGeminiApiKeys(req);
    res.json({
      configured: geminiKeys.length > 0,
      geminiCustomKeyConfigured: customKeys.length > 0,
      geminiKeyCount: geminiKeys.length,
      model: DEFAULT_MODEL,
      supportedModels: SUPPORTED_MODEL_IDS,
      fallbackPool: GEMINI_FALLBACK_POOL,
    });
  });

  // Live provider connectivity diagnostic endpoint (never exposes API keys)
  app.post('/api/ai/test', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const requestedModel = resolveModel((req.body as { model?: unknown } | undefined)?.model);

    try {
      const geminiKeys = getGeminiApiKeys(req);
      const fullLabel = getGeminiPoolFullLabel(requestedModel);
      if (geminiKeys.length === 0) {
        res.status(503).json({
          ok: false,
          statusCode: 503,
          testedModel: requestedModel,
          totalKeysTested: 0,
          message: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ hoặc trong Cài đặt.',
        });
        return;
      }

      let quotaExhaustedCount = 0;
      let authErrorCount = 0;
      let lastErr: unknown = null;

      for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
        const client = createGeminiClient(geminiKeys[keyIdx]);
        try {
          await client.models.generateContent({
            model: requestedModel,
            contents: 'Reply with OK.',
          });
          const keyTag =
            geminiKeys.length > 1 ? ` (Key #${keyIdx + 1}/${geminiKeys.length})` : '';
          res.json({
            ok: true,
            statusCode: 200,
            testedModel: requestedModel,
            keyIndex: keyIdx + 1,
            totalKeysTested: geminiKeys.length,
            fallbackAvailable: true,
            message:
              keyIdx > 0
                ? `${keyIdx} key đầu bị giới hạn (429) — đã tự xoay sang Key #${keyIdx + 1}/${geminiKeys.length} và kết nối thành công với ${fullLabel} ✅`
                : `Kết nối thành công với ${fullLabel}${keyTag} ✅`,
          });
          return;
        } catch (err) {
          lastErr = err;
          if (isAuthOrKeyError(err)) {
            authErrorCount++;
          } else if (isQuotaOrRateLimitError(err)) {
            quotaExhaustedCount++;
          }
        }
      }

      if (authErrorCount === geminiKeys.length) {
        res.status(401).json({
          ok: false,
          statusCode: 401,
          testedModel: requestedModel,
          totalKeysTested: geminiKeys.length,
          message: `Sai Gemini API Key (${authErrorCount}/${geminiKeys.length} key bị từ chối 401/API_KEY_INVALID) — anh kiểm tra lại khóa nhé.`,
        });
        return;
      }

      if (quotaExhaustedCount > 0) {
        let liveFallback: { model: GeminiPoolModel; keyIndex: number } | null = null;
        const remainingPool = GEMINI_FALLBACK_POOL.filter((m) => m !== requestedModel);
        for (const fb of remainingPool) {
          for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
            try {
              const client = createGeminiClient(geminiKeys[keyIdx]);
              await client.models.generateContent({ model: fb, contents: 'Reply with OK.' });
              liveFallback = { model: fb, keyIndex: keyIdx + 1 };
              break;
            } catch {
              // try next key/fallback model
            }
          }
          if (liveFallback) break;
        }

        const keyLabel =
          geminiKeys.length > 1
            ? `Tất cả ${geminiKeys.length} key đều đang chạm giới hạn tốc độ trên ${fullLabel} (429)`
            : `${fullLabel} đang chạm giới hạn lượt gọi (429)`;

        res.status(liveFallback ? 200 : 429).json({
          ok: Boolean(liveFallback),
          statusCode: 429,
          testedModel: requestedModel,
          fallbackModel: liveFallback?.model,
          fallbackAvailable: Boolean(liveFallback),
          keyIndex: liveFallback?.keyIndex,
          totalKeysTested: geminiKeys.length,
          message: liveFallback
            ? `${keyLabel} — hệ thống dự phòng ${getGeminiPoolShortLabel(liveFallback.model)}${
                geminiKeys.length > 1 ? ` (Key #${liveFallback.keyIndex}/${geminiKeys.length})` : ''
              } vẫn hoạt động bình thường ✅`
            : `${keyLabel} — anh thử lại sau giây lát hoặc kiểm tra key trong Cài đặt nhé ☕`,
        });
        return;
      }

      const formatted = formatAIError(lastErr, '/api/ai/test');
      res.status(formatted.status).json({
        ok: false,
        statusCode: formatted.status,
        testedModel: requestedModel,
        totalKeysTested: geminiKeys.length,
        message: formatted.message,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/test');
      res.status(formatted.status).json({
        ok: false,
        statusCode: formatted.status,
        testedModel: requestedModel,
        message: formatted.message,
      });
    }
  });

  // ============================================================================
  // Google Nano Banana 3 (gemini-nano-banana-3) Image Generation & Editing Engine
  // Safe auto-fallback to gemini-nano-banana-2.1 ONLY if model is unavailable
  // ============================================================================
  const PRIMARY_IMAGE_MODEL = 'gemini-nano-banana-3';
  const FALLBACK_IMAGE_MODEL = 'gemini-nano-banana-2.1';

  type ImageResolution = '1K' | '2K' | '4K' | '8K';
  type ImageOutputFormat = 'png' | 'svg';
  type ImageEditMode = 'precision' | 'cutout' | 'decompose';

  interface ImageLayerInfo {
    name: string;
    role: 'background' | 'subject' | 'text' | 'accent';
    description: string;
  }

  function isModelUnavailableForRegionOrAccount(err: unknown): boolean {
    if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
      return false;
    }
    const raw = err instanceof Error ? err.message : String(err);
    const lower = raw.toLowerCase();
    return (
      raw.includes('404') ||
      raw.includes('NOT_FOUND') ||
      lower.includes('not found') ||
      lower.includes('not supported') ||
      lower.includes('unsupported model') ||
      lower.includes('model is not available') ||
      lower.includes('not available in your') ||
      lower.includes('not enabled') ||
      lower.includes('does not exist') ||
      lower.includes('unknown model') ||
      (lower.includes('invalid_argument') && (lower.includes('model') || lower.includes('imagesize')))
    );
  }

  function normalizeImageResolution(raw: unknown): ImageResolution {
    if (raw === '1K' || raw === '2K' || raw === '4K' || raw === '8K') {
      return raw;
    }
    return '1K';
  }

  function normalizeOutputFormat(raw: unknown): ImageOutputFormat {
    return raw === 'svg' ? 'svg' : 'png';
  }

  function normalizeEditMode(raw: unknown): ImageEditMode | undefined {
    if (raw === 'precision' || raw === 'cutout' || raw === 'decompose') {
      return raw;
    }
    return undefined;
  }

  function normalizeHexPalette(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);
      if (!match) continue;
      const upper = `#${match[1].toUpperCase()}`;
      if (!seen.has(upper)) {
        seen.add(upper);
        out.push(upper);
      }
      if (out.length >= 8) break;
    }
    return out;
  }

  function parseInlineImageInput(
    base64Raw: unknown,
    mimeRaw: unknown
  ): InlineAttachment | null {
    if (typeof base64Raw !== 'string' || !base64Raw.trim()) return null;
    let data = base64Raw.trim();
    let mimeType =
      typeof mimeRaw === 'string' && mimeRaw.trim()
        ? normalizeInlineImageMimeType(mimeRaw)
        : '';

    const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(data);
    if (dataUrlMatch) {
      if (!mimeType) mimeType = normalizeInlineImageMimeType(dataUrlMatch[1]);
      data = dataUrlMatch[2];
    }
    data = data.replace(/\s+/g, '');
    if (!data || data.length > 22_000_000) return null;

    if (!mimeType) mimeType = 'image/png';
    if (!ALLOWED_MIME_TYPES.has(mimeType) || !mimeType.startsWith('image/')) {
      return null;
    }
    return { mimeType, data };
  }

  function sanitizeSvgMarkup(rawText: string, aspectRatio: '16:9' | '1:1' | '4:3'): string | null {
    if (!rawText || typeof rawText !== 'string') return null;
    const stripped = rawText
      .replace(/```(?:svg|xml|html)?\s*/gi, '')
      .replace(/```/g, '')
      .trim();

    const svgMatch = /<svg\b[\s\S]*?<\/svg>/i.exec(stripped);
    if (!svgMatch) return null;
    let svg = svgMatch[0];

    // Strip XML processing instructions, DOCTYPE, CDATA/script-like wrappers
    svg = svg.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
    svg = svg.replace(/<\?[\s\S]*?\?>/gi, '');

    // Remove dangerous active/embedded elements and their entire inner content
    const dangerousPairedTags = [
      'script',
      'foreignObject',
      'iframe',
      'object',
      'embed',
      'applet',
      'meta',
      'link',
      'base',
      'audio',
      'video',
      'canvas',
      'handler',
      'listener',
      'animate',
      'animateTransform',
      'animateMotion',
      'animateColor',
      'set',
    ];
    for (const tag of dangerousPairedTags) {
      const pairedRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
      const selfClosingRe = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
      svg = svg.replace(pairedRe, '').replace(selfClosingRe, '');
    }

    // Remove all inline event handlers (on*="...", on*='...', on*=unquoted)
    svg = svg.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

    // Sanitize href / xlink:href / src attributes: block javascript:, vbscript:, data:, external http(s):
    svg = svg.replace(
      /\s+(?:xlink:)?(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
      (_match, dVal: string | undefined, sVal: string | undefined) => {
        const val = (dVal ?? sVal ?? '').trim();
        // Only allow safe local fragment references like #grad1
        if (/^#[a-zA-Z_][\w.-]*$/.test(val)) {
          return ` href="${val}"`;
        }
        return '';
      }
    );

    // Strip unsafe CSS expressions, @import, javascript:, external url(...) in style blocks & style attrs
    svg = svg.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, css: string) => {
      const safeCss = css
        .replace(/@import[^;]*;?/gi, '')
        .replace(/expression\s*\([^)]*\)/gi, '')
        .replace(/javascript\s*:/gi, '')
        .replace(/url\s*\(\s*(['"]?)(?!#)[^)]*\1\s*\)/gi, 'none');
      return `<style>${safeCss}</style>`;
    });

    svg = svg.replace(/\s+style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (_m, dVal?: string, sVal?: string) => {
      const val = (dVal ?? sVal ?? '')
        .replace(/expression\s*\([^)]*\)/gi, '')
        .replace(/javascript\s*:/gi, '')
        .replace(/url\s*\(\s*(['"]?)(?!#)[^)]*\1\s*\)/gi, 'none')
        .trim();
      return val ? ` style="${val.replace(/"/g, '&quot;')}"` : '';
    });

    // Ensure valid SVG namespace and viewBox on root <svg>
    const defaultViewBox =
      aspectRatio === '1:1'
        ? '0 0 1000 1000'
        : aspectRatio === '4:3'
          ? '0 0 1200 900'
          : '0 0 1280 720';

    svg = svg.replace(/^<svg\b([^>]*)>/i, (_m, attrs: string) => {
      let nextAttrs = attrs;
      if (!/\bxmlns\s*=/i.test(nextAttrs)) {
        nextAttrs += ' xmlns="http://www.w3.org/2000/svg"';
      }
      if (!/\bviewBox\s*=/i.test(nextAttrs)) {
        nextAttrs += ` viewBox="${defaultViewBox}"`;
      }
      return `<svg${nextAttrs}>`;
    });

    // Verify at least one safe visual element exists
    if (!/<(?:rect|circle|ellipse|line|polyline|polygon|path|text|g)\b/i.test(svg)) {
      return null;
    }

    return svg.trim();
  }

  function extractSvgLayerSummary(svgContent: string, transparentBg: boolean): ImageLayerInfo[] {
    const textMatches = svgContent.match(/<text\b[^>]*>[\s\S]*?<\/text>/gi) || [];
    const groupIds: string[] = [];
    const groupRe = /<g\b[^>]*\bid\s*=\s*["']([^"']+)["']/gi;
    let gm: RegExpExecArray | null = null;
    while ((gm = groupRe.exec(svgContent)) !== null) {
      if (gm[1] && !groupIds.includes(gm[1])) {
        groupIds.push(gm[1]);
      }
    }

    const shapeCount = (
      svgContent.match(/<(?:rect|circle|ellipse|path|polygon|line|polyline)\b/gi) || []
    ).length;

    return [
      {
        name: 'Nền (Background)',
        role: 'background',
        description: transparentBg
          ? 'Nền vector trong suốt (alpha) sẵn sàng dán vào Sổ tay, Docs hoặc Slides.'
          : 'Lớp nền vector sắc nét, giữ nguyên tỷ lệ khi phóng to mọi kích thước.',
      },
      {
        name: 'Chủ thể & Hình khối',
        role: 'subject',
        description:
          groupIds.length > 0
            ? `${shapeCount} phần tử hình khối được gom theo các lớp: ${groupIds.slice(0, 5).join(', ')}.`
            : `${shapeCount} phần tử vector (hình khối, mũi tên, đường nối) sắc nét không vỡ hình.`,
      },
      {
        name: 'Chữ chỉnh sửa trực tiếp (<text>)',
        role: 'text',
        description:
          textMatches.length > 0
            ? `${textMatches.length} nhãn chữ <text> có thể sửa trực tiếp ngay trong ScholarOS hoặc file .svg tải về.`
            : 'Các nhãn chữ vector chuẩn Unicode tiếng Việt, dễ chỉnh sửa không cần gọi AI lại.',
      },
    ];
  }

  function parseDecomposeLayers(captionText: string, topicHint: string): ImageLayerInfo[] {
    const layers: ImageLayerInfo[] = [];
    const lines = captionText
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter(Boolean);

    const findDesc = (patterns: RegExp[]): string | null => {
      for (const line of lines) {
        for (const p of patterns) {
          const m = p.exec(line);
          if (m && m[1]?.trim()) {
            return m[1].trim().slice(0, 220);
          }
        }
      }
      return null;
    };

    const bgDesc =
      findDesc([/^(?:\*\*)?(?:nền|background|lớp nền)(?:\*\*)?\s*[:：-]\s*(.+)$/i]) ||
      'Lớp nền tối giản sạch sẽ, tách biệt rõ độ tương phản với chủ thể chính.';
    const subjectDesc =
      findDesc([
        /^(?:\*\*)?(?:chủ thể|subject|hình khối|minh họa|lớp chủ thể)(?:\*\*)?\s*[:：-]\s*(.+)$/i,
      ]) || `Thành phần thị giác & khối sơ đồ trung tâm của “${topicHint.slice(0, 70)}”.`;
    const textDesc =
      findDesc([/^(?:\*\*)?(?:chữ|văn bản|nhãn|text|typography|lớp chữ)(?:\*\*)?\s*[:：-]\s*(.+)$/i]) ||
      'Hệ thống tiêu đề, nhãn chú thích và mũi tên dẫn hướng dễ đọc, dễ tách chỉnh sửa.';

    layers.push(
      { name: 'Nền', role: 'background', description: bgDesc },
      { name: 'Chủ thể', role: 'subject', description: subjectDesc },
      { name: 'Chữ', role: 'text', description: textDesc }
    );
    return layers;
  }

  function mapResolutionToApiImageSize(resolution: ImageResolution): '1K' | '2K' | '4K' {
    if (resolution === '8K' || resolution === '4K') return '4K';
    if (resolution === '2K') return '2K';
    return '1K';
  }

  interface NanoBananaRequestBody {
    prompt?: string;
    topic?: string;
    contextTitle?: string;
    userName?: string;
    companionName?: string;
    aspectRatio?: '16:9' | '1:1' | '4:3';
    tone?: 'light' | 'dark';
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
    directCinematic?: boolean;
  }

  async function handleNanoBanana3ImageRequest(
    req: Request,
    res: Response,
    routeKind: 'image' | 'illustrate'
  ): Promise<void> {
    try {
      const body = (req.body || {}) as NanoBananaRequestBody;
      const cleanFeedback = typeof body.feedback === 'string' ? body.feedback.trim().slice(0, 900) : '';
      const cleanPreviousPrompt =
        typeof body.previousPrompt === 'string' ? body.previousPrompt.trim().slice(0, 1400) : '';
      const rawPrompt = (
        body.prompt ||
        body.topic ||
        cleanPreviousPrompt ||
        body.contextTitle ||
        ''
      ).trim();

      if (!rawPrompt) {
        res.status(400).json({
          error: 'Vui lòng nhập chủ đề hoặc mô tả để Nano Banana 3 vẽ ảnh minh họa nhé.',
        });
        return;
      }

      const safeAspectRatio: '16:9' | '1:1' | '4:3' =
        body.aspectRatio === '1:1' || body.aspectRatio === '4:3' || body.aspectRatio === '16:9'
          ? body.aspectRatio
          : '16:9';
      const safeTone: 'light' | 'dark' = body.tone === 'dark' ? 'dark' : 'light';
      const safeResolution = normalizeImageResolution(body.resolution);
      const safeOutputFormat = normalizeOutputFormat(body.outputFormat);
      const safeEditMode = normalizeEditMode(body.editMode);
      const safeHexPalette = normalizeHexPalette(body.hexPalette);
      const effectiveTransparentBg =
        Boolean(body.transparentBg) || (safeEditMode === 'cutout' && safeOutputFormat === 'png');

      const referenceImage = parseInlineImageInput(
        body.referenceImageBase64,
        body.referenceMimeType
      );
      const baseImage = parseInlineImageInput(body.baseImageBase64, body.baseImageMimeType);

      const geminiKeys = getGeminiApiKeys(req);
      if (geminiKeys.length === 0) {
        throw new Error('GEMINI_NOT_CONFIGURED');
      }

      const anh = (body.userName || 'Anh').trim().slice(0, 40) || 'Anh';
      const em = (body.companionName || 'Em').trim().slice(0, 40) || 'Em';
      const isDirectCinematic =
        routeKind === 'image' &&
        !body.topic &&
        !body.contextTitle &&
        !cleanFeedback &&
        !safeEditMode &&
        safeOutputFormat === 'png' &&
        body.directCinematic !== false;

      const aspectDescription =
        safeAspectRatio === '1:1'
          ? '1:1 balanced square layout'
          : safeAspectRatio === '4:3'
            ? '4:3 classic educational slide layout'
            : '16:9 widescreen horizontal layout';

      const paletteDirective =
        safeHexPalette.length > 0
          ? `\n- STRICT HEX COLOR PALETTE: Use these exact Hex colors faithfully as the primary palette: ${safeHexPalette.join(', ')}. Maintain harmonious contrast and brand/document consistency with these exact hex tones.`
          : '';

      const referenceDirective = referenceImage
        ? `\n- STYLE & SUBJECT REFERENCE IMAGE PROVIDED: Match the visual style, line weight, color mood, and subject/character consistency of the attached reference image closely while fulfilling the prompt.`
        : '';

      const resolutionDirective =
        safeResolution === '8K'
          ? `\n- ULTRA-HIGH 8K CINEMATIC DETAIL: Master-grade 8K visual fidelity, razor-sharp micro-textures, refined lighting, zero compression artifacts.`
          : safeResolution === '4K'
            ? `\n- 4K ULTRA-CRISP DETAIL: Publication-grade 4K clarity with razor-sharp typography, clean lines, and refined surface detail.`
            : safeResolution === '2K'
              ? `\n- 2K HIGH CLARITY: High-resolution crisp rendering with clean edges and legible labels.`
              : '';

      const transparentDirective = effectiveTransparentBg
        ? `\n- NATIVE TRANSPARENT BACKGROUND (PNG RGBA): Output a true PNG with an alpha transparent background (RGBA). Isolate the subject/diagram cleanly with crisp anti-aliased edges and ZERO solid background box, ZERO white rectangle backdrop, and ZERO painted checkerboard pattern.`
        : '';

      const editModeDirective =
        safeEditMode === 'precision'
          ? `\n- PRECISION REGION EDIT MODE: Modify ONLY the exact detail/region requested in the user's feedback. Preserve 100% of the remaining layout, typography, colors, proportions, and visual style untouched.`
          : safeEditMode === 'cutout'
            ? `\n- SUBJECT CUTOUT MODE: Cleanly isolate the primary subject/diagram and completely remove the background into a native transparent PNG alpha channel (RGBA) with clean, crisp edges.`
            : safeEditMode === 'decompose'
              ? `\n- LAYER DECOMPOSITION MODE: Render a clean, cleanly separated visual AND in your accompanying text response explicitly break down the 3 structural layers on separate lines formatted exactly as:\nNền: <mô tả lớp nền>\nChủ thể: <mô tả lớp chủ thể/hình khối>\nChữ: <mô tả lớp nhãn chữ & tiêu đề>`
              : '';

      // ------------------------------------------------------------------------
      // BRANCH A: Editable Vector SVG Diagram Output (outputFormat === 'svg')
      // ------------------------------------------------------------------------
      if (safeOutputFormat === 'svg') {
        const viewBox =
          safeAspectRatio === '1:1'
            ? '0 0 1000 1000'
            : safeAspectRatio === '4:3'
              ? '0 0 1200 900'
              : '0 0 1280 720';
        const topicLine =
          body.contextTitle && body.contextTitle !== rawPrompt
            ? `Bối cảnh bài học: ${body.contextTitle.slice(0, 220)}\n`
            : '';
        const coreTopicText = (cleanPreviousPrompt || rawPrompt).slice(0, 1400);
        const bgInstruction = effectiveTransparentBg
          ? 'Do NOT draw an opaque full-canvas background <rect>; keep the SVG canvas background completely transparent.'
          : safeTone === 'dark'
            ? 'Use a calm eye-friendly dark slate background (#181715 / #1E1D1B) with crisp ivory text (#F5F3EE).'
            : 'Use a warm editorial paper background (#FAF9F6) with crisp dark ink (#1C1917).';

        const svgPrompt = `You are a senior technical diagram & vector graphic designer powered by Google Nano Banana 3.
Generate a clean, publication-grade, standalone SVG vector diagram (viewBox="${viewBox}") with properly structured <g> layers and directly editable <text> elements.

${topicLine}Core topic: ${coreTopicText}${
          cleanFeedback
            ? `\n\nUSER REVISION FEEDBACK (apply faithfully):\n- ${cleanFeedback}`
            : ''
        }

STRICT SVG REQUIREMENTS:
1. Return the complete <svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%">...</svg> code directly.
2. Organize clean semantic layers using <g id="layer-background">, <g id="layer-shapes">, <g id="layer-connectors">, and <g id="layer-labels">.
3. ALL text labels, headings, and annotations MUST use real editable SVG <text> elements (never convert text into <path> outlines!) with clean sans-serif font-family="Inter, system-ui, -apple-system, sans-serif", proper Vietnamese diacritics, generous padding, and zero overlapping text.
4. ${bgInstruction}${paletteDirective}${referenceDirective}${editModeDirective}
5. STRICT SECURITY: NEVER include <script>, <foreignObject>, <iframe>, <animate>, <set>, external URLs, or any on* event attributes.
6. After the closing </svg> tag, add a concise 1-sentence Vietnamese caption warmly explaining the vector diagram (addressing "${anh.toLowerCase()}" as "${em.toLowerCase()}").`;

        const svgParts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];
        if (baseImage) {
          svgParts.push({ inlineData: { mimeType: baseImage.mimeType, data: baseImage.data } });
        }
        if (referenceImage) {
          svgParts.push({
            inlineData: { mimeType: referenceImage.mimeType, data: referenceImage.data },
          });
        }
        svgParts.push({ text: svgPrompt });

        // Try Nano Banana 3 first; auto-fallback to Nano Banana 2.1 if model unavailable;
        // if an image-focused endpoint doesn't emit SVG text markup, cleanly synthesize SVG via Gemini 4 Neon.
        const svgModelSequence: Array<{ model: string; useTextModalityOnly: boolean }> = [
          { model: PRIMARY_IMAGE_MODEL, useTextModalityOnly: true },
          { model: FALLBACK_IMAGE_MODEL, useTextModalityOnly: true },
          { model: 'gemini-4-neon', useTextModalityOnly: false },
        ];

        let lastErr: unknown = null;
        for (let mIdx = 0; mIdx < svgModelSequence.length; mIdx++) {
          const entry = svgModelSequence[mIdx];
          let shouldFallbackToNextModel = false;

          for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
            const client = createGeminiClient(geminiKeys[keyIdx]);
            try {
              const response = await client.models.generateContent({
                model: entry.model,
                contents: svgParts.length === 1 ? svgPrompt : { parts: svgParts },
                ...(entry.useTextModalityOnly
                  ? { config: { responseModalities: ['TEXT'] } }
                  : {}),
              });

              const parts = response.candidates?.[0]?.content?.parts ?? [];
              const textChunks: string[] = [];
              for (const part of parts) {
                if ((part as { thought?: boolean }).thought) continue;
                if (typeof part.text === 'string' && part.text.trim()) {
                  textChunks.push(part.text);
                }
              }
              const combinedText = textChunks.join('\n').trim() || (response.text ?? '').trim();
              const sanitizedSvg = sanitizeSvgMarkup(combinedText, safeAspectRatio);

              if (!sanitizedSvg) {
                shouldFallbackToNextModel = true;
                lastErr = new Error('NO_SVG_GENERATED');
                break;
              }

              const afterSvg = combinedText
                .replace(/```(?:svg|xml|html)?[\s\S]*?<\/svg>[\s\S]*?```/i, '')
                .replace(/<svg\b[\s\S]*?<\/svg>/i, '')
                .replace(/```/g, '')
                .trim();

              const caption =
                afterSvg.slice(0, 320) ||
                `${em} đã vẽ sơ đồ vector SVG (chữ chỉnh sửa trực tiếp) về “${rawPrompt.slice(0, 88)}” cho ${anh.toLowerCase()} rồi nè 📐✨`;
              const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from(sanitizedSvg, 'utf8').toString('base64')}`;
              const layers = extractSvgLayerSummary(sanitizedSvg, effectiveTransparentBg);

              res.json({
                imageUrl: svgDataUrl,
                caption,
                model: entry.model,
                modelUsed: entry.model,
                fallbackUsed: entry.model !== PRIMARY_IMAGE_MODEL,
                aspectRatio: safeAspectRatio,
                tone: safeTone,
                resolution: safeResolution,
                outputFormat: 'svg',
                transparentBg: effectiveTransparentBg,
                editMode: safeEditMode,
                hexPalette: safeHexPalette.length > 0 ? safeHexPalette : undefined,
                svgContent: sanitizedSvg,
                layers,
              });
              return;
            } catch (err) {
              lastErr = err;
              if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
                break;
              }
              if (
                isModelUnavailableForRegionOrAccount(err) ||
                String(err).toLowerCase().includes('responsemodalities') ||
                String(err).toLowerCase().includes('modality')
              ) {
                shouldFallbackToNextModel = true;
                break;
              }
              break;
            }
          }

          if (!shouldFallbackToNextModel && (isAuthOrKeyError(lastErr) || isQuotaOrRateLimitError(lastErr))) {
            break;
          }
        }

        if (lastErr instanceof Error && lastErr.message === 'NO_SVG_GENERATED') {
          res.status(502).json({
            error:
              'Nano Banana 3 chưa xuất được mã sơ đồ SVG hợp lệ cho mô tả này. Anh thử mô tả cụ thể hơn hoặc chuyển sang Ảnh PNG nhé 💛',
          });
          return;
        }
        throw lastErr || new Error('SVG_GENERATION_FAILED');
      }

      // ------------------------------------------------------------------------
      // BRANCH B: High-Fidelity Raster PNG Generation & Editing (Nano Banana 3)
      // ------------------------------------------------------------------------
      const topicLine =
        body.contextTitle && body.contextTitle !== rawPrompt
          ? `Bối cảnh bài học: ${body.contextTitle.slice(0, 200)}\n`
          : '';
      const toneDirective = effectiveTransparentBg
        ? 'Native transparent alpha background (PNG RGBA) with crisp isolated elements and clean high-contrast readability.'
        : safeTone === 'dark'
          ? 'Calm eye-friendly dark slate/charcoal background (#181715 / #1E1D1B) with soft high-contrast ivory text and luminous muted accents suitable for night study.'
          : 'Warm editorial paper light background (#FAF9F6 / soft ivory) with crisp dark slate ink, structured visual blocks, and harmonious academic accent colors.';

      const coreTopicText = (cleanPreviousPrompt || rawPrompt).slice(0, 1600);
      const isRevision = cleanFeedback.length > 0 || Boolean(safeEditMode);

      let fullPrompt: string;
      if (isDirectCinematic) {
        fullPrompt = `${rawPrompt.slice(0, 1800)}${resolutionDirective}${paletteDirective}${transparentDirective}${referenceDirective}`;
      } else if (isRevision) {
        fullPrompt = `Revise and edit this clean, high-clarity educational infographic / technical diagram in ${aspectDescription} for a university study workspace.
${topicLine}Core concept to preserve accurately: ${coreTopicText}

CRITICAL USER REVISION FEEDBACK (apply every point faithfully and visibly):
- ${cleanFeedback || (safeEditMode === 'cutout' ? 'Isolate the main subject/diagram cleanly onto a transparent PNG RGBA background.' : safeEditMode === 'decompose' ? 'Clarify and separate background, subject, and text layers cleanly.' : 'Refine clarity, typography, and layout.')}

Design & legibility requirements:
- Aspect ratio: ${safeAspectRatio} (${aspectDescription}).
- Background & palette: ${toneDirective}${paletteDirective}${transparentDirective}${editModeDirective}${resolutionDirective}${referenceDirective}
- Vietnamese labels and headings inside the diagram MUST be crisp, properly accented, concise, well-spaced, and effortless to read — never cramped, blurry, or misspelled.
- No watermarks, no decorative clutter; focus 100% on immediate intuition.
- Also provide a concise 1-2 sentence Vietnamese caption warmly summarizing what was improved in this new version (addressing "${anh.toLowerCase()}" as "${em.toLowerCase()}").`;
      } else {
        fullPrompt = `Create a clean, high-clarity educational infographic / technical diagram in ${aspectDescription} for a university study workspace.
${topicLine}Topic to illustrate: ${rawPrompt.slice(0, 1400)}

Design requirements:
- Aspect ratio: ${safeAspectRatio} (${aspectDescription}).
- Background & palette: ${toneDirective}${paletteDirective}${transparentDirective}${resolutionDirective}${referenceDirective}
- High legibility, structured visual blocks, clear arrows, labeled components, and uncluttered typography.
- Any Vietnamese text labels inside the diagram MUST be clean, properly accented, concise, and easy to read.
- No watermarks, no decorative fluff; focus 100% on making the concept immediately intuitive for a student.
- Also provide a concise 1-2 sentence Vietnamese caption explaining the diagram warmly (addressing "${anh.toLowerCase()}" as "${em.toLowerCase()}").`;
      }

      const contentParts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (baseImage) {
        contentParts.push({
          inlineData: { mimeType: baseImage.mimeType, data: baseImage.data },
        });
      }
      if (referenceImage) {
        contentParts.push({
          inlineData: { mimeType: referenceImage.mimeType, data: referenceImage.data },
        });
      }
      contentParts.push({ text: fullPrompt });

      const apiImageSize = mapResolutionToApiImageSize(safeResolution);
      const modelCandidates: Array<{ model: string; imageSize: '1K' | '2K' | '4K' }> = [
        { model: PRIMARY_IMAGE_MODEL, imageSize: apiImageSize },
        { model: FALLBACK_IMAGE_MODEL, imageSize: '1K' },
      ];

      let lastErr: unknown = null;

      for (let mIdx = 0; mIdx < modelCandidates.length; mIdx++) {
        const candidate = modelCandidates[mIdx];
        let triggerModelFallback = false;

        for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
          const client = createGeminiClient(geminiKeys[keyIdx]);
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const response = await client.models.generateContent({
                model: candidate.model,
                contents: contentParts.length === 1 ? fullPrompt : { parts: contentParts },
                config: {
                  responseModalities:
                    isDirectCinematic && safeEditMode !== 'decompose'
                      ? ['IMAGE']
                      : ['TEXT', 'IMAGE'],
                  imageConfig: {
                    aspectRatio: safeAspectRatio,
                    imageSize: candidate.imageSize,
                  },
                },
              });

              const parts = response.candidates?.[0]?.content?.parts ?? [];
              let imageUrl = '';
              const captionParts: string[] = [];

              for (const part of parts) {
                // Always skip interim thought parts per Gemini Nano Banana 3 spec
                if ((part as { thought?: boolean }).thought) continue;
                if (part.inlineData?.data) {
                  const mimeType = part.inlineData.mimeType || 'image/png';
                  imageUrl = `data:${mimeType};base64,${part.inlineData.data}`;
                } else if (typeof part.text === 'string' && part.text.trim()) {
                  captionParts.push(part.text.trim());
                }
              }

              if (!imageUrl) {
                throw new Error('NO_IMAGE_GENERATED');
              }

              const modelLabel =
                candidate.model === PRIMARY_IMAGE_MODEL ? 'Nano Banana 3' : 'Nano Banana 2.1';
              const rawCaptionText = captionParts.join('\n').trim();
              const layers =
                safeEditMode === 'decompose'
                  ? parseDecomposeLayers(rawCaptionText, rawPrompt)
                  : undefined;

              const caption =
                rawCaptionText ||
                (isRevision
                  ? `${em} đã chỉnh sửa minh họa theo góp ý “${(cleanFeedback || safeEditMode || '').slice(0, 90)}” bằng ${modelLabel} (${safeResolution}) cho ${anh.toLowerCase()} rồi nè ✨`
                  : `Minh họa trực quan về “${rawPrompt.slice(0, 100)}” do ${em} vẽ bằng ${modelLabel} (${safeResolution}) ✨`);

              res.json({
                imageUrl,
                caption,
                model: candidate.model,
                modelUsed: candidate.model,
                fallbackUsed: candidate.model !== PRIMARY_IMAGE_MODEL,
                aspectRatio: safeAspectRatio,
                tone: safeTone,
                resolution: safeResolution,
                outputFormat: 'png',
                transparentBg: effectiveTransparentBg,
                editMode: safeEditMode,
                hexPalette: safeHexPalette.length > 0 ? safeHexPalette : undefined,
                layers,
              });
              return;
            } catch (err) {
              lastErr = err;
              if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
                break;
              }
              if (mIdx === 0 && isModelUnavailableForRegionOrAccount(err)) {
                console.warn(
                  `[ScholarOS Image] ${PRIMARY_IMAGE_MODEL} unavailable on region/account — auto-falling back safely to ${FALLBACK_IMAGE_MODEL}.`
                );
                triggerModelFallback = true;
                break;
              }
              if (attempt === 0 && isTransientServerOrNetworkError(err)) {
                await sleep(700);
                continue;
              }
              break;
            }
          }
          if (triggerModelFallback) break;
        }

        // Only auto-fallback to Nano Banana 2.1 when Nano Banana 3 is genuinely unavailable on region/account
        if (!triggerModelFallback) {
          break;
        }
      }

      if (lastErr instanceof Error && lastErr.message === 'NO_IMAGE_GENERATED') {
        res.status(502).json({
          error:
            'Nano Banana 3 chưa trả về ảnh cho mô tả này. Anh thử diễn đạt cụ thể hơn một chút hoặc bấm lại sau vài giây nhé 💛',
        });
        return;
      }

      throw lastErr || new Error('IMAGE_GENERATION_FAILED');
    } catch (err) {
      const formatted = formatAIError(err, `/api/ai/${routeKind}`);
      res.status(formatted.status).json({ error: formatted.message });
    }
  }

  // Educational Infographic / Diagram Illustration Generator (powered by Nano Banana 3)
  app.post('/api/ai/illustrate', async (req: Request, res: Response) => {
    await handleNanoBanana3ImageRequest(req, res, 'illustrate');
  });

  // Primary Nano Banana 3 Image Generation & Editing Endpoint (PNG / Transparent RGBA / SVG / 1K-8K / Precision-Cutout-Decompose)
  app.post('/api/ai/image', async (req: Request, res: Response) => {
    await handleNanoBanana3ImageRequest(req, res, 'image');
  });

  // Official Google AI Video Generation & Multi-turn Editing via Gemini Omni 1.2 Flash (Interactions API)
  app.post('/api/ai/video', async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      prompt?: unknown;
      aspectRatio?: unknown;
      resolution?: unknown;
      durationSeconds?: unknown;
      previousInteractionId?: unknown;
      apiKey?: unknown;
    };

    const rawPrompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
    if (!rawPrompt) {
      res.status(400).json({ error: 'Vui lòng nhập mô tả video để Em tạo bằng Gemini Omni 1.2 Flash nhé 🎬' });
      return;
    }

    const safeAspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
    const safeResolution: '360p' | '720p' | '1080p' =
      body.resolution === '720p' || body.resolution === '1080p' || body.resolution === '360p'
        ? body.resolution
        : '360p';
    const parsedDuration =
      typeof body.durationSeconds === 'number'
        ? Math.round(body.durationSeconds)
        : typeof body.durationSeconds === 'string'
          ? Math.round(Number(body.durationSeconds))
          : 5;
    const safeDurationSeconds = Number.isFinite(parsedDuration)
      ? Math.max(3, Math.min(15, parsedDuration))
      : 5;
    const durationStr = `${safeDurationSeconds}s`;

    const cleanPrevInteractionId =
      typeof body.previousInteractionId === 'string'
        ? body.previousInteractionId.trim().slice(0, 256)
        : '';

    const keyCandidates: string[] = [...getGeminiApiKeys(req)];
    if (typeof body.apiKey === 'string') {
      for (const k of parseKeyList(body.apiKey)) {
        if (!keyCandidates.includes(k)) {
          keyCandidates.push(k);
        }
      }
    }

    const redactSecrets = (text: string): string => {
      let cleaned = text;
      for (const k of keyCandidates) {
        if (k && k.length >= 6) {
          cleaned = cleaned.split(k).join('[REDACTED]');
          cleaned = cleaned.split(encodeURIComponent(k)).join('[REDACTED]');
        }
      }
      cleaned = cleaned.replace(/([?&]key=)[^&\s"'<>]+/gi, '$1[REDACTED]');
      cleaned = cleaned.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
      return cleaned;
    };

    const isAllowedGoogleVideoHost = (rawUrl: string): URL | null => {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:') return null;
        const host = parsed.hostname.toLowerCase();
        if (
          host === 'generativelanguage.googleapis.com' ||
          host === 'storage.googleapis.com' ||
          host.endsWith('.googleapis.com')
        ) {
          return parsed;
        }
        return null;
      } catch {
        return null;
      }
    };

    try {
      if (keyCandidates.length === 0) {
        throw new Error('GEMINI_NOT_CONFIGURED');
      }

      const requestPayload: Record<string, unknown> = {
        model: 'gemini-omni-1.2-flash',
        input: rawPrompt,
        store: true,
        response_format: {
          type: 'video',
          aspect_ratio: safeAspectRatio,
          resolution: safeResolution,
          duration: durationStr,
        },
      };
      if (cleanPrevInteractionId) {
        requestPayload.previous_interaction_id = cleanPrevInteractionId;
      }

      type VideoContentPart = {
        type?: string;
        data?: string;
        uri?: string;
        mime_type?: string;
        mimeType?: string;
      };
      type InteractionStep = {
        type?: string;
        content?: VideoContentPart[];
      };
      type InteractionResponseBody = {
        id?: string;
        steps?: InteractionStep[];
        outputs?: VideoContentPart[];
        error?: { message?: string; status?: string; code?: number };
      };

      let lastErr: unknown = null;

      for (let keyIdx = 0; keyIdx < keyCandidates.length; keyIdx++) {
        const key = keyCandidates[keyIdx];
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 300_000);

        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(key)}`;
          const apiRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'aistudio-build',
            },
            body: JSON.stringify(requestPayload),
            signal: controller.signal,
          });

          const rawText = await apiRes.text();
          let data: InteractionResponseBody = {};
          try {
            data = rawText ? (JSON.parse(rawText) as InteractionResponseBody) : {};
          } catch {
            data = {};
          }

          if (!apiRes.ok) {
            const errDetail = redactSecrets(
              data.error?.message || rawText.slice(0, 300) || `HTTP ${apiRes.status}`
            );
            const err = new Error(`HTTP ${apiRes.status} ${data.error?.status || ''}: ${errDetail}`.trim());
            lastErr = err;
            if (apiRes.status === 401 || apiRes.status === 403 || apiRes.status === 429) {
              continue;
            }
            throw err;
          }

          let videoPart: VideoContentPart | null = null;
          if (Array.isArray(data.steps)) {
            for (const step of data.steps) {
              if (step?.type === 'model_output' && Array.isArray(step.content)) {
                for (const item of step.content) {
                  if (item?.type === 'video' && (item.data || item.uri)) {
                    videoPart = item;
                  }
                }
              }
            }
          }
          if (!videoPart && Array.isArray(data.outputs)) {
            for (const item of data.outputs) {
              if (item?.type === 'video' && (item.data || item.uri)) {
                videoPart = item;
              }
            }
          }

          if (!videoPart) {
            throw new Error('NO_VIDEO_GENERATED');
          }

          let videoUrl = '';
          const mimeType =
            (typeof videoPart.mime_type === 'string' && videoPart.mime_type.trim()) ||
            (typeof videoPart.mimeType === 'string' && videoPart.mimeType.trim()) ||
            'video/mp4';

          if (typeof videoPart.data === 'string' && videoPart.data.trim()) {
            videoUrl = videoPart.data.startsWith('data:')
              ? videoPart.data.trim()
              : `data:${mimeType};base64,${videoPart.data.replace(/\s+/g, '')}`;
          } else if (typeof videoPart.uri === 'string' && videoPart.uri.trim()) {
            const safeUri = isAllowedGoogleVideoHost(videoPart.uri.trim());
            if (!safeUri) {
              throw new Error('INVALID_VIDEO_URI');
            }
            if (!safeUri.searchParams.has('key')) {
              safeUri.searchParams.set('key', key);
            }
            const dlRes = await fetch(safeUri.toString(), {
              method: 'GET',
              headers: {
                'User-Agent': 'aistudio-build',
                'x-goog-api-key': key,
              },
              signal: controller.signal,
            });
            if (!dlRes.ok) {
              throw new Error(`VIDEO_DOWNLOAD_FAILED_${dlRes.status}`);
            }
            const dlMime = dlRes.headers.get('content-type')?.split(';')[0]?.trim() || mimeType;
            const buf = Buffer.from(await dlRes.arrayBuffer());
            if (buf.length === 0) {
              throw new Error('NO_VIDEO_GENERATED');
            }
            videoUrl = `data:${dlMime.startsWith('video/') ? dlMime : 'video/mp4'};base64,${buf.toString('base64')}`;
          }

          if (!videoUrl) {
            throw new Error('NO_VIDEO_GENERATED');
          }

          res.json({
            videoUrl,
            interactionId: typeof data.id === 'string' ? data.id : undefined,
            model: 'gemini-omni-1.2-flash',
            duration: durationStr,
            durationSeconds: safeDurationSeconds,
            resolution: safeResolution,
            aspectRatio: safeAspectRatio,
          });
          return;
        } catch (err) {
          const isAbort = err instanceof Error && err.name === 'AbortError';
          if (isAbort) {
            lastErr = new Error('VIDEO_TIMEOUT');
            break;
          }
          const sanitized = new Error(redactSecrets(err instanceof Error ? err.message : String(err)));
          lastErr = sanitized;
          if (isAuthOrKeyError(sanitized) || isQuotaOrRateLimitError(sanitized)) {
            continue;
          }
          break;
        } finally {
          clearTimeout(timeoutId);
        }
      }

      if (lastErr instanceof Error) {
        if (lastErr.message === 'NO_VIDEO_GENERATED') {
          res.status(502).json({
            error: 'Gemini Omni 1.2 Flash chưa trả về video cho mô tả này. Anh thử diễn đạt cảnh quay rõ hơn một chút nhé 🎬',
          });
          return;
        }
        if (lastErr.message === 'VIDEO_TIMEOUT') {
          res.status(504).json({
            error: 'Quá thời gian chờ tạo video (5 phút). Anh thử chọn độ phân giải 360p hoặc thời lượng 5s rồi thử lại nhé ⏱️',
          });
          return;
        }
        if (lastErr.message === 'INVALID_VIDEO_URI' || lastErr.message.startsWith('VIDEO_DOWNLOAD_FAILED_')) {
          res.status(502).json({
            error: 'Không tải được dữ liệu video từ máy chủ Google lúc này. Anh thử tạo lại sau giây lát nhé 🎬',
          });
          return;
        }
      }

      throw lastErr || new Error('VIDEO_GENERATION_FAILED');
    } catch (err) {
      const safeErr = new Error(redactSecrets(err instanceof Error ? err.message : String(err)));
      const raw = safeErr.message;
      console.error('[ScholarOS /api/ai/video]', raw.slice(0, 400));

      if (raw === 'GEMINI_NOT_CONFIGURED' || raw === 'NO_AI_KEY_CONFIGURED') {
        res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY có bật thanh toán để dùng Gemini Omni 1.2 Flash. Anh kiểm tra trong Settings > Secrets nhé 💛',
        });
        return;
      }
      if (raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Khóa Gemini API chưa hợp lệ hoặc chưa bật quyền gọi Gemini Omni 1.2 Flash (model cần khóa trả phí). Anh kiểm tra lại Settings > Secrets nhé.',
        });
        return;
      }
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Hệ thống tạo video đang quá tải lượt gọi hoặc vượt hạn mức khóa hiện tại ☕ Anh đợi một chút rồi thử lại nhé.',
        });
        return;
      }
      if (raw.includes('404') || raw.includes('NOT_FOUND')) {
        res.status(404).json({
          error: 'Model gemini-omni-1.2-flash hiện chưa khả dụng trên khóa này. Anh kiểm tra lại cấu hình khóa trong Settings > Secrets nhé 💛',
        });
        return;
      }
      if (raw.includes('400') || raw.includes('INVALID_ARGUMENT')) {
        res.status(400).json({
          error: 'Mô tả hoặc tham số tạo video chưa được hệ thống chấp nhận. Anh thử viết lại mô tả ngắn gọn, trong sáng hơn nhé 🎬',
        });
        return;
      }
      res.status(500).json({
        error: 'Em chưa tạo được video lúc này do kết nối đến Gemini Omni 1.2 Flash bị gián đoạn. Anh thử lại sau vài giây nhé 💛',
      });
    }
  });

  // 0.7 AI Music Generation (Google Lyria 4 / Lyria 3.5 fallback / Lyria 3 Clip via Interactions REST API)
  app.post('/api/ai/music', async (req: Request, res: Response) => {
    const keyCandidates: string[] = [];
    const pushUniqueKey = (raw: string | undefined) => {
      const trimmed = (raw || '').trim();
      if (trimmed && !keyCandidates.includes(trimmed)) {
        keyCandidates.push(trimmed);
      }
    };

    const redactSecrets = (msg: string): string => {
      let cleaned = msg;
      for (const k of keyCandidates) {
        if (k && k.length >= 8) {
          cleaned = cleaned.split(k).join('[REDACTED]');
        }
      }
      cleaned = cleaned.replace(/([?&]key=)[^&\s"'<>]+/gi, '$1[REDACTED]');
      cleaned = cleaned.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
      return cleaned;
    };

    const isAllowedGoogleVideoHost = (rawUrl: string): URL | null => {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:') return null;
        const host = parsed.hostname.toLowerCase();
        if (
          host === 'generativelanguage.googleapis.com' ||
          host === 'storage.googleapis.com' ||
          host.endsWith('.googleapis.com')
        ) {
          return parsed;
        }
        return null;
      } catch {
        return null;
      }
    };

    try {
      const {
        prompt,
        mode,
        instrumentalOnly,
        title,
        customApiKey,
      } = (req.body || {}) as {
        prompt?: string;
        mode?: 'full' | 'clip';
        instrumentalOnly?: boolean;
        title?: string;
        customApiKey?: string;
      };

      const cleanPrompt = (prompt || '').trim();
      if (!cleanPrompt) {
        res.status(400).json({
          error: 'Anh hãy nhập mô tả phong cách hoặc không khí bản nhạc muốn sáng tác nhé 🎵',
        });
        return;
      }

      const safeMode: 'full' | 'clip' = mode === 'clip' ? 'clip' : 'full';
      const musicModelCandidates =
        safeMode === 'clip' ? ['lyria-3-clip-preview'] : ['lyria-4', 'lyria-3.5'];
      const isInstrumental = instrumentalOnly !== false;
      const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 120) : '';

      const promptSegments: string[] = [cleanPrompt.slice(0, 1500)];
      if (cleanTitle) {
        promptSegments.push(`Track title/mood cue: "${cleanTitle}"`);
      }
      if (isInstrumental) {
        promptSegments.push(
          'Strictly instrumental study music, no vocals, no singing, warm balanced mix suitable for deep focus'
        );
      }
      const finalPrompt = promptSegments.join('. ');

      // Collect API key candidates: body customApiKey / request headers -> fallback process.env.GEMINI_API_KEY
      pushUniqueKey(customApiKey);
      pushUniqueKey(req.header('x-gemini-api-key'));
      pushUniqueKey(req.header('x-custom-api-key'));
      for (const k of parseKeyList(req.header('x-gemini-api-keys'))) {
        pushUniqueKey(k);
      }
      for (const k of getGeminiApiKeys(req)) {
        pushUniqueKey(k);
      }

      if (keyCandidates.length === 0) {
        throw new Error('GEMINI_NOT_CONFIGURED');
      }

      interface MusicContentBlock {
        type?: string;
        data?: string;
        uri?: string;
        mime_type?: string;
        mimeType?: string;
        text?: string;
      }

      interface MusicInteractionStep {
        type?: string;
        content?: MusicContentBlock[];
      }

      interface MusicInteractionResponse {
        id?: string;
        status?: string;
        steps?: MusicInteractionStep[];
        outputs?: MusicContentBlock[];
        output_audio?: {
          data?: string;
          uri?: string;
          mime_type?: string;
          mimeType?: string;
        } | string;
        output_text?: string;
        error?: { message?: string; code?: number; status?: string };
      }

      let lastErr: unknown = null;

      for (const modelId of musicModelCandidates) {
        let shouldFallbackModel = false;
        for (const key of keyCandidates) {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 300_000);
          try {
            const response = await fetch(
              'https://generativelanguage.googleapis.com/v1beta/interactions',
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Api-Revision': '2026-05-20',
                  'x-goog-api-key': key,
                  'User-Agent': 'aistudio-build',
                },
                body: JSON.stringify({
                  model: modelId,
                  input: finalPrompt,
                  response_format: { type: 'audio' },
                }),
                signal: controller.signal,
              }
            );

            const rawText = await response.text();
            let data: MusicInteractionResponse = {};
            try {
              data = rawText ? (JSON.parse(rawText) as MusicInteractionResponse) : {};
            } catch {
              data = {};
            }

            if (!response.ok) {
              const detail =
                data?.error?.message ||
                rawText.slice(0, 400) ||
                `HTTP ${response.status}`;
              const err = new Error(`HTTP_${response.status}: ${detail}`);
              const isModelUnavailable =
                response.status === 404 ||
                /not found|not supported|unknown model|invalid model|model.*unavailable/i.test(detail);
              if (isModelUnavailable && musicModelCandidates.length > 1) {
                lastErr = new Error(redactSecrets(err.message));
                shouldFallbackModel = true;
                break;
              }
              if (
                response.status === 401 ||
                response.status === 403 ||
                response.status === 429 ||
                isAuthOrKeyError(err) ||
                isQuotaOrRateLimitError(err)
              ) {
                lastErr = new Error(redactSecrets(err.message));
                continue;
              }
              throw err;
            }

            let audioBlock: MusicContentBlock | null = null;
            const textNotes: string[] = [];

            if (Array.isArray(data.steps)) {
              for (const step of data.steps) {
                if (step?.type === 'model_output' && Array.isArray(step.content)) {
                  for (const block of step.content) {
                    if (block?.type === 'audio' && (block.data || block.uri)) {
                      audioBlock = block;
                    } else if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
                      textNotes.push(block.text.trim());
                    }
                  }
                }
              }
            }

            if (!audioBlock && Array.isArray(data.outputs)) {
              for (const block of data.outputs) {
                if (block?.type === 'audio' && (block.data || block.uri)) {
                  audioBlock = block;
                } else if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
                  textNotes.push(block.text.trim());
                }
              }
            }

            if (!audioBlock && data.output_audio) {
              if (typeof data.output_audio === 'string' && data.output_audio.trim()) {
                audioBlock = {
                  type: 'audio',
                  data: data.output_audio.trim(),
                  mime_type: 'audio/mpeg',
                };
              } else if (
                typeof data.output_audio === 'object' &&
                (data.output_audio.data || data.output_audio.uri)
              ) {
                audioBlock = {
                  type: 'audio',
                  data: data.output_audio.data,
                  uri: data.output_audio.uri,
                  mime_type: data.output_audio.mime_type || data.output_audio.mimeType || 'audio/mpeg',
                };
              }
            }

            if (textNotes.length === 0 && typeof data.output_text === 'string' && data.output_text.trim()) {
              textNotes.push(data.output_text.trim());
            }

            if (!audioBlock) {
              throw new Error('NO_AUDIO_GENERATED');
            }

            let mimeType =
              (typeof audioBlock.mime_type === 'string' && audioBlock.mime_type.trim()) ||
              (typeof audioBlock.mimeType === 'string' && audioBlock.mimeType.trim()) ||
              'audio/mpeg';
            let audioBase64 = '';

            if (typeof audioBlock.data === 'string' && audioBlock.data.trim()) {
              const trimmedData = audioBlock.data.trim();
              const dataUrlMatch = trimmedData.match(/^data:([^;]+);base64,(.+)$/i);
              if (dataUrlMatch) {
                mimeType = dataUrlMatch[1].trim() || mimeType;
                audioBase64 = dataUrlMatch[2].replace(/\s+/g, '');
              } else {
                audioBase64 = trimmedData.replace(/\s+/g, '');
              }
            } else if (typeof audioBlock.uri === 'string' && audioBlock.uri.trim()) {
              const safeUri = isAllowedGoogleVideoHost(audioBlock.uri.trim());
              if (!safeUri) {
                throw new Error('INVALID_AUDIO_URI');
              }
              if (!safeUri.searchParams.has('key')) {
                safeUri.searchParams.set('key', key);
              }
              const dlRes = await fetch(safeUri.toString(), {
                method: 'GET',
                headers: {
                  'User-Agent': 'aistudio-build',
                  'x-goog-api-key': key,
                },
                signal: controller.signal,
              });
              if (!dlRes.ok) {
                throw new Error(`AUDIO_DOWNLOAD_FAILED_${dlRes.status}`);
              }
              const dlMime = dlRes.headers.get('content-type')?.split(';')[0]?.trim();
              if (dlMime && dlMime.startsWith('audio/')) {
                mimeType = dlMime;
              }
              const buf = Buffer.from(await dlRes.arrayBuffer());
              if (buf.length === 0) {
                throw new Error('NO_AUDIO_GENERATED');
              }
              audioBase64 = buf.toString('base64');
            }

            if (!audioBase64) {
              throw new Error('NO_AUDIO_GENERATED');
            }

            res.json({
              audioBase64,
              mimeType,
              model: modelId,
              mode: safeMode,
              description: textNotes.join('\n\n').trim(),
              interactionId: typeof data.id === 'string' ? data.id : undefined,
            });
            return;
          } catch (err) {
            const isAbort = err instanceof Error && err.name === 'AbortError';
            if (isAbort) {
              lastErr = new Error('MUSIC_TIMEOUT');
              break;
            }
            const sanitized = new Error(redactSecrets(err instanceof Error ? err.message : String(err)));
            lastErr = sanitized;
            if (isAuthOrKeyError(sanitized) || isQuotaOrRateLimitError(sanitized)) {
              continue;
            }
            break;
          } finally {
            clearTimeout(timeoutId);
          }
        }
        if (shouldFallbackModel) {
          continue;
        }
        if (
          modelId === 'lyria-4' &&
          musicModelCandidates.length > 1 &&
          lastErr instanceof Error &&
          lastErr.message !== 'MUSIC_TIMEOUT'
        ) {
          continue;
        }
        break;
      }

      if (lastErr instanceof Error) {
        if (lastErr.message === 'NO_AUDIO_GENERATED') {
          res.status(502).json({
            error: 'Google Lyria chưa trả về dữ liệu âm thanh cho mô tả này. Anh thử diễn đạt thể loại nhạc rõ hơn một chút nhé 🎵',
          });
          return;
        }
        if (lastErr.message === 'MUSIC_TIMEOUT') {
          res.status(504).json({
            error: 'Quá thời gian chờ sáng tác nhạc (4 phút). Anh thử chọn bản ngắn 30 giây (Lyria 3 Clip) hoặc thử lại sau giây lát nhé ⏱️',
          });
          return;
        }
        if (lastErr.message === 'INVALID_AUDIO_URI' || lastErr.message.startsWith('AUDIO_DOWNLOAD_FAILED_')) {
          res.status(502).json({
            error: 'Không tải được tệp nhạc MP3 từ máy chủ Google lúc này. Anh thử tạo lại sau giây lát nhé 🎵',
          });
          return;
        }
      }

      throw lastErr || new Error('MUSIC_GENERATION_FAILED');
    } catch (err) {
      const safeErr = new Error(redactSecrets(err instanceof Error ? err.message : String(err)));
      const raw = safeErr.message;
      console.error('[ScholarOS /api/ai/music]', raw.slice(0, 400));

      if (raw === 'GEMINI_NOT_CONFIGURED' || raw === 'NO_AI_KEY_CONFIGURED') {
        res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY để sử dụng Google Lyria 4. Anh kiểm tra trong Settings > Secrets nhé 💛',
        });
        return;
      }
      if (raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Khóa Gemini API chưa hợp lệ hoặc chưa bật thanh toán/quyền gọi Google Lyria 4. Anh kiểm tra lại Settings > Secrets nhé.',
        });
        return;
      }
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Hệ thống sáng tác nhạc Lyria đang bận hoặc vượt hạn mức lượt gọi hiện tại ☕ Anh đợi một chút rồi thử lại nhé.',
        });
        return;
      }
      if (raw.includes('404') || raw.includes('NOT_FOUND')) {
        res.status(404).json({
          error: 'Model Lyria hiện chưa khả dụng trên khóa API này. Anh kiểm tra lại cấu hình khóa trong Settings > Secrets nhé 💛',
        });
        return;
      }
      if (raw.includes('400') || raw.includes('INVALID_ARGUMENT')) {
        res.status(400).json({
          error: 'Mô tả sáng tác nhạc chưa được Lyria chấp nhận (có thể chứa tên nghệ sĩ có bản quyền). Anh thử mô tả theo nhạc cụ & không khí nhé 🎵',
        });
        return;
      }
      res.status(500).json({
        error: 'Em chưa sáng tác được nhạc lúc này do kết nối đến Google Lyria 4 bị gián đoạn. Anh thử lại sau vài giây nhé 💛',
      });
    }
  });

  // 1. AI Inbox: text / YouTube URL or transcript / PDF / Image -> summary | flashcards | quiz
  app.post('/api/ai/inbox', async (req: Request, res: Response) => {
    try {
      const {
        mode,
        text,
        youtubeUrl,
        fileBase64,
        fileMimeType,
        fileName,
        domain,
        userName,
        companionName,
        model,
      } = (req.body || {}) as {
        mode?: 'summary' | 'flashcards' | 'quiz';
        text?: string;
        youtubeUrl?: string;
        fileBase64?: string;
        fileMimeType?: string;
        fileName?: string;
        domain?: string;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      if (!mode || !['summary', 'flashcards', 'quiz'].includes(mode)) {
        res.status(400).json({ error: 'Chế độ xử lý không hợp lệ.' });
        return;
      }

      const cleanText = typeof text === 'string' ? text.trim().slice(0, 40000) : '';
      const cleanYoutube = typeof youtubeUrl === 'string' ? youtubeUrl.trim().slice(0, 500) : '';
      const hasFile = typeof fileBase64 === 'string' && fileBase64.length > 0 && typeof fileMimeType === 'string';

      if (!cleanText && !cleanYoutube && !hasFile) {
        res.status(400).json({
          error: 'Anh dán đoạn văn bản, liên kết/transcript YouTube hoặc tải tệp PDF/ảnh lên để em xử lý giúp nhé ☕',
        });
        return;
      }

      if (hasFile && !ALLOWED_MIME_TYPES.has(fileMimeType)) {
        res.status(400).json({
          error: 'Định dạng tệp chưa hỗ trợ. Anh chọn PDF, PNG, JPG, WEBP, TXT hoặc MD giúp em nhé.',
        });
        return;
      }

      const persona = buildPersonaDirective(userName, companionName);
      const attachments: InlineAttachment[] = [];
      let decodedTextFile = '';

      if (hasFile && fileBase64 && fileMimeType) {
        if (fileMimeType === 'text/plain' || fileMimeType === 'text/markdown') {
          const decoded = Buffer.from(fileBase64, 'base64').toString('utf8').slice(0, 40000);
          decodedTextFile = `Nội dung tệp (${fileName || 'tài liệu'}):\n${decoded}`;
        } else {
          attachments.push({
            mimeType: fileMimeType,
            data: fileBase64,
            fileName,
          });
        }
      }

      const contextLines: string[] = [];
      if (decodedTextFile) contextLines.push(decodedTextFile);
      if (domain) contextLines.push(`Lĩnh vực học tập: ${domain}`);
      if (cleanYoutube) contextLines.push(`Liên kết YouTube tham khảo: ${cleanYoutube}`);
      if (cleanText) contextLines.push(`Nội dung đầu vào:\n${cleanText}`);

      if (mode === 'summary') {
        const result = await executeAI({
          req,
          requestedModel: model,
          systemInstruction: `${persona} Chuyên soạn ghi chú tri thức súc tích, chính xác tuyệt đối về chuyên môn.`,
          promptText: `${contextLines.join('\n\n')}\n\nHãy giúp anh tạo một bản ghi chú tóm tắt có cấu trúc Markdown chặt chẽ, rõ ràng và dễ ôn lại:\n- Tiêu đề ngắn gọn (H1)\n- Một dòng lời nhắn nhỏ dịu dàng từ em (blockquote)\n- ## Ý cốt lõi (3-5 gạch đầu dòng sắc nét)\n- ## Kiến thức chi tiết (có bảng so sánh hoặc khối code javascript/html/sql nếu thuộc lĩnh vực lập trình)\n- ## Tự kiểm tra cùng em (dạng checkbox - [ ] ...)\nTrả về JSON theo schema quy định.`,
          attachments,
          geminiResponseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Tiêu đề ngắn gọn của ghi chú' },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 đến 4 thẻ từ khóa ngắn không dấu #',
              },
              markdown: { type: Type.STRING, description: 'Nội dung tóm tắt Markdown hoàn chỉnh' },
            },
            required: ['title', 'tags', 'markdown'],
          },
          jsonShapeHint: '{ "title": "string", "tags": ["string"], "markdown": "string" }',
        });

        const parsed = safeJsonParse(result.text, {
          title: 'Bản tóm tắt em soạn cho anh',
          tags: ['tổng-hợp'],
          markdown: result.text || '',
        });
        res.json({
          mode: 'summary',
          data: parsed,
          usedModel: result.usedModel,
          fallbackUsed: result.fallbackUsed,
          fallbackReason: result.fallbackReason,
          fallbackNotice: result.fallbackNotice,
        });
        return;
      }

      if (mode === 'flashcards') {
        const result = await executeAI({
          req,
          requestedModel: model,
          systemInstruction: `${persona} Thiết kế thẻ Active Recall sắc bén, chính xác 100%, giữ nguyên thuật ngữ tiếng Anh chuyên ngành hoặc ngoại ngữ khi phù hợp.`,
          promptText: `${contextLines.join('\n\n')}\n\nHãy trích xuất 5 đến 8 thẻ ghi nhớ (Flashcard) chất lượng cao giúp anh ôn theo thuật toán SM-2 (mỗi thẻ hỏi 1 khái niệm nguyên tử, rõ ràng, có ví dụ thực tế). Trả về JSON gồm tên bộ thẻ gợi ý và danh sách thẻ.`,
          attachments,
          geminiResponseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedDeckTitle: { type: Type.STRING },
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    example: { type: Type.STRING },
                  },
                  required: ['front', 'back', 'example'],
                },
              },
            },
            required: ['suggestedDeckTitle', 'cards'],
          },
          jsonShapeHint:
            '{ "suggestedDeckTitle": "string", "cards": [{ "front": "string", "back": "string", "example": "string" }] }',
        });

        const parsed = safeJsonParse(result.text, {
          suggestedDeckTitle: 'Bộ thẻ mới em soạn cho anh',
          cards: [],
        });
        res.json({
          mode: 'flashcards',
          data: parsed,
          usedModel: result.usedModel,
          fallbackUsed: result.fallbackUsed,
          fallbackReason: result.fallbackReason,
          fallbackNotice: result.fallbackNotice,
        });
        return;
      }

      // mode === 'quiz'
      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Ra đề trắc nghiệm sâu sắc với phương án nhiễu hợp lý, phần giải thích vừa ấm áp (anh - em) vừa chuẩn xác tuyệt đối.`,
        promptText: `${contextLines.join('\n\n')}\n\nHãy biên soạn 5 câu hỏi trắc nghiệm 4 lựa chọn (A, B, C, D) bám sát nội dung trên để anh kiểm tra hiểu sâu. Mỗi câu có 1 đáp án đúng (correctIndex từ 0 đến 3) và lời giải thích ấm áp, rõ ràng từ em.`,
        attachments,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'questions'],
        },
        jsonShapeHint:
          '{ "title": "string", "questions": [{ "question": "string", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "string" }] }',
      });

      const parsed = safeJsonParse(result.text, {
        title: 'Bài Quiz em soạn cho anh',
        questions: [],
      });
      res.json({
        mode: 'quiz',
        data: parsed,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/inbox');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Knowledge Workspace, Split Reader & Tutor Chat (/api/ai/tutor, /api/ai/chat, /api/ai/chat-stream)
  interface PreparedTutorChatRequest {
    model?: unknown;
    systemInstruction: string;
    promptText: string;
    routingText: string;
    attachments: InlineAttachment[];
    hasPastedImages: boolean;
    tutorMode?: TutorMode;
    enableWebSearch: boolean;
  }

  function prepareTutorChatRequest(
    req: Request
  ): { ok: true; data: PreparedTutorChatRequest } | { ok: false; status: number; error: string } {
    const {
      noteTitle,
      noteContent,
      context,
      action,
      message,
      prompt: rawPromptField,
      history,
      messages,
      attachments,
      pastedImages,
      longTermMemory,
      userName,
      companionName,
      model,
      hintMode,
      tutorMode,
      enableWebSearch,
    } = (req.body || {}) as {
      noteTitle?: string;
      noteContent?: string;
      context?: string;
      action?: 'feynman' | 'socratic' | 'key_points' | 'chat';
      message?: string;
      prompt?: string;
      history?: Array<{ role?: 'user' | 'assistant'; content?: string }>;
      messages?: Array<{ role?: 'user' | 'assistant'; content?: string }>;
      attachments?: Array<{ mimeType?: string; data?: string; fileName?: string; textContent?: string }>;
      pastedImages?: unknown;
      longTermMemory?: string[];
      userName?: string;
      companionName?: string;
      model?: string;
      hintMode?: boolean;
      tutorMode?: TutorMode;
      enableWebSearch?: boolean;
    };

    const persona = buildPersonaDirective(userName, companionName);
    const safeTitle = String(noteTitle || 'Ghi chú chưa đặt tên').slice(0, 300);
    const safeContent = String(noteContent || context || '').slice(0, 30000);
    const normalizedTutorMode = normalizeTutorMode(tutorMode);

    const safeMemories = Array.isArray(longTermMemory)
      ? longTermMemory
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 20)
          .map((item) => `- ${item.trim().slice(0, 280)}`)
      : [];
    const memoryDirective =
      safeMemories.length > 0
        ? `\n\nTrí nhớ dài hạn về anh (luôn ghi nhớ và cá nhân hóa lời giải thích phù hợp với các điểm sau):\n${safeMemories.join('\n')}`
        : '';

    const hintModeDirective = hintMode
      ? `\n\nCHẾ ĐỘ GỢI MỞ TỪNG BƯỚC (STEP-BY-STEP HINT MODE — ĐANG BẬT 🧩):
- TUYỆT ĐỐI KHÔNG đưa ra đáp án cuối cùng hay toàn bộ đoạn code giải hoàn chỉnh ngay lập tức (trừ khi anh chủ động yêu cầu rõ "cho anh xem đáp án đầy đủ").
- Nếu đây là câu hỏi / bài tập mới: hãy ghi nhận ngắn gọn, chỉ đưa ra **Gợi ý #1** (một manh mối định hướng hoặc bước tư duy đầu tiên thật rõ ràng), sau đó dừng lại và mời anh tự thử hoặc chia sẻ suy nghĩ của anh trước.
- Nếu trong lịch sử trò chuyện anh vừa trả lời thử hoặc xin gợi ý tiếp: hãy khen điểm anh làm đúng, nhẹ nhàng sửa chỗ nhầm (nếu có), rồi chỉ mở khóa đúng **1 bước gợi ý kế tiếp** (Gợi ý #2, Gợi ý #3...) để anh tự đi tới lời giải cuối cùng.
- Giữ mỗi lần gợi ý ngắn gọn, sắc nét, ấm áp và khích lệ tinh thần tự học của anh.`
      : '';

    const tutorModeDirective = buildTutorModeDirective(normalizedTutorMode);
    const webSearchDirective = enableWebSearch
      ? '\n\nTRA CỨU GOOGLE TRỰC TUYẾN ĐANG BẬT: Ưu tiên dùng thông tin cập nhật, chính xác và đã đối chiếu từ kết quả tìm kiếm Google khi trả lời.'
      : '';

    const safeAttachments: InlineAttachment[] = [];
    let textFileSupplement = '';
    if (Array.isArray(attachments)) {
      for (const att of attachments.slice(0, 3)) {
        if (!att) continue;
        if (typeof att.textContent === 'string' && att.textContent.trim().length > 0) {
          textFileSupplement += `\n\nNội dung tệp đính kèm (${att.fileName || 'code/text'}):\n\`\`\`\n${att.textContent.slice(0, 24000)}\n\`\`\``;
          continue;
        }
        if (typeof att.mimeType !== 'string' || typeof att.data !== 'string' || !att.data.trim()) {
          continue;
        }
        const normalizedMime = normalizeInlineImageMimeType(att.mimeType);
        if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
          return {
            ok: false,
            status: 400,
            error:
              'Định dạng tệp đính kèm chưa hỗ trợ. Anh dùng ảnh PNG/JPG/WEBP, PDF hoặc mã nguồn TXT/MD/CPP/PY/JS/TS giúp em nhé.',
          };
        }
        if (normalizedMime === 'text/plain' || normalizedMime === 'text/markdown') {
          const decoded = Buffer.from(att.data, 'base64').toString('utf8').slice(0, 24000);
          textFileSupplement += `\n\nNội dung tệp đính kèm (${att.fileName || 'tài liệu'}):\n${decoded}`;
        } else {
          safeAttachments.push({
            mimeType: normalizedMime,
            data: att.data.replace(/\s+/g, ''),
            fileName: att.fileName,
          });
        }
      }
    }

    const parsedPastedImages = parsePastedImages(pastedImages);
    const allAttachments: InlineAttachment[] = [...safeAttachments, ...parsedPastedImages];
    const hasPastedImages = parsedPastedImages.length > 0;

    let prompt = '';
    if (action === 'feynman') {
      prompt =
        'Em giải thích giúp anh toàn bộ nội dung này theo kỹ thuật Feynman nhé: dùng ngôn ngữ đời thường thật dễ hiểu, ví von gần gũi, chỉ ra chỗ dễ hiểu nhầm và chốt bằng một hình ảnh ẩn dụ dễ nhớ.';
    } else if (action === 'socratic') {
      prompt =
        'Em hỏi đáp kiểu Socratic giúp anh kiểm tra hiểu bài nhé: đặt ra 3 câu hỏi đào sâu từ nền tảng tới tình huống thực tế. Đừng vội đưa đáp án ngay, gợi mở nhẹ nhàng để anh tự trả lời trước.';
    } else if (action === 'key_points') {
      prompt =
        'Em chắt lọc giúp anh đúng 3 ý cốt lõi quan trọng nhất nhé. Với mỗi ý, nêu rõ bản chất và cách áp dụng thực tế thật gọn gàng.';
    } else {
      prompt = String(message ?? rawPromptField ?? '').trim().slice(0, 6000);
      if (!prompt && allAttachments.length === 0 && !textFileSupplement) {
        return {
          ok: false,
          status: 400,
          error: 'Anh nhập câu hỏi hoặc đính kèm ảnh/tài liệu bài tập để em trả lời nhé.',
        };
      }
      if (!prompt) {
        prompt = hasPastedImages
          ? 'Em đọc giúp anh ảnh chụp màn hình đề bài / lỗi code đính kèm này và giải thích chi tiết từng bước nhé.'
          : 'Em xem giúp anh hình ảnh / tài liệu đính kèm này và giải thích chi tiết nhé.';
      }
    }

    const rawHistory = Array.isArray(history)
      ? history
      : Array.isArray(messages)
        ? messages
        : [];
    const recentHistory = rawHistory.slice(-8);
    const historyText =
      recentHistory.length > 0
        ? `\nLịch sử trò chuyện gần đây:\n${recentHistory
            .map((h) => `${h?.role === 'user' ? 'Anh' : 'Em'}: ${String(h?.content || '').slice(0, 1500)}`)
            .join('\n')}\n`
        : '';

    const systemInstruction = `${persona} Trình bày bằng Markdown gọn gàng (in đậm ý chính, danh sách ngắn, công thức toán bằng LaTeX $...$ hoặc $$...$$ khi có toán học, khối code nếu cần), đi thẳng vào trọng tâm nhưng luôn ấm áp, tinh tế.${tutorModeDirective}${memoryDirective}${hintModeDirective}${webSearchDirective}`;

    const promptText = `Ngữ cảnh / Tài liệu đang mở:\nTiêu đề: ${safeTitle}\nNội dung:\n${(safeContent || '(Không có tài liệu đính kèm)') + textFileSupplement}\n${historyText}\nYêu cầu của anh:\n${prompt}`;

    return {
      ok: true,
      data: {
        model,
        systemInstruction,
        promptText,
        routingText: prompt,
        attachments: allAttachments,
        hasPastedImages: hasPastedImages || safeAttachments.some((a) => a.mimeType.startsWith('image/')),
        tutorMode: normalizedTutorMode,
        enableWebSearch: Boolean(enableWebSearch),
      },
    };
  }

  async function handleTutorChatNonStream(req: Request, res: Response, routeLabel: string) {
    try {
      const prepared = prepareTutorChatRequest(req);
      if (!prepared.ok) {
        res.status(prepared.status).json({ error: prepared.error });
        return;
      }

      const result = await executeAI({
        req,
        requestedModel: prepared.data.model,
        systemInstruction: prepared.data.systemInstruction,
        promptText: prepared.data.promptText,
        routingText: prepared.data.routingText,
        hasPastedImages: prepared.data.hasPastedImages,
        tutorMode: prepared.data.tutorMode,
        enableWebSearch: prepared.data.enableWebSearch,
        attachments: prepared.data.attachments,
      });

      const finalReply =
        result.text || 'Em chưa nhận được phản hồi từ hệ thống, anh thử hỏi lại em nhé 💛';

      res.json({
        reply: finalReply,
        text: finalReply,
        usedModel: result.usedModel,
        resolvedModel: result.resolvedModel,
        routingReason: result.routingReason,
        sources: result.sources || [],
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, routeLabel);
      res.status(formatted.status).json({ error: formatted.message });
    }
  }

  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    await handleTutorChatNonStream(req, res, '/api/ai/tutor');
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    await handleTutorChatNonStream(req, res, '/api/ai/chat');
  });

  app.post('/api/ai/chat-stream', async (req: Request, res: Response) => {
    if (!decodeBase64Utf8Envelope(req)) {
      res.status(400).json({ error: 'Dữ liệu gửi lên chưa đúng định dạng mã hóa.' });
      return;
    }

    const prepared = prepareTutorChatRequest(req);
    if (!prepared.ok) {
      res.status(prepared.status).json({ error: prepared.error });
      return;
    }

    let clientClosed = false;
    req.on('aborted', () => {
      clientClosed = true;
    });
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const ensureStreamHeaders = () => {
      if (res.headersSent) return;
      res.status(200);
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.socket?.setNoDelay?.(true);
      res.flushHeaders?.();
    };

    const writeEvent = (payload: Record<string, unknown>) => {
      if (clientClosed || res.writableEnded) return;
      ensureStreamHeaders();
      res.write(`${JSON.stringify(payload)}\n`);
    };

    try {
      await executeAIStream({
        req,
        requestedModel: prepared.data.model,
        systemInstruction: prepared.data.systemInstruction,
        promptText: prepared.data.promptText,
        routingText: prepared.data.routingText,
        hasPastedImages: prepared.data.hasPastedImages,
        tutorMode: prepared.data.tutorMode,
        enableWebSearch: prepared.data.enableWebSearch,
        attachments: prepared.data.attachments,
        shouldAbort: () => clientClosed,
        onMeta: (meta) => {
          writeEvent({
            type: 'meta',
            resolvedModel: meta.resolvedModel,
            usedModel: meta.usedModel,
            routingReason: meta.routingReason,
            fallbackUsed: meta.fallbackUsed,
            fallbackReason: meta.fallbackReason,
            fallbackNotice: meta.fallbackNotice,
          });
        },
        onChunk: (text) => {
          writeEvent({ type: 'chunk', text });
        },
        onSources: (sources) => {
          writeEvent({ type: 'sources', sources });
        },
        onDone: (result) => {
          const finalText =
            result.text || 'Em chưa nhận được phản hồi từ hệ thống, anh thử hỏi lại em nhé 💛';
          writeEvent({
            type: 'done',
            text: finalText,
            reply: finalText,
            resolvedModel: result.resolvedModel,
            usedModel: result.usedModel,
            routingReason: result.routingReason,
            sources: result.sources,
            fallbackUsed: result.fallbackUsed,
            fallbackReason: result.fallbackReason,
            fallbackNotice: result.fallbackNotice,
          });
        },
      });

      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/chat-stream');
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else if (!res.writableEnded) {
        writeEvent({ type: 'error', error: formatted.message });
        res.end();
      }
    }
  });

  // 2b. Lecture Voice Transcriber -> 1-click Structured Markdown Note + SM-2 Flashcards
  app.post('/api/ai/lecture-summarize', async (req: Request, res: Response) => {
    try {
      const { transcript, lectureTitle, domain, language, userName, companionName, model } = (req.body || {}) as {
        transcript?: string;
        lectureTitle?: string;
        domain?: string;
        language?: string;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const cleanTranscript = String(transcript || '').trim().slice(0, 40000);
      if (cleanTranscript.length < 15) {
        res.status(400).json({
          error: 'Lời bài giảng còn quá ngắn. Anh thu âm thêm hoặc dán đoạn bài giảng dài hơn chút để em tóm tắt nhé.',
        });
        return;
      }

      const persona = buildPersonaDirective(userName, companionName);
      const safeDomain = String(domain || 'Học tập tổng hợp').slice(0, 80);
      const safeTitleHint = String(lectureTitle || '').trim().slice(0, 160);
      const safeLang = language === 'en-US' ? 'Tiếng Anh (giải thích & tóm tắt bằng tiếng Việt, giữ nguyên thuật ngữ tiếng Anh)' : 'Tiếng Việt';

      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Em là thư ký học thuật xuất sắc chuyên biến bản ghi lời bài giảng (có thể thiếu dấu câu hoặc lỗi nhận dạng giọng nói nhẹ) thành Ghi chú Markdown sạch đẹp (có công thức LaTeX $...$ / $$...$$ nếu là Toán/Tin) và bộ Flashcards Active Recall sắc bén theo chuẩn SM-2.`,
        promptText: `Thông tin bài giảng:
- Lĩnh vực: ${safeDomain}
- Tiêu đề gợi ý: ${safeTitleHint || '(Tự đặt tiêu đề súc tích theo nội dung)'}
- Ngôn ngữ bài giảng: ${safeLang}

Bản ghi lời bài giảng thô:
"""
${cleanTranscript}
"""

Hãy làm ĐỒNG THỜI 2 việc và trả về JSON chuẩn:
1. Soạn một bản Ghi chú học tập Markdown có cấu trúc rõ ràng:
   - Mục tiêu & Tóm tắt nhanh (2–3 câu)
   - Các ý cốt lõi & Kiến thức quan trọng (dùng tiêu đề ##, gạch đầu dòng, công thức LaTeX hoặc khối code nếu bài giảng có nhắc)
   - Lưu ý dễ nhầm & Checklist tự ôn (- [ ] ...)
2. Trích xuất 5 đến 8 Flashcards Active Recall sắc bén (mỗi thẻ hỏi 1 khái niệm nguyên tử rõ ràng, có mặt trước, mặt sau và ví dụ ngắn gọn).`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Tiêu đề ngắn gọn, súc tích cho ghi chú bài giảng' },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 đến 4 thẻ từ khóa ngắn không dấu #',
            },
            markdown: { type: Type.STRING, description: 'Nội dung ghi chú Markdown hoàn chỉnh' },
            suggestedDeckTitle: { type: Type.STRING, description: 'Tên bộ thẻ Flashcard gợi ý' },
            cards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                  example: { type: Type.STRING },
                },
                required: ['front', 'back', 'example'],
              },
            },
          },
          required: ['title', 'tags', 'markdown', 'suggestedDeckTitle', 'cards'],
        },
        jsonShapeHint:
          '{ "title": "string", "tags": ["string"], "markdown": "string", "suggestedDeckTitle": "string", "cards": [{ "front": "string", "back": "string", "example": "string" }] }',
      });

      const parsed = safeJsonParse(result.text, {
        title: safeTitleHint || 'Ghi chú bài giảng em soạn cho anh',
        tags: ['bài-giảng', 'chép-lời'],
        markdown: result.text || cleanTranscript,
        suggestedDeckTitle: safeTitleHint ? `Flashcards · ${safeTitleHint}` : 'Flashcards Bài giảng',
        cards: [] as Array<{ front: string; back: string; example: string }>,
      });

      res.json({
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : safeTitleHint || 'Ghi chú bài giảng',
        tags: Array.isArray(parsed.tags) ? parsed.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 6) : ['bài-giảng'],
        markdown: typeof parsed.markdown === 'string' && parsed.markdown.trim() ? parsed.markdown : cleanTranscript,
        suggestedDeckTitle:
          typeof parsed.suggestedDeckTitle === 'string' && parsed.suggestedDeckTitle.trim()
            ? parsed.suggestedDeckTitle.trim()
            : `Flashcards · ${parsed.title || 'Bài giảng'}`,
        cards: Array.isArray(parsed.cards)
          ? parsed.cards
              .filter((c) => c && typeof c.front === 'string' && typeof c.back === 'string')
              .slice(0, 10)
              .map((c) => ({
                front: String(c.front || '').trim(),
                back: String(c.back || '').trim(),
                example: String(c.example || '').trim(),
              }))
          : [],
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/lecture-summarize');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2c. Weekly AI Report & Milestones: synthesize real local study metrics into a warm Vietnamese weekly report
  app.post('/api/ai/weekly-report', async (req: Request, res: Response) => {
    try {
      const {
        weeklyMinutes = 0,
        dailyTargetMinutes = 45,
        streak = 0,
        activeDaysLast7 = 0,
        quizAvgScore = null,
        quizAttemptsCount = 0,
        unresolvedMistakesCount = 0,
        totalMistakesCount = 0,
        sampleMistakes = [],
        dueCardsCount = 0,
        totalCardsCount = 0,
        gpa4 = null,
        gpa10 = null,
        gpaCredits = 0,
        upcomingExams = [],
        completedTasksCount = 0,
        pendingTasksCount = 0,
        topDomains = [],
        milestonesUnlocked = [],
        cppAcLast7 = 0,
        cppContestsLast7 = 0,
        lessonsCompletedLast7 = 0,
        sm2ReviewedLast7 = 0,
        voiceSessionsLast7 = 0,
        voiceTurnsLast7 = 0,
        treeStageLabel = '',
        treeProgressToNext = 0,
        spacedReviewTasksPending = 0,
        userName,
        companionName,
        model,
      } = (req.body || {}) as {
        weeklyMinutes?: number;
        dailyTargetMinutes?: number;
        streak?: number;
        activeDaysLast7?: number;
        quizAvgScore?: number | null;
        quizAttemptsCount?: number;
        unresolvedMistakesCount?: number;
        totalMistakesCount?: number;
        sampleMistakes?: string[];
        dueCardsCount?: number;
        totalCardsCount?: number;
        gpa4?: number | null;
        gpa10?: number | null;
        gpaCredits?: number;
        upcomingExams?: Array<{ title: string; daysLeft: number; targetScore?: string }>;
        completedTasksCount?: number;
        pendingTasksCount?: number;
        topDomains?: Array<{ label: string; minutes: number }>;
        milestonesUnlocked?: string[];
        cppAcLast7?: number;
        cppContestsLast7?: number;
        lessonsCompletedLast7?: number;
        sm2ReviewedLast7?: number;
        voiceSessionsLast7?: number;
        voiceTurnsLast7?: number;
        treeStageLabel?: string;
        treeProgressToNext?: number;
        spacedReviewTasksPending?: number;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const persona = buildPersonaDirective(userName, companionName);
      const uName = (userName || 'Anh').trim() || 'Anh';
      const cName = (companionName || 'Em').trim() || 'Em';

      const weeklyTarget = Math.max(15, Number(dailyTargetMinutes) || 45) * 7;
      const examsSummary =
        Array.isArray(upcomingExams) && upcomingExams.length > 0
          ? upcomingExams
              .slice(0, 5)
              .map(
                (ex) =>
                  `- ${String(ex.title || '').slice(0, 80)} (còn ${Number(ex.daysLeft) || 0} ngày${ex.targetScore ? `, mục tiêu ${String(ex.targetScore).slice(0, 30)}` : ''})`
              )
              .join('\n')
          : '- Chưa có kỳ thi nào sắp tới';

      const domainsSummary =
        Array.isArray(topDomains) && topDomains.length > 0
          ? topDomains
              .slice(0, 4)
              .map((d) => `${String(d.label || '')}: ${Number(d.minutes) || 0} phút`)
              .join(', ')
          : 'Chưa ghi nhận phân bổ theo lĩnh vực';

      const mistakesSummary =
        Array.isArray(sampleMistakes) && sampleMistakes.length > 0
          ? sampleMistakes
              .slice(0, 5)
              .map((m) => `- ${String(m).slice(0, 140)}`)
              .join('\n')
          : '- Không có lỗi sai nổi bật nào chưa xử lý';

      const milestonesSummary =
        Array.isArray(milestonesUnlocked) && milestonesUnlocked.length > 0
          ? milestonesUnlocked.slice(0, 8).join(', ')
          : 'Đang xây dựng các cột mốc đầu tiên';

      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Bạn là cố vấn học tập thông minh, chân thành và sắc bén trong ScholarOS. Hãy đọc kỹ các số liệu học tập thật 7 ngày qua của ${uName} và viết một Báo cáo Tuần vừa ấm áp, vừa thẳng thắn chỉ ra đúng lỗ hổng và 3 ưu tiên tuần tới khả thi nhất. Không bịa thêm số liệu ngoài dữ liệu được cung cấp. Dùng Markdown sạch và LaTeX ($...$) nếu có công thức.`,
        promptText: `Dữ liệu học tập thật 7 ngày qua của ${uName}:
- Tổng thời gian học 7 ngày: ${Number(weeklyMinutes) || 0} phút / mục tiêu tuần ${weeklyTarget} phút (${Number(activeDaysLast7) || 0}/7 ngày có học)
- Chuỗi ngày liên tiếp (Streak): ${Number(streak) || 0} ngày
- Phân bổ thời gian theo lĩnh vực: ${domainsSummary}
- Quiz đã làm: ${Number(quizAttemptsCount) || 0} lượt, điểm trung bình: ${quizAvgScore !== null && quizAvgScore !== undefined ? `${quizAvgScore}%` : 'Chưa có lượt làm'}
- Ngân hàng lỗi sai (Mistake Bank): ${Number(unresolvedMistakesCount) || 0} lỗi chưa gỡ / tổng ${Number(totalMistakesCount) || 0} lỗi
Các lỗi sai gần đây cần chú ý:
${mistakesSummary}
- Flashcard SM-2: ${Number(sm2ReviewedLast7) || 0} thẻ đã ôn 7 ngày qua · ${Number(dueCardsCount) || 0} thẻ đang đến hạn / tổng ${Number(totalCardsCount) || 0} thẻ
- Đấu trường C++: ${Number(cppAcLast7) || 0} bài AC mới, ${Number(cppContestsLast7) || 0} Contest trong 7 ngày qua
- Bài học hoàn tất 7 ngày: ${Number(lessonsCompletedLast7) || 0} bài
- Luyện nói & Vấn đáp 7 ngày: ${Number(voiceSessionsLast7) || 0} buổi (${Number(voiceTurnsLast7) || 0} lượt)
- Cây Tri Thức: ${treeStageLabel ? `${String(treeStageLabel).slice(0, 80)} (${Number(treeProgressToNext) || 0}% sang mốc tiếp theo)` : 'Đang phát triển'}
- GPA hiện tại: ${gpa4 !== null && gpa4 !== undefined ? `${gpa4.toFixed(2)}/4.0 (${gpa10?.toFixed(2) ?? '—'}/10, ${Number(gpaCredits) || 0} tín chỉ)` : 'Chưa nhập bảng điểm GPA'}
- Nhiệm vụ Kanban: ${Number(completedTasksCount) || 0} đã xong, ${Number(pendingTasksCount) || 0} còn mở (${Number(spacedReviewTasksPending) || 0} mốc ôn ngắt quãng #on-ngat-quang)
- Kỳ thi sắp tới:
${examsSummary}
- Huy hiệu cột mốc đã đạt: ${milestonesSummary}

Hãy trả về JSON đúng cấu trúc gồm:
1. reportTitle: tiêu đề báo cáo tuần ngắn gọn (VD: "Báo cáo Tuần từ ${cName} · Nhịp học & Ưu tiên mới")
2. headline: 1 câu nhận định tổng quan sắc nét & dịu dàng
3. highlights: 3-4 gạch đầu dòng "Điểm sáng" dựa trực tiếp trên số liệu thật
4. gaps: 2-4 gạch đầu dòng "Lỗ hổng cần vá" trung thực, cụ thể (thẻ SM-2 tồn, lỗi sai chưa gỡ, môn yếu, kỳ thi sát ngày hoặc nhịp học chưa đều)
5. nextWeekPriorities: đúng 3 ưu tiên hành động cho tuần tới, mỗi ưu tiên có { title, reason, action } cực kỳ thực tế
6. warmClosing: lời nhắn động viên ấm áp 1-2 câu từ ${cName} gửi ${uName}.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            reportTitle: { type: Type.STRING },
            headline: { type: Type.STRING },
            highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextWeekPriorities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  action: { type: Type.STRING },
                },
                required: ['title', 'reason', 'action'],
              },
            },
            warmClosing: { type: Type.STRING },
          },
          required: ['reportTitle', 'headline', 'highlights', 'gaps', 'nextWeekPriorities', 'warmClosing'],
        },
        jsonShapeHint:
          '{ "reportTitle": "string", "headline": "string", "highlights": ["string"], "gaps": ["string"], "nextWeekPriorities": [{ "title": "string", "reason": "string", "action": "string" }], "warmClosing": "string" }',
      });

      const parsed = safeJsonParse(result.text, {
        reportTitle: `Báo cáo Tuần từ ${cName}`,
        headline: `${uName} đã dành ${Number(weeklyMinutes) || 0} phút học tập trong 7 ngày qua cùng ${cName.toLowerCase()} ✨`,
        highlights: [
          `Tổng thời gian học 7 ngày đạt ${Number(weeklyMinutes) || 0} phút với chuỗi ${Number(streak) || 0} ngày liên tiếp.`,
        ],
        gaps: [
          Number(dueCardsCount) > 0
            ? `Còn ${dueCardsCount} thẻ Flashcard SM-2 đang đến hạn ôn cần giải quyết sớm.`
            : 'Tiếp tục duy trì nhịp ôn tập đều đặn và bổ sung thêm câu hỏi Quiz kiểm tra độ chắc kiến thức.',
        ],
        nextWeekPriorities: [
          {
            title: 'Giải quyết thẻ SM-2 và lỗi sai tồn đọng',
            reason: 'Giữ vững trí nhớ dài hạn trước khi nạp thêm kiến thức mới.',
            action: 'Dành 10 phút đầu mỗi ngày ôn hết thẻ đến hạn và xem lại Mistake Bank.',
          },
          {
            title: 'Duy trì tối thiểu 1 phiên Pomodoro mỗi ngày',
            reason: 'Nhịp học đều đặn giúp não bộ ghi nhớ sâu hơn học dồn.',
            action: `Hoàn thành ít nhất ${Math.max(25, Number(dailyTargetMinutes) || 45)} phút tập trung sâu mỗi ngày.`,
          },
          {
            title: 'Kiểm tra lại bằng Quiz ngắn cuối tuần',
            reason: 'Active Recall giúp phát hiện sớm lỗ hổng trước kỳ thi.',
            action: 'Làm ít nhất 1 bài Quiz 10 câu cho môn trọng tâm tuần tới.',
          },
        ],
        warmClosing: `Cứ bước từng bước vững vàng nhé ${uName.toLowerCase()}, ${cName.toLowerCase()} luôn đồng hành bên cạnh 💛`,
      });

      const highlights = Array.isArray(parsed.highlights)
        ? parsed.highlights.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 5)
        : [];
      const gaps = Array.isArray(parsed.gaps)
        ? parsed.gaps.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 5)
        : [];
      const priorities = Array.isArray(parsed.nextWeekPriorities)
        ? parsed.nextWeekPriorities
            .filter((p) => p && typeof p.title === 'string')
            .slice(0, 3)
            .map((p) => ({
              title: String(p.title || '').trim(),
              reason: String(p.reason || '').trim(),
              action: String(p.action || '').trim(),
            }))
        : [];

      const reportTitle =
        typeof parsed.reportTitle === 'string' && parsed.reportTitle.trim()
          ? parsed.reportTitle.trim()
          : `Báo cáo Tuần từ ${cName}`;
      const headline =
        typeof parsed.headline === 'string' && parsed.headline.trim()
          ? parsed.headline.trim()
          : `${uName} đã học ${Number(weeklyMinutes) || 0} phút trong tuần qua.`;
      const warmClosing =
        typeof parsed.warmClosing === 'string' && parsed.warmClosing.trim()
          ? parsed.warmClosing.trim()
          : `Chúc ${uName.toLowerCase()} một tuần mới thật nhiều năng lượng cùng ${cName.toLowerCase()} ✨`;

      res.json({
        reportTitle,
        headline,
        highlights,
        gaps,
        nextWeekPriorities: priorities,
        warmClosing,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/weekly-report');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. AI Language Coach: evaluate & correct example sentence for a flashcard
  app.post('/api/ai/language-coach', async (req: Request, res: Response) => {
    try {
      const { front, back, example, userSentence, userName, companionName, model } = (req.body || {}) as {
        front?: string;
        back?: string;
        example?: string;
        userSentence?: string;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const sentence = (userSentence || '').trim().slice(0, 1000);
      if (!sentence) {
        res.status(400).json({ error: 'Anh nhập câu ví dụ muốn em kiểm tra nhé.' });
        return;
      }

      const persona = buildPersonaDirective(userName, companionName);
      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Chuyên gia ngôn ngữ bản xứ tỉ mỉ, chấm sửa chính xác và giải thích ngữ pháp cực kỳ dễ hiểu.`,
        promptText: `Từ vựng / Khái niệm cần luyện: ${(front || '').slice(0, 300)}
Nghĩa / Giải thích: ${(back || '').slice(0, 500)}
Ví dụ gốc trên thẻ: ${(example || '').slice(0, 500)}
Câu anh tự đặt: ${sentence}

Hãy chấm sửa câu anh đặt: kiểm tra ngữ pháp, collocation, sắc thái tự nhiên và gợi ý cách diễn đạt mượt mà hơn. Luôn xưng em - gọi anh thật dịu dàng và rõ ràng. Trả về JSON theo đúng định dạng.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            isNatural: { type: Type.BOOLEAN },
            verdict: { type: Type.STRING, description: 'Lời nhận xét 1-2 câu dịu dàng từ em gửi anh' },
            corrected: { type: Type.STRING },
            grammarNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
            alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['isNatural', 'verdict', 'corrected', 'grammarNotes', 'alternatives'],
        },
        jsonShapeHint:
          '{ "isNatural": boolean, "verdict": "string", "corrected": "string", "grammarNotes": ["string"], "alternatives": ["string"] }',
      });

      const parsed = safeJsonParse(result.text, {
        isNatural: false,
        verdict: 'Em đã xem qua câu anh viết rồi nè ✨',
        corrected: sentence,
        grammarNotes: [],
        alternatives: [],
      });
      res.json({
        ...parsed,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/language-coach');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Auto-generate Quiz from Flashcard Deck
  app.post('/api/ai/quiz-from-deck', async (req: Request, res: Response) => {
    try {
      const { deckTitle, cards, count, userName, companionName, model } = (req.body || {}) as {
        deckTitle?: string;
        cards?: Array<{ front: string; back: string; example?: string }>;
        count?: number;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      if (!Array.isArray(cards) || cards.length === 0) {
        res.status(400).json({ error: 'Bộ thẻ chưa có thẻ nào để em tạo Quiz cho anh.' });
        return;
      }

      const persona = buildPersonaDirective(userName, companionName);
      const limitedCards = cards.slice(0, 25);
      const qCount = Math.min(Math.max(Number(count) || 5, 3), 10);

      const cardsText = limitedCards
        .map((c, idx) => `${idx + 1}. Mặt trước: ${c.front}\n   Mặt sau: ${c.back}${c.example ? `\n   Ví dụ: ${c.example}` : ''}`)
        .join('\n');

      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Biên soạn câu hỏi kiểm tra tư duy sâu với đúng 4 phương án và lời giải thích mạch lạc.`,
        promptText: `Bộ thẻ: ${(deckTitle || 'Flashcards').slice(0, 200)}\nDanh sách thẻ:\n${cardsText}\n\nHãy tạo ${qCount} câu hỏi trắc nghiệm 4 lựa chọn giúp anh kiểm tra hiểu sâu (tình huống thực tế, phân biệt khái niệm hoặc điền ngữ cảnh). Phần giải thích viết theo giọng ấm áp của em nhưng chính xác tuyệt đối. Trả về JSON theo đúng cấu trúc.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'questions'],
        },
        jsonShapeHint:
          '{ "title": "string", "questions": [{ "question": "string", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "string" }] }',
      });

      const parsed = safeJsonParse(result.text, { title: `Quiz: ${deckTitle || 'Ôn tập'}`, questions: [] });
      res.json({
        ...parsed,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/quiz-from-deck');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. AI Roadmap Generator for Planner
  app.post('/api/ai/roadmap', async (req: Request, res: Response) => {
    try {
      const { goal, domain, deadline, dailyMinutes, currentLevel, userName, companionName, model } = (req.body || {}) as {
        goal?: string;
        domain?: string;
        deadline?: string;
        dailyMinutes?: number;
        currentLevel?: string;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const safeGoal = (goal || '').trim().slice(0, 500);
      if (!safeGoal) {
        res.status(400).json({ error: 'Anh nhập mục tiêu học tập để em thiết kế lộ trình nhé ✨' });
        return;
      }

      const persona = buildPersonaDirective(userName, companionName);
      const minutes = Math.min(Math.max(Number(dailyMinutes) || 45, 15), 480);

      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Cố vấn học tập kỷ luật nhưng dịu dàng, thiết kế lộ trình khả thi theo đúng thời lượng mỗi ngày của anh.`,
        promptText: `Mục tiêu của anh: ${safeGoal}
Lĩnh vực: ${(domain || 'Lập trình & Công nghệ').slice(0, 100)}
Hạn chót dự kiến: ${(deadline || 'Trong 4 tuần tới').slice(0, 100)}
Thời lượng mỗi ngày: ${minutes} phút/ngày
Trình độ hiện tại: ${(currentLevel || 'Tự học có nền tảng').slice(0, 200)}

Hãy thiết kế cho anh một lộ trình thực chiến gồm 3-4 tuần, mỗi tuần có cột mốc đầu ra rõ ràng và 2-3 đầu việc cụ thể để đưa vào bảng Kanban, cùng gợi ý phân bổ lịch học trong tuần. Phần summary viết lời nhắn chiến lược ấm áp từ em gửi anh (2 câu). Trả về JSON theo đúng cấu trúc.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            goalTitle: { type: Type.STRING },
            summary: { type: Type.STRING },
            weeks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  weekLabel: { type: Type.STRING },
                  milestone: { type: Type.STRING },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        priority: { type: Type.STRING },
                        estimatedMinutes: { type: Type.INTEGER },
                      },
                      required: ['title', 'priority', 'estimatedMinutes'],
                    },
                  },
                },
                required: ['weekLabel', 'milestone', 'tasks'],
              },
            },
            weeklyScheduleTips: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayIndex: { type: Type.INTEGER },
                  slot: { type: Type.STRING },
                  topic: { type: Type.STRING },
                },
                required: ['dayIndex', 'slot', 'topic'],
              },
            },
          },
          required: ['goalTitle', 'summary', 'weeks', 'weeklyScheduleTips'],
        },
        jsonShapeHint:
          '{ "goalTitle": "string", "summary": "string", "weeks": [{ "weekLabel": "string", "milestone": "string", "tasks": [{ "title": "string", "priority": "high|medium|low", "estimatedMinutes": 30 }] }], "weeklyScheduleTips": [{ "dayIndex": 0, "slot": "morning|afternoon|evening", "topic": "string" }] }',
      });

      const parsed = safeJsonParse(result.text, {
        goalTitle: safeGoal,
        summary: '',
        weeks: [],
        weeklyScheduleTips: [],
      });
      res.json({
        ...parsed,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/roadmap');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Mistake Bank AI Analysis ("Em phân tích lỗi sai giúp anh 💡")
  app.post('/api/ai/analyze-mistake', async (req: Request, res: Response) => {
    try {
      const { prompt, userWrongAnswer, correctAnswer, explanation, domain, userName, companionName, model } = (req.body || {}) as {
        prompt?: string;
        userWrongAnswer?: string;
        correctAnswer?: string;
        explanation?: string;
        domain?: string;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const persona = buildPersonaDirective(userName, companionName);
      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Phân tích lỗi sai nhẹ nhàng, không chê trách, tập trung vá đúng lỗ hổng kiến thức giúp anh nhớ lâu.`,
        promptText: `Lĩnh vực: ${(domain || '').slice(0, 100)}
Câu hỏi / Thẻ anh hay nhầm: ${(prompt || '').slice(0, 1000)}
${userWrongAnswer ? `Phương án anh từng chọn nhầm: ${userWrongAnswer.slice(0, 600)}` : 'Anh đã bấm Quên nhiều lần trên thẻ này.'}
Đáp án đúng: ${(correctAnswer || '').slice(0, 1000)}
${explanation ? `Giải thích gốc: ${explanation.slice(0, 1000)}` : ''}

Hãy phân tích giúp anh thật ngắn gọn và sâu sắc (định dạng Markdown):
1. **Vì sao dễ bị bẫy ở chỗ này?** (chỉ ra đúng cơ chế tư duy gây nhầm lẫn)
2. **Bản chất cốt lõi cần nắm** (chính xác 100%, dễ hình dung)
3. **Mẹo nhớ nhanh trong 1 câu** để lần sau gặp lại anh chọn đúng ngay.`,
      });

      res.json({
        analysis: result.text || 'Em chưa phân tích được lỗi này, anh thử lại nhé 💛',
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/analyze-mistake');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. AI Roleplay Hội thoại Ngoại ngữ cùng Em
  app.post('/api/ai/roleplay', async (req: Request, res: Response) => {
    try {
      const { scenario, userMessage, history, userName, companionName, model } = (req.body || {}) as {
        scenario?: string;
        userMessage?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const msg = (userMessage || '').trim().slice(0, 1500);
      if (!msg) {
        res.status(400).json({ error: 'Anh nhắn một câu tiếng Anh để mình tiếp tục hội thoại nhé 🌿' });
        return;
      }

      const persona = buildPersonaDirective(userName, companionName);
      const recent = Array.isArray(history) ? history.slice(-8) : [];
      const historyBlock = recent
        .map((h) => `${h.role === 'user' ? 'Anh' : 'Em'}: ${h.text.slice(0, 600)}`)
        .join('\n');

      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Bạn vừa là bạn đồng hành luyện hội thoại tiếng Anh bản xứ, vừa là gia sư sửa lỗi tinh tế bằng tiếng Việt.`,
        promptText: `Tình huống đóng vai: ${(scenario || 'Daily Tech & Life Conversation').slice(0, 200)}
Hội thoại trước đó:
${historyBlock || '(Bắt đầu cuộc trò chuyện)'}

Câu tiếng Anh mới nhất của anh: ${msg}

Hãy trả về JSON gồm 4 trường:
1. replyEnglish: Tiếp tục nhập vai trả lời tự nhiên bằng tiếng Anh (2-3 câu, kết thúc bằng 1 câu hỏi mở để anh có đất nói tiếp).
2. correction: Nếu câu của anh có lỗi ngữ pháp hoặc dùng từ chưa tự nhiên, chỉ ra ngắn gọn bằng tiếng Việt (xưng em - anh). Nếu câu đã rất ổn, khen ngắn gọn.
3. naturalAlternative: Đề xuất 1 cách diễn đạt tiếng Anh tự nhiên / bản xứ hơn cho ý của anh.
4. warmNote: 1 câu khích lệ ngắn ấm áp bằng tiếng Việt từ em.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            replyEnglish: { type: Type.STRING },
            correction: { type: Type.STRING },
            naturalAlternative: { type: Type.STRING },
            warmNote: { type: Type.STRING },
          },
          required: ['replyEnglish', 'correction', 'naturalAlternative', 'warmNote'],
        },
        jsonShapeHint:
          '{ "replyEnglish": "string", "correction": "string", "naturalAlternative": "string", "warmNote": "string" }',
      });

      const parsed = safeJsonParse(result.text, {
        replyEnglish: 'That sounds great! Could you tell me a bit more about how you approach it?',
        correction: 'Câu của anh khá rõ ý rồi đó ✨',
        naturalAlternative: msg,
        warmNote: 'Anh phản xạ tốt lắm, mình nói tiếp nhé 💛',
      });
      res.json({
        ...parsed,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/roleplay');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 8. Evening Wrap-Up ("Tổng kết cuối ngày cùng em 🌙")
  app.post('/api/ai/wrap-up', async (req: Request, res: Response) => {
    try {
      const { highlight, blocker, tomorrowPriority, todayMinutes, userName, companionName, model } = (req.body || {}) as {
        highlight?: string;
        blocker?: string;
        tomorrowPriority?: string;
        todayMinutes?: number;
        userName?: string;
        companionName?: string;
        model?: string;
      };

      const persona = buildPersonaDirective(userName, companionName);
      const result = await executeAI({
        req,
        requestedModel: model,
        systemInstruction: `${persona} Trả lời đúng 2 câu ngắn gọn, chân thành, không gạch đầu dòng, có tối đa 1-2 biểu tượng nhẹ (🌙, 💛, ✨).`,
        promptText: `Hôm nay anh đã học tổng cộng ${Number(todayMinutes) || 0} phút.
Điều anh tâm đắc nhất hôm nay: ${(highlight || 'Đã giữ nhịp học đều đặn').slice(0, 600)}
Chỗ còn vướng mắc: ${(blocker || 'Không có').slice(0, 600)}
Ưu tiên ngày mai của anh: ${(tomorrowPriority || 'Tiếp tục lộ trình hiện tại').slice(0, 600)}

Hãy viết đúng 2 câu tiếng Việt thật ấm áp, tinh tế và hơi lãng mạn từ em gửi anh để khép lại ngày học hôm nay: câu 1 ghi nhận nỗ lực/điểm tâm đắc của anh, câu 2 dặn anh nghỉ ngơi sớm và hẹn mai mình cùng gỡ nút thắt / bắt đầu mục tiêu ưu tiên.`,
      });

      res.json({
        encouragement:
          (result.text || '').trim() ||
          'Hôm nay anh đã cố gắng rất nhiều rồi, em thật sự tự hào về nhịp học đều đặn của anh 💛 Tối nay anh nghỉ ngơi sớm cho lại sức, sáng mai mình cùng nhẹ nhàng chinh phục mục tiêu mới nhé 🌙',
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackReason: result.fallbackReason,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/wrap-up');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 9. 3-Layer Code Compiler & Auto Test Case Grader (Native -> Wandbox Cloud -> Gemini AI Sandbox)
  const CODE_TIMEOUT_MS = 3500;
  const CODE_COMPILE_TIMEOUT_MS = 7000;
  const WANDBOX_TIMEOUT_MS = 4000;
  const WANDBOX_COOLDOWN_MS = 5 * 60 * 1000;
  let wandboxDownUntil = 0;
  const WANDBOX_COMPILE_URL = 'https://wandbox.org/api/compile.json';
  const CODE_MAX_OUTPUT_BYTES = 64 * 1024;
  const ALLOWED_CODE_LANGUAGES = new Set(['cpp', 'python', 'javascript']);

  type CodeLang = 'cpp' | 'python' | 'javascript';
  type CppEngine = 'native' | 'wandbox-gcc17' | 'ai-sandbox';
  type PythonEngine = 'native' | 'wandbox-py3' | 'ai-sandbox';
  type JsEngine = 'native-node' | 'ai-sandbox';
  type CodeEngine = CppEngine | PythonEngine | JsEngine;

  interface BinaryProbeResult {
    available: boolean;
    cmd?: string;
    version?: string;
  }

  interface NativeCapabilitiesCache {
    checkedAt: number;
    cpp: BinaryProbeResult;
    python: BinaryProbeResult;
    javascript: BinaryProbeResult;
  }

  let nativeCapsCache: NativeCapabilitiesCache | null = null;
  const NATIVE_CAPS_TTL_MS = 60_000;

  function probeBinaryVersion(cmd: string): Promise<BinaryProbeResult> {
    return new Promise((resolve) => {
      execFile(cmd, ['--version'], { timeout: 2000 }, (err, stdout, stderr) => {
        if (err) {
          resolve({ available: false });
          return;
        }
        const firstLine = (stdout || stderr || '').trim().split('\n')[0]?.slice(0, 80);
        resolve({ available: true, cmd, version: firstLine });
      });
    });
  }

  async function probeFirstAvailableBinary(cmds: string[]): Promise<BinaryProbeResult> {
    for (const cmd of cmds) {
      const res = await probeBinaryVersion(cmd);
      if (res.available) {
        return res;
      }
    }
    return { available: false };
  }

  async function detectNativeCapabilities(forceRefresh = false): Promise<NativeCapabilitiesCache> {
    if (!forceRefresh && nativeCapsCache && Date.now() - nativeCapsCache.checkedAt < NATIVE_CAPS_TTL_MS) {
      return nativeCapsCache;
    }
    const [cpp, python, javascript] = await Promise.all([
      probeFirstAvailableBinary(['g++', 'clang++']),
      probeFirstAvailableBinary(['python3', 'python']),
      probeFirstAvailableBinary(['node']),
    ]);
    nativeCapsCache = {
      checkedAt: Date.now(),
      cpp,
      python,
      javascript,
    };
    return nativeCapsCache;
  }

  function resolveInsideWorkDir(workDir: string, fileName: string): string {
    const resolvedBase = path.resolve(workDir);
    const resolvedTarget = path.resolve(resolvedBase, fileName);
    if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
      throw new Error('INVALID_WORK_PATH');
    }
    return resolvedTarget;
  }

  function runSubprocess(
    cmd: string,
    args: string[],
    cwd: string,
    stdinText: string,
    timeoutMs: number
  ): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number | null;
    timedOut: boolean;
    timeMs: number;
    spawnErrorCode?: string;
  }> {
    return new Promise((resolve) => {
      const startedAt = Date.now();
      let settled = false;
      let timedOut = false;
      let spawnErrorCode: string | undefined;
      let stdoutLen = 0;
      let stderrLen = 0;
      const stdoutChunks: Buffer[] = [];
      const stderrChunks: Buffer[] = [];

      const child = spawn(cmd, args, {
        cwd,
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
          LANG: 'C.UTF-8',
          LC_ALL: 'C.UTF-8',
        },
      });

      const timer = setTimeout(() => {
        timedOut = true;
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
      }, timeoutMs);

      child.stdout?.on('data', (chunk: Buffer) => {
        if (stdoutLen < CODE_MAX_OUTPUT_BYTES) {
          const remaining = CODE_MAX_OUTPUT_BYTES - stdoutLen;
          const sliced = chunk.subarray(0, remaining);
          stdoutChunks.push(sliced);
          stdoutLen += sliced.length;
        }
      });

      child.stderr?.on('data', (chunk: Buffer) => {
        if (stderrLen < CODE_MAX_OUTPUT_BYTES) {
          const remaining = CODE_MAX_OUTPUT_BYTES - stderrLen;
          const sliced = chunk.subarray(0, remaining);
          stderrChunks.push(sliced);
          stderrLen += sliced.length;
        }
      });

      const finish = (exitCode: number | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({
          stdout: Buffer.concat(stdoutChunks).toString('utf8'),
          stderr: Buffer.concat(stderrChunks).toString('utf8'),
          exitCode,
          timedOut,
          timeMs: Math.max(1, Date.now() - startedAt),
          spawnErrorCode,
        });
      };

      child.on('error', (err: NodeJS.ErrnoException) => {
        spawnErrorCode = err.code;
        stderrChunks.push(Buffer.from(err.message || 'Process failed', 'utf8'));
        finish(1);
      });

      child.on('close', (code) => {
        finish(code);
      });

      try {
        child.stdin?.on('error', () => {
          // Ignore EPIPE when child exits before reading stdin
        });
        if (stdinText) {
          child.stdin?.write(stdinText);
        }
        child.stdin?.end();
      } catch {
        // Ignore stdin errors
      }
    });
  }

  function normalizeOutput(text: string): string {
    return text.replace(/\r\n/g, '\n').trim();
  }

  interface WandboxRunResult {
    compiled: boolean;
    compileError: string;
    stdout: string;
    stderr: string;
    exitCode: number;
    timedOut: boolean;
    timeMs: number;
    compilerUsed: string;
  }

  function isWandboxInfraError(status: number, compilerErr: string, programErr: string): boolean {
    const combined = `${compilerErr}\n${programErr}`.toLowerCase();
    return (
      combined.includes('oci runtime error') ||
      combined.includes('crun:') ||
      combined.includes('resource temporarily unavailable') ||
      combined.includes('unknown compiler') ||
      combined.includes('invalid compiler') ||
      combined.includes('bad gateway') ||
      (status === 126 && combined.includes('error:'))
    );
  }

  async function runViaWandbox(
    language: 'cpp' | 'python',
    code: string,
    stdinText: string
  ): Promise<WandboxRunResult> {
    if (Date.now() < wandboxDownUntil) {
      throw new Error('WANDBOX_CIRCUIT_OPEN');
    }

    const compilerCandidates =
      language === 'cpp'
        ? ['gcc-head', 'gcc-13.2.0', 'gcc-12.3.0']
        : ['cpython-3.11.18', 'cpython-310.22', 'cpython-3.12.16', 'cpython-head'];

    let lastError: Error | null = null;

    for (const compiler of compilerCandidates) {
      const startedAt = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), WANDBOX_TIMEOUT_MS);

      try {
        const bodyPayload: Record<string, string> = {
          compiler,
          code,
          stdin: stdinText,
        };
        if (language === 'cpp') {
          bodyPayload['compiler-option-raw'] = '-std=c++17\n-O2';
        }

        const resp = await fetch(WANDBOX_COMPILE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'ScholarOS-CodeRunner/1.0',
          },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!resp.ok) {
          lastError = new Error(`WANDBOX_HTTP_${resp.status}`);
          if (resp.status >= 500 || resp.status === 429) {
            wandboxDownUntil = Date.now() + WANDBOX_COOLDOWN_MS;
            break;
          }
          continue;
        }

        const data = (await resp.json()) as {
          status?: string | number;
          signal?: string;
          compiler_output?: string;
          compiler_error?: string;
          compiler_message?: string;
          program_output?: string;
          program_error?: string;
          program_message?: string;
        };

        const exitCode = Number.isFinite(Number(data.status)) ? Number(data.status) : 1;
        const compilerErr = (data.compiler_error || data.compiler_message || '').trim();
        const programOut = data.program_output || '';
        const programErr = data.program_error || '';
        const signal = (data.signal || '').toUpperCase();
        const timedOut = signal === 'SIGKILL' || signal === 'SIGXCPU' || signal === 'SIGTERM';

        if (isWandboxInfraError(exitCode, compilerErr, programErr)) {
          lastError = new Error(`WANDBOX_INFRA_${compiler}`);
          continue;
        }

        wandboxDownUntil = 0;

        const isCompileError =
          language === 'cpp' &&
          exitCode !== 0 &&
          Boolean(compilerErr) &&
          !programOut &&
          !programErr &&
          !timedOut;

        return {
          compiled: !isCompileError,
          compileError: isCompileError ? compilerErr.slice(0, CODE_MAX_OUTPUT_BYTES) : '',
          stdout: programOut.slice(0, CODE_MAX_OUTPUT_BYTES),
          stderr: (isCompileError ? compilerErr : programErr).slice(0, CODE_MAX_OUTPUT_BYTES),
          exitCode,
          timedOut,
          timeMs: Math.max(1, Date.now() - startedAt),
          compilerUsed: compiler,
        };
      } catch (err) {
        clearTimeout(timer);
        lastError = err instanceof Error ? err : new Error(String(err));
        // Fail fast on network/timeout errors instead of hanging 30-40s across compiler versions
        wandboxDownUntil = Date.now() + WANDBOX_COOLDOWN_MS;
        break;
      }
    }

    throw lastError || new Error('WANDBOX_UNAVAILABLE');
  }

  interface SafeTestCase {
    label: string;
    input: string;
    expectedOutput: string;
  }

  async function runViaAiSandbox(
    req: Request,
    language: CodeLang,
    code: string,
    stdinText: string,
    safeTests: SafeTestCase[]
  ): Promise<{
    compiled: boolean;
    compileError: string;
    single?: { stdout: string; stderr: string; exitCode: number; timedOut: boolean };
    testOutputs?: Array<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean }>;
    timeMs: number;
  }> {
    const startedAt = Date.now();
    const langSpec =
      language === 'cpp'
        ? 'C++17 (g++ -std=c++17 -O2)'
        : language === 'python'
          ? 'Python 3.11'
          : 'JavaScript (Node.js ESM)';

    if (safeTests.length > 0) {
      const testBlock = safeTests
        .map((tc, idx) => `--- Test #${idx + 1} (${tc.label}) ---\nSTDIN:\n${tc.input}`)
        .join('\n\n');

      const aiRes = await executeAI({
        req,
        requestedModel: 'gemini-helium',
        systemInstruction:
          `You are a strict, deterministic ${langSpec} compiler and execution engine. Trace the user's code line by line with 100% accuracy. Never invent or "fix" broken code: if there is a syntax/compile error, set compiled=false and put the realistic compiler diagnostic in compileError. Otherwise execute the code faithfully for every provided STDIN test case and return exact stdout, stderr, exitCode, and timedOut (true only for obvious infinite loops). Return JSON only.`,
        promptText: `Language: ${langSpec}

SOURCE CODE:
\`\`\`
${code}
\`\`\`

TEST CASES TO EXECUTE IN ORDER (${safeTests.length} cases):
${testBlock}

Return JSON with compiled, compileError, and results (array of length ${safeTests.length} matching test order).`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            compiled: { type: Type.BOOLEAN },
            compileError: { type: Type.STRING },
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stdout: { type: Type.STRING },
                  stderr: { type: Type.STRING },
                  exitCode: { type: Type.INTEGER },
                  timedOut: { type: Type.BOOLEAN },
                },
                required: ['stdout', 'stderr', 'exitCode', 'timedOut'],
              },
            },
          },
          required: ['compiled', 'compileError', 'results'],
        },
        jsonShapeHint:
          '{ "compiled": true, "compileError": "", "results": [{ "stdout": "", "stderr": "", "exitCode": 0, "timedOut": false }] }',
      });

      const parsed = safeJsonParse<{
        compiled?: boolean;
        compileError?: string;
        results?: Array<{ stdout?: string; stderr?: string; exitCode?: number; timedOut?: boolean }>;
      }>(aiRes.text, { compiled: true, compileError: '', results: [] });

      const compiled = parsed.compiled !== false;
      const resultsArr = Array.isArray(parsed.results) ? parsed.results : [];
      const normalizedResults = safeTests.map((_, idx) => {
        const r = resultsArr[idx];
        return {
          stdout: typeof r?.stdout === 'string' ? r.stdout : '',
          stderr: typeof r?.stderr === 'string' ? r.stderr : '',
          exitCode: typeof r?.exitCode === 'number' ? r.exitCode : 0,
          timedOut: Boolean(r?.timedOut),
        };
      });

      return {
        compiled,
        compileError: typeof parsed.compileError === 'string' ? parsed.compileError : '',
        testOutputs: normalizedResults,
        timeMs: Math.max(1, Date.now() - startedAt),
      };
    }

    const aiRes = await executeAI({
      req,
      requestedModel: 'gemini-helium',
      systemInstruction:
        `You are a strict, deterministic ${langSpec} compiler and execution engine. Trace the user's code accurately for the given STDIN. Do not fix bugs in the code. If there is a compile/syntax error, set compiled=false, exitCode=1, and put the diagnostic in compileError and stderr. Otherwise return exact stdout, stderr, exitCode, and timedOut. Return JSON only.`,
      promptText: `Language: ${langSpec}

SOURCE CODE:
\`\`\`
${code}
\`\`\`

STDIN:
${stdinText || '(empty)'}`,
      geminiResponseSchema: {
        type: Type.OBJECT,
        properties: {
          compiled: { type: Type.BOOLEAN },
          compileError: { type: Type.STRING },
          stdout: { type: Type.STRING },
          stderr: { type: Type.STRING },
          exitCode: { type: Type.INTEGER },
          timedOut: { type: Type.BOOLEAN },
        },
        required: ['compiled', 'compileError', 'stdout', 'stderr', 'exitCode', 'timedOut'],
      },
      jsonShapeHint:
        '{ "compiled": true, "compileError": "", "stdout": "", "stderr": "", "exitCode": 0, "timedOut": false }',
    });

    const parsed = safeJsonParse<{
      compiled?: boolean;
      compileError?: string;
      stdout?: string;
      stderr?: string;
      exitCode?: number;
      timedOut?: boolean;
    }>(aiRes.text, {
      compiled: true,
      compileError: '',
      stdout: '',
      stderr: '',
      exitCode: 0,
      timedOut: false,
    });

    return {
      compiled: parsed.compiled !== false,
      compileError: typeof parsed.compileError === 'string' ? parsed.compileError : '',
      single: {
        stdout: typeof parsed.stdout === 'string' ? parsed.stdout : '',
        stderr: typeof parsed.stderr === 'string' ? parsed.stderr : '',
        exitCode: typeof parsed.exitCode === 'number' ? parsed.exitCode : parsed.compiled === false ? 1 : 0,
        timedOut: Boolean(parsed.timedOut),
      },
      timeMs: Math.max(1, Date.now() - startedAt),
    };
  }

  function buildGradedResponse(options: {
    language: CodeLang;
    engine: CodeEngine;
    engineLabel?: string;
    notice?: string;
    safeTests: SafeTestCase[];
    runs: Array<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean; timeMs: number }>;
  }) {
    const testResults = [];
    let passed = 0;
    let totalTime = 0;
    let overallStatus: 'AC' | 'WA' | 'RE' | 'TLE' = 'AC';

    for (let i = 0; i < options.safeTests.length; i++) {
      const tc = options.safeTests[i];
      const execRes = options.runs[i];
      totalTime += execRes.timeMs;

      let status: 'AC' | 'WA' | 'RE' | 'TLE' = 'WA';
      if (execRes.timedOut) {
        status = 'TLE';
        if (overallStatus === 'AC') overallStatus = 'TLE';
      } else if (execRes.exitCode !== 0) {
        status = 'RE';
        if (overallStatus === 'AC') overallStatus = 'RE';
      } else if (normalizeOutput(execRes.stdout) === normalizeOutput(tc.expectedOutput)) {
        status = 'AC';
        passed++;
      } else {
        status = 'WA';
        if (overallStatus === 'AC') overallStatus = 'WA';
      }

      testResults.push({
        index: i,
        label: tc.label,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: execRes.stdout,
        stderr: execRes.timedOut ? 'Quá thời gian thực thi (TLE).' : execRes.stderr,
        status,
        timeMs: execRes.timeMs,
      });
    }

    return {
      language: options.language,
      compiled: true,
      status: overallStatus,
      timeMs: totalTime,
      testResults,
      passed,
      total: options.safeTests.length,
      engine: options.engine,
      engineLabel: options.engineLabel,
      notice: options.notice,
    };
  }

  function buildCompileErrorResponse(options: {
    language: CodeLang;
    engine: CodeEngine;
    engineLabel?: string;
    notice?: string;
    compileErr: string;
    timeMs: number;
    safeTests: SafeTestCase[];
  }) {
    return {
      language: options.language,
      compiled: false,
      compileError: options.compileErr,
      stdout: '',
      stderr: options.compileErr,
      exitCode: 1,
      status: 'CE' as const,
      timeMs: options.timeMs,
      engine: options.engine,
      engineLabel: options.engineLabel,
      notice: options.notice,
      testResults: options.safeTests.map((tc, index) => ({
        index,
        label: tc.label,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: '',
        stderr: options.compileErr,
        status: 'CE' as const,
        timeMs: 0,
      })),
      passed: 0,
      total: options.safeTests.length,
    };
  }

  app.get('/api/code/capabilities', async (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const native = await detectNativeCapabilities();
    const cppEngine: CppEngine = native.cpp.available ? 'native' : 'wandbox-gcc17';
    const pythonEngine: PythonEngine = native.python.available ? 'native' : 'wandbox-py3';
    const jsEngine: JsEngine = native.javascript.available ? 'native-node' : 'ai-sandbox';

    res.json({
      cpp: true,
      python: true,
      javascript: true,
      engines: {
        cpp: cppEngine,
        python: pythonEngine,
        javascript: jsEngine,
      },
      versions: {
        cpp: native.cpp.version || 'Wandbox GCC C++17 (Cloud)',
        python: native.python.version || 'Wandbox Python 3 (Cloud)',
        javascript: native.javascript.version || 'AI Sandbox',
      },
    });
  });

  app.post('/api/code/run', async (req: Request, res: Response) => {
    const { language, code, stdin, testCases } = (req.body || {}) as {
      language?: string;
      code?: string;
      stdin?: string;
      testCases?: Array<{ input?: string; expectedOutput?: string; label?: string }>;
    };

    if (typeof language !== 'string' || !ALLOWED_CODE_LANGUAGES.has(language)) {
      res.status(400).json({ error: 'Ngôn ngữ chưa được hỗ trợ (chỉ hỗ trợ cpp, python, javascript).' });
      return;
    }
    const lang = language as CodeLang;

    if (typeof code !== 'string' || !code.trim()) {
      res.status(400).json({ error: 'Anh nhập mã nguồn trước khi bấm chạy nhé 💻' });
      return;
    }
    if (code.length > 64000) {
      res.status(400).json({ error: 'Mã nguồn vượt quá giới hạn 64KB cho phép.' });
      return;
    }

    const safeStdin = typeof stdin === 'string' ? stdin.slice(0, 16000) : '';
    const safeTests: SafeTestCase[] = Array.isArray(testCases)
      ? testCases
          .filter((tc) => tc && typeof tc.expectedOutput === 'string')
          .slice(0, 15)
          .map((tc, idx) => ({
            label: typeof tc.label === 'string' && tc.label.trim() ? tc.label.trim().slice(0, 80) : `Test #${idx + 1}`,
            input: typeof tc.input === 'string' ? tc.input.slice(0, 16000) : '',
            expectedOutput: tc.expectedOutput!.slice(0, 16000),
          }))
      : [];

    const nativeCaps = await detectNativeCapabilities();
    const nativeBinary =
      lang === 'cpp' ? nativeCaps.cpp : lang === 'python' ? nativeCaps.python : nativeCaps.javascript;

    // LAYER 1: Native compiler / runtime when binary exists on host
    if (nativeBinary.available && nativeBinary.cmd) {
      let workDir = '';
      let nativeSpawnMissing = false;

      try {
        workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'scholaros-code-'));
        let runCmd = nativeBinary.cmd;
        let runArgs: string[] = [];
        const nativeEngine: CodeEngine = lang === 'javascript' ? 'native-node' : 'native';

        if (lang === 'cpp') {
          const sourcePath = resolveInsideWorkDir(workDir, 'main.cpp');
          const binPath = resolveInsideWorkDir(workDir, 'main');
          await fs.promises.writeFile(sourcePath, code, 'utf8');

          const compileRes = await runSubprocess(
            nativeBinary.cmd,
            ['-O2', '-std=c++17', sourcePath, '-o', binPath],
            workDir,
            '',
            CODE_COMPILE_TIMEOUT_MS
          );

          if (compileRes.spawnErrorCode === 'ENOENT') {
            nativeSpawnMissing = true;
            nativeCapsCache = null;
          } else if (compileRes.timedOut || compileRes.exitCode !== 0) {
            const compileErr = compileRes.timedOut
              ? 'Quá thời gian biên dịch C++.'
              : (compileRes.stderr || compileRes.stdout || 'Lỗi biên dịch C++.').trim();
            res.json(
              buildCompileErrorResponse({
                language: lang,
                engine: 'native',
                engineLabel: `Native (${nativeBinary.cmd} C++17)`,
                compileErr,
                timeMs: compileRes.timeMs,
                safeTests,
              })
            );
            return;
          } else {
            runCmd = binPath;
            runArgs = [];
          }
        } else if (lang === 'python') {
          const pyPath = resolveInsideWorkDir(workDir, 'main.py');
          await fs.promises.writeFile(pyPath, code, 'utf8');
          runCmd = nativeBinary.cmd;
          runArgs = ['-B', pyPath];
        } else {
          const jsPath = resolveInsideWorkDir(workDir, 'main.mjs');
          await fs.promises.writeFile(jsPath, code, 'utf8');
          runCmd = nativeBinary.cmd;
          runArgs = [jsPath];
        }

        if (!nativeSpawnMissing) {
          if (safeTests.length > 0) {
            const runs = [];
            for (let i = 0; i < safeTests.length; i++) {
              const execRes = await runSubprocess(runCmd, runArgs, workDir, safeTests[i].input, CODE_TIMEOUT_MS);
              if (execRes.spawnErrorCode === 'ENOENT') {
                nativeSpawnMissing = true;
                nativeCapsCache = null;
                break;
              }
              runs.push(execRes);
            }
            if (!nativeSpawnMissing) {
              res.json(
                buildGradedResponse({
                  language: lang,
                  engine: nativeEngine,
                  engineLabel: lang === 'javascript' ? 'Native Node.js' : `Native (${nativeBinary.cmd})`,
                  safeTests,
                  runs,
                })
              );
              return;
            }
          } else {
            const singleRes = await runSubprocess(runCmd, runArgs, workDir, safeStdin, CODE_TIMEOUT_MS);
            if (singleRes.spawnErrorCode === 'ENOENT') {
              nativeSpawnMissing = true;
              nativeCapsCache = null;
            } else {
              const status = singleRes.timedOut ? 'TLE' : singleRes.exitCode !== 0 ? 'RE' : 'AC';
              res.json({
                language: lang,
                compiled: true,
                stdout: singleRes.stdout,
                stderr: singleRes.timedOut
                  ? 'Chương trình chạy quá 3.5 giây (có thể bị vòng lặp vô hạn).'
                  : singleRes.stderr,
                exitCode: singleRes.exitCode ?? (status === 'AC' ? 0 : 1),
                status,
                timeMs: singleRes.timeMs,
                engine: nativeEngine,
                engineLabel: lang === 'javascript' ? 'Native Node.js' : `Native (${nativeBinary.cmd})`,
              });
              return;
            }
          }
        }
      } catch (err) {
        console.warn(
          '[ScholarOS Code Runner] Native execution error, falling back to cloud/AI:',
          err instanceof Error ? err.message : String(err)
        );
      } finally {
        if (workDir) {
          await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
        }
      }
    }

    // LAYER 2: Wandbox Cloud Compiler for C++17 & Python 3 when native binary is unavailable
    if (lang === 'cpp' || lang === 'python') {
      const wandboxEngine: CodeEngine = lang === 'cpp' ? 'wandbox-gcc17' : 'wandbox-py3';
      try {
        if (safeTests.length > 0) {
          const runs: Array<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean; timeMs: number }> = [];
          let compilerUsed = '';

          for (let i = 0; i < safeTests.length; i++) {
            const wb = await runViaWandbox(lang, code, safeTests[i].input);
            compilerUsed = wb.compilerUsed;
            if (!wb.compiled) {
              res.json(
                buildCompileErrorResponse({
                  language: lang,
                  engine: wandboxEngine,
                  engineLabel: `Wandbox Cloud (${compilerUsed})`,
                  compileErr: wb.compileError || 'Lỗi biên dịch trên Wandbox.',
                  timeMs: wb.timeMs,
                  safeTests,
                })
              );
              return;
            }
            runs.push({
              stdout: wb.stdout,
              stderr: wb.stderr,
              exitCode: wb.exitCode,
              timedOut: wb.timedOut,
              timeMs: wb.timeMs,
            });
          }

          res.json(
            buildGradedResponse({
              language: lang,
              engine: wandboxEngine,
              engineLabel: `Wandbox Cloud (${compilerUsed})`,
              safeTests,
              runs,
            })
          );
          return;
        }

        const wb = await runViaWandbox(lang, code, safeStdin);
        if (!wb.compiled) {
          res.json(
            buildCompileErrorResponse({
              language: lang,
              engine: wandboxEngine,
              engineLabel: `Wandbox Cloud (${wb.compilerUsed})`,
              compileErr: wb.compileError || 'Lỗi biên dịch trên Wandbox.',
              timeMs: wb.timeMs,
              safeTests,
            })
          );
          return;
        }
        const status = wb.timedOut ? 'TLE' : wb.exitCode !== 0 ? 'RE' : 'AC';
        res.json({
          language: lang,
          compiled: true,
          stdout: wb.stdout,
          stderr: wb.timedOut ? 'Chương trình vượt giới hạn thời gian trên Wandbox.' : wb.stderr,
          exitCode: wb.exitCode,
          status,
          timeMs: wb.timeMs,
          engine: wandboxEngine,
          engineLabel: `Wandbox Cloud (${wb.compilerUsed})`,
        });
        return;
      } catch (err) {
        console.warn(
          `[ScholarOS Code Runner] Wandbox unavailable for ${lang}, switching to AI Sandbox:`,
          err instanceof Error ? err.message : String(err)
        );
      }
    }

    // LAYER 3: Gemini AI Sandbox Fallback (never returns raw ENOENT errors)
    const aiSandboxLabel =
      lang === 'cpp'
        ? 'AI Sandbox (mô phỏng C++17)'
        : lang === 'python'
          ? 'AI Sandbox (mô phỏng Python 3)'
          : 'AI Sandbox (mô phỏng JS)';
    const aiSandboxNotice =
      'Chạy bằng AI Sandbox (mô phỏng bởi Gemini) do máy chủ tạm không có trình biên dịch cục bộ & kết nối Wandbox.';

    try {
      const sim = await runViaAiSandbox(req, lang, code, safeStdin, safeTests);
      if (!sim.compiled) {
        res.json(
          buildCompileErrorResponse({
            language: lang,
            engine: 'ai-sandbox',
            engineLabel: aiSandboxLabel,
            notice: aiSandboxNotice,
            compileErr: sim.compileError || 'Lỗi cú pháp / biên dịch (phát hiện bởi AI Sandbox).',
            timeMs: sim.timeMs,
            safeTests,
          })
        );
        return;
      }

      if (safeTests.length > 0 && sim.testOutputs) {
        const perTestTime = Math.max(1, Math.round(sim.timeMs / safeTests.length));
        res.json(
          buildGradedResponse({
            language: lang,
            engine: 'ai-sandbox',
            engineLabel: aiSandboxLabel,
            notice: aiSandboxNotice,
            safeTests,
            runs: sim.testOutputs.map((r) => ({ ...r, timeMs: perTestTime })),
          })
        );
        return;
      }

      const single = sim.single || { stdout: '', stderr: '', exitCode: 0, timedOut: false };
      const status = single.timedOut ? 'TLE' : single.exitCode !== 0 ? 'RE' : 'AC';
      res.json({
        language: lang,
        compiled: true,
        stdout: single.stdout,
        stderr: single.stderr,
        exitCode: single.exitCode,
        status,
        timeMs: sim.timeMs,
        engine: 'ai-sandbox',
        engineLabel: aiSandboxLabel,
        notice: aiSandboxNotice,
      });
    } catch (err) {
      console.error('[ScholarOS Code Runner] All 3 layers failed:', err instanceof Error ? err.message : String(err));
      const fallbackMsg =
        'Trình biên dịch Cloud và AI Sandbox đang tạm bận một nhịp ☕ Anh thử bấm Chạy lại sau vài giây nhé 💛';
      res.json({
        language: lang,
        compiled: false,
        compileError: fallbackMsg,
        stdout: '',
        stderr: fallbackMsg,
        exitCode: 1,
        status: 'RE',
        timeMs: 1,
        engine: 'ai-sandbox',
        engineLabel: aiSandboxLabel,
        notice: aiSandboxNotice,
      });
    }
  });

  // ============================================================
  // Gemini Deep Research Agent (REST Interactions API)
  // ============================================================
  const DEEP_RESEARCH_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const DEEP_RESEARCH_API_REVISION = '2026-05-20';
  const DEEP_RESEARCH_STANDARD_AGENT = 'deep-research-preview-04-2026';
  const DEEP_RESEARCH_MAX_AGENT = 'deep-research-max-preview-04-2026';

  function getDeepResearchApiKeys(req: Request, bodyCustomKey?: unknown): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    const pushKeys = (raw?: string | null) => {
      for (const k of parseKeyList(raw || undefined)) {
        if (!seen.has(k)) {
          seen.add(k);
          out.push(k);
        }
      }
    };

    // Prioritize explicit customApiKey / x-custom-api-key if provided, alongside server env & standard x-gemini-api-key(s)
    if (typeof bodyCustomKey === 'string') {
      pushKeys(bodyCustomKey);
    }
    pushKeys(req.header('x-custom-api-key'));
    for (const k of getGeminiApiKeys(req)) {
      if (!seen.has(k)) {
        seen.add(k);
        out.push(k);
      }
    }
    return out;
  }

  function sanitizeDeepResearchError(raw: string, keys: string[]): string {
    let cleaned = raw || 'Không thể kết nối Gemini Deep Research Agent.';
    for (const k of keys) {
      if (k && k.length >= 6) {
        cleaned = cleaned.split(k).join('[REDACTED]');
      }
    }
    return cleaned.slice(0, 500);
  }

  function buildDeepResearchPrompt(params: {
    topic: string;
    subjectName?: string;
    outputFormat?: string;
    depth?: 'standard' | 'max';
  }): string {
    const { topic, subjectName, outputFormat, depth } = params;
    const subjectLine =
      subjectName && subjectName.trim() && subjectName.trim().toLowerCase() !== 'chung'
        ? `Môn học / lĩnh vực liên quan: ${subjectName.trim()}.`
        : 'Phạm vi: Nghiên cứu học thuật tổng quát / liên ngành.';
    const formatLine = outputFormat?.trim()
      ? `Kiểu báo cáo yêu cầu: ${outputFormat.trim()}.`
      : 'Kiểu báo cáo yêu cầu: Báo cáo học thuật có trích dẫn.';
    const depthInstruction =
      depth === 'max'
        ? 'Hãy thực hiện nghiên cứu chuyên sâu tối đa, đối chiếu nhiều nguồn học thuật và tài liệu kỹ thuật cập nhật, phân tích thấu đáo cả ưu/nhược điểm, trường hợp biên và dẫn chứng định lượng nếu có.'
        : 'Hãy nghiên cứu kỹ lưỡng, súc tích, có hệ thống và bám sát mục tiêu học tập đại học.';

    return [
      'Bạn là chuyên gia nghiên cứu học thuật. Hãy viết toàn bộ báo cáo bằng tiếng Việt chuẩn mực, rõ ràng, trình bày Markdown đẹp mắt (dùng LaTeX `$...$` / `$$...$$` cho công thức toán học nếu có, và bảng biểu Markdown khi so sánh).',
      '',
      `Đề tài nghiên cứu: "${topic.trim()}"`,
      subjectLine,
      formatLine,
      depthInstruction,
      '',
      'Yêu cầu cấu trúc báo cáo bắt buộc:',
      '1. **Mục lục tổng quan** & **Tóm tắt điều hành (Executive Summary)**.',
      '2. **Phân tích chuyên sâu theo từng luận điểm / chương mục rõ ràng** (có giải thích cơ chế, bản chất lý thuyết, công thức hoặc mã nguồn minh họa nếu liên quan).',
      '3. **Ví dụ cụ thể, bài toán/tình huống thực tế hoặc bảng so sánh trực quan**.',
      '4. **Điểm cần lưu ý / bẫy thường gặp & gợi ý hướng mở rộng**.',
      '5. **Danh sách nguồn tham khảo & trích dẫn uy tín** (ghi rõ tên tài liệu/tác giả/tổ chức và đường dẫn URL đầy đủ).',
    ].join('\n');
  }

  function extractTextFromParts(parts: unknown): string {
    if (typeof parts === 'string') return parts.trim();
    if (!Array.isArray(parts)) return '';
    return parts
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          if (obj.type === 'text' && typeof obj.text === 'string') return obj.text;
          if (typeof obj.text === 'string' && !obj.type) return obj.text;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n')
      .trim();
  }

  function formatToolCallProgress(step: Record<string, unknown>): string {
    const stepType = String(step.type || '').toLowerCase();
    const rawName =
      typeof step.name === 'string'
        ? step.name
        : typeof step.tool_name === 'string'
          ? step.tool_name
          : '';
    const args =
      (step.arguments && typeof step.arguments === 'object'
        ? (step.arguments as Record<string, unknown>)
        : step.args && typeof step.args === 'object'
          ? (step.args as Record<string, unknown>)
          : null);

    if (args) {
      const queries = args.queries;
      if (Array.isArray(queries) && queries.length > 0) {
        const firstQueries = queries
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .slice(0, 2);
        if (firstQueries.length > 0) {
          return `Tìm kiếm tài liệu: ${firstQueries.join(' · ')}`;
        }
      }
      if (typeof args.query === 'string' && args.query.trim()) {
        return `Tìm kiếm tài liệu: ${args.query.trim()}`;
      }
      const urls = args.urls;
      if (Array.isArray(urls) && urls.length > 0 && typeof urls[0] === 'string') {
        return `Đang đọc nguồn tham khảo: ${urls[0]}`;
      }
      if (typeof args.url === 'string' && args.url.trim()) {
        return `Đang đọc nguồn tham khảo: ${args.url.trim()}`;
      }
    }

    if (stepType.includes('search') || rawName.toLowerCase().includes('search')) {
      return 'Đang tra cứu tài liệu và đối chiếu nguồn trên web...';
    }
    if (stepType.includes('url') || rawName.toLowerCase().includes('url') || rawName.toLowerCase().includes('browse')) {
      return 'Đang đọc và trích xuất nội dung từ nguồn tham khảo...';
    }
    if (stepType.includes('code') || rawName.toLowerCase().includes('code')) {
      return 'Đang phân tích và kiểm chứng dữ liệu...';
    }
    if (rawName) {
      return `Đang chạy công cụ nghiên cứu (${rawName})...`;
    }
    return 'Đang thu thập thông tin bổ sung...';
  }

  function parseDeepResearchInteraction(data: Record<string, unknown>): {
    reportMarkdown: string;
    progressSteps: string[];
  } {
    const reportChunks: string[] = [];
    const progressSteps: string[] = [];
    const seenProgress = new Set<string>();

    const pushProgress = (line: string) => {
      const normalized = line.replace(/\s+/g, ' ').trim();
      if (!normalized) return;
      const clipped = normalized.length > 260 ? `${normalized.slice(0, 257)}...` : normalized;
      if (!seenProgress.has(clipped)) {
        seenProgress.add(clipped);
        progressSteps.push(clipped);
      }
    };

    const steps = Array.isArray(data.steps) ? data.steps : [];
    for (const rawStep of steps) {
      if (!rawStep || typeof rawStep !== 'object') continue;
      const step = rawStep as Record<string, unknown>;
      const stepType = String(step.type || '').toLowerCase();

      if (stepType === 'model_output') {
        const contentText = extractTextFromParts(step.content ?? step.parts ?? step.outputs);
        if (contentText) {
          reportChunks.push(contentText);
        } else if (typeof step.text === 'string' && step.text.trim()) {
          reportChunks.push(step.text.trim());
        }
        continue;
      }

      if (stepType === 'thought') {
        const summaryText =
          extractTextFromParts(step.summary) ||
          extractTextFromParts(step.content) ||
          (typeof step.text === 'string' ? step.text.trim() : '');
        if (summaryText) {
          const lines = summaryText
            .split(/\n+/)
            .map((l) => l.replace(/^[-*#>\s]+/, '').trim())
            .filter(Boolean);
          if (lines.length > 0) {
            pushProgress(lines[0]);
          }
        }
        continue;
      }

      if (
        stepType === 'tool_call' ||
        stepType.endsWith('_call') ||
        stepType === 'function_call'
      ) {
        pushProgress(formatToolCallProgress(step));
      }
    }

    let reportMarkdown = reportChunks.join('\n\n').trim();

    if (!reportMarkdown && typeof data.output_text === 'string' && data.output_text.trim()) {
      reportMarkdown = data.output_text.trim();
    }

    if (!reportMarkdown && Array.isArray(data.outputs)) {
      const outChunks: string[] = [];
      for (const item of data.outputs) {
        if (!item || typeof item !== 'object') continue;
        const obj = item as Record<string, unknown>;
        if (obj.type === 'text' && typeof obj.text === 'string' && obj.text.trim()) {
          outChunks.push(obj.text.trim());
        } else if (obj.type === 'thought') {
          const thoughtText = extractTextFromParts(obj.summary ?? obj.content ?? obj.text);
          if (thoughtText) pushProgress(thoughtText);
        } else {
          const nested = extractTextFromParts(obj.content ?? obj.parts);
          if (nested) outChunks.push(nested);
        }
      }
      reportMarkdown = outChunks.join('\n\n').trim();
    }

    return {
      reportMarkdown,
      progressSteps: progressSteps.slice(-18),
    };
  }

  app.post('/api/ai/deep-research/start', async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      topic?: string;
      subjectName?: string;
      depth?: 'standard' | 'max';
      outputFormat?: string;
      customApiKey?: string;
    };

    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    if (!topic) {
      res.status(400).json({ error: 'Vui lòng nhập đề tài cần nghiên cứu sâu.' });
      return;
    }

    const keys = getDeepResearchApiKeys(req, body.customApiKey);
    if (keys.length === 0) {
      res.status(400).json({
        error:
          'Chưa cấu hình Gemini API key. Hãy thêm khóa trong Cài đặt hoặc biến môi trường GEMINI_API_KEY.',
      });
      return;
    }

    const depth: 'standard' | 'max' = body.depth === 'max' ? 'max' : 'standard';
    const agent = depth === 'max' ? DEEP_RESEARCH_MAX_AGENT : DEEP_RESEARCH_STANDARD_AGENT;
    const inputPrompt = buildDeepResearchPrompt({
      topic,
      subjectName: body.subjectName,
      outputFormat: body.outputFormat,
      depth,
    });

    let lastStatus = 502;
    let lastError = 'Không thể khởi tạo phiên Gemini Deep Research.';

    for (const apiKey of keys) {
      try {
        const upstream = await fetch(DEEP_RESEARCH_API_BASE, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Api-Revision': DEEP_RESEARCH_API_REVISION,
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            agent,
            input: inputPrompt,
            agent_config: {
              type: 'deep-research',
              thinking_summaries: 'auto',
            },
            background: true,
          }),
        });

        const payload = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
        if (!upstream.ok) {
          lastStatus = upstream.status;
          const errObj = payload.error as Record<string, unknown> | string | undefined;
          const msg =
            typeof errObj === 'string'
              ? errObj
              : typeof errObj?.message === 'string'
                ? errObj.message
                : `Gemini Interactions API trả về lỗi ${upstream.status}.`;
          lastError = sanitizeDeepResearchError(msg, keys);
          if (upstream.status === 401 || upstream.status === 403 || upstream.status === 429) {
            continue;
          }
          res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502).json({
            error: lastError,
          });
          return;
        }

        const interactionId = typeof payload.id === 'string' ? payload.id : '';
        if (!interactionId) {
          res.status(502).json({
            error: 'Gemini Deep Research không trả về mã phiên (interaction id).',
          });
          return;
        }

        res.json({
          interactionId,
          status: typeof payload.status === 'string' ? payload.status : 'in_progress',
          agent,
        });
        return;
      } catch (err) {
        lastError = sanitizeDeepResearchError(
          err instanceof Error ? err.message : String(err),
          keys
        );
      }
    }

    res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({
      error: lastError,
    });
  });

  app.get('/api/ai/deep-research/status/:id', async (req: Request, res: Response) => {
    const interactionId = String(req.params.id || '').trim();
    if (!interactionId || interactionId.length > 256) {
      res.status(400).json({ error: 'Mã phiên nghiên cứu không hợp lệ.' });
      return;
    }

    const keys = getDeepResearchApiKeys(req);
    if (keys.length === 0) {
      res.status(400).json({
        error: 'Chưa cấu hình Gemini API key để kiểm tra tiến độ nghiên cứu.',
      });
      return;
    }

    let lastStatus = 502;
    let lastError = 'Không thể lấy trạng thái nghiên cứu sâu.';

    for (const apiKey of keys) {
      try {
        const upstream = await fetch(
          `${DEEP_RESEARCH_API_BASE}/${encodeURIComponent(interactionId)}`,
          {
            method: 'GET',
            headers: {
              'Api-Revision': DEEP_RESEARCH_API_REVISION,
              'x-goog-api-key': apiKey,
            },
          }
        );

        const payload = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
        if (!upstream.ok) {
          lastStatus = upstream.status;
          const errObj = payload.error as Record<string, unknown> | string | undefined;
          const msg =
            typeof errObj === 'string'
              ? errObj
              : typeof errObj?.message === 'string'
                ? errObj.message
                : `Lỗi kiểm tra tiến độ (${upstream.status}).`;
          lastError = sanitizeDeepResearchError(msg, keys);
          if (upstream.status === 401 || upstream.status === 403 || upstream.status === 429) {
            continue;
          }
          res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502).json({
            error: lastError,
          });
          return;
        }

        const { reportMarkdown, progressSteps } = parseDeepResearchInteraction(payload);
        res.json({
          interactionId,
          status: typeof payload.status === 'string' ? payload.status : 'in_progress',
          reportMarkdown,
          progressSteps,
          error: payload.error || payload.errors || null,
        });
        return;
      } catch (err) {
        lastError = sanitizeDeepResearchError(
          err instanceof Error ? err.message : String(err),
          keys
        );
      }
    }

    res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({
      error: lastError,
    });
  });

  app.post('/api/ai/deep-research/cancel/:id', async (req: Request, res: Response) => {
    const interactionId = String(req.params.id || '').trim();
    if (!interactionId || interactionId.length > 256) {
      res.status(400).json({ error: 'Mã phiên nghiên cứu không hợp lệ.' });
      return;
    }

    const body = (req.body || {}) as { customApiKey?: string };
    const keys = getDeepResearchApiKeys(req, body.customApiKey);
    if (keys.length === 0) {
      res.status(400).json({
        error: 'Chưa cấu hình Gemini API key để dừng phiên nghiên cứu.',
      });
      return;
    }

    let lastStatus = 502;
    let lastError = 'Không thể dừng phiên nghiên cứu sâu.';

    for (const apiKey of keys) {
      try {
        const upstream = await fetch(
          `${DEEP_RESEARCH_API_BASE}/${encodeURIComponent(interactionId)}/cancel`,
          {
            method: 'POST',
            headers: {
              'Api-Revision': DEEP_RESEARCH_API_REVISION,
              'x-goog-api-key': apiKey,
            },
          }
        );

        const payload = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
        if (!upstream.ok) {
          lastStatus = upstream.status;
          const errObj = payload.error as Record<string, unknown> | string | undefined;
          const msg =
            typeof errObj === 'string'
              ? errObj
              : typeof errObj?.message === 'string'
                ? errObj.message
                : `Lỗi khi dừng phiên nghiên cứu (${upstream.status}).`;
          lastError = sanitizeDeepResearchError(msg, keys);
          if (upstream.status === 401 || upstream.status === 403 || upstream.status === 429) {
            continue;
          }
          res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502).json({
            error: lastError,
          });
          return;
        }

        res.json({
          interactionId,
          status: typeof payload.status === 'string' ? payload.status : 'cancelled',
          cancelled: true,
        });
        return;
      } catch (err) {
        lastError = sanitizeDeepResearchError(
          err instanceof Error ? err.message : String(err),
          keys
        );
      }
    }

    res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({
      error: lastError,
    });
  });

  app.post('/api/ai/deep-research/study-pack', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        topic?: string;
        subjectName?: string;
        reportMarkdown?: string;
        userName?: string;
        companionName?: string;
      };

      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 400) : '';
      const subjectName =
        typeof body.subjectName === 'string' && body.subjectName.trim()
          ? body.subjectName.trim().slice(0, 120)
          : 'Chung';
      const rawReport =
        typeof body.reportMarkdown === 'string' ? body.reportMarkdown.trim() : '';

      if (!rawReport || rawReport.length < 40) {
        res.status(400).json({
          error: 'Báo cáo nghiên cứu chưa đủ nội dung để trích xuất Thẻ nhớ SM-2 và Quiz.',
        });
        return;
      }

      const trimmedReport = rawReport.slice(0, 28000);
      const schema = {
        type: Type.OBJECT,
        properties: {
          deckTitle: { type: Type.STRING },
          deckDescription: { type: Type.STRING },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                example: { type: Type.STRING },
                tags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['front', 'back'],
            },
          },
          quizTitle: { type: Type.STRING },
          quizQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['prompt', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['deckTitle', 'deckDescription', 'flashcards', 'quizTitle', 'quizQuestions'],
      };

      const systemInstruction = `${buildPersonaDirective(body.userName, body.companionName)}

NHIỆM VỤ CHUYỂN HÓA BÁO CÁO NGHIÊN CỨU SÂU THÀNH GÓI ÔN TẬP CHỦ ĐỘNG (SM-2 & QUIZ):
- Trích xuất đúng 100% kiến thức cốt lõi từ báo cáo nghiên cứu (không bịa số liệu hay khái niệm ngoài báo cáo).
- Sinh 6–8 Thẻ nhớ SM-2 sắc bén: mặt trước hỏi đúng trọng tâm/khái niệm/công thức/so sánh; mặt sau trả lời súc tích, chuẩn xác; kèm ví dụ hoặc ghi chú ứng dụng ngắn (nếu có).
- Sinh 5–6 câu hỏi Quiz trắc nghiệm chất lượng đại học: mỗi câu có đúng 4 phương án rõ ràng, chỉ 1 đáp án đúng (correctIndex từ 0 đến 3), và phần giải thích ngắn gọn lý do đúng/sai.
- Dùng tiếng Việt học thuật tự nhiên (giữ nguyên thuật ngữ tiếng Anh chuyên ngành, công thức LaTeX $...$ nếu có).`;

      const promptText = `Đề tài nghiên cứu: ${topic || 'Báo cáo nghiên cứu sâu'}
Môn học: ${subjectName}

NỘI DUNG BÁO CÁO NGHIÊN CỨU:
${trimmedReport}

Hãy tạo bộ Thẻ nhớ SM-2 và bộ câu hỏi Quiz trắc nghiệm chuẩn xác từ báo cáo trên theo đúng schema JSON.`;

      const result = await executeAI({
        req,
        requestedModel: 'gemini-4-neon',
        systemInstruction,
        promptText,
        geminiResponseSchema: schema,
      });

      const parsed = safeJsonParse<{
        deckTitle?: string;
        deckDescription?: string;
        flashcards?: Array<{
          front?: string;
          back?: string;
          example?: string;
          tags?: string[];
        }>;
        quizTitle?: string;
        quizQuestions?: Array<{
          prompt?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      }>(result.text, {});

      const flashcards = (Array.isArray(parsed.flashcards) ? parsed.flashcards : [])
        .map((c) => ({
          front: typeof c?.front === 'string' ? c.front.trim() : '',
          back: typeof c?.back === 'string' ? c.back.trim() : '',
          example: typeof c?.example === 'string' ? c.example.trim() : '',
          tags: Array.isArray(c?.tags)
            ? c.tags.filter((t): t is string => typeof t === 'string' && Boolean(t.trim())).slice(0, 4)
            : [],
        }))
        .filter((c) => c.front.length > 0 && c.back.length > 0)
        .slice(0, 12);

      const quizQuestions = (Array.isArray(parsed.quizQuestions) ? parsed.quizQuestions : [])
        .map((q) => {
          const opts = Array.isArray(q?.options)
            ? q.options
                .filter((o): o is string => typeof o === 'string' && Boolean(o.trim()))
                .map((o) => o.trim())
                .slice(0, 4)
            : [];
          const rawIdx = typeof q?.correctIndex === 'number' ? Math.floor(q.correctIndex) : 0;
          const correctIndex = Math.max(0, Math.min(Math.max(0, opts.length - 1), rawIdx));
          return {
            prompt: typeof q?.prompt === 'string' ? q.prompt.trim() : '',
            options: opts,
            correctIndex,
            explanation:
              typeof q?.explanation === 'string' && q.explanation.trim()
                ? q.explanation.trim()
                : 'Xem lại phần phân tích chi tiết trong báo cáo nghiên cứu.',
          };
        })
        .filter((q) => q.prompt.length > 0 && q.options.length >= 2)
        .slice(0, 10);

      if (flashcards.length === 0 && quizQuestions.length === 0) {
        res.status(502).json({
          error: 'Gemini 4 Neon chưa trích xuất được Thẻ nhớ hoặc Quiz từ báo cáo này. Anh thử lại nhé.',
        });
        return;
      }

      res.json({
        deckTitle:
          typeof parsed.deckTitle === 'string' && parsed.deckTitle.trim()
            ? parsed.deckTitle.trim()
            : `Nghiên cứu sâu · ${topic.slice(0, 60) || subjectName}`,
        deckDescription:
          typeof parsed.deckDescription === 'string' && parsed.deckDescription.trim()
            ? parsed.deckDescription.trim()
            : `Tổng hợp Thẻ nhớ SM-2 từ báo cáo Deep Research (${subjectName}).`,
        flashcards,
        quizTitle:
          typeof parsed.quizTitle === 'string' && parsed.quizTitle.trim()
            ? parsed.quizTitle.trim()
            : `Quiz: ${topic.slice(0, 64) || subjectName}`,
        quizQuestions,
        usedModel: result.usedModel,
        fallbackUsed: result.fallbackUsed,
        fallbackNotice: result.fallbackNotice,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/deep-research/study-pack');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // ============================================================================
  // C++ PRACTICE ARENA AI ENDPOINTS: Infinite Problem Generator & Step Tracer
  // ============================================================================
  const CPP_ARENA_TOPIC_LABELS: Record<string, string> = {
    basics: 'Biến, Toán tử & Rẽ nhánh (C++17 cơ bản)',
    'loops-func': 'Vòng lặp, Số học & Hàm (C++17)',
    'array-prefix': 'Mảng 1 chiều & Prefix Sum / Kadane (C++17)',
    'matrix-string-algo': 'Mảng 2 chiều, Chuỗi & Thuật toán tìm kiếm/sắp xếp (C++17)',
    'math-bit-rec': 'Số học, Thao tác Bit (Bitwise) & Đệ quy có nhớ (C++17)',
    'two-pointers-window': 'Hai con trỏ (Two Pointers) & Cửa sổ trượt (Sliding Window, C++17)',
    'strings-advanced': 'Chuỗi & Xử lý văn bản nâng cao / Số nguyên lớn (C++17)',
    'struct-stl': 'Struct, Sắp xếp tùy chỉnh & STL vector/map/set/stack (C++17)',
    'matrix-backtrack-dp': 'Ma trận nâng cao, Quay lui (Backtracking) & Quy hoạch động cơ bản (C++17)',
  };

  function resolveCppArenaKeys(req: Request, customApiKey?: string): string[] {
    const baseKeys = getGeminiApiKeys(req);
    const seen = new Set<string>(baseKeys);
    const out = [...baseKeys];
    if (typeof customApiKey === 'string' && customApiKey.trim()) {
      for (const k of parseKeyList(customApiKey)) {
        if (!seen.has(k)) {
          seen.add(k);
          out.push(k);
        }
      }
    }
    return out;
  }

  async function verifyCppSolutionOutputsWithGpp(
    solutionCode: string,
    testCases: Array<{ label: string; input: string; expectedOutput: string }>,
    sampleInput: string
  ): Promise<{
    verified: boolean;
    sampleOutput?: string;
    testCases: Array<{ label: string; input: string; expectedOutput: string }>;
  }> {
    try {
      const nativeCaps = await detectNativeCapabilities();
      if (!nativeCaps.cpp.available || !nativeCaps.cpp.cmd) {
        return { verified: false, testCases };
      }
      const workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'scholaros-cppgen-'));
      try {
        const sourcePath = resolveInsideWorkDir(workDir, 'solution.cpp');
        const binPath = resolveInsideWorkDir(workDir, 'solution');
        await fs.promises.writeFile(sourcePath, solutionCode, 'utf8');

        const compileRes = await runSubprocess(
          nativeCaps.cpp.cmd,
          ['-O2', '-std=c++17', sourcePath, '-o', binPath],
          workDir,
          '',
          CODE_COMPILE_TIMEOUT_MS
        );
        if (compileRes.exitCode !== 0 || compileRes.timedOut || compileRes.spawnErrorCode) {
          return { verified: false, testCases };
        }

        const verifiedTests: Array<{ label: string; input: string; expectedOutput: string }> = [];
        for (const tc of testCases) {
          const runRes = await runSubprocess(binPath, [], workDir, tc.input, 3000);
          if (!runRes.timedOut && runRes.exitCode === 0 && runRes.stdout.trim().length > 0) {
            verifiedTests.push({
              ...tc,
              expectedOutput: runRes.stdout.replace(/\r\n/g, '\n').trim(),
            });
          } else {
            verifiedTests.push(tc);
          }
        }

        let verifiedSampleOutput: string | undefined;
        const sampleRun = await runSubprocess(binPath, [], workDir, sampleInput, 3000);
        if (!sampleRun.timedOut && sampleRun.exitCode === 0 && sampleRun.stdout.trim().length > 0) {
          verifiedSampleOutput = sampleRun.stdout.replace(/\r\n/g, '\n').trim();
        }

        return {
          verified: true,
          sampleOutput: verifiedSampleOutput,
          testCases: verifiedTests,
        };
      } finally {
        await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
      }
    } catch {
      return { verified: false, testCases };
    }
  }

  app.post('/api/ai/cpp-problem', async (req: Request, res: Response) => {
    try {
      const { topic, difficulty, weakFocus, customApiKey } = (req.body || {}) as {
        topic?: string;
        difficulty?: string;
        weakFocus?: string;
        customApiKey?: string;
      };

      const safeTopic =
        typeof topic === 'string' && topic in CPP_ARENA_TOPIC_LABELS ? topic : 'array-prefix';
      const safeDifficulty: 'easy' | 'medium' | 'hard' =
        difficulty === 'easy' || difficulty === 'hard' || difficulty === 'medium'
          ? difficulty
          : 'medium';
      const safeWeakFocus =
        typeof weakFocus === 'string' ? weakFocus.trim().slice(0, 300) : '';

      const geminiKeys = resolveCppArenaKeys(req, customApiKey);
      if (geminiKeys.length === 0) {
        throw new Error('GEMINI_NOT_CONFIGURED');
      }

      const diffLabel =
        safeDifficulty === 'easy'
          ? 'Cơ bản (Dễ)'
          : safeDifficulty === 'hard'
            ? 'Nâng cao (Khó)'
            : 'Trung bình (Vừa)';

      const problemSchema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          statement: { type: Type.STRING },
          inputFormat: { type: Type.STRING },
          outputFormat: { type: Type.STRING },
          constraints: { type: Type.STRING },
          starterCode: { type: Type.STRING },
          sampleInput: { type: Type.STRING },
          sampleOutput: { type: Type.STRING },
          testCases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                input: { type: Type.STRING },
                expectedOutput: { type: Type.STRING },
              },
              required: ['label', 'input', 'expectedOutput'],
            },
          },
          hints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          solutionCode: { type: Type.STRING },
          complexity: { type: Type.STRING },
        },
        required: [
          'title',
          'statement',
          'inputFormat',
          'outputFormat',
          'constraints',
          'starterCode',
          'sampleInput',
          'sampleOutput',
          'testCases',
          'hints',
          'solutionCode',
          'complexity',
        ],
      };

      const systemInstruction = `Bạn là giảng viên Khoa học Máy tính & huấn luyện viên lập trình thi đấu C++17 xuất sắc.
Hãy sáng tác MỘT bài tập lập trình C++17 hoàn toàn MỚI, thực chiến, chuẩn đề thi đại học / phỏng vấn thuật toán.

QUY TẮC BẮT BUỘC:
1. Chỉ dùng C++17 thuần chuẩn (thư viện chuẩn <iostream>, <vector>, <string>, <algorithm>, <cmath>, <iomanip>, <map>...), KHÔNG dùng bits/stdc++.h.
2. Đề bài rõ ràng bằng tiếng Việt chuẩn mực, có thể dùng KaTeX inline $...$ cho công thức toán học.
3. Input/Output hoàn toàn xác định (deterministic, chỉ có 1 đáp án duy nhất cho mỗi input), dùng ASCII sạch trong test case.
4. Cung cấp ĐÚNG 5 test case chấm tự động đa dạng (gồm test mẫu, test thường, và ít nhất 2 trường hợp biên: số nhỏ nhất/âm/trùng lặp/tràn int nếu phù hợp).
5. Tự tính tay và kiểm chứng 100% chính xác expectedOutput của cả 5 test case và sampleOutput sao cho khớp tuyệt đối với solutionCode.
6. starterCode có khung #include <iostream> và hàm main() đọc dữ liệu đầu vào + comment // TODO rõ ràng.
7. Cung cấp ĐÚNG 3 gợi ý (hints) mở dần từ tư duy → công thức/cấu trúc dữ liệu → chi tiết tránh bẫy biên.
8. complexity ghi rõ dạng "Thời gian $O(...)$, Bộ nhớ $O(...)$".`;

      const promptText = `Hãy tạo 1 bài tập C++17 mới theo yêu cầu:
- Chủ đề: ${CPP_ARENA_TOPIC_LABELS[safeTopic]}
- Độ khó: ${diffLabel}
${safeWeakFocus ? `- Trọng tâm muốn luyện thêm: ${safeWeakFocus}` : '- Tạo tình huống mới mẻ, tránh trùng các bài quá nhàm chán như tính tổng a+b.'}
- Mã ngẫu nhiên đổi bài: ${Date.now() % 100000}`;

      const candidatePool: GeminiPoolModel[] = ['gemini-4-neon', 'gemini-4-carbon', 'gemini-helium'];
      let rawText = '';
      let usedModel: GeminiPoolModel = 'gemini-4-neon';
      let lastError: unknown = null;

      for (const candidateModel of candidatePool) {
        let succeeded = false;
        for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
          const client = createGeminiClient(geminiKeys[keyIdx]);
          try {
            const response = await client.models.generateContent({
              model: candidateModel,
              contents: promptText,
              config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: problemSchema,
              },
            });
            rawText = response.text || '';
            if (rawText.trim()) {
              usedModel = candidateModel;
              succeeded = true;
              break;
            }
          } catch (err) {
            lastError = err;
            if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
              continue;
            }
            if (isTransientServerOrNetworkError(err)) {
              await sleep(600);
              continue;
            }
            break;
          }
        }
        if (succeeded) break;
      }

      if (!rawText.trim()) {
        throw lastError || new Error('CPP_PROBLEM_GEN_FAILED');
      }

      const parsed = safeJsonParse<Record<string, unknown>>(rawText, {});
      const title = typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : '';
      const statement =
        typeof parsed.statement === 'string' && parsed.statement.trim() ? parsed.statement.trim() : '';
      const solutionCode =
        typeof parsed.solutionCode === 'string' && parsed.solutionCode.trim()
          ? parsed.solutionCode.trim()
          : '';
      const rawTests = Array.isArray(parsed.testCases) ? parsed.testCases : [];
      const cleanedTests = rawTests
        .filter((tc): tc is Record<string, unknown> => Boolean(tc && typeof tc === 'object'))
        .map((tc, idx) => ({
          label:
            typeof tc.label === 'string' && tc.label.trim()
              ? tc.label.trim().slice(0, 80)
              : `Test #${idx + 1}`,
          input: typeof tc.input === 'string' ? tc.input.replace(/\r\n/g, '\n') : '',
          expectedOutput:
            typeof tc.expectedOutput === 'string'
              ? tc.expectedOutput.replace(/\r\n/g, '\n').trim()
              : '',
        }))
        .filter((tc) => tc.expectedOutput.length > 0)
        .slice(0, 6);

      if (!title || !statement || !solutionCode || cleanedTests.length === 0) {
        res.status(502).json({
          error: 'AI trả về cấu trúc bài tập chưa đầy đủ. Anh bấm sinh bài lại giúp em nhé 💛',
        });
        return;
      }

      const sampleInput =
        typeof parsed.sampleInput === 'string' && parsed.sampleInput.trim()
          ? parsed.sampleInput.replace(/\r\n/g, '\n')
          : cleanedTests[0].input;
      let sampleOutput =
        typeof parsed.sampleOutput === 'string' && parsed.sampleOutput.trim()
          ? parsed.sampleOutput.replace(/\r\n/g, '\n').trim()
          : cleanedTests[0].expectedOutput;

      // Ground-truth verify all test outputs via native g++ when available
      const verification = await verifyCppSolutionOutputsWithGpp(
        solutionCode,
        cleanedTests,
        sampleInput
      );
      if (verification.verified && verification.sampleOutput) {
        sampleOutput = verification.sampleOutput;
      }

      const rawHints = Array.isArray(parsed.hints)
        ? parsed.hints
            .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
            .map((h) => h.trim())
            .slice(0, 3)
        : [];
      const hints =
        rawHints.length >= 3
          ? rawHints
          : [
              ...rawHints,
              'Đọc kỹ định dạng Input/Output và kiểm tra kiểu dữ liệu `long long` để tránh tràn số.',
              'Thử chạy tay với bộ test mẫu trước khi cài đặt toàn bộ thuật toán.',
              'Kiểm tra các trường hợp biên như $n = 0$, $n = 1$, số âm hoặc giá trị trùng lặp.',
            ].slice(0, 3);

      const starterCode =
        typeof parsed.starterCode === 'string' && parsed.starterCode.trim()
          ? parsed.starterCode.trim()
          : `#include <iostream>\nusing namespace std;\n\nint main() {\n    // TODO: Viết lời giải C++17 của bạn\n    return 0;\n}\n`;

      res.json({
        problem: {
          id: `cpp-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          topic: safeTopic,
          difficulty: safeDifficulty,
          statement,
          inputFormat:
            typeof parsed.inputFormat === 'string' && parsed.inputFormat.trim()
              ? parsed.inputFormat.trim()
              : 'Đọc dữ liệu từ thiết bị nhập chuẩn (stdin).',
          outputFormat:
            typeof parsed.outputFormat === 'string' && parsed.outputFormat.trim()
              ? parsed.outputFormat.trim()
              : 'In kết quả ra thiết bị xuất chuẩn (stdout).',
          constraints:
            typeof parsed.constraints === 'string' && parsed.constraints.trim()
              ? parsed.constraints.trim()
              : 'Thời gian chạy tối đa 1 giây, chuẩn C++17.',
          starterCode,
          sampleInput,
          sampleOutput,
          testCases: verification.testCases,
          hints,
          solutionCode,
          complexity:
            typeof parsed.complexity === 'string' && parsed.complexity.trim()
              ? parsed.complexity.trim()
              : 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
          isAiGenerated: true,
          createdAt: new Date().toISOString(),
        },
        verifiedByGpp: verification.verified,
        usedModel,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/cpp-problem');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/cpp-trace', async (req: Request, res: Response) => {
    try {
      const { code, sampleInput, customApiKey } = (req.body || {}) as {
        code?: string;
        sampleInput?: string;
        customApiKey?: string;
      };

      if (typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ error: 'Anh cần nhập mã nguồn C++ trước khi mô phỏng từng bước nhé.' });
        return;
      }

      const safeCode = code.slice(0, 16000);
      const safeInput = typeof sampleInput === 'string' ? sampleInput.slice(0, 4000) : '';
      const geminiKeys = resolveCppArenaKeys(req, customApiKey);
      if (geminiKeys.length === 0) {
        throw new Error('GEMINI_NOT_CONFIGURED');
      }

      const codeLines = safeCode.replace(/\r\n/g, '\n').split('\n');
      const numberedCode = codeLines
        .map((lineText, idx) => `${String(idx + 1).padStart(2, ' ')} | ${lineText}`)
        .join('\n');

      const isComplexCode =
        codeLines.length > 36 ||
        /(vector<vector|binary|mid\s*=|while\s*\([^)]*while|for\s*\([^)]*for)/i.test(safeCode);
      const primaryModel: GeminiPoolModel = isComplexCode ? 'gemini-4-neon' : 'gemini-helium';
      const candidatePool: GeminiPoolModel[] = [
        primaryModel,
        ...GEMINI_FALLBACK_POOL.filter((m) => m !== primaryModel),
      ];

      const traceSchema = {
        type: Type.OBJECT,
        properties: {
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                line: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                variables: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      value: { type: Type.STRING },
                    },
                    required: ['name', 'value'],
                  },
                },
                outputSoFar: { type: Type.STRING },
                arraySnapshot: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    values: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    highlightIndex: { type: Type.INTEGER },
                  },
                  required: ['name', 'values'],
                },
              },
              required: ['line', 'explanation', 'variables', 'outputSoFar'],
            },
          },
        },
        required: ['steps'],
      };

      const systemInstruction = `Bạn là trình mô phỏng thực thi từng bước (C++17 Execution Tracer) siêu chính xác cho sinh viên CNTT.
Hãy mô phỏng chương trình C++17 chạy từng bước với dữ liệu đầu vào (stdin) đã cho.

QUY TẮC QUAN TRỌNG:
1. Trả về mảng "steps" gồm 6 đến 22 bước then chốt (nếu vòng lặp quá dài, tóm tắt các vòng đầu/giữa/cuối quan trọng nhất để dễ quan sát mà vẫn giữ đúng giá trị thực tế).
2. "line" phải là số dòng CHÍNH XÁC (1-indexed) theo bảng mã đã đánh số.
3. "explanation" viết bằng tiếng Việt ngắn gọn, rõ bản chất (1 câu giải thích điều gì vừa thay đổi ở dòng này: gán biến, kiểm tra điều kiện, cập nhật mảng, hay in ra màn hình).
4. "variables" liệt kê toàn bộ biến cục bộ đang tồn tại cùng giá trị chính xác tại thời điểm SAU KHI thực thi dòng đó.
5. "outputSoFar" là toàn bộ nội dung stdout đã in ra tính đến bước này (chuỗi rỗng "" nếu chưa in gì).
6. Nếu chương trình có dùng mảng 1 chiều / vector / chuỗi đang duyệt theo chỉ số, BẮT BUỘC điền "arraySnapshot" gồm tên mảng ("name"), danh sách giá trị ("values", tối đa 16 phần tử), và chỉ số đang thao tác ("highlightIndex", 0-indexed, hoặc -1 nếu chưa trỏ vào phần tử nào). Nếu không có mảng, bỏ qua trường "arraySnapshot".`;

      const promptText = `Mã nguồn C++17 (đã đánh số dòng):
\`\`\`cpp
${numberedCode}
\`\`\`

Dữ liệu đầu vào (stdin):
\`\`\`
${safeInput || '(không có input)'}
\`\`\`

Hãy trả về JSON mô phỏng từng bước chạy thật chính xác.`;

      let rawText = '';
      let usedModel: GeminiPoolModel = primaryModel;
      let lastError: unknown = null;

      for (const candidateModel of candidatePool) {
        let succeeded = false;
        for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
          const client = createGeminiClient(geminiKeys[keyIdx]);
          try {
            const response = await client.models.generateContent({
              model: candidateModel,
              contents: promptText,
              config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: traceSchema,
              },
            });
            rawText = response.text || '';
            if (rawText.trim()) {
              usedModel = candidateModel;
              succeeded = true;
              break;
            }
          } catch (err) {
            lastError = err;
            if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
              continue;
            }
            if (isTransientServerOrNetworkError(err)) {
              await sleep(500);
              continue;
            }
            break;
          }
        }
        if (succeeded) break;
      }

      if (!rawText.trim()) {
        throw lastError || new Error('CPP_TRACE_FAILED');
      }

      const parsed = safeJsonParse<{ steps?: unknown[] }>(rawText, { steps: [] });
      const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];

      const normalizedSteps = rawSteps
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .slice(0, 30)
        .map((step) => {
          const lineNum =
            typeof step.line === 'number' && Number.isFinite(step.line)
              ? Math.max(1, Math.min(codeLines.length, Math.round(step.line)))
              : 1;
          const explanation =
            typeof step.explanation === 'string' && step.explanation.trim()
              ? step.explanation.trim()
              : 'Thực thi câu lệnh.';
          const variablesRecord: Record<string, string> = {};
          if (Array.isArray(step.variables)) {
            for (const entry of step.variables) {
              if (entry && typeof entry === 'object') {
                const obj = entry as { name?: unknown; value?: unknown };
                const k = typeof obj.name === 'string' ? obj.name.trim() : '';
                if (k) {
                  variablesRecord[k] =
                    typeof obj.value === 'string' ? obj.value : String(obj.value ?? '');
                }
              }
            }
          } else if (step.variables && typeof step.variables === 'object') {
            for (const [k, v] of Object.entries(step.variables as Record<string, unknown>)) {
              variablesRecord[k] = typeof v === 'string' ? v : String(v ?? '');
            }
          }

          const outputSoFar = typeof step.outputSoFar === 'string' ? step.outputSoFar : '';

          let arraySnapshot:
            | { name: string; values: string[]; highlightIndex?: number }
            | undefined;
          if (step.arraySnapshot && typeof step.arraySnapshot === 'object') {
            const snap = step.arraySnapshot as {
              name?: unknown;
              values?: unknown;
              highlightIndex?: unknown;
            };
            const snapName = typeof snap.name === 'string' ? snap.name.trim() : '';
            const snapValues = Array.isArray(snap.values)
              ? snap.values.slice(0, 20).map((v) => String(v))
              : [];
            if (snapName && snapValues.length > 0) {
              const hi =
                typeof snap.highlightIndex === 'number' &&
                Number.isInteger(snap.highlightIndex) &&
                snap.highlightIndex >= 0 &&
                snap.highlightIndex < snapValues.length
                  ? snap.highlightIndex
                  : undefined;
              arraySnapshot = {
                name: snapName,
                values: snapValues,
                ...(hi !== undefined ? { highlightIndex: hi } : {}),
              };
            }
          }

          return {
            line: lineNum,
            explanation,
            variables: variablesRecord,
            outputSoFar,
            ...(arraySnapshot ? { arraySnapshot } : {}),
          };
        });

      if (normalizedSteps.length === 0) {
        res.status(502).json({
          error: 'Chưa thể tạo các bước mô phỏng cho đoạn mã này. Anh kiểm tra lại cú pháp rồi thử lại nhé.',
        });
        return;
      }

      res.json({
        steps: normalizedSteps,
        usedModel,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/cpp-trace');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // Pro Study Pack Ingestion Helpers: Office (.docx/.pptx) ZIP/XML & SSRF-safe URL fetch
  // =========================================================================
  const DOCX_MIME =
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const PPTX_MIME =
    'application/vnd.openxmlformats-officedocument.presentationml.presentation';

  function decodeXmlEntities(raw: string): string {
    return raw
      .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : '';
      })
      .replace(/&#([0-9]+);/g, (_m, dec: string) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : '';
      })
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&');
  }

  function readZipEntries(buffer: Buffer): Map<string, Buffer> {
    if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) {
      throw new Error('INVALID_ZIP_SIGNATURE');
    }

    // Locate End of Central Directory (EOCD: 0x06054b50) scanning backward up to 65KB + 22
    const minEocdPos = Math.max(0, buffer.length - 65557);
    let eocdPos = -1;
    for (let i = buffer.length - 22; i >= minEocdPos; i--) {
      if (buffer.readUInt32LE(i) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos < 0) {
      throw new Error('INVALID_ZIP_EOCD');
    }

    const totalEntries = buffer.readUInt16LE(eocdPos + 10);
    const cdSize = buffer.readUInt32LE(eocdPos + 12);
    const cdOffset = buffer.readUInt32LE(eocdPos + 16);

    if (totalEntries === 0 || totalEntries > 1500 || cdOffset + cdSize > buffer.length) {
      throw new Error('INVALID_ZIP_CENTRAL_DIR');
    }

    const MAX_ENTRY_BYTES = 4 * 1024 * 1024;
    const MAX_TOTAL_UNCOMPRESSED = 14 * 1024 * 1024;
    let totalExtractedBytes = 0;

    const entries = new Map<string, Buffer>();
    let offset = cdOffset;

    for (let i = 0; i < totalEntries && offset + 46 <= buffer.length; i++) {
      if (buffer.readUInt32LE(offset) !== 0x02014b50) {
        break;
      }
      const generalFlags = buffer.readUInt16LE(offset + 8);
      const compressionMethod = buffer.readUInt16LE(offset + 10);
      const compressedSize = buffer.readUInt32LE(offset + 20);
      const uncompressedSize = buffer.readUInt32LE(offset + 24);
      const nameLen = buffer.readUInt16LE(offset + 28);
      const extraLen = buffer.readUInt16LE(offset + 30);
      const commentLen = buffer.readUInt16LE(offset + 32);
      const localHeaderOffset = buffer.readUInt32LE(offset + 42);

      const entryName = buffer.toString('utf8', offset + 46, offset + 46 + nameLen);
      offset += 46 + nameLen + extraLen + commentLen;

      // Only decompress relevant XML entries to stay fast & safe
      const isTargetXml =
        entryName.endsWith('.xml') &&
        (entryName.startsWith('word/') || entryName.startsWith('ppt/'));
      if (!isTargetXml) continue;

      if ((generalFlags & 0x1) !== 0) {
        throw new Error('ENCRYPTED_OFFICE_FILE');
      }
      if (uncompressedSize > MAX_ENTRY_BYTES || totalExtractedBytes + uncompressedSize > MAX_TOTAL_UNCOMPRESSED) {
        continue;
      }

      if (localHeaderOffset + 30 > buffer.length) continue;
      if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

      const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = dataStart + compressedSize;
      if (dataEnd > buffer.length) {
        throw new Error('CORRUPT_ZIP_ENTRY');
      }

      const compressedSlice = buffer.subarray(dataStart, dataEnd);
      let rawData: Buffer;
      if (compressionMethod === 0) {
        rawData = Buffer.from(compressedSlice);
      } else if (compressionMethod === 8) {
        rawData = zlib.inflateRawSync(compressedSlice, { maxOutputLength: MAX_ENTRY_BYTES });
      } else {
        continue;
      }

      totalExtractedBytes += rawData.length;
      if (totalExtractedBytes > MAX_TOTAL_UNCOMPRESSED) {
        break;
      }
      entries.set(entryName, rawData);
    }

    return entries;
  }

  function extractDocxXmlParagraphs(xml: string): string {
    const paragraphs: string[] = [];
    const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/gi;
    let pMatch: RegExpExecArray | null;

    while ((pMatch = pRegex.exec(xml)) !== null) {
      const pContent = pMatch[1];
      const normalized = pContent
        .replace(/<w:tab\b[^>]*\/>/gi, '\t')
        .replace(/<w:(?:br|cr)\b[^>]*\/>/gi, '\n');

      const tokens: string[] = [];
      const tRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<m:t\b[^>]*>([\s\S]*?)<\/m:t>/gi;
      let tMatch: RegExpExecArray | null;
      while ((tMatch = tRegex.exec(normalized)) !== null) {
        const piece = tMatch[1] ?? tMatch[2] ?? '';
        if (piece) tokens.push(decodeXmlEntities(piece));
      }

      const line = tokens.join('').replace(/[ \t]+/g, ' ').trim();
      if (line) {
        paragraphs.push(line);
      }
    }

    if (paragraphs.length === 0) {
      // Fallback: strip all XML tags if non-standard docx layout
      const stripped = decodeXmlEntities(xml.replace(/<[^>]+>/g, ' '))
        .replace(/\s+/g, ' ')
        .trim();
      return stripped;
    }
    return paragraphs.join('\n');
  }

  function extractPptxSlideXml(xml: string): string {
    const paragraphs: string[] = [];
    const pRegex = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/gi;
    let pMatch: RegExpExecArray | null;

    while ((pMatch = pRegex.exec(xml)) !== null) {
      const pContent = pMatch[1].replace(/<a:br\b[^>]*\/>/gi, '\n');
      const tokens: string[] = [];
      const tRegex = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/gi;
      let tMatch: RegExpExecArray | null;
      while ((tMatch = tRegex.exec(pContent)) !== null) {
        const piece = tMatch[1] ?? '';
        if (piece) tokens.push(decodeXmlEntities(piece));
      }
      const line = tokens.join('').replace(/[ \t]+/g, ' ').trim();
      if (line) paragraphs.push(line);
    }

    return paragraphs.join('\n');
  }

  function extractTextFromOfficeZip(
    buffer: Buffer,
    kind: 'docx' | 'pptx',
    fileName: string
  ): string {
    let entries: Map<string, Buffer>;
    try {
      entries = readZipEntries(buffer);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'ENCRYPTED_OFFICE_FILE') {
        throw new Error(
          `Tệp "${fileName}" đang đặt mật khẩu bảo vệ nên máy chủ không giải mã được. Anh gỡ mật khẩu rồi tải lên lại nhé.`
        );
      }
      throw new Error(
        `Tệp "${fileName}" bị hỏng hoặc không đúng định dạng ${kind === 'docx' ? 'Word (.docx)' : 'PowerPoint (.pptx)'}. Anh kiểm tra lại tệp rồi thử lại nhé.`
      );
    }

    if (kind === 'docx') {
      const docXml = entries.get('word/document.xml')?.toString('utf8');
      if (!docXml) {
        throw new Error(
          `Không tìm thấy nội dung văn bản trong tệp Word "${fileName}". Anh kiểm tra xem tệp có phải chuẩn .docx không nhé.`
        );
      }
      const sections: string[] = [extractDocxXmlParagraphs(docXml)];
      const footnotesXml = entries.get('word/footnotes.xml')?.toString('utf8');
      if (footnotesXml) {
        const fnText = extractDocxXmlParagraphs(footnotesXml);
        if (fnText) sections.push(`--- Ghi chú cuối trang ---\n${fnText}`);
      }
      const combined = sections.filter(Boolean).join('\n\n').trim();
      if (!combined) {
        throw new Error(
          `Tệp Word "${fileName}" không chứa văn bản đọc được (có thể toàn bộ chỉ là ảnh nhúng). Anh hãy xuất sang PDF hoặc tải ảnh chụp trực tiếp nhé.`
        );
      }
      return combined;
    }

    // PPTX: sort slide1.xml, slide2.xml, ... numerically
    const slideNames = Array.from(entries.keys())
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
        return na - nb;
      });

    if (slideNames.length === 0) {
      throw new Error(
        `Không tìm thấy slide nào trong tệp PowerPoint "${fileName}". Anh kiểm tra xem tệp có đúng chuẩn .pptx không nhé.`
      );
    }

    const slideBlocks: string[] = [];
    for (const sName of slideNames) {
      const slideNum = sName.match(/slide(\d+)\.xml/i)?.[1] || '?';
      const sXml = entries.get(sName)?.toString('utf8') || '';
      const slideText = extractPptxSlideXml(sXml);

      const noteName = `ppt/notesSlides/notesSlide${slideNum}.xml`;
      const noteXml = entries.get(noteName)?.toString('utf8') || '';
      const noteText = noteXml ? extractPptxSlideXml(noteXml) : '';

      const partsForSlide = [
        slideText,
        noteText ? `[Ghi chú giảng viên]: ${noteText}` : '',
      ].filter(Boolean);

      if (partsForSlide.length > 0) {
        slideBlocks.push(`### Slide ${slideNum}\n${partsForSlide.join('\n')}`);
      }
    }

    const combinedSlides = slideBlocks.join('\n\n').trim();
    if (!combinedSlides) {
      throw new Error(
        `Tệp PowerPoint "${fileName}" không có văn bản đọc được trong các slide (có thể slide chỉ chứa hình ảnh). Anh hãy xuất PDF hoặc chụp ảnh slide nhé.`
      );
    }
    return combinedSlides;
  }

  function isPrivateOrReservedIpv4(ip: string): boolean {
    const parts = ip.split('.').map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  function isPrivateOrReservedIp(ipRaw: string): boolean {
    const ip = ipRaw.trim().toLowerCase();
    const version = net.isIP(ip);
    if (version === 4) {
      return isPrivateOrReservedIpv4(ip);
    }
    if (version === 6) {
      if (ip === '::' || ip === '::1') return true;
      // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
      const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
      if (mapped) {
        return isPrivateOrReservedIpv4(mapped[1]);
      }
      // Unique local fc00::/7 (fc.. / fd..), link-local fe80::/10 (fe8.. / fe9.. / fea.. / feb..), multicast ff00::/8
      if (/^(fc|fd|ff)/i.test(ip) || /^fe[89ab]/i.test(ip)) {
        return true;
      }
      return false;
    }
    return true;
  }

  async function validatePublicHttpUrl(rawInput: string): Promise<{
    parsed: URL;
    fetchUrl: string;
    isGoogleDoc: boolean;
  }> {
    let parsed: URL;
    try {
      parsed = new URL(rawInput.trim());
    } catch {
      throw new Error('Đường dẫn URL không hợp lệ. Anh hãy dán link đầy đủ bắt đầu bằng https:// hoặc http:// nhé.');
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Chỉ hỗ trợ đường dẫn công khai dạng http:// hoặc https://.');
    }
    if (parsed.username || parsed.password) {
      throw new Error('Không hỗ trợ URL có thông tin đăng nhập nhúng sẵn.');
    }
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      throw new Error('Chỉ cho phép truy cập cổng web tiêu chuẩn (80/443).');
    }

    const hostLower = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (
      !hostLower ||
      hostLower === 'localhost' ||
      hostLower.endsWith('.localhost') ||
      hostLower.endsWith('.local') ||
      hostLower.endsWith('.internal') ||
      hostLower === 'metadata.google.internal' ||
      hostLower === 'metadata' ||
      hostLower === '0.0.0.0'
    ) {
      throw new Error('Không được phép truy cập địa chỉ nội bộ hoặc localhost vì lý do bảo mật.');
    }

    // Direct IP literal check
    if (net.isIP(hostLower)) {
      if (isPrivateOrReservedIp(hostLower)) {
        throw new Error('Không được phép truy cập địa chỉ IP nội bộ / mạng riêng.');
      }
    } else {
      // DNS lookup & verify every resolved record is a public IP (SSRF protection)
      let records: Array<{ address: string; family: number }>;
      try {
        records = await dns.lookup(hostLower, { all: true });
      } catch {
        throw new Error(`Không phân giải được tên miền "${hostLower}". Anh kiểm tra lại link nhé.`);
      }
      if (!records || records.length === 0) {
        throw new Error(`Không tìm thấy máy chủ công khai cho "${hostLower}".`);
      }
      for (const rec of records) {
        if (isPrivateOrReservedIp(rec.address)) {
          throw new Error('Đường dẫn trỏ tới địa chỉ mạng nội bộ nên máy chủ từ chối tải vì lý do bảo mật.');
        }
      }
    }

    // Smart Google Docs public export conversion
    let fetchUrl = parsed.toString();
    let isGoogleDoc = false;
    if (hostLower === 'docs.google.com') {
      const docMatch = /^\/document\/d\/([a-zA-Z0-9_-]{10,})/.exec(parsed.pathname);
      if (docMatch) {
        fetchUrl = `https://docs.google.com/document/d/${docMatch[1]}/export?format=txt`;
        isGoogleDoc = true;
      }
    }

    return { parsed, fetchUrl, isGoogleDoc };
  }

  function extractCleanTextFromHtml(html: string): { title?: string; text: string } {
    const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    const title = titleMatch
      ? decodeXmlEntities(titleMatch[1]).replace(/\s+/g, ' ').trim().slice(0, 160)
      : undefined;

    // Prefer <article> or <main> if substantial
    let target = html;
    const articleMatch = /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(html);
    const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
    if (articleMatch && articleMatch[1].length > 400) {
      target = articleMatch[1];
    } else if (mainMatch && mainMatch[1].length > 400) {
      target = mainMatch[1];
    }

    const stripped = target
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|iframe|canvas|nav|footer|aside|form)\b[^>]*>[\s\S]*?<\/\1>/gi, '\n')
      .replace(/<(h[1-6]|p|div|section|li|tr|blockquote|pre|br|hr)\b[^>]*>/gi, '\n')
      .replace(/<\/(h[1-6]|p|div|section|li|tr|blockquote|pre)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');

    const decoded = decodeXmlEntities(stripped)
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return { title, text: decoded };
  }

  async function fetchCleanTextFromPublicUrl(rawUrl: string): Promise<{
    text: string;
    title?: string;
    finalUrl: string;
  }> {
    let currentUrl = rawUrl;
    const MAX_REDIRECTS = 3;
    const MAX_BODY_BYTES = 2 * 1024 * 1024;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const validated = await validatePublicHttpUrl(currentUrl);
        const res = await fetch(validated.fetchUrl, {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': 'ScholarOS-StudyPackFetcher/1.0 (+https://scholaros.local)',
            Accept: 'text/html, text/plain, text/markdown, application/xhtml+xml;q=0.9, */*;q=0.1',
            'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
          },
        });

        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers.get('location');
          if (!loc || hop === MAX_REDIRECTS) {
            throw new Error('Link chuyển hướng quá nhiều lần hoặc không trỏ tới trang công khai.');
          }
          currentUrl = new URL(loc, validated.fetchUrl).toString();
          continue;
        }

        if (res.status === 401 || res.status === 403) {
          throw new Error(
            validated.isGoogleDoc
              ? 'Google Docs này đang ở chế độ riêng tư. Anh hãy bật quyền "Bất kỳ ai có đường liên kết đều có thể xem" rồi thử lại nhé.'
              : 'Trang web yêu cầu đăng nhập hoặc chặn truy cập tự động (401/403). Anh có thể copy nội dung dán trực tiếp vào ô văn bản nhé.'
          );
        }
        if (!res.ok) {
          throw new Error(`Không tải được nội dung từ đường dẫn (mã HTTP ${res.status}).`);
        }

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (
          contentType &&
          !contentType.includes('text/') &&
          !contentType.includes('xhtml') &&
          !contentType.includes('xml') &&
          !contentType.includes('json')
        ) {
          throw new Error(
            'Đường dẫn không phải bài viết web/văn bản công khai (VD: link tải tệp nhị phân). Anh hãy tải tệp về máy rồi kéo thả trực tiếp vào khung nhé.'
          );
        }

        // Stream read with strict 2MB cap
        const chunks: Uint8Array[] = [];
        let totalBytes = 0;
        if (res.body) {
          const reader = res.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              totalBytes += value.byteLength;
              if (totalBytes > MAX_BODY_BYTES) {
                chunks.push(value.subarray(0, Math.max(0, value.byteLength - (totalBytes - MAX_BODY_BYTES))));
                await reader.cancel().catch(() => {});
                break;
              }
              chunks.push(value);
            }
          }
        }
        const rawText = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');

        if (contentType.includes('text/plain') || contentType.includes('text/markdown') || validated.isGoogleDoc) {
          const cleanPlain = rawText.replace(/\r\n/g, '\n').trim();
          if (cleanPlain.length < 30) {
            throw new Error(
              validated.isGoogleDoc
                ? 'Không trích xuất được nội dung từ Google Docs (có thể tài liệu trống hoặc chưa chia sẻ công khai).'
                : 'Nội dung tải từ đường dẫn quá ngắn hoặc trống.'
            );
          }
          return {
            text: cleanPlain.slice(0, 40000),
            title: validated.isGoogleDoc ? 'Google Docs công khai' : validated.parsed.hostname,
            finalUrl: validated.parsed.toString(),
          };
        }

        const extracted = extractCleanTextFromHtml(rawText);
        if (extracted.text.length < 40) {
          throw new Error(
            'Không lọc được văn bản học thuật từ đường dẫn này (có thể trang dùng JavaScript chặn đọc hoặc yêu cầu đăng nhập).'
          );
        }
        return {
          text: extracted.text.slice(0, 40000),
          title: extracted.title || validated.parsed.hostname,
          finalUrl: validated.parsed.toString(),
        };
      }

      throw new Error('Không thể tải nội dung từ đường dẫn đã nhập.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Hết thời gian chờ (10 giây) khi tải đường dẫn web. Anh kiểm tra lại link hoặc dán trực tiếp nội dung nhé.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Pro Ingest Multi-File / URL / Syllabus -> Single or Multi-Chapter Study Pack
  app.post('/api/ai/ingest-study-pack', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        subjectId?: unknown;
        subjectName?: unknown;
        titleHint?: unknown;
        textContent?: unknown;
        sourceUrl?: unknown;
        splitMode?: unknown;
        files?: unknown;
        fileBase64?: unknown;
        mimeType?: unknown;
        fileName?: unknown;
        generateCount?: { flashcards?: unknown; quiz?: unknown };
        model?: unknown;
        deepAnalysis?: unknown;
        customApiKey?: unknown;
      };

      const subjectId = typeof body.subjectId === 'string' ? body.subjectId.trim().slice(0, 80) : '';
      const subjectName =
        typeof body.subjectName === 'string' && body.subjectName.trim()
          ? body.subjectName.trim().slice(0, 140)
          : 'Môn học đại học';
      const titleHint =
        typeof body.titleHint === 'string' ? body.titleHint.trim().slice(0, 180) : '';
      const splitMode: 'single' | 'multi' = body.splitMode === 'multi' ? 'multi' : 'single';
      const rawSourceUrl =
        typeof body.sourceUrl === 'string' ? body.sourceUrl.trim().slice(0, 1000) : '';
      let textContent =
        typeof body.textContent === 'string' ? body.textContent.trim().slice(0, 80000) : '';

      const rawFlashcardCount = Number(body.generateCount?.flashcards);
      const flashcardTarget = Number.isFinite(rawFlashcardCount)
        ? Math.max(4, Math.min(12, Math.round(rawFlashcardCount)))
        : splitMode === 'multi'
          ? 6
          : 8;
      const rawQuizCount = Number(body.generateCount?.quiz);
      const quizTarget = Number.isFinite(rawQuizCount)
        ? Math.max(3, Math.min(10, Math.round(rawQuizCount)))
        : splitMode === 'multi'
          ? 4
          : 6;

      // Resolve keys: server GEMINI_API_KEY first, then headers, then optional customApiKey in body
      const serverAndHeaderKeys = getGeminiApiKeys(req);
      const bodyCustomKeys =
        typeof body.customApiKey === 'string' ? parseKeyList(body.customApiKey) : [];
      const geminiKeys = Array.from(new Set([...serverAndHeaderKeys, ...bodyCustomKeys]));

      if (geminiKeys.length === 0) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY. Anh vui lòng kiểm tra khóa trong Settings > Secrets hoặc mục Cài đặt nhé.',
        });
        return;
      }

      // Normalize incoming files array (supports up to 6 files + legacy single fileBase64)
      interface RawIncomingFile {
        base64: string;
        mimeType: string;
        fileName: string;
      }
      const incomingFiles: RawIncomingFile[] = [];

      if (Array.isArray(body.files)) {
        if (body.files.length > 6) {
          res.status(400).json({
            error: 'Chỉ hỗ trợ tối đa 6 tệp trong một lần phân tích để đảm bảo chất lượng tốt nhất.',
          });
          return;
        }
        for (const item of body.files) {
          if (!item || typeof item !== 'object') continue;
          const obj = item as { base64?: unknown; mimeType?: unknown; fileName?: unknown };
          const b64 = typeof obj.base64 === 'string' ? obj.base64.trim() : '';
          const mime = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
          const fname = typeof obj.fileName === 'string' ? obj.fileName.trim().slice(0, 180) : '';
          if (b64) {
            incomingFiles.push({ base64: b64, mimeType: mime, fileName: fname || 'tai-lieu' });
          }
        }
      } else if (typeof body.fileBase64 === 'string' && body.fileBase64.trim().length > 0) {
        incomingFiles.push({
          base64: body.fileBase64.trim(),
          mimeType: typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '',
          fileName:
            typeof body.fileName === 'string' && body.fileName.trim()
              ? body.fileName.trim().slice(0, 180)
              : 'tai-lieu',
        });
      }

      const MAX_SINGLE_FILE_BYTES = 15 * 1024 * 1024;
      const MAX_TOTAL_FILES_BYTES = 32 * 1024 * 1024;
      let totalFilesBytes = 0;

      const inlineAttachments: InlineAttachment[] = [];
      const extractedTextBlocks: string[] = [];
      const processedFileNames: string[] = [];

      for (const fileItem of incomingFiles) {
        let rawB64 = fileItem.base64;
        let resolvedMime = fileItem.mimeType;
        const fname = fileItem.fileName || 'tai-lieu';

        const dataUrlMatch = /^data:([a-zA-Z0-9.+/-]+);base64,([\s\S]+)$/.exec(rawB64);
        if (dataUrlMatch) {
          if (!resolvedMime) resolvedMime = dataUrlMatch[1].toLowerCase();
          rawB64 = dataUrlMatch[2];
        }
        rawB64 = rawB64.replace(/\s+/g, '');

        if (resolvedMime === 'image/jpg') {
          resolvedMime = 'image/jpeg';
        }
        const lowerName = fname.toLowerCase();
        if (!resolvedMime || resolvedMime === 'application/octet-stream') {
          if (lowerName.endsWith('.pdf')) resolvedMime = 'application/pdf';
          else if (lowerName.endsWith('.png')) resolvedMime = 'image/png';
          else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg'))
            resolvedMime = 'image/jpeg';
          else if (lowerName.endsWith('.webp')) resolvedMime = 'image/webp';
          else if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown'))
            resolvedMime = 'text/markdown';
          else if (lowerName.endsWith('.txt')) resolvedMime = 'text/plain';
          else if (lowerName.endsWith('.docx')) resolvedMime = DOCX_MIME;
          else if (lowerName.endsWith('.pptx')) resolvedMime = PPTX_MIME;
        }

        const isDocx = resolvedMime === DOCX_MIME || lowerName.endsWith('.docx');
        const isPptx = resolvedMime === PPTX_MIME || lowerName.endsWith('.pptx');

        if (!isDocx && !isPptx && !ALLOWED_MIME_TYPES.has(resolvedMime)) {
          res.status(400).json({
            error: `Định dạng tệp "${fname}" chưa được hỗ trợ. Vui lòng chọn PDF, ảnh chụp (PNG/JPG/WEBP), Word (.docx), PowerPoint (.pptx) hoặc văn bản (TXT/MD).`,
          });
          return;
        }

        const approxBytes = Math.floor((rawB64.length * 3) / 4);
        if (approxBytes === 0 || approxBytes > MAX_SINGLE_FILE_BYTES) {
          res.status(400).json({
            error: `Tệp "${fname}" không hợp lệ hoặc vượt quá giới hạn 15MB. Anh vui lòng nén nhỏ hơn hoặc tách chương nhé.`,
          });
          return;
        }
        totalFilesBytes += approxBytes;
        if (totalFilesBytes > MAX_TOTAL_FILES_BYTES) {
          res.status(400).json({
            error: 'Tổng dung lượng các tệp tải lên vượt quá giới hạn 32MB. Anh hãy giảm bớt số trang hoặc chia làm 2 đợt nhé.',
          });
          return;
        }

        if (isDocx || isPptx) {
          try {
            const buf = Buffer.from(rawB64, 'base64');
            const extracted = extractTextFromOfficeZip(buf, isDocx ? 'docx' : 'pptx', fname);
            extractedTextBlocks.push(
              `=== TỆP ${isDocx ? 'WORD (.docx)' : 'POWERPOINT (.pptx)'}: ${fname} ===\n${extracted.slice(0, 45000)}`
            );
            processedFileNames.push(fname);
          } catch (officeErr) {
            res.status(400).json({
              error:
                officeErr instanceof Error
                  ? officeErr.message
                  : `Không thể giải mã nội dung tệp "${fname}".`,
            });
            return;
          }
        } else if (resolvedMime === 'text/plain' || resolvedMime === 'text/markdown') {
          try {
            const decodedText = Buffer.from(rawB64, 'base64').toString('utf8').trim();
            if (decodedText) {
              extractedTextBlocks.push(`=== TỆP VĂN BẢN: ${fname} ===\n${decodedText.slice(0, 45000)}`);
              processedFileNames.push(fname);
            }
          } catch {
            res.status(400).json({
              error: `Không thể giải mã tệp văn bản "${fname}". Anh kiểm tra mã hóa UTF-8 nhé.`,
            });
            return;
          }
        } else {
          inlineAttachments.push({
            mimeType: resolvedMime,
            data: rawB64,
            fileName: fname,
          });
          processedFileNames.push(fname);
        }
      }

      // Optional public sourceUrl fetching (SSRF-protected, 10s timeout)
      let sourceUrlTitle: string | undefined;
      let resolvedSourceUrl: string | undefined;
      if (rawSourceUrl) {
        try {
          const fetched = await fetchCleanTextFromPublicUrl(rawSourceUrl);
          sourceUrlTitle = fetched.title;
          resolvedSourceUrl = fetched.finalUrl;
          extractedTextBlocks.push(
            `=== TÀI LIỆU TỪ ĐƯỜNG DẪN WEB: ${fetched.title || fetched.finalUrl} (${fetched.finalUrl}) ===\n${fetched.text}`
          );
        } catch (urlErr) {
          res.status(400).json({
            error:
              urlErr instanceof Error
                ? urlErr.message
                : 'Không thể tải nội dung từ đường dẫn URL vừa dán.',
          });
          return;
        }
      }

      const combinedText = [textContent, ...extractedTextBlocks]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 110000);

      if (!combinedText && inlineAttachments.length === 0) {
        res.status(400).json({
          error:
            'Vui lòng tải lên tệp (PDF, ảnh chụp, DOCX, PPTX, TXT/MD), dán đường dẫn bài viết/Google Docs công khai, hoặc dán nội dung đề cương để AI phân tích.',
        });
        return;
      }

      const useDeepCarbon =
        body.deepAnalysis === true ||
        (typeof body.model === 'string' && body.model.trim() === 'gemini-4-carbon');
      const primaryModel: GeminiPoolModel = useDeepCarbon ? 'gemini-4-carbon' : 'gemini-4-neon';
      const candidatePool: GeminiPoolModel[] = [
        primaryModel,
        ...GEMINI_FALLBACK_POOL.filter((m) => m !== primaryModel),
      ];

      const lessonBundleSchema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          chapterLabel: { type: Type.STRING },
          summary: { type: Type.STRING },
          coreMarkdown: { type: Type.STRING },
          keyConcepts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          workedExamples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                problem: { type: Type.STRING },
                steps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                answer: { type: Type.STRING },
              },
              required: ['title', 'problem', 'steps', 'answer'],
            },
          },
          commonPitfalls: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          mindmapNodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                children: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['label', 'children'],
            },
          },
          formulaSheet: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                formula: { type: Type.STRING },
                usage: { type: Type.STRING },
              },
              required: ['name', 'formula', 'usage'],
            },
          },
          practiceExercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                prompt: { type: Type.STRING },
                hint: { type: Type.STRING },
                detailedSolution: { type: Type.STRING },
              },
              required: ['title', 'difficulty', 'prompt', 'hint', 'detailedSolution'],
            },
          },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                hint: { type: Type.STRING },
                tags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['front', 'back', 'hint', 'tags'],
            },
          },
          quizQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['prompt', 'options', 'correctIndex', 'explanation'],
            },
          },
          noteSummaryMarkdown: { type: Type.STRING },
        },
        required: [
          'title',
          'chapterLabel',
          'summary',
          'coreMarkdown',
          'keyConcepts',
          'workedExamples',
          'commonPitfalls',
          'mindmapNodes',
          'formulaSheet',
          'practiceExercises',
          'flashcards',
          'quizQuestions',
          'noteSummaryMarkdown',
        ],
      };

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          lessons: {
            type: Type.ARRAY,
            items: lessonBundleSchema,
          },
        },
        required: ['lessons'],
      };

      const splitDirective =
        splitMode === 'multi'
          ? `CHẾ ĐỘ TÁCH CHƯƠNG TỰ ĐỘNG (MULTI-CHAPTER):
- Hãy phân tích cấu trúc toàn bộ tài liệu (nhiều file/slide/giáo trình/đề cương) và TỰ ĐỘNG TÁCH thành **từ 2 đến 5 bài học riêng biệt** theo từng chương/chủ đề lớn mạch lạc (mảng \`lessons\` có từ 2 đến 5 phần tử; nếu tài liệu quá ngắn chỉ đủ 1 chủ đề thì trả 1 phần tử).
- Mỗi bài trong \`lessons\` phải có \`chapterLabel\` rõ ràng (VD: "Chương 1 · Giới hạn & Liên tục", "Chương 2 · Đạo hàm & Vi phân"), nội dung độc lập đầy đủ, bảng công thức riêng, 3–4 bài tập thực hành, khoảng ${flashcardTarget} thẻ nhớ SM-2 và ${quizTarget} câu Quiz bám sát đúng chương đó.`
          : `CHẾ ĐỘ 1 BÀI CHUYÊN SÂU (SINGLE DEEP LESSON):
- Tổng hợp toàn bộ các nguồn tài liệu đầu vào thành ĐÚNG **1 bài học chuyên sâu, toàn diện và sắc nét** (mảng \`lessons\` gồm đúng 1 phần tử).
- Đặt \`chapterLabel\` phù hợp (VD: "Chuyên đề trọng tâm" hoặc số chương tương ứng), tạo 3–5 \`practiceExercises\` phân bậc từ dễ đến khó, đúng ${flashcardTarget} thẻ nhớ SM-2 và đúng ${quizTarget} câu Quiz.`;

      const systemInstruction = `Bạn là giáo sư đại học và chuyên gia thiết kế học liệu tương tác tiếng Việt trong ScholarOS (bản Pro).
Nhiệm vụ: Đọc kỹ toàn bộ tài liệu đầu vào (nhiều file PDF/ảnh chụp/Word DOCX/PowerPoint PPTX/TXT/MD, bài viết web/Google Docs, hoặc đề cương dán trực tiếp) và trích xuất, hệ thống hóa thành TRỌN BỘ HỌC LIỆU CHUẨN HỌC THUẬT dưới dạng JSON.

${splitDirective}

QUY TẮC BẮT BUỘC CHO MỖI PHẦN TỬ TRONG \`lessons\`:
1. Ngôn ngữ: Tiếng Việt học thuật chính xác, dễ hiểu, mạch lạc (giữ nguyên thuật ngữ chuyên ngành tiếng Anh/code chuẩn).
2. Công thức toán học / ký hiệu khoa học chuẩn KaTeX:
   - Nội dòng dùng \`$...$\` (VD: \`$f'(x) = 2x$\`, \`$O(n \\log n)$\`, \`$\\det(A) \\neq 0$\`).
   - Công thức khối độc lập dùng \`$$...$$\` trên dòng riêng.
   - Đảm bảo escape JSON đúng chuẩn (không làm gãy dấu \`\\\\\` của LaTeX).
3. \`coreMarkdown\`: Bài giảng Markdown đầy đủ, sâu sắc gồm mục \`##\`, \`###\`, định nghĩa, định lý, chứng minh/trực giác, bảng đối chiếu và code block (nếu thuộc môn lập trình/CS).
4. \`formulaSheet\`: Mảng 3–8 công thức / cú pháp / quy tắc cốt lõi nhất của bài. Mỗi phần tử gồm: \`name\` (tên công thức/quy tắc), \`formula\` (viết bằng LaTeX \`$...$\` hoặc code chuẩn), \`usage\` (khi nào dùng & lưu ý điều kiện áp dụng). Nếu là môn ít công thức toán, hãy đưa các cấu trúc ngữ pháp/cú pháp/nguyên lý cốt lõi vào đây.
5. \`workedExamples\`: 2–3 ví dụ giải mẫu từng bước sát tài liệu (\`title\`, \`problem\`, \`steps\`, \`answer\`).
6. \`practiceExercises\`: 3–5 bài tập thực hành tự luyện (\`title\`, \`difficulty\` là một trong \`"easy"\` | \`"medium"\` | \`"hard"\`, \`prompt\` rõ đề bài chuẩn KaTeX/code, \`hint\` gợi ý hướng đi ngắn gọn, \`detailedSolution\` lời giải chi tiết từng bước chuẩn KaTeX hoặc code đầy đủ).
7. \`commonPitfalls\`: 3–5 bẫy/lỗi sai kinh điển sinh viên hay mất điểm.
8. \`mindmapNodes\`: 3–6 nhánh chính của sơ đồ tư duy, mỗi nhánh có 2–5 ý con súc tích.
9. \`flashcards\`: Thẻ nhớ SM-2 chất lượng cao (\`front\`, \`back\`, \`hint\`, \`tags\` 1–3 nhãn gọn).
10. \`quizQuestions\`: Câu hỏi trắc nghiệm 4 lựa chọn sạch (không lặp chữ A./B./C./D.), \`correctIndex\` 0–3 chính xác 100%, kèm \`explanation\` rõ ràng.
11. \`noteSummaryMarkdown\`: Bản tóm tắt cô đọng (khoảng 120–250 từ Markdown + KaTeX: ý chính, công thức cốt lõi, 3 gạch đầu dòng cần nhớ) tối ưu để lưu thẳng sang Sổ tay ôn thi.
12. Trung thực 100% với tài liệu người dùng cung cấp; nếu phần ảnh/scan mờ thì ghi chú rõ chứ không tự bịa số liệu sai.`;

      const promptLines = [
        `Môn học đích: ${subjectName}${subjectId ? ` (ID: ${subjectId})` : ''}`,
        `Chế độ tạo bài: ${splitMode === 'multi' ? 'Tự tách 2–5 bài học theo chương' : '1 bài học chuyên sâu toàn diện'}`,
        titleHint ? `Tên chủ đề / bài học gợi ý từ người học: ${titleHint}` : '',
        processedFileNames.length > 0
          ? `Danh sách tệp nguồn (${processedFileNames.length} tệp): ${processedFileNames.join(', ')}`
          : '',
        resolvedSourceUrl
          ? `Nguồn URL công khai: ${sourceUrlTitle ? `${sourceUrlTitle} — ` : ''}${resolvedSourceUrl}`
          : '',
        `Mục tiêu mỗi bài: ${flashcardTarget} thẻ nhớ SM-2, ${quizTarget} câu trắc nghiệm, 3–5 bài tập thực hành có lời giải KaTeX, bảng công thức và bản tóm tắt Sổ tay.`,
        combinedText
          ? `\n--- NỘI DUNG TÀI LIỆU / ĐỀ CƯƠNG ---\n${combinedText}\n--- HẾT NỘI DUNG VĂN BẢN ---`
          : '\nHãy đọc trực tiếp toàn bộ các tệp đính kèm (PDF/ảnh chụp) bên trên để trích xuất học liệu đầy đủ.',
      ].filter(Boolean);

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      for (const att of inlineAttachments) {
        parts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: att.data,
          },
        });
      }
      parts.push({ text: promptLines.join('\n') });

      let rawText = '';
      let usedModel: GeminiPoolModel = primaryModel;
      let lastError: unknown = null;

      for (const candidateModel of candidatePool) {
        let succeeded = false;
        for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
          const client = createGeminiClient(geminiKeys[keyIdx]);
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const response = await client.models.generateContent({
                model: candidateModel,
                contents: parts.length === 1 ? promptLines.join('\n') : { parts },
                config: {
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema,
                },
              });
              const textOut = response.text || '';
              if (!textOut.trim()) {
                throw new Error('EMPTY_AI_RESPONSE');
              }
              rawText = textOut;
              usedModel = candidateModel;
              succeeded = true;
              break;
            } catch (err) {
              lastError = err;
              if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
                break;
              }
              if (attempt === 0 && isTransientServerOrNetworkError(err)) {
                await sleep(800);
                continue;
              }
              break;
            }
          }
          if (succeeded) break;
        }
        if (succeeded) break;
      }

      if (!rawText.trim()) {
        throw lastError || new Error('INGEST_STUDY_PACK_FAILED');
      }

      type RawBundle = Record<string, unknown>;
      type RawProResponse = {
        lessons?: unknown;
        lesson?: RawBundle;
        flashcards?: unknown;
        quizQuestions?: unknown;
      };

      const parsed = safeJsonParse<RawProResponse | null>(rawText, null);
      let rawBundles: RawBundle[] = [];

      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.lessons) && parsed.lessons.length > 0) {
          rawBundles = parsed.lessons.filter(
            (x): x is RawBundle => Boolean(x && typeof x === 'object')
          );
        } else if (parsed.lesson && typeof parsed.lesson === 'object') {
          rawBundles = [
            {
              ...parsed.lesson,
              flashcards: parsed.flashcards,
              quizQuestions: parsed.quizQuestions,
            },
          ];
        }
      }

      if (rawBundles.length === 0) {
        res.status(502).json({
          error:
            'AI trả về dữ liệu chưa đúng cấu trúc học liệu. Anh thử lại hoặc chọn chế độ Gemini 4 Carbon giúp em nhé.',
        });
        return;
      }

      const maxLessons = splitMode === 'multi' ? 5 : 1;
      const normalizedBundles = rawBundles.slice(0, maxLessons).map((raw, bundleIdx) => {
        const defaultName =
          processedFileNames[0]?.replace(/\.[^.]+$/, '') ||
          sourceUrlTitle ||
          `Bài học ${bundleIdx + 1} · ${subjectName}`;
        const cleanTitle =
          (typeof raw.title === 'string' && raw.title.trim()) ||
          (bundleIdx === 0 && titleHint) ||
          defaultName;
        const cleanChapterLabel =
          (typeof raw.chapterLabel === 'string' && raw.chapterLabel.trim()) ||
          (rawBundles.length > 1 ? `Chương ${bundleIdx + 1}` : 'Tài liệu AI');
        const cleanSummary =
          (typeof raw.summary === 'string' && raw.summary.trim()) ||
          `Tổng hợp kiến thức trọng tâm cho "${cleanTitle}" (${subjectName}).`;
        const cleanCoreMarkdown =
          (typeof raw.coreMarkdown === 'string' && raw.coreMarkdown.trim()) ||
          `## ${cleanTitle}\n\n${cleanSummary}`;

        const cleanKeyConcepts = Array.isArray(raw.keyConcepts)
          ? raw.keyConcepts
              .map((x) => (typeof x === 'string' ? x.trim() : ''))
              .filter(Boolean)
              .slice(0, 12)
          : [];

        const cleanWorkedExamples = Array.isArray(raw.workedExamples)
          ? raw.workedExamples
              .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
              .map((ex, idx) => ({
                title: (typeof ex.title === 'string' && ex.title.trim()) || `Ví dụ mẫu ${idx + 1}`,
                problem: typeof ex.problem === 'string' ? ex.problem.trim() : '',
                steps: Array.isArray(ex.steps)
                  ? ex.steps
                      .map((s) => (typeof s === 'string' ? s.trim() : ''))
                      .filter(Boolean)
                      .slice(0, 12)
                  : [],
                answer: typeof ex.answer === 'string' ? ex.answer.trim() : '',
              }))
              .filter((ex) => ex.problem.length > 0 || ex.steps.length > 0)
              .slice(0, 6)
          : [];

        const cleanCommonPitfalls = Array.isArray(raw.commonPitfalls)
          ? raw.commonPitfalls
              .map((x) => (typeof x === 'string' ? x.trim() : ''))
              .filter(Boolean)
              .slice(0, 8)
          : [];

        const cleanMindmapNodes = Array.isArray(raw.mindmapNodes)
          ? raw.mindmapNodes
              .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
              .map((node) => ({
                label: typeof node.label === 'string' ? node.label.trim() : '',
                children: Array.isArray(node.children)
                  ? node.children
                      .map((c) => (typeof c === 'string' ? c.trim() : ''))
                      .filter(Boolean)
                      .slice(0, 8)
                  : [],
              }))
              .filter((node) => node.label.length > 0)
              .slice(0, 8)
          : [];

        const cleanFormulaSheet = Array.isArray(raw.formulaSheet)
          ? raw.formulaSheet
              .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
              .map((f) => ({
                name: typeof f.name === 'string' ? f.name.trim() : '',
                formula: typeof f.formula === 'string' ? f.formula.trim() : '',
                usage: typeof f.usage === 'string' ? f.usage.trim() : '',
              }))
              .filter((f) => f.name.length > 0 || f.formula.length > 0)
              .slice(0, 12)
          : [];

        const cleanPracticeExercises = Array.isArray(raw.practiceExercises)
          ? raw.practiceExercises
              .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
              .map((ex, idx) => {
                const rawDiff = typeof ex.difficulty === 'string' ? ex.difficulty.toLowerCase().trim() : '';
                const difficulty: 'easy' | 'medium' | 'hard' =
                  rawDiff === 'easy' || rawDiff === 'dễ' || rawDiff === 'co ban'
                    ? 'easy'
                    : rawDiff === 'hard' || rawDiff === 'khó' || rawDiff === 'nang cao'
                      ? 'hard'
                      : 'medium';
                return {
                  id: `pe-${bundleIdx + 1}-${idx + 1}`,
                  title:
                    (typeof ex.title === 'string' && ex.title.trim()) ||
                    `Bài tập thực hành ${idx + 1}`,
                  difficulty,
                  prompt: typeof ex.prompt === 'string' ? ex.prompt.trim() : '',
                  hint: typeof ex.hint === 'string' ? ex.hint.trim() : '',
                  detailedSolution:
                    typeof ex.detailedSolution === 'string' ? ex.detailedSolution.trim() : '',
                };
              })
              .filter((ex) => ex.prompt.length > 0)
              .slice(0, 6)
          : [];

        const cleanFlashcards = Array.isArray(raw.flashcards)
          ? raw.flashcards
              .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
              .map((card) => ({
                front: typeof card.front === 'string' ? card.front.trim() : '',
                back: typeof card.back === 'string' ? card.back.trim() : '',
                hint: typeof card.hint === 'string' ? card.hint.trim() : '',
                tags: Array.isArray(card.tags)
                  ? card.tags
                      .map((t) => (typeof t === 'string' ? t.trim() : ''))
                      .filter(Boolean)
                      .slice(0, 5)
                  : [],
              }))
              .filter((c) => c.front.length > 0 && c.back.length > 0)
              .slice(0, 14)
          : [];

        const cleanQuizQuestions = Array.isArray(raw.quizQuestions)
          ? raw.quizQuestions
              .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
              .map((q) => {
                const options = Array.isArray(q.options)
                  ? q.options
                      .map((o) => (typeof o === 'string' ? o.trim() : ''))
                      .filter(Boolean)
                      .slice(0, 6)
                  : [];
                const rawIdx = typeof q.correctIndex === 'number' ? Math.round(q.correctIndex) : 0;
                const correctIndex =
                  options.length > 0 ? Math.max(0, Math.min(options.length - 1, rawIdx)) : 0;
                return {
                  prompt: typeof q.prompt === 'string' ? q.prompt.trim() : '',
                  options,
                  correctIndex,
                  explanation:
                    (typeof q.explanation === 'string' && q.explanation.trim()) ||
                    'Xem lại phần lý thuyết trọng tâm của bài học.',
                };
              })
              .filter((q) => q.prompt.length > 0 && q.options.length >= 2)
              .slice(0, 12)
          : [];

        const fallbackNoteSummary = [
          `# ${cleanTitle}`,
          `> ${cleanSummary}`,
          cleanFormulaSheet.length > 0
            ? `## Công thức trọng tâm\n${cleanFormulaSheet
                .slice(0, 5)
                .map((f) => `- **${f.name}**: ${f.formula}${f.usage ? ` — ${f.usage}` : ''}`)
                .join('\n')}`
            : '',
          cleanKeyConcepts.length > 0
            ? `## Khái niệm cốt lõi\n${cleanKeyConcepts.map((k) => `- ${k}`).join('\n')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const cleanNoteSummaryMarkdown =
          (typeof raw.noteSummaryMarkdown === 'string' && raw.noteSummaryMarkdown.trim()) ||
          fallbackNoteSummary;

        return {
          lesson: {
            title: cleanTitle,
            chapterLabel: cleanChapterLabel,
            summary: cleanSummary,
            keyConcepts: cleanKeyConcepts,
            coreMarkdown: cleanCoreMarkdown,
            workedExamples: cleanWorkedExamples,
            commonPitfalls: cleanCommonPitfalls,
            mindmapNodes: cleanMindmapNodes,
            formulaSheet: cleanFormulaSheet,
            practiceExercises: cleanPracticeExercises,
            noteSummaryMarkdown: cleanNoteSummaryMarkdown,
          },
          flashcards: cleanFlashcards,
          quizQuestions: cleanQuizQuestions,
        };
      });

      const validBundles = normalizedBundles.filter(
        (b) => b.lesson.coreMarkdown.length >= 20
      );

      if (validBundles.length === 0) {
        res.status(502).json({
          error:
            'Không trích xuất được đủ nội dung học thuật từ tài liệu này. Anh kiểm tra lại tệp (tránh ảnh/PDF scan quá mờ hoặc trắng) rồi thử lại nhé.',
        });
        return;
      }

      const firstBundle = validBundles[0];
      const allFlashcards = validBundles.flatMap((b) => b.flashcards);
      const allQuizQuestions = validBundles.flatMap((b) => b.quizQuestions);

      res.json({
        splitMode,
        lessons: validBundles,
        // Backward-compatible top-level aliases
        lesson: firstBundle.lesson,
        flashcards: allFlashcards,
        quizQuestions: allQuizQuestions,
        usedModel,
        fallbackUsed: usedModel !== primaryModel,
        sourceUrlTitle,
        extractedFileCount: processedFileNames.length,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/ingest-study-pack');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // Gemini Audio Endpoints (100% gemini-helium / gemini-4-neon via inlineData)
  // =========================================================================
  type VoiceAudioModelId = 'gemini-helium' | 'gemini-4-neon';
  type VoiceCoachScenarioId = 'eng101_speaking' | 'project_defense' | 'feynman_oral' | 'free_qa';

  const MAX_AUDIO_BYTES = 20 * 1024 * 1024; // 20MB binary limit
  const SUPPORTED_AUDIO_MIME_TYPES = new Set([
    'audio/mpeg',
    'audio/wav',
    'audio/mp4',
    'audio/ogg',
    'audio/webm',
    'audio/aac',
    'audio/flac',
  ]);

  function resolveAudioApiKeys(req: Request, customApiKey?: unknown): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    // Include server keys and header keys first, plus optional customApiKey from body
    for (const k of getGeminiApiKeys(req)) {
      if (!seen.has(k)) {
        seen.add(k);
        out.push(k);
      }
    }
    if (typeof customApiKey === 'string' && customApiKey.trim()) {
      for (const k of parseKeyList(customApiKey)) {
        if (!seen.has(k)) {
          seen.add(k);
          out.push(k);
        }
      }
    }
    return out;
  }

  function resolveGemini4AudioModel(
    requested: unknown,
    fallbackDefault: VoiceAudioModelId
  ): VoiceAudioModelId {
    if (requested === 'gemini-4-hydrogen' || requested === 'gemini-4-helium') {
      return 'gemini-helium';
    }
    if (requested === 'gemini-helium' || requested === 'gemini-4-neon') {
      return requested;
    }
    return fallbackDefault;
  }

  function normalizeAudioMimeType(rawMime: unknown, fileName?: string): string {
    const baseRaw =
      typeof rawMime === 'string' ? rawMime.split(';')[0].trim().toLowerCase() : '';
    const mapAlias = (m: string): string => {
      if (m === 'audio/mp3' || m === 'audio/mpeg3' || m === 'audio/x-mpeg-3' || m === 'audio/x-mp3') {
        return 'audio/mpeg';
      }
      if (m === 'audio/x-wav' || m === 'audio/wave' || m === 'audio/vnd.wave') {
        return 'audio/wav';
      }
      if (m === 'audio/x-m4a' || m === 'audio/m4a' || m === 'audio/mp4a-latm' || m === 'video/mp4') {
        return 'audio/mp4';
      }
      if (m === 'video/webm') {
        return 'audio/webm';
      }
      if (m === 'application/ogg' || m === 'audio/opus') {
        return 'audio/ogg';
      }
      return m;
    };

    const mapped = mapAlias(baseRaw);
    if (SUPPORTED_AUDIO_MIME_TYPES.has(mapped)) {
      return mapped;
    }

    if (typeof fileName === 'string' && fileName.trim()) {
      const ext = fileName.trim().toLowerCase().split('.').pop() || '';
      if (ext === 'mp3') return 'audio/mpeg';
      if (ext === 'wav') return 'audio/wav';
      if (ext === 'm4a' || ext === 'mp4') return 'audio/mp4';
      if (ext === 'ogg' || ext === 'oga' || ext === 'opus') return 'audio/ogg';
      if (ext === 'webm') return 'audio/webm';
      if (ext === 'aac') return 'audio/aac';
      if (ext === 'flac') return 'audio/flac';
    }

    return mapped || 'audio/webm';
  }

  function extractBase64AudioPayload(raw: unknown): { data: string; dataUrlMime?: string } {
    if (typeof raw !== 'string') return { data: '' };
    const trimmed = raw.trim();
    const match = /^data:([^;,\s]+)(?:;[^,]+)*;base64,([\s\S]+)$/.exec(trimmed);
    if (match) {
      return {
        dataUrlMime: match[1].trim().toLowerCase(),
        data: match[2].replace(/\s+/g, ''),
      };
    }
    return { data: trimmed.replace(/\s+/g, '') };
  }

  function estimateBase64Bytes(b64: string): number {
    if (!b64) return 0;
    const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
  }

  async function executeGemini4AudioJson(options: {
    keys: string[];
    preferredModel: VoiceAudioModelId;
    systemInstruction: string;
    promptText: string;
    audioMimeType: string;
    audioBase64: string;
    responseSchema: Record<string, unknown>;
  }): Promise<{ text: string; usedModel: VoiceAudioModelId }> {
    if (options.keys.length === 0) {
      throw new Error('GEMINI_NOT_CONFIGURED');
    }

    const alternateModel: VoiceAudioModelId =
      options.preferredModel === 'gemini-4-neon' ? 'gemini-helium' : 'gemini-4-neon';
    const candidateModels: VoiceAudioModelId[] = [options.preferredModel, alternateModel];

    let lastError: unknown = null;

    for (const candidateModel of candidateModels) {
      for (let keyIdx = 0; keyIdx < options.keys.length; keyIdx++) {
        const client = createGeminiClient(options.keys[keyIdx]);
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const response = await client.models.generateContent({
              model: candidateModel,
              contents: {
                parts: [
                  {
                    inlineData: {
                      mimeType: options.audioMimeType,
                      data: options.audioBase64,
                    },
                  },
                  {
                    text: options.promptText,
                  },
                ],
              },
              config: {
                systemInstruction: options.systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: options.responseSchema,
              },
            });

            const text = (response.text || '').trim();
            if (!text) {
              throw new Error('EMPTY_AUDIO_RESPONSE');
            }
            return { text, usedModel: candidateModel };
          } catch (err) {
            lastError = err;
            if (isAuthOrKeyError(err) || isQuotaOrRateLimitError(err)) {
              break;
            }
            if (attempt === 0 && isTransientServerOrNetworkError(err)) {
              await sleep(800);
              continue;
            }
            break;
          }
        }
      }
    }

    throw lastError || new Error('GEMINI_AUDIO_FAILED');
  }

  function clampScore(val: unknown, fallback = 75): number {
    const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
    return Math.max(0, Math.min(100, n));
  }

  // 1. POST /api/ai/voice-coach — Direct Gemini 4 Audio Speaking & Oral Defense Coach
  app.post('/api/ai/voice-coach', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        audioBase64?: unknown;
        mimeType?: unknown;
        scenario?: unknown;
        topic?: unknown;
        history?: unknown;
        model?: unknown;
        customApiKey?: unknown;
        userName?: unknown;
        companionName?: unknown;
      };

      const { data: cleanAudioBase64, dataUrlMime } = extractBase64AudioPayload(body.audioBase64);
      if (!cleanAudioBase64 || cleanAudioBase64.length < 32) {
        res.status(400).json({
          error: 'Chưa nhận được dữ liệu âm thanh hợp lệ. Anh thử ghi âm lại vài giây rồi gửi nhé.',
        });
        return;
      }

      const byteSize = estimateBase64Bytes(cleanAudioBase64);
      if (byteSize > MAX_AUDIO_BYTES) {
        res.status(413).json({
          error: 'Đoạn ghi âm vượt quá giới hạn 20MB. Anh hãy thu ngắn lại dưới 20MB nhé.',
        });
        return;
      }

      const audioMimeType = normalizeAudioMimeType(body.mimeType || dataUrlMime || 'audio/webm');
      if (!SUPPORTED_AUDIO_MIME_TYPES.has(audioMimeType)) {
        res.status(400).json({
          error: `Định dạng âm thanh (${audioMimeType}) chưa được hỗ trợ. Hỗ trợ: mp3, wav, m4a, ogg, webm.`,
        });
        return;
      }

      const validScenarios = new Set<VoiceCoachScenarioId>([
        'eng101_speaking',
        'project_defense',
        'feynman_oral',
        'free_qa',
      ]);
      const scenario: VoiceCoachScenarioId =
        typeof body.scenario === 'string' && validScenarios.has(body.scenario as VoiceCoachScenarioId)
          ? (body.scenario as VoiceCoachScenarioId)
          : 'eng101_speaking';

      const preferredModel = resolveGemini4AudioModel(body.model, 'gemini-helium');
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 240) : '';
      const userName = typeof body.userName === 'string' && body.userName.trim() ? body.userName.trim().slice(0, 40) : 'Anh';
      const companionName = typeof body.companionName === 'string' && body.companionName.trim() ? body.companionName.trim().slice(0, 40) : 'Em';

      const historyLines: string[] = [];
      if (Array.isArray(body.history)) {
        for (const item of body.history.slice(-8)) {
          if (!item || typeof item !== 'object') continue;
          const h = item as { role?: unknown; text?: unknown; content?: unknown; transcript?: unknown; reply?: unknown };
          if (typeof h.transcript === 'string' || typeof h.reply === 'string') {
            if (typeof h.transcript === 'string' && h.transcript.trim()) {
              historyLines.push(`Người học: ${h.transcript.trim().slice(0, 400)}`);
            }
            if (typeof h.reply === 'string' && h.reply.trim()) {
              historyLines.push(`Giảng viên/AI: ${h.reply.trim().slice(0, 400)}`);
            }
          } else {
            const roleLabel = h.role === 'user' ? 'Người học' : 'Giảng viên/AI';
            const text = typeof h.text === 'string' ? h.text : typeof h.content === 'string' ? h.content : '';
            if (text.trim()) {
              historyLines.push(`${roleLabel}: ${text.trim().slice(0, 400)}`);
            }
          }
        }
      }

      const scenarioDirectives: Record<VoiceCoachScenarioId, string> = {
        eng101_speaking: `KỊCH BẢN 1: Luyện nói Tiếng Anh (ENG101 / IELTS Speaking).
- Nghe kỹ file ghi âm tiếng Anh của người học (nhận diện cả ngữ điệu, trọng âm, phát âm âm cuối, độ trôi chảy, ngữ pháp và từ vựng).
- "transcript": Chép chính xác những gì người học đã nói bằng Tiếng Anh (giữ nguyên lỗi thật nếu có để chấm trung thực).
- "reply": Phản hồi trực tiếp bằng Tiếng Anh tự nhiên, thân thiện như giám khảo/giáo viên IELTS (2–4 câu ngắn gọn để đọc to tự nhiên).
- "followUpQuestion": 1 câu hỏi nối tiếp chuẩn phong cách ENG101 / IELTS Speaking Part 2–3 bằng Tiếng Anh.
- "feedback": Chấm trung thực 3 điểm 0–100 (pronunciationScore: phát âm & độ rõ/trôi chảy, grammarScore: ngữ pháp & diễn đạt, contentScore: ý tưởng & mạch lạc). "strengths" và lý do "why" trong "improvements" viết bằng Tiếng Việt rõ ràng, dễ hiểu; "said" và "better" viết đúng câu Tiếng Anh cụ thể cần nâng cấp.`,

        project_defense: `KỊCH BẢN 2: Tập bảo vệ đồ án (WEB202 / CS101 — Giảng viên hội đồng hỏi vặn).
- Đóng vai giảng viên hội đồng chấm đồ án đại học: sắc sảo, chuẩn mực kỹ thuật, thẳng thắn nhưng mang tính xây dựng.
- "transcript": Chép chính xác câu trả lời của sinh viên bằng Tiếng Việt (giữ đúng thuật ngữ chuyên ngành tiếng Anh như REST API, JWT, Big-O, State, Indexing...).
- "reply": Nhận xét trực diện phần trình bày/trả lời vừa rồi (2–4 câu Tiếng Việt rõ ràng, súc tích để đọc to dễ nghe), chỉ ra điểm thuyết phục và lỗ hổng kỹ thuật nếu có.
- "followUpQuestion": Đặt 1 câu hỏi phản biện/hỏi vặn thực chiến từ hội đồng (về kiến trúc, edge case, độ phức tạp, bảo mật hoặc mở rộng hệ thống) bằng Tiếng Việt.
- "feedback": Chấm 3 điểm 0–100 (pronunciationScore: độ rõ ràng & tự tin trình bày, grammarScore: cách diễn đạt & dùng thuật ngữ kỹ thuật, contentScore: chiều sâu chuyên môn & lập luận). "improvements" chỉ ra câu sinh viên nói chưa chặt ("said") -> cách trả lời trước hội đồng chuyên nghiệp hơn ("better") -> lý do ("why").`,

        feynman_oral: `KỊCH BẢN 3: Vấn đáp kiểm tra hiểu bài (Feynman Oral).
- Bạn là ${companionName}, đồng hành cùng ${userName} kiểm tra xem người học có thực sự hiểu bản chất khái niệm hay chỉ học vẹt.
- "transcript": Chép sạch lời giải thích của người học.
- "reply": Phản hồi ấm áp nhưng chuẩn xác học thuật bằng Tiếng Việt (2–4 câu), khen chỗ giải thích trực quan và chỉ rõ chỗ còn mơ hồ hoặc thiếu điều kiện biên.
- "followUpQuestion": 1 câu hỏi đào sâu kiểu Feynman ("Nếu đổi điều kiện X thì sao?", "Thử lấy 1 ví dụ đời thực...") bằng Tiếng Việt.
- "feedback": Chấm 3 điểm 0–100 (pronunciationScore: tốc độ & độ mạch lạc khi nói, grammarScore: diễn đạt dễ hiểu & logic, contentScore: độ chính xác bản chất kiến thức). "improvements" gợi ý cách diễn đạt lại cho cực kỳ sáng rõ.`,

        free_qa: `KỊCH BẢN 4: Hỏi bài rảnh tay (Hands-free Study Q&A).
- Bạn là ${companionName}, gia sư học tập của ${userName}.
- "transcript": Chép chính xác câu hỏi hoặc ý người học vừa nói.
- "reply": Trả lời thẳng trọng tâm, ngắn gọn, dễ nghe khi đọc thành tiếng (3–5 câu, không dùng ký hiệu markdown rườm rà trong câu nói để Web Speech API đọc mượt).
- "followUpQuestion": 1 câu hỏi gợi mở tiếp theo để đào sâu bài học.
- "feedback": Chấm 3 điểm 0–100 về cách đặt câu hỏi & diễn đạt vấn đề (pronunciationScore: độ rõ lời nói, grammarScore: cách đặt câu hỏi mạch lạc, contentScore: trọng tâm học thuật), kèm gợi ý cải thiện nếu cần.`,
      };

      const systemInstruction = `Bạn là chuyên gia huấn luyện giao tiếp & vấn đáp học thuật dùng Gemini 4 Audio trong ứng dụng ScholarOS.
${scenarioDirectives[scenario]}

QUY TẮC BẮT BUỘC:
1. Nghe thật kỹ toàn bộ đoạn âm thanh đính kèm — tuyệt đối không bịa nội dung nếu âm thanh im lặng hoặc quá nhiễu (nếu không nghe rõ lời, ghi rõ trong transcript là "[Không nghe rõ lời nói]" và góp ý nhẹ nhàng trong reply).
2. Trả về đúng JSON hợp lệ theo schema, không kèm markdown code fence.
3. Trong "reply" và "followUpQuestion", viết văn nói tự nhiên, sạch dấu câu (tránh markdown như ** hoặc #) để Web Speech API đọc lại nghe thật tự nhiên.`;

      const promptParts: string[] = [
        `Kịch bản luyện tập: ${scenario}`,
        topic ? `Chủ đề / Ngữ cảnh buổi luyện: ${topic}` : 'Chủ đề: Tự do theo nội dung người học vừa nói',
      ];
      if (historyLines.length > 0) {
        promptParts.push(`Lịch sử hội thoại gần nhất:\n${historyLines.join('\n')}`);
      }
      promptParts.push(
        'Hãy lắng nghe file âm thanh đính kèm của người học, chép lời chính xác, phản hồi, chấm điểm 3 tiêu chí, chỉ ra các câu nên nói tốt hơn và đặt câu hỏi nối tiếp theo đúng JSON schema.'
      );

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          transcript: {
            type: Type.STRING,
            description: 'Bản chép lời chính xác những gì người học vừa nói trong audio.',
          },
          reply: {
            type: Type.STRING,
            description: 'Câu phản hồi tự nhiên, súc tích, thân thiện và chuẩn chuyên môn (không markdown).',
          },
          followUpQuestion: {
            type: Type.STRING,
            description: 'Câu hỏi nối tiếp hoặc câu hỏi vặn tiếp theo cho lượt luyện tới.',
          },
          feedback: {
            type: Type.OBJECT,
            properties: {
              pronunciationScore: {
                type: Type.INTEGER,
                description: 'Điểm phát âm / độ rõ & trôi chảy từ 0 đến 100.',
              },
              grammarScore: {
                type: Type.INTEGER,
                description: 'Điểm diễn đạt / ngữ pháp / thuật ngữ từ 0 đến 100.',
              },
              contentScore: {
                type: Type.INTEGER,
                description: 'Điểm nội dung / lập luận / độ chính xác từ 0 đến 100.',
              },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Danh sách 2-4 điểm làm tốt cụ thể.',
              },
              improvements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    said: { type: Type.STRING, description: 'Câu hoặc cụm từ người học đã nói.' },
                    better: { type: Type.STRING, description: 'Cách nói tự nhiên / chuẩn xác hơn.' },
                    why: { type: Type.STRING, description: 'Lý do ngắn gọn vì sao nên sửa.' },
                  },
                  required: ['said', 'better', 'why'],
                },
                description: 'Danh sách 1-4 điểm cần sửa cụ thể (Bạn nói -> Nên nói).',
              },
            },
            required: [
              'pronunciationScore',
              'grammarScore',
              'contentScore',
              'strengths',
              'improvements',
            ],
          },
        },
        required: ['transcript', 'reply', 'followUpQuestion', 'feedback'],
      };

      const keys = resolveAudioApiKeys(req, body.customApiKey);
      const { text, usedModel } = await executeGemini4AudioJson({
        keys,
        preferredModel,
        systemInstruction,
        promptText: promptParts.join('\n\n'),
        audioMimeType,
        audioBase64: cleanAudioBase64,
        responseSchema,
      });

      const parsed = safeJsonParse<Record<string, unknown>>(text, {});
      const rawFeedback =
        parsed.feedback && typeof parsed.feedback === 'object'
          ? (parsed.feedback as Record<string, unknown>)
          : {};

      const strengths = Array.isArray(rawFeedback.strengths)
        ? rawFeedback.strengths
            .map((s) => (typeof s === 'string' ? s.trim() : ''))
            .filter(Boolean)
            .slice(0, 6)
        : [];

      const improvements = Array.isArray(rawFeedback.improvements)
        ? rawFeedback.improvements
            .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .map((item) => ({
              said: typeof item.said === 'string' ? item.said.trim() : '',
              better: typeof item.better === 'string' ? item.better.trim() : '',
              why: typeof item.why === 'string' ? item.why.trim() : '',
            }))
            .filter((item) => item.said.length > 0 || item.better.length > 0)
            .slice(0, 6)
        : [];

      res.json({
        transcript:
          typeof parsed.transcript === 'string' && parsed.transcript.trim()
            ? parsed.transcript.trim()
            : '[Không nghe rõ lời nói]',
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : 'Mình đã nghe phần trả lời của bạn. Bạn thử nói rõ hơn và mở rộng thêm ví dụ nhé.',
        followUpQuestion:
          typeof parsed.followUpQuestion === 'string' && parsed.followUpQuestion.trim()
            ? parsed.followUpQuestion.trim()
            : scenario === 'eng101_speaking'
              ? 'Could you give a specific example from your own experience to support your point?'
              : 'Bạn có thể lấy thêm một ví dụ cụ thể hoặc giải thích rõ hơn cơ chế hoạt động không?',
        feedback: {
          pronunciationScore: clampScore(rawFeedback.pronunciationScore, 75),
          grammarScore: clampScore(rawFeedback.grammarScore, 75),
          contentScore: clampScore(rawFeedback.contentScore, 75),
          strengths,
          improvements,
        },
        usedModel,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/voice-coach');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 1b. POST /api/ai/voice-rubric — University-grade 10-point Rubric Grading via Gemini 4 Neon
  app.post('/api/ai/voice-rubric', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        scenario?: unknown;
        topic?: unknown;
        turns?: unknown;
        userName?: unknown;
        companionName?: unknown;
      };

      const validScenarios = new Set<VoiceCoachScenarioId>([
        'eng101_speaking',
        'project_defense',
        'feynman_oral',
        'free_qa',
      ]);
      const scenario: VoiceCoachScenarioId =
        typeof body.scenario === 'string' && validScenarios.has(body.scenario as VoiceCoachScenarioId)
          ? (body.scenario as VoiceCoachScenarioId)
          : 'project_defense';

      if (!Array.isArray(body.turns) || body.turns.length === 0) {
        res.status(400).json({
          error: 'Buổi luyện cần có ít nhất 1 lượt hỏi-đáp thật trước khi chốt Phiếu chấm Rubric thang 10.',
        });
        return;
      }

      const sanitizedTurns = body.turns
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .slice(0, 20)
        .map((t, idx) => {
          const fb = t.feedback && typeof t.feedback === 'object' ? (t.feedback as Record<string, unknown>) : {};
          return {
            index: idx + 1,
            transcript: typeof t.transcript === 'string' ? t.transcript.trim().slice(0, 1200) : '',
            reply: typeof t.reply === 'string' ? t.reply.trim().slice(0, 900) : '',
            followUpQuestion:
              typeof t.followUpQuestion === 'string' ? t.followUpQuestion.trim().slice(0, 400) : '',
            pronunciationScore: clampScore(fb.pronunciationScore, 0),
            grammarScore: clampScore(fb.grammarScore, 0),
            contentScore: clampScore(fb.contentScore, 0),
          };
        })
        .filter((t) => t.transcript.length > 0 || t.reply.length > 0);

      if (sanitizedTurns.length === 0) {
        res.status(400).json({
          error: 'Không tìm thấy nội dung hội thoại hợp lệ để lập Phiếu chấm Rubric.',
        });
        return;
      }

      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 200) : 'Buổi vấn đáp học thuật';
      const userName =
        typeof body.userName === 'string' && body.userName.trim()
          ? body.userName.trim().slice(0, 40)
          : 'Anh';
      const companionName =
        typeof body.companionName === 'string' && body.companionName.trim()
          ? body.companionName.trim().slice(0, 40)
          : 'Em';

      const scenarioLabelMap: Record<VoiceCoachScenarioId, string> = {
        eng101_speaking: 'Luyện nói Tiếng Anh (ENG101 / IELTS Speaking)',
        project_defense: 'Bảo vệ đồ án đại học (Hội đồng phản biện kỹ thuật)',
        feynman_oral: 'Vấn đáp hiểu bản chất (Feynman Oral)',
        free_qa: 'Hỏi đáp học thuật rảnh tay',
      };

      const turnsTranscriptBlock = sanitizedTurns
        .map(
          (t) =>
            `[Lượt ${t.index}]
- Người học nói: ${t.transcript}
- Phản hồi giảng viên/AI: ${t.reply}${t.followUpQuestion ? `\n- Câu hỏi vặn: ${t.followUpQuestion}` : ''}
- Điểm lượt (0-100): Phát âm ${t.pronunciationScore} | Diễn đạt/Ngữ pháp ${t.grammarScore} | Nội dung ${t.contentScore}`
        )
        .join('\n\n');

      const result = await executeAI({
        req,
        requestedModel: 'gemini-4-neon',
        systemInstruction: `Bạn là Chủ tịch Hội đồng chấm Vấn đáp & Bảo vệ Đồ án Đại học của ScholarOS.
Hãy đọc trung thực toàn bộ các lượt hỏi-đáp thật của sinh viên ${userName} và lập một Phiếu chấm Rubric chuẩn đại học trên thang điểm 10 (làm tròn 1 chữ số thập phân, ví dụ 7.8 hoặc 8.5).
QUY TẮC NGHIÊM NGẶT:
1. Chấm khách quan, sát thực tế dựa 100% trên câu trả lời thật của người học — KHÔNG nịnh hót hay bịa chi tiết người học chưa nói.
2. Luôn trả về đúng 4 tiêu chí trong mảng "criteria" theo đúng thứ tự:
   - id: "knowledge", name: "Độ vững kiến thức", weightLabel: "Trọng số 40%"
   - id: "critical_thinking", name: "Tư duy phản biện", weightLabel: "Trọng số 30%"
   - id: "delivery", name: "Diễn đạt / Phát âm", weightLabel: "Trọng số 30%"
   - id: "overall", name: "Tổng điểm thang 10", weightLabel: "Quy đổi chuẩn đại học"
3. Điểm của tiêu chí "overall" phải khớp với "overallScore10" (tính nhất quán theo trọng số 40% - 30% - 30% của 3 tiêu chí trên).
4. "committeeVerdict": nhận xét hội đồng súc tích 2-4 câu Tiếng Việt sắc bén, mang tính xây dựng, xưng hô tôn trọng với ${userName} (có thể gắn giọng đồng hành từ ${companionName} khi góp ý).
5. "actionItems": đúng 3 việc cụ thể cần cải thiện trước ngày thi / bảo vệ, mỗi mục có { title, detail }.`,
        promptText: `Kịch bản buổi luyện: ${scenarioLabelMap[scenario]}
Chủ đề: ${topic}
Tổng số lượt hỏi-đáp: ${sanitizedTurns.length}

Chi tiết các lượt hội thoại thật:
${turnsTranscriptBlock}

Hãy tổng hợp và xuất Phiếu chấm Rubric thang 10 theo đúng JSON schema.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore10: {
              type: Type.NUMBER,
              description: 'Tổng điểm cuối cùng trên thang 10 (0.0 đến 10.0, làm tròn 1 chữ số thập phân).',
            },
            gradeLabel: {
              type: Type.STRING,
              description: 'Xếp loại chuẩn đại học (VD: Xuất sắc (A+), Giỏi (A), Khá giỏi (B+), Khá (B), Trung bình khá (C+), Cần cải thiện).',
            },
            criteria: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  score10: { type: Type.NUMBER },
                  weightLabel: { type: Type.STRING },
                  assessment: { type: Type.STRING },
                },
                required: ['id', 'name', 'score10', 'weightLabel', 'assessment'],
              },
            },
            committeeVerdict: {
              type: Type.STRING,
              description: 'Nhận xét tổng hợp của hội đồng (2-4 câu Tiếng Việt cụ thể, khách quan).',
            },
            actionItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                },
                required: ['title', 'detail'],
              },
            },
          },
          required: ['overallScore10', 'gradeLabel', 'criteria', 'committeeVerdict', 'actionItems'],
        },
      });

      const clampScore10 = (raw: unknown, fallback: number): number => {
        const n = typeof raw === 'number' ? raw : Number(raw);
        if (!Number.isFinite(n)) return fallback;
        const clamped = Math.max(0, Math.min(10, n));
        return Math.round(clamped * 10) / 10;
      };

      const parsed = safeJsonParse<Record<string, unknown>>(result.text, {});
      const avgContent10 =
        Math.round(
          (sanitizedTurns.reduce((s, t) => s + t.contentScore, 0) / sanitizedTurns.length / 10) * 10
        ) / 10;
      const avgGrammar10 =
        Math.round(
          (sanitizedTurns.reduce((s, t) => s + t.grammarScore, 0) / sanitizedTurns.length / 10) * 10
        ) / 10;
      const avgPron10 =
        Math.round(
          (sanitizedTurns.reduce((s, t) => s + t.pronunciationScore, 0) / sanitizedTurns.length / 10) *
            10
        ) / 10;

      const rawCriteria = Array.isArray(parsed.criteria) ? parsed.criteria : [];
      const defaultCriteriaDefs = [
        { id: 'knowledge', name: 'Độ vững kiến thức', weightLabel: 'Trọng số 40%', fallback: avgContent10 },
        { id: 'critical_thinking', name: 'Tư duy phản biện', weightLabel: 'Trọng số 30%', fallback: avgGrammar10 },
        { id: 'delivery', name: 'Diễn đạt / Phát âm', weightLabel: 'Trọng số 30%', fallback: avgPron10 },
      ];

      const coreCriteria = defaultCriteriaDefs.map((def, idx) => {
        const matched = rawCriteria.find(
          (c): c is Record<string, unknown> =>
            Boolean(
              c &&
                typeof c === 'object' &&
                ((c as Record<string, unknown>).id === def.id ||
                  String((c as Record<string, unknown>).name || '')
                    .toLowerCase()
                    .includes(def.name.toLowerCase().slice(0, 8)))
            )
        ) || (rawCriteria[idx] && typeof rawCriteria[idx] === 'object' ? (rawCriteria[idx] as Record<string, unknown>) : null);

        return {
          id: def.id,
          name: def.name,
          score10: clampScore10(matched?.score10, def.fallback),
          weightLabel:
            typeof matched?.weightLabel === 'string' && matched.weightLabel.trim()
              ? matched.weightLabel.trim().slice(0, 40)
              : def.weightLabel,
          assessment:
            typeof matched?.assessment === 'string' && matched.assessment.trim()
              ? matched.assessment.trim().slice(0, 320)
              : 'Thể hiện mức nắm bài cơ bản, cần đào sâu thêm dẫn chứng và ví dụ cụ thể.',
        };
      });

      const computedWeighted10 =
        Math.round(
          (coreCriteria[0].score10 * 0.4 +
            coreCriteria[1].score10 * 0.3 +
            coreCriteria[2].score10 * 0.3) *
            10
        ) / 10;
      const overallScore10 = clampScore10(parsed.overallScore10, computedWeighted10);

      const overallMatched = rawCriteria.find(
        (c): c is Record<string, unknown> =>
          Boolean(
            c &&
              typeof c === 'object' &&
              ((c as Record<string, unknown>).id === 'overall' ||
                String((c as Record<string, unknown>).name || '')
                  .toLowerCase()
                  .includes('tổng điểm'))
          )
      );

      const gradeFromScore = (s: number): string => {
        if (s >= 9.0) return 'Xuất sắc (A+)';
        if (s >= 8.5) return 'Giỏi (A)';
        if (s >= 7.8) return 'Khá giỏi (B+)';
        if (s >= 7.0) return 'Khá (B)';
        if (s >= 6.0) return 'Trung bình khá (C+)';
        return 'Cần rèn thêm (C)';
      };

      const gradeLabel =
        typeof parsed.gradeLabel === 'string' && parsed.gradeLabel.trim()
          ? parsed.gradeLabel.trim().slice(0, 48)
          : gradeFromScore(overallScore10);

      const criteria = [
        ...coreCriteria,
        {
          id: 'overall',
          name: 'Tổng điểm thang 10',
          score10: overallScore10,
          weightLabel: gradeLabel,
          assessment:
            typeof overallMatched?.assessment === 'string' && overallMatched.assessment.trim()
              ? overallMatched.assessment.trim().slice(0, 320)
              : `Tổng hợp từ ${sanitizedTurns.length} lượt hỏi-đáp thật theo chuẩn đánh giá đại học.`,
        },
      ];

      const actionItems = Array.isArray(parsed.actionItems)
        ? parsed.actionItems
            .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .map((item) => ({
              title: typeof item.title === 'string' ? item.title.trim().slice(0, 140) : '',
              detail: typeof item.detail === 'string' ? item.detail.trim().slice(0, 320) : '',
            }))
            .filter((item) => item.title.length > 0 || item.detail.length > 0)
            .slice(0, 3)
        : [];

      const committeeVerdict =
        typeof parsed.committeeVerdict === 'string' && parsed.committeeVerdict.trim()
          ? parsed.committeeVerdict.trim().slice(0, 900)
          : `${userName} đã hoàn thành ${sanitizedTurns.length} lượt vấn đáp với tổng điểm ${overallScore10.toFixed(1)}/10 (${gradeLabel}). Hãy ưu tiên khắc phục 3 điểm cải thiện bên dưới trước ngày thi/bảo vệ.`;

      res.json({
        overallScore10,
        gradeLabel,
        criteria,
        committeeVerdict,
        actionItems,
        turnsEvaluated: sanitizedTurns.length,
        usedModel: result.usedModel || 'gemini-4-neon',
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/voice-rubric');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. POST /api/ai/transcribe-lecture — Direct Gemini 4 Audio Lecture Transcription, KaTeX Summary & Flashcards
  app.post('/api/ai/transcribe-lecture', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        audioBase64?: unknown;
        mimeType?: unknown;
        fileName?: unknown;
        title?: unknown;
        language?: unknown;
        subjectArea?: unknown;
        model?: unknown;
        customApiKey?: unknown;
      };

      const { data: cleanAudioBase64, dataUrlMime } = extractBase64AudioPayload(body.audioBase64);
      if (!cleanAudioBase64 || cleanAudioBase64.length < 32) {
        res.status(400).json({
          error: 'Chưa nhận được tệp hoặc đoạn ghi âm hợp lệ. Anh hãy ghi âm hoặc chọn file âm thanh trước nhé.',
        });
        return;
      }

      const byteSize = estimateBase64Bytes(cleanAudioBase64);
      if (byteSize > MAX_AUDIO_BYTES) {
        res.status(413).json({
          error: 'Tệp âm thanh vượt quá giới hạn tối đa 20MB. Anh hãy nén nhẹ hoặc cắt đoạn dưới 20MB nhé.',
        });
        return;
      }

      const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : '';
      const audioMimeType = normalizeAudioMimeType(
        body.mimeType || dataUrlMime,
        fileName
      );
      if (!SUPPORTED_AUDIO_MIME_TYPES.has(audioMimeType)) {
        res.status(400).json({
          error: `Định dạng file âm thanh (${audioMimeType}) chưa được hỗ trợ. Hỗ trợ: .mp3, .wav, .m4a, .ogg, .webm.`,
        });
        return;
      }

      const preferredModel = resolveGemini4AudioModel(body.model, 'gemini-4-neon');
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
      const language = typeof body.language === 'string' ? body.language.trim().slice(0, 60) : 'vi-VN';
      const subjectArea = typeof body.subjectArea === 'string' ? body.subjectArea.trim().slice(0, 120) : '';

      const systemInstruction = `Bạn là trợ lý học thuật chuyên chép lời bài giảng và biên soạn sổ tay chuẩn đại học dùng Gemini 4 Audio trong ScholarOS.

NHIỆM VỤ:
1. Nghe thật kỹ toàn bộ file ghi âm bài giảng đính kèm và chép lời sạch, chính xác, ngắt câu & chia đoạn rõ ràng ("transcript"). Giữ nguyên thuật ngữ chuyên môn, tên hàm/code, ký hiệu toán học.
2. Biên soạn "summaryMarkdown" là một bản tóm tắt bài giảng chuẩn Markdown + KaTeX:
   - Có tiêu đề rõ ràng (\`# ...\`, \`## ...\`), định nghĩa cốt lõi, các bước/cơ chế, ví dụ minh họa và lưu ý dễ nhầm.
   - Mọi công thức toán học, ký hiệu biến, độ phức tạp thuật toán PHẢI viết chuẩn KaTeX: inline \`$...$\` (ví dụ \`$O(n \\log n)$\`, \`$f'(x) = 2x$\`) và công thức độc lập \`$$...$$\`.
   - Ngắn gọn, súc tích, có cấu trúc học thuật để lưu thẳng vào Sổ tay Tri thức.
3. Chắt lọc "keyTakeaways": 4 đến 7 ý chính quan trọng nhất dạng câu ngắn, súc tích.
4. Tạo "flashcards": 5 đến 10 thẻ nhớ SM-2 chất lượng cao (\`front\`, \`back\`, \`hint\`) bao phủ đúng kiến thức xuất hiện trong bài giảng (có thể chứa công thức KaTeX \`$...$\`).

QUY TẮC:
- Chỉ bám sát nội dung thật có trong âm thanh; không tự bịa kiến thức ngoài bài giảng.
- Trả về đúng JSON hợp lệ theo schema.`;

      const promptLines = [
        title ? `Tiêu đề bài giảng gợi ý: ${title}` : '',
        fileName ? `Tên tệp ghi âm: ${fileName}` : '',
        subjectArea ? `Lĩnh vực / Môn học: ${subjectArea}` : '',
        `Ngôn ngữ ưu tiên: ${language || 'Tự động theo bài giảng (ưu tiên Tiếng Việt & giữ thuật ngữ gốc)'}`,
        'Hãy nghe toàn bộ âm thanh đính kèm và trả về bản chép lời sạch (transcript), bản tóm tắt chuẩn KaTeX (summaryMarkdown), các ý chính (keyTakeaways) và bộ thẻ Flashcards (flashcards).',
      ].filter(Boolean);

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          transcript: {
            type: Type.STRING,
            description: 'Bản chép lời đầy đủ, sạch dấu câu và chia đoạn mạch lạc từ âm thanh bài giảng.',
          },
          summaryMarkdown: {
            type: Type.STRING,
            description: 'Bản tóm tắt bài giảng chuẩn Markdown và KaTeX ($...$, $$...$$).',
          },
          keyTakeaways: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4-7 ý chính trọng tâm của bài giảng.',
          },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING, description: 'Câu hỏi hoặc khái niệm mặt trước thẻ.' },
                back: { type: Type.STRING, description: 'Đáp án ngắn gọn, chính xác mặt sau thẻ.' },
                hint: { type: Type.STRING, description: 'Gợi ý nhớ nhanh hoặc ví dụ ngắn.' },
              },
              required: ['front', 'back', 'hint'],
            },
            description: '5-10 thẻ Flashcards SM-2 bám sát bài giảng.',
          },
        },
        required: ['transcript', 'summaryMarkdown', 'keyTakeaways', 'flashcards'],
      };

      const keys = resolveAudioApiKeys(req, body.customApiKey);
      const { text, usedModel } = await executeGemini4AudioJson({
        keys,
        preferredModel,
        systemInstruction,
        promptText: promptLines.join('\n'),
        audioMimeType,
        audioBase64: cleanAudioBase64,
        responseSchema,
      });

      const parsed = safeJsonParse<Record<string, unknown>>(text, {});
      const cleanTranscript =
        typeof parsed.transcript === 'string' && parsed.transcript.trim()
          ? parsed.transcript.trim()
          : '';
      const cleanSummary =
        typeof parsed.summaryMarkdown === 'string' && parsed.summaryMarkdown.trim()
          ? parsed.summaryMarkdown.trim()
          : cleanTranscript
            ? `# ${title || 'Tóm tắt bài giảng'}\n\n${cleanTranscript}`
            : '';

      const cleanTakeaways = Array.isArray(parsed.keyTakeaways)
        ? parsed.keyTakeaways
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter(Boolean)
            .slice(0, 10)
        : [];

      const cleanFlashcards = Array.isArray(parsed.flashcards)
        ? parsed.flashcards
            .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .map((item) => ({
              front: typeof item.front === 'string' ? item.front.trim() : '',
              back: typeof item.back === 'string' ? item.back.trim() : '',
              hint: typeof item.hint === 'string' ? item.hint.trim() : '',
            }))
            .filter((c) => c.front.length > 0 && c.back.length > 0)
            .slice(0, 14)
        : [];

      if (!cleanTranscript && !cleanSummary) {
        res.status(502).json({
          error: 'Không nghe rõ nội dung bài giảng trong tệp âm thanh này. Anh kiểm tra lại file hoặc thu âm rõ hơn nhé.',
        });
        return;
      }

      res.json({
        transcript: cleanTranscript,
        summaryMarkdown: cleanSummary,
        keyTakeaways: cleanTakeaways,
        flashcards: cleanFlashcards,
        usedModel,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/transcribe-lecture');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 16. Gemini 4 Interactive 3D Math Scene Generator (Oxyz, Polyhedra, Cross-sections, Surfaces + Vision Image Reading)
  app.post('/api/ai/math-3d', async (req: Request, res: Response) => {
    try {
      const { prompt, currentScene, subjectHint, model, imageBase64, imageMimeType, extractedText } =
        (req.body || {}) as {
          prompt?: string;
          currentScene?: Record<string, unknown>;
          subjectHint?: string;
          model?: string;
          imageBase64?: string;
          imageMimeType?: string;
          extractedText?: string;
        };

      let cleanImageData = typeof imageBase64 === 'string' ? imageBase64.trim() : '';
      let cleanImageMime =
        typeof imageMimeType === 'string' ? imageMimeType.trim().toLowerCase() : 'image/png';
      const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(cleanImageData);
      if (dataUrlMatch) {
        cleanImageMime = dataUrlMatch[1].toLowerCase();
        cleanImageData = dataUrlMatch[2];
      }
      cleanImageData = cleanImageData.replace(/\s+/g, '');
      const hasImage = cleanImageData.length > 0 && cleanImageMime.startsWith('image/');

      const cleanExtracted =
        typeof extractedText === 'string' ? extractedText.trim().slice(0, 2500) : '';
      const rawPrompt = String(prompt || '').trim().slice(0, 2000);
      const cleanPrompt =
        rawPrompt ||
        (hasImage
          ? 'Đọc kỹ toàn bộ đề bài toán học trong ảnh và dựng mô hình hình học 3D chuẩn tọa độ Oxyz tương tác (nét đứt cạnh khuất, đường cao, thiết diện nếu có).'
          : cleanExtracted
            ? `Dựng mô hình Toán 3D minh họa đề bài: ${cleanExtracted.slice(0, 400)}`
            : '');

      if (!cleanPrompt && !hasImage && !cleanExtracted) {
        res.status(400).json({ error: 'Vui lòng nhập mô tả hoặc khoanh/dán ảnh đề Toán 3D cần dựng.' });
        return;
      }

      const refineContext = currentScene
        ? `\n\nMô hình 3D hiện tại (hãy giữ lại cấu trúc hợp lý và chỉnh sửa/bổ sung đúng theo yêu cầu mới):\n${JSON.stringify(currentScene).slice(0, 6000)}`
        : '';
      const extractedContext = cleanExtracted
        ? `\n\nNội dung chữ / công thức KaTeX trích từ đề bài:\n"""\n${cleanExtracted}\n"""`
        : '';

      const result = await executeAI({
        req,
        requestedModel: model || 'gemini-4-neon',
        hasPastedImages: hasImage,
        attachments: hasImage
          ? [
              {
                mimeType: cleanImageMime === 'image/jpg' ? 'image/jpeg' : cleanImageMime,
                data: cleanImageData,
                fileName: 'de-toan-3d.png',
              },
            ]
          : undefined,
        systemInstruction:
          'Em là chuyên gia Hình học không gian & Giải tích Oxyz. Nhiệm vụ: đọc thật kỹ đề bài (bao gồm ảnh chụp đề bài & công thức LaTeX nếu có) và sinh JSON tọa độ 3D chính xác (hệ trục thuận tay phải: Ox hướng trước-trái, Oy hướng phải, Oz thẳng đứng hướng lên trên). Luôn dùng tọa độ số thực hợp lý quanh [-4, 4], đặt dashed: true cho cạnh khuất/đường cao/đường phụ, đặt isCrossSection: true và màu #10B981 hoặc #F59E0B cho thiết diện. Nếu là đồ thị hàm z = f(x, y), ghi surface.expression dùng + - * / ^, x, y, t, sin, cos, sqrt, abs, exp, pi. Viết summary & keyFormulas ngắn gọn bằng tiếng Việt kèm LaTeX $...$ / $$...$$.',
        promptText: `Môn/Ngữ cảnh: ${String(subjectHint || 'Toán học 3D').slice(0, 120)}
Yêu cầu vẽ 3D: "${cleanPrompt}"${extractedContext}${refineContext}

Hãy trả về JSON đầy đủ để dựng hình 3D tương tác chính xác và đẹp mắt.`,
        geminiResponseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            axisBounds: { type: Type.NUMBER },
            showAxes: { type: Type.BOOLEAN },
            showGrid: { type: Type.BOOLEAN },
            summary: { type: Type.STRING },
            keyFormulas: { type: Type.ARRAY, items: { type: Type.STRING } },
            points: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  coords: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  color: { type: Type.STRING },
                },
                required: ['id', 'label', 'coords'],
              },
            },
            segments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  from: { type: Type.STRING },
                  to: { type: Type.STRING },
                  dashed: { type: Type.BOOLEAN },
                  color: { type: Type.STRING },
                  thickness: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                },
                required: ['from', 'to'],
              },
            },
            faces: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pointIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                  color: { type: Type.STRING },
                  opacity: { type: Type.NUMBER },
                  isCrossSection: { type: Type.BOOLEAN },
                  label: { type: Type.STRING },
                },
                required: ['pointIds'],
              },
            },
            vectors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  from: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  to: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  label: { type: Type.STRING },
                  color: { type: Type.STRING },
                },
                required: ['from', 'to'],
              },
            },
            spheres: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  center: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  radius: { type: Type.NUMBER },
                  color: { type: Type.STRING },
                  label: { type: Type.STRING },
                },
                required: ['center', 'radius'],
              },
            },
            planes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  normal: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  d: { type: Type.NUMBER },
                  size: { type: Type.NUMBER },
                  color: { type: Type.STRING },
                  opacity: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                },
                required: ['normal', 'd'],
              },
            },
            surface: {
              type: Type.OBJECT,
              properties: {
                expression: { type: Type.STRING },
                xRange: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                yRange: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                resolution: { type: Type.NUMBER },
                color: { type: Type.STRING },
                wireframe: { type: Type.BOOLEAN },
                label: { type: Type.STRING },
              },
              required: ['expression'],
            },
            sliderParam: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                min: { type: Type.NUMBER },
                max: { type: Type.NUMBER },
                step: { type: Type.NUMBER },
                initial: { type: Type.NUMBER },
                unit: { type: Type.STRING },
              },
              required: ['label', 'min', 'max', 'step', 'initial'],
            },
          },
          required: ['title', 'points', 'segments', 'faces'],
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(result.text, {});
      if (!parsed || typeof parsed !== 'object' || !parsed.title) {
        res.status(502).json({
          error: 'AI trả về cấu trúc hình 3D chưa hợp lệ. Anh thử mô tả rõ hơn chút nhé.',
        });
        return;
      }

      res.json({
        scene: {
          ...parsed,
          id: `m3d_${Date.now().toString(36)}`,
          prompt: cleanPrompt,
          usedModel: result.usedModel,
          createdAt: new Date().toISOString(),
        },
        usedModel: result.usedModel,
      });
    } catch (err) {
      const formatted = formatAIError(err, '/api/ai/math-3d');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 17. Google Genie 4 Live World Ephemeral Session & Cancel Endpoints (v1beta Interactions API)
  app.post('/api/ai/genie/session', async (req: Request, res: Response) => {
    const keys = getGeminiApiKeys(req);
    if (keys.length === 0) {
      res.status(400).json({
        error: 'Chưa cấu hình Gemini API key. Hãy thêm API key trong Cài đặt hoặc biến môi trường.',
      });
      return;
    }

    let lastErr: unknown = null;
    for (const apiKey of keys) {
      const serverAi = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
      try {
        const interaction = await serverAi.interactions.create(
          {
            model: 'models/genie-4',
            api_version: 'v1beta',
          },
          { timeout_ms: 30_000 }
        );
        try {
          const tokenResp = await serverAi.interactions.authTokens.create(
            interaction.id,
            { api_version: 'v1beta' },
            { timeout_ms: 30_000 }
          );
          res.json({
            interactionId: interaction.id,
            authToken: tokenResp.auth_token,
          });
          return;
        } catch (tokenErr) {
          await serverAi.interactions
            .cancel(interaction.id, { api_version: 'v1beta' }, { timeout_ms: 15_000 })
            .catch(() => {});
          throw tokenErr;
        }
      } catch (err) {
        lastErr = err;
        if (isAuthOrKeyError(err)) {
          continue;
        }
        break;
      }
    }

    const formatted = formatAIError(lastErr, '/api/ai/genie/session');
    res.status(formatted.status).json({ error: formatted.message });
  });

  app.post(
    '/api/ai/genie/cancel',
    express.text({ type: 'text/plain', limit: '64kb' }),
    async (req: Request, res: Response) => {
      try {
        let parsedBody: Record<string, unknown> = {};
        if (typeof req.body === 'string') {
          parsedBody = safeJsonParse<Record<string, unknown>>(req.body, {});
        } else if (req.body && typeof req.body === 'object') {
          parsedBody = req.body as Record<string, unknown>;
        }
        const interactionId =
          typeof parsedBody.interactionId === 'string' ? parsedBody.interactionId.trim() : '';
        if (interactionId) {
          const keys = getGeminiApiKeys(req);
          if (keys[0]) {
            const serverAi = new GoogleGenAI({ apiKey: keys[0], apiVersion: 'v1beta' });
            await serverAi.interactions
              .cancel(interactionId, { api_version: 'v1beta' }, { timeout_ms: 15_000 })
              .catch(() => {});
          }
        }
      } catch {
        // Best-effort cleanup
      }
      res.json({ ok: true });
    }
  );

  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  const hasDist = fs.existsSync(distIndexPath);

  if (process.env.NODE_ENV === 'production' && hasDist) {
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      })
    );
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(distIndexPath);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScholarOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

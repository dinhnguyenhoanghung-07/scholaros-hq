export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com';

interface TutorAttachmentInput {
  mimeType?: string;
  data?: string;
  fileName?: string;
  textContent?: string;
}

type PastedImageInput =
  | string
  | {
      data?: string;
      base64?: string;
      mimeType?: string;
      label?: string;
    };

export interface ParsedAiBody {
  message?: string;
  prompt?: string;
  model?: string;
  systemInstruction?: string;
  history?: Array<{ role?: string; content?: string; text?: string }>;
  noteTitle?: string;
  noteContent?: string;
  action?: 'feynman' | 'socratic' | 'key_points' | 'chat';
  tutorMode?: string;
  hintMode?: boolean;
  longTermMemory?: string[];
  attachments?: TutorAttachmentInput[];
  pastedImages?: PastedImageInput[];
  enableWebSearch?: boolean;
  companionName?: string;
  userName?: string;
}

export interface GeminiContentPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

async function parseAiRequestPayload(request: Request): Promise<ParsedAiBody> {
  const raw = (await request.json().catch(() => ({}))) as {
    encoded?: boolean;
    payload?: string;
  } & ParsedAiBody;
  if (raw && raw.encoded && typeof raw.payload === 'string') {
    try {
      return JSON.parse(decodeBase64Utf8(raw.payload)) as ParsedAiBody;
    } catch {
      return {};
    }
  }
  return raw || {};
}

function parseInlineImageInput(item: PastedImageInput): { mimeType: string; data: string } | null {
  if (typeof item === 'string') {
    const trimmed = item.trim();
    if (!trimmed) return null;
    const match = /^data:([^;,]+);base64,(.+)$/i.exec(trimmed);
    if (match) {
      return { mimeType: match[1], data: match[2] };
    }
    return { mimeType: 'image/png', data: trimmed };
  }
  if (!item || typeof item !== 'object') return null;
  const rawData = (item.data || item.base64 || '').trim();
  if (!rawData) return null;
  const match = /^data:([^;,]+);base64,(.+)$/i.exec(rawData);
  if (match) {
    return { mimeType: item.mimeType || match[1], data: match[2] };
  }
  return { mimeType: item.mimeType || 'image/png', data: rawData };
}

export function buildWorkerSystemInstruction(body: ParsedAiBody): string {
  const sections: string[] = [];
  if (body.systemInstruction && body.systemInstruction.trim()) {
    sections.push(body.systemInstruction.trim());
  }

  const personaParts: string[] = [];
  if (body.companionName?.trim()) personaParts.push(`Tên gia sư AI: ${body.companionName.trim()}`);
  if (body.userName?.trim()) personaParts.push(`Người học: ${body.userName.trim()}`);
  if (body.action) personaParts.push(`Hành động: ${body.action}`);
  if (body.tutorMode) personaParts.push(`Chế độ gia sư: ${body.tutorMode}`);
  if (body.hintMode) {
    personaParts.push('Chế độ gợi ý (hintMode): Gợi mở từng bước, không giải hộ đáp án ngay.');
  }
  if (personaParts.length > 0) {
    sections.push(personaParts.join(' | '));
  }

  if (body.noteTitle?.trim() || body.noteContent?.trim()) {
    const noteTitle = body.noteTitle?.trim() || 'Tài liệu đang học';
    const noteContent = (body.noteContent || '').trim().slice(0, 8000);
    sections.push(`Ngữ cảnh bài học (${noteTitle}):\n${noteContent}`);
  }

  if (Array.isArray(body.longTermMemory) && body.longTermMemory.length > 0) {
    const cleanMemory = body.longTermMemory
      .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
      .slice(0, 20);
    if (cleanMemory.length > 0) {
      sections.push(`Trí nhớ dài hạn của người học:\n- ${cleanMemory.join('\n- ')}`);
    }
  }

  return sections.join('\n\n').trim();
}

export function buildGeminiContents(body: ParsedAiBody) {
  const contents: Array<{ role: 'user' | 'model'; parts: GeminiContentPart[] }> = [];
  if (Array.isArray(body.history)) {
    for (const h of body.history.slice(-12)) {
      const txt = (h.content || h.text || '').trim();
      if (!txt) continue;
      contents.push({
        role: h.role === 'assistant' || h.role === 'model' ? 'model' : 'user',
        parts: [{ text: txt }],
      });
    }
  }

  const userParts: GeminiContentPart[] = [];
  const rawUserText = (body.message || body.prompt || '').trim();
  const fallbackActionPrompt =
    !rawUserText && body.action && body.action !== 'chat'
      ? `Thực hiện chế độ ${body.action} cho bài học "${body.noteTitle?.trim() || 'hiện tại'}".`
      : '';
  const effectiveUserText = rawUserText || fallbackActionPrompt;
  if (effectiveUserText) {
    userParts.push({ text: effectiveUserText });
  }

  if (Array.isArray(body.attachments)) {
    for (const att of body.attachments) {
      if (!att || typeof att !== 'object') continue;
      if (typeof att.textContent === 'string' && att.textContent.trim()) {
        userParts.push({
          text: `[Tệp đính kèm: ${att.fileName || att.mimeType || 'document'}]\n${att.textContent.trim().slice(0, 12000)}`,
        });
      } else if (typeof att.data === 'string' && att.data.trim()) {
        const parsed = parseInlineImageInput({
          data: att.data,
          mimeType: att.mimeType || 'application/octet-stream',
        });
        if (parsed) {
          userParts.push({ inlineData: parsed });
        }
      }
    }
  }

  if (Array.isArray(body.pastedImages)) {
    for (const img of body.pastedImages) {
      const parsed = parseInlineImageInput(img);
      if (parsed) {
        userParts.push({ inlineData: parsed });
      }
    }
  }

  if (userParts.length > 0) {
    contents.push({ role: 'user', parts: userParts });
  }
  return contents;
}

export function extractGeminiReplyText(data: unknown): string {
  const obj = data as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  } | null;
  const parts = obj?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((p) => p?.text || '').join('');
}

function createSseToNdjsonStream(
  upstreamBody: ReadableStream<Uint8Array>,
  requestedModel: string
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstreamBody.getReader();

  let buffer = '';
  let accumulatedText = '';
  let closed = false;

  const enqueueJsonLine = (
    controller: ReadableStreamDefaultController<Uint8Array>,
    obj: Record<string, unknown>
  ) => {
    controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
  };

  const flushSseLines = (
    controller: ReadableStreamDefaultController<Uint8Array>,
    finalFlush: boolean
  ): number => {
    const lines = buffer.split(/\r?\n/);
    buffer = finalFlush ? '' : lines.pop() ?? '';
    let emitted = 0;
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(jsonStr) as unknown;
        const delta = extractGeminiReplyText(parsed);
        if (delta) {
          accumulatedText += delta;
          enqueueJsonLine(controller, {
            type: 'chunk',
            delta,
            text: delta,
          });
          emitted += 1;
        }
      } catch {
        // Ignore malformed SSE keepalive frames
      }
    }
    return emitted;
  };

  return new ReadableStream<Uint8Array>({
    start(controller) {
      enqueueJsonLine(controller, {
        type: 'meta',
        resolvedModel: requestedModel,
        usedModel: requestedModel,
        routingReason: 'worker-sse-stream',
      });
    },
    async pull(controller) {
      if (closed) return;
      try {
        while (!closed) {
          const { value, done } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            flushSseLines(controller, true);
            enqueueJsonLine(controller, {
              type: 'done',
              reply: accumulatedText.trim(),
              text: accumulatedText.trim(),
              resolvedModel: requestedModel,
              usedModel: requestedModel,
              sources: [],
            });
            closed = true;
            controller.close();
            return;
          }
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            const emitted = flushSseLines(controller, false);
            if (emitted > 0) {
              return;
            }
          }
        }
      } catch (err) {
        closed = true;
        enqueueJsonLine(controller, {
          type: 'error',
          error: err instanceof Error ? err.message : 'Stream interrupted',
        });
        controller.close();
      }
    },
    cancel(reason) {
      closed = true;
      return reader.cancel(reason);
    },
  });
}

export async function handleAiStatusRoute(
  request: Request,
  corsHeaders: Record<string, string>,
  effectiveKey: string
): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      configured: Boolean(effectiveKey),
      geminiCustomKeyConfigured: Boolean(
        request.headers.get('x-gemini-api-key') || request.headers.get('x-gemini-api-keys')
      ),
      reachable: true,
      mode: effectiveKey ? 'backend_ready' : 'static_no_backend',
      model: 'gemini-2.5-flash',
      supportedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
      capabilities: {
        status: true,
        chat: Boolean(effectiveKey),
        chatStream: Boolean(effectiveKey),
        tutor: Boolean(effectiveKey),
        image: false,
        video: false,
        music: false,
        genie: false,
      },
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    }
  );
}

export async function handleAiCompletionRoute(
  request: Request,
  url: URL,
  corsHeaders: Record<string, string>,
  effectiveKey: string,
  fetchImpl: typeof fetch
): Promise<Response> {
  if (!effectiveKey) {
    return new Response(JSON.stringify({ error: 'Server missing GEMINI_API_KEY' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const body = await parseAiRequestPayload(request);
  const requestedModel = (body.model || 'gemini-2.5-flash').replace(/^models\//, '');
  const contents = buildGeminiContents(body);
  if (contents.length === 0) {
    return new Response(JSON.stringify({ error: 'Empty message payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const upstreamPayload: Record<string, unknown> = { contents };
  const resolvedSystemInstruction = buildWorkerSystemInstruction(body);
  if (resolvedSystemInstruction) {
    upstreamPayload.systemInstruction = {
      parts: [{ text: resolvedSystemInstruction }],
    };
  }

  const isStreamRequest = url.pathname === '/api/ai/chat-stream';
  const upstreamEndpoint = isStreamRequest
    ? `${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(requestedModel)}:streamGenerateContent?alt=sse`
    : `${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(requestedModel)}:generateContent`;

  const upstreamRes = await fetchImpl(upstreamEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': effectiveKey,
    },
    body: JSON.stringify(upstreamPayload),
    signal: request.signal,
  });

  if (!upstreamRes.ok) {
    const upstreamJson = (await upstreamRes.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    return new Response(
      JSON.stringify({
        error: upstreamJson?.error?.message || `Upstream Gemini HTTP ${upstreamRes.status}`,
      }),
      {
        status: upstreamRes.status,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }

  const upstreamContentType = (upstreamRes.headers.get('Content-Type') || '').toLowerCase();
  if (isStreamRequest && upstreamContentType.includes('text/event-stream') && upstreamRes.body) {
    return new Response(createSseToNdjsonStream(upstreamRes.body, requestedModel), {
      status: 200,
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', ...corsHeaders },
    });
  }

  const upstreamJson = (await upstreamRes.json().catch(() => ({}))) as unknown;
  const replyText = extractGeminiReplyText(upstreamJson).trim();

  if (isStreamRequest) {
    const ndjson =
      [
        JSON.stringify({
          type: 'meta',
          resolvedModel: requestedModel,
          usedModel: requestedModel,
          routingReason: 'worker-adapter',
        }),
        JSON.stringify({
          type: 'chunk',
          delta: replyText,
          text: replyText,
        }),
        JSON.stringify({
          type: 'done',
          reply: replyText,
          text: replyText,
          resolvedModel: requestedModel,
          usedModel: requestedModel,
          sources: [],
        }),
      ].join('\n') + '\n';

    return new Response(ndjson, {
      status: 200,
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', ...corsHeaders },
    });
  }

  return new Response(
    JSON.stringify({
      reply: replyText,
      text: replyText,
      resolvedModel: requestedModel,
      usedModel: requestedModel,
      sources: [],
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    }
  );
}

export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com';

interface ParsedAiBody {
  message?: string;
  prompt?: string;
  model?: string;
  systemInstruction?: string;
  history?: Array<{ role?: string; content?: string; text?: string }>;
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

function buildGeminiContents(body: ParsedAiBody) {
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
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
  const userText = (body.message || body.prompt || '').trim();
  if (userText) {
    contents.push({ role: 'user', parts: [{ text: userText }] });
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

  const flushSseLines = (controller: ReadableStreamDefaultController<Uint8Array>, finalFlush: boolean) => {
    const lines = buffer.split(/\r?\n/);
    buffer = finalFlush ? '' : lines.pop() ?? '';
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
            text: accumulatedText,
          });
        }
      } catch {
        // Ignore malformed SSE keepalive frames
      }
    }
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
        const { value, done } = await reader.read();
        if (done) {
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
          flushSseLines(controller, false);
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
  if (body.systemInstruction && body.systemInstruction.trim()) {
    upstreamPayload.systemInstruction = {
      parts: [{ text: body.systemInstruction.trim() }],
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

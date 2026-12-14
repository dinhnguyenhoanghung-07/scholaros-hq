export interface Env {
  GEMINI_API_KEY: string;
  SCHOLAR_AUTH_TOKEN: string;
  ALLOWED_ORIGINS?: string;
  MAX_REQUEST_BYTES?: string;
  RATE_LIMIT_PER_MIN?: string;
}

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com';
const DEFAULT_ALLOWED_ORIGINS = ['https://scholaros-hung2007.ai.studio', 'https://aistudio.google.com'];
const rateWindowCounters = new Map<string, { windowStart: number; count: number }>();

function isAllowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin) return false;
  const allowlist = new Set([
    ...DEFAULT_ALLOWED_ORIGINS,
    ...(env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ]);
  if (allowlist.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.pages.dev')) {
      return true;
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function buildCorsHeaders(origin: string | null, allowed: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, X-Scholar-Token, x-gemini-api-key, x-gemini-api-keys',
    Vary: 'Origin',
  };
  if (origin && allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function checkRateLimit(clientKey: string, maxPerMin: number): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const entry = rateWindowCounters.get(clientKey);
  if (!entry || now - entry.windowStart >= windowMs) {
    rateWindowCounters.set(clientKey, { windowStart: now, count: 1 });
    return true;
  }
  if (entry.count >= maxPerMin) return false;
  entry.count += 1;
  return true;
}

function resolveEffectiveGeminiKey(request: Request, env: Env): string {
  const headerKeys = request.headers.get('x-gemini-api-keys') || '';
  const singleHeaderKey = request.headers.get('x-gemini-api-key') || '';
  const byokFirst =
    singleHeaderKey.trim() ||
    headerKeys
      .split(/[\r\n,;]+/)
      .map((k) => k.trim())
      .find(Boolean) ||
    '';
  return byokFirst || (env.GEMINI_API_KEY || '').trim();
}

function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

interface ParsedAiBody {
  message?: string;
  prompt?: string;
  model?: string;
  systemInstruction?: string;
  history?: Array<{ role?: string; content?: string; text?: string }>;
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

function extractGeminiReplyText(data: unknown): string {
  const obj = data as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  } | null;
  const parts = obj?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => p?.text || '')
    .join('')
    .trim();
}

export async function handleWorkerRequest(
  request: Request,
  env: Env,
  fetchImpl: typeof fetch = fetch
): Promise<Response> {
  const origin = request.headers.get('Origin');
  const originAllowed = !origin || isAllowedOrigin(origin, env);
  const corsHeaders = buildCorsHeaders(origin, originAllowed);

  if (origin && !originAllowed) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const url = new URL(request.url);
  if (request.method === 'GET' && url.pathname === '/health') {
    return new Response(JSON.stringify({ ok: true, service: 'scholaros-ai-proxy' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const effectiveKey = resolveEffectiveGeminiKey(request, env);

  if (request.method === 'GET' && url.pathname === '/api/ai/status') {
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

  const expectedToken = (env.SCHOLAR_AUTH_TOKEN || '').trim();
  const suppliedToken = (request.headers.get('X-Scholar-Token') || '').trim();
  const hasTokenAuth = expectedToken
    ? Boolean(suppliedToken && constantTimeEqual(suppliedToken, expectedToken))
    : true;

  if (!hasTokenAuth) {
    return new Response(JSON.stringify({ error: 'Unauthorized: invalid X-Scholar-Token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const maxPerMin = Number(env.RATE_LIMIT_PER_MIN) || 60;
  const rateKey = request.headers.get('CF-Connecting-IP') || 'local';
  if (!checkRateLimit(rateKey, maxPerMin)) {
    return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const maxBytes = Number(env.MAX_REQUEST_BYTES) || 10 * 1024 * 1024;
  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (contentLength > maxBytes) {
    return new Response(JSON.stringify({ error: 'Request payload too large' }), {
      status: 413,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  if (
    request.method === 'POST' &&
    (url.pathname === '/api/ai/chat' ||
      url.pathname === '/api/ai/tutor' ||
      url.pathname === '/api/ai/chat-stream')
  ) {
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

    const upstreamRes = await fetchImpl(
      `${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(requestedModel)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': effectiveKey,
        },
        body: JSON.stringify(upstreamPayload),
      }
    );

    const upstreamJson = (await upstreamRes.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    if (!upstreamRes.ok) {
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

    const replyText = extractGeminiReplyText(upstreamJson);
    if (url.pathname === '/api/ai/chat-stream') {
      const ndjson = [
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

  if (url.pathname.startsWith('/api/ai/')) {
    return new Response(
      JSON.stringify({
        error: 'Endpoint not enabled on worker proxy',
        capability: false,
      }),
      {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }

  if (!effectiveKey) {
    return new Response(JSON.stringify({ error: 'Server missing GEMINI_API_KEY' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  if (!url.pathname.startsWith('/v1beta/')) {
    return new Response(JSON.stringify({ error: 'Only /v1beta/* or /api/ai/* endpoints are proxied' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const upstreamUrl = new URL(`${GEMINI_API_BASE}${url.pathname}${url.search}`);
  const upstreamHeaders = new Headers();
  upstreamHeaders.set('x-goog-api-key', effectiveKey);
  const contentType = request.headers.get('Content-Type');
  if (contentType) upstreamHeaders.set('Content-Type', contentType);

  const upstreamRes = await fetchImpl(upstreamUrl.toString(), {
    method: request.method,
    headers: upstreamHeaders,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
  });

  const outHeaders = new Headers(corsHeaders);
  const upstreamType = upstreamRes.headers.get('Content-Type');
  if (upstreamType) outHeaders.set('Content-Type', upstreamType);

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: outHeaders,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleWorkerRequest(request, env, fetch);
  },
};

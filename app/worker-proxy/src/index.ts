export interface Env {
  GEMINI_API_KEY: string;
  SCHOLAR_AUTH_TOKEN: string;
  ALLOWED_ORIGINS?: string;
  MAX_REQUEST_BYTES?: string;
  RATE_LIMIT_PER_MIN?: string;
}

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com';
const rateWindowCounters = new Map<string, { windowStart: number; count: number }>();

function isAllowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin) return false;
  const allowlist = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowlist.includes(origin)) return true;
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
    'Access-Control-Allow-Headers': 'Content-Type, X-Scholar-Token',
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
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

    const expectedToken = (env.SCHOLAR_AUTH_TOKEN || '').trim();
    const suppliedToken = (request.headers.get('X-Scholar-Token') || '').trim();
    if (!expectedToken || !suppliedToken || !constantTimeEqual(suppliedToken, expectedToken)) {
      return new Response(JSON.stringify({ error: 'Unauthorized: invalid X-Scholar-Token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: 'Server missing GEMINI_API_KEY' }), {
        status: 500,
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

    if (!url.pathname.startsWith('/v1beta/')) {
      return new Response(JSON.stringify({ error: 'Only /v1beta/* Gemini endpoints are proxied' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    const upstreamUrl = new URL(`${GEMINI_API_BASE}${url.pathname}${url.search}`);
    const upstreamHeaders = new Headers();
    upstreamHeaders.set('x-goog-api-key', env.GEMINI_API_KEY);
    const contentType = request.headers.get('Content-Type');
    if (contentType) upstreamHeaders.set('Content-Type', contentType);

    const upstreamRes = await fetch(upstreamUrl.toString(), {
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
  },
};

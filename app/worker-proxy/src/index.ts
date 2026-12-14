import { buildCorsHeaders, isAllowedOrigin } from './cors';
import {
  checkRateLimit,
  resolveEffectiveGeminiKey,
  verifyScholarToken,
} from './auth';
import {
  GEMINI_API_BASE,
  handleAiCompletionRoute,
  handleAiStatusRoute,
} from './routes/ai';

export interface Env {
  GEMINI_API_KEY: string;
  SCHOLAR_AUTH_TOKEN: string;
  ALLOWED_ORIGINS?: string;
  MAX_REQUEST_BYTES?: string;
  RATE_LIMIT_PER_MIN?: string;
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
    return handleAiStatusRoute(request, corsHeaders, effectiveKey);
  }

  if (!verifyScholarToken(request, env)) {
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
    return handleAiCompletionRoute(request, url, corsHeaders, effectiveKey, fetchImpl);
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
    return new Response(
      JSON.stringify({ error: 'Only /v1beta/* or /api/ai/* endpoints are proxied' }),
      {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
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

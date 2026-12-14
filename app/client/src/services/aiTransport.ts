export function readClientEnv(key: string): string {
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

export function buildAIHeaders(
  includeJson = false,
  activeGeminiApiKey = ''
): Record<string, string> {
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

export function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function isAbortLikeError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === 'AbortError' || /aborted/i.test(err.message))
  );
}

function shouldAttemptSingleFallback(status: number): boolean {
  return status === 429 || status === 503;
}

async function fetchWithLinkedTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: typeof fetch
): Promise<Response> {
  const callerSignal = init.signal;
  if (callerSignal?.aborted) {
    const err = new Error('The operation was aborted.');
    err.name = 'AbortError';
    throw err;
  }

  const controller = new AbortController();
  const onCallerAbort = () => controller.abort();
  callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs));
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

export async function executeAiFetchWithPolicy(params: {
  url: string;
  init: RequestInit;
  fallbackUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<{ response: Response; usedFallback: boolean }> {
  const {
    url,
    init,
    fallbackUrl,
    timeoutMs = 30_000,
    fetchImpl = fetch,
  } = params;

  try {
    const primaryRes = await fetchWithLinkedTimeout(url, init, timeoutMs, fetchImpl);
    if (
      fallbackUrl &&
      fallbackUrl !== url &&
      shouldAttemptSingleFallback(primaryRes.status) &&
      !init.signal?.aborted
    ) {
      const fallbackRes = await fetchWithLinkedTimeout(fallbackUrl, init, timeoutMs, fetchImpl);
      return { response: fallbackRes, usedFallback: true };
    }
    return { response: primaryRes, usedFallback: false };
  } catch (err) {
    if (isAbortLikeError(err) || init.signal?.aborted || !fallbackUrl || fallbackUrl === url) {
      throw err;
    }
    const fallbackRes = await fetchWithLinkedTimeout(fallbackUrl, init, timeoutMs, fetchImpl);
    return { response: fallbackRes, usedFallback: true };
  }
}

export function parseNdjsonStreamChunk(buffer: string): {
  events: Array<Record<string, unknown>>;
  remainder: string;
} {
  const lines = buffer.split(/\r?\n/);
  const remainder = lines.pop() ?? '';
  const events: Array<Record<string, unknown>> = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        events.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Ignore partial or malformed lines
    }
  }

  return { events, remainder };
}

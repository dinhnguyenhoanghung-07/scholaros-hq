export interface WorkerAuthEnv {
  GEMINI_API_KEY: string;
  SCHOLAR_AUTH_TOKEN: string;
  RATE_LIMIT_PER_MIN?: string;
}

const rateWindowCounters = new Map<string, { windowStart: number; count: number }>();

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function verifyScholarToken(request: Request, env: WorkerAuthEnv): boolean {
  const expectedToken = (env.SCHOLAR_AUTH_TOKEN || '').trim();
  if (!expectedToken) return true;
  const suppliedToken = (request.headers.get('X-Scholar-Token') || '').trim();
  return Boolean(suppliedToken && constantTimeEqual(suppliedToken, expectedToken));
}

export function checkRateLimit(clientKey: string, maxPerMin: number): boolean {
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

export function resetRateLimitCountersForTest(): void {
  rateWindowCounters.clear();
}

export function resolveEffectiveGeminiKey(request: Request, env: Pick<WorkerAuthEnv, 'GEMINI_API_KEY'>): string {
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

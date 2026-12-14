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

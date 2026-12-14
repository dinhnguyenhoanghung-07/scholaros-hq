import type { CodeLanguage, CodeRunResponse, CodeTestCase } from '../types';
import { getScholarAuthHeaders, readClientEnv, utf8ToBase64 } from './aiTransport';

export function resolveJudgeUrl(path: string): string {
  const base = readClientEnv('VITE_LOCAL_JUDGE_URL');
  return base ? `${base}${path}` : path;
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
  problemId?: string;
  mode?: 'tests' | 'custom';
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

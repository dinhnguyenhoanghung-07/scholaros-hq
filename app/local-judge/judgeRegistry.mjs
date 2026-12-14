import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_SUITES_PATH = path.join(__dirname, 'suites.generated.json');

export function loadJudgeSuiteRegistry(filePath = DEFAULT_SUITES_PATH) {
  try {
    const raw = fsSync.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.suites || typeof parsed.suites !== 'object') {
      return { totalSuites: 0, totalTests: 0, suites: {} };
    }
    return parsed;
  } catch {
    return { totalSuites: 0, totalTests: 0, suites: {} };
  }
}

export function resolveSubmissionTestSuite(body, registry) {
  const mode = body?.mode === 'custom' ? 'custom' : 'tests';
  const problemId = typeof body?.problemId === 'string' ? body.problemId.trim() : '';
  const clientCases =
    Array.isArray(body?.testCases) && body.testCases.length > 0
      ? body.testCases
      : [{ input: typeof body?.stdin === 'string' ? body.stdin : '', expectedOutput: body?.expectedOutput }];

  if (mode === 'custom' || !problemId) {
    return {
      verified: false,
      suiteHash: null,
      timeLimitMs: Number(body?.timeLimitMs) || undefined,
      testCases: clientCases,
    };
  }

  const suite = registry?.suites?.[problemId];
  if (!suite || !Array.isArray(suite.testCases) || suite.testCases.length === 0) {
    return {
      verified: false,
      suiteHash: null,
      timeLimitMs: Number(body?.timeLimitMs) || undefined,
      testCases: clientCases,
    };
  }

  return {
    verified: true,
    suiteHash: suite.suiteHash || null,
    timeLimitMs: suite.timeLimitMs,
    testCases: suite.testCases,
  };
}

export function evaluateVerifiedAc(result) {
  if (!result || typeof result !== 'object') return false;
  if (result.verified !== true) return false;
  if (result.compiled !== true) return false;
  if (result.status !== 'AC') return false;
  const total = Number(result.total);
  const passed = Number(result.passed);
  return Number.isFinite(total) && Number.isFinite(passed) && total > 0 && passed === total;
}

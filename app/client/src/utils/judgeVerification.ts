import type { CodeRunResponse } from '../types';

export type VerifiableCodeRunResponse = CodeRunResponse & {
  engineLabel?: string;
};

/**
 * Fail-closed compiler AC verifier.
 * Rejects missing/false `verified`, simulated/mock/AI engines, failed compilation,
 * incomplete test runs, and suite hash mismatches against authoritative JUDGE_SUITE_HASHES.
 */
export function isStrictVerifiedCompilerAc(params: {
  problemId?: string;
  result: VerifiableCodeRunResponse | null | undefined;
  expectedHashMap?: Record<string, string>;
  expectedCountMap?: Record<string, number>;
}): boolean {
  const { problemId, result, expectedHashMap, expectedCountMap } = params;
  if (!result || typeof result !== 'object') return false;

  const isSimulatedEngine = /ai|mock|simulat/i.test(
    `${result.engine || ''} ${result.engineLabel || ''}`
  );
  if (isSimulatedEngine) return false;

  // Fail-closed: undefined or false NEVER counts as verified compiler AC
  if (result.verified !== true) return false;
  if (result.compiled === false) return false;
  if (result.status !== 'AC') return false;

  const totalTests = typeof result.total === 'number' ? result.total : 0;
  const passedTests = typeof result.passed === 'number' ? result.passed : 0;
  if (totalTests <= 0 || passedTests !== totalTests) return false;

  if (expectedHashMap) {
    if (!problemId) return false;
    const expectedHash = expectedHashMap[problemId];
    if (!expectedHash) return false;
    if (
      typeof result.verifiedSuiteHash !== 'string' ||
      result.verifiedSuiteHash !== expectedHash
    ) {
      return false;
    }
  }

  if (expectedCountMap) {
    if (!problemId) return false;
    const expectedCount = expectedCountMap[problemId];
    if (typeof expectedCount !== 'number' || totalTests !== expectedCount) {
      return false;
    }
  }

  return true;
}

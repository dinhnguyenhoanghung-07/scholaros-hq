import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CPP_ARENA_PROBLEMS } from '../src/data/cppPracticeArenaData';
import { CURRICULUM_LESSONS } from '../src/data/curriculumData';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../../local-judge/suites.generated.json');

interface GeneratedTestCase {
  label?: string;
  input: string;
  expectedOutput: string;
}

interface GeneratedProblemSuite {
  id: string;
  source: 'arena' | 'curriculum';
  title: string;
  timeLimitMs: number;
  suiteHash: string;
  testCases: GeneratedTestCase[];
}

function hashTestCases(cases: readonly GeneratedTestCase[]): string {
  const canonical = JSON.stringify(
    cases.map((tc) => ({
      input: String(tc.input ?? ''),
      expectedOutput: String(tc.expectedOutput ?? ''),
    }))
  );
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex').slice(0, 16);
}

async function main() {
  const suites: Record<string, GeneratedProblemSuite> = {};
  let arenaProblems = 0;
  let arenaTests = 0;
  let curriculumExercises = 0;
  let curriculumTests = 0;

  for (const problem of CPP_ARENA_PROBLEMS) {
    const cases: GeneratedTestCase[] = problem.testCases.map((tc, idx) => ({
      label: tc.label || `Test ${idx + 1}`,
      input: String(tc.input ?? ''),
      expectedOutput: String(tc.expectedOutput ?? ''),
    }));
    suites[problem.id] = {
      id: problem.id,
      source: 'arena',
      title: problem.title,
      timeLimitMs: Math.min(
        2000,
        Math.max(250, (problem as { timeLimitMs?: number }).timeLimitMs || 1500)
      ),
      suiteHash: hashTestCases(cases),
      testCases: cases,
    };
    arenaProblems += 1;
    arenaTests += cases.length;
  }

  for (const lesson of CURRICULUM_LESSONS) {
    for (const ex of lesson.exercises) {
      if (!ex.codeExercise || ex.codeExercise.language !== 'cpp') continue;
      const cases: GeneratedTestCase[] = ex.codeExercise.testCases.map((tc, idx) => ({
        label: tc.label || `Test ${idx + 1}`,
        input: String(tc.input ?? ''),
        expectedOutput: String(tc.expectedOutput ?? ''),
      }));
      if (cases.length === 0) continue;
      suites[ex.id] = {
        id: ex.id,
        source: 'curriculum',
        title: ex.title,
        timeLimitMs: 1500,
        suiteHash: hashTestCases(cases),
        testCases: cases,
      };
      curriculumExercises += 1;
      curriculumTests += cases.length;
    }
  }

  const registry = {
    version: 1,
    generatedAt: new Date().toISOString(),
    arenaProblems,
    arenaTests,
    curriculumExercises,
    curriculumTests,
    totalSuites: Object.keys(suites).length,
    totalTests: arenaTests + curriculumTests,
    suites,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');

  console.log(
    `[build:judge-suites] Wrote ${registry.totalSuites} suites (${arenaProblems} Arena / ${arenaTests} tests + ${curriculumExercises} Curriculum / ${curriculumTests} tests) -> ${OUTPUT_PATH}`
  );
}

main().catch((err) => {
  console.error('[build:judge-suites] FAILED:', err);
  process.exit(1);
});

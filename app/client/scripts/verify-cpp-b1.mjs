// From app/client run npx tsx scripts/verify-cpp-b1.mjs with g++ on PATH.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CPP_B1_ARENA_PROBLEMS, CPP_B1_LESSONS } from '../src/data/cppPhaB1Data.ts';

const projects = CPP_B1_LESSONS.flatMap(l => l.exercises).filter(e => e.id === 'cpp-b1-05-proj');
assert.equal(projects.length, 1);
assert.deepEqual(
  CPP_B1_ARENA_PROBLEMS.map(p => p.id).sort(),
  Array.from({ length: 15 }, (_, i) => 'cpp-b1-p' + String(i + 1).padStart(2, '0'))
);
const project = projects[0];
const programs = [...CPP_B1_ARENA_PROBLEMS, { id: project.id, ...project.codeExercise }];
const dir = mkdtempSync(join(tmpdir(), 'scholaros-b1-'));
let total = 0;
let passed = 0;
try {
  for (const { id, solutionCode, sampleSolution, testCases } of programs) {
    assert.equal(testCases.length, id === project.id ? 6 : 8, id);
    const bin = join(dir, id);
    writeFileSync(bin + '.cpp', solutionCode ?? sampleSolution);
    execFileSync('g++', ['-std=c++17', '-O2', bin + '.cpp', '-o', bin], { timeout: 30000 });
    const before = passed;
    for (const [index, { label, input, expectedOutput }] of testCases.entries()) {
      total++;
      const actual = execFileSync(bin, [], { input, timeout: 3000 });
      if (actual.equals(Buffer.from(expectedOutput))) {
        passed++;
      } else {
        console.error(id, index + 1, label, { input, expectedOutput, actual: actual.toString() });
      }
    }
    console.log(id, (passed - before) + '/' + testCases.length);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(passed + '/' + total + ' byte-for-byte matches');
assert.equal(total, 126);
assert.equal(passed, total);

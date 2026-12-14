import assert from 'node:assert/strict';
import test from 'node:test';

import {
  fetchAIStatus,
  parseVerifiedCodeCapabilities,
} from '../services/aiClient';
import {
  analyzeQuestionBankIntegrity,
  detectHardcodedLetterLeak,
  getOriginalOptionIndex,
  normalizeLegacyQuestion,
  shuffleAssessmentQuestion,
} from './assessmentCore';
import {
  computeHolisticHonestMastery,
  countDistinctHolisticChallengeDays,
  recordHolisticQuizScore,
  recordHolisticTransferCheck,
  toggleHolisticChallengeDay,
} from './developmentProgressStorage';
import { computeHonestLessonMastery } from './masteryEngine';
import {
  createDefaultProgressV3State,
  recordStudyEvidence,
  removeStudyEvidence,
} from './progressV3Storage';
import { HOLISTIC_LESSONS } from '../data/holisticDevelopmentData';
import { computeHonestToeicTestResult } from './toeicScoring';

function withMockLocalStorage(fn: (store: Map<string, string>) => void): void {
  const store = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  g.window = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    dispatchEvent: () => true,
  };
  try {
    fn(store);
  } finally {
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('W15: strict capability and AI probes reject text/html SPA fallback and invalid schemas', async () => {
  const htmlFallback = parseVerifiedCodeCapabilities({
    ok: true,
    status: 200,
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html><html></html>',
  });
  assert.equal(htmlFallback.cpp, false);
  assert.equal(htmlFallback.verifiedJson, false);
  assert.equal(htmlFallback.status, 'offline');

  const malformedJson = parseVerifiedCodeCapabilities({
    ok: true,
    status: 200,
    contentType: 'application/json',
    body: { hello: 'world' },
  });
  assert.equal(malformedJson.cpp, false);
  assert.equal(malformedJson.verifiedJson, false);

  const validJson = parseVerifiedCodeCapabilities({
    ok: true,
    status: 200,
    contentType: 'application/json; charset=utf-8',
    body: { cpp: true, python: true, javascript: true, versions: { cpp: 'g++ 13' } },
  });
  assert.equal(validJson.cpp, true);
  assert.equal(validJson.verifiedJson, true);
  assert.equal(validJson.reachable, true);
  assert.equal(validJson.status, 'ready_native');

  const prevFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('<!doctype html><html><body>SPA</body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    })) as typeof fetch;
  try {
    const aiStatus = await fetchAIStatus();
    assert.equal(aiStatus.configured, false);
    assert.equal(aiStatus.reachable, false);
    assert.equal(aiStatus.mode, 'static_no_backend');
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('W16: AssessmentCore shuffle preserves option identity across 1,000 seeds, catches leaks, skew, length bias, and duplicates', () => {
  const q = normalizeLegacyQuestion({
    id: 'q-ptr-1',
    source: 'cpp_mcq',
    prompt: 'Giá trị con trỏ sau khi delete là gì?',
    options: ['0', 'Địa chỉ rác (dangling)', 'Tự về nullptr', 'Biên dịch lỗi'],
    correctIndex: 1,
    optionExplanations: [
      'Không tự về 0.',
      'Chính xác: vùng nhớ được giải phóng nhưng con trỏ vẫn giữ địa chỉ cũ.',
      'Chuẩn C++ không tự gán nullptr sau delete.',
      'Trình biên dịch không bắt lỗi lúc runtime này.',
    ],
  });

  const seenPositions = new Set<number>();
  for (let i = 0; i < 1000; i++) {
    const attempt = shuffleAssessmentQuestion(q, `attempt-${i}`);
    assert.equal(attempt.orderedOptions[attempt.correctShuffledIndex].id, 'opt_1');
    assert.match(attempt.orderedOptions[attempt.correctShuffledIndex].explanation || '', /vùng nhớ/);
    seenPositions.add(attempt.correctShuffledIndex);
  }
  assert.equal(seenPositions.size, 4);

  const orderedQ = normalizeLegacyQuestion({
    id: 'q-fixed',
    source: 'toeic_test',
    prompt: 'Fixed order audio MCQ',
    options: ['A', 'B', 'C', 'D'],
    correctIndex: 2,
    preserveOptionOrder: true,
  });
  assert.deepEqual(shuffleAssessmentQuestion(orderedQ, 'seed-x').optionIdOrder, [
    'opt_0',
    'opt_1',
    'opt_2',
    'opt_3',
  ]);

  assert.equal(detectHardcodedLetterLeak('Đáp án đúng là B vì pointer null.'), true);
  assert.equal(detectHardcodedLetterLeak('Chọn (C) để tối ưu O(N).'), true);
  assert.equal(detectHardcodedLetterLeak('Biến a là số nguyên nên chia lấy dư ra 1.'), false);

  // Adversarial bank failing skew, length bias, leak, Part 2 option count, and duplicates
  const badBank = Array.from({ length: 10 }, (_, idx) =>
    normalizeLegacyQuestion({
      id: `bad-${idx}`,
      source: 'toeic_test',
      part: idx === 0 ? 2 : 5,
      prompt: idx === 1 || idx === 2 ? 'Duplicate prompt text' : `Unique prompt #${idx}`,
      options: [
        'Short',
        'Very long uniquely descriptive correct answer that stands out clearly',
        'Brief',
        'Tiny',
      ],
      correctIndex: 1,
      explanation: idx === 3 ? 'Chọn B luôn.' : 'Giải thích trung lập.',
    })
  );
  const badReport = analyzeQuestionBankIntegrity(badBank, { datasetName: 'bad-bank' });
  assert.equal(badReport.pass, false);
  assert.equal(badReport.invalidPart2Ids.length, 1);
  assert.equal(badReport.hardcodedLetterLeakIds.length, 1);
  assert.equal(badReport.duplicatePromptGroups.length, 1);
  assert.ok(badReport.maxShare4 > 0.35);
  assert.ok(badReport.longestAdvantagePp > 15);
});

test('W21: 5-state Mastery enforces 60/80 thresholds, C++ Judge AC requirement, and >= 5 distinct VN calendar days for Holistic', () => {
  const attempted = computeHonestLessonMastery({
    hasRead: true,
    quizCorrectCount: 3,
    quizTotalCount: 5, // 60%
  });
  assert.equal(attempted.state, 'attempted');
  assert.equal(attempted.unlockedGuidedPractice, true);
  assert.equal(attempted.quizPassed, false);
  assert.equal(attempted.meetsCompletionBar, false);

  // C++ with code requirement: 100% quiz WITHOUT Judge AC is NOT complete
  const cppQuizOnly = computeHonestLessonMastery({
    hasRead: true,
    quizCorrectCount: 5,
    quizTotalCount: 5,
    hasCodeRequirement: true,
    codeVerifiedAc: false,
  });
  assert.equal(cppQuizOnly.state, 'quiz_passed');
  assert.equal(cppQuizOnly.meetsCompletionBar, false);

  const cppFullAc = computeHonestLessonMastery({
    hasRead: true,
    quizCorrectCount: 5,
    quizTotalCount: 5,
    hasCodeRequirement: true,
    codeVerifiedAc: true,
  });
  assert.equal(cppFullAc.state, 'verified_ac');
  assert.equal(cppFullAc.meetsCompletionBar, true);

  // Holistic: 5 day checkboxes all clicked on the SAME VN date cannot count as 5 distinct days
  withMockLocalStorage(() => {
    recordHolisticQuizScore('dev-s01-l01', '1.0', 5, 5);
    let state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', 'd1', '2026-12-01');
    for (const d of ['d2', 'd3', 'd4', 'd5']) {
      state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', d, '2026-12-01');
    }
    assert.ok(state);
    assert.equal(countDistinctHolisticChallengeDays(state.lessons['dev-s01-l01'].challenge), 1);
    recordHolisticTransferCheck('dev-s01-l01', '1.0', 5, 5, '2026-12-09');

    const loadedSameDay = computeHolisticHonestMastery(
      [true, true, true, true],
      state.lessons['dev-s01-l01'],
      '2026-12-09'
    );
    // Transfer check requires >= 5 distinct dates to reach applied_d7
    assert.notEqual(loadedSameDay.state, 'applied_d7');

    // Now complete d1..d5 across 5 distinct VN dates
    for (let i = 1; i <= 5; i++) {
      // Uncheck and re-check across separate dates
      toggleHolisticChallengeDay('dev-s02-l01', '1.0', `d${i}`, `2026-12-0${i}`);
    }
    const quizOk = recordHolisticQuizScore('dev-s02-l01', '1.0', 5, 5);
    assert.ok(quizOk);
    const finalApplied = recordHolisticTransferCheck('dev-s02-l01', '1.0', 4, 5, '2026-12-10');
    assert.ok(finalApplied);
    assert.equal(
      countDistinctHolisticChallengeDays(finalApplied.lessons['dev-s02-l01'].challenge),
      5
    );
    const mastery = computeHolisticHonestMastery(
      [true, true, true, true],
      finalApplied.lessons['dev-s02-l01'],
      '2026-12-10'
    );
    assert.equal(mastery.state, 'applied_d7');
    assert.equal(mastery.meetsCompletionBar, true);
  });
});

test('W22: Event-derived streak rolls back on uncheck and TOEIC Radar divides by total Part questions & blocks 0-answer submit', () => {
  const base = createDefaultProgressV3State('2026-12-14');
  const checked = recordStudyEvidence(base, 'quest:normal_20:q_sm2', '2026-12-14');
  assert.equal(checked.streak.current, 1);
  assert.deepEqual(checked.streak.activeDateKeys, ['2026-12-14']);

  const unchecked = removeStudyEvidence(checked, 'quest:normal_20:q_sm2', '2026-12-14');
  assert.equal(unchecked.streak.current, 0);
  assert.deepEqual(unchecked.streak.activeDateKeys, []);

  // TOEIC Radar: 10 Part 5 questions assigned, only 1 answered correctly -> must be 1/10 (10%), NOT 1/1 (100%)
  const part5Questions = Array.from({ length: 10 }, (_, idx) => ({
    id: `p5-${idx}`,
    part: 5,
    correctIndex: 1,
  }));
  const emptyScored = computeHonestToeicTestResult(part5Questions, {});
  assert.equal(emptyScored.canSubmit, false);
  assert.equal(emptyScored.answeredCount, 0);
  assert.equal(emptyScored.partBreakdown[5].total, 10);
  assert.equal(emptyScored.partBreakdown[5].correct, 0);

  const partialScored = computeHonestToeicTestResult(part5Questions, { 'p5-0': 1 });
  assert.equal(partialScored.canSubmit, true);
  assert.equal(partialScored.answeredCount, 1);
  assert.equal(partialScored.correctCount, 1);
  assert.equal(partialScored.totalCount, 10);
  assert.equal(partialScored.partBreakdown[5].total, 10);
  assert.equal(partialScored.partBreakdown[5].correct, 1);
});

test('W20: getOriginalOptionIndex, attempt-nonce shuffle grading, preserveOptionOrder & letter-leak detector', () => {
  assert.equal(getOriginalOptionIndex('opt_2'), 2);
  assert.equal(getOriginalOptionIndex('bad'), 0);

  const p2Audio = normalizeLegacyQuestion({
    id: 'tb1-p2-sample',
    source: 'toeic_listening',
    prompt: 'Nghe câu hỏi và chọn lời đáp phù hợp nhất.',
    options: ['By five o clock', 'In the conference room', 'Yes, she did'],
    correctIndex: 1,
    part: 2,
    preserveOptionOrder: true,
  });
  const lockedShuffle = shuffleAssessmentQuestion(p2Audio, 'attempt-99');
  assert.deepEqual(lockedShuffle.optionIdOrder, ['opt_0', 'opt_1', 'opt_2']);
  assert.equal(lockedShuffle.correctShuffledIndex, 1);
  assert.equal(getOriginalOptionIndex(lockedShuffle.orderedOptions[1].id), 1);

  const mcq = normalizeLegacyQuestion({
    id: 'w20-mcq-1',
    source: 'toeic_mcq',
    prompt: 'Select the accurate option.',
    options: ['Alpha opt', 'Beta opt', 'Gamma opt', 'Delta opt'],
    correctIndex: 2,
    optionExplanations: ['Exp A', 'Exp B', 'Exp C right', 'Exp D'],
  });
  const s0 = shuffleAssessmentQuestion(mcq, 'subject-mcq::lesson::0');
  const s1 = shuffleAssessmentQuestion(mcq, 'subject-mcq::lesson::1');
  assert.equal(s0.orderedOptions.length, 4);
  assert.equal(
    getOriginalOptionIndex(s0.orderedOptions[s0.correctShuffledIndex].id),
    2
  );
  assert.equal(
    getOriginalOptionIndex(s1.orderedOptions[s1.correctShuffledIndex].id),
    2
  );
  assert.equal(s0.orderedOptions[s0.correctShuffledIndex].explanation, 'Exp C right');

  assert.equal(detectHardcodedLetterLeak('(A) sai do thiếu động từ'), true);
  assert.equal(detectHardcodedLetterLeak('Suy ra -> (B)'), true);
  assert.equal(detectHardcodedLetterLeak('Chọn thì hiện tại đơn vì có yesterday.'), false);
});

test('W17: Holistic 240 questions pass strict bank integrity, lockstep explanations & anti-boilerplate checks', () => {
  const allHolistic = HOLISTIC_LESSONS.flatMap((lesson) => [
    ...lesson.quiz.map((q) =>
      normalizeLegacyQuestion({
        id: `${lesson.id}::quiz::${q.id}`,
        source: 'holistic_quiz',
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        optionExplanations: q.optionExplanations,
      })
    ),
    ...lesson.transferCheck.map((t) =>
      normalizeLegacyQuestion({
        id: `${lesson.id}::transfer::${t.id}`,
        source: 'holistic_transfer',
        prompt: t.prompt,
        options: t.options,
        correctIndex: t.correctIndex,
        explanation: t.explanation,
      })
    ),
  ]);

  assert.equal(allHolistic.length, 240);
  const report = analyzeQuestionBankIntegrity(allHolistic, {
    datasetName: 'holistic-all',
  });
  assert.equal(report.pass, true, `Expected holistic-all PASS, got: ${report.violations.join('; ')}`);
  assert.equal(report.hardcodedLetterLeakIds.length, 0);
  assert.equal(report.duplicatePromptGroups.length, 0);

  const distractorFreq = new Map<string, number>();

  for (const lesson of HOLISTIC_LESSONS) {
    for (const qItem of lesson.quiz) {
      assert.equal(qItem.options.length, 4, `${qItem.id} options.length`);
      assert.equal(qItem.optionExplanations.length, 4, `${qItem.id} optionExplanations.length`);
      assert.ok(
        qItem.optionExplanations[qItem.correctIndex].includes('Chính xác'),
        `${qItem.id} correct explanation must contain Chính xác`
      );
      const uniqueOpts = new Set(qItem.options.map((o) => o.trim().toLowerCase()));
      assert.equal(uniqueOpts.size, 4, `${qItem.id} options must be distinct`);

      qItem.options.forEach((opt, idx) => {
        if (idx === qItem.correctIndex) return;
        assert.equal(
          qItem.optionExplanations[idx].trim().startsWith('Chính xác'),
          false,
          `${qItem.id} distractor explanation[${idx}] cannot start with Chính xác`
        );
        const key = opt.trim().toLowerCase();
        distractorFreq.set(key, (distractorFreq.get(key) ?? 0) + 1);
      });
    }

    for (const tItem of lesson.transferCheck) {
      assert.equal(tItem.options.length, 4, `${tItem.id} transfer options.length`);
      const uniqueOpts = new Set(tItem.options.map((o) => o.trim().toLowerCase()));
      assert.equal(uniqueOpts.size, 4, `${tItem.id} transfer options must be distinct`);
      tItem.options.forEach((opt, idx) => {
        if (idx === tItem.correctIndex) return;
        const key = opt.trim().toLowerCase();
        distractorFreq.set(key, (distractorFreq.get(key) ?? 0) + 1);
      });
    }
  }

  for (const [text, count] of distractorFreq.entries()) {
    assert.ok(
      count < 4,
      `Boilerplate distractor detected (${count}x >= 4): "${text}"`
    );
  }
});

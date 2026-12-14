import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import { JUDGE_SUITE_HASHES } from '../data/judgeSuiteHashes.generated';
import {
  getGenerationState,
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  computeBackupStorageChecksum,
  restoreScholarOSBackup,
  validateBackupFile,
} from './backupStorage';
import { CHAT_THREADS_KEY, saveChatThreads } from './chatStorage';
import {
  computeHolisticHonestMastery,
  computeHolisticLessonLevel,
  loadDevelopmentProgressSafe,
  recordHolisticQuizScore,
  recordHolisticTransferCheck,
  toggleHolisticChallengeDay,
} from './developmentProgressStorage';
import { isStrictVerifiedCompilerAc } from './judgeVerification';
import { rehydratePomodoroDraft } from './sessionPersistence';
import { makeValidTestPngDataUrl } from './testPngFixture';
import { LS_KEY } from './storage';
import { buildIibcExamAudioScript, formatIibcMaskedPrompt } from './toeicAudioSource';
import { TUTOR_OVERLAY_STORAGE_KEY } from './tutorOverlayStore';
import { analyzeQuestionBankIntegrity, normalizeLegacyQuestion } from './assessmentCore';
import { computeResumeTarget } from '../features/today/todaySummary';
import { streamTutorChat } from '../services/aiClient';
import {
  buildGeminiContents,
  buildWorkerSystemInstruction,
  handleAiCompletionRoute,
} from '../../../worker-proxy/src/routes/ai';

function withMockBrowserWindow<T>(fn: (store: Map<string, string>) => T | Promise<T>): Promise<T> {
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
  return Promise.resolve()
    .then(() => fn(store))
    .finally(() => {
      resetBootStateForTests();
      if (prevWindow === undefined) {
        delete g.window;
      } else {
        g.window = prevWindow;
      }
    });
}

test('R7 P0-01 & P1-07: Failed commit rolls back without advancing generation; checksum tampering fails validation', async () => {
  await withMockBrowserWindow(async (store) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const beforeGen = getGenerationState();
    const current = createSeedData();
    current.updatedAt = '2026-12-01T00:00:00.000Z';
    const currentRaw = JSON.stringify(current);
    store.set(LS_KEY, currentRaw);

    const incoming = createSeedData();
    incoming.updatedAt = '2026-12-14T10:00:00.000Z';
    incoming.scratchpad = 'New scratchpad after failed restore';
    const backup = buildScholarOSBackupPayload(incoming);

    // P1-07: Mutating storage without updating integrityChecksum must fail validateBackupFile
    const tampered = structuredClone(backup);
    tampered.storage['scholaros_subjects_v1'] = [{ id: 'tamper', name: 'Tampered' }];
    assert.equal(validateBackupFile(JSON.stringify(tampered)).valid, false);

    // Missing integrityChecksum on v3 must also fail
    const missingChecksum = structuredClone(backup);
    delete missingChecksum.integrityChecksum;
    assert.equal(validateBackupFile(JSON.stringify(missingChecksum)).valid, false);

    // Recompute valid checksum, force atomic driver failure -> must roll back cleanly
    tampered.integrityChecksum = computeBackupStorageChecksum(tampered.storage);
    const valid = validateBackupFile(JSON.stringify(tampered));
    assert.equal(valid.valid, true);

    driver.failNextAtomicSwitch = true;
    await assert.rejects(() => restoreScholarOSBackup(valid, current), /hoàn tác/i);
    assert.equal(store.get(LS_KEY), currentRaw);
    assert.deepEqual(getGenerationState(), beforeGen);
  });
});

test('R7 P0-02: Full async backup captures chat/media cleanly and restores without compacting away media payloads', async () => {
  await withMockBrowserWindow(async () => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const samplePng = makeValidTestPngDataUrl(1500, 'r7-media');
    const threadId = 'thr_r7_media';
    saveChatThreads([
      {
        id: threadId,
        title: 'Ảnh minh họa học tập',
        domain: 'it',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
        messages: [
          {
            id: 'msg_1',
            role: 'user',
            content: 'Xem hình này giúp em',
            timestamp: '09:00',
            createdAt: '2026-12-14T00:00:00.000Z',
            attachmentPreviewUrl: samplePng,
          },
        ],
      },
    ]);

    const overlayMap = {
      [threadId]: [
        {
          id: 'msg_img_1',
          role: 'assistant' as const,
          content: 'Hình đã tạo',
          createdAt: '2026-12-14T00:00:01.000Z',
          illustrationUrl: samplePng,
        },
      ],
    };
    window.localStorage.setItem(TUTOR_OVERLAY_STORAGE_KEY, JSON.stringify(overlayMap));

    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');
    assert.ok(payload.mediaPayloads && Object.keys(payload.mediaPayloads).length >= 1);

    const validated = validateBackupFile(JSON.stringify(payload));
    assert.equal(validated.valid, true);

    const restored = await restoreScholarOSBackup(validated, createSeedData());
    assert.ok(restored.restoredKeys.includes(CHAT_THREADS_KEY));
  });
});

test('R7 P1-05 & P1-06: Worker streams incremental deltas and forwards full tutor context + attachments/pastedImages', async () => {
  const sysPrompt = buildWorkerSystemInstruction({
    companionName: 'Em',
    userName: 'Hùng',
    action: 'socratic',
    tutorMode: 'strict',
    hintMode: true,
    noteTitle: 'Con trỏ C++',
    noteContent: 'int* p = &x;',
    longTermMemory: ['Thích ví dụ ngắn gọn'],
  });
  assert.match(sysPrompt, /Con trỏ C\+\+/);
  assert.match(sysPrompt, /int\* p = &x;/);
  assert.match(sysPrompt, /socratic/);
  assert.match(sysPrompt, /hintMode/);
  assert.match(sysPrompt, /Thích ví dụ ngắn gọn/);

  const contents = buildGeminiContents({
    action: 'chat',
    message: 'Giải thích hình này',
    pastedImages: ['data:image/png;base64,QUJD'],
    attachments: [{ mimeType: 'text/plain', fileName: 'main.cpp', textContent: 'int main() {}' }],
  });
  assert.equal(contents.length, 1);
  assert.equal(contents[0].parts.length, 3);
  assert.deepEqual(contents[0].parts[2], {
    inlineData: { mimeType: 'image/png', data: 'QUJD' },
  });

  // SSE -> NDJSON worker endpoint must emit incremental delta in both `delta` and `text`
  const sseChunks = [
    'data: {"candidates":[{"content":{"parts":[{"text":"Xin "}]}}]}\n\n',
    'data: {"candidates":[{"content":{"parts":[{"text":"chào anh"}]}}]}\n\n',
    'data: [DONE]\n\n',
  ];
  const mockWorkerRes = await handleAiCompletionRoute(
    new Request('https://worker.example/api/ai/chat-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hi', model: 'gemini-2.5-flash' }),
    }),
    new URL('https://worker.example/api/ai/chat-stream'),
    {},
    'fake-key',
    (async () =>
      new Response(sseChunks.join(''), {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })) as typeof fetch
  );
  const ndjsonText = await mockWorkerRes.text();
  const parsedLines = ndjsonText
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l) as { type: string; delta?: string; text?: string; reply?: string });
  const chunks = parsedLines.filter((e) => e.type === 'chunk');
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0].text, 'Xin ');
  assert.equal(chunks[1].text, 'chào anh');
  assert.equal(chunks[1].delta, 'chào anh');

  // Client streamTutorChat prefers event.delta even if an older worker emits cumulative event.text
  await withMockBrowserWindow(async () => {
    const g = globalThis as Record<string, unknown>;
    const prevFetch = g.fetch;
    try {
      g.fetch = async () =>
        new Response(
          [
            JSON.stringify({ type: 'chunk', delta: 'Hello ', text: 'Hello ' }),
            JSON.stringify({ type: 'chunk', delta: 'world', text: 'Hello world' }),
            JSON.stringify({ type: 'done', text: 'Hello world' }),
          ].join('\n') + '\n',
          { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } }
        );
      const seen: string[] = [];
      const streamed = await streamTutorChat(
        { noteTitle: 'N', noteContent: 'C', action: 'chat', message: 'Go' },
        { onChunk: (_d, full) => seen.push(full) }
      );
      assert.equal(streamed.reply, 'Hello world');
      assert.deepEqual(seen, ['Hello ', 'Hello world']);
    } finally {
      g.fetch = prevFetch;
    }
  });
});

test('R7 P1-03: Holistic level & mastery enforce >=80% quiz and >=5 distinct VN days consistently', async () => {
  await withMockBrowserWindow(() => {
    recordHolisticQuizScore('hol-r7', '1.0', 3, 5); // 60% -> cannot be learned/practiced
    for (let d = 1; d <= 5; d++) {
      toggleHolisticChallengeDay('hol-r7', '1.0', `d${d}`, '2026-12-01');
    }
    const entry60 = loadDevelopmentProgressSafe().state.lessons['hol-r7'];
    assert.equal(computeHolisticLessonLevel(undefined, entry60), 'not_started');
    assert.equal(recordHolisticTransferCheck('hol-r7', '1.0', 5, 5, '2026-12-10'), null);

    // 80% + 5 distinct dates -> 'practiced', D+7 -> 'applied' === applied_d7
    recordHolisticQuizScore('hol-r7-ok', '1.0', 4, 5);
    for (let d = 1; d <= 5; d++) {
      toggleHolisticChallengeDay('hol-r7-ok', '1.0', `d${d}`, `2026-12-0${d}`);
    }
    const entryOk = loadDevelopmentProgressSafe().state.lessons['hol-r7-ok'];
    assert.equal(computeHolisticLessonLevel(undefined, entryOk), 'practiced');
    recordHolisticTransferCheck('hol-r7-ok', '1.0', 5, 5, '2026-12-10');
    const finalEntry = loadDevelopmentProgressSafe().state.lessons['hol-r7-ok'];
    assert.equal(computeHolisticHonestMastery(undefined, finalEntry, '2026-12-10').state, 'applied_d7');
    assert.equal(computeHolisticLessonLevel(undefined, finalEntry, '2026-12-10'), 'applied');
  });
});

test('R7 P1-04: isStrictVerifiedCompilerAc fails closed on undefined verified, simulated engines & hash mismatch', () => {
  const sampleId = Object.keys(JUDGE_SUITE_HASHES)[0];
  const validHash = JUDGE_SUITE_HASHES[sampleId];
  assert.ok(sampleId && validHash);

  assert.equal(
    isStrictVerifiedCompilerAc({
      problemId: sampleId,
      expectedHashMap: JUDGE_SUITE_HASHES,
      result: { language: 'cpp', compiled: true, status: 'AC', timeMs: 12, passed: 5, total: 5 },
    }),
    false
  );
  assert.equal(
    isStrictVerifiedCompilerAc({
      problemId: sampleId,
      expectedHashMap: JUDGE_SUITE_HASHES,
      result: {
        language: 'cpp',
        compiled: true,
        status: 'AC',
        timeMs: 12,
        passed: 5,
        total: 5,
        verified: true,
        verifiedSuiteHash: 'wrong-hash',
      },
    }),
    false
  );
  assert.equal(
    isStrictVerifiedCompilerAc({
      problemId: sampleId,
      expectedHashMap: JUDGE_SUITE_HASHES,
      result: {
        language: 'cpp',
        compiled: true,
        status: 'AC',
        timeMs: 12,
        passed: 5,
        total: 5,
        verified: true,
        verifiedSuiteHash: validHash,
        engine: 'local-g++',
      },
    }),
    true
  );
});

test('R7 P1-08 & P1-09 & P1-01 & P1-02: Offline Pomodoro never inflates active time, Resume targets exact lesson, IIBC masks Part 2 & shortest bias is checked', () => {
  const t0 = 1_700_000_000_000;
  const rehydrated = rehydratePomodoroDraft(
    {
      phase: 'focus',
      focusMinutes: 25,
      secondsLeft: 600,
      totalPhaseSeconds: 1500,
      elapsedSeconds: 900,
      activeStudySeconds: 900,
      cycleCompleted: 0,
      distractionCount: 0,
      domain: 'it',
      sessionNote: 'C++',
      linkedTaskId: null,
      linkedSubjectId: 'subj-cs101',
      isRunning: true,
      autoCycleEnabled: true,
      autoCyclePresetId: '25-5',
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsPerCycle: 4,
      pendingTransition: null,
      savedAtMs: t0,
    },
    t0 + 180_000
  );
  assert.equal(rehydrated.activeStudySeconds, 900);
  assert.equal(rehydrated.elapsedSeconds, 1080);

  const resume = computeResumeTarget({
    subjects: [
      {
        id: 'subj-cs101',
        name: 'C++ Foundation',
        code: 'CS101',
        credits: 4,
        targetGrade: 'A',
        instructorOrDesc: '',
        domain: 'it',
        colorToken: 'indigo',
        icon: 'Code2',
        curriculumTrackId: 'cpp',
        cheatSheetMarkdown: '',
        customLessons: [],
        matchKeywords: [],
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    completedCurriculumIds: ['cpp-01'],
    curriculumLessons: [
      { id: 'cpp-01', trackId: 'cpp', title: 'Biến & Kiểu dữ liệu' },
      { id: 'cpp-02', trackId: 'cpp', title: 'Vòng lặp', estimatedMinutes: 15 },
    ],
    dueCardsCount: 0,
    unresolvedMistakesCount: 0,
  });
  assert.equal(resume.subjectId, 'subj-cs101');
  assert.equal(resume.lessonId, 'cpp-02');

  const maskedP2 = formatIibcMaskedPrompt(2, true, false, 'Where is the invoice?');
  assert.doesNotMatch(maskedP2, /invoice/i);
  const audioScript = buildIibcExamAudioScript({
    part: 2,
    prompt: 'Where is the invoice?',
    options: ['On the desk', 'Yesterday morning', 'Yes, I sent it'],
    script: 'Where is the invoice?',
  });
  assert.match(audioScript, /A\. On the desk/i);
  assert.match(audioScript, /C\. Yes, I sent it/i);

  const shortestBiasedBank = Array.from({ length: 10 }, (_, idx) =>
    normalizeLegacyQuestion({
      id: `sb-${idx}`,
      source: 'toeic_test',
      part: 5,
      prompt: `Unique shortest test question #${idx}`,
      options: [
        'Very detailed long distractor option number one here',
        'OK.',
        'Another significantly verbose distractor explanation text',
        'Third lengthy distractor option written to be verbose',
      ],
      correctIndex: 1,
      explanation: 'Giải thích hợp lệ không lộ chữ cái.',
    })
  );
  const report = analyzeQuestionBankIntegrity(shortestBiasedBank, {
    datasetName: 'shortest-bias-check',
  });
  assert.equal(report.pass, false);
  assert.ok(report.shortestAdvantagePp > 15);
});

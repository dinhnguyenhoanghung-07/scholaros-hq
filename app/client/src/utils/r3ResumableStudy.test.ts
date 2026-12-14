import assert from 'node:assert/strict';
import test from 'node:test';

import {
  hasInlineMath,
  safeRenderInlineMathHtml,
  tokenizeInlineRichText,
} from '../components/RichText';
import { getAllowedPracticeModes, resolveDeckStudyDomain } from './flashcardDomain';
import { formatHashRoute, parseHashRoute } from './hashRouter';
import {
  POMODORO_RUNTIME_STORAGE_KEY,
  QUIZ_RUNTIME_STORAGE_KEY,
  loadPomodoroRuntimeDraft,
  loadQuizRuntimeDraft,
  rehydratePomodoroDraft,
  rehydrateQuizDraft,
  savePomodoroRuntimeDraft,
  saveQuizRuntimeDraft,
} from './sessionPersistence';
import { handleWorkerRequest } from '../../../worker-proxy/src/index';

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
  };
  try {
    fn(store);
  } finally {
    g.window = prevWindow;
  }
}

test('W23: InlineRichText tokenizer preserves code spans, distinguishes prose chips & suppresses .katex-error', () => {
  const mixed = tokenizeInlineRichText(
    'Giá trị `a * b + $HOME` với công thức $x^2 + y^2$ và **trọng tâm**',
    'auto'
  );
  assert.deepEqual(
    mixed.map((t) => [t.kind, t.value, Boolean(t.proseChip)]),
    [
      ['text', 'Giá trị ', false],
      ['code', 'a * b + $HOME', false],
      ['text', ' với công thức ', false],
      ['math', 'x^2 + y^2', false],
      ['text', ' và ', false],
      ['bold', 'trọng tâm', false],
    ]
  );

  const prose = tokenizeInlineRichText('Cấu trúc `have/has + V3` và mã `#FF5733`', 'prose');
  assert.equal(prose[1]?.proseChip, true);
  assert.equal(prose[3]?.proseChip, false);

  assert.equal(hasInlineMath('Chỉ có code `$HOME` không phải toán'), false);
  assert.equal(hasInlineMath('Nghiệm là $\\sqrt{2}$'), true);

  assert.equal(
    safeRenderInlineMathHtml('\\frac{1}{0', () => '<span class="katex-error">ParseError</span>'),
    null
  );
  assert.equal(
    safeRenderInlineMathHtml('x^2', () => '<span class="katex">x^2</span>'),
    '<span class="katex">x^2</span>'
  );
});

test('W24: Flashcard domain resolution gates Cloze & Dictation/TTS per study domain', () => {
  const toeicDomain = resolveDeckStudyDomain({
    id: 'deck-toeic-b1',
    title: 'TOEIC 800+ Core',
    domain: 'language',
    isLanguageDeck: true,
    speechLang: 'en-US',
  });
  assert.equal(toeicDomain, 'language');
  assert.deepEqual(getAllowedPracticeModes(toeicDomain), ['sm2', 'cloze', 'dictation']);

  const cppDomain = resolveDeckStudyDomain({
    id: 'deck-cpp-v2',
    title: 'C++ Con trỏ & STL',
    domain: 'it',
    isLanguageDeck: false,
  });
  assert.equal(cppDomain, 'code');
  assert.deepEqual(getAllowedPracticeModes(cppDomain), ['sm2', 'cloze']);

  const holisticDomain = resolveDeckStudyDomain({
    id: 'deck-holistic-development-v3',
    title: 'Phát triển toàn diện · Mô hình & Quy tắc',
    domain: 'reading',
    isLanguageDeck: false,
    speechLang: 'vi-VN',
  });
  assert.equal(holisticDomain, 'concept');
  assert.deepEqual(getAllowedPracticeModes(holisticDomain), ['sm2']);

  const mistakeDomain = resolveDeckStudyDomain({
    id: 'deck-mistake-bank',
    title: 'Sổ lỗi sai · Thẻ nhớ SM-2',
    domain: 'exam',
    isLanguageDeck: false,
  });
  assert.equal(mistakeDomain, 'concept');
  assert.deepEqual(getAllowedPracticeModes(mistakeDomain), ['sm2']);
});

test('W25: Durable Pomodoro & Quiz runtime drafts rehydrate elapsed clocks and state accurately', () => {
  const t0 = 1_700_000_000_000;
  const runningPomodoro = {
    phase: 'focus' as const,
    focusMinutes: 25,
    totalPhaseSeconds: 1500,
    secondsLeft: 600,
    elapsedSeconds: 900,
    activeStudySeconds: 900,
    isRunning: true,
    cycleCompleted: 1,
    distractionCount: 0,
    domain: 'it' as const,
    sessionNote: 'Code DP',
    linkedTaskId: null,
    linkedSubjectId: 'cpp',
    autoCycleEnabled: true,
    autoCyclePresetId: '25-5' as const,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsPerCycle: 4,
    pendingTransition: null,
    savedAtMs: t0,
  };

  const after120s = rehydratePomodoroDraft(runningPomodoro, t0 + 120_000);
  assert.equal(after120s.secondsLeft, 480);
  assert.equal(after120s.elapsedSeconds, 1020);
  assert.equal(after120s.activeStudySeconds, 1020);
  assert.equal(after120s.isRunning, true);

  const afterExpiry = rehydratePomodoroDraft(runningPomodoro, t0 + 900_000);
  assert.equal(afterExpiry.secondsLeft, 0);
  assert.equal(afterExpiry.elapsedSeconds, 1500);
  assert.equal(afterExpiry.activeStudySeconds, 1500);
  assert.equal(afterExpiry.isRunning, false);

  const flowRehydrated = rehydratePomodoroDraft(
    { ...runningPomodoro, phase: 'flow', secondsLeft: 0, elapsedSeconds: 300, activeStudySeconds: 300 },
    t0 + 45_000
  );
  assert.equal(flowRehydrated.elapsedSeconds, 345);
  assert.equal(flowRehydrated.activeStudySeconds, 345);

  const quizDraft = {
    quizSnapshot: {
      id: 'q-r3',
      title: 'Mini Check',
      domain: 'it' as const,
      timeLimitMinutes: 10,
      questions: [
        {
          id: 'q1',
          question: '1+1?',
          options: ['1', '2', '3', '4'],
          correctIndex: 1,
          explanation: '2',
        },
      ],
      attempts: [],
      createdAt: '2026-12-14',
    },
    isRetestQuiz: false,
    isMockExam: false,
    retestMistakeMap: {},
    currentQIdx: 0,
    answers: { 0: 1 },
    checkedQuestions: { 0: true },
    flaggedQuestions: {},
    secondsLeft: 500,
    elapsedSeconds: 100,
    isPaused: false,
    savedAtMs: t0,
  };

  const restoredQuiz = rehydrateQuizDraft(quizDraft, t0 + 30_000);
  assert.equal(restoredQuiz.secondsLeft, 470);
  assert.equal(restoredQuiz.elapsedSeconds, 130);
  assert.deepEqual(restoredQuiz.answers, { 0: 1 });

  withMockLocalStorage((store) => {
    savePomodoroRuntimeDraft(runningPomodoro);
    saveQuizRuntimeDraft(quizDraft);
    assert.ok(store.has(POMODORO_RUNTIME_STORAGE_KEY));
    assert.ok(store.has(QUIZ_RUNTIME_STORAGE_KEY));
    const loadedP = loadPomodoroRuntimeDraft(t0 + 60_000);
    const loadedQ = loadQuizRuntimeDraft(t0 + 10_000);
    assert.equal(loadedP?.secondsLeft, 540);
    assert.equal(loadedQ?.secondsLeft, 490);
  });
});

test('W26: Hash router parses canonical & legacy aliases and formats clean hashes', () => {
  assert.deepEqual(parseHashRoute('#/today'), { tab: 'today' });
  assert.deepEqual(parseHashRoute('#/learn'), { tab: 'subjects' });
  assert.deepEqual(parseHashRoute('#/subjects'), { tab: 'subjects' });
  assert.deepEqual(parseHashRoute('#/learn/cpp/cpp-1'), {
    tab: 'subjects',
    subjectId: 'cpp',
    lessonId: 'cpp-1',
  });
  assert.deepEqual(parseHashRoute('#/holistic'), { tab: 'skills' });
  assert.deepEqual(parseHashRoute('#/skills'), { tab: 'skills' });
  assert.deepEqual(parseHashRoute('#/practice'), { tab: 'quiz' });
  assert.deepEqual(parseHashRoute('#/quiz'), { tab: 'quiz' });
  assert.deepEqual(parseHashRoute('#/review'), { tab: 'flashcards' });
  assert.deepEqual(parseHashRoute('#/flashcards'), { tab: 'flashcards' });
  assert.deepEqual(parseHashRoute('#/3d'), { tab: 'studio3d' });
  assert.deepEqual(parseHashRoute('#/studio3d'), { tab: 'studio3d' });
  assert.deepEqual(parseHashRoute('#/capture'), { tab: 'capture' });
  assert.equal(parseHashRoute(''), null);

  assert.equal(formatHashRoute('today'), '#/today');
  assert.equal(formatHashRoute('subjects', { subjectId: 'cpp', lessonId: 'cpp-1' }), '#/learn/cpp/cpp-1');
  assert.equal(formatHashRoute('skills'), '#/holistic');
  assert.equal(formatHashRoute('quiz'), '#/practice');
  assert.equal(formatHashRoute('flashcards'), '#/review');
  assert.equal(formatHashRoute('studio3d'), '#/3d');
});

test('W27: Worker enforces AI Studio CORS and adapts /api/ai/status & NDJSON /api/ai/chat-stream', async () => {
  const env = {
    GEMINI_API_KEY: 'test-gemini-key',
    SCHOLAR_AUTH_TOKEN: '',
    ALLOWED_ORIGINS: 'http://localhost:5173,https://scholaros-hung2007.ai.studio',
  };

  // Allowed origin gets ACAO + 200 status
  const statusRes = await handleWorkerRequest(
    new Request('https://worker.example/api/ai/status', {
      method: 'GET',
      headers: { Origin: 'https://scholaros-hung2007.ai.studio' },
    }),
    env
  );
  assert.equal(statusRes.status, 200);
  assert.equal(
    statusRes.headers.get('Access-Control-Allow-Origin'),
    'https://scholaros-hung2007.ai.studio'
  );
  const statusBody = (await statusRes.json()) as {
    configured: boolean;
    mode: string;
    capabilities: Record<string, boolean>;
  };
  assert.equal(statusBody.configured, true);
  assert.equal(statusBody.mode, 'backend_ready');
  assert.equal(statusBody.capabilities.chatStream, true);

  // Unknown origin blocked 403
  const blockedRes = await handleWorkerRequest(
    new Request('https://worker.example/api/ai/status', {
      method: 'GET',
      headers: { Origin: 'https://evil.example' },
    }),
    env
  );
  assert.equal(blockedRes.status, 403);

  // Disabled /api/ai/* endpoint returns honest 404
  const videoRes = await handleWorkerRequest(
    new Request('https://worker.example/api/ai/video', {
      method: 'POST',
      headers: { Origin: 'https://scholaros-hung2007.ai.studio' },
    }),
    env
  );
  assert.equal(videoRes.status, 404);

  // NDJSON chat-stream emits meta + chunk + done
  const mockedFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'Chào anh, con trỏ C++ rất dễ hiểu!' }] } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const streamRes = await handleWorkerRequest(
    new Request('https://worker.example/api/ai/chat-stream', {
      method: 'POST',
      headers: {
        Origin: 'https://scholaros-hung2007.ai.studio',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: 'Giải thích con trỏ C++' }),
    }),
    env,
    mockedFetch
  );
  assert.equal(streamRes.status, 200);
  const rawNdjson = await streamRes.text();
  const events = rawNdjson
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as { type: string; delta?: string; reply?: string });
  assert.deepEqual(
    events.map((e) => e.type),
    ['meta', 'chunk', 'done']
  );
  assert.equal(events[1]?.delta, 'Chào anh, con trỏ C++ rất dễ hiểu!');
  assert.equal(events[2]?.reply, 'Chào anh, con trỏ C++ rất dễ hiểu!');
});

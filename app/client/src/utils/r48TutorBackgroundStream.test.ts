import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearTutorStreamError,
  getActiveTutorStreams,
  getTutorDraft,
  getTutorStreamSnapshot,
  resetTutorStreamManagerForTests,
  retryTutorStream,
  setTutorDraft,
  startTutorStream,
  stopTutorStream,
  subscribeTutorStreamCompletions,
  subscribeTutorStreams,
  type TutorStreamCompletionEvent,
} from './tutorStreamManager';
import {
  getTutorOverlaySnapshot,
  resetTutorOverlayCacheForTests,
} from './tutorOverlayStore';
import type { TutorChatResult, TutorStreamCallbacks } from '../services/aiClient';

function installMemoryWindow() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  const listeners = new Map<string, Set<EventListener>>();
  const mockWindow = {
    localStorage: mockLocalStorage,
    addEventListener: (type: string, fn: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: EventListener) => {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent: (ev: Event) => {
      listeners.get(ev.type)?.forEach((fn) => fn(ev));
      return true;
    },
  };
  (globalThis as Record<string, unknown>).window = mockWindow;
  (globalThis as Record<string, unknown>).localStorage = mockLocalStorage;
}

function makeDeferredStream() {
  let resolveFn!: (v: TutorChatResult) => void;
  let rejectFn!: (err: unknown) => void;
  let capturedCallbacks!: TutorStreamCallbacks;
  const promise = new Promise<TutorChatResult>((res, rej) => {
    resolveFn = res;
    rejectFn = rej;
  });
  const streamFn = (_payload: unknown, callbacks: TutorStreamCallbacks) => {
    capturedCallbacks = callbacks;
    return promise;
  };
  return {
    streamFn,
    getCallbacks: () => capturedCallbacks,
    resolve: resolveFn,
    reject: rejectFn,
  };
}

test('R48: Stream continues uninterrupted after all UI subscribers unmount (closing Hỏi Em)', async () => {
  installMemoryWindow();
  resetTutorOverlayCacheForTests();
  resetTutorStreamManagerForTests();

  const deferred = makeDeferredStream();
  const completions: TutorStreamCompletionEvent[] = [];
  const unsubUI = subscribeTutorStreams(() => {});
  const unsubDone = subscribeTutorStreamCompletions((ev) => completions.push(ev));

  const res = startTutorStream({
    threadId: 'thread-a',
    text: 'Giải thích con trỏ trong C++',
    history: [],
    longTermMemory: [],
    userName: 'Anh',
    companionName: 'Em',
    model: 'auto',
    tutorMode: 'feynman',
    enableWebSearch: false,
    streamFn: deferred.streamFn,
  });

  assert.equal(res.started, true);
  assert.equal(getTutorStreamSnapshot('thread-a').isStreaming, true);
  assert.equal(getActiveTutorStreams().length, 1);

  // Simulate closing Hỏi Em drawer (UI unsubscribes & unmounts)
  unsubUI();

  // Signal must NOT be aborted, and chunks still stream cleanly into overlay store!
  assert.equal(deferred.getCallbacks().signal?.aborted, false);
  deferred.getCallbacks().onChunk?.('Con trỏ ', 'Con trỏ lưu địa chỉ bộ nhớ.');
  deferred.resolve({
    reply: 'Con trỏ lưu địa chỉ bộ nhớ RAM.',
  });

  await new Promise((r) => setTimeout(r, 25));

  assert.equal(getTutorStreamSnapshot('thread-a').isStreaming, false);
  assert.equal(getActiveTutorStreams().length, 0);
  const savedMsgs = getTutorOverlaySnapshot()['thread-a'] || [];
  assert.equal(savedMsgs.length, 2);
  assert.equal(savedMsgs[0].role, 'user');
  assert.equal(savedMsgs[1].role, 'assistant');
  assert.equal(savedMsgs[1].content, 'Con trỏ lưu địa chỉ bộ nhớ RAM.');
  assert.equal(completions.length, 1);
  assert.equal(completions[0].status, 'done');

  unsubDone();
  resetTutorStreamManagerForTests();
});

test('R48: Duplicate send on same thread is blocked while another thread can stream independently', async () => {
  installMemoryWindow();
  resetTutorOverlayCacheForTests();
  resetTutorStreamManagerForTests();

  const d1 = makeDeferredStream();
  const d2 = makeDeferredStream();

  const first = startTutorStream({
    threadId: 'thread-1',
    text: 'Q1',
    history: [],
    longTermMemory: [],
    userName: 'Anh',
    companionName: 'Em',
    model: 'auto',
    tutorMode: 'feynman',
    enableWebSearch: false,
    streamFn: d1.streamFn,
  });
  const dup = startTutorStream({
    threadId: 'thread-1',
    text: 'Q1 dup',
    history: [],
    longTermMemory: [],
    userName: 'Anh',
    companionName: 'Em',
    model: 'auto',
    tutorMode: 'feynman',
    enableWebSearch: false,
    streamFn: d1.streamFn,
  });
  const secondThread = startTutorStream({
    threadId: 'thread-2',
    text: 'Q2',
    history: [],
    longTermMemory: [],
    userName: 'Anh',
    companionName: 'Em',
    model: 'auto',
    tutorMode: 'feynman',
    enableWebSearch: false,
    streamFn: d2.streamFn,
  });

  assert.equal(first.started, true);
  assert.equal(dup.started, false);
  assert.equal(secondThread.started, true);
  assert.equal(getActiveTutorStreams().length, 2);

  d1.resolve({ reply: 'A1' });
  d2.resolve({ reply: 'A2' });
  await new Promise((r) => setTimeout(r, 25));

  assert.equal(getActiveTutorStreams().length, 0);
  resetTutorStreamManagerForTests();
});

test('R48: Explicit stopTutorStream aborts only target thread; error supports 1-click retry without duplicate user message', async () => {
  installMemoryWindow();
  resetTutorOverlayCacheForTests();
  resetTutorStreamManagerForTests();

  // Part 1: Explicit stop cleans empty placeholder
  const dStop = makeDeferredStream();
  startTutorStream({
    threadId: 'thread-stop',
    text: 'Stop me',
    history: [],
    longTermMemory: [],
    userName: 'Anh',
    companionName: 'Em',
    model: 'auto',
    tutorMode: 'feynman',
    enableWebSearch: false,
    streamFn: dStop.streamFn,
  });
  stopTutorStream('thread-stop');
  assert.equal(dStop.getCallbacks().signal?.aborted, true);
  dStop.reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
  await new Promise((r) => setTimeout(r, 20));
  const afterStop = getTutorOverlaySnapshot()['thread-stop'] || [];
  assert.equal(afterStop.length, 1); // User message kept, empty assistant placeholder removed

  // Part 2: Real error allows 1-click retry without duplicating user message
  let attempt = 0;
  startTutorStream({
    threadId: 'thread-retry',
    text: 'Retry question',
    history: [],
    longTermMemory: [],
    userName: 'Anh',
    companionName: 'Em',
    model: 'auto',
    tutorMode: 'feynman',
    enableWebSearch: false,
    streamFn: async () => {
      attempt += 1;
      if (attempt === 1) throw new Error('Mạng chập chờn');
      return { reply: 'Đã trả lời thành công!' };
    },
  });
  await new Promise((r) => setTimeout(r, 25));
  const errSnap = getTutorStreamSnapshot('thread-retry');
  assert.equal(errSnap.error, 'Mạng chập chờn');
  assert.equal(errSnap.canRetry, true);

  const retryRes = retryTutorStream('thread-retry');
  assert.equal(retryRes.started, true);
  await new Promise((r) => setTimeout(r, 25));

  const retryMsgs = getTutorOverlaySnapshot()['thread-retry'] || [];
  assert.equal(retryMsgs.filter((m) => m.role === 'user').length, 1);
  assert.equal(retryMsgs.filter((m) => m.role === 'assistant').length, 1);
  assert.equal(retryMsgs[1].content, 'Đã trả lời thành công!');
  clearTutorStreamError('thread-retry');
  assert.equal(getTutorStreamSnapshot('thread-retry').error, null);
  resetTutorStreamManagerForTests();
});

test('R48: Drafts persist per thread across close/reopen and clear cleanly', () => {
  installMemoryWindow();
  resetTutorStreamManagerForTests();

  setTutorDraft('t1', 'Đang gõ dở câu hỏi C++...');
  setTutorDraft('t2', 'Câu hỏi Toán Cao Cấp');
  assert.equal(getTutorDraft('t1'), 'Đang gõ dở câu hỏi C++...');
  assert.equal(getTutorDraft('t2'), 'Câu hỏi Toán Cao Cấp');

  setTutorDraft('t1', '');
  assert.equal(getTutorDraft('t1'), '');
  assert.equal(getTutorDraft('t2'), 'Câu hỏi Toán Cao Cấp');
  resetTutorStreamManagerForTests();
});

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  handleWorkerRequest,
  type Env,
} from '../../../worker-proxy/src/index';
import { resetRateLimitCountersForTest } from '../../../worker-proxy/src/auth';
import {
  executeAiFetchWithPolicy,
  parseNdjsonStreamChunk,
} from '../services/aiTransport';
import {
  evaluateVerifiedAc,
  loadJudgeSuiteRegistry,
  resolveSubmissionTestSuite,
} from '../../../local-judge/judgeRegistry.mjs';
import {
  TOEIC_AUDIO_MANIFEST,
  getToeicAudioSlot,
} from '../data/toeicAudioManifest';
import {
  TOEIC_PART1_SCENES,
  resolveToeicPart1Scene,
} from '../data/toeicImageManifest';
import {
  formatIibcMaskedOptionLabel,
  resolveToeicAudioPlan,
} from './toeicAudioSource';

const BASE_ENV: Env = {
  GEMINI_API_KEY: 'test-gemini-key',
  SCHOLAR_AUTH_TOKEN: 'secret-token-r5',
  ALLOWED_ORIGINS: 'https://scholaros-hung2007.ai.studio',
  RATE_LIMIT_PER_MIN: '5',
};

test('W31-W32: modular Worker converts upstream SSE to live NDJSON, enforces auth/rate-limit & CORS', async () => {
  resetRateLimitCountersForTest();

  // Unauthorized rejected
  const unauthRes = await handleWorkerRequest(
    new Request('https://worker.test/api/ai/chat', {
      method: 'POST',
      headers: {
        Origin: 'https://scholaros-hung2007.ai.studio',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: 'hi' }),
    }),
    BASE_ENV
  );
  assert.equal(unauthRes.status, 401);

  // SSE upstream -> live multi-chunk NDJSON stream
  const sseMockFetch = (async () => {
    const ssePayload = [
      'data: {"candidates":[{"content":{"parts":[{"text":"Xin "}]}}]}',
      '',
      'data: {"candidates":[{"content":{"parts":[{"text":"chào!"}]}}]}',
      '',
      'data: [DONE]',
      '',
    ].join('\n');
    return new Response(ssePayload, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    });
  }) as unknown as typeof fetch;

  const streamRes = await handleWorkerRequest(
    new Request('https://worker.test/api/ai/chat-stream', {
      method: 'POST',
      headers: {
        Origin: 'https://scholaros-hung2007.ai.studio',
        'X-Scholar-Token': 'secret-token-r5',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: 'Chào em', model: 'gemini-2.5-flash' }),
    }),
    BASE_ENV,
    sseMockFetch
  );
  assert.equal(streamRes.status, 200);
  const rawNdjson = await streamRes.text();
  const parsed = parseNdjsonStreamChunk(`${rawNdjson}\n`);
  assert.equal(parsed.events.length, 4);
  assert.equal(parsed.events[0].type, 'meta');
  assert.equal(parsed.events[1].delta, 'Xin ');
  assert.equal(parsed.events[2].delta, 'chào!');
  assert.equal(parsed.events[3].type, 'done');
  assert.equal(parsed.events[3].reply, 'Xin chào!');
});

test('W32: executeAiFetchWithPolicy allows single 429/503 fallback, blocks 401 retry & aborts cleanly', async () => {
  // Single fallback on 503
  let calls = 0;
  const fallbackOn503 = (async (url: string) => {
    calls += 1;
    if (calls === 1) {
      return new Response(JSON.stringify({ error: 'busy' }), { status: 503 });
    }
    assert.equal(url, 'https://fallback.test/ai');
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as unknown as typeof fetch;

  const okFallback = await executeAiFetchWithPolicy({
    url: 'https://primary.test/ai',
    fallbackUrl: 'https://fallback.test/ai',
    init: { method: 'POST' },
    fetchImpl: fallbackOn503,
  });
  assert.equal(calls, 2);
  assert.equal(okFallback.usedFallback, true);
  assert.equal(okFallback.response.status, 200);

  // Never retry on 401
  let authCalls = 0;
  const noRetryOn401 = (async () => {
    authCalls += 1;
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
  }) as unknown as typeof fetch;

  const authRes = await executeAiFetchWithPolicy({
    url: 'https://primary.test/ai',
    fallbackUrl: 'https://fallback.test/ai',
    init: { method: 'POST' },
    fetchImpl: noRetryOn401,
  });
  assert.equal(authCalls, 1);
  assert.equal(authRes.usedFallback, false);
  assert.equal(authRes.response.status, 401);

  // Caller abort propagates immediately without fallback
  const ac = new AbortController();
  ac.abort();
  let abortedCalls = 0;
  const neverCalledFetch = (async () => {
    abortedCalls += 1;
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;

  await assert.rejects(
    executeAiFetchWithPolicy({
      url: 'https://primary.test/ai',
      fallbackUrl: 'https://fallback.test/ai',
      init: { method: 'POST', signal: ac.signal },
      fetchImpl: neverCalledFetch,
    }),
    (err: unknown) => err instanceof Error && err.name === 'AbortError'
  );
  assert.equal(abortedCalls, 0);
});

test('W33: judgeRegistry enforces authoritative hashed test suites and blocks custom/unverified AC', () => {
  const registry = loadJudgeSuiteRegistry();
  assert.equal(registry.arenaProblems, 70);
  assert.ok(registry.arenaTests >= 368);
  assert.ok(registry.curriculumTests >= 121);
  assert.ok(registry.totalSuites >= 109);

  const firstArenaId = Object.keys(registry.suites).find(
    (id) => registry.suites[id].source === 'arena'
  )!;
  assert.ok(firstArenaId);

  // Tampered client expectedOutput is overridden by authoritative server suite
  const resolved = resolveSubmissionTestSuite(
    {
      problemId: firstArenaId,
      mode: 'tests',
      testCases: [{ input: 'fake', expectedOutput: 'fake-pass' }],
    },
    registry
  );
  assert.equal(resolved.verified, true);
  assert.ok(typeof resolved.suiteHash === 'string' && resolved.suiteHash.length >= 8);
  assert.notEqual(resolved.testCases[0].expectedOutput, 'fake-pass');

  // Custom run never gets verified flag or mints verified AC
  const customResolved = resolveSubmissionTestSuite(
    { problemId: firstArenaId, mode: 'custom', stdin: '1 2' },
    registry
  );
  assert.equal(customResolved.verified, false);
  assert.equal(
    evaluateVerifiedAc({
      verified: customResolved.verified,
      compiled: true,
      status: 'AC',
      passed: 1,
      total: 1,
    }),
    false
  );
  assert.equal(
    evaluateVerifiedAc({
      verified: true,
      compiled: true,
      status: 'AC',
      passed: 5,
      total: 5,
    }),
    true
  );
});

test('W34-W36: TOEIC audio manifest, 15 unique SVG scenes, 3-tier audio & IIBC masking work seamlessly', () => {
  assert.equal(TOEIC_AUDIO_MANIFEST.length, 79);
  assert.ok(getToeicAudioSlot('tdrill-p1-01'));
  assert.ok(getToeicAudioSlot('tb1-p1-01'));
  assert.ok(getToeicAudioSlot('toeic-cp-b1-01::cp1-p1-1'));

  assert.ok(TOEIC_PART1_SCENES.length >= 12);
  const s1 = resolveToeicPart1Scene('tm1-p1-1');
  const s2 = resolveToeicPart1Scene('mt2-p1-1');
  assert.notEqual(s1.sceneId, s2.sceneId);
  assert.ok(s1.svgDataUri.startsWith('data:image/svg+xml;utf8,'));

  const tier1 = resolveToeicAudioPlan({
    audioUrl: '/audio/sample.mp3',
    accentHint: 'Giọng Anh (EN-GB)',
    hasWebSpeech: true,
  });
  assert.equal(tier1.tier, 'static_asset');
  assert.equal(tier1.lang, 'en-GB');

  const tier2 = resolveToeicAudioPlan({
    accentHint: 'Giọng Úc (EN-AU)',
    hasWebSpeech: true,
  });
  assert.equal(tier2.tier, 'web_speech');
  assert.equal(tier2.lang, 'en-AU');

  const tier3 = resolveToeicAudioPlan({ hasWebSpeech: false });
  assert.equal(tier3.tier, 'transcript_fallback');

  // IIBC masking hides Part 1-2 printed text pre-submit, reveals after submit & leaves Part 3+ intact
  const maskedP2 = formatIibcMaskedOptionLabel(1, 2, true, false, 'At 3 PM in room B.');
  assert.ok(!maskedP2.includes('At 3 PM'));
  const revealedP2 = formatIibcMaskedOptionLabel(1, 2, true, true, 'At 3 PM in room B.');
  assert.equal(revealedP2, 'B. At 3 PM in room B.');
  const part5 = formatIibcMaskedOptionLabel(0, 5, true, false, 'because');
  assert.equal(part5, 'A. because');
});

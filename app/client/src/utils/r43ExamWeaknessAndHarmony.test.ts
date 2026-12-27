import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMistakeItemFromTopic,
  summarizeWeakTopics,
  type ExamAttemptRecord,
} from './examWeaknessStorage';

test('R43: summarizeWeakTopics aggregates recurring misses per subject and sorts descending', () => {
  const sample: ExamAttemptRecord[] = [
    {
      id: 'ex1',
      subjectCode: 'CS101',
      examId: 'cpp-set-1',
      examLabel: 'Đề 1',
      score: 6.5,
      maxScore: 10,
      submittedAt: '2026-12-27T08:00:00.000Z',
      missedTopics: [
        { topic: 'Mảng 2 chiều', detail: 'Nhầm chỉ số i, j khi duyệt biên' },
        { topic: 'Prefix Sum', detail: 'Quên cộng 1 ô lùi' },
      ],
    },
    {
      id: 'ex2',
      subjectCode: 'CS101',
      examId: 'cpp-set-2',
      examLabel: 'Đề 2',
      score: 7.5,
      maxScore: 10,
      submittedAt: '2026-12-27T09:00:00.000Z',
      missedTopics: [
        { topic: 'Mảng 2 chiều', detail: 'Tràn biên mảng cố định' },
      ],
    },
    {
      id: 'ex3',
      subjectCode: 'MATH101',
      examId: 'calc-01',
      examLabel: 'K26-001',
      score: 8.0,
      maxScore: 10,
      submittedAt: '2026-12-27T09:30:00.000Z',
      missedTopics: [
        { topic: 'Tích phân cực', detail: 'Quên nhân Jacobian r' },
      ],
    },
  ];

  const csWeak = summarizeWeakTopics(sample, 'CS101', 3);
  assert.equal(csWeak.length, 2);
  assert.equal(csWeak[0].topic, 'Mảng 2 chiều');
  assert.equal(csWeak[0].missCount, 2);
  assert.equal(csWeak[1].topic, 'Prefix Sum');
  assert.equal(csWeak[1].missCount, 1);

  const mathWeak = summarizeWeakTopics(sample, 'MATH101', 3);
  assert.equal(mathWeak.length, 1);
  assert.equal(mathWeak[0].topic, 'Tích phân cực');
});

test('R43: buildMistakeItemFromTopic constructs valid unresolved MistakeItem for SM-2 sync', () => {
  const item = buildMistakeItemFromTopic({
    domain: 'it',
    topic: 'CS101 · Mảng 2 chiều',
    question: 'Cộng tổng ma trận biên',
    correction: 'Kiểm tra r == 0 || r == n-1 || c == 0 || c == m-1',
  });

  assert.ok(item.id.startsWith('err'));
  assert.equal(item.domain, 'it');
  assert.equal(item.resolved, false);
  assert.equal(item.lapseCount, 1);
  assert.equal(item.source, 'quiz');
  assert.equal(item.sourceTitle, 'CS101 · Mảng 2 chiều');
  assert.ok(item.correctAnswer.includes('r == n-1'));
});

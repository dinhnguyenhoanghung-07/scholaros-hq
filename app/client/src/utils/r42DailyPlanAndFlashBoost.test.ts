import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyStudyPlan } from './dailyStudyPlan';
import {
  getDiscoveryToReview,
  type DailyDiscoveryState,
} from '../data/dailyDiscoveriesData';
import type { ResumeTarget } from '../features/today/todaySummary';
import type { ExamCountdown, SubjectItem } from '../types';

const mockSubjects: SubjectItem[] = [
  {
    id: 'subj-cpp',
    name: 'Lập trình C++ & Thuật toán',
    code: 'CS101',
    credits: 3,
    targetGrade: 'A',
    instructorOrDesc: 'C++17',
    domain: 'it',
    colorToken: 'indigo',
    icon: '💻',
    curriculumTrackId: 'cpp',
    matchKeywords: ['c++'],
    customLessons: [],
    cheatSheetMarkdown: '',
    createdAt: '2026-12-01',
  },
  {
    id: 'subj-calculus',
    name: 'Toán Cao Cấp',
    code: 'MATH101',
    credits: 3,
    targetGrade: 'A',
    instructorOrDesc: 'C01-C06',
    domain: 'exam',
    colorToken: 'amber',
    icon: '📐',
    curriculumTrackId: 'calculus',
    matchKeywords: ['toán'],
    customLessons: [],
    cheatSheetMarkdown: '',
    createdAt: '2026-12-01',
  },
];

const mockResume: ResumeTarget = {
  title: 'Bài 01: Làm quen C++17',
  subtitle: 'Lập trình C++ & Thuật toán',
  ctaLabel: 'Học tiếp bài này',
  targetTab: 'subjects',
  subjectId: 'subj-cpp',
  lessonId: 'cpp-01',
};

test('R42: buildDailyStudyPlan sequences SM-2 recall, exam-prioritized lesson, and practice to total 30 min', () => {
  const nearExam: ExamCountdown & { daysLeft: number } = {
    id: 'exam-calc',
    courseCode: 'MATH101',
    subjectId: 'subj-calculus',
    title: 'Toán Cao Cấp',
    date: '2027-01-03',
    time: '08:00',
    format: 'Tự luận 75p',
    targetScore: '9.0+',
    readiness: 60,
    isFinalExam: true,
    domain: 'exam',
    daysLeft: 7,
  };

  const plan = buildDailyStudyPlan({
    dateStr: '2026-12-27',
    dueCardsCount: 12,
    unresolvedMistakesCount: 3,
    nearestExam: nearExam,
    resumeTarget: mockResume,
    subjects: mockSubjects,
  });

  assert.equal(plan.totalMinutes, 30);
  assert.equal(plan.steps.length, 3);
  assert.equal(plan.steps[0].targetTab, 'flashcards');
  assert.equal(plan.steps[1].subjectId, 'subj-calculus', 'Near exam <= 14 days should be prioritized');
  assert.equal(plan.steps[2].targetTab, 'quiz', 'Unresolved mistakes should schedule practice patch');
});

test('R42: buildDailyStudyPlan falls back gracefully with zero due cards and zero mistakes', () => {
  const plan = buildDailyStudyPlan({
    dateStr: '2026-12-27',
    dueCardsCount: 0,
    unresolvedMistakesCount: 0,
    nearestExam: null,
    resumeTarget: mockResume,
    subjects: mockSubjects,
  });

  assert.equal(plan.totalMinutes, 30);
  assert.equal(plan.priorityExamLabel, null);
  assert.equal(plan.steps[1].lessonId, 'cpp-01');
  assert.equal(plan.steps[2].subjectId, 'subj-cpp');
});

test('R42: getDiscoveryToReview surfaces discovery closest to 7 days ago within 3-14 day window', () => {
  const state: DailyDiscoveryState = {
    seenDates: ['2026-12-26', '2026-12-20', '2026-12-01'],
    answeredByDate: {
      '2026-12-26': { id: 'disc-01', chosen: 1, correct: true }, // 1 day ago (too recent)
      '2026-12-20': { id: 'disc-02', chosen: 1, correct: true }, // 7 days ago (ideal!)
      '2026-12-01': { id: 'disc-03', chosen: 1, correct: false }, // 26 days ago (too old)
    },
    savedIds: [],
    savedCardIds: [],
  };

  const review = getDiscoveryToReview(state, '2026-12-27');
  assert.ok(review !== null);
  assert.equal(review.item.id, 'disc-02');
  assert.equal(review.daysAgo, 7);
});

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ALL_NAV_META,
  MOBILE_BOTTOM_NAV,
  MOBILE_MORE_NAV,
  PRIMARY_DESKTOP_NAV,
  SECONDARY_TOOLS_NAV,
  getNavMeta,
  isMobileMoreTab,
  isSecondaryDesktopTab,
} from '../features/navigation/navConfig';
import { computeResumeTarget } from '../features/today/todaySummary';
import { partitionSubjectsByCurriculum } from '../features/subjects/subjectGrouping';
import type { SubjectItem } from '../types';

function makeSubject(
  id: string,
  name: string,
  curriculumTrackId?: SubjectItem['curriculumTrackId']
): SubjectItem {
  return {
    id,
    code: id.toUpperCase(),
    name,
    domain: 'it',
    credits: 3,
    targetGrade: 'A',
    colorToken: 'indigo',
    icon: '📘',
    instructorOrDesc: 'Mô tả test',
    curriculumTrackId,
    cheatSheetMarkdown: '',
    customLessons: [],
    matchKeywords: [],
    createdAt: '2026-01-01',
  };
}

test('W28: focused navigation defines 6 desktop primary tabs, 5 mobile bottom buttons (4 + More), and all 16 routes reachable', () => {
  assert.equal(PRIMARY_DESKTOP_NAV.length, 6);
  assert.equal(SECONDARY_TOOLS_NAV.length, 10);
  assert.equal(ALL_NAV_META.length, 16);

  const uniqueDesktopIds = new Set(ALL_NAV_META.map((item) => item.id));
  assert.equal(uniqueDesktopIds.size, 16);

  assert.equal(MOBILE_BOTTOM_NAV.length, 4);
  assert.equal(MOBILE_MORE_NAV.length, 12);

  const mobileUnionIds = new Set([
    ...MOBILE_BOTTOM_NAV.map((item) => item.id),
    ...MOBILE_MORE_NAV.map((item) => item.id),
  ]);
  assert.equal(mobileUnionIds.size, 16);

  assert.equal(isSecondaryDesktopTab('today'), false);
  assert.equal(isSecondaryDesktopTab('subjects'), false);
  assert.equal(isSecondaryDesktopTab('studio3d'), true);
  assert.equal(isSecondaryDesktopTab('skills'), true);

  assert.equal(isMobileMoreTab('quiz'), false);
  assert.equal(isMobileMoreTab('flashcards'), false);
  assert.equal(isMobileMoreTab('tutor'), true);
  assert.equal(isMobileMoreTab('capture'), true);

  assert.equal(getNavMeta('subjects').shortLabel, 'Học');
  assert.equal(getNavMeta('flashcards').shortLabel, 'Ôn tập');
});

test('W29: computeResumeTarget prioritizes in-progress subject, then first incomplete lesson, due cards, mistakes, and fallback', () => {
  const cpp = makeSubject('subj-cpp', 'C++ DSA', 'cpp');
  const toeic = makeSubject('subj-toeic', 'TOEIC B1', 'toeic');
  const lessons = [
    { id: 'cpp-1', trackId: 'cpp', title: 'Biến & I/O', chapterTitle: 'Cơ bản', estimatedMinutes: 15 },
    { id: 'cpp-2', trackId: 'cpp', title: 'Vòng lặp', chapterTitle: 'Cơ bản', estimatedMinutes: 20 },
    { id: 'toeic-1', trackId: 'toeic', title: 'IPA & SVO', chapterTitle: 'Nền tảng', estimatedMinutes: 12 },
  ];

  // Continue in-progress C++ subject
  const inProgressRes = computeResumeTarget({
    subjects: [cpp, toeic],
    completedCurriculumIds: ['cpp-1'],
    curriculumLessons: lessons,
    dueCardsCount: 3,
    unresolvedMistakesCount: 2,
  });
  assert.equal(inProgressRes.title, 'Vòng lặp');
  assert.equal(inProgressRes.targetTab, 'subjects');
  assert.equal(inProgressRes.badgeText, '1/2 bài');

  // If second subject finished all its lessons, fall back to first incomplete subject
  const startedSecondFinished = computeResumeTarget({
    subjects: [cpp, toeic],
    completedCurriculumIds: ['toeic-1'],
    curriculumLessons: lessons,
    dueCardsCount: 0,
    unresolvedMistakesCount: 0,
  });
  assert.equal(startedSecondFinished.title, 'Biến & I/O');

  // With second subject in-progress and incomplete, prioritize in-progress second subject over untouched first subject
  const toeic2 = { id: 'toeic-2', trackId: 'toeic', title: 'Thì hiện tại', chapterTitle: 'Nền tảng', estimatedMinutes: 14 };
  const preferStarted = computeResumeTarget({
    subjects: [cpp, toeic],
    completedCurriculumIds: ['toeic-1'],
    curriculumLessons: [...lessons, toeic2],
    dueCardsCount: 5,
    unresolvedMistakesCount: 1,
  });
  assert.equal(preferStarted.title, 'Thì hiện tại');
  assert.equal(preferStarted.badgeText, '1/2 bài');

  // All lessons done + due cards > 0 -> flashcards
  const allDone = ['cpp-1', 'cpp-2', 'toeic-1', 'toeic-2'];
  const dueRes = computeResumeTarget({
    subjects: [cpp, toeic],
    completedCurriculumIds: allDone,
    curriculumLessons: [...lessons, toeic2],
    dueCardsCount: 7,
    unresolvedMistakesCount: 3,
  });
  assert.equal(dueRes.targetTab, 'flashcards');

  // All done + 0 due cards + mistakes > 0 -> quiz
  const mistakeRes = computeResumeTarget({
    subjects: [cpp, toeic],
    completedCurriculumIds: allDone,
    curriculumLessons: [...lessons, toeic2],
    dueCardsCount: 0,
    unresolvedMistakesCount: 4,
  });
  assert.equal(mistakeRes.targetTab, 'quiz');

  // Everything clean -> fallback to subjects
  const cleanRes = computeResumeTarget({
    subjects: [cpp, toeic],
    completedCurriculumIds: allDone,
    curriculumLessons: [...lessons, toeic2],
    dueCardsCount: 0,
    unresolvedMistakesCount: 0,
  });
  assert.equal(cleanRes.targetTab, 'subjects');
});

test('W30: partitionSubjectsByCurriculum separates built-in/populated courses from 0-lesson self-managed subjects', () => {
  const cpp = makeSubject('subj-cpp', 'C++ DSA', 'cpp');
  const math101 = makeSubject('MATH101', 'Giải tích 1');
  const math201 = makeSubject('MATH201', 'Đại số tuyến tính');

  const counts = new Map<string, number>([
    ['subj-cpp', 22],
    ['MATH101', 0],
    ['MATH201', 0],
  ]);

  const initial = partitionSubjectsByCurriculum(
    [cpp, math101, math201],
    (s) => counts.get(s.id) ?? 0
  );
  assert.deepEqual(
    initial.officialSubjects.map((s) => s.id),
    ['subj-cpp']
  );
  assert.deepEqual(
    initial.selfManagedSubjects.map((s) => s.id),
    ['MATH101', 'MATH201']
  );

  // Importing PDF lessons promotes MATH101 into the populated official section
  counts.set('MATH101', 4);
  const afterImport = partitionSubjectsByCurriculum(
    [cpp, math101, math201],
    (s) => counts.get(s.id) ?? 0
  );
  assert.deepEqual(
    afterImport.officialSubjects.map((s) => s.id),
    ['subj-cpp', 'MATH101']
  );
  assert.deepEqual(
    afterImport.selfManagedSubjects.map((s) => s.id),
    ['MATH201']
  );
});

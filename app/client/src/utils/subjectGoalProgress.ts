import { CURRICULUM_LESSONS, CurriculumLesson } from '../data/curriculumData';
import {
  CPP_ARENA_PROBLEMS,
  CppArenaProblem,
  CppArenaTopicId,
} from '../data/cppPracticeArenaData';
import { SubjectCustomLesson, SubjectItem } from '../types';
import {
  CUSTOM_LESSONS_UPDATED_EVENT,
  CustomImportedLesson,
  loadCustomLessons,
} from './customStudyPackStorage';
import {
  LESSON_PROGRESS_LS_KEY,
  loadCompletedCurriculumIds,
} from './subjectsStorage';

import {
  ACTIVITY_UPDATED_EVENT as ACTIVITY_UPDATED_EVENT_NAME,
  LESSON_PROGRESS_UPDATED_EVENT,
  emitLearningProgressSynced,
} from './learningEvents';

export { LESSON_PROGRESS_UPDATED_EVENT, emitLearningProgressSynced };
const CPP_ARENA_LS_KEY = 'scholaros_cpp_arena_v1';

export interface LessonMilestoneEntry {
  theoryRead: boolean;
  examplesDone: boolean;
  mindmapDone: boolean;
  passedExerciseIds: string[];
  mcqBestScore?: number;
  mcqTotal?: number;
}

export type LessonMilestoneMap = Record<string, LessonMilestoneEntry>;

export type MissingPartKey = 'theory' | 'examples' | 'mindmap' | 'practice';

export interface MissingPartInfo {
  key: MissingPartKey;
  label: string;
}

export type GoalStageStatus = 'completed' | 'in_progress' | 'upcoming';

export interface SubjectGoalStage {
  id: string;
  order: number;
  label: string;
  shortLabel: string;
  markerLabel: string;
  doneUnits: number;
  totalUnits: number;
  lessonsDone: number;
  lessonsTotal: number;
  cppSolved?: number;
  cppTotal?: number;
  percent: number;
  status: GoalStageStatus;
}

export interface SubjectNextStep {
  kind: 'curriculum' | 'imported' | 'custom' | 'cpp_arena';
  targetId: string;
  title: string;
  shortTitle: string;
  stageLabel: string;
  missingParts: MissingPartInfo[];
  firstMissingPart: MissingPartKey | null;
  cppTopicId?: CppArenaTopicId;
  actionLabel: string;
}

export interface SubjectGoalSnapshot {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  goalTitle: string;
  shortGoalLabel: string;
  currentStatusLabel: string;
  isAwaitingCurriculum: boolean;
  isMathSubject: boolean;
  isToeic: boolean;
  isCpp: boolean;
  overallPercent: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  cppSolvedCount: number;
  cppTotalCount: number;
  toeicScore: number | null;
  toeicScoreLabel: string | null;
  markers: string[];
  stages: SubjectGoalStage[];
  completedStagesCount: number;
  nextStep: SubjectNextStep | null;
  summaryLine: string;
}

export interface SemesterGoalSummary {
  activeSubjectsCount: number;
  awaitingSubjectsCount: number;
  awaitingSubjectCodes: string[];
  averagePercent: number;
  completedLessonsTotal: number;
  totalLessonsTotal: number;
  cppSolved: number;
  cppTotal: number;
  completedStagesTotal: number;
  totalStagesTotal: number;
}

// emitLearningProgressSynced is imported and re-exported from ./learningEvents

export function readLessonMilestoneMap(): LessonMilestoneMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LESSON_PROGRESS_LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: LessonMilestoneMap = {};
    for (const [lessonId, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const obj = val as Record<string, unknown>;
      out[lessonId] = {
        theoryRead: Boolean(obj.theoryRead),
        examplesDone: Boolean(obj.examplesDone),
        mindmapDone: Boolean(obj.mindmapDone),
        passedExerciseIds: Array.isArray(obj.passedExerciseIds)
          ? Array.from(new Set(obj.passedExerciseIds.filter((x): x is string => typeof x === 'string')))
          : [],
        mcqBestScore:
          typeof obj.mcqBestScore === 'number' && Number.isFinite(obj.mcqBestScore)
            ? Math.max(0, Math.round(obj.mcqBestScore))
            : undefined,
        mcqTotal:
          typeof obj.mcqTotal === 'number' && Number.isFinite(obj.mcqTotal) && obj.mcqTotal > 0
            ? Math.round(obj.mcqTotal)
            : undefined,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function readCppArenaSolvedSnapshot(): {
  solvedIds: string[];
  aiProblems: CppArenaProblem[];
} {
  if (typeof window === 'undefined') return { solvedIds: [], aiProblems: [] };
  try {
    const raw = window.localStorage.getItem(CPP_ARENA_LS_KEY);
    if (!raw) return { solvedIds: [], aiProblems: [] };
    const parsed = JSON.parse(raw) as {
      solvedIds?: unknown;
      aiProblems?: unknown;
    } | null;
    if (!parsed || typeof parsed !== 'object') return { solvedIds: [], aiProblems: [] };
    const solvedIds = Array.isArray(parsed.solvedIds)
      ? Array.from(new Set(parsed.solvedIds.filter((x): x is string => typeof x === 'string')))
      : [];
    const aiProblems = Array.isArray(parsed.aiProblems)
      ? parsed.aiProblems.filter(
          (p): p is CppArenaProblem =>
            Boolean(p && typeof p === 'object' && typeof (p as CppArenaProblem).id === 'string')
        )
      : [];
    return { solvedIds, aiProblems };
  } catch {
    return { solvedIds: [], aiProblems: [] };
  }
}

interface UnifiedLessonNode {
  id: string;
  kind: 'curriculum' | 'imported' | 'custom';
  title: string;
  shortTitle: string;
  chapterId: string;
  chapterLabel: string;
  completed: boolean;
  hasExamples: boolean;
  hasMindmap: boolean;
  exerciseCount: number;
  fraction: number; // 0..1 granular real progress
  missingParts: MissingPartInfo[];
  mcqRatio: number | null;
  isSelfStudy?: boolean;
}

function makeShortLessonTitle(title: string): string {
  const clean = title.trim();
  if (clean.length <= 42) return clean;
  return `${clean.slice(0, 40).trimEnd()}…`;
}

function evaluateLessonMilestones(
  lessonId: string,
  completed: boolean,
  hasExamples: boolean,
  hasMindmap: boolean,
  exerciseCount: number,
  progressMap: LessonMilestoneMap
): { fraction: number; missingParts: MissingPartInfo[]; mcqRatio: number | null } {
  const entry = progressMap[lessonId];
  const mcqRatio =
    entry && typeof entry.mcqBestScore === 'number' && typeof entry.mcqTotal === 'number' && entry.mcqTotal > 0
      ? Math.min(1, entry.mcqBestScore / entry.mcqTotal)
      : null;

  if (completed) {
    return { fraction: 1, missingParts: [], mcqRatio };
  }

  const parts: Array<{ key: MissingPartKey; label: string; done: boolean }> = [
    { key: 'theory', label: 'Lý thuyết', done: Boolean(entry?.theoryRead) },
  ];

  if (hasExamples) {
    parts.push({ key: 'examples', label: 'Ví dụ', done: Boolean(entry?.examplesDone) });
  }
  if (hasMindmap) {
    parts.push({ key: 'mindmap', label: 'Sơ đồ', done: Boolean(entry?.mindmapDone) });
  }
  if (exerciseCount > 0) {
    const passedCount = entry?.passedExerciseIds?.length || 0;
    const practiceDone =
      passedCount >= exerciseCount ||
      (mcqRatio !== null && mcqRatio >= 0.6) ||
      (passedCount > 0 && exerciseCount <= 2);
    parts.push({ key: 'practice', label: 'Thực hành', done: practiceDone });
  }

  const doneCount = parts.filter((p) => p.done).length;
  const fraction = parts.length > 0 ? Math.min(0.95, doneCount / parts.length) : 0;
  const missingParts = parts
    .filter((p) => !p.done)
    .map(({ key, label }) => ({ key, label }));

  return { fraction, missingParts, mcqRatio };
}

function buildCurriculumNodes(
  lessons: CurriculumLesson[],
  completedSet: Set<string>,
  progressMap: LessonMilestoneMap
): UnifiedLessonNode[] {
  return [...lessons]
    .sort((a, b) => a.order - b.order)
    .map((l) => {
      const completed = completedSet.has(l.id);
      const evalRes = evaluateLessonMilestones(
        l.id,
        completed,
        Boolean(l.workedExamples && l.workedExamples.length > 0),
        Boolean((l.mindmapNodes && l.mindmapNodes.length > 0) || l.diagramId),
        l.exercises.length,
        progressMap
      );
      return {
        id: l.id,
        kind: 'curriculum',
        title: l.title,
        shortTitle: makeShortLessonTitle(l.title),
        chapterId: l.chapterId || 'ch-default',
        chapterLabel: l.chapterTitle || l.chapterLabel || 'Giáo trình',
        completed,
        hasExamples: Boolean(l.workedExamples && l.workedExamples.length > 0),
        hasMindmap: Boolean((l.mindmapNodes && l.mindmapNodes.length > 0) || l.diagramId),
        exerciseCount: l.exercises.length,
        fraction: evalRes.fraction,
        missingParts: evalRes.missingParts,
        mcqRatio: evalRes.mcqRatio,
        isSelfStudy: Boolean(l.isSelfStudy),
      };
    });
}

function buildImportedNodes(
  imported: CustomImportedLesson[],
  progressMap: LessonMilestoneMap
): UnifiedLessonNode[] {
  return [...imported].map((l, idx) => {
      const hasExamples = Array.isArray(l.workedExamples) && l.workedExamples.length > 0;
      const hasMindmap = Array.isArray(l.mindmapNodes) && l.mindmapNodes.length > 0;
      const exerciseCount = Array.isArray(l.practiceExercises) ? l.practiceExercises.length : 0;
      const evalRes = evaluateLessonMilestones(
        l.id,
        Boolean(l.completed),
        hasExamples,
        hasMindmap,
        exerciseCount,
        progressMap
      );
      const chapterLabel =
        l.chapterLabel?.trim() || l.sourceFileName?.trim() || `Chương ${idx + 1}`;
      return {
        id: l.id,
        kind: 'imported',
        title: l.title,
        shortTitle: makeShortLessonTitle(l.title),
        chapterId: `imp-${chapterLabel.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F]+/gi, '-')}`,
        chapterLabel,
        completed: Boolean(l.completed),
        hasExamples,
        hasMindmap,
        exerciseCount,
        fraction: evalRes.fraction,
        missingParts: evalRes.missingParts,
        mcqRatio: evalRes.mcqRatio,
      };
    });
}

function buildCustomNodes(
  customLessons: SubjectCustomLesson[],
  progressMap: LessonMilestoneMap
): UnifiedLessonNode[] {
  return customLessons.map((l) => {
    const evalRes = evaluateLessonMilestones(l.id, Boolean(l.completed), false, false, 0, progressMap);
    return {
      id: l.id,
      kind: 'custom',
      title: l.title,
      shortTitle: makeShortLessonTitle(l.title),
      chapterId: 'ch-custom',
      chapterLabel: 'Chương tự thêm',
      completed: Boolean(l.completed),
      hasExamples: false,
      hasMindmap: false,
      exerciseCount: 0,
      fraction: evalRes.fraction,
      missingParts: evalRes.missingParts,
      mcqRatio: null,
    };
  });
}

function toStageStatus(percent: number, doneUnits: number, totalUnits: number, hasPartial: boolean): GoalStageStatus {
  if (totalUnits > 0 && (doneUnits >= totalUnits || percent >= 100)) return 'completed';
  if (doneUnits > 0 || percent > 0 || hasPartial) return 'in_progress';
  return 'upcoming';
}

function roundProgressPercent(rawFraction: number, hasAnyRealSignal: boolean): number {
  if (!hasAnyRealSignal || rawFraction <= 0) return 0;
  if (rawFraction >= 0.999) return 100;
  return Math.max(1, Math.min(99, Math.round(rawFraction * 100)));
}

function makeNextStepFromNode(node: UnifiedLessonNode, stageLabel: string): SubjectNextStep {
  return {
    kind: node.kind,
    targetId: node.id,
    title: node.title,
    shortTitle: node.shortTitle,
    stageLabel,
    missingParts: node.missingParts,
    firstMissingPart: node.missingParts[0]?.key ?? 'theory',
    actionLabel: 'Học tiếp bài này ngay',
  };
}

export interface ComputeGoalOptions {
  completedCurriculumIds?: string[];
  lessonProgressMap?: LessonMilestoneMap;
  importedLessons?: CustomImportedLesson[];
  cppSolvedIds?: string[];
}

export function computeSubjectGoalSnapshot(
  subject: SubjectItem,
  options?: ComputeGoalOptions
): SubjectGoalSnapshot {
  const completedCurriculumIds = options?.completedCurriculumIds ?? loadCompletedCurriculumIds();
  const completedSet = new Set(completedCurriculumIds);
  const progressMap = options?.lessonProgressMap ?? readLessonMilestoneMap();
  const allImported = options?.importedLessons ?? loadCustomLessons();
  const subjImported = allImported.filter((l) => l.subjectId === subject.id);
  const cppSnap = options?.cppSolvedIds
    ? { solvedIds: options.cppSolvedIds, aiProblems: [] as CppArenaProblem[] }
    : readCppArenaSolvedSnapshot();
  const cppSolvedSet = new Set(cppSnap.solvedIds);

  const codeUpper = (subject.code || '').trim().toUpperCase();
  const trackId = subject.curriculumTrackId;
  const isToeic = trackId === 'toeic' || codeUpper === 'ENG101';
  const isCpp = trackId === 'cpp' || codeUpper === 'CS101';
  const isWeb = trackId === 'web' || codeUpper === 'WEB202';
  const isSelf = trackId === 'self' || codeUpper === 'SELF01';
  const isMathSubject =
    codeUpper === 'MATH101' ||
    codeUpper === 'MATH201' ||
    trackId === 'calculus' ||
    trackId === 'discrete';

  const trackLessons = trackId
    ? CURRICULUM_LESSONS.filter((l) => l.trackId === trackId)
    : [];
  const curriculumNodes = buildCurriculumNodes(trackLessons, completedSet, progressMap);
  const importedNodes = buildImportedNodes(subjImported, progressMap);
  const customNodes = buildCustomNodes(subject.customLessons || [], progressMap);
  const allLessonNodes = [...curriculumNodes, ...importedNodes, ...customNodes];

  const completedLessonsCount = allLessonNodes.filter((n) => n.completed).length;
  const totalLessonsCount = allLessonNodes.length;

  // --------------------------------------------------------------------------
  // 1. ENG101 — TOEIC 0 -> 450 -> 650 -> 750 -> 800+
  // --------------------------------------------------------------------------
  if (isToeic) {
    const stageDefs = [
      { id: 'toeic-ch0', order: 0, label: 'Khởi động 0 → 250', shortLabel: 'Nền 250', markerLabel: '250' },
      { id: 'toeic-ch1', order: 1, label: 'Xây nền → 450', shortLabel: 'Nền 450', markerLabel: '450' },
      { id: 'toeic-ch2', order: 2, label: 'Tăng tốc → 650', shortLabel: 'Mốc 650', markerLabel: '650' },
      { id: 'toeic-ch3', order: 3, label: 'Bứt phá → 750', shortLabel: 'Mốc 750', markerLabel: '750' },
      { id: 'toeic-ch4', order: 4, label: 'Về đích → 800+', shortLabel: 'Đích 800+', markerLabel: '800+' },
    ];

    let totalFractionSum = 0;
    let totalNodeCount = 0;
    let anyRealActivity = false;

    const stages: SubjectGoalStage[] = stageDefs.map((def) => {
      const nodes = curriculumNodes.filter((n) => n.chapterId === def.id);
      const done = nodes.filter((n) => n.completed).length;
      const fracSum = nodes.reduce((s, n) => s + n.fraction, 0);
      const ratio = nodes.length > 0 ? fracSum / nodes.length : 0;
      const hasPartial = fracSum > 0;
      if (hasPartial || done > 0) anyRealActivity = true;

      totalFractionSum += fracSum;
      totalNodeCount += nodes.length;

      const pct = roundProgressPercent(ratio, hasPartial || done > 0);
      return {
        id: def.id,
        order: def.order,
        label: def.label,
        shortLabel: def.shortLabel,
        markerLabel: def.markerLabel,
        doneUnits: done,
        totalUnits: nodes.length,
        lessonsDone: done,
        lessonsTotal: nodes.length,
        percent: pct,
        status: toStageStatus(pct, done, nodes.length, hasPartial),
      };
    });

    // Include any imported/custom lessons appended to ENG101
    const extraNodes = [...importedNodes, ...customNodes];
    if (extraNodes.length > 0) {
      const done = extraNodes.filter((n) => n.completed).length;
      const fracSum = extraNodes.reduce((s, n) => s + n.fraction, 0);
      const ratio = fracSum / extraNodes.length;
      if (fracSum > 0 || done > 0) anyRealActivity = true;
      totalFractionSum += fracSum;
      totalNodeCount += extraNodes.length;
      const pct = roundProgressPercent(ratio, fracSum > 0 || done > 0);
      stages.push({
        id: 'toeic-extra',
        order: 5,
        label: 'Tài liệu bổ sung',
        shortLabel: 'Bổ sung',
        markerLabel: 'Bonus',
        doneUnits: done,
        totalUnits: extraNodes.length,
        lessonsDone: done,
        lessonsTotal: extraNodes.length,
        percent: pct,
        status: toStageStatus(pct, done, extraNodes.length, fracSum > 0),
      });
    }

    const overallRatio = totalNodeCount > 0 ? totalFractionSum / totalNodeCount : 0;
    const overallPercent = roundProgressPercent(overallRatio, anyRealActivity);

    const firstUnfinished = allLessonNodes.find((n) => !n.completed) || null;
    const nextStep = firstUnfinished
      ? makeNextStepFromNode(
          firstUnfinished,
          stages.find((s) => s.id === firstUnfinished.chapterId)?.label || firstUnfinished.chapterLabel
        )
      : null;

    const completedStagesCount = stages.filter((s) => s.status === 'completed').length;

    return {
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      goalTitle: 'Chinh phục 800+ TOEIC từ mất gốc',
      shortGoalLabel: 'Đích: 800+ TOEIC',
      currentStatusLabel:
        completedLessonsCount === 0 && !anyRealActivity
          ? 'Chưa bắt đầu · Đích 800+ TOEIC'
          : `Hoàn thành ${overallPercent}% (${completedLessonsCount}/${totalLessonsCount} bài)`,
      isAwaitingCurriculum: false,
      isMathSubject: false,
      isToeic: true,
      isCpp: false,
      overallPercent,
      completedLessonsCount,
      totalLessonsCount,
      cppSolvedCount: 0,
      cppTotalCount: 0,
      toeicScore: null,
      toeicScoreLabel: null,
      markers: ['0', '250', '450', '650', '750', '800+ TOEIC'],
      stages,
      completedStagesCount,
      nextStep,
      summaryLine: `${completedLessonsCount}/${totalLessonsCount} bài · Mốc 0 → 800+ TOEIC`,
    };
  }

  // --------------------------------------------------------------------------
  // 2. CS101 — C++ & Thuật toán: 50% Curriculum (10) + 50% C++ Arena AC (45)
  // --------------------------------------------------------------------------
  if (isCpp) {
    const coreArenaProblems = CPP_ARENA_PROBLEMS;
    const coreSolvedCount = coreArenaProblems.filter((p) => cppSolvedSet.has(p.id)).length;
    const coreTotalCount = coreArenaProblems.length; // 45

    const cppStageDefs: Array<{
      id: string;
      order: number;
      label: string;
      shortLabel: string;
      markerLabel: string;
      chapterIds: string[];
      arenaTopics: CppArenaTopicId[];
    }> = [
      {
        id: 'cpp-goal-0',
        order: 0,
        label: 'Chặng 0 · Đọc lỗi & Trace tay',
        shortLabel: 'Chặng 0',
        markerLabel: 'Khởi động',
        chapterIds: ['ch0'],
        arenaTopics: [],
      },
      {
        id: 'cpp-goal-1',
        order: 1,
        label: 'Nhập môn C++',
        shortLabel: 'Nhập môn',
        markerLabel: 'Nhập môn',
        chapterIds: ['ch1'],
        arenaTopics: ['basics'],
      },
      {
        id: 'cpp-goal-2',
        order: 2,
        label: 'Vòng lặp & Hàm',
        shortLabel: 'Vòng lặp/Hàm',
        markerLabel: 'Vòng lặp/Hàm',
        chapterIds: ['ch2', 'ch3'],
        arenaTopics: ['loops-func', 'math-bit-rec'],
      },
      {
        id: 'cpp-goal-3',
        order: 3,
        label: 'Mảng & Chuỗi',
        shortLabel: 'Mảng/Chuỗi',
        markerLabel: 'Mảng/Chuỗi',
        chapterIds: ['ch4'],
        arenaTopics: ['array-prefix', 'matrix-string-algo', 'two-pointers-window', 'strings-advanced'],
      },
      {
        id: 'cpp-goal-4',
        order: 4,
        label: 'STL, Hash & Quy hoạch động V2',
        shortLabel: 'STL & Đích V2',
        markerLabel: 'STL, Hash & DP',
        chapterIds: ['ch5', 'ch6'],
        arenaTopics: ['struct-stl', 'hash-unordered', 'backtrack-memo', 'matrix-backtrack-dp'],
      },
    ];

    const stages: SubjectGoalStage[] = cppStageDefs.map((def) => {
      const stageLessons = curriculumNodes.filter((n) => def.chapterIds.includes(n.chapterId));
      const lessonsDone = stageLessons.filter((n) => n.completed).length;
      const lessonFracSum = stageLessons.reduce((s, n) => s + n.fraction, 0);
      const lessonRatio = stageLessons.length > 0 ? lessonFracSum / stageLessons.length : 0;

      const stageArena = coreArenaProblems.filter((p) => def.arenaTopics.includes(p.topic));
      const arenaSolved = stageArena.filter((p) => cppSolvedSet.has(p.id)).length;
      const arenaRatio = stageArena.length > 0 ? arenaSolved / stageArena.length : 0;

      const combinedRatio = lessonRatio * 0.5 + arenaRatio * 0.5;
      const hasAny = lessonFracSum > 0 || arenaSolved > 0;
      const pct = roundProgressPercent(combinedRatio, hasAny);

      const doneUnits = lessonsDone + arenaSolved;
      const totalUnits = stageLessons.length + stageArena.length;

      return {
        id: def.id,
        order: def.order,
        label: def.label,
        shortLabel: def.shortLabel,
        markerLabel: def.markerLabel,
        doneUnits,
        totalUnits,
        lessonsDone,
        lessonsTotal: stageLessons.length,
        cppSolved: arenaSolved,
        cppTotal: stageArena.length,
        percent: pct,
        status: toStageStatus(pct, doneUnits, totalUnits, hasAny),
      };
    });

    const allLessonFracSum = allLessonNodes.reduce((s, n) => s + n.fraction, 0);
    const overallLessonRatio = allLessonNodes.length > 0 ? allLessonFracSum / allLessonNodes.length : 0;
    const overallArenaRatio = coreTotalCount > 0 ? coreSolvedCount / coreTotalCount : 0;
    const overallCombinedRatio = overallLessonRatio * 0.5 + overallArenaRatio * 0.5;
    const hasAnyCppProgress = allLessonFracSum > 0 || coreSolvedCount > 0;
    const overallPercent = roundProgressPercent(overallCombinedRatio, hasAnyCppProgress);

    // Determine next step: first unfinished lesson; if all lessons of the earliest incomplete stage are done
    // (or all curriculum lessons are done), point straight to the next unsolved C++ Arena problem!
    let nextStep: SubjectNextStep | null = null;
    for (let i = 0; i < cppStageDefs.length; i++) {
      const def = cppStageDefs[i];
      const stageLessons = curriculumNodes.filter((n) => def.chapterIds.includes(n.chapterId));
      const unfinishedLesson = stageLessons.find((n) => !n.completed);
      if (unfinishedLesson) {
        nextStep = makeNextStepFromNode(unfinishedLesson, def.label);
        break;
      }
      const stageArena = coreArenaProblems.filter((p) => def.arenaTopics.includes(p.topic));
      const nextArenaProblem = stageArena.find((p) => !cppSolvedSet.has(p.id));
      if (nextArenaProblem) {
        nextStep = {
          kind: 'cpp_arena',
          targetId: nextArenaProblem.id,
          title: `Bài C++ #${nextArenaProblem.order ?? ''}: ${nextArenaProblem.title}`.trim(),
          shortTitle: makeShortLessonTitle(`C++: ${nextArenaProblem.title}`),
          stageLabel: def.label,
          missingParts: [{ key: 'practice', label: 'Code & chấm AC (GCC 17)' }],
          firstMissingPart: 'practice',
          cppTopicId: nextArenaProblem.topic,
          actionLabel: 'Giải bài C++ này ngay',
        };
        break;
      }
    }

    if (!nextStep) {
      const extraUnfinished = [...importedNodes, ...customNodes].find((n) => !n.completed);
      if (extraUnfinished) {
        nextStep = makeNextStepFromNode(extraUnfinished, extraUnfinished.chapterLabel);
      }
    }

    const completedStagesCount = stages.filter((s) => s.status === 'completed').length;
    const activeStage = stages.find((s) => s.status === 'in_progress') || stages.find((s) => s.status === 'upcoming');

    return {
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      goalTitle: 'Thành thạo C++ & Thuật toán (10 bài + 45 AC)',
      shortGoalLabel: 'Đích: Thành thạo C++',
      currentStatusLabel: hasAnyCppProgress
        ? `${completedLessonsCount}/${totalLessonsCount} bài · ${coreSolvedCount}/${coreTotalCount} C++ AC`
        : 'Chưa bắt đầu · 0/10 bài · 0/45 AC',
      isAwaitingCurriculum: false,
      isMathSubject: false,
      isToeic: false,
      isCpp: true,
      overallPercent,
      completedLessonsCount,
      totalLessonsCount,
      cppSolvedCount: coreSolvedCount,
      cppTotalCount: coreTotalCount,
      toeicScore: null,
      toeicScoreLabel: null,
      markers: ['Bắt đầu', 'Nhập môn', 'Vòng lặp/Hàm', 'Mảng/Chuỗi', 'STL & C++'],
      stages,
      completedStagesCount,
      nextStep,
      summaryLine: `${completedLessonsCount}/${totalLessonsCount} bài · ${coreSolvedCount}/${coreTotalCount} AC${
        activeStage && hasAnyCppProgress ? ` · ${activeStage.shortLabel}` : ''
      }`,
    };
  }

  // --------------------------------------------------------------------------
  // 3. WEB202 — 4 stages (HTML/CSS -> JS/DOM -> React/TS -> Fullstack Production)
  // --------------------------------------------------------------------------
  if (isWeb) {
    const stageDefs = [
      { id: 'web-ch1', order: 1, label: 'HTML5 & CSS3', shortLabel: 'HTML/CSS', markerLabel: 'HTML/CSS' },
      { id: 'web-ch2', order: 2, label: 'JavaScript & DOM', shortLabel: 'JS/DOM', markerLabel: 'JS/DOM' },
      { id: 'web-ch3', order: 3, label: 'React & TypeScript', shortLabel: 'React/TS', markerLabel: 'React/TS' },
      { id: 'web-ch4', order: 4, label: 'Fullstack Production', shortLabel: 'Fullstack', markerLabel: 'Fullstack' },
    ];

    let fracSumAll = 0;
    let totalAll = 0;
    let hasAny = false;

    const stages: SubjectGoalStage[] = stageDefs.map((def) => {
      const nodes = curriculumNodes.filter((n) => n.chapterId === def.id);
      const done = nodes.filter((n) => n.completed).length;
      const frac = nodes.reduce((s, n) => s + n.fraction, 0);
      const ratio = nodes.length > 0 ? frac / nodes.length : 0;
      if (frac > 0 || done > 0) hasAny = true;
      fracSumAll += frac;
      totalAll += nodes.length;
      const pct = roundProgressPercent(ratio, frac > 0 || done > 0);
      return {
        id: def.id,
        order: def.order,
        label: def.label,
        shortLabel: def.shortLabel,
        markerLabel: def.markerLabel,
        doneUnits: done,
        totalUnits: nodes.length,
        lessonsDone: done,
        lessonsTotal: nodes.length,
        percent: pct,
        status: toStageStatus(pct, done, nodes.length, frac > 0),
      };
    });

    const extraNodes = [...importedNodes, ...customNodes];
    if (extraNodes.length > 0) {
      const done = extraNodes.filter((n) => n.completed).length;
      const frac = extraNodes.reduce((s, n) => s + n.fraction, 0);
      if (frac > 0 || done > 0) hasAny = true;
      fracSumAll += frac;
      totalAll += extraNodes.length;
      const pct = roundProgressPercent(frac / extraNodes.length, frac > 0 || done > 0);
      stages.push({
        id: 'web-extra',
        order: 5,
        label: 'Tài liệu bổ sung',
        shortLabel: 'Bổ sung',
        markerLabel: 'Mở rộng',
        doneUnits: done,
        totalUnits: extraNodes.length,
        lessonsDone: done,
        lessonsTotal: extraNodes.length,
        percent: pct,
        status: toStageStatus(pct, done, extraNodes.length, frac > 0),
      });
    }

    const overallPercent = roundProgressPercent(totalAll > 0 ? fracSumAll / totalAll : 0, hasAny);
    const firstUnfinished = allLessonNodes.find((n) => !n.completed) || null;
    const nextStep = firstUnfinished
      ? makeNextStepFromNode(
          firstUnfinished,
          stages.find((s) => s.id === firstUnfinished.chapterId)?.label || firstUnfinished.chapterLabel
        )
      : null;

    return {
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      goalTitle: 'Làm chủ Web Fullstack Production',
      shortGoalLabel: 'Đích: Web Fullstack',
      currentStatusLabel: hasAny
        ? `${completedLessonsCount}/${totalLessonsCount} bài · ${overallPercent}% hành trình`
        : 'Chưa bắt đầu · 0/8 bài',
      isAwaitingCurriculum: false,
      isMathSubject: false,
      isToeic: false,
      isCpp: false,
      overallPercent,
      completedLessonsCount,
      totalLessonsCount,
      cppSolvedCount: 0,
      cppTotalCount: 0,
      toeicScore: null,
      toeicScoreLabel: null,
      markers: ['Bắt đầu', 'HTML/CSS', 'JS/DOM', 'React/TS', 'Fullstack'],
      stages,
      completedStagesCount: stages.filter((s) => s.status === 'completed').length,
      nextStep,
      summaryLine: `${completedLessonsCount}/${totalLessonsCount} bài · ${overallPercent}%`,
    };
  }

  // --------------------------------------------------------------------------
  // 4. SELF01 — 3 stages (Nền tảng Ghi nhớ -> Hệ thống Kiến thức -> Làm chủ Deep Work)
  // --------------------------------------------------------------------------
  if (isSelf) {
    const stageDefs = [
      { id: 'self-ch1', order: 1, label: 'Nền tảng Ghi nhớ', shortLabel: 'Ghi nhớ', markerLabel: 'Ghi nhớ' },
      { id: 'self-ch2', order: 2, label: 'Hệ thống Kiến thức', shortLabel: 'Hệ thống', markerLabel: 'Hệ thống' },
      { id: 'self-ch3', order: 3, label: 'Làm chủ Deep Work', shortLabel: 'Deep Work', markerLabel: 'Deep Work' },
    ];

    let fracSumAll = 0;
    let totalAll = 0;
    let hasAny = false;

    const stages: SubjectGoalStage[] = stageDefs.map((def) => {
      const nodes = curriculumNodes.filter((n) => n.chapterId === def.id);
      const done = nodes.filter((n) => n.completed).length;
      const frac = nodes.reduce((s, n) => s + n.fraction, 0);
      const ratio = nodes.length > 0 ? frac / nodes.length : 0;
      if (frac > 0 || done > 0) hasAny = true;
      fracSumAll += frac;
      totalAll += nodes.length;
      const pct = roundProgressPercent(ratio, frac > 0 || done > 0);
      return {
        id: def.id,
        order: def.order,
        label: def.label,
        shortLabel: def.shortLabel,
        markerLabel: def.markerLabel,
        doneUnits: done,
        totalUnits: nodes.length,
        lessonsDone: done,
        lessonsTotal: nodes.length,
        percent: pct,
        status: toStageStatus(pct, done, nodes.length, frac > 0),
      };
    });

    const extraNodes = [...importedNodes, ...customNodes];
    if (extraNodes.length > 0) {
      const done = extraNodes.filter((n) => n.completed).length;
      const frac = extraNodes.reduce((s, n) => s + n.fraction, 0);
      if (frac > 0 || done > 0) hasAny = true;
      fracSumAll += frac;
      totalAll += extraNodes.length;
      const pct = roundProgressPercent(frac / extraNodes.length, frac > 0 || done > 0);
      stages.push({
        id: 'self-extra',
        order: 4,
        label: 'Sách & Tài liệu riêng',
        shortLabel: 'Tài liệu riêng',
        markerLabel: 'Mở rộng',
        doneUnits: done,
        totalUnits: extraNodes.length,
        lessonsDone: done,
        lessonsTotal: extraNodes.length,
        percent: pct,
        status: toStageStatus(pct, done, extraNodes.length, frac > 0),
      });
    }

    const overallPercent = roundProgressPercent(totalAll > 0 ? fracSumAll / totalAll : 0, hasAny);
    const firstUnfinished = allLessonNodes.find((n) => !n.completed) || null;
    const nextStep = firstUnfinished
      ? makeNextStepFromNode(
          firstUnfinished,
          stages.find((s) => s.id === firstUnfinished.chapterId)?.label || firstUnfinished.chapterLabel
        )
      : null;

    return {
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      goalTitle: 'Làm chủ Phương pháp Học sâu & Deep Work',
      shortGoalLabel: 'Đích: Làm chủ Học sâu',
      currentStatusLabel: hasAny
        ? `${completedLessonsCount}/${totalLessonsCount} bài · ${overallPercent}% hành trình`
        : `Chưa bắt đầu · 0/${totalLessonsCount} bài`,
      isAwaitingCurriculum: false,
      isMathSubject: false,
      isToeic: false,
      isCpp: false,
      overallPercent,
      completedLessonsCount,
      totalLessonsCount,
      cppSolvedCount: 0,
      cppTotalCount: 0,
      toeicScore: null,
      toeicScoreLabel: null,
      markers: ['Bắt đầu', 'Ghi nhớ', 'Hệ thống', 'Deep Work'],
      stages,
      completedStagesCount: stages.filter((s) => s.status === 'completed').length,
      nextStep,
      summaryLine: `${completedLessonsCount}/${totalLessonsCount} bài · ${overallPercent}%`,
    };
  }

  // --------------------------------------------------------------------------
  // 5. MATH101, MATH201 & Custom Subjects — Dynamic stages from imported/custom lessons
  // --------------------------------------------------------------------------
  const cleanTarget = subject.targetGrade?.trim() || 'Hoàn thành môn';
  const defaultGoalTitle = isMathSubject
    ? `Chinh phục ${subject.name} (${cleanTarget})`
    : `Hoàn thành mục tiêu ${subject.name} (${cleanTarget})`;

  if (allLessonNodes.length === 0) {
    return {
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      goalTitle: defaultGoalTitle,
      shortGoalLabel: `Đích: ${cleanTarget}`,
      currentStatusLabel: 'Chờ cập nhật giáo trình',
      isAwaitingCurriculum: true,
      isMathSubject,
      isToeic: false,
      isCpp: false,
      overallPercent: 0,
      completedLessonsCount: 0,
      totalLessonsCount: 0,
      cppSolvedCount: 0,
      cppTotalCount: 0,
      toeicScore: null,
      toeicScoreLabel: null,
      markers: [],
      stages: [],
      completedStagesCount: 0,
      nextStep: null,
      summaryLine: 'Chờ cập nhật',
    };
  }

  // Exclude self-study lessons from official progress denominator (RR02!)
  const requiredNodes = allLessonNodes.filter((n) => !n.isSelfStudy);
  const selfStudyNodes = allLessonNodes.filter((n) => n.isSelfStudy);
  const progressNodes = isMathSubject && trackId === 'discrete' ? requiredNodes : allLessonNodes;
  const selfStudyDoneCount = selfStudyNodes.filter((n) => n.completed).length;
  const completedLessonsCountCalc = progressNodes.filter((n) => n.completed).length;
  const totalLessonsCountCalc = progressNodes.length;

  // Group dynamic lessons by chapterLabel
  const chapterMap = new Map<string, { id: string; label: string; nodes: UnifiedLessonNode[] }>();
  for (const node of progressNodes) {
    const key = node.chapterLabel || 'Chương chung';
    const existing = chapterMap.get(key);
    if (existing) {
      existing.nodes.push(node);
    } else {
      chapterMap.set(key, { id: node.chapterId, label: key, nodes: [node] });
    }
  }

  const chapterGroups = Array.from(chapterMap.values());
  let fracSumAll = 0;
  let hasAny = false;

  const stages: SubjectGoalStage[] = chapterGroups.map((grp, idx) => {
    const done = grp.nodes.filter((n) => n.completed).length;
    const frac = grp.nodes.reduce((s, n) => s + n.fraction, 0);
    const ratio = grp.nodes.length > 0 ? frac / grp.nodes.length : 0;
    if (frac > 0 || done > 0) hasAny = true;
    fracSumAll += frac;
    const pct = roundProgressPercent(ratio, frac > 0 || done > 0);
    const shortLbl = grp.label.length > 22 ? `${grp.label.slice(0, 20).trimEnd()}…` : grp.label;
    return {
      id: `${grp.id}-${idx}`,
      order: idx + 1,
      label: grp.label,
      shortLabel: shortLbl,
      markerLabel: `Ch.${idx + 1}`,
      doneUnits: done,
      totalUnits: grp.nodes.length,
      lessonsDone: done,
      lessonsTotal: grp.nodes.length,
      percent: pct,
      status: toStageStatus(pct, done, grp.nodes.length, frac > 0),
    };
  });

  const overallPercent = roundProgressPercent(
    progressNodes.length > 0 ? fracSumAll / progressNodes.length : 0,
    hasAny
  );
  const firstUnfinished = progressNodes.find((n) => !n.completed) || null;
  const nextStep = firstUnfinished
    ? makeNextStepFromNode(firstUnfinished, firstUnfinished.chapterLabel)
    : null;

  const markers = ['Bắt đầu', ...stages.slice(0, 4).map((s) => s.markerLabel)];
  if (stages.length > 4) {
    markers[markers.length - 1] = `Đích (${stages.length} ch.)`;
  }

  const selfStudySuffix =
    selfStudyNodes.length > 0 ? ` · Tự học: ${selfStudyDoneCount}/${selfStudyNodes.length}` : '';

  return {
    subjectId: subject.id,
    subjectCode: subject.code,
    subjectName: subject.name,
    goalTitle: defaultGoalTitle,
    shortGoalLabel: `Đích: ${cleanTarget}`,
    currentStatusLabel: hasAny
      ? `${completedLessonsCountCalc}/${totalLessonsCountCalc} bài chính khóa · ${overallPercent}%${selfStudySuffix}`
      : `Đã nạp ${totalLessonsCountCalc} bài chính khóa · 0%${selfStudySuffix}`,
    isAwaitingCurriculum: false,
    isMathSubject,
    isToeic: false,
    isCpp: false,
    overallPercent,
    completedLessonsCount: completedLessonsCountCalc,
    totalLessonsCount: totalLessonsCountCalc,
    cppSolvedCount: 0,
    cppTotalCount: 0,
    toeicScore: null,
    toeicScoreLabel: null,
    markers,
    stages,
    completedStagesCount: stages.filter((s) => s.status === 'completed').length,
    nextStep,
    summaryLine: `${completedLessonsCountCalc}/${totalLessonsCountCalc} bài · ${overallPercent}%${selfStudySuffix}`,
  };
}

export function computeSemesterGoalSummary(snapshots: SubjectGoalSnapshot[]): SemesterGoalSummary {
  const active = snapshots.filter((s) => !s.isAwaitingCurriculum);
  const awaiting = snapshots.filter((s) => s.isAwaitingCurriculum);

  const avgPercent =
    active.length > 0
      ? Math.round(active.reduce((sum, s) => sum + s.overallPercent, 0) / active.length)
      : 0;

  const cppSnap = snapshots.find((s) => s.isCpp);

  return {
    activeSubjectsCount: active.length,
    awaitingSubjectsCount: awaiting.length,
    awaitingSubjectCodes: awaiting.map((s) => s.subjectCode),
    averagePercent: avgPercent,
    completedLessonsTotal: active.reduce((sum, s) => sum + s.completedLessonsCount, 0),
    totalLessonsTotal: active.reduce((sum, s) => sum + s.totalLessonsCount, 0),
    cppSolved: cppSnap?.cppSolvedCount ?? 0,
    cppTotal: cppSnap?.cppTotalCount ?? 0,
    completedStagesTotal: active.reduce((sum, s) => sum + s.completedStagesCount, 0),
    totalStagesTotal: active.reduce((sum, s) => sum + s.stages.length, 0),
  };
}

export function subscribeGoalProgressEvents(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(LESSON_PROGRESS_UPDATED_EVENT, listener);
  window.addEventListener(ACTIVITY_UPDATED_EVENT_NAME, listener);
  window.addEventListener(CUSTOM_LESSONS_UPDATED_EVENT, listener);
  window.addEventListener('scholaros:cpp-arena-updated', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(LESSON_PROGRESS_UPDATED_EVENT, listener);
    window.removeEventListener(ACTIVITY_UPDATED_EVENT_NAME, listener);
    window.removeEventListener(CUSTOM_LESSONS_UPDATED_EVENT, listener);
    window.removeEventListener('scholaros:cpp-arena-updated', listener);
    window.removeEventListener('storage', listener);
  };
}

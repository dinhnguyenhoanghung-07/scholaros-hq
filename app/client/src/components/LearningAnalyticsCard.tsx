import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  MistakeItem,
  Quiz,
  StudySession,
  SubjectItem,
  VoicePracticeSession,
} from '../types';
import {
  CPP_ARENA_PROBLEMS,
  CPP_ARENA_TOPICS,
  CppArenaProblem,
  CppArenaTopicId,
} from '../data/cppPracticeArenaData';
import { ACTIVITY_UPDATED_EVENT, CPP_ARENA_UPDATED_EVENT } from './CppPracticeArena';
import {
  filterDecksForSubject,
  filterMistakesForSubject,
  filterQuizzesForSubject,
  getSubjectLessonProgress,
  loadCompletedCurriculumDates,
} from '../utils/subjectsStorage';
import {
  CUSTOM_LESSONS_UPDATED_EVENT,
  CustomImportedLesson,
  loadCustomLessons,
} from '../utils/customStudyPackStorage';
import { loadExams } from '../utils/plannerToolsStorage';
import { addDaysToDateStr, getTodayDateStr, isCardDue } from '../utils/sm2';
import {
  LESSON_PROGRESS_UPDATED_EVENT,
  LessonMilestoneMap,
  computeSemesterGoalSummary,
  computeSubjectGoalSnapshot,
  readLessonMilestoneMap,
} from '../utils/subjectGoalProgress';

export interface LearningAnalyticsCardProps {
  sessions: StudySession[];
  subjects: SubjectItem[];
  completedLessonIds: string[];
  decks: FlashcardDeck[];
  cards: Flashcard[];
  quizzes: Quiz[];
  mistakes: MistakeItem[];
  userName?: string;
  onJumpToMistakes?: () => void;
  onJumpToQuiz?: (quizId?: string) => void;
  onJumpToDeck?: (deckId?: string) => void;
  onJumpToSubject?: (
    subjectId: string,
    subTab?: 'lessons' | 'cpp_arena',
    options?: { cppTopicId?: CppArenaTopicId; cppProblemId?: string }
  ) => void;
}

interface CppArenaSnapshot {
  solvedIds: string[];
  solvedDates: Record<string, string>;
  aiProblems: CppArenaProblem[];
  contestDates: string[];
}

interface DayActivityDetail {
  date: string;
  focusMinutes: number;
  focusSessions: number;
  cppSolved: number;
  cppContests: number;
  voiceTurns: number;
  lessonsDone: number;
  quizAttempts: number;
  cardsReviewed: number;
  hasActivity: boolean;
  level: 0 | 1 | 2 | 3 | 4;
  isFuture: boolean;
}

interface WeakSpotSuggestion {
  id: string;
  title: string;
  reason: string;
  badgeText: string;
  severity: number;
  tone: 'rose' | 'amber' | 'indigo';
  actionLabel: string;
  onAction: () => void;
}

const CPP_ARENA_LS_KEY = 'scholaros_cpp_arena_v1';
const VOICE_PRACTICE_LS_KEY = 'scholaros_voice_practice_v1';

const DAY_LABELS = ['T2', '', 'T4', '', 'T6', '', 'CN'];

function readCppArenaSnapshot(todayStr: string): CppArenaSnapshot {
  if (typeof window === 'undefined') {
    return { solvedIds: [], solvedDates: {}, aiProblems: [], contestDates: [] };
  }
  try {
    const raw = window.localStorage.getItem(CPP_ARENA_LS_KEY);
    if (!raw) return { solvedIds: [], solvedDates: {}, aiProblems: [], contestDates: [] };
    const parsed = JSON.parse(raw) as {
      solvedIds?: unknown;
      solvedDates?: unknown;
      aiProblems?: unknown;
      contestHistory?: unknown;
      drafts?: unknown;
      lastSelectedId?: unknown;
    } | null;
    if (!parsed || typeof parsed !== 'object') {
      return { solvedIds: [], solvedDates: {}, aiProblems: [], contestDates: [] };
    }
    const solvedIds = Array.isArray(parsed.solvedIds)
      ? Array.from(new Set(parsed.solvedIds.filter((x): x is string => typeof x === 'string')))
      : [];
    const solvedDates: Record<string, string> = {};
    if (parsed.solvedDates && typeof parsed.solvedDates === 'object') {
      for (const [k, v] of Object.entries(parsed.solvedDates as Record<string, unknown>)) {
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
          solvedDates[k] = v;
        }
      }
    }
    // Sync legacy solvedIds that lack a recorded date to todayStr cleanly
    let backfilled = false;
    for (const id of solvedIds) {
      if (!solvedDates[id]) {
        solvedDates[id] = todayStr;
        backfilled = true;
      }
    }
    if (backfilled) {
      try {
        window.localStorage.setItem(
          CPP_ARENA_LS_KEY,
          JSON.stringify({
            ...parsed,
            solvedIds,
            solvedDates,
          })
        );
      } catch {
        // ignore quota errors
      }
    }
    const aiProblems = Array.isArray(parsed.aiProblems)
      ? parsed.aiProblems.filter(
          (p): p is CppArenaProblem =>
            Boolean(p && typeof p === 'object' && typeof (p as CppArenaProblem).id === 'string')
        )
      : [];
    const contestDates = Array.isArray(parsed.contestHistory)
      ? parsed.contestHistory
          .map((rec) => {
            if (!rec || typeof rec !== 'object') return null;
            const r = rec as { dateStr?: unknown; finishedAt?: unknown };
            if (typeof r.dateStr === 'string') return r.dateStr;
            if (typeof r.finishedAt === 'string') return r.finishedAt;
            return null;
          })
          .filter((d): d is string => Boolean(d))
      : [];
    return { solvedIds, solvedDates, aiProblems, contestDates };
  } catch {
    return { solvedIds: [], solvedDates: {}, aiProblems: [], contestDates: [] };
  }
}

function readVoicePracticeSessions(): VoicePracticeSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VOICE_PRACTICE_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is VoicePracticeSession =>
        Boolean(s && typeof s === 'object' && typeof s.id === 'string' && Array.isArray(s.turns))
    );
  } catch {
    return [];
  }
}

function extractDateKey(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (trimmed.includes('T')) {
    const dt = new Date(trimmed);
    if (!Number.isNaN(dt.getTime())) {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  return match ? match[1] : null;
}

function daysBetweenDateStr(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  const fromDt = new Date(fy, (fm || 1) - 1, fd || 1);
  const toDt = new Date(ty, (tm || 1) - 1, td || 1);
  return Math.round((toDt.getTime() - fromDt.getTime()) / (24 * 60 * 60 * 1000));
}

function formatVietnameseFullDate(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return dateStr;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  const weekdays = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const wd = Number.isNaN(dt.getTime()) ? '' : `${weekdays[dt.getDay()]}, `;
  return `${wd}${m[3]}/${m[2]}/${m[1]}`;
}

function getMondayBasedDayOfWeek(dateStr: string): number {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (mo || 1) - 1, d || 1);
  return (dt.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
}

function getMonthNumber(dateStr: string): number {
  return Number(dateStr.slice(5, 7)) || 1;
}

function computeLongestStreak(activeDateSet: Set<string>): number {
  if (activeDateSet.size === 0) return 0;
  const sorted = Array.from(activeDateSet).sort();
  let longest = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const expectedNext = addDaysToDateStr(sorted[i - 1], 1);
    if (sorted[i] === expectedNext) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

function buildDayActivitySummaryText(cell: DayActivityDetail): string {
  if (!cell.hasActivity) return 'Chưa có hoạt động học tập';
  const parts: string[] = [];
  if (cell.focusMinutes > 0) {
    parts.push(`${cell.focusMinutes} phút Focus`);
  }
  if (cell.cppSolved > 0) {
    parts.push(`${cell.cppSolved} bài C++ AC`);
  }
  if (cell.cppContests > 0) {
    parts.push(`${cell.cppContests} kỳ Thi thử C++`);
  }
  if (cell.voiceTurns > 0) {
    parts.push(`${cell.voiceTurns} lượt Luyện nói & Vấn đáp`);
  }
  if (cell.lessonsDone > 0) {
    parts.push(`${cell.lessonsDone} bài học xong`);
  }
  if (cell.quizAttempts > 0) {
    parts.push(`${cell.quizAttempts} lượt Quiz`);
  }
  if (cell.cardsReviewed > 0) {
    parts.push(`${cell.cardsReviewed} thẻ SM-2`);
  }
  return parts.join(' · ');
}

export const LearningAnalyticsCard: React.FC<LearningAnalyticsCardProps> = ({
  sessions,
  subjects,
  completedLessonIds,
  decks,
  cards,
  quizzes,
  mistakes,
  userName,
  onJumpToMistakes,
  onJumpToQuiz,
  onJumpToDeck,
  onJumpToSubject,
}) => {
  const todayStr = getTodayDateStr();
  const displayUser = (userName || 'Anh').trim();
  const [selectedDay, setSelectedDay] = useState<DayActivityDetail | null>(null);
  const [masteryTab, setMasteryTab] = useState<'subjects' | 'cpp'>('subjects');

  const [cppArena, setCppArena] = useState<CppArenaSnapshot>(() => readCppArenaSnapshot(todayStr));
  const [voiceSessions, setVoiceSessions] = useState<VoicePracticeSession[]>(() =>
    readVoicePracticeSessions()
  );
  const [upcomingExams, setUpcomingExams] = useState<ExamCountdown[]>(() => loadExams());
  const [importedLessons, setImportedLessons] = useState<CustomImportedLesson[]>(() =>
    loadCustomLessons()
  );
  const [curriculumDoneDates, setCurriculumDoneDates] = useState<Record<string, string>>(() =>
    loadCompletedCurriculumDates()
  );
  const [lessonMilestoneMap, setLessonMilestoneMap] = useState<LessonMilestoneMap>(() =>
    readLessonMilestoneMap()
  );

  useEffect(() => {
    const syncExternalLocalStorage = () => {
      setCppArena(readCppArenaSnapshot(todayStr));
      setVoiceSessions(readVoicePracticeSessions());
      setUpcomingExams(loadExams());
      setImportedLessons(loadCustomLessons());
      setCurriculumDoneDates(loadCompletedCurriculumDates());
      setLessonMilestoneMap(readLessonMilestoneMap());
    };
    syncExternalLocalStorage();
    window.addEventListener('storage', syncExternalLocalStorage);
    window.addEventListener(CPP_ARENA_UPDATED_EVENT, syncExternalLocalStorage);
    window.addEventListener(ACTIVITY_UPDATED_EVENT, syncExternalLocalStorage);
    window.addEventListener(CUSTOM_LESSONS_UPDATED_EVENT, syncExternalLocalStorage);
    window.addEventListener(LESSON_PROGRESS_UPDATED_EVENT, syncExternalLocalStorage);
    return () => {
      window.removeEventListener('storage', syncExternalLocalStorage);
      window.removeEventListener(CPP_ARENA_UPDATED_EVENT, syncExternalLocalStorage);
      window.removeEventListener(ACTIVITY_UPDATED_EVENT, syncExternalLocalStorage);
      window.removeEventListener(CUSTOM_LESSONS_UPDATED_EVENT, syncExternalLocalStorage);
      window.removeEventListener(LESSON_PROGRESS_UPDATED_EVENT, syncExternalLocalStorage);
    };
  }, [completedLessonIds, todayStr]);

  const subjectGoalSnapshots = useMemo(
    () =>
      subjects.map((subj) =>
        computeSubjectGoalSnapshot(subj, {
          completedCurriculumIds: completedLessonIds,
          lessonProgressMap: lessonMilestoneMap,
          importedLessons,
          cppSolvedIds: cppArena.solvedIds,
        })
      ),
    [subjects, completedLessonIds, lessonMilestoneMap, importedLessons, cppArena.solvedIds]
  );

  const semesterGoalSummary = useMemo(
    () => computeSemesterGoalSummary(subjectGoalSnapshots),
    [subjectGoalSnapshots]
  );

  // 1) Aggregate 100% real learning signals by date (YYYY-MM-DD)
  const heatmapData = useMemo(() => {
    const dayMap = new Map<
      string,
      {
        focusMinutes: number;
        focusSessions: number;
        cppSolved: number;
        cppContests: number;
        voiceTurns: number;
        lessonsDone: number;
        quizAttempts: number;
        cardsReviewed: number;
      }
    >();

    const ensureDay = (dateKey: string) => {
      let bucket = dayMap.get(dateKey);
      if (!bucket) {
        bucket = {
          focusMinutes: 0,
          focusSessions: 0,
          cppSolved: 0,
          cppContests: 0,
          voiceTurns: 0,
          lessonsDone: 0,
          quizAttempts: 0,
          cardsReviewed: 0,
        };
        dayMap.set(dateKey, bucket);
      }
      return bucket;
    };

    // Focus sessions
    for (const s of sessions) {
      const dateKey = extractDateKey(s.date) || extractDateKey(s.createdAt);
      if (!dateKey || s.minutes <= 0) continue;
      const b = ensureDay(dateKey);
      b.focusMinutes += Math.round(s.minutes);
      b.focusSessions += 1;
    }

    // C++ AC solved dates (real recorded dates from scholaros_cpp_arena_v1)
    const solvedSet = new Set(cppArena.solvedIds);
    for (const probId of solvedSet) {
      const dateKey = extractDateKey(cppArena.solvedDates[probId]);
      if (!dateKey) continue;
      ensureDay(dateKey).cppSolved += 1;
    }

    // C++ Mock Contest completed dates (real recorded dates from scholaros_cpp_arena_v1)
    for (const rawContestDate of cppArena.contestDates) {
      const dateKey = extractDateKey(rawContestDate);
      if (!dateKey) continue;
      ensureDay(dateKey).cppContests += 1;
    }

    // Voice Practice & Oral Defense turns (scholaros_voice_practice_v1)
    for (const vs of voiceSessions) {
      for (const turn of vs.turns || []) {
        const dateKey =
          extractDateKey(turn.timestamp) ||
          extractDateKey(vs.updatedAt) ||
          extractDateKey(vs.createdAt);
        if (!dateKey) continue;
        ensureDay(dateKey).voiceTurns += 1;
      }
    }

    // Completed curriculum lessons (only real recorded dates)
    const doneLessonSet = new Set(completedLessonIds);
    for (const [lessonId, dateVal] of Object.entries(curriculumDoneDates)) {
      if (!doneLessonSet.has(lessonId)) continue;
      const dateKey = extractDateKey(dateVal);
      if (!dateKey) continue;
      ensureDay(dateKey).lessonsDone += 1;
    }

    // Completed imported PDF/Slide lessons (only real recorded completedAt dates)
    for (const imp of importedLessons) {
      if (!imp.completed) continue;
      const dateKey = extractDateKey(imp.completedAt);
      if (!dateKey) continue;
      ensureDay(dateKey).lessonsDone += 1;
    }

    // Quiz attempts
    for (const q of quizzes) {
      for (const att of q.attempts || []) {
        const dateKey = extractDateKey(att.completedAt);
        if (!dateKey) continue;
        ensureDay(dateKey).quizAttempts += 1;
      }
    }

    // SM-2 Flashcards reviewed
    for (const c of cards) {
      const dateKey = extractDateKey(c.lastReviewed);
      if (!dateKey) continue;
      ensureDay(dateKey).cardsReviewed += 1;
    }

    // Build 52-week GitHub grid (Mon -> Sun columns) ending in today's week
    const todayDow = getMondayBasedDayOfWeek(todayStr);
    const startDate = addDaysToDateStr(todayStr, -(51 * 7 + todayDow));

    const columns: DayActivityDetail[][] = [];
    const monthLabels: Array<{ weekIndex: number; label: string }> = [];
    const activeDatesInYear = new Set<string>();
    let totalFocusMinutes = 0;

    let lastLabeledMonth = -1;
    let lastLabeledWeek = -4;

    for (let w = 0; w < 52; w++) {
      const col: DayActivityDetail[] = [];
      let monthMarkerForWeek: number | null = null;

      for (let d = 0; d < 7; d++) {
        const date = addDaysToDateStr(startDate, w * 7 + d);
        const isFuture = date > todayStr;
        const bucket = !isFuture ? dayMap.get(date) : undefined;

        const focusMinutes = bucket?.focusMinutes || 0;
        const focusSessions = bucket?.focusSessions || 0;
        const cppSolved = bucket?.cppSolved || 0;
        const cppContests = bucket?.cppContests || 0;
        const voiceTurns = bucket?.voiceTurns || 0;
        const lessonsDone = bucket?.lessonsDone || 0;
        const quizAttempts = bucket?.quizAttempts || 0;
        const cardsReviewed = bucket?.cardsReviewed || 0;

        const hasActivity =
          !isFuture &&
          (focusMinutes > 0 ||
            cppSolved > 0 ||
            cppContests > 0 ||
            voiceTurns > 0 ||
            lessonsDone > 0 ||
            quizAttempts > 0 ||
            cardsReviewed > 0);

        let level: 0 | 1 | 2 | 3 | 4 = 0;
        if (hasActivity) {
          activeDatesInYear.add(date);
          totalFocusMinutes += focusMinutes;
          const intensity =
            focusMinutes +
            cppSolved * 22 +
            cppContests * 35 +
            voiceTurns * 14 +
            lessonsDone * 16 +
            quizAttempts * 15 +
            Math.min(35, cardsReviewed * 2);
          if (intensity >= 100) level = 4;
          else if (intensity >= 55) level = 3;
          else if (intensity >= 25) level = 2;
          else level = 1;
        }

        if (d === 0 && !isFuture) {
          const mNum = getMonthNumber(date);
          if (mNum !== lastLabeledMonth) {
            monthMarkerForWeek = mNum;
          }
        }

        col.push({
          date,
          focusMinutes,
          focusSessions,
          cppSolved,
          cppContests,
          voiceTurns,
          lessonsDone,
          quizAttempts,
          cardsReviewed,
          hasActivity,
          level,
          isFuture,
        });
      }

      if (monthMarkerForWeek !== null && w - lastLabeledWeek >= 3) {
        monthLabels.push({ weekIndex: w, label: `Th${monthMarkerForWeek}` });
        lastLabeledMonth = monthMarkerForWeek;
        lastLabeledWeek = w;
      }

      columns.push(col);
    }

    // All real active dates (for longest streak)
    const allActiveDates = new Set<string>();
    for (const [dateKey, b] of dayMap.entries()) {
      if (
        dateKey <= todayStr &&
        (b.focusMinutes > 0 ||
          b.cppSolved > 0 ||
          b.cppContests > 0 ||
          b.voiceTurns > 0 ||
          b.lessonsDone > 0 ||
          b.quizAttempts > 0 ||
          b.cardsReviewed > 0)
      ) {
        allActiveDates.add(dateKey);
      }
    }

    return {
      columns,
      monthLabels,
      totalActiveDays: activeDatesInYear.size,
      longestStreak: computeLongestStreak(allActiveDates),
      totalFocusMinutes,
    };
  }, [
    sessions,
    cppArena,
    voiceSessions,
    completedLessonIds,
    curriculumDoneDates,
    importedLessons,
    quizzes,
    cards,
    todayStr,
  ]);

  // 2) C++ 9-stage mastery breakdown (100% real from scholaros_cpp_arena_v1)
  const cppStageStats = useMemo(() => {
    const solvedSet = new Set(cppArena.solvedIds);
    const allProblems = [...CPP_ARENA_PROBLEMS, ...cppArena.aiProblems];
    const stages = CPP_ARENA_TOPICS.map((topic) => {
      const topicProblems = allProblems.filter((p) => p.topic === topic.id);
      const solvedCount = topicProblems.filter((p) => solvedSet.has(p.id)).length;
      const totalCount = topicProblems.length;
      const percent = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;
      return {
        ...topic,
        solved: solvedCount,
        total: totalCount,
        percent,
      };
    });
    const totalProblems = allProblems.length;
    const totalSolved = allProblems.filter((p) => solvedSet.has(p.id)).length;
    return { stages, totalSolved, totalProblems };
  }, [cppArena]);

  const cppSubject = useMemo(
    () =>
      subjects.find(
        (s) => s.curriculumTrackId === 'cpp' || s.code.trim().toUpperCase() === 'CS101'
      ) || subjects[0],
    [subjects]
  );

  // 3) Subject-level mastery & real weak-spot signals
  const subjectStats = useMemo(() => {
    return subjects.map((subj) => {
      const baseProg = getSubjectLessonProgress(subj, completedLessonIds);
      const subjImported = importedLessons.filter((l) => l.subjectId === subj.id);
      const impDone = subjImported.filter((l) => l.completed).length;
      const lessonsDone = baseProg.done + impDone;
      const lessonsTotal = baseProg.total + subjImported.length;
      const lessonPct = lessonsTotal > 0 ? Math.round((lessonsDone / lessonsTotal) * 100) : null;

      // Quiz stats
      const subjQuizzes = filterQuizzesForSubject(quizzes, subj, subjects);
      const allAttempts = subjQuizzes.flatMap((q) =>
        (q.attempts || [])
          .filter((a) => a.total > 0)
          .map((a) => ({
            quizId: q.id,
            quizTitle: q.title,
            pct: Math.round((a.score / a.total) * 100),
          }))
      );
      const quizAvgPct =
        allAttempts.length > 0
          ? Math.round(allAttempts.reduce((sum, a) => sum + a.pct, 0) / allAttempts.length)
          : null;
      const lowestQuizAttempt =
        allAttempts.length > 0
          ? allAttempts.reduce((min, cur) => (cur.pct < min.pct ? cur : min), allAttempts[0])
          : null;

      // Flashcards SM-2 stats
      const subjDecks = filterDecksForSubject(decks, subj, subjects);
      const deckIdSet = new Set(subjDecks.map((d) => d.id));
      const subjCards = cards.filter((c) => deckIdSet.has(c.deckId));
      const reviewedCards = subjCards.filter((c) => c.repetitions > 0 || Boolean(c.lastReviewed));
      const lapsedCards = subjCards.filter((c) => c.lapses > 0);
      const dueCards = subjCards.filter((c) => isCardDue(c, todayStr));
      const cardRetentionPct =
        reviewedCards.length > 0
          ? Math.round(
              (reviewedCards.filter((c) => c.lapses === 0 && c.repetitions > 0).length /
                reviewedCards.length) *
                100
            )
          : null;

      // Weakest deck for 1-click jump
      let priorityDeckId: string | undefined = subjDecks[0]?.id;
      let maxDeckWeakScore = -1;
      for (const dk of subjDecks) {
        const dkCards = subjCards.filter((c) => c.deckId === dk.id);
        const score =
          dkCards.filter((c) => c.lapses > 0).length * 3 +
          dkCards.filter((c) => isCardDue(c, todayStr)).length;
        if (score > maxDeckWeakScore) {
          maxDeckWeakScore = score;
          priorityDeckId = dk.id;
        }
      }

      // Mistakes stats
      const subjMistakes = filterMistakesForSubject(mistakes, subj, subjects);
      const unresolvedMistakes = subjMistakes.filter((m) => !m.resolved);
      const mistakeLapses = unresolvedMistakes.reduce((sum, m) => sum + Math.max(1, m.lapseCount), 0);

      // C++ bonus signal only for CS101 / cpp track
      const isCppTrack = subj.curriculumTrackId === 'cpp' || subj.code.toUpperCase() === 'CS101';
      const cppPct =
        isCppTrack && cppStageStats.totalSolved > 0 && cppStageStats.totalProblems > 0
          ? Math.round((cppStageStats.totalSolved / cppStageStats.totalProblems) * 100)
          : null;

      // Compute honest mastery % ONLY from available real progress signals
      const weightedParts: Array<{ value: number; weight: number }> = [];
      if (lessonPct !== null && lessonsDone > 0) {
        weightedParts.push({ value: lessonPct, weight: 0.35 });
      }
      if (quizAvgPct !== null) {
        weightedParts.push({ value: quizAvgPct, weight: 0.35 });
      }
      if (cardRetentionPct !== null) {
        weightedParts.push({ value: cardRetentionPct, weight: 0.2 });
      }
      if (cppPct !== null) {
        weightedParts.push({ value: cppPct, weight: 0.3 });
      }

      let masteryPct: number | null = null;
      if (weightedParts.length > 0) {
        const wSum = weightedParts.reduce((s, p) => s + p.weight, 0);
        const rawScore = weightedParts.reduce((s, p) => s + p.value * p.weight, 0) / wSum;
        const penalty = Math.min(30, unresolvedMistakes.length * 5);
        masteryPct = Math.max(0, Math.min(100, Math.round(rawScore - penalty)));
      } else if (unresolvedMistakes.length > 0) {
        masteryPct = 0;
      }

      return {
        subject: subj,
        lessonsDone,
        lessonsTotal,
        lessonPct,
        quizAvgPct,
        quizAttemptsCount: allAttempts.length,
        lowestQuizAttempt,
        totalCards: subjCards.length,
        reviewedCardsCount: reviewedCards.length,
        lapsedCardsCount: lapsedCards.length,
        dueCardsCount: dueCards.length,
        cardRetentionPct,
        priorityDeckId,
        unresolvedMistakesCount: unresolvedMistakes.length,
        mistakeLapses,
        masteryPct,
        isCppTrack,
      };
    });
  }, [
    subjects,
    completedLessonIds,
    importedLessons,
    quizzes,
    decks,
    cards,
    mistakes,
    todayStr,
    cppStageStats,
  ]);

  // 4) Top 3 weak topics to review with 1-click jump (100% real data: Mistakes -> Quiz/SM-2 -> C++ incomplete stages -> Upcoming exams with 0% progress)
  const topWeakSpots = useMemo<WeakSpotSuggestion[]>(() => {
    const candidates: WeakSpotSuggestion[] = [];
    const usedSubjectMistakeIds = new Set<string>();

    // A) Priority 1: Unresolved mistakes per subject
    for (const st of subjectStats) {
      if (st.unresolvedMistakesCount > 0) {
        usedSubjectMistakeIds.add(st.subject.id);
        candidates.push({
          id: `mistake-subj-${st.subject.id}`,
          title: `${st.subject.code} · ${st.subject.name}`,
          reason: `${st.unresolvedMistakesCount} lỗi sai chưa vá trong Sổ lỗi sai${
            st.mistakeLapses > st.unresolvedMistakesCount
              ? ` (${st.mistakeLapses} lần nhầm)`
              : ''
          }`,
          badgeText: `${st.unresolvedMistakesCount} lỗi chưa vá`,
          severity: 300 + st.unresolvedMistakesCount * 35 + st.mistakeLapses * 6,
          tone: 'rose',
          actionLabel: 'Vá lỗi ngay',
          onAction: () => {
            if (onJumpToMistakes) onJumpToMistakes();
            else onJumpToSubject?.(st.subject.id, 'lessons');
          },
        });
      }
    }

    // Fallback: unresolved mistakes that didn't map to any specific subject
    const allUnresolved = mistakes.filter((m) => !m.resolved);
    if (allUnresolved.length > 0 && usedSubjectMistakeIds.size === 0) {
      const topDomain = allUnresolved[0].domain;
      candidates.push({
        id: `mistake-general-${topDomain}`,
        title: `Sổ lỗi sai · ${DOMAIN_MAP[topDomain]?.shortLabel || 'Tổng hợp'}`,
        reason: `${allUnresolved.length} câu lỗi sai chưa đánh dấu đã hiểu`,
        badgeText: `${allUnresolved.length} lỗi chưa vá`,
        severity: 300 + allUnresolved.length * 35,
        tone: 'rose',
        actionLabel: 'Mở Sổ lỗi sai',
        onAction: () => onJumpToMistakes?.(),
      });
    }

    // B) Low-score quizzes (real attempts < 80%)
    for (const st of subjectStats) {
      if (st.quizAvgPct !== null && st.quizAvgPct < 80 && st.lowestQuizAttempt) {
        candidates.push({
          id: `quiz-weak-${st.subject.id}`,
          title: `Quiz ${st.subject.code}: ${st.lowestQuizAttempt.quizTitle}`,
          reason: `Điểm trung bình ${st.quizAvgPct}% qua ${st.quizAttemptsCount} lượt làm bài`,
          badgeText: `Quiz ${st.quizAvgPct}%`,
          severity: 200 + (100 - st.quizAvgPct) * 1.4,
          tone: 'amber',
          actionLabel: 'Luyện lại Quiz',
          onAction: () => onJumpToQuiz?.(st.lowestQuizAttempt?.quizId),
        });
      }
    }

    // C) Lapsed or overdue SM-2 flashcards
    for (const st of subjectStats) {
      if (st.lapsedCardsCount > 0 || st.dueCardsCount >= 3) {
        const reasonParts: string[] = [];
        if (st.lapsedCardsCount > 0) reasonParts.push(`${st.lapsedCardsCount} thẻ hay quên`);
        if (st.dueCardsCount > 0) reasonParts.push(`${st.dueCardsCount} thẻ đến hạn ôn SM-2`);
        candidates.push({
          id: `sm2-weak-${st.subject.id}`,
          title: `Thẻ nhớ SM-2 · ${st.subject.code}`,
          reason: reasonParts.join(' · '),
          badgeText:
            st.lapsedCardsCount > 0
              ? `${st.lapsedCardsCount} thẻ hay quên`
              : `${st.dueCardsCount} thẻ đến hạn`,
          severity: 180 + st.lapsedCardsCount * 22 + st.dueCardsCount * 4,
          tone: 'amber',
          actionLabel: 'Ôn thẻ ngay',
          onAction: () => onJumpToDeck?.(st.priorityDeckId),
        });
      }
    }

    // D) Priority 2: Unfinished C++ Arena stage (prefer stage currently in progress, else earliest 0%-AC stage)
    const unfinishedCppStages = cppStageStats.stages.filter(
      (st) => st.total > 0 && st.solved < st.total
    );
    if (unfinishedCppStages.length > 0 && cppSubject) {
      const inProgressStage = unfinishedCppStages.find((st) => st.solved > 0);
      const targetStage = inProgressStage || unfinishedCppStages[0];
      candidates.push({
        id: `cpp-stage-${targetStage.id as CppArenaTopicId}`,
        title: `C++ ${targetStage.stageLabel}: ${targetStage.shortLabel}`,
        reason:
          targetStage.solved > 0
            ? `Đang hoàn thành ${targetStage.solved}/${targetStage.total} bài (${targetStage.percent}%) · Còn ${targetStage.total - targetStage.solved} bài chưa AC`
            : `Chưa AC bài nào (${targetStage.solved}/${targetStage.total}) · Bắt đầu luyện thuật toán chặng này`,
        badgeText: `${targetStage.solved}/${targetStage.total} AC`,
        severity: inProgressStage ? 155 : 140,
        tone: 'indigo',
        actionLabel: 'Luyện C++ ngay',
        onAction: () => {
          onJumpToSubject?.(cppSubject.id, 'cpp_arena', {
            cppTopicId: targetStage.id as CppArenaTopicId,
          });
        },
      });
    }

    // E) Priority 3: Real subjects with an upcoming exam but 0% progress
    const matchedExamSubjectIds = new Set<string>();
    const upcomingSorted = upcomingExams
      .map((ex) => ({
        exam: ex,
        daysLeft: daysBetweenDateStr(todayStr, ex.date),
      }))
      .filter((item) => Number.isFinite(item.daysLeft) && item.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    for (const { exam, daysLeft } of upcomingSorted) {
      const examCode = (exam.courseCode || '').trim().toLowerCase();
      const examTitleLower = exam.title.toLowerCase();

      const matchedStat = subjectStats.find((st) => {
        if (matchedExamSubjectIds.has(st.subject.id)) return false;
        if (exam.subjectId && st.subject.id === exam.subjectId) return true;
        if (examCode && st.subject.code.trim().toLowerCase() === examCode) return true;
        if (examTitleLower.includes(st.subject.code.trim().toLowerCase())) return true;
        if (examTitleLower.includes(st.subject.name.trim().toLowerCase())) return true;
        return (st.subject.matchKeywords || []).some(
          (kw) => kw.trim().length >= 3 && examTitleLower.includes(kw.trim().toLowerCase())
        );
      });

      if (!matchedStat) continue;
      const isZeroProgress =
        matchedStat.lessonsDone === 0 &&
        (matchedStat.masteryPct === null || matchedStat.masteryPct === 0);
      if (!isZeroProgress) continue;

      matchedExamSubjectIds.add(matchedStat.subject.id);
      const urgencyBonus = Math.max(0, 60 - Math.min(60, daysLeft));
      candidates.push({
        id: `exam-zero-${matchedStat.subject.id}-${exam.id}`,
        title: `${matchedStat.subject.code} · ${matchedStat.subject.name}`,
        reason: `${exam.title} (${formatVietnameseFullDate(exam.date)}) · Tiến độ bài học 0% (${matchedStat.lessonsDone}/${matchedStat.lessonsTotal} bài)`,
        badgeText: daysLeft === 0 ? 'Thi hôm nay' : `Còn ${daysLeft} ngày thi`,
        severity: 80 + urgencyBonus,
        tone: daysLeft <= 14 ? 'rose' : 'amber',
        actionLabel: 'Bắt đầu ôn ngay',
        onAction: () => onJumpToSubject?.(matchedStat.subject.id, 'lessons'),
      });
    }

    return candidates.sort((a, b) => b.severity - a.severity).slice(0, 3);
  }, [
    subjectStats,
    mistakes,
    cppStageStats,
    cppSubject,
    upcomingExams,
    todayStr,
    onJumpToMistakes,
    onJumpToQuiz,
    onJumpToDeck,
    onJumpToSubject,
  ]);

  const cellClasses: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'bg-[#EDEAE3] dark:bg-[#23221F] border border-[#E2DDD4]/75 dark:border-[#2F2D29]',
    1: 'bg-[#C6EBC9] dark:bg-[#133D25] border border-[#A6DFAC]/60 dark:border-[#1B5434]',
    2: 'bg-[#78D18E] dark:bg-[#1E6B3E] border border-[#5FC177]/60 dark:border-[#26844D]',
    3: 'bg-[#2FA85C] dark:bg-[#279957] border border-[#248D4A]/60 dark:border-[#34B86C]',
    4: 'bg-[#166A36] dark:bg-[#4ADE80] border border-[#12552B]/60 dark:border-[#6EE79E]',
  };

  return (
    <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-6">
      {/* Header + Full-Width Balanced 4-Column KPI Row */}
      <div className="space-y-4">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Nhịp học 365 ngày · 100% dữ liệu thật</span>
          </p>
          <h2 className="text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Bản đồ nhiệt &amp; Phân tích điểm yếu thực chiến
          </h2>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            Tổng hợp trực tiếp từ phiên Focus, bài C++ AC, Luyện nói &amp; Vấn đáp, bài học hoàn thành, Quiz và Thẻ nhớ SM-2 của {displayUser.toLowerCase()}.
          </p>
        </div>

        {/* 4 Balanced Full-Width Real KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
          <div className="px-3.5 py-2.5 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#141312]">
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1 whitespace-nowrap">
              <Calendar className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Tổng ngày học</span>
            </p>
            <p className="mt-1 text-lg font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {heatmapData.totalActiveDays}
              <span className="text-[11px] font-normal text-[#8A837A] ml-1">ngày</span>
            </p>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#141312]">
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1 whitespace-nowrap">
              <Flame className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Chuỗi dài nhất</span>
            </p>
            <p className="mt-1 text-lg font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {heatmapData.longestStreak}
              <span className="text-[11px] font-normal text-[#8A837A] ml-1">ngày</span>
            </p>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#141312]">
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1 whitespace-nowrap">
              <Code2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Bài C++ AC</span>
            </p>
            <p className="mt-1 text-lg font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {cppStageStats.totalSolved}
              <span className="text-[11px] font-normal text-[#8A837A] ml-0.5">
                /{cppStageStats.totalProblems}
              </span>
            </p>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#141312]">
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Tổng phút Focus</span>
            </p>
            <p className="mt-1 text-lg font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {heatmapData.totalFocusMinutes}
              <span className="text-[11px] font-normal text-[#8A837A] ml-1">phút</span>
            </p>
          </div>
        </div>
      </div>

      {/* PART 1: 52-WEEK GITHUB-STYLE GREEN HEATMAP */}
      <div className="space-y-3">
        {/* Live Tooltip Bar + Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[26px] px-3 py-1.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] text-xs">
          <div className="min-w-0 text-[#57534E] dark:text-[#B8B2A7] tabular-nums">
            {selectedDay ? (
              <span>
                <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                  {formatVietnameseFullDate(selectedDay.date)}
                </strong>
                {' · '}
                <span>{buildDayActivitySummaryText(selectedDay)}</span>
              </span>
            ) : (
              <span>
                Di chuột hoặc chạm vào từng ô để xem số phút &amp; hoạt động thật từng ngày
                {heatmapData.totalFocusMinutes > 0
                  ? ` · Tổng ${(heatmapData.totalFocusMinutes / 60).toFixed(1)} giờ Focus`
                  : ''}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#6B655E] dark:text-[#9B958C] shrink-0">
            <span>Ít</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`inline-block w-2.5 h-2.5 rounded-[2px] ${cellClasses[lvl]}`}
              />
            ))}
            <span>Nhiều</span>
          </div>
        </div>

        {/* Horizontally scrollable 52-week grid (smooth on 390px mobile) */}
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div className="inline-flex flex-col gap-1 min-w-max">
            {/* Month Labels Row */}
            <div className="flex items-center pl-7 relative h-4">
              {heatmapData.monthLabels.map((m) => (
                <span
                  key={`${m.weekIndex}-${m.label}`}
                  style={{ left: `${28 + m.weekIndex * 15}px` }}
                  className="absolute text-[10px] font-medium text-[#8A837A] dark:text-[#8E887F] select-none"
                >
                  {m.label}
                </span>
              ))}
            </div>

            {/* Day Labels + 52 Week Columns */}
            <div className="flex items-start gap-1.5">
              <div className="flex flex-col gap-[3px] pr-1 pt-[1px] shrink-0">
                {DAY_LABELS.map((label, idx) => (
                  <span
                    key={idx}
                    className="h-[12px] w-5 text-[9px] leading-[12px] text-right text-[#8A837A] dark:text-[#8E887F] select-none"
                  >
                    {label}
                  </span>
                ))}
              </div>

              <div className="inline-flex gap-[3px]">
                {heatmapData.columns.map((col, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-[3px]">
                    {col.map((cell) => {
                      if (cell.isFuture) {
                        return (
                          <span
                            key={cell.date}
                            className="w-[12px] h-[12px] rounded-[2px] opacity-0 pointer-events-none"
                            aria-hidden="true"
                          />
                        );
                      }
                      const isSelected = selectedDay?.date === cell.date;
                      const summary = buildDayActivitySummaryText(cell);
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          onMouseEnter={() => setSelectedDay(cell)}
                          onFocus={() => setSelectedDay(cell)}
                          onClick={() =>
                            setSelectedDay((prev) => (prev?.date === cell.date ? null : cell))
                          }
                          title={`${formatVietnameseFullDate(cell.date)}: ${summary}`}
                          aria-label={`${formatVietnameseFullDate(cell.date)}: ${summary}`}
                          className={`w-[12px] h-[12px] rounded-[2px] transition-transform cursor-pointer ${
                            cellClasses[cell.level]
                          } ${
                            isSelected
                              ? 'ring-2 ring-[#1C1917] dark:ring-[#F2EFE9] scale-110'
                              : 'hover:scale-110'
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PART 1.5: REAL SUBJECT GOAL MASTERY PROGRESS */}
      {subjectGoalSnapshots.length > 0 && (
        <div className="pt-5 border-t border-[#EFECE6] dark:border-[#262422] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Tiến độ Chinh phục Mục tiêu theo Môn</span>
              </h3>
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums mt-0.5">
                Đồng bộ tức thì từ các mốc bài học thật &amp; Phòng luyện C++ AC · Trung bình{' '}
                <strong className="font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {semesterGoalSummary.averagePercent}%
                </strong>
                {semesterGoalSummary.awaitingSubjectsCount > 0
                  ? ` · Chờ cập nhật: ${semesterGoalSummary.awaitingSubjectCodes.join(', ')}`
                  : ''}
              </p>
            </div>
            <span className="text-xs font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
              {semesterGoalSummary.completedStagesTotal}/{semesterGoalSummary.totalStagesTotal} chặng
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {subjectGoalSnapshots.map((goal) => {
              const subj = subjects.find((s) => s.id === goal.subjectId);
              const barCls = goal.isAwaitingCurriculum
                ? 'bg-[#D8D3C8] dark:bg-[#34322E]'
                : goal.overallPercent >= 75
                  ? 'bg-emerald-600 dark:bg-emerald-400'
                  : goal.overallPercent > 0
                    ? 'bg-indigo-600 dark:bg-indigo-400'
                    : 'bg-[#D8D3C8] dark:bg-[#34322E]';
              return (
                <button
                  key={goal.subjectId}
                  type="button"
                  onClick={() => onJumpToSubject?.(goal.subjectId, 'lessons')}
                  className="p-3 rounded-xl border border-[#EFECE6] dark:border-[#282623] bg-[#FAF9F6] dark:bg-[#141312] hover:border-[#D4CFC5] dark:hover:border-[#3A3733] text-left space-y-2 transition-colors cursor-pointer min-w-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      {subj?.icon && <span className="text-sm shrink-0">{subj.icon}</span>}
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2 leading-snug">
                        {goal.subjectCode} · {goal.subjectName}
                      </span>
                    </div>
                    <span className="text-xs font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0 whitespace-nowrap">
                      {goal.isAwaitingCurriculum ? 'Chờ cập nhật' : `${goal.overallPercent}%`}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#E8E4DC] dark:bg-[#262422] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barCls}`}
                      style={{ width: `${goal.overallPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                    <span className="truncate font-medium text-[#1C1917] dark:text-[#D6D1C7]">
                      {goal.shortGoalLabel}
                    </span>
                    <span className="font-sans tabular-nums shrink-0">
                      {goal.isAwaitingCurriculum
                        ? '0 bài'
                        : goal.isToeic && goal.toeicScoreLabel
                          ? goal.toeicScoreLabel
                          : goal.isCpp
                            ? `${goal.completedLessonsCount}/${goal.totalLessonsCount}b · ${goal.cppSolvedCount}/${goal.cppTotalCount} AC`
                            : `${goal.completedLessonsCount}/${goal.totalLessonsCount} bài`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 2: REAL WEAK-SPOT ANALYSIS */}
      <div className="pt-5 border-t border-[#EFECE6] dark:border-[#262422] grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Top 3 Topics Needing Review (1-Click Jump) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
              <Target className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Top 3 chủ đề cần ôn ưu tiên</span>
            </h3>
            {topWeakSpots.length > 0 && (
              <span className="text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                {topWeakSpots.length} gợi ý thật
              </span>
            )}
          </div>

          {topWeakSpots.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Chưa ghi nhận điểm yếu nào</span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                Khi {displayUser.toLowerCase()} làm bài Quiz, ôn Thẻ nhớ SM-2, giải bài C++ hoặc ghi lại Sổ lỗi sai, hệ thống sẽ tự động phân tích Top 3 chủ đề cần ưu tiên ôn tập tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {topWeakSpots.map((spot, idx) => {
                const badgeCls =
                  spot.tone === 'rose'
                    ? 'border-rose-300/80 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300'
                    : spot.tone === 'amber'
                      ? 'border-amber-300/80 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'border-indigo-300/80 bg-indigo-50 text-indigo-800 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-indigo-300';
                return (
                  <div
                    key={spot.id}
                    className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-sans font-semibold tabular-nums text-[#8A837A]">
                            #{idx + 1}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${badgeCls}`}
                          >
                            {spot.badgeText}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                          {spot.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-snug">
                          {spot.reason}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={spot.onAction}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <span>{spot.actionLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Mastery by Subject & 9 C++ Stages */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Mức tinh thông thực tế</span>
            </h3>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E] border border-[#E6E2DA] dark:border-[#2D2B28]">
              <button
                type="button"
                onClick={() => setMasteryTab('subjects')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  masteryTab === 'subjects'
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                Theo môn ({subjects.length})
              </button>
              <button
                type="button"
                onClick={() => setMasteryTab('cpp')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  masteryTab === 'cpp'
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                11 chặng C++ ({cppStageStats.totalSolved}/{cppStageStats.totalProblems})
              </button>
            </div>
          </div>

          {masteryTab === 'subjects' ? (
            <div className="space-y-2.5">
              {subjectStats.length === 0 ? (
                <p className="text-xs text-[#8A837A] py-4">Chưa có môn học nào được theo dõi.</p>
              ) : (
                subjectStats.map((st) => {
                  const pct = st.masteryPct;
                  const barColor =
                    pct === null
                      ? 'bg-[#D8D3C8] dark:bg-[#34322E]'
                      : pct >= 75
                        ? 'bg-emerald-600 dark:bg-emerald-400'
                        : pct >= 45
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-rose-500 dark:bg-rose-400';

                  return (
                    <div
                      key={st.subject.id}
                      className="p-3 rounded-xl border border-[#EFECE6] dark:border-[#282623] bg-[#FAF9F6] dark:bg-[#141312] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onJumpToSubject?.(st.subject.id, 'lessons')}
                          className="min-w-0 flex items-center gap-2 text-left group cursor-pointer"
                        >
                          <span className="text-sm shrink-0">{st.subject.icon}</span>
                          <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate group-hover:underline">
                            {st.subject.code} · {st.subject.name}
                          </span>
                        </button>
                        <span className="text-xs font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                          {pct === null ? 'Chưa học' : `${pct}%`}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-[#E8E4DC] dark:bg-[#262422] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${pct ?? 0}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          Bài học: {st.lessonsDone}/{st.lessonsTotal}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Quiz: {st.quizAvgPct !== null ? `${st.quizAvgPct}% (${st.quizAttemptsCount})` : '0 lượt'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3 h-3" />
                          SM-2: {st.reviewedCardsCount}/{st.totalCards}
                          {st.dueCardsCount > 0 ? ` (${st.dueCardsCount} đến hạn)` : ''}
                        </span>
                        {st.unresolvedMistakesCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            {st.unresolvedMistakesCount} lỗi chưa vá
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cppStageStats.stages.map((stage) => {
                const barCls =
                  stage.percent >= 75
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : stage.percent > 0
                      ? 'bg-indigo-600 dark:bg-indigo-400'
                      : 'bg-[#D8D3C8] dark:bg-[#34322E]';
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      if (cppSubject) {
                        onJumpToSubject?.(cppSubject.id, 'cpp_arena', {
                          cppTopicId: stage.id as CppArenaTopicId,
                        });
                      }
                    }}
                    className="p-3 rounded-xl border border-[#EFECE6] dark:border-[#282623] bg-[#FAF9F6] dark:bg-[#141312] hover:border-[#D8D3C8] dark:hover:border-[#3A3733] text-left space-y-1.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11.5px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-2">
                        {stage.stageLabel} · {stage.shortLabel}
                      </span>
                      <span className="text-[11px] font-sans font-medium tabular-nums text-[#6B655E] dark:text-[#9B958C] shrink-0 pt-0.5">
                        {stage.solved}/{stage.total} AC
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#E8E4DC] dark:bg-[#262422] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barCls}`}
                        style={{ width: `${stage.percent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

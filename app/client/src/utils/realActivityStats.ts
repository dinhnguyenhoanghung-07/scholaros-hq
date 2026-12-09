import { Flashcard, Quiz, StudySession, VoicePracticeSession } from '../types';
import { addDaysToDateStr, getTodayDateStr } from './sm2';
import { loadCompletedCurriculumDates } from './subjectsStorage';
import { loadCustomLessons } from './customStudyPackStorage';

const CPP_ARENA_LS_KEY = 'scholaros_cpp_arena_v1';
const VOICE_PRACTICE_LS_KEY = 'scholaros_voice_practice_v1';
const DEEP_RESEARCH_LS_KEY = 'scholaros_deep_research_v1';

export interface WeekDayRhythmItem {
  date: string;
  label: 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'CN';
  isToday: boolean;
  isFuture: boolean;
  hasActivity: boolean;
  focusMinutes: number;
  cppSolved: number;
  cppContests: number;
  voiceTurns: number;
  lessonsDone: number;
  quizAttempts: number;
  cardsReviewed: number;
  summaryText: string;
}

export type RealMilestoneId =
  | 'first_focus'
  | 'first_cpp_ac'
  | 'ten_cpp_ac'
  | 'streak_3'
  | 'streak_7'
  | 'first_research'
  | 'first_voice'
  | 'first_contest';

export interface RealMilestoneItem {
  id: RealMilestoneId;
  title: string;
  requirement: string;
  current: number;
  target: number;
  unit: string;
  unlocked: boolean;
  progressText: string;
}

export interface RealWeeklyAndMilestoneSnapshot {
  weekDays: WeekDayRhythmItem[];
  activeWeekDaysCount: number;
  currentStreak: number;
  longestStreak: number;
  bestStreak: number;
  milestones: RealMilestoneItem[];
  unlockedCount: number;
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

function getMondayBasedDayOfWeek(dateStr: string): number {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (mo || 1) - 1, d || 1);
  return (dt.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
}

function readCppArenaRealData(todayStr: string): {
  solvedIds: string[];
  solvedDates: Record<string, string>;
  contestDates: string[];
  contestCount: number;
} {
  if (typeof window === 'undefined') {
    return { solvedIds: [], solvedDates: {}, contestDates: [], contestCount: 0 };
  }
  try {
    const raw = window.localStorage.getItem(CPP_ARENA_LS_KEY);
    if (!raw) return { solvedIds: [], solvedDates: {}, contestDates: [], contestCount: 0 };
    const parsed = JSON.parse(raw) as {
      solvedIds?: unknown;
      solvedDates?: unknown;
      contestHistory?: unknown;
    } | null;
    if (!parsed || typeof parsed !== 'object') {
      return { solvedIds: [], solvedDates: {}, contestDates: [], contestCount: 0 };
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
    for (const id of solvedIds) {
      if (!solvedDates[id]) {
        solvedDates[id] = todayStr;
      }
    }

    const contestHistory = Array.isArray(parsed.contestHistory) ? parsed.contestHistory : [];
    const contestDates = contestHistory
      .map((rec) => {
        if (!rec || typeof rec !== 'object') return null;
        const r = rec as { dateStr?: unknown; finishedAt?: unknown };
        if (typeof r.dateStr === 'string') return r.dateStr;
        if (typeof r.finishedAt === 'string') return r.finishedAt;
        return null;
      })
      .filter((d): d is string => Boolean(d));

    return {
      solvedIds,
      solvedDates,
      contestDates,
      contestCount: contestHistory.length,
    };
  } catch {
    return { solvedIds: [], solvedDates: {}, contestDates: [], contestCount: 0 };
  }
}

function readVoicePracticeRealData(): VoicePracticeSession[] {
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

function readDeepResearchRealCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(DEEP_RESEARCH_LS_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return 0;
    return parsed.filter(
      (item) =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as { id?: unknown }).id === 'string' &&
            typeof (item as { topic?: unknown }).topic === 'string'
        )
    ).length;
  } catch {
    return 0;
  }
}

function computeLongestStreak(activeDates: Set<string>): number {
  if (activeDates.size === 0) return 0;
  const sorted = Array.from(activeDates).sort();
  let longest = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === addDaysToDateStr(sorted[i - 1], 1)) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

function computeCurrentStreak(activeDates: Set<string>, todayStr: string): number {
  if (activeDates.size === 0) return 0;
  let cursor = activeDates.has(todayStr) ? todayStr : addDaysToDateStr(todayStr, -1);
  if (!activeDates.has(cursor)) return 0;
  let streak = 0;
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateStr(cursor, -1);
  }
  return streak;
}

const WEEK_DAY_LABELS: ReadonlyArray<'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'CN'> = [
  'T2',
  'T3',
  'T4',
  'T5',
  'T6',
  'T7',
  'CN',
];

/**
 * Computes the 7-day weekly rhythm strip (T2..CN) and the 8 real persistence milestones
 * using the exact same 100% real data sources as the 365-day Activity Heatmap.
 */
export function computeRealWeeklyAndMilestones(params: {
  sessions: StudySession[];
  completedCurriculumIds: string[];
  quizzes: Quiz[];
  cards: Flashcard[];
  todayStr?: string;
}): RealWeeklyAndMilestoneSnapshot {
  const todayStr = params.todayStr || getTodayDateStr();
  const cppArena = readCppArenaRealData(todayStr);
  const voiceSessions = readVoicePracticeRealData();
  const deepResearchCount = readDeepResearchRealCount();
  const curriculumDoneDates = loadCompletedCurriculumDates();
  const importedLessons = loadCustomLessons();

  type DayBucket = {
    focusMinutes: number;
    cppSolved: number;
    cppContests: number;
    voiceTurns: number;
    lessonsDone: number;
    quizAttempts: number;
    cardsReviewed: number;
  };

  const dayMap = new Map<string, DayBucket>();
  const ensureDay = (dateKey: string): DayBucket => {
    let b = dayMap.get(dateKey);
    if (!b) {
      b = {
        focusMinutes: 0,
        cppSolved: 0,
        cppContests: 0,
        voiceTurns: 0,
        lessonsDone: 0,
        quizAttempts: 0,
        cardsReviewed: 0,
      };
      dayMap.set(dateKey, b);
    }
    return b;
  };

  let realFocusSessionsCount = 0;

  // 1) Study / Focus sessions
  for (const s of params.sessions) {
    const dateKey = extractDateKey(s.date) || extractDateKey(s.createdAt);
    if (!dateKey || s.minutes <= 0) continue;
    ensureDay(dateKey).focusMinutes += Math.round(s.minutes);
    if (s.type === 'pomodoro' || s.minutes >= 5) {
      realFocusSessionsCount += 1;
    }
  }
  // If user completed any real study session (e.g., manual/micro) while pomodoro count is 0, keep focus milestone strict to Focus/Pomodoro or any real >= 5m focus session
  // Also count explicit pomodoro sessions even if minutes < 5
  const explicitPomodoroCount = params.sessions.filter(
    (s) => s.type === 'pomodoro' && s.minutes > 0
  ).length;
  const focusMilestoneCount = Math.max(explicitPomodoroCount, realFocusSessionsCount);

  // 2) C++ AC solved dates
  const solvedSet = new Set(cppArena.solvedIds);
  for (const probId of solvedSet) {
    const dateKey = extractDateKey(cppArena.solvedDates[probId]);
    if (!dateKey) continue;
    ensureDay(dateKey).cppSolved += 1;
  }

  // 3) C++ Contest completed dates
  for (const rawContestDate of cppArena.contestDates) {
    const dateKey = extractDateKey(rawContestDate);
    if (!dateKey) continue;
    ensureDay(dateKey).cppContests += 1;
  }

  // 4) Voice Practice & Oral Defense turns
  let realVoiceSessionsCount = 0;
  for (const vs of voiceSessions) {
    const turns = vs.turns || [];
    if (turns.length > 0 || Boolean(vs.rubric)) {
      realVoiceSessionsCount += 1;
    }
    for (const turn of turns) {
      const dateKey =
        extractDateKey(turn.timestamp) ||
        extractDateKey(vs.updatedAt) ||
        extractDateKey(vs.createdAt);
      if (!dateKey) continue;
      ensureDay(dateKey).voiceTurns += 1;
    }
  }

  // 5) Completed curriculum lessons
  const doneLessonSet = new Set(params.completedCurriculumIds);
  for (const [lessonId, dateVal] of Object.entries(curriculumDoneDates)) {
    if (!doneLessonSet.has(lessonId)) continue;
    const dateKey = extractDateKey(dateVal);
    if (!dateKey) continue;
    ensureDay(dateKey).lessonsDone += 1;
  }

  // 6) Completed imported PDF/Slide lessons
  for (const imp of importedLessons) {
    if (!imp.completed) continue;
    const dateKey = extractDateKey(imp.completedAt);
    if (!dateKey) continue;
    ensureDay(dateKey).lessonsDone += 1;
  }

  // 7) Quiz attempts
  for (const q of params.quizzes) {
    for (const att of q.attempts || []) {
      const dateKey = extractDateKey(att.completedAt);
      if (!dateKey) continue;
      ensureDay(dateKey).quizAttempts += 1;
    }
  }

  // 8) SM-2 Flashcards reviewed
  for (const c of params.cards) {
    const dateKey = extractDateKey(c.lastReviewed);
    if (!dateKey) continue;
    ensureDay(dateKey).cardsReviewed += 1;
  }

  // Build active dates set (identical rule to 365-day heatmap)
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

  // Build current Monday..Sunday week strip
  const todayDow = getMondayBasedDayOfWeek(todayStr);
  const mondayDate = addDaysToDateStr(todayStr, -todayDow);
  const weekDays: WeekDayRhythmItem[] = WEEK_DAY_LABELS.map((label, idx) => {
    const date = addDaysToDateStr(mondayDate, idx);
    const isToday = date === todayStr;
    const isFuture = date > todayStr;
    const b = !isFuture ? dayMap.get(date) : undefined;
    const focusMinutes = b?.focusMinutes || 0;
    const cppSolved = b?.cppSolved || 0;
    const cppContests = b?.cppContests || 0;
    const voiceTurns = b?.voiceTurns || 0;
    const lessonsDone = b?.lessonsDone || 0;
    const quizAttempts = b?.quizAttempts || 0;
    const cardsReviewed = b?.cardsReviewed || 0;

    const hasActivity =
      !isFuture &&
      (focusMinutes > 0 ||
        cppSolved > 0 ||
        cppContests > 0 ||
        voiceTurns > 0 ||
        lessonsDone > 0 ||
        quizAttempts > 0 ||
        cardsReviewed > 0);

    const parts: string[] = [];
    if (focusMinutes > 0) parts.push(`${focusMinutes} phút Focus`);
    if (cppSolved > 0) parts.push(`${cppSolved} bài C++ AC`);
    if (cppContests > 0) parts.push(`${cppContests} Contest C++`);
    if (voiceTurns > 0) parts.push(`${voiceTurns} lượt Luyện nói`);
    if (lessonsDone > 0) parts.push(`${lessonsDone} bài học`);
    if (quizAttempts > 0) parts.push(`${quizAttempts} Quiz`);
    if (cardsReviewed > 0) parts.push(`${cardsReviewed} thẻ SM-2`);

    return {
      date,
      label,
      isToday,
      isFuture,
      hasActivity,
      focusMinutes,
      cppSolved,
      cppContests,
      voiceTurns,
      lessonsDone,
      quizAttempts,
      cardsReviewed,
      summaryText: isFuture
        ? 'Chưa tới'
        : hasActivity
          ? parts.join(' · ')
          : 'Chưa có hoạt động học tập',
    };
  });

  const currentStreak = computeCurrentStreak(allActiveDates, todayStr);
  const longestStreak = computeLongestStreak(allActiveDates);
  const bestStreak = Math.max(currentStreak, longestStreak);
  const cppSolvedCount = solvedSet.size;

  const milestones: RealMilestoneItem[] = [
    {
      id: 'first_focus',
      title: 'Giọt nước đầu tiên',
      requirement: '1 phiên Focus',
      current: Math.min(1, focusMilestoneCount),
      target: 1,
      unit: 'phiên',
      unlocked: focusMilestoneCount >= 1,
      progressText: focusMilestoneCount >= 1 ? 'Đã mở' : '0/1 phiên',
    },
    {
      id: 'first_cpp_ac',
      title: 'Dòng code xanh',
      requirement: '1 bài C++ AC',
      current: Math.min(1, cppSolvedCount),
      target: 1,
      unit: 'bài',
      unlocked: cppSolvedCount >= 1,
      progressText: cppSolvedCount >= 1 ? 'Đã mở' : '0/1 bài',
    },
    {
      id: 'ten_cpp_ac',
      title: 'Vững nền tảng',
      requirement: '10 bài C++ AC',
      current: Math.min(10, cppSolvedCount),
      target: 10,
      unit: 'bài',
      unlocked: cppSolvedCount >= 10,
      progressText: cppSolvedCount >= 10 ? 'Đã mở' : `${cppSolvedCount}/10 bài`,
    },
    {
      id: 'streak_3',
      title: 'Ngọn lửa 3 ngày',
      requirement: 'Chuỗi 3 ngày thật',
      current: Math.min(3, bestStreak),
      target: 3,
      unit: 'ngày',
      unlocked: bestStreak >= 3,
      progressText: bestStreak >= 3 ? 'Đã mở' : `${bestStreak}/3 ngày`,
    },
    {
      id: 'streak_7',
      title: 'Bền bỉ 7 ngày',
      requirement: 'Chuỗi 7 ngày thật',
      current: Math.min(7, bestStreak),
      target: 7,
      unit: 'ngày',
      unlocked: bestStreak >= 7,
      progressText: bestStreak >= 7 ? 'Đã mở' : `${bestStreak}/7 ngày`,
    },
    {
      id: 'first_research',
      title: 'Nhà nghiên cứu',
      requirement: '1 Deep Research',
      current: Math.min(1, deepResearchCount),
      target: 1,
      unit: 'báo cáo',
      unlocked: deepResearchCount >= 1,
      progressText: deepResearchCount >= 1 ? 'Đã mở' : '0/1 báo cáo',
    },
    {
      id: 'first_voice',
      title: 'Tự tin cất tiếng',
      requirement: '1 buổi Luyện nói',
      current: Math.min(1, realVoiceSessionsCount),
      target: 1,
      unit: 'buổi',
      unlocked: realVoiceSessionsCount >= 1,
      progressText: realVoiceSessionsCount >= 1 ? 'Đã mở' : '0/1 buổi',
    },
    {
      id: 'first_contest',
      title: 'Chinh phục Contest',
      requirement: '1 kỳ thi C++',
      current: Math.min(1, cppArena.contestCount),
      target: 1,
      unit: 'kỳ thi',
      unlocked: cppArena.contestCount >= 1,
      progressText: cppArena.contestCount >= 1 ? 'Đã mở' : '0/1 kỳ thi',
    },
  ];

  return {
    weekDays,
    activeWeekDaysCount: weekDays.filter((d) => d.hasActivity).length,
    currentStreak,
    longestStreak,
    bestStreak,
    milestones,
    unlockedCount: milestones.filter((m) => m.unlocked).length,
  };
}

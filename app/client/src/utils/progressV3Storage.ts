import {
  addDaysToDateKey,
  diffDaysDateKey,
  getVietnamDateKey,
  getVietnamWeekKey,
} from './vietnamDate';

export const PROGRESS_V3_STORAGE_KEY = 'scholaros_progress_v3_state_v1';
export const PROGRESS_V3_UPDATED_EVENT = 'scholaros:progress-v3-updated';

export type DailyQuestMode = 'busy_5' | 'normal_20' | 'boost_40';

export interface LastActiveLessonPointer {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  lessonId: string;
  lessonTitle: string;
  microStepIndex: 0 | 1 | 2 | 3;
  updatedAt: string;
}

export interface LessonMasteryRecord {
  independentSolvedIds: string[];
  hintUsedIds: string[];
  solutionViewedIds: string[];
  lastVerifiedAt?: string;
}

export interface DailyQuestState {
  mode: DailyQuestMode;
  dateKey: string;
  completedTaskIds: string[];
  completedByMode?: Partial<Record<DailyQuestMode, string[]>>;
  minutesDone: number;
}

export interface StreakStateV3 {
  current: number;
  longest: number;
  freezeLeft: number;
  freezeWeekKey: string;
  activeDateKeys: string[];
  frozenDateKeys: string[];
}

export interface MistakeRecordV3 {
  dedupKey: string;
  subjectId?: string;
  subject: 'cpp' | 'toeic' | 'other';
  questionId: string;
  skillId: string;
  trapType: string;
  prompt: string;
  wrongAnswer: string;
  correctAnswer: string;
  explanation: string;
  repeatCount: number;
  syncedToSm2CardId?: string;
  lastSeenAt: string;
}

export interface ToeicMiniTestResult {
  id: string;
  completedAt: string;
  durationSeconds: number;
  correctCount: number;
  totalCount: number;
  partBreakdown: Record<number, { correct: number; total: number }>;
}

export interface ProgressV3State {
  schemaVersion: 3;
  lastActive: LastActiveLessonPointer | null;
  microSteps: Record<string, [boolean, boolean, boolean, boolean]>;
  drafts: Record<string, string>;
  mastery: Record<string, LessonMasteryRecord>;
  quest: DailyQuestState;
  streak: StreakStateV3;
  studyEvidenceByDate?: Record<string, string[]>;
  mistakeBank: MistakeRecordV3[];
  toeicAnalytics: {
    dictationPassedIds: string[];
    miniTestHistory: ToeicMiniTestResult[];
  };
}

export const QUEST_MODE_CONFIG: Record<
  DailyQuestMode,
  { label: string; targetMinutes: number; tasks: Array<{ id: string; label: string; minutes: number }> }
> = {
  busy_5: {
    label: 'Ngày bận (5p)',
    targetMinutes: 5,
    tasks: [
      { id: 'q_sm2', label: 'Ôn 5 thẻ SM-2 giữ nhịp', minutes: 2 },
      { id: 'q_micro', label: 'Hoàn thành 1 Micro-Step bài học', minutes: 3 },
    ],
  },
  normal_20: {
    label: 'Bình thường (20p)',
    targetMinutes: 20,
    tasks: [
      { id: 'q_sm2', label: 'Ôn hết thẻ SM-2 đến hạn', minutes: 5 },
      { id: 'q_micro', label: 'Học 2 Micro-Step C++ / TOEIC', minutes: 8 },
      { id: 'q_practice', label: '1 bài Code g++ hoặc Nghe Dictation', minutes: 7 },
    ],
  },
  boost_40: {
    label: 'Tăng tốc (40p)',
    targetMinutes: 40,
    tasks: [
      { id: 'q_sm2', label: 'Ôn sạch SM-2 + dọn 1 lỗi Mistake Bank', minutes: 8 },
      { id: 'q_micro', label: 'Hoàn thành 1 bài học trọn vẹn (4 bước)', minutes: 15 },
      { id: 'q_practice', label: 'Mini-Test TOEIC 25p hoặc 2 bài Arena C++', minutes: 17 },
    ],
  },
};

export function createDefaultProgressV3State(todayKey: string = getVietnamDateKey()): ProgressV3State {
  return {
    schemaVersion: 3,
    lastActive: null,
    microSteps: {},
    drafts: {},
    mastery: {},
    quest: {
      mode: 'normal_20',
      dateKey: todayKey,
      completedTaskIds: [],
      minutesDone: 0,
    },
    streak: {
      current: 0,
      longest: 0,
      freezeLeft: 2,
      freezeWeekKey: getVietnamWeekKey(todayKey),
      activeDateKeys: [],
      frozenDateKeys: [],
    },
    studyEvidenceByDate: {},
    mistakeBank: [],
    toeicAnalytics: {
      dictationPassedIds: [],
      miniTestHistory: [],
    },
  };
}

export function buildMistakeDedupKey(
  subject: 'cpp' | 'toeic' | 'other',
  questionId: string,
  skillId: string,
  trapType: string
): string {
  return `${subject}::${questionId.trim()}::${skillId.trim()}::${trapType.trim()}`;
}

export function upsertMistakeRecordV3(
  bank: MistakeRecordV3[],
  incoming: Omit<MistakeRecordV3, 'dedupKey' | 'repeatCount' | 'lastSeenAt'> & { nowIso?: string }
): MistakeRecordV3[] {
  const dedupKey = buildMistakeDedupKey(
    incoming.subject,
    incoming.questionId,
    incoming.skillId,
    incoming.trapType
  );
  const nowIso = incoming.nowIso || new Date().toISOString();
  const idx = bank.findIndex((item) => item.dedupKey === dedupKey);
  if (idx >= 0) {
    const cur = bank[idx];
    const updated: MistakeRecordV3 = {
      ...cur,
      subjectId: incoming.subjectId ?? cur.subjectId,
      prompt: incoming.prompt,
      wrongAnswer: incoming.wrongAnswer,
      correctAnswer: incoming.correctAnswer,
      explanation: incoming.explanation || cur.explanation,
      repeatCount: cur.repeatCount + 1,
      lastSeenAt: nowIso,
    };
    const next = [...bank];
    next[idx] = updated;
    return next;
  }
  return [
    {
      dedupKey,
      subjectId: incoming.subjectId,
      subject: incoming.subject,
      questionId: incoming.questionId,
      skillId: incoming.skillId,
      trapType: incoming.trapType,
      prompt: incoming.prompt,
      wrongAnswer: incoming.wrongAnswer,
      correctAnswer: incoming.correctAnswer,
      explanation: incoming.explanation,
      repeatCount: 1,
      lastSeenAt: nowIso,
    },
    ...bank,
  ].slice(0, 300);
}

/**
 * Evaluates rollover across days in Asia/Ho_Chi_Minh timezone.
 * Automatically consumes up to available `freezeLeft` for missed days;
 * frozen days preserve the streak without counting as real study days.
 */
export function rolloverStreakState(
  streak: StreakStateV3,
  todayKey: string = getVietnamDateKey()
): StreakStateV3 {
  const weekKey = getVietnamWeekKey(todayKey);
  let freezeLeft = streak.freezeWeekKey === weekKey ? streak.freezeLeft : 2;
  const activeSet = new Set(streak.activeDateKeys);
  const frozenSet = new Set(streak.frozenDateKeys);

  const lastActive = streak.activeDateKeys[streak.activeDateKeys.length - 1];
  if (!lastActive) {
    return {
      ...streak,
      freezeLeft,
      freezeWeekKey: weekKey,
      current: 0,
    };
  }

  const gapFromLastActive = diffDaysDateKey(lastActive, todayKey);
  if (gapFromLastActive <= 1) {
    // Active today or yesterday: streak intact
    return {
      ...streak,
      freezeLeft,
      freezeWeekKey: weekKey,
    };
  }

  // Bridge missed days between lastActive and todayKey (excluding todayKey)
  for (let offset = 1; offset < gapFromLastActive; offset++) {
    const missedKey = addDaysToDateKey(lastActive, offset);
    if (activeSet.has(missedKey) || frozenSet.has(missedKey)) continue;
    if (freezeLeft > 0) {
      freezeLeft -= 1;
      frozenSet.add(missedKey);
    } else {
      // Streak broke cleanly
      return {
        ...streak,
        current: 0,
        freezeLeft,
        freezeWeekKey: weekKey,
        frozenDateKeys: Array.from(frozenSet).sort().slice(-90),
      };
    }
  }

  return {
    ...streak,
    freezeLeft,
    freezeWeekKey: weekKey,
    frozenDateKeys: Array.from(frozenSet).sort().slice(-90),
  };
}

export function recordStudyDayInStreak(
  streak: StreakStateV3,
  todayKey: string = getVietnamDateKey()
): StreakStateV3 {
  const rolled = rolloverStreakState(streak, todayKey);
  if (rolled.activeDateKeys.includes(todayKey)) {
    return rolled;
  }
  const nextActive = [...rolled.activeDateKeys, todayKey].sort().slice(-180);
  const nextCurrent = rolled.current + 1;
  return {
    ...rolled,
    current: nextCurrent,
    longest: Math.max(rolled.longest, nextCurrent),
    activeDateKeys: nextActive,
  };
}

export function recomputeStreakFromDateKeys(
  activeDateKeys: string[],
  prevStreak: StreakStateV3,
  todayKey: string = getVietnamDateKey()
): StreakStateV3 {
  const uniqueSorted = Array.from(
    new Set(activeDateKeys.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  )
    .sort()
    .slice(-180);

  if (uniqueSorted.length === 0) {
    return {
      ...prevStreak,
      current: 0,
      activeDateKeys: [],
      frozenDateKeys: [],
      freezeWeekKey: getVietnamWeekKey(todayKey),
    };
  }

  const rolled = rolloverStreakState(
    {
      ...prevStreak,
      activeDateKeys: uniqueSorted,
    },
    todayKey
  );

  const activeSet = new Set(rolled.activeDateKeys);
  const frozenSet = new Set(rolled.frozenDateKeys);

  let cursor = activeSet.has(todayKey) ? todayKey : addDaysToDateKey(todayKey, -1);
  if (!activeSet.has(cursor) && !frozenSet.has(cursor)) {
    return {
      ...rolled,
      current: 0,
      activeDateKeys: uniqueSorted,
    };
  }

  let current = 0;
  for (let steps = 0; steps < 365; steps++) {
    if (activeSet.has(cursor)) {
      current += 1;
    } else if (!frozenSet.has(cursor)) {
      break;
    }
    cursor = addDaysToDateKey(cursor, -1);
  }

  return {
    ...rolled,
    current,
    longest: Math.max(rolled.longest, current),
    activeDateKeys: uniqueSorted,
  };
}

export function recordStudyEvidence(
  state: ProgressV3State,
  eventId: string,
  dateKey: string = getVietnamDateKey()
): ProgressV3State {
  const prevMap = state.studyEvidenceByDate || {};
  const dayEvents = Array.isArray(prevMap[dateKey]) ? prevMap[dateKey] : [];
  const nextDayEvents = dayEvents.includes(eventId) ? dayEvents : [...dayEvents, eventId];
  const nextEvidence = {
    ...prevMap,
    [dateKey]: nextDayEvents,
  };
  return {
    ...state,
    studyEvidenceByDate: nextEvidence,
    streak: recordStudyDayInStreak(state.streak, dateKey),
  };
}

export function removeStudyEvidence(
  state: ProgressV3State,
  eventId: string,
  dateKey: string = getVietnamDateKey()
): ProgressV3State {
  const prevMap = state.studyEvidenceByDate || {};
  const dayEvents = Array.isArray(prevMap[dateKey]) ? prevMap[dateKey] : [];
  const nextDayEvents = dayEvents.filter((id) => id !== eventId);

  const nextEvidence: Record<string, string[]> = { ...prevMap };
  if (nextDayEvents.length === 0) {
    delete nextEvidence[dateKey];
  } else {
    nextEvidence[dateKey] = nextDayEvents;
  }

  const nextActiveKeys =
    nextDayEvents.length === 0
      ? state.streak.activeDateKeys.filter((d) => d !== dateKey)
      : state.streak.activeDateKeys;

  const nextStreak =
    nextDayEvents.length === 0
      ? recomputeStreakFromDateKeys(nextActiveKeys, state.streak, dateKey)
      : state.streak;

  return {
    ...state,
    studyEvidenceByDate: nextEvidence,
    streak: nextStreak,
  };
}

export function isRecoveryModeNeeded(
  streak: StreakStateV3,
  todayKey: string = getVietnamDateKey()
): boolean {
  if (streak.activeDateKeys.includes(todayKey)) return false;
  const lastActive = streak.activeDateKeys[streak.activeDateKeys.length - 1];
  if (!lastActive) return false;
  return diffDaysDateKey(lastActive, todayKey) >= 2;
}

export function computeMasteryRatioForIds(
  lessonId: string,
  totalExerciseIds: string[],
  masteryMap: Record<string, LessonMasteryRecord>
): { independentCount: number; totalCount: number; percent: number } {
  if (totalExerciseIds.length === 0) {
    return { independentCount: 0, totalCount: 0, percent: 0 };
  }
  const rec = masteryMap[lessonId];
  if (!rec) {
    return { independentCount: 0, totalCount: totalExerciseIds.length, percent: 0 };
  }
  const validSet = new Set(totalExerciseIds);
  const independentCount = rec.independentSolvedIds.filter((id) => validSet.has(id)).length;
  return {
    independentCount,
    totalCount: totalExerciseIds.length,
    percent: Math.round((independentCount / totalExerciseIds.length) * 100),
  };
}

export function loadProgressV3State(): ProgressV3State {
  const todayKey = getVietnamDateKey();
  if (typeof window === 'undefined') {
    return createDefaultProgressV3State(todayKey);
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_V3_STORAGE_KEY);
    if (!raw) return createDefaultProgressV3State(todayKey);
    const parsed = JSON.parse(raw) as Partial<ProgressV3State>;
    const base = createDefaultProgressV3State(todayKey);
    const mode = parsed.quest?.mode;
    const validMode = mode && Object.hasOwn(QUEST_MODE_CONFIG, mode);
    const quest =
      validMode && parsed.quest?.dateKey === todayKey && Array.isArray(parsed.quest.completedTaskIds)
        ? parsed.quest
        : {
            mode: validMode ? mode : base.quest.mode,
            dateKey: todayKey,
            completedTaskIds: [],
            minutesDone: 0,
          };
    const validMistakes = Array.isArray(parsed.mistakeBank)
      ? parsed.mistakeBank.filter(
          (m): m is MistakeRecordV3 =>
            Boolean(
              m &&
                typeof m === 'object' &&
                !Array.isArray(m) &&
                typeof m.dedupKey === 'string' &&
                m.dedupKey.trim() !== '' &&
                typeof m.questionId === 'string'
            )
        )
      : [];

    const rolledStreak = rolloverStreakState(
      { ...base.streak, ...(parsed.streak && typeof parsed.streak === 'object' ? parsed.streak : {}) },
      todayKey
    );
    return {
      schemaVersion: 3,
      lastActive:
        parsed.lastActive && typeof parsed.lastActive === 'object' ? parsed.lastActive : null,
      microSteps: Object.fromEntries(
        Object.entries(
          parsed.microSteps && typeof parsed.microSteps === 'object' ? parsed.microSteps : {}
        ).filter(
          ([, steps]) =>
            Array.isArray(steps) && steps.length === 4 && steps.every((value) => typeof value === 'boolean')
        )
      ),
      drafts:
        parsed.drafts && typeof parsed.drafts === 'object' && !Array.isArray(parsed.drafts)
          ? parsed.drafts
          : {},
      mastery:
        parsed.mastery && typeof parsed.mastery === 'object' && !Array.isArray(parsed.mastery)
          ? parsed.mastery
          : {},
      quest,
      streak: rolledStreak,
      studyEvidenceByDate:
        parsed.studyEvidenceByDate &&
        typeof parsed.studyEvidenceByDate === 'object' &&
        !Array.isArray(parsed.studyEvidenceByDate)
          ? Object.fromEntries(
              Object.entries(parsed.studyEvidenceByDate).filter(
                ([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)
              )
            )
          : {},
      mistakeBank: validMistakes,
      toeicAnalytics: {
        dictationPassedIds: Array.isArray(parsed.toeicAnalytics?.dictationPassedIds)
          ? parsed.toeicAnalytics.dictationPassedIds.filter(
              (id): id is string => typeof id === 'string'
            )
          : [],
        miniTestHistory: Array.isArray(parsed.toeicAnalytics?.miniTestHistory)
          ? parsed.toeicAnalytics.miniTestHistory.filter(
              (item) => Boolean(item && typeof item === 'object' && typeof item.id === 'string')
            )
          : [],
      },
    };
  } catch {
    return createDefaultProgressV3State(todayKey);
  }
}

export function saveProgressV3State(state: ProgressV3State): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(PROGRESS_V3_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(PROGRESS_V3_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

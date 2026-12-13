import {
  loadProgressV3State,
  recordStudyDayInStreak,
  saveProgressV3State,
} from './progressV3Storage';
import { addDaysToDateKey, diffDaysDateKey, getVietnamDateKey } from './vietnamDate';

export const DEVELOPMENT_PROGRESS_STORAGE_KEY = 'scholaros_development_progress_v1';
export const DEVELOPMENT_PROGRESS_UPDATED_EVENT = 'scholaros:development-progress-updated';

export type HolisticProgressLevel = 'not_started' | 'learned' | 'practiced' | 'applied';

export interface DevelopmentChallengeState {
  startedDate: string;
  completedDayIds: string[];
  evidence?: string;
  completedAt?: string;
}

export interface DevelopmentTransferCheckState {
  dueDate: string;
  attempts: number;
  correctCount: number;
  totalCount: number;
  passedAt?: string;
}

export interface DevelopmentLessonProgressEntry {
  contentVersion: string;
  quizBestScore?: number;
  quizTotal?: number;
  challenge?: DevelopmentChallengeState;
  transferCheck?: DevelopmentTransferCheckState;
}

export interface DevelopmentProgressV1 {
  schemaVersion: 1;
  lessons: Record<string, DevelopmentLessonProgressEntry>;
  activeChallengeLessonId?: string;
}

export function createDefaultDevelopmentProgressV1(): DevelopmentProgressV1 {
  return {
    schemaVersion: 1,
    lessons: {},
  };
}

export function loadDevelopmentProgressSafe(): {
  state: DevelopmentProgressV1;
  corruptedRaw: string | null;
} {
  if (typeof window === 'undefined') {
    return { state: createDefaultDevelopmentProgressV1(), corruptedRaw: null };
  }
  try {
    const raw = window.localStorage.getItem(DEVELOPMENT_PROGRESS_STORAGE_KEY);
    if (!raw || raw.trim() === '') {
      return { state: createDefaultDevelopmentProgressV1(), corruptedRaw: null };
    }
    const parsed = JSON.parse(raw) as Partial<DevelopmentProgressV1>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.lessons !== 'object' || !parsed.lessons) {
      return { state: createDefaultDevelopmentProgressV1(), corruptedRaw: raw };
    }
    return {
      state: {
        schemaVersion: 1,
        lessons: parsed.lessons,
        activeChallengeLessonId:
          typeof parsed.activeChallengeLessonId === 'string'
            ? parsed.activeChallengeLessonId
            : undefined,
      },
      corruptedRaw: null,
    };
  } catch {
    const raw = window.localStorage.getItem(DEVELOPMENT_PROGRESS_STORAGE_KEY);
    return { state: createDefaultDevelopmentProgressV1(), corruptedRaw: raw };
  }
}

export function loadDevelopmentProgress(): DevelopmentProgressV1 {
  return loadDevelopmentProgressSafe().state;
}

export function saveDevelopmentProgress(
  state: DevelopmentProgressV1,
  options?: { allowOverwriteCorruption?: boolean }
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const check = loadDevelopmentProgressSafe();
    if (check.corruptedRaw && !options?.allowOverwriteCorruption) {
      return false;
    }
    if (check.corruptedRaw && options?.allowOverwriteCorruption) {
      try {
        window.localStorage.setItem(
          `${DEVELOPMENT_PROGRESS_STORAGE_KEY}_corrupt_backup`,
          check.corruptedRaw
        );
      } catch {
        // Ignore backup error
      }
    }
    window.localStorage.setItem(DEVELOPMENT_PROGRESS_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(DEVELOPMENT_PROGRESS_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function recordHolisticQuizScore(
  lessonId: string,
  contentVersion: string,
  correctCount: number,
  totalCount: number
): DevelopmentProgressV1 {
  const cur = loadDevelopmentProgress();
  const prev = cur.lessons[lessonId] || { contentVersion };
  const next: DevelopmentProgressV1 = {
    ...cur,
    lessons: {
      ...cur.lessons,
      [lessonId]: {
        ...prev,
        contentVersion,
        quizBestScore: Math.max(prev.quizBestScore ?? 0, correctCount),
        quizTotal: totalCount,
      },
    },
  };
  saveDevelopmentProgress(next);

  const v3 = loadProgressV3State();
  saveProgressV3State({
    ...v3,
    streak: recordStudyDayInStreak(v3.streak),
  });
  return next;
}

export function toggleHolisticChallengeDay(
  lessonId: string,
  contentVersion: string,
  dayId: string,
  todayKey: string = getVietnamDateKey()
): DevelopmentProgressV1 {
  const cur = loadDevelopmentProgress();
  const prev = cur.lessons[lessonId] || { contentVersion };
  const prevCh = prev.challenge || {
    startedDate: todayKey,
    completedDayIds: [],
  };
  const exists = prevCh.completedDayIds.includes(dayId);
  const completedDayIds = exists
    ? prevCh.completedDayIds.filter((id) => id !== dayId)
    : [...prevCh.completedDayIds, dayId];

  const completedAt =
    completedDayIds.length >= 5
      ? prevCh.completedAt || new Date().toISOString()
      : undefined;

  const prevTransfer = prev.transferCheck;
  const dueDate =
    prevTransfer?.dueDate || addDaysToDateKey(prevCh.startedDate || todayKey, 7);

  const next: DevelopmentProgressV1 = {
    ...cur,
    activeChallengeLessonId: lessonId,
    lessons: {
      ...cur.lessons,
      [lessonId]: {
        ...prev,
        contentVersion,
        challenge: {
          ...prevCh,
          completedDayIds,
          completedAt,
        },
        transferCheck: prevTransfer || {
          dueDate,
          attempts: 0,
          correctCount: 0,
          totalCount: 0,
        },
      },
    },
  };
  saveDevelopmentProgress(next);

  if (!exists) {
    const v3 = loadProgressV3State();
    saveProgressV3State({
      ...v3,
      streak: recordStudyDayInStreak(v3.streak, todayKey),
    });
  }

  return next;
}

export function saveHolisticChallengeEvidence(
  lessonId: string,
  contentVersion: string,
  evidence: string,
  todayKey: string = getVietnamDateKey()
): DevelopmentProgressV1 {
  const cur = loadDevelopmentProgress();
  const prev = cur.lessons[lessonId] || { contentVersion };
  const prevCh = prev.challenge || {
    startedDate: todayKey,
    completedDayIds: [],
  };
  const next: DevelopmentProgressV1 = {
    ...cur,
    lessons: {
      ...cur.lessons,
      [lessonId]: {
        ...prev,
        contentVersion,
        challenge: {
          ...prevCh,
          evidence,
        },
      },
    },
  };
  saveDevelopmentProgress(next);
  return next;
}

export function recordHolisticTransferCheck(
  lessonId: string,
  contentVersion: string,
  correctCount: number,
  totalCount: number,
  todayKey: string = getVietnamDateKey()
): DevelopmentProgressV1 {
  const cur = loadDevelopmentProgress();
  const prev = cur.lessons[lessonId] || { contentVersion };
  const prevCheck = prev.transferCheck || {
    dueDate: todayKey,
    attempts: 0,
    correctCount: 0,
    totalCount,
  };
  const passed = totalCount > 0 && correctCount >= Math.min(4, Math.ceil(totalCount * 0.8));
  const next: DevelopmentProgressV1 = {
    ...cur,
    lessons: {
      ...cur.lessons,
      [lessonId]: {
        ...prev,
        contentVersion,
        transferCheck: {
          ...prevCheck,
          attempts: prevCheck.attempts + 1,
          correctCount: Math.max(prevCheck.correctCount, correctCount),
          totalCount,
          passedAt: passed ? prevCheck.passedAt || new Date().toISOString() : prevCheck.passedAt,
        },
      },
    },
  };
  saveDevelopmentProgress(next);
  return next;
}

export function computeHolisticLessonLevel(
  stepsDone: [boolean, boolean, boolean, boolean] | undefined,
  entry: DevelopmentLessonProgressEntry | undefined,
  todayKey: string = getVietnamDateKey()
): HolisticProgressLevel {
  const steps = stepsDone || [false, false, false, false];
  const quizPassed =
    typeof entry?.quizBestScore === 'number' &&
    typeof entry?.quizTotal === 'number' &&
    entry.quizTotal > 0 &&
    entry.quizBestScore / entry.quizTotal >= 0.6;
  const challengeDays = entry?.challenge?.completedDayIds.length ?? 0;
  const challengeStarted = entry?.challenge?.startedDate;
  const waitedSevenDays = challengeStarted ? diffDaysDateKey(challengeStarted, todayKey) >= 7 : false;

  if (
    entry?.transferCheck?.passedAt &&
    challengeDays >= 5 &&
    (waitedSevenDays || entry.challenge?.completedAt)
  ) {
    return 'applied';
  }
  if (quizPassed && challengeDays >= 5) {
    return 'practiced';
  }
  if ((steps[0] && steps[1]) || (typeof entry?.quizTotal === 'number' && entry.quizTotal > 0)) {
    return 'learned';
  }
  return 'not_started';
}

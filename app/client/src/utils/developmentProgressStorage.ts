import {
  loadProgressV3State,
  recordStudyDayInStreak,
  saveProgressV3State,
} from './progressV3Storage';
import { addDaysToDateKey, diffDaysDateKey, getVietnamDateKey } from './vietnamDate';
import {
  HonestMasteryResult,
  computeHonestLessonMastery,
} from './masteryEngine';

export const DEVELOPMENT_PROGRESS_STORAGE_KEY = 'scholaros_development_progress_v1';
export const DEVELOPMENT_PROGRESS_UPDATED_EVENT = 'scholaros:development-progress-updated';

export type HolisticProgressLevel = 'not_started' | 'learned' | 'practiced' | 'applied';

export interface DevelopmentChallengeState {
  startedDate: string;
  completedDayIds: string[];
  completedDateByDayId?: Record<string, string>;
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

function validDate(key: string) {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) &&
    addDaysToDateKey(key, 0) === key && Number.isFinite(Date.parse(key));
}

function validCount(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
}

function validEntry(entry: DevelopmentLessonProgressEntry): boolean {
  if (!entry || typeof entry.contentVersion !== 'string') return false;
  const { challenge, transferCheck, quizBestScore, quizTotal } = entry;
  if (quizBestScore !== undefined || quizTotal !== undefined) {
    if (!validCount(quizBestScore) || !validCount(quizTotal) || quizBestScore > quizTotal) return false;
  }
  if (challenge !== undefined) {
    if (!challenge || !validDate(challenge.startedDate) ||
        !Array.isArray(challenge.completedDayIds) ||
        !challenge.completedDayIds.every(id => typeof id === 'string' && /^d[1-7]$/.test(id)) ||
        new Set(challenge.completedDayIds).size !== challenge.completedDayIds.length ||
        (challenge.completedDateByDayId !== undefined &&
          (!challenge.completedDateByDayId ||
            typeof challenge.completedDateByDayId !== 'object' ||
            Array.isArray(challenge.completedDateByDayId) ||
            !Object.entries(challenge.completedDateByDayId).every(
              ([dayKey, dateVal]) => /^d[1-7]$/.test(dayKey) && validDate(dateVal)
            ))) ||
        (challenge.evidence !== undefined && typeof challenge.evidence !== 'string')) return false;
  }
  if (transferCheck !== undefined) {
    if (!transferCheck || !validDate(transferCheck.dueDate) ||
        !validCount(transferCheck.attempts) || !validCount(transferCheck.correctCount) ||
        !validCount(transferCheck.totalCount) || transferCheck.correctCount > transferCheck.totalCount ||
        (transferCheck.passedAt !== undefined && (typeof transferCheck.passedAt !== 'string' ||
          !Number.isFinite(Date.parse(transferCheck.passedAt))))) return false;
  }
  return true;
}

export function loadDevelopmentProgressSafe(): {
  state: DevelopmentProgressV1;
  corruptedRaw: string | null;
  unavailable?: boolean;
} {
  const state = createDefaultDevelopmentProgressV1();
  if (typeof window === 'undefined') return { state, corruptedRaw: null };
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(DEVELOPMENT_PROGRESS_STORAGE_KEY);
    if (raw === null) return { state, corruptedRaw: null };
    const parsed = JSON.parse(raw) as DevelopmentProgressV1;
    if (parsed?.schemaVersion === 1 && parsed.lessons && typeof parsed.lessons === 'object' &&
        !Array.isArray(parsed.lessons) && Object.values(parsed.lessons).every(validEntry) &&
        (parsed.activeChallengeLessonId === undefined || typeof parsed.activeChallengeLessonId === 'string')) {
      return { state: parsed, corruptedRaw: null };
    }
  } catch {
    if (raw === null) return { state, corruptedRaw: null, unavailable: true };
  }
  return { state, corruptedRaw: raw };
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
    if (check.unavailable || (check.corruptedRaw !== null && !options?.allowOverwriteCorruption)) {
      return false;
    }
    if (check.corruptedRaw !== null) {
      window.localStorage.setItem(`${DEVELOPMENT_PROGRESS_STORAGE_KEY}_corrupt_backup`, check.corruptedRaw);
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
): DevelopmentProgressV1 | null {
  if (!validCount(correctCount) || !validCount(totalCount) || !totalCount || correctCount > totalCount) return null;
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
  if (!saveDevelopmentProgress(next)) return null;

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
): DevelopmentProgressV1 | null {
  const cur = loadDevelopmentProgress();
  const prev = cur.lessons[lessonId] || { contentVersion };
  const prevCh = prev.challenge || {
    startedDate: todayKey,
    completedDayIds: [],
  };
  if (!/^d[1-7]$/.test(dayId)) return null;
  const exists = prevCh.completedDayIds.includes(dayId);
  const completedDayIds = exists
    ? prevCh.completedDayIds.filter((id) => id !== dayId)
    : [...prevCh.completedDayIds, dayId];
  const nextDateMap: Record<string, string> = { ...(prevCh.completedDateByDayId || {}) };
  if (exists) {
    delete nextDateMap[dayId];
  } else {
    nextDateMap[dayId] = todayKey;
  }

  const completedAt =
    completedDayIds.length >= 5
      ? prevCh.completedAt || new Date().toISOString()
      : undefined;

  const dueDate = addDaysToDateKey(prevCh.startedDate, 7);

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
          completedDateByDayId: nextDateMap,
          completedAt,
        },
        transferCheck: {
          attempts: 0,
          correctCount: 0,
          totalCount: 0,
          ...prev.transferCheck,
          dueDate,
        },
      },
    },
  };
  if (!saveDevelopmentProgress(next)) return null;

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
): DevelopmentProgressV1 | null {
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
  if (!saveDevelopmentProgress(next)) return null;
  return next;
}

export function recordHolisticTransferCheck(
  lessonId: string,
  contentVersion: string,
  correctCount: number,
  totalCount: number,
  todayKey: string = getVietnamDateKey()
): DevelopmentProgressV1 | null {
  const cur = loadDevelopmentProgress();
  const prev = cur.lessons[lessonId] || { contentVersion };
  if (!validCount(correctCount) || !validCount(totalCount) || !totalCount || correctCount > totalCount) return null;
  if (!prev.challenge || !canTakeTransferCheck(prev, todayKey)) return null;
  const prevCheck = prev.transferCheck || {
    dueDate: addDaysToDateKey(prev.challenge.startedDate, 7),
    attempts: 0,
    correctCount: 0,
    totalCount,
  };
  const passed = totalCount > 0 && correctCount / totalCount >= 0.8;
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
          passedAt: passed ? (todayKey === getVietnamDateKey()
            ? new Date().toISOString()
            : new Date(`${todayKey}T00:00:00+07:00`).toISOString()) : prevCheck.passedAt,
        },
      },
    },
  };
  if (!saveDevelopmentProgress(next)) return null;
  return next;
}

function hasPracticed(entry?: DevelopmentLessonProgressEntry): boolean {
  return Boolean(entry?.quizTotal && (entry.quizBestScore ?? 0) / entry.quizTotal >= 0.6 &&
    (entry.challenge?.completedDayIds.length ?? 0) >= 5);
}

export function canTakeTransferCheck(
  entry: DevelopmentLessonProgressEntry | undefined,
  todayKey: string = getVietnamDateKey()
): boolean {
  return !!entry?.challenge && hasPracticed(entry) && diffDaysDateKey(entry.challenge.startedDate, todayKey) >= 7;
}

export function countDistinctHolisticChallengeDays(
  challenge?: DevelopmentChallengeState
): number {
  if (!challenge) return 0;
  if (challenge.completedDateByDayId && Object.keys(challenge.completedDateByDayId).length > 0) {
    const validSet = new Set<string>();
    for (const dayId of challenge.completedDayIds) {
      const dateStr = challenge.completedDateByDayId[dayId];
      if (dateStr && validDate(dateStr)) {
        validSet.add(dateStr);
      }
    }
    return validSet.size;
  }
  return challenge.completedDayIds.length;
}

export function computeHolisticHonestMastery(
  stepsDone: [boolean, boolean, boolean, boolean] | undefined,
  entry: DevelopmentLessonProgressEntry | undefined,
  todayKey: string = getVietnamDateKey()
): HonestMasteryResult {
  const check = entry?.transferCheck;
  const distinctDays = countDistinctHolisticChallengeDays(entry?.challenge);
  const transferPassed = Boolean(
    check?.passedAt &&
      check.totalCount > 0 &&
      check.correctCount / check.totalCount >= 0.8 &&
      Boolean(entry?.challenge && diffDaysDateKey(entry.challenge.startedDate, todayKey) >= 7) &&
      Boolean(
        entry?.challenge &&
          diffDaysDateKey(entry.challenge.startedDate, getVietnamDateKey(new Date(check.passedAt))) >= 7
      )
  );
  return computeHonestLessonMastery({
    hasRead: Boolean(stepsDone?.[0] || entry?.quizTotal),
    quizCorrectCount: entry?.quizBestScore ?? 0,
    quizTotalCount: entry?.quizTotal ?? 0,
    isHolistic: true,
    holisticDistinctDays: distinctDays,
    holisticTransferPassed: transferPassed,
  });
}

export function computeHolisticLessonLevel(
  stepsDone: [boolean, boolean, boolean, boolean] | undefined,
  entry: DevelopmentLessonProgressEntry | undefined,
  todayKey: string = getVietnamDateKey()
): HolisticProgressLevel {
  const check = entry?.transferCheck;
  if (check?.passedAt && check.totalCount > 0 && check.correctCount / check.totalCount >= 0.8 &&
      canTakeTransferCheck(entry, todayKey) &&
      canTakeTransferCheck(entry, getVietnamDateKey(new Date(check.passedAt)))) {
    return 'applied';
  }
  if (hasPracticed(entry)) return 'practiced';
  if (entry?.quizTotal && (!stepsDone || (stepsDone[0] && stepsDone[1]))) return 'learned';
  return 'not_started';
}

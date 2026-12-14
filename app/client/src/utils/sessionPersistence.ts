import type { DomainId, Quiz } from '../types';
import type { AutoCyclePresetId, PendingPhaseTransition, PomodoroPhase } from '../components/FocusModeView';

export const POMODORO_RUNTIME_STORAGE_KEY = 'scholaros_pomodoro_runtime_v1';
export const QUIZ_RUNTIME_STORAGE_KEY = 'scholaros_quiz_runtime_v1';

export interface PomodoroRuntimeDraft {
  phase: PomodoroPhase;
  focusMinutes: number;
  totalPhaseSeconds: number;
  secondsLeft: number;
  elapsedSeconds: number;
  activeStudySeconds: number;
  isRunning: boolean;
  cycleCompleted: number;
  distractionCount: number;
  domain: DomainId;
  sessionNote: string;
  linkedTaskId: string | null;
  linkedSubjectId: string | null;
  autoCycleEnabled: boolean;
  autoCyclePresetId: AutoCyclePresetId;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsPerCycle: number;
  pendingTransition: PendingPhaseTransition | null;
  savedAtMs: number;
}

export interface QuizRuntimeDraft {
  quizSnapshot: Quiz;
  isRetestQuiz: boolean;
  isMockExam: boolean;
  retestMistakeMap: Record<string, string>;
  currentQIdx: number;
  answers: Record<number, number | number[] | string>;
  checkedQuestions: Record<number, boolean>;
  flaggedQuestions: Record<number, boolean>;
  secondsLeft: number;
  elapsedSeconds: number;
  isPaused: boolean;
  savedAtMs: number;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function rehydratePomodoroDraft(
  draft: PomodoroRuntimeDraft,
  nowMs: number = Date.now()
): PomodoroRuntimeDraft {
  if (!draft.isRunning) {
    return draft;
  }
  const rawDelta = Math.floor((nowMs - draft.savedAtMs) / 1000);
  const deltaSec = Number.isFinite(rawDelta) && rawDelta > 0 ? Math.min(rawDelta, 12 * 3600) : 0;
  if (deltaSec <= 0) {
    return draft;
  }

  if (draft.phase === 'flow') {
    return {
      ...draft,
      elapsedSeconds: draft.elapsedSeconds + deltaSec,
      activeStudySeconds: draft.activeStudySeconds + deltaSec,
      savedAtMs: nowMs,
    };
  }

  const consumed = Math.min(Math.max(0, draft.secondsLeft), deltaSec);
  const nextSecondsLeft = Math.max(0, draft.secondsLeft - deltaSec);
  const nextActiveAdd = draft.phase === 'focus' ? consumed : 0;

  return {
    ...draft,
    secondsLeft: nextSecondsLeft,
    elapsedSeconds: draft.elapsedSeconds + consumed,
    activeStudySeconds: draft.activeStudySeconds + nextActiveAdd,
    isRunning: nextSecondsLeft > 0,
    savedAtMs: nowMs,
  };
}

export function loadPomodoroRuntimeDraft(nowMs: number = Date.now()): PomodoroRuntimeDraft | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(POMODORO_RUNTIME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PomodoroRuntimeDraft | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.phase !== 'string' ||
      typeof parsed.secondsLeft !== 'number' ||
      typeof parsed.savedAtMs !== 'number'
    ) {
      storage.removeItem(POMODORO_RUNTIME_STORAGE_KEY);
      return null;
    }
    return rehydratePomodoroDraft(parsed, nowMs);
  } catch {
    try {
      storage.removeItem(POMODORO_RUNTIME_STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

export function savePomodoroRuntimeDraft(draft: PomodoroRuntimeDraft): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    storage.setItem(POMODORO_RUNTIME_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearPomodoroRuntimeDraft(): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.removeItem(POMODORO_RUNTIME_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function rehydrateQuizDraft(
  draft: QuizRuntimeDraft,
  nowMs: number = Date.now()
): QuizRuntimeDraft {
  if (draft.isPaused) {
    return draft;
  }
  const rawDelta = Math.floor((nowMs - draft.savedAtMs) / 1000);
  const deltaSec = Number.isFinite(rawDelta) && rawDelta > 0 ? Math.min(rawDelta, 6 * 3600) : 0;
  if (deltaSec <= 0) {
    return draft;
  }
  const consumed = Math.min(Math.max(0, draft.secondsLeft), deltaSec);
  return {
    ...draft,
    secondsLeft: Math.max(0, draft.secondsLeft - deltaSec),
    elapsedSeconds: draft.elapsedSeconds + consumed,
    savedAtMs: nowMs,
  };
}

export function loadQuizRuntimeDraft(nowMs: number = Date.now()): QuizRuntimeDraft | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(QUIZ_RUNTIME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QuizRuntimeDraft | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.quizSnapshot ||
      !Array.isArray(parsed.quizSnapshot.questions) ||
      parsed.quizSnapshot.questions.length === 0 ||
      typeof parsed.savedAtMs !== 'number'
    ) {
      storage.removeItem(QUIZ_RUNTIME_STORAGE_KEY);
      return null;
    }
    return rehydrateQuizDraft(parsed, nowMs);
  } catch {
    try {
      storage.removeItem(QUIZ_RUNTIME_STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

export function saveQuizRuntimeDraft(draft: QuizRuntimeDraft): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    storage.setItem(QUIZ_RUNTIME_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearQuizRuntimeDraft(): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.removeItem(QUIZ_RUNTIME_STORAGE_KEY);
  } catch {
    // ignore
  }
}

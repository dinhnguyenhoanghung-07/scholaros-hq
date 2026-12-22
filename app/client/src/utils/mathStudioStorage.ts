export interface MathExamSession {
  examId: string;
  startedAt: string;
  deadlineMs: number;
  durationMinutes: number;
  mcqResponses: Record<string, number>;
  essayNotes: Record<string, string>;
  essayRubricChecks: Record<string, boolean[]>;
  flaggedIds: string[];
  submitted: boolean;
  submittedAt?: string;
  submissionId?: string;
}

export interface MathEssayAttempt {
  attemptId: string;
  submittedAt: string;
  maxHintLevel: number;
  assisted: boolean;
  rubricChecks: boolean[];
  score: number;
  maxScore: number;
  note?: string;
}

export interface MathStudioState {
  version: 1;
  activeExam: MathExamSession | null;
  examHistory: MathExamSession[];
  essayAttemptsByProblem: Record<string, MathEssayAttempt[]>;
  formulaMastery: Record<string, 'again' | 'hard' | 'good' | 'easy'>;
  pinnedFormulaIds: string[];
}

export const MATH101_STUDIO_LS_KEY = 'scholaros_math101_studio_v1';
export const MATH201_STUDIO_LS_KEY = 'scholaros_math201_studio_v1';
export const CPP_SEMESTER_MODE_LS_KEY = 'scholaros_cpp_semester_mode_v1';
export const CPP_BRIDGE_EXAM_LS_KEY = 'scholaros_cpp_bridge_exam_v1';

function createEmptyMathStudioState(): MathStudioState {
  return {
    version: 1,
    activeExam: null,
    examHistory: [],
    essayAttemptsByProblem: {},
    formulaMastery: {},
    pinnedFormulaIds: [],
  };
}

export function loadMathStudioState(key: string = MATH101_STUDIO_LS_KEY): MathStudioState {
  if (typeof window === 'undefined') return createEmptyMathStudioState();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createEmptyMathStudioState();
    const parsed = JSON.parse(raw) as Partial<MathStudioState>;
    if (!parsed || typeof parsed !== 'object') return createEmptyMathStudioState();
    return {
      version: 1,
      activeExam: parsed.activeExam ?? null,
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      essayAttemptsByProblem:
        parsed.essayAttemptsByProblem && typeof parsed.essayAttemptsByProblem === 'object'
          ? parsed.essayAttemptsByProblem
          : {},
      formulaMastery:
        parsed.formulaMastery && typeof parsed.formulaMastery === 'object'
          ? parsed.formulaMastery
          : {},
      pinnedFormulaIds: Array.isArray(parsed.pinnedFormulaIds) ? parsed.pinnedFormulaIds : [],
    };
  } catch {
    return createEmptyMathStudioState();
  }
}

export function saveMathStudioState(
  state: MathStudioState,
  key: string = MATH101_STUDIO_LS_KEY
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // ignore storage quota errors safely
  }
}

export function recordEssayAttemptImmutable(
  state: MathStudioState,
  problemId: string,
  attempt: Omit<MathEssayAttempt, 'attemptId' | 'submittedAt' | 'assisted'>
): MathStudioState {
  const existing = state.essayAttemptsByProblem[problemId] ?? [];
  const nextAttempt: MathEssayAttempt = {
    ...attempt,
    attemptId: `${problemId}-${Date.now()}-${existing.length + 1}`,
    submittedAt: new Date().toISOString(),
    assisted: attempt.maxHintLevel > 0,
  };
  return {
    ...state,
    essayAttemptsByProblem: {
      ...state.essayAttemptsByProblem,
      [problemId]: [...existing, nextAttempt],
    },
  };
}

export function finalizeExamSessionOnce(
  state: MathStudioState,
  finalSession: MathExamSession
): MathStudioState {
  if (state.examHistory.some((h) => h.submissionId && h.submissionId === finalSession.submissionId)) {
    return { ...state, activeExam: null };
  }
  const submissionId =
    finalSession.submissionId || `sub-${finalSession.examId}-${finalSession.startedAt}`;
  const sealed: MathExamSession = {
    ...finalSession,
    submitted: true,
    submittedAt: finalSession.submittedAt || new Date().toISOString(),
    submissionId,
  };
  return {
    ...state,
    activeExam: null,
    examHistory: [sealed, ...state.examHistory].slice(0, 20),
  };
}

export type CppRoadmapMode = 'all' | 'semester';

export function loadCppRoadmapMode(): CppRoadmapMode {
  if (typeof window === 'undefined') return 'all';
  try {
    return window.localStorage.getItem(CPP_SEMESTER_MODE_LS_KEY) === 'semester'
      ? 'semester'
      : 'all';
  } catch {
    return 'all';
  }
}

export function saveCppRoadmapMode(mode: CppRoadmapMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CPP_SEMESTER_MODE_LS_KEY, mode);
  } catch {
    // ignore
  }
}

export interface CppBridgeExamState {
  active: boolean;
  packId: 'p01_p02' | 'p01_n15_n16';
  startedAt: string;
  deadlineMs: number;
  drafts: Record<string, string>;
  submitted: boolean;
  submittedAt?: string;
}

export function loadCppBridgeExamState(): CppBridgeExamState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CPP_BRIDGE_EXAM_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CppBridgeExamState;
    return parsed && typeof parsed.deadlineMs === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCppBridgeExamState(state: CppBridgeExamState | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!state) window.localStorage.removeItem(CPP_BRIDGE_EXAM_LS_KEY);
    else window.localStorage.setItem(CPP_BRIDGE_EXAM_LS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

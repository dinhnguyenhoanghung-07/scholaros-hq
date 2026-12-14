export const MASTERY_THRESHOLDS = {
  ATTEMPTED_MIN_RATIO: 0.6,
  QUIZ_PASS_MIN_RATIO: 0.8,
  HOLISTIC_MIN_DISTINCT_DAYS: 5,
  HOLISTIC_TRANSFER_MIN_RATIO: 0.8,
} as const;

export type HonestMasteryState =
  | 'not_started'
  | 'read'
  | 'attempted'
  | 'quiz_passed'
  | 'verified_ac'
  | 'applied_d7';

export const MASTERY_STATE_META: Record<
  HonestMasteryState,
  { label: string; shortLabel: string; rank: number }
> = {
  not_started: { label: 'Chưa học', shortLabel: 'Chưa học', rank: 0 },
  read: { label: 'Đã đọc', shortLabel: 'Đã đọc', rank: 1 },
  attempted: { label: 'Tự thử (≥60%)', shortLabel: 'Tự thử', rank: 2 },
  quiz_passed: { label: 'Quiz đạt (≥80%)', shortLabel: 'Quiz đạt', rank: 3 },
  verified_ac: { label: 'AC thật từ Judge', shortLabel: 'AC thật', rank: 4 },
  applied_d7: { label: 'Vận dụng D+7', shortLabel: 'Vận dụng', rank: 5 },
};

export interface ComputeMasteryInput {
  hasRead?: boolean;
  quizCorrectCount?: number;
  quizTotalCount?: number;
  hasCodeRequirement?: boolean;
  codeVerifiedAc?: boolean;
  isHolistic?: boolean;
  holisticDistinctDays?: number;
  holisticTransferPassed?: boolean;
}

export interface HonestMasteryResult {
  state: HonestMasteryState;
  meta: { label: string; shortLabel: string; rank: number };
  quizRatio: number;
  unlockedGuidedPractice: boolean;
  quizPassed: boolean;
  meetsCompletionBar: boolean;
}

export function computeHonestLessonMastery(
  input: ComputeMasteryInput
): HonestMasteryResult {
  const total = input.quizTotalCount ?? 0;
  const correct = input.quizCorrectCount ?? 0;
  const quizRatio = total > 0 ? Math.max(0, Math.min(1, correct / total)) : 0;

  const unlockedGuidedPractice =
    total > 0 && quizRatio >= MASTERY_THRESHOLDS.ATTEMPTED_MIN_RATIO;
  const quizPassed = total > 0 && quizRatio >= MASTERY_THRESHOLDS.QUIZ_PASS_MIN_RATIO;

  let state: HonestMasteryState = 'not_started';
  let meetsCompletionBar = false;

  if (input.isHolistic) {
    const distinctDays = input.holisticDistinctDays ?? 0;
    if (
      quizPassed &&
      distinctDays >= MASTERY_THRESHOLDS.HOLISTIC_MIN_DISTINCT_DAYS &&
      input.holisticTransferPassed === true
    ) {
      state = 'applied_d7';
      meetsCompletionBar = true;
    } else if (quizPassed) {
      state = 'quiz_passed';
      meetsCompletionBar = false;
    } else if (unlockedGuidedPractice) {
      state = 'attempted';
    } else if (input.hasRead) {
      state = 'read';
    }
  } else if (input.hasCodeRequirement) {
    if (quizPassed && input.codeVerifiedAc === true) {
      state = 'verified_ac';
      meetsCompletionBar = true;
    } else if (quizPassed) {
      state = 'quiz_passed';
      meetsCompletionBar = false;
    } else if (unlockedGuidedPractice || input.codeVerifiedAc === true) {
      state = 'attempted';
    } else if (input.hasRead) {
      state = 'read';
    }
  } else {
    if (quizPassed) {
      state = 'quiz_passed';
      meetsCompletionBar = true;
    } else if (unlockedGuidedPractice) {
      state = 'attempted';
    } else if (input.hasRead) {
      state = 'read';
    }
  }

  return {
    state,
    meta: MASTERY_STATE_META[state],
    quizRatio,
    unlockedGuidedPractice,
    quizPassed,
    meetsCompletionBar,
  };
}

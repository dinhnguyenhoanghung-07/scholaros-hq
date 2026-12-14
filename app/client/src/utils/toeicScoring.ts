export interface ToeicScoreableQuestion {
  id: string;
  part: number;
  correctIndex: number;
}

export interface ToeicPartBreakdownEntry {
  correct: number;
  total: number;
}

export interface HonestToeicTestResult {
  answeredCount: number;
  correctCount: number;
  totalCount: number;
  partBreakdown: Record<number, ToeicPartBreakdownEntry>;
  canSubmit: boolean;
}

/**
 * Computes honest TOEIC scoring per Part:
 * every assigned question in a Part ALWAYS contributes to that Part's `total`
 * denominator (never dividing only by answered questions), and 0-answer attempts
 * are flagged `canSubmit: false`.
 */
export function computeHonestToeicTestResult(
  questions: ReadonlyArray<ToeicScoreableQuestion>,
  answers: Record<string, number>
): HonestToeicTestResult {
  const partBreakdown: Record<number, ToeicPartBreakdownEntry> = {};
  let answeredCount = 0;
  let correctCount = 0;

  for (const q of questions) {
    if (!partBreakdown[q.part]) {
      partBreakdown[q.part] = { correct: 0, total: 0 };
    }
    partBreakdown[q.part].total += 1;

    const picked = answers[q.id];
    if (typeof picked === 'number') {
      answeredCount += 1;
      if (picked === q.correctIndex) {
        correctCount += 1;
        partBreakdown[q.part].correct += 1;
      }
    }
  }

  return {
    answeredCount,
    correctCount,
    totalCount: questions.length,
    partBreakdown,
    canSubmit: answeredCount > 0,
  };
}

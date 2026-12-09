import { Flashcard, SM2Rating } from '../types';

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function isCardDue(card: Flashcard, todayStr = getTodayDateStr()): boolean {
  return card.nextReview <= todayStr;
}

/**
 * Full SM-2 Spaced Repetition calculation
 * Ratings:
 *  1 = Quên (Again) -> reset reps, increment lapses, interval = 1 day (or same-day relearn)
 *  2 = Khó (Hard)   -> small interval growth, slight EF penalty
 *  3 = Tốt (Good)   -> standard SM-2 progression (1 -> 6 -> interval * EF)
 *  4 = Dễ (Easy)    -> accelerated progression + EF boost
 */
export function calculateSM2(
  card: Pick<Flashcard, 'interval' | 'easeFactor' | 'repetitions' | 'lapses'>,
  rating: SM2Rating,
  todayStr = getTodayDateStr()
): {
  interval: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  nextReview: string;
  previewLabel: string;
} {
  let { interval, easeFactor, repetitions, lapses } = card;

  // Map 1..4 to SM-2 quality q in 0..5
  const qMap: Record<SM2Rating, number> = {
    1: 1,
    2: 3,
    3: 4,
    4: 5,
  };
  const q = qMap[rating];

  if (rating === 1) {
    // Forgot
    repetitions = 0;
    lapses += 1;
    interval = 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    return {
      interval,
      easeFactor,
      repetitions,
      lapses,
      nextReview: todayStr, // Re-queue immediately / today
      previewLabel: 'Ôn lại hôm nay',
    };
  }

  // Standard SM-2 ease factor update
  const newEF = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(1.3, Number(newEF.toFixed(2)));

  if (rating === 2) {
    // Hard
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 3;
    } else {
      interval = Math.max(1, Math.round(interval * 1.2));
    }
    repetitions += 1;
  } else if (rating === 3) {
    // Good
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.max(1, Math.round(interval * easeFactor));
    }
    repetitions += 1;
  } else {
    // Easy (4)
    if (repetitions === 0) {
      interval = 4;
    } else if (repetitions === 1) {
      interval = 10;
    } else {
      interval = Math.max(2, Math.round(interval * easeFactor * 1.3));
    }
    repetitions += 1;
  }

  const nextReview = addDaysToDateStr(todayStr, interval);
  return {
    interval,
    easeFactor,
    repetitions,
    lapses,
    nextReview,
    previewLabel: formatIntervalVi(interval),
  };
}

export function formatIntervalVi(days: number): string {
  if (days <= 0) return 'Hôm nay';
  if (days === 1) return '1 ngày';
  if (days < 30) return `${days} ngày`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} tháng`;
  const years = (days / 365).toFixed(1).replace(/\.0$/, '');
  return `${years} năm`;
}

import type { CurriculumLesson } from './curriculumData';
import { CALCULUS_PART1_LESSONS } from './calculusPart1Data';
import { CALCULUS_PART2_LESSONS } from './calculusPart2Data';

/**
 * MATH101 — Toán cao cấp (6 chương C01–C06, phủ đủ 38 mục lớn theo ScholarOS-ToanCaoCap-v1.0.md
 * đã thống nhất với ChatGPT và được Gemini Neon Cao phản biện P0/P1/P2).
 *
 * Quy ước cứng được giữ nguyên:
 * - C01: Bỏ mục tổng 2π & tuần hoàn; nhân ba CHỈ gồm sin và cos.
 * - C03: KHÔNG đặt tích phân kép tại đây.
 * - C05: Gắn nhãn "Giảng viên bổ sung" cho định luật nguội dần Newton; giữ chú thích biên tập 9.2.2–9.2.3.
 * - C06: Giữ mục 6.9.6 · Bài tập ứng dụng của ma trận trong chương chính.
 */
export const CALCULUS_CURRICULUM_LESSONS: CurriculumLesson[] = [
  ...CALCULUS_PART1_LESSONS,
  ...CALCULUS_PART2_LESSONS,
].sort((a, b) => a.order - b.order);

export const CALCULUS_SPEC_SUMMARY = {
  version: 'v1.0-r28-k26-001',
  chapters: 6,
  textbookMajorSections: 38,
  mvpLessons: CALCULUS_CURRICULUM_LESSONS.length,
  goalScoreOutOf10: 9,
  suggestedEssayRubricPoints: 2,
} as const;

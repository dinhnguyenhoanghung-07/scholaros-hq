import type { ActiveTab, ExamCountdown, SubjectItem } from '../types';
import type { ResumeTarget } from '../features/today/todaySummary';

export type DailyPlanStepId = 'recall' | 'deep_lesson' | 'practice';

export interface DailyStudyPlanStep {
  id: DailyPlanStepId;
  order: 1 | 2 | 3;
  minutes: number;
  phaseLabel: string;
  title: string;
  detail: string;
  ctaLabel: string;
  targetTab: ActiveTab;
  subjectId?: string;
  lessonId?: string;
  badgeText?: string;
}

export interface DailyStudyPlan {
  dateStr: string;
  totalMinutes: number;
  priorityExamLabel: string | null;
  steps: [DailyStudyPlanStep, DailyStudyPlanStep, DailyStudyPlanStep];
}

export const DAILY_PLAN_DONE_STORAGE_KEY = 'scholaros_daily_plan_done_v1';

interface StoredDailyPlanDone {
  date: string;
  completedIds: DailyPlanStepId[];
}

export function buildDailyStudyPlan(params: {
  dateStr: string;
  dueCardsCount: number;
  unresolvedMistakesCount: number;
  nearestExam: (ExamCountdown & { daysLeft: number }) | null;
  resumeTarget: ResumeTarget;
  subjects: SubjectItem[];
}): DailyStudyPlan {
  const {
    dateStr,
    dueCardsCount,
    unresolvedMistakesCount,
    nearestExam,
    resumeTarget,
    subjects,
  } = params;

  // Step 1 (~5 min): Active Recall warm-up (SM-2 due cards -> mistakes -> gentle focus kick)
  const step1: DailyStudyPlanStep =
    dueCardsCount > 0
      ? {
          id: 'recall',
          order: 1,
          minutes: 5,
          phaseLabel: 'Khởi động trí nhớ',
          title: `Ôn ${Math.min(8, dueCardsCount)} thẻ SM-2 đến hạn`,
          detail:
            dueCardsCount > 8
              ? `Đang có ${dueCardsCount} thẻ chờ ôn — làm nhanh 8 thẻ đầu để kích hoạt trí nhớ dài hạn.`
              : 'Lật nhanh các thẻ đến hạn hôm nay trước khi nạp kiến thức mới.',
          ctaLabel: 'Ôn thẻ ngay',
          targetTab: 'flashcards',
          badgeText: `${dueCardsCount} đến hạn`,
        }
      : unresolvedMistakesCount > 0
        ? {
            id: 'recall',
            order: 1,
            minutes: 5,
            phaseLabel: 'Khởi động trí nhớ',
            title: `Vá ${Math.min(2, unresolvedMistakesCount)} câu trong Sổ lỗi sai`,
            detail: 'Chạm lại lỗi cũ trước khi học mới giúp não tránh rơi lại đúng cái bẫy đó.',
            ctaLabel: 'Vá lỗi ngay',
            targetTab: 'quiz',
            badgeText: `${unresolvedMistakesCount} lỗi mở`,
          }
        : {
            id: 'recall',
            order: 1,
            minutes: 5,
            phaseLabel: 'Khởi động trí nhớ',
            title: 'Làm 1 câu đố nhanh trong Điều mới hôm nay',
            detail: 'Hôm nay anh không bị tồn thẻ hay lỗi sai — làm nhẹ 1 phút khởi động não rồi vào bài nhé.',
            ctaLabel: 'Xem Sổ tay',
            targetTab: 'notes',
            badgeText: 'Sạch nợ ôn',
          };

  // Step 2 (~15 min): Deep study block prioritized by nearest upcoming exam
  const examSubject =
    nearestExam && nearestExam.subjectId
      ? subjects.find((s) => s.id === nearestExam.subjectId)
      : undefined;

  const priorityExamLabel = nearestExam
    ? nearestExam.daysLeft === 0
      ? `${nearestExam.title} · Thi hôm nay`
      : `${nearestExam.title} · Còn ${nearestExam.daysLeft} ngày`
    : null;

  const step2: DailyStudyPlanStep =
    examSubject && nearestExam && nearestExam.daysLeft <= 14 && resumeTarget.subjectId !== examSubject.id
      ? {
          id: 'deep_lesson',
          order: 2,
          minutes: 15,
          phaseLabel: 'Ưu tiên gần thi',
          title: `Học sâu ${examSubject.name}`,
          detail:
            nearestExam.daysLeft === 0
              ? 'Hôm nay thi môn này — rà nhanh công thức cốt lõi và các bẫy hay nhầm.'
              : `Còn ${nearestExam.daysLeft} ngày đến kỳ thi (${nearestExam.format || 'ôn trọng tâm'}).`,
          ctaLabel: 'Mở môn gần thi',
          targetTab: 'subjects',
          subjectId: examSubject.id,
          badgeText:
            nearestExam.daysLeft === 0 ? 'Thi hôm nay' : `Còn ${nearestExam.daysLeft} ngày`,
        }
      : {
          id: 'deep_lesson',
          order: 2,
          minutes: 15,
          phaseLabel: 'Học sâu trọng tâm',
          title: resumeTarget.title,
          detail: resumeTarget.subtitle,
          ctaLabel: resumeTarget.ctaLabel,
          targetTab: resumeTarget.targetTab,
          subjectId: resumeTarget.subjectId,
          lessonId: resumeTarget.lessonId,
          badgeText: priorityExamLabel ? 'Bám lịch thi' : resumeTarget.badgeText,
        };

  // Step 3 (~10 min): Consolidation / Practice check
  const isCppPriority =
    examSubject?.code?.toUpperCase() === 'CS101' ||
    resumeTarget.subjectId === 'subj-cpp' ||
    (nearestExam?.courseCode || '').toUpperCase() === 'CS101';

  const step3: DailyStudyPlanStep =
    unresolvedMistakesCount > 0 && step1.targetTab !== 'quiz'
      ? {
          id: 'practice',
          order: 3,
          minutes: 10,
          phaseLabel: 'Củng cố & Tự kiểm',
          title: `Vá ${Math.min(3, unresolvedMistakesCount)} lỗi sai & làm Quiz ngắn`,
          detail: 'Biến lỗ hổng cũ thành phản xạ chắc tay trước khi kết thúc phiên 30 phút.',
          ctaLabel: 'Mở Sổ lỗi sai',
          targetTab: 'quiz',
          badgeText: `${unresolvedMistakesCount} lỗi mở`,
        }
      : isCppPriority
        ? {
            id: 'practice',
            order: 3,
            minutes: 10,
            phaseLabel: 'Thực hành chốt bài',
            title: 'Luyện 1 bài C++ / Bộ đề Mảng',
            detail: 'Tự gõ và chạy test case trên code thật giúp nhớ thuật toán gấp nhiều lần đọc lý thuyết.',
            ctaLabel: 'Mở Luyện tập',
            targetTab: 'subjects',
            subjectId: 'subj-cpp',
            badgeText: 'Thực hành',
          }
        : {
            id: 'practice',
            order: 3,
            minutes: 10,
            phaseLabel: 'Củng cố & Tự kiểm',
            title: 'Giải thích ngược lại với Em (Feynman)',
            detail: 'Tóm tắt lại 3 ý chính vừa học — nhờ Em đặt 2 câu hỏi kiểm tra độ chắc.',
            ctaLabel: 'Hỏi Em kiểm tra',
            targetTab: 'tutor',
            badgeText: 'Feynman',
          };

  return {
    dateStr,
    totalMinutes: step1.minutes + step2.minutes + step3.minutes,
    priorityExamLabel,
    steps: [step1, step2, step3],
  };
}

export function loadDailyPlanDoneIds(dateStr: string): DailyPlanStepId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DAILY_PLAN_DONE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StoredDailyPlanDone>;
    if (parsed.date !== dateStr || !Array.isArray(parsed.completedIds)) return [];
    return parsed.completedIds.filter(
      (id): id is DailyPlanStepId => id === 'recall' || id === 'deep_lesson' || id === 'practice'
    );
  } catch {
    return [];
  }
}

export function saveDailyPlanDoneIds(dateStr: string, completedIds: DailyPlanStepId[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(completedIds));
    const payload: StoredDailyPlanDone = { date: dateStr, completedIds: unique };
    window.localStorage.setItem(DAILY_PLAN_DONE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
}

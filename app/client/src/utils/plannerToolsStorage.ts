import { DomainId, ExamCountdown, GpaCourse } from '../types';
import { createSeedFinalExams } from '../data/seedData';
import { getTodayDateStr } from './sm2';

const GPA_STORAGE_KEY = 'scholaros_gpa_v1';
const EXAMS_STORAGE_KEY = 'scholaros_exams_v1';
export const EXAMS_FINAL5_MIGRATION_KEY = 'scholaros_exams_final5_migrated_v1';
export const GPA_UPDATED_EVENT = 'scholaros-gpa-updated';

export interface GradeConversion {
  letter: 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D+' | 'D' | 'F';
  gpa4: number;
}

export function score10ToGrade(score10: number): GradeConversion {
  const s = Math.max(0, Math.min(10, Number.isFinite(score10) ? score10 : 0));
  if (s >= 9.0) return { letter: 'A+', gpa4: 4.0 };
  if (s >= 8.5) return { letter: 'A', gpa4: 4.0 };
  if (s >= 8.0) return { letter: 'B+', gpa4: 3.5 };
  if (s >= 7.0) return { letter: 'B', gpa4: 3.0 };
  if (s >= 6.5) return { letter: 'C+', gpa4: 2.5 };
  if (s >= 5.5) return { letter: 'C', gpa4: 2.0 };
  if (s >= 5.0) return { letter: 'D+', gpa4: 1.5 };
  if (s >= 4.0) return { letter: 'D', gpa4: 1.0 };
  return { letter: 'F', gpa4: 0.0 };
}

export function getAcademicStanding(
  gpa4: number,
  hasCourses = true
): {
  label: string;
  tone: 'excellent' | 'good' | 'fair' | 'average' | 'low';
} {
  if (!hasCourses) return { label: 'Chưa có môn tính điểm', tone: 'average' };
  if (gpa4 >= 3.6) return { label: 'Xuất sắc', tone: 'excellent' };
  if (gpa4 >= 3.2) return { label: 'Giỏi', tone: 'good' };
  if (gpa4 >= 2.5) return { label: 'Khá', tone: 'fair' };
  if (gpa4 >= 2.0) return { label: 'Trung bình', tone: 'average' };
  return { label: 'Cần cố gắng', tone: 'low' };
}

export function createSeedGpaCourses(): GpaCourse[] {
  return [];
}

export function loadGpaCourses(): GpaCourse[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GPA_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(GPA_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is GpaCourse =>
        Boolean(c && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.credits === 'number' && typeof c.score10 === 'number')
    );
  } catch {
    return [];
  }
}

function dispatchGpaUpdated(courses: GpaCourse[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent<GpaCourse[]>(GPA_UPDATED_EVENT, { detail: courses }));
  } catch {
    // ignore
  }
}

export function saveGpaCourses(courses: GpaCourse[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GPA_STORAGE_KEY, JSON.stringify(courses));
  } catch {
    // ignore quota issues
  }
  dispatchGpaUpdated(courses);
}

export function resetGpaCourses(): GpaCourse[] {
  saveGpaCourses([]);
  return [];
}

export function subscribeGpaCourses(listener: (courses: GpaCourse[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleCustom = (event: Event) => {
    const custom = event as CustomEvent<GpaCourse[]>;
    if (Array.isArray(custom.detail)) {
      listener(custom.detail);
    } else {
      listener(loadGpaCourses());
    }
  };
  const handleStorage = (event: StorageEvent) => {
    if (event.key === GPA_STORAGE_KEY) {
      listener(loadGpaCourses());
    }
  };
  window.addEventListener(GPA_UPDATED_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(GPA_UPDATED_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

export function createSeedExams(): ExamCountdown[] {
  return createSeedFinalExams();
}

function sanitizeLoadedExams(rawList: unknown[]): { exams: ExamCountdown[]; changed: boolean } {
  let changed = false;
  const exams = rawList
    .filter(
      (e): e is ExamCountdown =>
        Boolean(
          e &&
            typeof (e as ExamCountdown).id === 'string' &&
            typeof (e as ExamCountdown).title === 'string' &&
            typeof (e as ExamCountdown).date === 'string'
        )
    )
    .map((e) => {
      let next: ExamCountdown = {
        ...e,
        readiness:
          typeof e.readiness === 'number' && Number.isFinite(e.readiness)
            ? Math.max(0, Math.min(100, Math.round(e.readiness)))
            : undefined,
      };
      const isEng101 =
        e.id === 'exam-final-eng101' ||
        (e.courseCode || '').trim().toUpperCase() === 'ENG101';
      if (
        isEng101 &&
        (/ielts/i.test(e.targetScore || '') || e.title.trim() === 'Tiếng Anh học thuật')
      ) {
        changed = true;
        next = {
          ...next,
          title: 'Tiếng Anh TOEIC (0 → 800+)',
          format: 'Listening (45p) · Reading (75p) — 200 câu',
          targetScore: '800+ TOEIC',
        };
      }
      return next;
    });
  return { exams, changed };
}

export function loadExams(): ExamCountdown[] {
  if (typeof window === 'undefined') return createSeedExams();
  try {
    const raw = window.localStorage.getItem(EXAMS_STORAGE_KEY);
    const migrated = window.localStorage.getItem(EXAMS_FINAL5_MIGRATION_KEY) === '1';

    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const validOnly = parsed.filter(
            (item): item is ExamCountdown =>
              Boolean(item && typeof item === 'object' && typeof (item as ExamCountdown).id === 'string' && typeof (item as ExamCountdown).title === 'string')
          );
          const { exams, changed } = sanitizeLoadedExams(validOnly);
          if (!migrated) {
            try {
              window.localStorage.setItem(EXAMS_FINAL5_MIGRATION_KEY, '1');
            } catch {
              // Ignore quota
            }
          }
          if (changed || validOnly.length !== parsed.length) {
            saveExams(exams);
          }
          return exams;
        }
      } catch {
        // Corrupt exams JSON — do not overwrite silently; fall through to default only if unparseable
      }
    }

    if (!migrated) {
      const seed = createSeedExams();
      try {
        window.localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(seed));
        window.localStorage.setItem(EXAMS_FINAL5_MIGRATION_KEY, '1');
      } catch {
        // Ignore quota
      }
      return seed;
    }

    const seed = createSeedExams();
    try {
      window.localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Ignore quota
    }
    return seed;
  } catch {
    return createSeedExams();
  }
}

export function resetExamsToFinal5Defaults(): ExamCountdown[] {
  const seed = createSeedExams();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(seed));
      window.localStorage.setItem(EXAMS_FINAL5_MIGRATION_KEY, '1');
    } catch {
      // ignore quota issues
    }
  }
  return seed;
}

export function saveExams(exams: ExamCountdown[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(exams));
  } catch {
    // ignore quota issues
  }
}

export function resetExamsReadiness(exams: ExamCountdown[]): ExamCountdown[] {
  const zeroed = exams.map((exam) => ({
    ...exam,
    readiness: 0,
  }));
  saveExams(zeroed);
  return zeroed;
}

export function getDaysUntilDate(targetDateStr: string, fromDateStr = getTodayDateStr()): number {
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  if (!ty || !tm || !td || !fy || !fm || !fd) return 999;
  const targetMs = Date.UTC(ty, tm - 1, td);
  const fromMs = Date.UTC(fy, fm - 1, fd);
  return Math.round((targetMs - fromMs) / 86400000);
}

export function sortExamsNearestFirst(exams: ExamCountdown[]): ExamCountdown[] {
  return [...exams].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return (a.time || '').localeCompare(b.time || '');
  });
}

export function getNearestUpcomingExam(exams: ExamCountdown[]): (ExamCountdown & { daysLeft: number }) | null {
  const today = getTodayDateStr();
  const upcoming = sortExamsNearestFirst(exams)
    .map((exam) => ({ ...exam, daysLeft: getDaysUntilDate(exam.date, today) }))
    .filter((exam) => exam.daysLeft >= 0);
  return upcoming[0] || null;
}

export const DEFAULT_EXAM_DOMAIN: DomainId = 'exam';

import type { ActiveTab, SubjectItem } from '../../types';

export interface ResumeCurriculumLesson {
  id: string;
  trackId: string;
  title: string;
  chapterTitle?: string;
  estimatedMinutes?: number;
}

export interface ResumeTarget {
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetTab: ActiveTab;
  subjectId?: string;
  lessonId?: string;
  badgeText?: string;
}

export function computeResumeTarget(params: {
  subjects: readonly SubjectItem[];
  completedCurriculumIds: readonly string[];
  curriculumLessons: readonly ResumeCurriculumLesson[];
  dueCardsCount: number;
  unresolvedMistakesCount: number;
}): ResumeTarget {
  const completedSet = new Set(params.completedCurriculumIds);

  const lessonsByTrack = new Map<string, ResumeCurriculumLesson[]>();
  for (const lesson of params.curriculumLessons) {
    const bucket = lessonsByTrack.get(lesson.trackId) || [];
    bucket.push(lesson);
    lessonsByTrack.set(lesson.trackId, bucket);
  }

  let firstIncompleteSubject: {
    subject: SubjectItem;
    nextLesson: ResumeCurriculumLesson;
    doneCount: number;
    totalCount: number;
  } | null = null;

  for (const subject of params.subjects) {
    if (!subject.curriculumTrackId) continue;
    const lessons = lessonsByTrack.get(subject.curriculumTrackId);
    if (!lessons || lessons.length === 0) continue;

    const doneCount = lessons.filter((l) => completedSet.has(l.id)).length;
    const nextLesson = lessons.find((l) => !completedSet.has(l.id));
    if (!nextLesson) continue;

    if (doneCount > 0) {
      return buildLessonResumeTarget(subject, nextLesson, doneCount, lessons.length);
    }
    if (!firstIncompleteSubject) {
      firstIncompleteSubject = {
        subject,
        nextLesson,
        doneCount,
        totalCount: lessons.length,
      };
    }
  }

  if (firstIncompleteSubject) {
    return buildLessonResumeTarget(
      firstIncompleteSubject.subject,
      firstIncompleteSubject.nextLesson,
      firstIncompleteSubject.doneCount,
      firstIncompleteSubject.totalCount
    );
  }

  if (params.dueCardsCount > 0) {
    return {
      title: `Ôn ${params.dueCardsCount} thẻ SM-2 đến hạn`,
      subtitle: 'Giữ vững trí nhớ dài hạn trước khi học bài mới',
      ctaLabel: 'Ôn thẻ ngay',
      targetTab: 'flashcards',
    };
  }

  if (params.unresolvedMistakesCount > 0) {
    return {
      title: `Vá ${params.unresolvedMistakesCount} lỗi sai đang mở`,
      subtitle: 'Ôn lại câu từng sai để khóa chặt điểm yếu',
      ctaLabel: 'Mở Sổ lỗi sai',
      targetTab: 'quiz',
    };
  }

  return {
    title: 'Khám phá lộ trình Giáo trình',
    subtitle: 'Chọn môn C++, TOEIC hoặc Phát triển toàn diện để bắt đầu',
    ctaLabel: 'Mở Giáo trình',
    targetTab: 'subjects',
  };
}

function buildLessonResumeTarget(
  subject: SubjectItem,
  nextLesson: ResumeCurriculumLesson,
  doneCount: number,
  totalCount: number
): ResumeTarget {
  const parts = [subject.name];
  if (nextLesson.chapterTitle) parts.push(nextLesson.chapterTitle);
  if (nextLesson.estimatedMinutes) parts.push(`~${nextLesson.estimatedMinutes} phút`);

  return {
    title: nextLesson.title,
    subtitle: parts.join(' · '),
    ctaLabel: 'Học tiếp bài này',
    targetTab: 'subjects',
    subjectId: subject.id,
    lessonId: nextLesson.id,
    badgeText: `${doneCount}/${totalCount} bài`,
  };
}

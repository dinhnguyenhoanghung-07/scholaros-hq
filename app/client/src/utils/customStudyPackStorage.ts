import { DomainId, Note } from '../types';
import { getTodayDateStr } from './sm2';

export interface CustomStudyWorkedExample {
  title: string;
  problem: string;
  steps: string[];
  answer: string;
}

export interface CustomStudyMindmapNode {
  label: string;
  children: string[];
}

export interface CustomStudyFormulaItem {
  name: string;
  formula: string;
  usage: string;
}

export type CustomStudyExerciseDifficulty = 'easy' | 'medium' | 'hard';

export interface CustomStudyPracticeExercise {
  id: string;
  title?: string;
  difficulty: CustomStudyExerciseDifficulty;
  prompt: string;
  hint: string;
  detailedSolution: string;
}

export interface CustomImportedLesson {
  id: string;
  subjectId: string;
  subjectName: string;
  title: string;
  chapterLabel?: string;
  summary: string;
  keyConcepts: string[];
  coreMarkdown: string;
  workedExamples: CustomStudyWorkedExample[];
  commonPitfalls: string[];
  mindmapNodes: CustomStudyMindmapNode[];
  formulaSheet?: CustomStudyFormulaItem[];
  practiceExercises?: CustomStudyPracticeExercise[];
  noteSummaryMarkdown?: string;
  sourceFileName?: string;
  sourceFiles?: string[];
  sourceUrl?: string;
  generatedModel?: string;
  estimatedMinutes: number;
  completed: boolean;
  completedAt?: string;
  treePointsRewarded?: boolean;
  flashcardsCount?: number;
  quizCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PendingStudyPackNotePayload {
  id: string;
  title: string;
  domain: DomainId;
  tags: string[];
  content: string;
  pinned?: boolean;
  subjectId?: string;
  createdAt: string;
  updatedAt: string;
}

export const CUSTOM_LESSONS_STORAGE_KEY = 'scholaros_custom_lessons_v1';
export const CUSTOM_LESSONS_UPDATED_EVENT = 'scholaros:lessons-updated';
export const PENDING_STUDY_PACK_NOTES_KEY = 'scholaros_pending_studypack_notes_v1';
export const PENDING_STUDY_PACK_NOTE_EVENT = 'scholaros:pending-studypack-note';

function emitLessonsUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(CUSTOM_LESSONS_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch restrictions
  }
}

function sanitizeFormulaSheet(raw: unknown): CustomStudyFormulaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      name: typeof item.name === 'string' ? item.name.trim() : '',
      formula: typeof item.formula === 'string' ? item.formula.trim() : '',
      usage: typeof item.usage === 'string' ? item.usage.trim() : '',
    }))
    .filter((item) => item.name.length > 0 || item.formula.length > 0);
}

function sanitizePracticeExercises(
  raw: unknown,
  lessonId: string
): CustomStudyPracticeExercise[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const diffRaw = typeof item.difficulty === 'string' ? item.difficulty.toLowerCase() : '';
      const difficulty: CustomStudyExerciseDifficulty =
        diffRaw === 'easy' ? 'easy' : diffRaw === 'hard' ? 'hard' : 'medium';
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `${lessonId}-pe-${idx + 1}`,
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : `Bài tập thực hành ${idx + 1}`,
        difficulty,
        prompt: typeof item.prompt === 'string' ? item.prompt.trim() : '',
        hint: typeof item.hint === 'string' ? item.hint.trim() : '',
        detailedSolution:
          typeof item.detailedSolution === 'string' ? item.detailedSolution.trim() : '',
      };
    })
    .filter((item) => item.prompt.length > 0);
}

function normalizeLessonRecord(item: CustomImportedLesson): CustomImportedLesson {
  const today = getTodayDateStr();
  return {
    ...item,
    subjectName: typeof item.subjectName === 'string' ? item.subjectName : '',
    chapterLabel:
      typeof item.chapterLabel === 'string' && item.chapterLabel.trim()
        ? item.chapterLabel.trim()
        : undefined,
    summary: typeof item.summary === 'string' ? item.summary : '',
    keyConcepts: Array.isArray(item.keyConcepts)
      ? item.keyConcepts.filter((x): x is string => typeof x === 'string')
      : [],
    workedExamples: Array.isArray(item.workedExamples) ? item.workedExamples : [],
    commonPitfalls: Array.isArray(item.commonPitfalls)
      ? item.commonPitfalls.filter((x): x is string => typeof x === 'string')
      : [],
    mindmapNodes: Array.isArray(item.mindmapNodes) ? item.mindmapNodes : [],
    formulaSheet: sanitizeFormulaSheet(item.formulaSheet),
    practiceExercises: sanitizePracticeExercises(item.practiceExercises, item.id),
    noteSummaryMarkdown:
      typeof item.noteSummaryMarkdown === 'string' && item.noteSummaryMarkdown.trim()
        ? item.noteSummaryMarkdown.trim()
        : undefined,
    sourceFiles: Array.isArray(item.sourceFiles)
      ? item.sourceFiles.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : undefined,
    sourceUrl:
      typeof item.sourceUrl === 'string' && /^https?:\/\//i.test(item.sourceUrl.trim())
        ? item.sourceUrl.trim()
        : undefined,
    estimatedMinutes:
      typeof item.estimatedMinutes === 'number' && Number.isFinite(item.estimatedMinutes)
        ? Math.max(5, Math.round(item.estimatedMinutes))
        : 25,
    completed: Boolean(item.completed),
    treePointsRewarded: Boolean(item.treePointsRewarded),
    createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : today,
    updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : undefined,
  };
}

function readAllRawLessons(): CustomImportedLesson[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_LESSONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is CustomImportedLesson => {
        if (!item || typeof item !== 'object') return false;
        const obj = item as Partial<CustomImportedLesson>;
        return (
          typeof obj.id === 'string' &&
          obj.id.length > 0 &&
          typeof obj.subjectId === 'string' &&
          typeof obj.title === 'string' &&
          typeof obj.coreMarkdown === 'string'
        );
      })
      .map(normalizeLessonRecord);
  } catch {
    return [];
  }
}

function writeAllRawLessons(lessons: CustomImportedLesson[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_LESSONS_STORAGE_KEY, JSON.stringify(lessons));
  } catch {
    // Ignore localStorage quota errors
  }
  emitLessonsUpdated();
}

export function loadCustomLessons(subjectId?: string): CustomImportedLesson[] {
  const all = readAllRawLessons();
  if (!subjectId) return all;
  return all.filter((lesson) => lesson.subjectId === subjectId);
}

export function saveCustomLesson(lesson: CustomImportedLesson): CustomImportedLesson[] {
  const normalized = normalizeLessonRecord(lesson);
  const current = readAllRawLessons();
  const idx = current.findIndex((item) => item.id === normalized.id);
  const next =
    idx >= 0
      ? current.map((item, i) => (i === idx ? normalized : item))
      : [normalized, ...current];
  writeAllRawLessons(next);
  return next;
}

export function saveCustomLessonsBatch(lessons: CustomImportedLesson[]): CustomImportedLesson[] {
  if (!Array.isArray(lessons) || lessons.length === 0) {
    return readAllRawLessons();
  }
  const normalizedBatch = lessons.map(normalizeLessonRecord);
  const current = readAllRawLessons();
  const incomingById = new Map<string, CustomImportedLesson>();
  for (const item of normalizedBatch) {
    incomingById.set(item.id, item);
  }

  const updatedExisting = current.map((item) =>
    incomingById.has(item.id) ? incomingById.get(item.id)! : item
  );
  const existingIds = new Set(current.map((item) => item.id));
  const brandNew = normalizedBatch.filter((item) => !existingIds.has(item.id));

  // Preserve chapter order for newly added batch items at the top of the list
  const next = [...brandNew, ...updatedExisting];
  writeAllRawLessons(next);
  return next;
}

export function updateCustomLesson(
  id: string,
  patch: Partial<Omit<CustomImportedLesson, 'id'>>
): CustomImportedLesson[] {
  const current = readAllRawLessons();
  const today = getTodayDateStr();
  let found = false;
  const next = current.map((item) => {
    if (item.id !== id) return item;
    found = true;
    return normalizeLessonRecord({
      ...item,
      ...patch,
      id: item.id,
      updatedAt: today,
    });
  });
  if (!found) return current;
  writeAllRawLessons(next);
  return next;
}

export function toggleCustomLessonCompleted(id: string): CustomImportedLesson[] {
  const current = readAllRawLessons();
  const today = getTodayDateStr();
  const next = current.map((item) => {
    if (item.id !== id) return item;
    const nextDone = !item.completed;
    return {
      ...item,
      completed: nextDone,
      completedAt: nextDone ? today : undefined,
      updatedAt: today,
    };
  });
  writeAllRawLessons(next);
  return next;
}

export function deleteCustomLesson(id: string): CustomImportedLesson[] {
  const current = readAllRawLessons();
  const next = current.filter((item) => item.id !== id);
  writeAllRawLessons(next);
  return next;
}

export function resetCustomLessonsCompleted(): CustomImportedLesson[] {
  const current = readAllRawLessons();
  if (current.length === 0) return [];
  const next = current.map((item) => ({ ...item, completed: false, completedAt: undefined }));
  writeAllRawLessons(next);
  return next;
}

export function buildNoteFromImportedLesson(
  lesson: CustomImportedLesson,
  domain: DomainId,
  subjectCode: string
): Note {
  const today = getTodayDateStr();
  const formulaSection =
    lesson.formulaSheet && lesson.formulaSheet.length > 0
      ? `## Bảng công thức trọng tâm\n${lesson.formulaSheet
          .map(
            (f) =>
              `- **${f.name}**: ${f.formula}${f.usage ? ` — _${f.usage}_` : ''}`
          )
          .join('\n')}`
      : '';

  const baseBody =
    lesson.noteSummaryMarkdown && lesson.noteSummaryMarkdown.trim().length > 20
      ? lesson.noteSummaryMarkdown.trim()
      : [
          `# ${lesson.title}`,
          lesson.summary ? `> ${lesson.summary}` : '',
          formulaSection,
          lesson.keyConcepts.length > 0
            ? `## Khái niệm cốt lõi\n${lesson.keyConcepts.map((k) => `- ${k}`).join('\n')}`
            : '',
          lesson.commonPitfalls.length > 0
            ? `## Lưu ý tránh mất điểm\n${lesson.commonPitfalls.map((p) => `- ${p}`).join('\n')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');

  const sourceFooterParts: string[] = [];
  if (lesson.sourceFiles && lesson.sourceFiles.length > 0) {
    sourceFooterParts.push(`Tệp nguồn: ${lesson.sourceFiles.join(', ')}`);
  } else if (lesson.sourceFileName) {
    sourceFooterParts.push(`Tệp nguồn: ${lesson.sourceFileName}`);
  }
  if (lesson.sourceUrl) {
    sourceFooterParts.push(`Link nguồn: ${lesson.sourceUrl}`);
  }

  const fullContent = [
    baseBody,
    sourceFooterParts.length > 0 ? `---\n_${sourceFooterParts.join(' · ')}_` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const cleanCodeTag = subjectCode.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return {
    id: `note-${lesson.id}`,
    title: lesson.chapterLabel
      ? `[${subjectCode}] ${lesson.chapterLabel} · ${lesson.title}`
      : `[${subjectCode}] ${lesson.title}`,
    domain,
    tags: Array.from(new Set(['tu-tai-lieu', cleanCodeTag].filter(Boolean))),
    content: fullContent,
    pinned: false,
    subjectId: lesson.subjectId,
    createdAt: today,
    updatedAt: today,
  };
}

export function enqueuePendingStudyPackNotes(notes: PendingStudyPackNotePayload[]): void {
  if (typeof window === 'undefined' || notes.length === 0) return;
  try {
    const raw = window.localStorage.getItem(PENDING_STUDY_PACK_NOTES_KEY);
    const existing: PendingStudyPackNotePayload[] = raw ? JSON.parse(raw) : [];
    const safeExisting = Array.isArray(existing) ? existing : [];
    const seenIds = new Set(safeExisting.map((n) => n.id));
    const merged = [...safeExisting, ...notes.filter((n) => !seenIds.has(n.id))];
    window.localStorage.setItem(PENDING_STUDY_PACK_NOTES_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent(PENDING_STUDY_PACK_NOTE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function consumePendingStudyPackNotes(): PendingStudyPackNotePayload[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PENDING_STUDY_PACK_NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    window.localStorage.removeItem(PENDING_STUDY_PACK_NOTES_KEY);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is PendingStudyPackNotePayload =>
        Boolean(n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.content === 'string')
    );
  } catch {
    return [];
  }
}

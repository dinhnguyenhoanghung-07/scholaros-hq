import type { ExamCountdown, ScholarData } from '../types';
import type { ProgressV3State } from '../utils/progressV3Storage';
import type { QuarantineRecord } from './contracts';

function previewRaw(item: unknown): string {
  try {
    const str = JSON.stringify(item);
    return str.length > 400 ? `${str.slice(0, 400)}…` : str;
  } catch {
    return String(item);
  }
}

function makeQuarantine(source: string, reason: string, item: unknown): QuarantineRecord {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    source,
    reason,
    quarantinedAt: new Date().toISOString(),
    rawPreview: previewRaw(item),
  };
}

function filterValidEntities<T extends { id?: unknown }>(
  rawList: unknown,
  source: string,
  quarantined: QuarantineRecord[],
  extraCheck?: (item: Record<string, unknown>) => boolean,
  repair?: (item: Record<string, unknown>) => T
): { items: T[]; changed: boolean } {
  if (!Array.isArray(rawList)) {
    if (rawList !== undefined) {
      quarantined.push(makeQuarantine(source, 'Expected array, got non-array', rawList));
    }
    return { items: [], changed: rawList !== undefined };
  }

  let changed = false;
  const items: T[] = [];
  for (const entry of rawList) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      quarantined.push(makeQuarantine(source, 'Dropped null or non-object item', entry));
      changed = true;
      continue;
    }
    const obj = entry as Record<string, unknown>;
    if (typeof obj.id !== 'string' || obj.id.trim() === '') {
      quarantined.push(makeQuarantine(source, 'Dropped item missing valid string id', entry));
      changed = true;
      continue;
    }
    if (extraCheck && !extraCheck(obj)) {
      quarantined.push(makeQuarantine(source, 'Dropped malformed domain item', entry));
      changed = true;
      continue;
    }
    items.push(repair ? repair(obj) : (obj as unknown as T));
  }
  return { items, changed };
}

export function hasAnyMeaningfulScholarData(raw: Partial<ScholarData> | null | undefined): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const nonEmptyArrays = [
    raw.notes,
    raw.cards,
    raw.decks,
    raw.tasks,
    raw.goals,
    raw.schedule,
    raw.library,
    raw.sessions,
    raw.mistakes,
    raw.quizzes,
    raw.reflections,
  ];
  if (nonEmptyArrays.some((arr) => Array.isArray(arr) && arr.length > 0)) {
    return true;
  }
  if (typeof raw.scratchpad === 'string' && raw.scratchpad.trim().length > 0) {
    return true;
  }
  return false;
}

export function sanitizeScholarData(
  raw: unknown,
  seed: ScholarData
): {
  data: ScholarData;
  quarantined: QuarantineRecord[];
  changed: boolean;
} {
  const quarantined: QuarantineRecord[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    if (raw !== null && raw !== undefined) {
      quarantined.push(makeQuarantine('scholar_data', 'Corrupt root profile object', raw));
    }
    return { data: seed, quarantined, changed: raw !== null && raw !== undefined };
  }

  const obj = raw as Partial<ScholarData>;
  let changed = false;

  const pickList = <T extends { id?: unknown }>(
    val: unknown,
    fallback: T[],
    name: string,
    repair?: (rec: Record<string, unknown>) => T
  ): T[] => {
    if (val === undefined) return fallback;
    const res = filterValidEntities<T>(val, `scholar_data.${name}`, quarantined, undefined, repair);
    if (res.changed) changed = true;
    return res.items;
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const notes = pickList<ScholarData['notes'][number]>(
    obj.notes,
    seed.notes,
    'notes',
    (r) =>
      ({
        ...r,
        title: typeof r.title === 'string' ? r.title : 'Ghi chú chưa đặt tên',
        content: typeof r.content === 'string' ? r.content : '',
        nextReviewDate:
          typeof r.nextReviewDate === 'string' ? r.nextReviewDate : todayIso,
      }) as unknown as ScholarData['notes'][number]
  );

  const cards = pickList<ScholarData['cards'][number]>(
    obj.cards,
    seed.cards,
    'cards',
    (r) =>
      ({
        ...r,
        front: typeof r.front === 'string' ? r.front : '',
        back: typeof r.back === 'string' ? r.back : '',
        nextReviewDate:
          typeof r.nextReviewDate === 'string' ? r.nextReviewDate : todayIso,
      }) as unknown as ScholarData['cards'][number]
  );

  const library = pickList(obj.library, seed.library, 'library');
  const decks = pickList(obj.decks, seed.decks, 'decks');
  const quizzes = pickList(obj.quizzes, seed.quizzes, 'quizzes');
  const mistakes = pickList(obj.mistakes, seed.mistakes, 'mistakes');
  const tasks = pickList(obj.tasks, seed.tasks, 'tasks');
  const goals = pickList(obj.goals, seed.goals, 'goals');
  const schedule = pickList(obj.schedule, seed.schedule, 'schedule');
  const sessions = pickList(obj.sessions, seed.sessions, 'sessions');
  const reflections = pickList(obj.reflections, seed.reflections, 'reflections');

  return {
    data: {
      ...seed,
      ...obj,
      version: Math.max(2, typeof obj.version === 'number' ? obj.version : 1),
      notes,
      library,
      decks,
      cards,
      quizzes,
      mistakes,
      tasks,
      goals,
      schedule,
      sessions,
      reflections,
      scratchpad: typeof obj.scratchpad === 'string' ? obj.scratchpad : seed.scratchpad,
    },
    quarantined,
    changed,
  };
}

export function sanitizeProgressV3State(
  raw: unknown,
  fallback: ProgressV3State
): {
  state: ProgressV3State;
  quarantined: QuarantineRecord[];
  changed: boolean;
} {
  const quarantined: QuarantineRecord[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { state: fallback, quarantined, changed: Boolean(raw) };
  }

  const parsed = raw as Partial<ProgressV3State>;
  let changed = false;

  const validMistakes: ProgressV3State['mistakeBank'] = [];
  if (Array.isArray(parsed.mistakeBank)) {
    for (const entry of parsed.mistakeBank) {
      const rec =
        entry && typeof entry === 'object' && !Array.isArray(entry)
          ? (entry as unknown as Record<string, unknown>)
          : null;
      if (
        !rec ||
        typeof rec.dedupKey !== 'string' ||
        rec.dedupKey.trim() === '' ||
        typeof rec.questionId !== 'string' ||
        rec.questionId.trim() === ''
      ) {
        quarantined.push(makeQuarantine('progress_v3.mistakeBank', 'Dropped null/malformed mistake', entry));
        changed = true;
        continue;
      }
      validMistakes.push(entry);
    }
  } else if (parsed.mistakeBank !== undefined) {
    changed = true;
  }

  const microStepsEntries = Object.entries(
    parsed.microSteps && typeof parsed.microSteps === 'object' ? parsed.microSteps : {}
  ).filter(
    ([, steps]) =>
      Array.isArray(steps) && steps.length === 4 && steps.every((v) => typeof v === 'boolean')
  );

  const miniTestHistory = Array.isArray(parsed.toeicAnalytics?.miniTestHistory)
    ? parsed.toeicAnalytics.miniTestHistory.filter(
        (m) => Boolean(m && typeof m === 'object' && typeof m.id === 'string')
      )
    : [];

  return {
    state: {
      schemaVersion: 3,
      lastActive:
        parsed.lastActive &&
        typeof parsed.lastActive === 'object' &&
        typeof parsed.lastActive.lessonId === 'string'
          ? parsed.lastActive
          : null,
      microSteps: Object.fromEntries(microStepsEntries),
      drafts:
        parsed.drafts && typeof parsed.drafts === 'object' && !Array.isArray(parsed.drafts)
          ? parsed.drafts
          : {},
      mastery:
        parsed.mastery && typeof parsed.mastery === 'object' && !Array.isArray(parsed.mastery)
          ? parsed.mastery
          : {},
      quest: parsed.quest && typeof parsed.quest === 'object' ? parsed.quest : fallback.quest,
      streak: parsed.streak && typeof parsed.streak === 'object' ? parsed.streak : fallback.streak,
      studyEvidenceByDate:
        parsed.studyEvidenceByDate &&
        typeof parsed.studyEvidenceByDate === 'object' &&
        !Array.isArray(parsed.studyEvidenceByDate)
          ? parsed.studyEvidenceByDate
          : fallback.studyEvidenceByDate || {},
      mistakeBank: validMistakes,
      toeicAnalytics: {
        dictationPassedIds: Array.isArray(parsed.toeicAnalytics?.dictationPassedIds)
          ? parsed.toeicAnalytics.dictationPassedIds.filter(
              (id): id is string => typeof id === 'string'
            )
          : [],
        miniTestHistory,
      },
    },
    quarantined,
    changed,
  };
}

export function sanitizeExamList(raw: unknown): {
  exams: ExamCountdown[];
  quarantined: QuarantineRecord[];
  changed: boolean;
} {
  const quarantined: QuarantineRecord[] = [];
  const res = filterValidEntities<ExamCountdown>(
    raw,
    'exams',
    quarantined,
    (obj) => typeof obj.title === 'string'
  );
  return { exams: res.items, quarantined, changed: res.changed };
}

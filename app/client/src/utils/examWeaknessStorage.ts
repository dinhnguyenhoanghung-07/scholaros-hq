import type { DomainId, MistakeItem } from '../types';
import { createId } from './helpers';

export interface ExamMissedTopic {
  topic: string;
  detail: string;
}

export interface ExamAttemptRecord {
  id: string;
  subjectCode: 'CS101' | 'MATH101' | 'MATH201';
  examId: string;
  examLabel: string;
  score: number;
  maxScore: number;
  submittedAt: string;
  missedTopics: ExamMissedTopic[];
}

export interface WeakTopicSummary {
  topic: string;
  missCount: number;
  latestDetail: string;
}

export const EXAM_WEAKNESS_STORAGE_KEY = 'scholaros_exam_weakness_history_v1';

export function loadExamAttemptHistory(): ExamAttemptRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(EXAM_WEAKNESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is ExamAttemptRecord =>
        Boolean(
          r &&
            typeof r === 'object' &&
            typeof r.id === 'string' &&
            typeof r.subjectCode === 'string' &&
            typeof r.examId === 'string' &&
            typeof r.score === 'number' &&
            typeof r.maxScore === 'number'
        )
    );
  } catch {
    return [];
  }
}

export function recordExamAttempt(
  entry: Omit<ExamAttemptRecord, 'id'>
): ExamAttemptRecord[] {
  const current = loadExamAttemptHistory();
  const nextRecord: ExamAttemptRecord = {
    ...entry,
    id: createId('exatt'),
  };
  const next = [nextRecord, ...current].slice(0, 80);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(EXAM_WEAKNESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors safely
    }
  }
  return next;
}

export function summarizeWeakTopics(
  records: readonly ExamAttemptRecord[],
  subjectCode?: ExamAttemptRecord['subjectCode'],
  limit = 4
): WeakTopicSummary[] {
  const filtered = subjectCode ? records.filter((r) => r.subjectCode === subjectCode) : records;
  const map = new Map<string, { count: number; latestDetail: string }>();
  for (const rec of filtered) {
    for (const m of rec.missedTopics || []) {
      const key = m.topic.trim();
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { count: 1, latestDetail: m.detail });
      }
    }
  }
  return Array.from(map.entries())
    .map(([topic, val]) => ({ topic, missCount: val.count, latestDetail: val.latestDetail }))
    .sort((a, b) => b.missCount - a.missCount)
    .slice(0, limit);
}

export function buildMistakeItemFromTopic(params: {
  domain: DomainId;
  topic: string;
  question: string;
  correction: string;
  explanation?: string;
}): MistakeItem {
  const nowIso = new Date().toISOString();
  const id = createId('err');
  return {
    id,
    source: 'quiz',
    sourceId: `exam_sim_${params.topic.replace(/\s+/g, '_').toLowerCase().slice(0, 40)}`,
    sourceTitle: params.topic,
    domain: params.domain,
    prompt: params.question.slice(0, 420),
    userWrongAnswer: 'Bỏ sót / chưa đạt tiêu chí tự chấm',
    correctAnswer: params.correction.slice(0, 320),
    explanation: (params.explanation || params.correction).slice(0, 500),
    lapseCount: 1,
    createdAt: nowIso,
    resolved: false,
  };
}

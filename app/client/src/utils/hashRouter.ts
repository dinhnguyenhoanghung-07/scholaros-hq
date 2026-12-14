import type { ActiveTab } from '../types';

export interface ParsedHashRoute {
  tab: ActiveTab;
  subjectId?: string;
  lessonId?: string;
}

const CANONICAL_SEGMENT_BY_TAB: Record<ActiveTab, string> = {
  today: 'today',
  subjects: 'learn',
  skills: 'holistic',
  quiz: 'practice',
  flashcards: 'review',
  planner: 'planner',
  library: 'library',
  notes: 'notes',
  tutor: 'tutor',
  research: 'research',
  voice: 'voice',
  focus: 'focus',
  google: 'google',
  studio3d: '3d',
  capture: 'capture',
  guide: 'guide',
};

const SEGMENT_TO_TAB: Record<string, ActiveTab> = {
  today: 'today',
  learn: 'subjects',
  subjects: 'subjects',
  holistic: 'skills',
  skills: 'skills',
  practice: 'quiz',
  quiz: 'quiz',
  review: 'flashcards',
  flashcards: 'flashcards',
  planner: 'planner',
  library: 'library',
  notes: 'notes',
  tutor: 'tutor',
  research: 'research',
  voice: 'voice',
  focus: 'focus',
  google: 'google',
  '3d': 'studio3d',
  studio3d: 'studio3d',
  capture: 'capture',
  guide: 'guide',
};

export function parseHashRoute(hash: string): ParsedHashRoute | null {
  const cleaned = (hash || '').trim().replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  if (!cleaned) return null;
  const segments = cleaned
    .split('/')
    .map((s) => decodeURIComponent(s.trim()))
    .filter(Boolean);
  if (segments.length === 0) return null;

  const first = segments[0].toLowerCase();
  const tab = SEGMENT_TO_TAB[first];
  if (!tab) return null;

  const result: ParsedHashRoute = { tab };
  if (tab === 'subjects' && segments[1]) {
    result.subjectId = segments[1];
    if (segments[2]) {
      result.lessonId = segments[2];
    }
  }
  return result;
}

export function formatHashRoute(
  tab: ActiveTab,
  sub?: { subjectId?: string; lessonId?: string }
): string {
  const baseSeg = CANONICAL_SEGMENT_BY_TAB[tab] || 'today';
  if (tab === 'subjects' && sub?.subjectId) {
    const encodedSub = encodeURIComponent(sub.subjectId);
    if (sub.lessonId) {
      return `#/${baseSeg}/${encodedSub}/${encodeURIComponent(sub.lessonId)}`;
    }
    return `#/${baseSeg}/${encodedSub}`;
  }
  return `#/${baseSeg}`;
}

export const CPP_ARENA_UPDATED_EVENT = 'scholaros:cpp-arena-updated';
export const ACTIVITY_UPDATED_EVENT = 'scholaros:activity-updated';
export const LESSON_PROGRESS_UPDATED_EVENT = 'scholaros:lesson-progress-updated';

/**
 * Emits unified real-time sync events so SubjectsView, LearningAnalyticsCard,
 * TodayHub (7-Day Rhythm), KnowledgeTreeCard & WeeklyReviewModal refresh immediately.
 */
export function emitLearningProgressSynced(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(LESSON_PROGRESS_UPDATED_EVENT));
    window.dispatchEvent(new CustomEvent(ACTIVITY_UPDATED_EVENT));
  } catch {
    // Ignore dispatch errors
  }
}

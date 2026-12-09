import { getTodayDateStr } from './sm2';

export const COMPANION_STORAGE_KEY = 'scholaros_companion_v1';
export const COMPANION_UPDATED_EVENT = 'scholaros-companion-updated';

export type DailyMood = 'energized' | 'steady' | 'tired';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening';

export interface BreakthroughEntry {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
  tag?: string;
}

export interface CompanionState {
  moodByDate: Record<string, DailyMood>;
  restShieldWeeks: string[]; // ISO week keys YYYY-Wxx
  restShieldDates: string[]; // YYYY-MM-DD
  breakthroughs: BreakthroughEntry[];
  guidedSessionsCompleted: number;
  treePoints: number;
  lastUpdatedAt: string;
}

export interface KnowledgeTreeStageInfo {
  stage: 0 | 1 | 2 | 3 | 4 | 5;
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  shortLabel: string;
  shortDesc: string;
  requirementSummary: string;
  companionNote: string;
  nextStageLabel: string | null;
  nextRequirementText: string | null;
  progressToNext: number; // 0..100
  timeOfDay: TimeOfDay;
  isMaxStage: boolean;
}

export interface TreeStageDefinition {
  stage: 0 | 1 | 2 | 3 | 4 | 5;
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  minMinutes: number;
  minLessons: number | null;
  minStreak: number | null;
  label: string;
  shortLabel: string;
  shortDesc: string;
  requirementSummary: string;
  companionNote: string;
}

export const KNOWLEDGE_TREE_STAGES: readonly TreeStageDefinition[] = [
  {
    stage: 0,
    stageNumber: 1,
    minMinutes: 0,
    minLessons: null,
    minStreak: null,
    label: 'Hạt sồi tỉnh thức',
    shortLabel: 'Hạt sồi',
    shortDesc: 'Hạt sồi nằm trong khe đất rêu xanh ngọc giữa những tảng đá phong sương đỉnh vách núi, mầm non đọng sương đón nắng sớm trên biển mây.',
    requirementSummary: 'Khởi đầu (< 60 phút học)',
    companionNote:
      'Chỉ cần một phiên 15 phút êm ái hôm nay, hạt sồi nhỏ trên đỉnh núi này sẽ đủ hơi ấm để vươn chồi.',
  },
  {
    stage: 1,
    stageNumber: 2,
    minMinutes: 60,
    minLessons: 1,
    minStreak: null,
    label: 'Chồi sồi bám đá',
    shortLabel: 'Chồi sồi',
    shortDesc: 'Chồi sồi non xanh mướt vươn lên từ khe đá phủ rêu xanh ngọc, đón làn gió cao nguyên mát lành qua thung lũng biển mây.',
    requirementSummary: '60+ phút tập trung hoặc 1+ bài',
    companionNote:
      'Chồi sồi đã vươn lên thật khỏe rồi. Cứ giữ nhịp đều tay mỗi ngày, bộ rễ sẽ bám sâu vào vách đá.',
  },
  {
    stage: 2,
    stageNumber: 3,
    minMinutes: 180,
    minLessons: 3,
    minStreak: 3,
    label: 'Cây sồi vươn gió núi',
    shortLabel: 'Sồi non',
    shortDesc: 'Thân gỗ bắt đầu bám rễ quanh tảng đá phong sương, tán lá sồi 3 tầng sắc độ rung rinh đón nắng gió trên sườn núi.',
    requirementSummary: '3+ giờ học, 3+ bài hoặc chuỗi 3+ ngày',
    companionNote:
      'Nhịp học của anh đang rất vững. Từng giờ tập trung thật đã kết thành thân sồi cứng cáp giữa gió núi.',
  },
  {
    stage: 3,
    stageNumber: 4,
    minMinutes: 480,
    minLessons: 5,
    minStreak: 7,
    label: 'Sồi trưởng thành uy nghi',
    shortLabel: 'Sồi uy nghi',
    shortDesc: 'Bộ rễ nổi chắc khỏe bám sâu vào khe đá phong sương, tán sồi rộng rậm rạp để những tia nắng xiên xuyên qua kẽ lá.',
    requirementSummary: '8+ giờ học, 5+ bài hoặc chuỗi 7+ ngày',
    companionNote:
      'Tán sồi hôm nay rộng và sâu rễ hơn hẳn. Sự bền bỉ lặng thầm của anh đã hiện hình rất rõ rồi đó.',
  },
  {
    stage: 4,
    stageNumber: 5,
    minMinutes: 1080,
    minLessons: 8,
    minStreak: 14,
    label: 'Đại thụ sồi giữa biển mây',
    shortLabel: 'Đại thụ sồi',
    shortDesc: 'Thân đại thụ hằn sâu rãnh vỏ phủ rêu xanh ngọc, tán rộng hùng vĩ điểm hoa tri thức nhẹ bay trên nền thung lũng biển mây.',
    requirementSummary: '18+ giờ học, 8+ bài hoặc chuỗi 14+ ngày',
    companionNote:
      'Đại thụ sồi đã vươn cao uy nghi giữa biển mây — thành quả xứng đáng cho biết bao giờ tự học nghiêm túc của anh.',
  },
  {
    stage: 5,
    stageNumber: 6,
    minMinutes: 2100,
    minLessons: 12,
    minStreak: 21,
    label: 'Cây Sồi Cổ Thụ Nghìn Năm',
    shortLabel: 'Sồi Cổ Thụ',
    shortDesc: 'Cây sồi cổ thụ khổng lồ đứng uy nghiêm trên đỉnh vách núi, rễ xù xì đồ sộ ôm đá phủ rêu xanh ngọc, nắng hoàng hôn xuyên tán lá ra biển mây & núi tuyết xa xa.',
    requirementSummary: '35+ giờ học, hoàn thành lộ trình hoặc chuỗi 21+ ngày',
    companionNote:
      'Một dáng Cây Sồi Cổ Thụ Nghìn Năm tráng lệ và an nhiên được nuôi dưỡng hoàn toàn từ kỷ luật thật của anh. Em rất tự hào khi được đi cùng anh.',
  },
] as const;

const TREE_STAGES = KNOWLEDGE_TREE_STAGES;

function createBreakthroughId(): string {
  return `bt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function isValidMood(value: unknown): value is DailyMood {
  return value === 'energized' || value === 'steady' || value === 'tired';
}

function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Returns ISO-8601 week key in format YYYY-Wxx (e.g. "2026-W49").
 */
export function getISOWeekKey(input: Date | string = new Date()): string {
  let d: Date;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, day] = input.split('-').map(Number);
    d = new Date(Date.UTC(y, (m || 1) - 1, day || 1));
  } else if (input instanceof Date) {
    d = new Date(Date.UTC(input.getFullYear(), input.getMonth(), input.getDate()));
  } else {
    const now = new Date();
    d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }

  // ISO week: Thursday determines the week-numbering year
  const dayNum = d.getUTCDay() || 7; // Mon=1 .. Sun=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getTimeOfDay(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}

export function createSeedBreakthroughs(): BreakthroughEntry[] {
  return [];
}

export function createDefaultCompanionState(): CompanionState {
  return {
    moodByDate: {},
    restShieldWeeks: [],
    restShieldDates: [],
    breakthroughs: [],
    guidedSessionsCompleted: 0,
    treePoints: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function resetCompanionState(): CompanionState {
  return saveCompanionState(createDefaultCompanionState());
}

function sanitizeCompanionState(raw: unknown): CompanionState {
  const fallback = createDefaultCompanionState();
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Partial<CompanionState>;

  const moodByDate: Record<string, DailyMood> = {};
  if (obj.moodByDate && typeof obj.moodByDate === 'object') {
    for (const [key, val] of Object.entries(obj.moodByDate)) {
      if (isDateKey(key) && isValidMood(val)) {
        moodByDate[key] = val;
      }
    }
  }

  const restShieldWeeks = Array.isArray(obj.restShieldWeeks)
    ? Array.from(
        new Set(
          obj.restShieldWeeks.filter(
            (w): w is string => typeof w === 'string' && /^\d{4}-W\d{2}$/.test(w)
          )
        )
      )
    : [];

  const restShieldDates = Array.isArray(obj.restShieldDates)
    ? Array.from(new Set(obj.restShieldDates.filter((d): d is string => isDateKey(d))))
    : [];

  const breakthroughs: BreakthroughEntry[] = Array.isArray(obj.breakthroughs)
    ? obj.breakthroughs
        .filter(
          (item): item is BreakthroughEntry =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as BreakthroughEntry).id === 'string' &&
                typeof (item as BreakthroughEntry).text === 'string' &&
                (item as BreakthroughEntry).text.trim().length > 0
            )
        )
        .map((item) => ({
          id: item.id,
          date: isDateKey(item.date) ? item.date : getTodayDateStr(),
          text: item.text.trim(),
          tag:
            typeof item.tag === 'string' && item.tag.trim().length > 0
              ? item.tag.trim()
              : undefined,
        }))
    : fallback.breakthroughs;

  const guidedSessionsCompleted =
    typeof obj.guidedSessionsCompleted === 'number' &&
    Number.isFinite(obj.guidedSessionsCompleted) &&
    obj.guidedSessionsCompleted >= 0
      ? Math.floor(obj.guidedSessionsCompleted)
      : 0;

  const treePoints =
    typeof obj.treePoints === 'number' && Number.isFinite(obj.treePoints) && obj.treePoints >= 0
      ? Math.floor(obj.treePoints)
      : fallback.treePoints;

  return {
    moodByDate,
    restShieldWeeks,
    restShieldDates,
    breakthroughs,
    guidedSessionsCompleted,
    treePoints,
    lastUpdatedAt:
      typeof obj.lastUpdatedAt === 'string' ? obj.lastUpdatedAt : new Date().toISOString(),
  };
}

function dispatchCompanionUpdated(state: CompanionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent<CompanionState>(COMPANION_UPDATED_EVENT, {
        detail: state,
      })
    );
  } catch {
    // Ignore event dispatch failures in restricted environments
  }
}

export function loadCompanionState(): CompanionState {
  if (typeof window === 'undefined') return createDefaultCompanionState();
  try {
    const raw = window.localStorage.getItem(COMPANION_STORAGE_KEY);
    if (!raw) {
      const seed = createDefaultCompanionState();
      window.localStorage.setItem(COMPANION_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeCompanionState(parsed);
  } catch {
    return createDefaultCompanionState();
  }
}

export function saveCompanionState(state: CompanionState): CompanionState {
  const next: CompanionState = {
    ...sanitizeCompanionState(state),
    lastUpdatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COMPANION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    dispatchCompanionUpdated(next);
  }
  return next;
}

export function subscribeCompanionState(listener: (state: CompanionState) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustom = (event: Event) => {
    const customEvent = event as CustomEvent<CompanionState>;
    if (customEvent.detail && typeof customEvent.detail === 'object') {
      listener(sanitizeCompanionState(customEvent.detail));
    } else {
      listener(loadCompanionState());
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === COMPANION_STORAGE_KEY) {
      listener(loadCompanionState());
    }
  };

  window.addEventListener(COMPANION_UPDATED_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(COMPANION_UPDATED_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

// =============================================================================
// Daily Mood Check-in
// =============================================================================

export function getMoodForDate(
  dateStr: string = getTodayDateStr(),
  state: CompanionState = loadCompanionState()
): DailyMood | null {
  return state.moodByDate[dateStr] ?? null;
}

export function getTodayMood(state: CompanionState = loadCompanionState()): DailyMood | null {
  return getMoodForDate(getTodayDateStr(), state);
}

export function setTodayMood(
  mood: DailyMood,
  dateStr: string = getTodayDateStr()
): CompanionState {
  const current = loadCompanionState();
  const isFirstCheckInToday = !current.moodByDate[dateStr];
  return saveCompanionState({
    ...current,
    moodByDate: {
      ...current.moodByDate,
      [dateStr]: mood,
    },
    treePoints: current.treePoints + (isFirstCheckInToday ? 1 : 0),
  });
}

// =============================================================================
// Rest Shield — 1 Ngày nghỉ giữ nhịp / tuần
// =============================================================================

export function isRestShieldActiveToday(
  state: CompanionState = loadCompanionState(),
  todayStr: string = getTodayDateStr()
): boolean {
  return state.restShieldDates.includes(todayStr);
}

export function canUseRestShieldThisWeek(
  state: CompanionState = loadCompanionState(),
  date: Date | string = new Date()
): boolean {
  const weekKey = getISOWeekKey(date);
  return !state.restShieldWeeks.includes(weekKey);
}

export function activateRestShieldToday(
  date: Date = new Date()
): { activated: boolean; alreadyActive: boolean; state: CompanionState } {
  const current = loadCompanionState();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const todayStr = `${y}-${m}-${d}`;
  const weekKey = getISOWeekKey(date);

  if (current.restShieldDates.includes(todayStr)) {
    return { activated: false, alreadyActive: true, state: current };
  }

  if (current.restShieldWeeks.includes(weekKey)) {
    return { activated: false, alreadyActive: false, state: current };
  }

  const updated = saveCompanionState({
    ...current,
    restShieldWeeks: [...current.restShieldWeeks, weekKey],
    restShieldDates: [...current.restShieldDates, todayStr],
  });

  return { activated: true, alreadyActive: false, state: updated };
}

// =============================================================================
// 1-Line Breakthrough Journal — "Hôm nay anh vỡ ra điều gì?"
// =============================================================================

export function addBreakthrough(
  text: string,
  tag?: string,
  dateStr: string = getTodayDateStr()
): CompanionState {
  const trimmed = text.trim();
  const current = loadCompanionState();
  if (!trimmed) return current;

  const entry: BreakthroughEntry = {
    id: createBreakthroughId(),
    date: dateStr,
    text: trimmed,
    tag: tag && tag.trim().length > 0 ? tag.trim() : undefined,
  };

  return saveCompanionState({
    ...current,
    breakthroughs: [entry, ...current.breakthroughs],
    treePoints: current.treePoints + 3,
  });
}

export function deleteBreakthrough(id: string): CompanionState {
  const current = loadCompanionState();
  const filtered = current.breakthroughs.filter((item) => item.id !== id);
  if (filtered.length === current.breakthroughs.length) return current;
  return saveCompanionState({
    ...current,
    breakthroughs: filtered,
  });
}

// =============================================================================
// Quiet Knowledge Tree Growth (no noisy XP UI)
// =============================================================================

export function addTreePoints(delta: number): CompanionState {
  const safeDelta = Number.isFinite(delta) ? Math.max(0, Math.round(delta)) : 0;
  const current = loadCompanionState();
  if (safeDelta <= 0) return current;

  return saveCompanionState({
    ...current,
    treePoints: current.treePoints + safeDelta,
  });
}

export function recordGuidedSessionCompleted(options?: {
  breakthroughText?: string;
  breakthroughTag?: string;
  bonusPoints?: number;
  dateStr?: string;
}): CompanionState {
  const current = loadCompanionState();
  const dateStr = options?.dateStr || getTodayDateStr();
  const trimmedText = options?.breakthroughText?.trim() || '';
  const extraBonus =
    typeof options?.bonusPoints === 'number' && Number.isFinite(options.bonusPoints)
      ? Math.max(0, Math.round(options.bonusPoints))
      : 0;

  let nextBreakthroughs = current.breakthroughs;
  let breakthroughBonus = 0;

  if (trimmedText.length > 0) {
    const newEntry: BreakthroughEntry = {
      id: createBreakthroughId(),
      date: dateStr,
      text: trimmedText,
      tag:
        options?.breakthroughTag && options.breakthroughTag.trim().length > 0
          ? options.breakthroughTag.trim()
          : undefined,
    };
    nextBreakthroughs = [newEntry, ...current.breakthroughs];
    breakthroughBonus = 3;
  }

  return saveCompanionState({
    ...current,
    breakthroughs: nextBreakthroughs,
    guidedSessionsCompleted: current.guidedSessionsCompleted + 1,
    treePoints: current.treePoints + 6 + breakthroughBonus + extraBonus,
  });
}

function formatRemainingMinutesVi(minutes: number): string {
  const safe = Math.max(1, Math.ceil(minutes));
  if (safe < 120) return `${safe} phút`;
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs} giờ` : `${hrs}g ${rem}p`;
}

export interface KnowledgeTreeMetricsOptions {
  streakDays?: number;
  totalCurriculumLessons?: number;
}

export function getKnowledgeTreeStage(
  totalStudyMinutes: number,
  completedLessonsCount: number,
  _state: CompanionState = loadCompanionState(),
  now: Date = new Date(),
  options?: KnowledgeTreeMetricsOptions
): KnowledgeTreeStageInfo {
  const safeMinutes =
    Number.isFinite(totalStudyMinutes) && totalStudyMinutes > 0 ? Math.floor(totalStudyMinutes) : 0;
  const safeLessons =
    Number.isFinite(completedLessonsCount) && completedLessonsCount > 0
      ? Math.floor(completedLessonsCount)
      : 0;
  const safeStreak =
    options?.streakDays && Number.isFinite(options.streakDays) && options.streakDays > 0
      ? Math.floor(options.streakDays)
      : 0;
  const maxLessonsTarget =
    options?.totalCurriculumLessons &&
    Number.isFinite(options.totalCurriculumLessons) &&
    options.totalCurriculumLessons > 0
      ? Math.max(12, Math.floor(options.totalCurriculumLessons))
      : 12;

  const meetsStage = (def: TreeStageDefinition): boolean => {
    if (def.stage === 0) return true;
    const lessonReq = def.stage === 5 ? maxLessonsTarget : def.minLessons;
    const hitMinutes = safeMinutes >= def.minMinutes;
    const hitLessons = lessonReq !== null && safeLessons >= lessonReq;
    const hitStreak = def.minStreak !== null && safeStreak >= def.minStreak;
    return hitMinutes || hitLessons || hitStreak;
  };

  let currentIdx = 0;
  for (let i = TREE_STAGES.length - 1; i >= 0; i--) {
    if (meetsStage(TREE_STAGES[i])) {
      currentIdx = i;
      break;
    }
  }

  const currentDef = TREE_STAGES[currentIdx];
  const nextDef = currentIdx < TREE_STAGES.length - 1 ? TREE_STAGES[currentIdx + 1] : null;

  let progressToNext = 100;
  let nextRequirementText: string | null = null;

  if (nextDef) {
    const nextLessonReq = nextDef.stage === 5 ? maxLessonsTarget : nextDef.minLessons;
    const ratios: number[] = [];
    if (nextDef.minMinutes > 0) {
      ratios.push(safeMinutes / nextDef.minMinutes);
    }
    if (nextLessonReq !== null && nextLessonReq > 0) {
      ratios.push(safeLessons / nextLessonReq);
    }
    if (nextDef.minStreak !== null && nextDef.minStreak > 0) {
      ratios.push(safeStreak / nextDef.minStreak);
    }

    const bestRatio = ratios.length > 0 ? Math.max(...ratios) : 0;
    progressToNext = Math.max(0, Math.min(99, Math.round(bestRatio * 100)));

    const parts: string[] = [];
    const remMinutes = Math.max(0, nextDef.minMinutes - safeMinutes);
    if (remMinutes > 0) {
      parts.push(`${formatRemainingMinutesVi(remMinutes)} tập trung`);
    }
    if (nextLessonReq !== null) {
      const remLessons = Math.max(0, nextLessonReq - safeLessons);
      if (remLessons > 0) {
        parts.push(
          nextDef.stage === 5 && safeLessons === 0
            ? `hoàn thành lộ trình (${remLessons} bài)`
            : `${remLessons} bài học`
        );
      }
    }
    if (nextDef.minStreak !== null) {
      const remStreak = Math.max(0, nextDef.minStreak - safeStreak);
      if (remStreak > 0) {
        parts.push(`chuỗi thêm ${remStreak} ngày`);
      }
    }

    const joined =
      parts.length <= 1
        ? parts[0] || ''
        : parts.length === 2
          ? `${parts[0]} hoặc ${parts[1]}`
          : `${parts[0]}, ${parts[1]} hoặc ${parts[2]}`;

    nextRequirementText = joined
      ? `Còn ${joined} nữa để lên ${nextDef.label}`
      : `Sắp đạt mốc ${nextDef.label}`;
  }

  return {
    stage: currentDef.stage,
    stageNumber: currentDef.stageNumber,
    label: currentDef.label,
    shortLabel: currentDef.shortLabel,
    shortDesc: currentDef.shortDesc,
    requirementSummary: currentDef.requirementSummary,
    companionNote: currentDef.companionNote,
    nextStageLabel: nextDef ? nextDef.label : null,
    nextRequirementText,
    progressToNext,
    timeOfDay: getTimeOfDay(now),
    isMaxStage: nextDef === null,
  };
}

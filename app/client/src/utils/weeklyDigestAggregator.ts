import {
  DOMAIN_MAP,
  ExamCountdown,
  ScholarData,
  VoicePracticeSession,
} from '../types';
import { calculateStreak, formatShortDateVi } from './helpers';
import { addDaysToDateStr, getTodayDateStr, isCardDue } from './sm2';
import { loadCustomLessons } from './customStudyPackStorage';
import {
  getKnowledgeTreeStage,
  loadCompanionState,
} from './companionStorage';
import {
  getDaysUntilDate,
  loadGpaCourses,
  score10ToGrade,
  sortExamsNearestFirst,
} from './plannerToolsStorage';

const CPP_ARENA_STORAGE_KEY = 'scholaros_cpp_arena_v1';
const VOICE_PRACTICE_STORAGE_KEY = 'scholaros_voice_practice_v1';

export interface WeeklyDayBucket {
  date: string; // YYYY-MM-DD
  shortDate: string; // DD/MM
  weekdayLabel: string; // T2 .. CN
  weekdayOrder: number; // 0=T2 .. 6=CN
  isToday: boolean;
  focusMinutes: number;
  focusSessions: number;
  cppAcCount: number;
  cppContestsCount: number;
  lessonsCompletedCount: number;
  quizAttemptsCount: number;
  sm2ReviewedCount: number;
  voiceTurnsCount: number;
  totalActivityUnits: number;
}

export interface WeeklyDigestSnapshot {
  rangeStart: string; // YYYY-MM-DD
  rangeEnd: string; // YYYY-MM-DD (today)
  daysT2ToCN: WeeklyDayBucket[]; // Ordered T2 -> CN covering the exact last 7 real days
  daysChronological: WeeklyDayBucket[];
  // 7-day totals (100% real data)
  weeklyFocusMinutes: number;
  activeDaysLast7: number;
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  weeklyTargetPct: number;
  streak: number;
  totalAllTimeStudyMinutes: number;
  // C++ AC & Contests
  cppAcLast7: number;
  cppAcTotal: number;
  cppContestsLast7: number;
  cppContestsTotal: number;
  cppContestBestScore: number | null;
  // Lessons
  lessonsCompletedLast7: number;
  lessonsCompletedTotal: number;
  customLessonsCompletedTotal: number;
  curriculumLessonsCompletedTotal: number;
  // Quiz
  quizAttemptsLast7: number;
  quizAvgScoreLast7: number | null;
  quizAttemptsAllTime: number;
  quizAvgScoreAllTime: number | null;
  // SM-2
  sm2ReviewedLast7: number;
  dueCardsCount: number;
  totalCardsCount: number;
  // Voice Practice
  voiceSessionsLast7: number;
  voiceTurnsLast7: number;
  voiceRubricsCount: number;
  voiceLatestRubricScore10: number | null;
  voiceAvgTurnScoreLast7: number | null;
  // Knowledge Tree & Mistake Bank
  treeStageNumber: number;
  treeStageLabel: string;
  treeProgressToNext: number;
  treePoints: number;
  breakthroughsLast7: number;
  unresolvedMistakesCount: number;
  resolvedMistakesCount: number;
  totalMistakesCount: number;
  newMistakesLast7: number;
  sampleMistakes: string[];
  // Tasks, Domains, GPA, Exams
  completedTasksCount: number;
  pendingTasksCount: number;
  spacedReviewTasksPending: number;
  topDomains: Array<{ label: string; minutes: number }>;
  gpa4: number | null;
  gpa10: number | null;
  gpaCredits: number;
  upcomingExams: Array<{
    id: string;
    title: string;
    date: string;
    targetScore?: string;
    daysLeft: number;
  }>;
  // Auto-computed highlights & weaknesses from 100% real data
  autoHighlights: string[];
  autoWeaknesses: string[];
  hasAnyActivityLast7: boolean;
}

interface RawCppArena {
  solvedIds?: unknown[];
  solvedDates?: Record<string, string>;
  contestHistory?: Array<{
    dateStr?: string;
    finishedAt?: string;
    totalScore?: number;
    maxScore?: number;
    acCount?: number;
  }>;
}

function readRealCppArena(): {
  solvedIds: string[];
  solvedDates: Record<string, string>;
  contestHistory: Array<{ dateStr: string; totalScore: number; maxScore: number; acCount: number }>;
} {
  if (typeof window === 'undefined') {
    return { solvedIds: [], solvedDates: {}, contestHistory: [] };
  }
  try {
    const raw = window.localStorage.getItem(CPP_ARENA_STORAGE_KEY);
    if (!raw) return { solvedIds: [], solvedDates: {}, contestHistory: [] };
    const parsed = JSON.parse(raw) as RawCppArena | null;
    if (!parsed || typeof parsed !== 'object') {
      return { solvedIds: [], solvedDates: {}, contestHistory: [] };
    }
    const solvedIds = Array.isArray(parsed.solvedIds)
      ? Array.from(new Set(parsed.solvedIds.filter((x): x is string => typeof x === 'string')))
      : [];
    const solvedDates: Record<string, string> = {};
    if (parsed.solvedDates && typeof parsed.solvedDates === 'object') {
      for (const [k, v] of Object.entries(parsed.solvedDates)) {
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
          solvedDates[k] = v;
        }
      }
    }
    const contestHistory = Array.isArray(parsed.contestHistory)
      ? parsed.contestHistory
          .filter((c) => Boolean(c && typeof c === 'object'))
          .map((c) => {
            const dateStr =
              typeof c.dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.dateStr)
                ? c.dateStr
                : typeof c.finishedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(c.finishedAt)
                  ? c.finishedAt.slice(0, 10)
                  : '';
            return {
              dateStr,
              totalScore: typeof c.totalScore === 'number' ? c.totalScore : 0,
              maxScore: typeof c.maxScore === 'number' && c.maxScore > 0 ? c.maxScore : 300,
              acCount: typeof c.acCount === 'number' ? c.acCount : 0,
            };
          })
          .filter((c) => Boolean(c.dateStr))
      : [];
    return { solvedIds, solvedDates, contestHistory };
  } catch {
    return { solvedIds: [], solvedDates: {}, contestHistory: [] };
  }
}

function readRealVoiceSessions(): VoicePracticeSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VOICE_PRACTICE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is VoicePracticeSession =>
        Boolean(s && typeof s === 'object' && typeof s.id === 'string' && Array.isArray(s.turns))
    );
  } catch {
    return [];
  }
}

function toDateStrOnly(isoOrDate?: string): string {
  if (!isoOrDate || typeof isoOrDate !== 'string') return '';
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(isoOrDate.trim());
  return match ? match[1] : '';
}

function getWeekdayMeta(dateStr: string): { label: string; order: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  const jsDay = dt.getDay(); // 0=Sun, 1=Mon..6=Sat
  const labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const order = jsDay === 0 ? 6 : jsDay - 1; // 0=T2..6=CN
  return { label: labels[jsDay] || 'T2', order };
}

export function buildWeeklyDigestSnapshot(params: {
  data: ScholarData;
  exams: ExamCountdown[];
  completedCurriculumIds?: string[];
  totalCurriculumLessonsCount?: number;
  todayStr?: string;
}): WeeklyDigestSnapshot {
  const {
    data,
    exams,
    completedCurriculumIds = [],
    totalCurriculumLessonsCount = 12,
  } = params;
  const todayStr = params.todayStr || getTodayDateStr();

  // Build exact last-7-days window ending today
  const last7Dates: string[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    last7Dates.push(addDaysToDateStr(todayStr, offset));
  }
  const last7Set = new Set(last7Dates);

  const bucketMap = new Map<string, WeeklyDayBucket>();
  for (const date of last7Dates) {
    const { label, order } = getWeekdayMeta(date);
    bucketMap.set(date, {
      date,
      shortDate: formatShortDateVi(date),
      weekdayLabel: label,
      weekdayOrder: order,
      isToday: date === todayStr,
      focusMinutes: 0,
      focusSessions: 0,
      cppAcCount: 0,
      cppContestsCount: 0,
      lessonsCompletedCount: 0,
      quizAttemptsCount: 0,
      sm2ReviewedCount: 0,
      voiceTurnsCount: 0,
      totalActivityUnits: 0,
    });
  }

  // 1. Focus Sessions (last 7 days + all-time)
  let totalAllTimeStudyMinutes = 0;
  const domainMins = new Map<string, number>();
  for (const s of data.sessions) {
    const mins = Math.max(0, Number(s.minutes) || 0);
    totalAllTimeStudyMinutes += mins;
    const dStr = toDateStrOnly(s.date);
    const bucket = bucketMap.get(dStr);
    if (bucket) {
      bucket.focusMinutes += mins;
      bucket.focusSessions += 1;
      const label = DOMAIN_MAP[s.domain]?.shortLabel || s.domain;
      domainMins.set(label, (domainMins.get(label) || 0) + mins);
    }
  }
  const topDomains = Array.from(domainMins.entries())
    .map(([label, minutes]) => ({ label, minutes }))
    .sort((a, b) => b.minutes - a.minutes);

  // 2. C++ Arena AC & Contests
  const cppArena = readRealCppArena();
  let cppAcLast7 = 0;
  for (const [, solvedDate] of Object.entries(cppArena.solvedDates)) {
    const bucket = bucketMap.get(solvedDate);
    if (bucket) {
      bucket.cppAcCount += 1;
      cppAcLast7 += 1;
    }
  }
  let cppContestsLast7 = 0;
  let cppContestBestScore: number | null = null;
  for (const contest of cppArena.contestHistory) {
    const pct = Math.round((contest.totalScore / Math.max(1, contest.maxScore)) * 100);
    if (cppContestBestScore === null || pct > cppContestBestScore) {
      cppContestBestScore = pct;
    }
    const bucket = bucketMap.get(contest.dateStr);
    if (bucket) {
      bucket.cppContestsCount += 1;
      cppContestsLast7 += 1;
    }
  }

  // 3. Lessons Completed (Custom Imported Lessons + Curriculum)
  const customLessons = loadCustomLessons();
  let customLessonsCompletedTotal = 0;
  let lessonsCompletedLast7 = 0;
  for (const lesson of customLessons) {
    if (lesson.completed) {
      customLessonsCompletedTotal += 1;
      const doneDate = toDateStrOnly(lesson.completedAt || lesson.updatedAt || lesson.createdAt);
      const bucket = bucketMap.get(doneDate);
      if (bucket) {
        bucket.lessonsCompletedCount += 1;
        lessonsCompletedLast7 += 1;
      }
    }
  }
  const curriculumLessonsCompletedTotal = completedCurriculumIds.length;
  const lessonsCompletedTotal = customLessonsCompletedTotal + curriculumLessonsCompletedTotal;

  // 4. Quiz Attempts (last 7 days + all-time)
  const allAttempts = data.quizzes.flatMap((q) => q.attempts || []).filter((a) => a.total > 0);
  const last7Attempts = allAttempts.filter((a) => last7Set.has(toDateStrOnly(a.completedAt)));
  for (const att of last7Attempts) {
    const bucket = bucketMap.get(toDateStrOnly(att.completedAt));
    if (bucket) {
      bucket.quizAttemptsCount += 1;
    }
  }
  const quizAvgScoreLast7 =
    last7Attempts.length > 0
      ? Math.round(
          (last7Attempts.reduce((sum, a) => sum + a.score / a.total, 0) / last7Attempts.length) *
            100
        )
      : null;
  const quizAvgScoreAllTime =
    allAttempts.length > 0
      ? Math.round(
          (allAttempts.reduce((sum, a) => sum + a.score / a.total, 0) / allAttempts.length) * 100
        )
      : null;

  // 5. SM-2 Flashcards
  let sm2ReviewedLast7 = 0;
  for (const card of data.cards) {
    const revDate = toDateStrOnly(card.lastReviewed);
    const bucket = bucketMap.get(revDate);
    if (bucket) {
      bucket.sm2ReviewedCount += 1;
      sm2ReviewedLast7 += 1;
    }
  }
  const totalCardsCount = data.cards.length;
  const dueCardsCount = data.cards.filter((c) => isCardDue(c, todayStr)).length;

  // 6. Voice Practice Sessions & Rubrics
  const voiceSessions = readRealVoiceSessions();
  const activeVoiceSessionIdsLast7 = new Set<string>();
  let voiceTurnsLast7 = 0;
  let voiceTurnScoreSum = 0;
  let voiceRubricsCount = 0;
  let voiceLatestRubricScore10: number | null = null;
  let latestRubricTime = 0;

  for (const session of voiceSessions) {
    if (session.rubric && typeof session.rubric.overallScore10 === 'number') {
      voiceRubricsCount += 1;
      const ts = Date.parse(session.rubric.generatedAt || session.updatedAt || '') || 0;
      if (voiceLatestRubricScore10 === null || ts >= latestRubricTime) {
        latestRubricTime = ts;
        voiceLatestRubricScore10 = session.rubric.overallScore10;
      }
    }
    for (const turn of session.turns) {
      const turnDate = toDateStrOnly(turn.timestamp);
      const bucket = bucketMap.get(turnDate);
      if (bucket) {
        bucket.voiceTurnsCount += 1;
        voiceTurnsLast7 += 1;
        activeVoiceSessionIdsLast7.add(session.id);
        voiceTurnScoreSum +=
          (turn.feedback.pronunciationScore +
            turn.feedback.grammarScore +
            turn.feedback.contentScore) /
          3;
      }
    }
  }
  const voiceAvgTurnScoreLast7 =
    voiceTurnsLast7 > 0 ? Math.round(voiceTurnScoreSum / voiceTurnsLast7) : null;

  // Finalize daily activity units
  for (const bucket of bucketMap.values()) {
    const focusBlocks = bucket.focusMinutes > 0 ? Math.max(1, Math.round(bucket.focusMinutes / 20)) : 0;
    bucket.totalActivityUnits =
      focusBlocks +
      bucket.cppAcCount * 2 +
      bucket.cppContestsCount * 3 +
      bucket.lessonsCompletedCount * 2 +
      bucket.quizAttemptsCount * 2 +
      (bucket.sm2ReviewedCount > 0 ? Math.min(4, Math.ceil(bucket.sm2ReviewedCount / 5)) : 0) +
      bucket.voiceTurnsCount;
  }

  const daysChronological = last7Dates.map((d) => bucketMap.get(d)!);
  const daysT2ToCN = [...daysChronological].sort((a, b) => a.weekdayOrder - b.weekdayOrder);

  const weeklyFocusMinutes = daysChronological.reduce((sum, d) => sum + d.focusMinutes, 0);
  const activeDaysLast7 = daysChronological.filter(
    (d) =>
      d.focusMinutes > 0 ||
      d.cppAcCount > 0 ||
      d.cppContestsCount > 0 ||
      d.lessonsCompletedCount > 0 ||
      d.quizAttemptsCount > 0 ||
      d.sm2ReviewedCount > 0 ||
      d.voiceTurnsCount > 0
  ).length;

  const dailyTargetMinutes = Math.max(15, data.settings.dailyTargetMinutes || 45);
  const weeklyTargetMinutes = dailyTargetMinutes * 7;
  const weeklyTargetPct = Math.min(100, Math.round((weeklyFocusMinutes / weeklyTargetMinutes) * 100));
  const streak = calculateStreak(data.sessions);

  // 7. Knowledge Tree & Mistake Bank
  const companionState = loadCompanionState();
  const treeInfo = getKnowledgeTreeStage(
    totalAllTimeStudyMinutes,
    lessonsCompletedTotal,
    companionState,
    new Date(),
    {
      streakDays: streak,
      totalCurriculumLessons: totalCurriculumLessonsCount,
    }
  );
  const breakthroughsLast7 = companionState.breakthroughs.filter((b) =>
    last7Set.has(toDateStrOnly(b.date))
  ).length;

  const mistakes = data.mistakes || [];
  const unresolvedMistakes = mistakes.filter((m) => !m.resolved);
  const resolvedMistakesCount = mistakes.length - unresolvedMistakes.length;
  const newMistakesLast7 = mistakes.filter((m) => last7Set.has(toDateStrOnly(m.createdAt))).length;
  const sampleMistakes = unresolvedMistakes
    .slice(0, 5)
    .map((m) => `[${m.sourceTitle}] ${m.prompt.slice(0, 100)}`);

  // Tasks
  const completedTasksCount = data.tasks.filter((t) => t.status === 'done').length;
  const pendingTasksCount = data.tasks.length - completedTasksCount;
  const spacedReviewTasksPending = data.tasks.filter(
    (t) =>
      t.status !== 'done' &&
      (t.title.includes('#on-ngat-quang') || (t.tags || []).includes('#on-ngat-quang'))
  ).length;

  // GPA
  const gpaCourses = loadGpaCourses();
  const gpaCredits = gpaCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
  let gpa4: number | null = null;
  let gpa10: number | null = null;
  if (gpaCredits > 0) {
    const weighted10 = gpaCourses.reduce(
      (sum, c) => sum + (Number(c.score10) || 0) * (Number(c.credits) || 0),
      0
    );
    const weighted4 = gpaCourses.reduce(
      (sum, c) => sum + score10ToGrade(Number(c.score10) || 0).gpa4 * (Number(c.credits) || 0),
      0
    );
    gpa10 = Number((weighted10 / gpaCredits).toFixed(2));
    gpa4 = Number((weighted4 / gpaCredits).toFixed(2));
  }

  // Upcoming Exams
  const upcomingExams = sortExamsNearestFirst(exams)
    .map((ex) => ({
      id: ex.id,
      title: ex.title,
      date: ex.date,
      targetScore: ex.targetScore,
      daysLeft: getDaysUntilDate(ex.date, todayStr),
    }))
    .filter((ex) => ex.daysLeft >= 0)
    .slice(0, 4);

  // Automatic real-data highlights & weaknesses (zero hallucination)
  const autoHighlights: string[] = [];
  if (weeklyFocusMinutes > 0) {
    autoHighlights.push(
      `Ghi nhận ${weeklyFocusMinutes} phút Focus thật trong 7 ngày qua (${activeDaysLast7}/7 ngày hoạt động, đạt ${weeklyTargetPct}% mục tiêu tuần).`
    );
  }
  if (cppAcLast7 > 0 || cppContestsLast7 > 0) {
    autoHighlights.push(
      `Đấu trường C++: hoàn thành ${cppAcLast7} bài AC mới${cppContestsLast7 > 0 ? ` và ${cppContestsLast7} kỳ Contest` : ''} trong tuần (tổng ${cppArena.solvedIds.length} bài AC).`
    );
  }
  if (lessonsCompletedLast7 > 0) {
    autoHighlights.push(
      `Hoàn tất ${lessonsCompletedLast7} bài học trong 7 ngày (tổng ${lessonsCompletedTotal} bài học đã xong).`
    );
  }
  if (last7Attempts.length > 0 && quizAvgScoreLast7 !== null) {
    autoHighlights.push(
      `Làm ${last7Attempts.length} lượt Quiz với điểm trung bình thật ${quizAvgScoreLast7}%.`
    );
  }
  if (sm2ReviewedLast7 > 0) {
    autoHighlights.push(`Ôn tập ${sm2ReviewedLast7} thẻ nhớ SM-2 trong tuần để củng cố trí nhớ dài hạn.`);
  }
  if (voiceTurnsLast7 > 0) {
    autoHighlights.push(
      `Luyện nói & Vấn đáp ${activeVoiceSessionIdsLast7.size} buổi (${voiceTurnsLast7} lượt${voiceLatestRubricScore10 !== null ? `, Rubric gần nhất ${voiceLatestRubricScore10.toFixed(1)}/10` : ''}).`
    );
  }
  if (resolvedMistakesCount > 0) {
    autoHighlights.push(`Đã gỡ được ${resolvedMistakesCount}/${mistakes.length} lỗi trong Sổ lỗi sai.`);
  }
  if (autoHighlights.length === 0) {
    autoHighlights.push(
      `Cây Tri Thức đang ở Giai đoạn ${treeInfo.stageNumber}/6 (${treeInfo.label}) — sẵn sàng bắt đầu tuần mới từ một phiên Focus 25 phút.`
    );
  }

  const autoWeaknesses: string[] = [];
  if (unresolvedMistakes.length > 0) {
    autoWeaknesses.push(
      `Còn ${unresolvedMistakes.length} lỗi sai chưa gỡ trong Sổ lỗi sai${newMistakesLast7 > 0 ? ` (+${newMistakesLast7} lỗi mới tuần này)` : ''} — cần ưu tiên xử lý trước khi ôn bài mới.`
    );
  }
  if (dueCardsCount > 0) {
    autoWeaknesses.push(
      `Có ${dueCardsCount}/${totalCardsCount} thẻ Flashcard SM-2 đang đến hạn ôn cần dọn sạch đầu tuần.`
    );
  }
  if (activeDaysLast7 < 4) {
    autoWeaknesses.push(
      `Nhịp học chưa đều (${activeDaysLast7}/7 ngày có hoạt động, ${weeklyFocusMinutes}/${weeklyTargetMinutes} phút mục tiêu) — nên chia nhỏ phiên 25 phút mỗi ngày.`
    );
  }
  if (quizAvgScoreLast7 !== null && quizAvgScoreLast7 < 75) {
    autoWeaknesses.push(
      `Điểm trung bình Quiz 7 ngày đang ở mức ${quizAvgScoreLast7}% — cần ôn lại lý thuyết cốt lõi và làm lại các câu hay nhầm.`
    );
  }
  if (upcomingExams.length > 0 && upcomingExams[0].daysLeft <= 14) {
    autoWeaknesses.push(
      `Kỳ thi gần nhất "${upcomingExams[0].title}" chỉ còn ${upcomingExams[0].daysLeft === 0 ? 'hôm nay' : `${upcomingExams[0].daysLeft} ngày`} — cần dồn trọng tâm ôn đề và lịch ôn 1-3-7-14.`
    );
  }
  if (spacedReviewTasksPending > 0) {
    autoWeaknesses.push(
      `Đang có ${spacedReviewTasksPending} mốc ôn ngắt quãng (#on-ngat-quang) chờ hoàn thành trong Kế hoạch.`
    );
  }
  if (autoWeaknesses.length === 0) {
    autoWeaknesses.push(
      'Chưa phát hiện điểm nghẽn tồn đọng nào lớn — tuần tới nên duy trì nhịp Focus đều, làm thêm Quiz kiểm chứng và luyện 1 buổi Vấn đáp Rubric.'
    );
  }

  const hasAnyActivityLast7 = activeDaysLast7 > 0;

  return {
    rangeStart: last7Dates[0],
    rangeEnd: todayStr,
    daysT2ToCN,
    daysChronological,
    weeklyFocusMinutes,
    activeDaysLast7,
    dailyTargetMinutes,
    weeklyTargetMinutes,
    weeklyTargetPct,
    streak,
    totalAllTimeStudyMinutes,
    cppAcLast7,
    cppAcTotal: cppArena.solvedIds.length,
    cppContestsLast7,
    cppContestsTotal: cppArena.contestHistory.length,
    cppContestBestScore,
    lessonsCompletedLast7,
    lessonsCompletedTotal,
    customLessonsCompletedTotal,
    curriculumLessonsCompletedTotal,
    quizAttemptsLast7: last7Attempts.length,
    quizAvgScoreLast7,
    quizAttemptsAllTime: allAttempts.length,
    quizAvgScoreAllTime,
    sm2ReviewedLast7,
    dueCardsCount,
    totalCardsCount,
    voiceSessionsLast7: activeVoiceSessionIdsLast7.size,
    voiceTurnsLast7,
    voiceRubricsCount,
    voiceLatestRubricScore10,
    voiceAvgTurnScoreLast7,
    treeStageNumber: treeInfo.stageNumber,
    treeStageLabel: treeInfo.label,
    treeProgressToNext: treeInfo.progressToNext,
    treePoints: companionState.treePoints,
    breakthroughsLast7,
    unresolvedMistakesCount: unresolvedMistakes.length,
    resolvedMistakesCount,
    totalMistakesCount: mistakes.length,
    newMistakesLast7,
    sampleMistakes,
    completedTasksCount,
    pendingTasksCount,
    spacedReviewTasksPending,
    topDomains,
    gpa4,
    gpa10,
    gpaCredits,
    upcomingExams,
    autoHighlights: autoHighlights.slice(0, 4),
    autoWeaknesses: autoWeaknesses.slice(0, 4),
    hasAnyActivityLast7,
  };
}

export function buildWeeklyDigestMarkdown(params: {
  snapshot: WeeklyDigestSnapshot;
  userName: string;
  companionName: string;
  aiReport?: {
    reportTitle: string;
    headline: string;
    highlights: string[];
    gaps: string[];
    nextWeekPriorities: Array<{ title: string; reason: string; action: string }>;
    warmClosing: string;
    usedModel?: string;
  } | null;
}): string {
  const { snapshot, userName, companionName, aiReport } = params;
  const title = aiReport?.reportTitle || `Báo cáo Tổng kết Tuần Ultra (${formatShortDateVi(snapshot.rangeStart)} – ${formatShortDateVi(snapshot.rangeEnd)})`;

  const lines: string[] = [
    `# ${title}`,
    '',
    `> Người học: **${userName}** · Khoảng thời gian: **${formatShortDateVi(snapshot.rangeStart)} – ${formatShortDateVi(snapshot.rangeEnd)}** · Dữ liệu thật 100% từ ScholarOS Ultra`,
    '',
    '## 1. 6 Chỉ số học tập thật (7 ngày gần nhất)',
    `- **Phút Focus:** ${snapshot.weeklyFocusMinutes} phút / mục tiêu ${snapshot.weeklyTargetMinutes} phút (${snapshot.activeDaysLast7}/7 ngày hoạt động · đạt ${snapshot.weeklyTargetPct}% · chuỗi ${snapshot.streak} ngày)`,
    `- **C++ AC & Contest:** ${snapshot.cppAcLast7} bài AC mới · ${snapshot.cppContestsLast7} Contest (tổng tích lũy ${snapshot.cppAcTotal} bài AC)`,
    `- **Bài học & Quiz:** ${snapshot.lessonsCompletedLast7} bài học hoàn tất (tổng ${snapshot.lessonsCompletedTotal} bài) · ${snapshot.quizAttemptsLast7} lượt Quiz (${snapshot.quizAvgScoreLast7 !== null ? `TB ${snapshot.quizAvgScoreLast7}%` : 'chưa có điểm tuần này'})`,
    `- **Thẻ nhớ SM-2:** ${snapshot.sm2ReviewedLast7} thẻ đã ôn trong 7 ngày · ${snapshot.dueCardsCount}/${snapshot.totalCardsCount} thẻ đến hạn`,
    `- **Luyện nói & Vấn đáp:** ${snapshot.voiceSessionsLast7} buổi (${snapshot.voiceTurnsLast7} lượt)${snapshot.voiceLatestRubricScore10 !== null ? ` · Phiếu Rubric gần nhất ${snapshot.voiceLatestRubricScore10.toFixed(1)}/10` : ''}`,
    `- **Cây Tri Thức & Sổ lỗi sai:** Giai đoạn ${snapshot.treeStageNumber}/6 (${snapshot.treeStageLabel}, ${snapshot.treeProgressToNext}% sang mốc kế) · ${snapshot.unresolvedMistakesCount} lỗi chưa gỡ / ${snapshot.totalMistakesCount} tổng lỗi`,
    '',
    '## 2. Chi tiết hoạt động 7 ngày (T2 → CN)',
    '| Thứ | Ngày | Focus (ph) | C++ AC | Contest | Bài học | Quiz | Thẻ SM-2 | Luyện nói |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...snapshot.daysT2ToCN.map(
      (d) =>
        `| ${d.weekdayLabel}${d.isToday ? ' (Hôm nay)' : ''} | ${d.shortDate} | ${d.focusMinutes} | ${d.cppAcCount} | ${d.cppContestsCount} | ${d.lessonsCompletedCount} | ${d.quizAttemptsCount} | ${d.sm2ReviewedCount} | ${d.voiceTurnsCount} |`
    ),
    '',
    '## 3. Điểm sáng 7 ngày qua',
    ...(aiReport?.highlights?.length ? aiReport.highlights : snapshot.autoHighlights).map(
      (item) => `- ${item}`
    ),
    '',
    '## 4. Điểm yếu & Lỗ hổng cần ưu tiên tuần tới',
    ...(aiReport?.gaps?.length ? aiReport.gaps : snapshot.autoWeaknesses).map(
      (item) => `- ${item}`
    ),
  ];

  if (snapshot.upcomingExams.length > 0) {
    lines.push(
      '',
      '## 5. Kỳ thi sắp tới',
      ...snapshot.upcomingExams.map(
        (ex) =>
          `- **${ex.title}** (${formatShortDateVi(ex.date)} · ${ex.daysLeft === 0 ? 'Hôm nay' : `còn ${ex.daysLeft} ngày`}${ex.targetScore ? ` · Mục tiêu: ${ex.targetScore}` : ''})`
      )
    );
  }

  if (aiReport) {
    lines.push(
      '',
      `## Chiến lược tuần tới từ ${companionName} (Gemini 4)`,
      `> ${aiReport.headline}`,
      '',
      ...aiReport.nextWeekPriorities.map(
        (p, idx) =>
          `${idx + 1}. **${p.title}**\n   - *Lý do:* ${p.reason}\n   - *Hành động:* ${p.action}`
      ),
      '',
      '---',
      `*${aiReport.warmClosing}*`
    );
  }

  return lines.join('\n');
}

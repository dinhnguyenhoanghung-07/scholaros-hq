import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Droplets,
  FileText,
  Flame,
  Layers,
  Loader2,
  Lock,
  Mic,
  Microscope,
  Moon,
  Paperclip,
  PenLine,
  Play,
  RotateCw,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Upload,
  Volume2,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import {
  ActiveTab,
  DOMAIN_MAP,
  DOMAINS,
  DailyReflection,
  DomainId,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  Note,
  Quiz,
  SM2Rating,
  ScholarData,
  SubjectItem,
} from '../types';
import {
  calculateStreak,
  createId,
  formatShortDateVi,
  formatVietnameseDate,
  getLast7DaysChart,
  getWarmGreeting,
  getWarmSubtitle,
  readFileAsBase64,
} from '../utils/helpers';
import { addDaysToDateStr, calculateSM2, getTodayDateStr, isCardDue } from '../utils/sm2';
import { getNearestUpcomingExam } from '../utils/plannerToolsStorage';
import {
  getSubjectLessonProgress,
  loadCompletedCurriculumIds,
  loadSubjects,
} from '../utils/subjectsStorage';
import {
  CATALOG_LESSON_COUNT,
  CATALOG_LESSON_SUMMARIES,
} from '../data/catalogIndex.generated';
import {
  InboxFlashcardsResult,
  InboxQuizResult,
  InboxSummaryResult,
  generateEveningWrapUp,
  runAIInbox,
} from '../services/aiClient';
import { BlockRichText } from './RichText';
const KnowledgeTreeCard = React.lazy(() =>
  import('./KnowledgeTreeCard').then((m) => ({ default: m.KnowledgeTreeCard }))
);
import type { GuidedSessionSummary } from './GuidedSessionModal';
const GuidedSessionModal = React.lazy(() =>
  import('./GuidedSessionModal').then((m) => ({ default: m.GuidedSessionModal }))
);
const TwoMinuteIgnitionModal = React.lazy(() =>
  import('./TwoMinuteIgnitionModal').then((m) => ({ default: m.TwoMinuteIgnitionModal }))
);
const DailyDiscoveryCard = React.lazy(() =>
  import('./DailyDiscoveryCard').then((m) => ({ default: m.DailyDiscoveryCard }))
);
const DailyStudyPlanCard = React.lazy(() =>
  import('./DailyStudyPlanCard').then((m) => ({ default: m.DailyStudyPlanCard }))
);
import { buildDailyStudyPlan, type DailyStudyPlanStep } from '../utils/dailyStudyPlan';
import type { DailyDiscoveryItem } from '../data/dailyDiscoveriesData';
import type { BgPatternId, MoodThemeId } from '../utils/moodTheme';
import { computeResumeTarget } from '../features/today/todaySummary';
import {
  ACTIVITY_UPDATED_EVENT,
  CPP_ARENA_UPDATED_EVENT,
} from '../utils/learningEvents';
import { CUSTOM_LESSONS_UPDATED_EVENT } from '../utils/customStudyPackStorage';
import {
  DAILY_MICRO_SPARKS,
  getDailyMicroSparkIndex,
  loadDailySparkCompletedDates,
  markDailySparkCompletedToday,
} from '../data/dailyMicroSparks';
import {
  RealMilestoneId,
  WeekDayRhythmItem,
  computeRealWeeklyAndMilestones,
} from '../utils/realActivityStats';
import { triggerCelebration } from '../utils/celebration';
import {
  CompanionState,
  DailyMood,
  activateRestShieldToday,
  addBreakthrough,
  canUseRestShieldThisWeek,
  deleteBreakthrough,
  getTodayMood,
  isRestShieldActiveToday,
  loadCompanionState,
  setTodayMood,
  subscribeCompanionState,
} from '../utils/companionStorage';
import {
  playSoftTap,
  playSuccessChime,
  playTypingKeySound,
  speakText,
} from '../utils/audio';

interface TodayHubProps {
  data: ScholarData;
  exams?: ExamCountdown[];
  subjects?: SubjectItem[];
  completedCurriculumIds?: string[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenSubjectLesson?: (subjectId: string, lessonId: string) => void;
  onStartQuickFocus?: () => void;
  onOpenStudyMethods?: () => void;
  onOpenExams?: () => void;
  onOpenNote: (noteId: string) => void;
  onScheduleNoteReview: (noteId: string, intervalDays: number) => void;
  onToggleTaskDone: (taskId: string) => void;
  onRateCard: (cardId: string, rating: SM2Rating) => void;
  onLogSession: (
    minutes: number,
    domain: DomainId,
    note: string,
    type: 'micro_review' | 'pomodoro' | 'quiz' | 'manual'
  ) => void;
  onSaveNote: (note: Note, openAfter?: boolean) => void;
  onSaveFlashcardsDraft: (
    deckIdOrNew: string,
    newDeckTitle: string,
    domain: DomainId,
    cards: Array<{ front: string; back: string; example: string }>
  ) => void;
  onSaveQuiz: (quiz: Quiz, startNow?: boolean) => void;
  onSaveReflection: (reflection: DailyReflection) => void;
  onQuickAskTutor: (prompt: string) => void;
  onOpenWeeklyReview?: () => void;
  showOnboardingBanner?: boolean;
  onOpenOnboarding?: () => void;
  onDismissOnboardingBanner?: () => void;
  moodTheme?: MoodThemeId;
  bgPattern?: BgPatternId;
  onSelectMoodTheme?: (mood: MoodThemeId) => void;
  onSelectBgPattern?: (pattern: BgPatternId) => void;
}

const HEATMAP_WEEKS = 14;

export const TodayHub: React.FC<TodayHubProps> = ({
  data,
  exams = [],
  subjects: subjectsProp,
  completedCurriculumIds: completedCurriculumIdsProp,
  onNavigate,
  onOpenSubjectLesson,
  onStartQuickFocus,
  onOpenStudyMethods,
  onOpenExams,
  onOpenNote,
  onScheduleNoteReview,
  onToggleTaskDone,
  onRateCard,
  onLogSession,
  onSaveNote,
  onSaveFlashcardsDraft,
  onSaveQuiz,
  onSaveReflection,
  onQuickAskTutor,
  onOpenWeeklyReview,
  showOnboardingBanner = false,
  onOpenOnboarding,
  onDismissOnboardingBanner,
  moodTheme = 'paper',
  bgPattern = 'clean',
  onSelectMoodTheme,
  onSelectBgPattern,
}) => {
  const todayStr = getTodayDateStr();
  const anh = data.settings.userName || 'Anh';
  const em = data.settings.companionName || 'Em';
  const emLower = em.toLowerCase();
  const anhLower = anh.toLowerCase();

  const [quickAskInput, setQuickAskInput] = useState('');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [progressView, setProgressView] = useState<'7days' | 'heatmap'>('7days');
  const [hoveredCell, setHoveredCell] = useState<{ date: string; minutes: number } | null>(null);
  const [sparkIdx, setSparkIdx] = useState<number>(() => getDailyMicroSparkIndex(todayStr));
  const [sparkCompletedDates, setSparkCompletedDates] = useState<string[]>(() =>
    loadDailySparkCompletedDates()
  );
  const [ignitionOpen, setIgnitionOpen] = useState(false);
  const [showExtendedToday, setShowExtendedToday] = useState(false);
  const [realActivityTick, setRealActivityTick] = useState(0);
  const [selectedWeekDay, setSelectedWeekDay] = useState<WeekDayRhythmItem | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);

  // Sync Daily Micro-Spark automatically if calendar date rolls over
  useEffect(() => {
    setSparkIdx(getDailyMicroSparkIndex(todayStr));
    setSparkCompletedDates(loadDailySparkCompletedDates());
  }, [todayStr]);

  // Listen to real activity updates from C++ Arena, Voice, Custom Lessons, and cross-tab storage
  useEffect(() => {
    const bump = () => setRealActivityTick((t) => t + 1);
    window.addEventListener('storage', bump);
    window.addEventListener(CPP_ARENA_UPDATED_EVENT, bump);
    window.addEventListener(ACTIVITY_UPDATED_EVENT, bump);
    window.addEventListener(CUSTOM_LESSONS_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener('storage', bump);
      window.removeEventListener(CPP_ARENA_UPDATED_EVENT, bump);
      window.removeEventListener(ACTIVITY_UPDATED_EVENT, bump);
      window.removeEventListener(CUSTOM_LESSONS_UPDATED_EVENT, bump);
    };
  }, []);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [toolsMenuOpen]);

  const activeSpark = DAILY_MICRO_SPARKS[sparkIdx % DAILY_MICRO_SPARKS.length];
  const isSparkLitToday = sparkCompletedDates.includes(todayStr);

  const handleNextSpark = () => {
    playSoftTap();
    setSparkIdx((prev) => (prev + 1) % DAILY_MICRO_SPARKS.length);
  };

  const handleCompleteDailySpark = () => {
    if (isSparkLitToday) return;
    playSoftTap();
    const updated = markDailySparkCompletedToday(todayStr);
    setSparkCompletedDates(updated);
    triggerCelebration({
      title: `Đã thắp sáng tia lửa học tập hôm nay!`,
      subtitle: `${em} ghi nhận thử thách 3 phút “${activeSpark.challengeTitle}” của ${anhLower} rồi nhé.`,
      xpNote: 'Cây Sồi Cổ Thụ vừa nhận +ánh nắng mới mỗi ngày 🌱',
      treeBoost: 2,
    });
  };

  // Metrics
  const streak = useMemo(() => calculateStreak(data.sessions), [data.sessions]);
  const chart7 = useMemo(() => getLast7DaysChart(data.sessions), [data.sessions]);
  const weeklyMinutes = useMemo(
    () => chart7.reduce((sum, day) => sum + day.minutes, 0),
    [chart7]
  );
  const todayMinutes = useMemo(
    () => data.sessions.filter((s) => s.date === todayStr).reduce((sum, s) => sum + s.minutes, 0),
    [data.sessions, todayStr]
  );
  const targetMinutes = Math.max(15, data.settings.dailyTargetMinutes);
  const progressPct = Math.min(100, Math.round((todayMinutes / targetMinutes) * 100));
  const maxChartMinutes = Math.max(targetMinutes, ...chart7.map((d) => d.minutes), 30);

  const dueCards = useMemo(
    () => data.cards.filter((c) => isCardDue(c, todayStr)),
    [data.cards, todayStr]
  );
  const unresolvedMistakesCount = useMemo(
    () => (data.mistakes || []).filter((m) => !m.resolved).length,
    [data.mistakes]
  );
  const nearestExam = useMemo(() => getNearestUpcomingExam(exams), [exams]);
  const activeSubjects = useMemo(() => subjectsProp ?? loadSubjects(), [subjectsProp]);
  const activeCompletedIds = useMemo(
    () => completedCurriculumIdsProp ?? loadCompletedCurriculumIds(),
    [completedCurriculumIdsProp]
  );

  const resumeTarget = useMemo(
    () =>
      computeResumeTarget({
        subjects: activeSubjects,
        completedCurriculumIds: activeCompletedIds,
        curriculumLessons: CATALOG_LESSON_SUMMARIES,
        dueCardsCount: dueCards.length,
        unresolvedMistakesCount,
      }),
    [activeSubjects, activeCompletedIds, dueCards.length, unresolvedMistakesCount]
  );

  // 100% Real 7-Day Weekly Rhythm (T2..CN) & 8 Persistence Milestones synced with 365-day heatmap
  const weeklyAndMilestones = useMemo(
    () =>
      computeRealWeeklyAndMilestones({
        sessions: data.sessions,
        completedCurriculumIds: activeCompletedIds,
        quizzes: data.quizzes,
        cards: data.cards,
        todayStr,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.sessions, activeCompletedIds, data.quizzes, data.cards, todayStr, realActivityTick]
  );

  const effectiveStreak = Math.max(streak, weeklyAndMilestones.currentStreak);

  // Companion Rhythm, Knowledge Tree & 1-Line Breakthrough Journal
  const [companionState, setCompanionState] = useState<CompanionState>(() => loadCompanionState());
  const [guidedSessionOpen, setGuidedSessionOpen] = useState(false);
  const [breakthroughInput, setBreakthroughInput] = useState('');
  const [breakthroughTag, setBreakthroughTag] = useState('C++');
  const [breakthroughSavedNotice, setBreakthroughSavedNotice] = useState<string | null>(null);
  const [showAllBreakthroughs, setShowAllBreakthroughs] = useState(false);
  const [restShieldNotice, setRestShieldNotice] = useState<string | null>(null);
  const breakthroughNoticeTimerRef = useRef<number | null>(null);
  const restShieldTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCompanionState(loadCompanionState());
    return subscribeCompanionState((next) => setCompanionState(next));
  }, []);

  useEffect(() => {
    return () => {
      if (breakthroughNoticeTimerRef.current) {
        window.clearTimeout(breakthroughNoticeTimerRef.current);
      }
      if (restShieldTimerRef.current) {
        window.clearTimeout(restShieldTimerRef.current);
      }
    };
  }, []);

  const totalStudyMinutes = useMemo(
    () => data.sessions.reduce((sum, s) => sum + s.minutes, 0),
    [data.sessions]
  );
  const todayMood = useMemo(
    () => getTodayMood(companionState),
    [companionState]
  );
  const restShieldActiveToday = useMemo(
    () => isRestShieldActiveToday(companionState, todayStr),
    [companionState, todayStr]
  );
  const canUseRestShield = useMemo(
    () => canUseRestShieldThisWeek(companionState, todayStr),
    [companionState, todayStr]
  );
  const visibleBreakthroughs = useMemo(
    () =>
      showAllBreakthroughs
        ? companionState.breakthroughs
        : companionState.breakthroughs.slice(0, 3),
    [companionState.breakthroughs, showAllBreakthroughs]
  );

  const companionMoodCopy = useMemo(() => {
    if (restShieldActiveToday) {
      return `Hôm nay ${anhLower} đang bật chế độ nghỉ dưỡng giữ nhịp — cứ thả lỏng thật thoải mái, không áp lực gì cả. Khi nào rảnh tay mở nhẹ 5 phút cùng ${emLower} cũng rất vui rồi.`;
    }
    if (todayMood === 'tired') {
      return `Hôm nay hơi mệt một chút cũng không sao đâu ${anhLower} nhé. Mình chỉ cần giữ nhịp nhẹ 5 phút thật êm là đủ giữ trọn mạch học rồi.`;
    }
    if (todayMood === 'energized') {
      return `Năng lượng hôm nay đang rất đẹp! Mình vào ngay 15 phút đổi nhịp cùng ${emLower} để mở khóa 2 câu C++, ôn nhanh thẻ nhớ và tưới Cây Tri Thức nhé.`;
    }
    if (todayMood === 'steady') {
      return `Nhịp ổn định là nền tảng bền nhất. Chỉ cần 15 phút đổi nhịp nhẹ nhàng cùng ${emLower} là đủ thấy đầu óc thông thoáng hơn hẳn.`;
    }
    return `Chọn nhanh cảm giác hôm nay để ${emLower} điều chỉnh nhịp học thật vừa vặn — sung sức thì đi sâu 15 phút, hơi mệt thì giữ nhịp êm 5 phút.`;
  }, [anhLower, emLower, restShieldActiveToday, todayMood]);

  const handleSelectMood = (mood: DailyMood) => {
    playSoftTap();
    const updated = setTodayMood(mood, todayStr);
    setCompanionState(updated);
  };

  const handleActivateRestShield = () => {
    playSoftTap();
    const res = activateRestShieldToday();
    setCompanionState(res.state);
    if (res.activated) {
      playSuccessChime();
      setRestShieldNotice(
        `${em} đã bật Lá chắn nghỉ dưỡng hôm nay — nhịp học của ${anhLower} được giữ trọn vẹn.`
      );
    } else if (res.alreadyActive) {
      setRestShieldNotice(`Hôm nay ${anhLower} đã bật chế độ nghỉ dưỡng giữ nhịp rồi.`);
    } else {
      setRestShieldNotice(`Tuần này ${anhLower} đã dùng lá chắn nghỉ dưỡng rồi, Thứ 2 tuần sau sẽ làm mới nhé.`);
    }
    if (restShieldTimerRef.current) window.clearTimeout(restShieldTimerRef.current);
    restShieldTimerRef.current = window.setTimeout(() => setRestShieldNotice(null), 4200);
  };

  const handleSaveBreakthrough = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = breakthroughInput.trim();
    if (!trimmed) return;
    playSuccessChime();
    const updated = addBreakthrough(trimmed, breakthroughTag, todayStr);
    setCompanionState(updated);
    setBreakthroughInput('');
    setBreakthroughSavedNotice(`Đã lưu dấu ấn & tưới thêm cho Cây Tri Thức 🌱`);
    if (breakthroughNoticeTimerRef.current) {
      window.clearTimeout(breakthroughNoticeTimerRef.current);
    }
    breakthroughNoticeTimerRef.current = window.setTimeout(
      () => setBreakthroughSavedNotice(null),
      3500
    );
  };

  const handleDeleteBreakthrough = (id: string) => {
    playSoftTap();
    const updated = deleteBreakthrough(id);
    setCompanionState(updated);
  };

  const handleGuidedSessionCompleted = (summary: GuidedSessionSummary) => {
    setCompanionState(summary.updatedCompanionState);
  };

  // Heatmap data (integrated into unified Tiến độ học card)
  const heatmapData = useMemo(() => {
    const map = new Map<string, number>();
    data.sessions.forEach((s) => {
      map.set(s.date, (map.get(s.date) || 0) + s.minutes);
    });

    const totalDays = HEATMAP_WEEKS * 7;
    const cols: Array<Array<{ date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }>> = [];
    let total = 0;
    let active = 0;

    for (let w = 0; w < HEATMAP_WEEKS; w++) {
      const col: Array<{ date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
      for (let d = 0; d < 7; d++) {
        const offset = -(totalDays - 1) + w * 7 + d;
        const dateStr = addDaysToDateStr(todayStr, offset);
        const mins = map.get(dateStr) || 0;
        total += mins;
        if (mins > 0) active += 1;
        const level: 0 | 1 | 2 | 3 | 4 =
          mins === 0 ? 0 : mins < 25 ? 1 : mins < 50 ? 2 : mins < 75 ? 3 : 4;
        col.push({ date: dateStr, minutes: mins, level });
      }
      cols.push(col);
    }

    return { grid: cols, totalMinutes: total, activeDays: active };
  }, [data.sessions, todayStr]);

  const heatmapCellClasses: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'bg-[#EFECE6] dark:bg-[#23211E]',
    1: 'bg-[#D6D1C7] dark:bg-[#3A3732]',
    2: 'bg-[#9B958C] dark:bg-[#6B655E]',
    3: 'bg-[#57534E] dark:bg-[#B8B2A7]',
    4: 'bg-[#1C1917] dark:bg-[#F2EFE9]',
  };

  // Incremental Reading notes due today
  const dueReviewNotes = useMemo(
    () =>
      data.notes
        .filter((n) => n.nextReviewDate && n.nextReviewDate <= todayStr)
        .sort((a, b) => (a.nextReviewDate || '').localeCompare(b.nextReviewDate || '')),
    [data.notes, todayStr]
  );

  // Programming & Tech priority #1 summary
  const itTasks = useMemo(
    () => data.tasks.filter((t) => t.domain === 'it' && t.status !== 'done'),
    [data.tasks]
  );
  const itPinnedNote = useMemo(
    () =>
      data.notes.find((n) => n.domain === 'it' && n.pinned) ||
      data.notes.find((n) => n.domain === 'it'),
    [data.notes]
  );
  const itActiveResource = useMemo(
    () => (data.library || []).find((r) => r.domain === 'it' && r.status === 'studying'),
    [data.library]
  );

  // Priority tasks (Programming & Tech boosted first, then priority)
  const priorityTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.status !== 'done')
        .sort((a, b) => {
          if (a.domain === 'it' && b.domain !== 'it') return -1;
          if (b.domain === 'it' && a.domain !== 'it') return 1;
          const pOrder = { high: 0, medium: 1, low: 2 };
          return pOrder[a.priority] - pOrder[b.priority];
        })
        .slice(0, 5),
    [data.tasks]
  );

  // Latest Reflection
  const todayReflection = useMemo(
    () => (data.reflections || []).find((r) => r.date === todayStr) || null,
    [data.reflections, todayStr]
  );

  // Evening Wrap-Up Modal State
  const [wrapOpen, setWrapOpen] = useState(false);
  const [refHighlight, setRefHighlight] = useState('');
  const [refBlocker, setRefBlocker] = useState('');
  const [refTomorrow, setRefTomorrow] = useState('');
  const [wrapLoading, setWrapLoading] = useState(false);
  const [wrapError, setWrapError] = useState<string | null>(null);
  const [wrapSavedMsg, setWrapSavedMsg] = useState<string | null>(null);

  const openWrapModal = () => {
    setRefHighlight(todayReflection?.highlight || '');
    setRefBlocker(todayReflection?.blocker || '');
    setRefTomorrow(todayReflection?.tomorrowPriority || '');
    setWrapSavedMsg(todayReflection?.aiEncouragement || null);
    setWrapError(null);
    setWrapOpen(true);
  };

  const handleSaveWrapUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refHighlight.trim() && !refTomorrow.trim()) {
      setWrapError(`Anh viết ngắn gọn một dòng để ${emLower} lưu lại và động viên anh nhé 💛`);
      return;
    }
    setWrapError(null);
    setWrapLoading(true);
    let encouragement = '';
    try {
      const res = await generateEveningWrapUp({
        highlight: refHighlight.trim(),
        blocker: refBlocker.trim(),
        tomorrowPriority: refTomorrow.trim(),
        todayMinutes,
        userName: anh,
        companionName: em,
      });
      encouragement = res.encouragement;
    } catch (err) {
      setWrapError(
        err instanceof Error
          ? err.message
          : 'Chưa kết nối được AI, nhưng em đã lưu nhật ký cuối ngày cho anh rồi nhé 💛'
      );
    } finally {
      setWrapLoading(false);
    }

    const reflection: DailyReflection = {
      id: todayReflection?.id || createId('ref'),
      date: todayStr,
      highlight: refHighlight.trim(),
      blocker: refBlocker.trim(),
      tomorrowPriority: refTomorrow.trim(),
      aiEncouragement: encouragement || todayReflection?.aiEncouragement,
      createdAt: new Date().toISOString(),
    };
    onSaveReflection(reflection);
    if (encouragement) setWrapSavedMsg(encouragement);
  };

  // 2-Minute Micro Review Modal
  const [microOpen, setMicroOpen] = useState(false);
  const [microQueue, setMicroQueue] = useState<Flashcard[]>([]);
  const [microIdx, setMicroIdx] = useState(0);
  const [microFlipped, setMicroFlipped] = useState(false);
  const [microCompleted, setMicroCompleted] = useState(false);

  const startMicroReview = () => {
    const pool =
      dueCards.length >= 3
        ? dueCards.slice(0, 3)
        : [...dueCards, ...data.cards.filter((c) => !dueCards.includes(c))].slice(0, 3);
    if (pool.length === 0) {
      onNavigate('flashcards');
      return;
    }
    setMicroQueue(pool);
    setMicroIdx(0);
    setMicroFlipped(false);
    setMicroCompleted(false);
    setMicroOpen(true);
  };

  const handleMicroRate = (rating: SM2Rating) => {
    const current = microQueue[microIdx];
    if (!current) return;
    onRateCard(current.id, rating);
    if (microIdx + 1 >= microQueue.length) {
      setMicroCompleted(true);
      onLogSession(2, 'it', `Khởi động nhẹ 2 phút cùng ${emLower} (3 thẻ SM-2)`, 'micro_review');
    } else {
      setMicroIdx((prev) => prev + 1);
      setMicroFlipped(false);
    }
  };

  // AI Inbox State
  const [inboxText, setInboxText] = useState('');
  const [inboxYoutube, setInboxYoutube] = useState('');
  const [inboxDomain, setInboxDomain] = useState<DomainId>('it');
  const [uploadedFile, setUploadedFile] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [inboxLoading, setInboxLoading] = useState<'summary' | 'flashcards' | 'quiz' | null>(null);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [summaryDraft, setSummaryDraft] = useState<InboxSummaryResult | null>(null);
  const [flashcardsDraft, setFlashcardsDraft] = useState<
    (InboxFlashcardsResult & { selected: boolean[]; targetDeckId: string }) | null
  >(null);
  const [quizDraft, setQuizDraft] = useState<InboxQuizResult | null>(null);
  const [inboxSuccessMsg, setInboxSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInboxError(null);
    if (file.size > 12 * 1024 * 1024) {
      setInboxError('Tệp vượt quá giới hạn 12MB rồi anh ơi. Anh chọn tệp gọn hơn giúp em nhé.');
      return;
    }
    try {
      const parsed = await readFileAsBase64(file);
      setUploadedFile(parsed);
    } catch (err) {
      setInboxError(err instanceof Error ? err.message : 'Em chưa đọc được tệp này.');
    } finally {
      e.target.value = '';
    }
  };

  const handleRunInbox = async (mode: 'summary' | 'flashcards' | 'quiz') => {
    setInboxError(null);
    setInboxSuccessMsg(null);
    if (!inboxText.trim() && !inboxYoutube.trim() && !uploadedFile) {
      setInboxError(
        `Anh dán đoạn văn bản, liên kết/transcript YouTube hoặc tải PDF/ảnh để ${emLower} chắt lọc giúp nhé ☕`
      );
      return;
    }
    setInboxLoading(mode);
    setSummaryDraft(null);
    setFlashcardsDraft(null);
    setQuizDraft(null);

    try {
      const res = await runAIInbox({
        mode,
        text: inboxText.trim() || undefined,
        youtubeUrl: inboxYoutube.trim() || undefined,
        fileBase64: uploadedFile?.base64,
        fileMimeType: uploadedFile?.mimeType,
        fileName: uploadedFile?.name,
        domain: DOMAIN_MAP[inboxDomain].label,
        userName: anh,
        companionName: em,
      });

      if (res.mode === 'summary') {
        setSummaryDraft(res.data);
      } else if (res.mode === 'flashcards') {
        setFlashcardsDraft({
          ...res.data,
          selected: res.data.cards.map(() => true),
          targetDeckId: '__new__',
        });
      } else if (res.mode === 'quiz') {
        setQuizDraft(res.data);
      }
    } catch (err) {
      setInboxError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi xử lý tài liệu.');
    } finally {
      setInboxLoading(null);
    }
  };

  const handleCommitSummary = (openNow: boolean) => {
    if (!summaryDraft) return;
    const newNote: Note = {
      id: createId('note'),
      title: summaryDraft.title || `Tóm tắt ${emLower} soạn cho ${anhLower}`,
      domain: inboxDomain,
      tags: summaryDraft.tags?.length ? summaryDraft.tags : ['tóm-tắt-ai'],
      content: summaryDraft.markdown,
      pinned: false,
      nextReviewDate: addDaysToDateStr(todayStr, 3),
      reviewIntervalDays: 3,
      createdAt: todayStr,
      updatedAt: todayStr,
    };
    onSaveNote(newNote, openNow);
    setSummaryDraft(null);
    setInboxSuccessMsg(
      `Em đã cất bản tóm tắt vào Sổ tay Tri thức và hẹn đọc lại sau 3 ngày cho ${anhLower} rồi nhé ✨`
    );
  };

  const handleCommitFlashcards = () => {
    if (!flashcardsDraft) return;
    const chosen = flashcardsDraft.cards.filter((_, idx) => flashcardsDraft.selected[idx]);
    if (chosen.length === 0) {
      setInboxError('Anh chọn ít nhất 1 thẻ trước khi lưu nhé.');
      return;
    }
    onSaveFlashcardsDraft(
      flashcardsDraft.targetDeckId,
      flashcardsDraft.suggestedDeckTitle || 'Bộ thẻ từ tài liệu',
      inboxDomain,
      chosen
    );
    setFlashcardsDraft(null);
    setInboxSuccessMsg(
      `Em đã thêm ${chosen.length} thẻ Flashcard vào kho ôn SM-2 cho ${anhLower} rồi ✨`
    );
  };

  const handleCommitQuiz = (startNow: boolean) => {
    if (!quizDraft) return;
    const newQuiz: Quiz = {
      id: createId('quiz'),
      title: quizDraft.title || 'Bài kiểm tra từ Hộp thả tài liệu',
      domain: inboxDomain,
      timeLimitMinutes: Math.max(4, quizDraft.questions.length * 1),
      questions: quizDraft.questions.map((q) => ({
        id: createId('q'),
        question: q.question,
        options: q.options.slice(0, 4),
        correctIndex: Math.min(3, Math.max(0, q.correctIndex)),
        explanation: q.explanation,
      })),
      attempts: [],
      createdAt: todayStr,
    };
    onSaveQuiz(newQuiz, startNow);
    setQuizDraft(null);
    setInboxSuccessMsg(`Em đã lưu bài Quiz mới vào thư viện cho ${anhLower} rồi nhé ✨`);
  };

  const hasInboxDraftOrInput = Boolean(
    summaryDraft || flashcardsDraft || quizDraft || uploadedFile || inboxText.trim() || inboxYoutube.trim()
  );

  const currentMicroCard = microQueue[microIdx];
  const currentMicroDeck: FlashcardDeck | undefined = currentMicroCard
    ? data.decks.find((d) => d.id === currentMicroCard.deckId)
    : undefined;

  const dailyStudyPlan = useMemo(
    () =>
      buildDailyStudyPlan({
        dateStr: todayStr,
        dueCardsCount: dueCards.length,
        unresolvedMistakesCount,
        nearestExam,
        resumeTarget,
        subjects: activeSubjects,
      }),
    [dueCards.length, activeSubjects, nearestExam, resumeTarget, todayStr, unresolvedMistakesCount]
  );

  const handleExecutePlanStep = (step: DailyStudyPlanStep) => {
    if (step.subjectId && step.lessonId && onOpenSubjectLesson) {
      onOpenSubjectLesson(step.subjectId, step.lessonId);
      return;
    }
    if (step.subjectId && onOpenSubjectLesson) {
      onOpenSubjectLesson(step.subjectId, '');
      return;
    }
    onNavigate(step.targetTab);
  };

  const handleCreateDiscoveryFlashcard = (item: DailyDiscoveryItem) => {
    const existingDeck = data.decks.find(
      (d) => d.title.trim().toLowerCase() === 'điều mới mỗi ngày'
    );
    onSaveFlashcardsDraft(
      existingDeck ? existingDeck.id : '__new__',
      'Điều mới mỗi ngày',
      item.domain,
      [
        {
          front: `${item.categoryEmoji} ${item.quiz.question}`,
          back: `${item.quiz.options[item.quiz.correctIndex]} — ${item.quiz.explanation}`,
          example: item.takeaway,
        },
      ]
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2.5 sm:py-8 space-y-2.5 sm:space-y-6">
      {/* 1. Slim 1-Row Greeting + Tiện ích Dropdown */}
      <header className="flex flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 pb-2 sm:pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-300 tabular-nums">
            {formatVietnameseDate()}
          </p>
          <h1 className="mt-0.5 sm:mt-1 text-base sm:text-xl font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-1 sm:line-clamp-2">
            {getWarmGreeting(anh)}
          </h1>
          <p className="hidden sm:block mt-0.5 text-[13px] text-stone-600 dark:text-stone-300 line-clamp-1">
            {getWarmSubtitle(em)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div ref={toolsMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setToolsMenuOpen((v) => !v)}
              aria-expanded={toolsMenuOpen}
              aria-haspopup="menu"
              className="min-h-[40px] sm:min-h-[44px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs sm:text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Tiện ích</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-stone-600 dark:text-stone-300 transition-transform duration-150 ${
                  toolsMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {toolsMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-56 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-lg p-1.5 z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    startMicroReview();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-[13px] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                  <span>Khởi động nhẹ 2 phút</span>
                </button>
                {onOpenStudyMethods && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      onOpenStudyMethods();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-[13px] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                    <span>Phương pháp học (12)</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    openWrapModal();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-[13px] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                >
                  <Moon className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                  <span>Tổng kết cuối ngày</span>
                </button>
                {onOpenWeeklyReview && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      onOpenWeeklyReview();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-[13px] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                    <span>Báo cáo Tuần</span>
                  </button>
                )}
                {onOpenOnboarding && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      onOpenOnboarding();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-[13px] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                    <span>Thiết lập nhanh</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Compact 1-Line Dismissible Onboarding Strip */}
      {showOnboardingBanner && onOpenOnboarding && (
        <div className="px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F7F4EE] dark:bg-[#1E1C19] flex flex-row items-center justify-between gap-2">
          <p className="text-xs sm:text-[13px] text-stone-600 dark:text-stone-300 truncate">
            <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Mới mở ScholarOS?
            </strong>{' '}
            <span className="hidden sm:inline">Chọn mục tiêu ngày và môn bắt đầu chỉ trong 10 giây.</span>
            <span className="sm:hidden">Thiết lập mục tiêu 10 giây.</span>
          </p>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Thiết lập nhanh</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            {onDismissOnboardingBanner && (
              <button
                type="button"
                onClick={onDismissOnboardingBanner}
                className="min-w-[32px] min-h-[32px] sm:min-w-0 sm:min-h-0 sm:p-1.5 inline-flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
                aria-label="Ẩn gợi ý thiết lập"
                title="Ẩn gợi ý này"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. HERO ACTION: Tiếp tục học hôm nay (PRIMARY focus right above the fold) */}
      <section
        aria-label="Tiếp tục học hôm nay"
        className="rounded-2xl border border-[#E2DDD4] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-5 shadow-[0_2px_10px_rgba(28,25,23,0.03)]"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tiếp tục học hôm nay</span>
            </span>
            {resumeTarget.badgeText && (
              <span className="px-2 py-0.5 rounded-full bg-[#F3F1EC] dark:bg-[#262421] text-[11px] tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {resumeTarget.badgeText}
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-2">
            {resumeTarget.title}
          </h2>
          <p className="text-[13px] text-stone-600 dark:text-stone-300 line-clamp-1">
            {resumeTarget.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              if (resumeTarget.subjectId && resumeTarget.lessonId && onOpenSubjectLesson) {
                onOpenSubjectLesson(resumeTarget.subjectId, resumeTarget.lessonId);
              } else {
                onNavigate(resumeTarget.targetTab);
              }
            }}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <span>{resumeTarget.ctaLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              if (onStartQuickFocus) onStartQuickFocus();
              else onNavigate('focus');
            }}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Timer className="w-4 h-4 shrink-0" />
            <span>Focus 25p</span>
          </button>
        </div>
      </section>

      {/* 3. SLIM 3-COLUMN KPI STRIP (Ôn tập | Deadline & Việc | Tiến độ thật) */}
      <section
        aria-label="Ba trọng tâm hôm nay"
        className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch"
      >
        {/* Module A: Ôn tập đến hạn */}
        <article className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-stone-600 dark:text-stone-300">
              <span>Ôn tập đến hạn</span>
              <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            </div>
            <p className="text-xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {dueCards.length}{' '}
              <span className="text-xs font-normal text-stone-600 dark:text-stone-300">
                thẻ SM-2
              </span>
            </p>
            <p className="text-[11.5px] text-stone-600 dark:text-stone-300 tabular-nums">
              {unresolvedMistakesCount} lỗi mở · {dueReviewNotes.length} ghi chú cần ôn
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onNavigate(
                dueCards.length > 0
                  ? 'flashcards'
                  : unresolvedMistakesCount > 0
                    ? 'quiz'
                    : 'flashcards'
              );
            }}
            className="min-h-[36px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors cursor-pointer"
          >
            <span>
              {dueCards.length > 0
                ? 'Ôn thẻ đến hạn'
                : unresolvedMistakesCount > 0
                  ? 'Vá lỗi sai ngay'
                  : 'Mở kho thẻ SM-2'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </article>

        {/* Module B: Deadline & Ưu tiên hôm nay */}
        <article className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 flex flex-col justify-between gap-2.5 min-w-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-stone-600 dark:text-stone-300">
              <span>Deadline &amp; Việc</span>
              <span className="tabular-nums truncate max-w-[170px]">
                {nearestExam
                  ? nearestExam.daysLeft === 0
                    ? 'Thi hôm nay'
                    : `${nearestExam.title} · ${nearestExam.daysLeft}n`
                  : 'Chưa đặt lịch thi'}
              </span>
            </div>

            {priorityTasks.length === 0 ? (
              <p className="text-[11.5px] text-stone-600 dark:text-stone-300 py-1">
                {data.tasks.length === 0
                  ? 'Chưa có nhiệm vụ hôm nay — thêm tại Kế hoạch.'
                  : `${anh} đã hoàn thành hết đầu việc hôm nay rồi.`}
              </p>
            ) : (
              <ul className="space-y-1">
                {priorityTasks.slice(0, 2).map((task) => (
                  <li key={task.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTaskDone(task.id)}
                      className="min-w-[20px] min-h-[20px] flex items-center justify-center shrink-0 cursor-pointer group"
                      aria-label={`Hoàn thành nhiệm vụ: ${task.title}`}
                    >
                      <span className="w-3.5 h-3.5 rounded border border-stone-500 dark:border-stone-400 group-hover:border-[#1C1917] dark:group-hover:border-[#F2EFE9] transition-colors block" />
                    </button>
                    <span className="text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-1">
                      {task.title}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onNavigate('planner');
            }}
            className="min-h-[36px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors cursor-pointer"
          >
            <span>Mở Kế hoạch</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </article>

        {/* Module C: Tóm tắt tiến độ thật */}
        <article className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-stone-600 dark:text-stone-300">
              <span>Tiến độ hôm nay</span>
              <span className="tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                🔥 {effectiveStreak} ngày
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {todayMinutes}
                <span className="text-xs font-normal text-stone-600 dark:text-stone-300">
                  {' '}/ {targetMinutes}p
                </span>
              </p>
              <span className="text-[11.5px] tabular-nums text-stone-600 dark:text-stone-300">
                {activeCompletedIds.length}/{CATALOG_LESSON_COUNT} bài
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onNavigate('subjects');
            }}
            className="min-h-[36px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors cursor-pointer"
          >
            <span>Xem Giáo trình</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </article>
      </section>

      {/* 4. BALANCED 2-COLUMN WORKSPACE: Lộ trình 30 phút (Trái) | Điều mới hôm nay (Phải) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-6 min-w-0">
          <React.Suspense fallback={null}>
            <DailyStudyPlanCard plan={dailyStudyPlan} onExecuteStep={handleExecutePlanStep} />
          </React.Suspense>
        </div>

        <div className="xl:col-span-6 min-w-0">
          <React.Suspense fallback={null}>
            <DailyDiscoveryCard
              todayStr={todayStr}
              moodTheme={moodTheme}
              bgPattern={bgPattern}
              onSelectMoodTheme={onSelectMoodTheme}
              onSelectBgPattern={onSelectBgPattern}
              onNavigate={onNavigate}
              onSaveNote={onSaveNote}
              onCreateFlashcard={handleCreateDiscoveryFlashcard}
            />
          </React.Suspense>
        </div>
      </div>

      {/* 5. On-Demand Disclosure for Extended Workspace (Mood, Knowledge Tree, Hỏi Em, AI Inbox, Charts) */}
      <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setShowExtendedToday((prev) => !prev);
          }}
          aria-expanded={showExtendedToday}
          className="min-h-[48px] w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] dark:hover:bg-[#22201E] rounded-xl transition-colors cursor-pointer"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Không gian đồng hành, Cây Tri Thức, Hỏi Em &amp; Hộp thả AI
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-300 truncate">
              Check-in nhịp học · Nhật ký trưởng thành · Thử thách 3 phút · Biểu đồ 7 ngày
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 whitespace-nowrap shrink-0">
            <span>{showExtendedToday ? 'Thu gọn' : 'Mở rộng'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                showExtendedToday ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>
      </div>

      {showExtendedToday && (
        <div className="space-y-6">
      {/* Nhịp học & Cây Tri Thức cùng Em */}
      <section aria-label={`Nhịp học và Cây Tri Thức cùng ${em}`} className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
              Nhịp học &amp; Cây Tri Thức cùng {em}
            </h2>
            <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
              <span>{companionState.guidedSessionsCompleted} phiên đổi nhịp đã hoàn thành</span>
              <span aria-hidden="true"> · </span>
              <span>{companionState.breakthroughs.length} dấu ấn trưởng thành</span>
              {restShieldActiveToday && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-[#3F6B4E] dark:text-[#86B394]">
                    Đang nghỉ dưỡng giữ nhịp 🛡️
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Top Row: Energy Check-in + Guided CTA + Rest Shield (Left) & Knowledge Tree Bonsai (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Left: Check-in năng lượng + Nút vào phiên dẫn dắt + Lá chắn giữ nhịp */}
          <div className="lg:col-span-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 flex flex-col gap-5 min-w-0">
            <div className="space-y-4">
              {/* 1-Tap Mood Check-in */}
              <div className="space-y-2.5">
                <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Hôm nay {anhLower} thấy thế nào?
                </p>

                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Check-in năng lượng hôm nay"
                >
                  {(
                    [
                      { id: 'energized' as DailyMood, label: '🔥 Sung sức' },
                      { id: 'steady' as DailyMood, label: '😌 Bình thường' },
                      { id: 'tired' as DailyMood, label: '😴 Hơi mệt' },
                    ] as const
                  ).map((item) => {
                    const active = todayMood === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectMood(item.id)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#23211E] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#C8C2B6] dark:hover:border-[#46423D]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Warm Adaptive Note from Em */}
              <p className="text-[13px] leading-relaxed text-stone-700 dark:text-stone-300">
                {companionMoodCopy}
              </p>

              {/* Primary Adaptive Guided Session + Frictionless 2-Min Ignition */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-stretch gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setGuidedSessionOpen(true);
                    }}
                    className={`flex-1 min-w-[200px] min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-opacity hover:opacity-92 whitespace-nowrap cursor-pointer ${
                      todayMood === 'tired'
                        ? 'bg-[#3F6B4E] text-[#FAF9F6] dark:bg-[#7EA88B] dark:text-[#141312]'
                        : 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    }`}
                  >
                    <span className="truncate">
                      {todayMood === 'tired'
                        ? 'Giữ nhịp nhẹ 5 phút 🌿'
                        : `Học 15 phút đổi nhịp cùng ${em} ✨`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setIgnitionOpen(true);
                    }}
                    className="flex-1 sm:flex-initial min-w-[185px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Đánh bại trì hoãn với 120 giây khởi động không áp lực"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Khởi động 2 phút siêu nhẹ</span>
                  </button>
                </div>

                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  {todayMood === 'tired'
                    ? 'Chỉ cần 5 phút nhẹ nhàng hoặc 2 phút khởi động siêu nhẹ là giữ trọn nhịp học.'
                    : 'Chọn 15 phút đổi nhịp 3 chặng gọn, hoặc bấm Khởi động 2 phút để vượt rào cản bắt đầu ngay.'}
                </p>
              </div>
            </div>

            {/* Rest Shield (1 ngày nghỉ / tuần) */}
            <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs text-stone-700 dark:text-stone-300 min-w-0">
                  <Shield className="w-3.5 h-3.5 text-[#3F6B4E] dark:text-[#86B394] shrink-0" />
                  <span className="font-medium truncate">Lá chắn giữ nhịp</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">1 ngày/tuần</span>
                </div>

                {restShieldActiveToday ? (
                  <span className="text-xs font-medium text-[#3F6B4E] dark:text-[#86B394] whitespace-nowrap">
                    Đang nghỉ dưỡng giữ nhịp 🛡️
                  </span>
                ) : canUseRestShield ? (
                  <button
                    type="button"
                    onClick={handleActivateRestShield}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Hôm nay nghỉ dưỡng giữ nhịp 🛡️
                  </button>
                ) : (
                  <span className="text-xs text-stone-600 dark:text-stone-400 whitespace-nowrap">
                    Đã dùng tuần này · Làm mới Thứ 2
                  </span>
                )}
              </div>

              {restShieldNotice && (
                <p className="text-xs text-[#3F6B4E] dark:text-[#86B394] leading-snug">
                  {restShieldNotice}
                </p>
              )}
            </div>
          </div>

          {/* Right: Botanical Knowledge Tree (Lazy-loaded on demand) */}
          <div className="lg:col-span-7 min-w-0">
            <React.Suspense
              fallback={
                <div className="h-48 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] animate-pulse bg-[#FAF9F6] dark:bg-[#1C1B19]" />
              }
            >
              <KnowledgeTreeCard
                todayStudyMinutes={todayMinutes}
                totalStudyMinutes={totalStudyMinutes}
                completedLessonsCount={activeCompletedIds.length}
                totalCurriculumLessonsCount={CATALOG_LESSON_COUNT}
                streakDays={streak}
                restShieldActiveToday={restShieldActiveToday}
                companionState={companionState}
                companionName={em}
                userName={anh}
                onStartGuidedSession={() => {
                  playSoftTap();
                  setGuidedSessionOpen(true);
                }}
              />
            </React.Suspense>
          </div>
        </div>

        {/* Bottom Row: 1-Line Breakthrough Journal + Growth Timeline */}
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="inline-flex items-center gap-2 min-w-0">
              <PenLine className="w-4 h-4 text-stone-600 dark:text-stone-300 shrink-0" />
              <label
                htmlFor="today-breakthrough-input"
                className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]"
              >
                Hôm nay {anhLower} vỡ ra điều gì?
              </label>
            </div>
            <span className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
              Dòng thời gian trưởng thành · {companionState.breakthroughs.length} dấu ấn
            </span>
          </div>

          <form
            onSubmit={handleSaveBreakthrough}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              id="today-breakthrough-input"
              type="text"
              value={breakthroughInput}
              onChange={(e) => setBreakthroughInput(e.target.value)}
              onKeyDown={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                  playTypingKeySound(e.key);
                }
              }}
              placeholder={`Viết 1 dòng ngắn điều ${anhLower} vừa hiểu sâu hôm nay (gõ có tiếng phím êm)...`}
              className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] transition-colors"
            />
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={breakthroughTag}
                onChange={(e) => setBreakthroughTag(e.target.value)}
                aria-label="Chủ đề dấu ấn"
                className="min-h-[42px] px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              >
                <option value="C++">C++</option>
                <option value="Toán & Tư duy">Toán &amp; Tư duy</option>
                <option value="Ngoại ngữ">Ngoại ngữ</option>
                <option value="Nhịp học">Nhịp học</option>
              </select>
              <button
                type="submit"
                disabled={!breakthroughInput.trim()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Lưu dấu ấn</span>
              </button>
            </div>
          </form>

          {breakthroughSavedNotice && (
            <p className="text-xs font-medium text-[#3F6B4E] dark:text-[#86B394]">
              {breakthroughSavedNotice}
            </p>
          )}

          {/* Growth Timeline (latest 3 + Xem tất cả / Thu gọn) */}
          {companionState.breakthroughs.length === 0 ? (
            <p className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] text-xs text-stone-600 dark:text-stone-300">
              Chưa có dấu ấn nào. Ghi một dòng nhỏ đầu tiên để tưới Cây Tri Thức nhé.
            </p>
          ) : (
            <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] space-y-2.5">
              <ul className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                {visibleBreakthroughs.map((entry) => (
                  <li
                    key={entry.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed break-words">
                        {entry.text}
                      </p>
                      <p className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                        <span>{formatShortDateVi(entry.date)}</span>
                        {entry.tag && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{entry.tag}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBreakthrough(entry.id)}
                      aria-label="Xóa dấu ấn này"
                      title="Xóa dấu ấn"
                      className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-stone-400 hover:text-stone-700 dark:text-stone-500 dark:hover:text-stone-200 hover:bg-[#F3F1EC] dark:hover:bg-[#262422] opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>

              {companionState.breakthroughs.length > 3 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setShowAllBreakthroughs((v) => !v);
                    }}
                    className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline underline-offset-4 cursor-pointer"
                  >
                    {showAllBreakthroughs
                      ? 'Thu gọn'
                      : `Xem tất cả (${companionState.breakthroughs.length} dấu ấn)`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Thử thách 3 phút & Cảm hứng ngày · Daily Micro-Spark (Auto-rotates by YYYY-MM-DD) */}
      <section
        aria-label="Thử thách 3 phút và cảm hứng ngày"
        className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Left: Daily Curated Inspiration Quote */}
          <div className="lg:col-span-7 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Cảm hứng &amp; Nhịp học ngày</span>
                <span aria-hidden="true">·</span>
                <span>{activeSpark.theme}</span>
              </div>

              <button
                type="button"
                onClick={handleNextSpark}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#FAF9F6] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Đổi gợi ý cảm hứng khác"
              >
                <span>Đổi tia lửa</span>
              </button>
            </div>

            <blockquote className="text-[15px] sm:text-base font-editorial leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
              “{activeSpark.quote}”
            </blockquote>

            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
              <span>
                Hôm nay: <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">{todayMinutes}/{targetMinutes} phút</strong> ({progressPct}%)
              </span>
              <span aria-hidden="true">·</span>
              <span>Chuỗi thật {effectiveStreak} ngày</span>
            </div>
          </div>

          {/* Right: 3-Minute Daily Micro-Challenge (1-Tap Jump + Mark Lit) */}
          <div className="lg:col-span-5 lg:pl-6 lg:border-l border-[#EFECE6] dark:border-[#262422] space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-stone-600 dark:text-stone-300">
                Thử thách siêu nhỏ hôm nay · 3 phút
              </span>
              {isSparkLitToday && (
                <span className="font-medium text-[#2F6B48] dark:text-[#86C9A3] whitespace-nowrap">
                  ✓ Đã thắp sáng hôm nay
                </span>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                {activeSpark.challengeTitle}
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                {activeSpark.challengeDetail}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  onNavigate(activeSpark.targetTab);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{activeSpark.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCompleteDailySpark}
                disabled={isSparkLitToday}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSparkLitToday
                    ? 'border-[#CBE0D1] dark:border-[#284E3C] bg-[#EDF5EF] dark:bg-[#193227] text-[#2F6B48] dark:text-[#86C9A3] cursor-default'
                    : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] cursor-pointer'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{isSparkLitToday ? 'Đã thắp sáng hôm nay' : 'Đánh dấu đã xong'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Thanh Nhịp Tuần 7 Ngày (T2..CN) + 8 Dấu Ấn Kiên Trì Thật (100% Real Data) */}
      <section
        aria-label="Nhịp tuần 7 ngày và 8 Dấu ấn kiên trì thật"
        className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-5"
      >
        {/* Top: 7-Day Real Weekly Rhythm Strip */}
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Nhịp Tuần 7 Ngày &amp; Dấu Ấn Kiên Trì Thật
              </h2>
              <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                Đồng bộ 100% dữ liệu thật với Bản đồ nhiệt 365 ngày ·{' '}
                <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {weeklyAndMilestones.activeWeekDaysCount}/7 ngày
                </strong>{' '}
                tuần này ·{' '}
                <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {weeklyAndMilestones.unlockedCount}/8 dấu ấn
                </strong>{' '}
                đã mở
              </p>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
              {selectedWeekDay ? (
                <span>
                  <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {selectedWeekDay.label} ({formatShortDateVi(selectedWeekDay.date)})
                  </strong>
                  : {selectedWeekDay.summaryText}
                </span>
              ) : (
                <span>Chạm từng ngày để xem hoạt động thật trong tuần</span>
              )}
            </p>
          </div>

          {/* 7-Day Circular Rhythm Nodes (T2 · T3 · T4 · T5 · T6 · T7 · CN) */}
          <div
            className="grid grid-cols-7 gap-2 sm:gap-3"
            role="list"
            aria-label="Nhịp học 7 ngày trong tuần"
          >
            {weeklyAndMilestones.weekDays.map((day) => {
              const isSelected = selectedWeekDay?.date === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  role="listitem"
                  onMouseEnter={() => setSelectedWeekDay(day)}
                  onFocus={() => setSelectedWeekDay(day)}
                  onClick={() =>
                    setSelectedWeekDay((prev) => (prev?.date === day.date ? null : day))
                  }
                  aria-label={`${day.label} (${day.date}): ${day.summaryText}`}
                  title={`${day.label} (${formatShortDateVi(day.date)}): ${day.summaryText}`}
                  className={`min-h-[60px] py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#23211E]'
                      : 'border-transparent hover:border-[#E6E2DA] dark:hover:border-[#2D2B28] hover:bg-[#FAF9F6] dark:hover:bg-[#201F1D]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                      day.hasActivity
                        ? 'bg-[#2F6B48] text-[#FAF9F6] dark:bg-[#52B788] dark:text-[#0E131D] shadow-xs'
                        : day.isToday
                          ? 'border-2 border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                          : day.isFuture
                            ? 'border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-stone-400 dark:text-stone-500'
                            : 'bg-[#EFECE6] dark:bg-[#24221F] text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {day.hasActivity ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-45" />
                    )}
                  </span>

                  <span
                    className={`text-xs tabular-nums ${
                      day.isToday
                        ? 'font-semibold text-[#1C1917] dark:text-[#F2EFE9]'
                        : day.hasActivity
                          ? 'font-medium text-[#2F6B48] dark:text-[#86C9A3]'
                          : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {day.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom: 8 Real Persistence Milestones (Minimalist 4×2 Grid) */}
        <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422]">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {weeklyAndMilestones.milestones.map((m) => {
              const iconMap: Record<RealMilestoneId, React.FC<{ className?: string }>> = {
                first_focus: Droplets,
                first_cpp_ac: Code2,
                ten_cpp_ac: Award,
                streak_3: Flame,
                streak_7: Sparkles,
                first_research: Microscope,
                first_voice: Mic,
                first_contest: Trophy,
              };
              const Icon = iconMap[m.id];

              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border transition-colors flex flex-col justify-between gap-2 min-w-0 ${
                    m.unlocked
                      ? 'border-[#C7DFCE] dark:border-[#28503D] bg-[#F3F9F5] dark:bg-[#14261E]'
                      : 'border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#151412] opacity-72'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        m.unlocked
                          ? 'bg-[#2F6B48] text-[#FAF9F6] dark:bg-[#52B788] dark:text-[#0E131D]'
                          : 'bg-[#ECE8DF] dark:bg-[#24221F] text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>

                    <span
                      className={`text-[11px] font-sans tabular-nums inline-flex items-center gap-1 whitespace-nowrap ${
                        m.unlocked
                          ? 'font-medium text-[#2F6B48] dark:text-[#86C9A3]'
                          : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {m.unlocked ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>Đã mở</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3 shrink-0 opacity-70" />
                          <span>{m.progressText}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold leading-snug truncate ${
                        m.unlocked
                          ? 'text-[#1C1917] dark:text-[#F2EFE9]'
                          : 'text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {m.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-600 dark:text-stone-400 truncate">
                      {m.requirement}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Crisp 4-Card KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Tổng quan nhanh hôm nay">
        {/* KPI 1: Chuỗi ngày */}
        <div className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between min-w-0">
          <p className="text-xs font-medium text-stone-600 dark:text-stone-300">Chuỗi ngày</p>
          <p className="mt-2 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
            {streak}{' '}
            <span className="text-xs font-sans font-normal text-stone-600 dark:text-stone-300">
              ngày
            </span>
          </p>
          <p className="mt-2 text-xs text-stone-600 dark:text-stone-300 truncate">
            {streak > 0 ? 'Nhịp học đều đặn' : 'Bắt đầu nhịp mới hôm nay'}
          </p>
        </div>

        {/* KPI 2: Hôm nay */}
        <div className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-stone-600 dark:text-stone-300">
            <span>Hôm nay</span>
            <span className="font-sans tabular-nums">{progressPct}%</span>
          </div>
          <p className="mt-2 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
            {todayMinutes}
            <span className="text-xs font-sans font-normal text-stone-600 dark:text-stone-300">
              {' '}/ {targetMinutes} phút
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Thẻ cần ôn */}
        <button
          type="button"
          onClick={() => onNavigate('flashcards')}
          className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] text-left transition-colors flex flex-col justify-between min-w-0 cursor-pointer"
        >
          <p className="text-xs font-medium text-stone-600 dark:text-stone-300">Thẻ cần ôn</p>
          <p className="mt-2 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
            {dueCards.length}{' '}
            <span className="text-xs font-sans font-normal text-stone-600 dark:text-stone-300">
              thẻ SM-2
            </span>
          </p>
          <p className="mt-2 text-xs text-stone-600 dark:text-stone-300 inline-flex items-center gap-1 truncate">
            <span>
              {dueCards.length > 0
                ? 'Vào ôn ngay'
                : data.cards.length === 0
                  ? 'Chưa có thẻ nhớ'
                  : 'Đã ôn hết hôm nay'}
            </span>
            <ArrowRight className="w-3 h-3 shrink-0" />
          </p>
        </button>

        {/* KPI 4: Kỳ thi gần nhất */}
        <button
          type="button"
          onClick={() => (onOpenExams ? onOpenExams() : onNavigate('planner'))}
          className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] text-left transition-colors flex flex-col justify-between min-w-0 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-stone-600 dark:text-stone-300">
            <span>Kỳ thi gần nhất</span>
            {nearestExam && (
              <span className="font-sans tabular-nums shrink-0">
                {formatShortDateVi(nearestExam.date)}
              </span>
            )}
          </div>
          {nearestExam ? (
            <>
              <p
                className={`mt-2 text-2xl font-sans font-semibold tabular-nums ${
                  nearestExam.daysLeft <= 7
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#1C1917] dark:text-[#F2EFE9]'
                }`}
              >
                {nearestExam.daysLeft === 0 ? 'Hôm nay' : `Còn ${nearestExam.daysLeft}`}
                {nearestExam.daysLeft > 0 && (
                  <span className="text-xs font-sans font-normal text-stone-600 dark:text-stone-300">
                    {' '}ngày
                  </span>
                )}
              </p>
              <p className="mt-2 text-xs text-stone-600 dark:text-stone-300 truncate">
                {nearestExam.title}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                —
              </p>
              <p className="mt-2 text-xs text-stone-600 dark:text-stone-300 inline-flex items-center gap-1">
                <span>Thêm lịch thi</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </p>
            </>
          )}
        </button>
      </section>

      {/* 2. Desktop 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7/12): Hỏi Em nhanh + Trọng tâm & Môn học + Collapsible Hộp thả tài liệu AI */}
        <div className="lg:col-span-7 space-y-6">
          {/* Compact Hỏi Em nhanh */}
          <section className="p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="min-w-0 flex-1 text-lg sm:text-xl font-editorial font-semibold leading-snug line-clamp-2 text-[#1C1917] dark:text-[#F2EFE9]">
                Hỏi {em} nhanh
              </h2>
              <span className="text-xs text-stone-600 dark:text-stone-300 shrink-0">
                Lưu thẳng vào Sổ tay hoặc Flashcard
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = quickAskInput.trim();
                if (!q) return;
                setQuickAskInput('');
                onQuickAskTutor(q);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={quickAskInput}
                onChange={(e) => setQuickAskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                    playTypingKeySound(e.key);
                  }
                }}
                placeholder={`${anh} đang vướng bài nào? Hỏi ${emLower} lập trình, code hoặc ngoại ngữ...`}
                className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] transition-colors"
              />
              <button
                type="submit"
                disabled={!quickAskInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Hỏi {em}</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs text-stone-600 dark:text-stone-300">
              {[
                {
                  label: 'Giải thích khái niệm',
                  prompt:
                    'Giải thích thật dễ hiểu và trực quan một khái niệm lập trình quan trọng (kèm ví dụ thực tế) giúp anh nhé ✨',
                },
                {
                  label: 'Soi lỗi code',
                  prompt:
                    'Anh sắp dán một đoạn code bị lỗi hoặc chạy chậm — em chuẩn bị giúp anh soi bug, giải thích nguyên nhân và gợi ý cách viết sạch hơn nhé 💻',
                },
                {
                  label: 'Ôn nhanh 3 câu',
                  prompt:
                    'Hỏi đáp nhanh 3 câu theo kiểu Active Recall để giúp anh ôn lại một chủ đề cốt lõi ngay bây giờ nhé 📖',
                },
              ].map((item, idx) => (
                <React.Fragment key={item.label}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-stone-400 dark:text-stone-500">
                      ·
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onQuickAskTutor(item.prompt)}
                    className="hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {item.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </section>

          {/* Combined Trọng tâm & Môn học Card */}
          <section className="p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-6">
            {/* Focus #1 Block */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  Trọng tâm #1 · Lập trình & Công nghệ
                </p>
                <h2 className="text-lg sm:text-xl font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-2">
                  {itTasks[0]?.title || 'Luyện tập mã nguồn & kiến trúc hệ thống mỗi ngày'}
                </h2>
                <p className="text-[13px] text-stone-600 dark:text-stone-300 tabular-nums">
                  {itTasks.length} đầu việc đang mở
                  {itActiveResource
                    ? ` · Đang đọc: ${itActiveResource.title} (${itActiveResource.progressCurrent}/${itActiveResource.progressTotal} ${itActiveResource.unitLabel})`
                    : ''}
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                {itPinnedNote && (
                  <button
                    type="button"
                    onClick={() => onOpenNote(itPinnedNote.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Code Playground</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Thư viện đọc</span>
                </button>
              </div>
            </div>

            {/* Subjects Section */}
            <div className="pt-5 border-t border-[#EFECE6] dark:border-[#262422] space-y-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Giáo trình của {anhLower}
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="inline-flex items-center gap-1 text-xs text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Xem tất cả ({activeSubjects.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeSubjects.length === 0 ? (
                <div className="py-3 flex items-center justify-between gap-3 text-xs text-[#6B655E] dark:text-[#9B958C]">
                  <span>Chưa có giáo trình nào trong lộ trình của {anhLower}.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('subjects')}
                    className="font-medium text-[#1C1917] dark:text-[#F2EFE9] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    Thêm giáo trình
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  {activeSubjects.slice(0, 4).map((subj) => {
                    const prog = getSubjectLessonProgress(subj, activeCompletedIds);
                    return (
                      <button
                        key={subj.id}
                        type="button"
                        onClick={() => onNavigate('subjects')}
                        className="group p-2.5 -mx-2.5 rounded-lg hover:bg-[#FAF9F6] dark:hover:bg-[#23211E] text-left transition-colors space-y-2 cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2 leading-snug">
                            {subj.name}
                          </span>
                          <span className="text-xs font-sans tabular-nums text-stone-600 dark:text-stone-300 shrink-0">
                            {prog.percent}%
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
                          <div
                            className="h-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                        <p className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                          {subj.code || DOMAIN_MAP[subj.domain].shortLabel} · {prog.done}/{prog.total} bài
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Incremental Reading Due Notes (only rendered when notes are due, keeping layout airy) */}
            {dueReviewNotes.length > 0 && (
              <div className="pt-5 border-t border-[#EFECE6] dark:border-[#262422] space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Ghi chú đến hạn đọc lại
                  </h3>
                  <span className="text-xs font-sans tabular-nums text-stone-600 dark:text-stone-300">
                    {dueReviewNotes.length} ghi chú
                  </span>
                </div>

                <ul className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                  {dueReviewNotes.slice(0, 3).map((note) => {
                    const nextDays =
                      note.reviewIntervalDays === 3 ? 7 : note.reviewIntervalDays === 7 ? 21 : 7;
                    return (
                      <li
                        key={note.id}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onOpenNote(note.id)}
                            className="text-sm text-[#1C1917] dark:text-[#F2EFE9] hover:underline underline-offset-4 text-left line-clamp-2 leading-snug cursor-pointer"
                          >
                            {note.title}
                          </button>
                          <p className="text-xs text-stone-600 dark:text-stone-300 tabular-nums mt-0.5">
                            {DOMAIN_MAP[note.domain].shortLabel} · Hẹn{' '}
                            {formatShortDateVi(note.nextReviewDate || todayStr)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onScheduleNoteReview(note.id, nextDays)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Đã ôn (+{nextDays} ngày)</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

          {/* Collapsible Hộp thả tài liệu AI (Collapsed by Default) */}
          <section className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
            <button
              type="button"
              onClick={() => setInboxOpen((prev) => !prev)}
              aria-expanded={inboxOpen}
              className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAF9F6] dark:hover:bg-[#22201E] rounded-xl transition-colors cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-editorial font-semibold leading-snug line-clamp-2 text-[#1C1917] dark:text-[#F2EFE9]">
                    Hộp thả tài liệu AI
                  </h2>
                  {hasInboxDraftOrInput && !inboxOpen && (
                    <span className="text-xs text-stone-600 dark:text-stone-300 shrink-0">
                      · Đang có nội dung
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-stone-600 dark:text-stone-300 mt-0.5 truncate">
                  Thả bài viết, YouTube, PDF hoặc ảnh chụp để {emLower} tóm tắt, tạo thẻ SM-2 hoặc Quiz
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 whitespace-nowrap shrink-0">
                <span>{inboxOpen ? 'Thu gọn' : 'Mở hộp thả'}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    inboxOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {inboxOpen && (
              <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-[#EFECE6] dark:border-[#262422] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Chọn lĩnh vực để {emLower} phân loại tự động khi lưu cho {anhLower}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <label
                      htmlFor="inbox-domain"
                      className="text-xs text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap"
                    >
                      Lĩnh vực:
                    </label>
                    <select
                      id="inbox-domain"
                      value={inboxDomain}
                      onChange={(e) => setInboxDomain(e.target.value as DomainId)}
                      className="text-xs px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    >
                      {DOMAINS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-7 relative">
                    <Youtube className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      value={inboxYoutube}
                      onChange={(e) => setInboxYoutube(e.target.value)}
                      placeholder="Dán link YouTube (kèm transcript bên dưới)..."
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>
                  <div className="md:col-span-5 flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf,image/png,image/jpeg,image/webp,.txt,.md"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>PDF / Ảnh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      title="Chụp ảnh trang sách hoặc bài tập"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Chụp</span>
                    </button>
                  </div>
                </div>

                {uploadedFile && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E] text-xs text-[#1C1917] dark:text-[#F2EFE9]">
                    <span className="inline-flex items-center gap-2 truncate">
                      <Paperclip className="w-3.5 h-3.5 shrink-0 text-[#6B655E] dark:text-[#9B958C]" />
                      <span className="truncate font-medium">{uploadedFile.name}</span>
                      <span className="text-[#6B655E] dark:text-[#9B958C]">
                        · {uploadedFile.mimeType}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="p-1 inline-flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                      aria-label="Xóa tệp đính kèm"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <textarea
                  rows={3}
                  value={inboxText}
                  onChange={(e) => setInboxText(e.target.value)}
                  placeholder={`Dán tài liệu, bài giảng hoặc ghi chú để ${emLower} chắt lọc giúp ${anhLower}...`}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y"
                />

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={
                      inboxLoading !== null ||
                      (!inboxText.trim() && !inboxYoutube.trim() && !uploadedFile)
                    }
                    onClick={() => handleRunInbox('summary')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {inboxLoading === 'summary' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    <span>Tóm tắt Markdown</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      inboxLoading !== null ||
                      (!inboxText.trim() && !inboxYoutube.trim() && !uploadedFile)
                    }
                    onClick={() => handleRunInbox('flashcards')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {inboxLoading === 'flashcards' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Layers className="w-3.5 h-3.5" />
                    )}
                    <span>Tạo Flashcard</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      inboxLoading !== null ||
                      (!inboxText.trim() && !inboxYoutube.trim() && !uploadedFile)
                    }
                    onClick={() => handleRunInbox('quiz')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {inboxLoading === 'quiz' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Tạo Quiz</span>
                  </button>

                  {(inboxText || inboxYoutube || uploadedFile) && (
                    <button
                      type="button"
                      onClick={() => {
                        setInboxText('');
                        setInboxYoutube('');
                        setUploadedFile(null);
                        setSummaryDraft(null);
                        setFlashcardsDraft(null);
                        setQuizDraft(null);
                        setInboxError(null);
                      }}
                      className="ml-auto text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      Xóa nội dung
                    </button>
                  )}
                </div>

                {inboxError && (
                  <div className="p-3 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {inboxError}
                  </div>
                )}

                {inboxSuccessMsg && (
                  <div className="p-3 rounded-lg border border-[#BBF7D0] dark:border-[#14532D] bg-[#F0FDF4] dark:bg-[#12261A] text-xs text-[#15803D] dark:text-[#86EFAC] flex items-center justify-between gap-2">
                    <span>{inboxSuccessMsg}</span>
                    <button
                      type="button"
                      onClick={() => setInboxSuccessMsg(null)}
                      className="underline shrink-0 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                )}

                {summaryDraft && (
                  <div className="pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                          Bản tóm tắt {emLower} soạn giúp {anhLower} ✨
                        </p>
                        <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          {summaryDraft.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCommitSummary(false)}
                          className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
                        >
                          Lưu vào Sổ tay
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCommitSummary(true)}
                          className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                        >
                          Lưu & Mở ghi chú
                        </button>
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] max-h-80 overflow-y-auto">
                      <BlockRichText content={summaryDraft.markdown} compact />
                    </div>
                  </div>
                )}

                {flashcardsDraft && (
                  <div className="pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                          {anh} duyệt nhanh bản nháp thẻ ({flashcardsDraft.selected.filter(Boolean).length}/
                          {flashcardsDraft.cards.length} thẻ)
                        </p>
                        <input
                          type="text"
                          value={flashcardsDraft.suggestedDeckTitle}
                          onChange={(e) =>
                            setFlashcardsDraft({
                              ...flashcardsDraft,
                              suggestedDeckTitle: e.target.value,
                            })
                          }
                          className="mt-1 text-sm font-medium bg-transparent border-b border-[#D8D3C8] dark:border-[#34322E] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9] w-full sm:w-64"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={flashcardsDraft.targetDeckId}
                          onChange={(e) =>
                            setFlashcardsDraft({
                              ...flashcardsDraft,
                              targetDeckId: e.target.value,
                            })
                          }
                          className="text-xs px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                        >
                          <option value="__new__">Tạo bộ thẻ mới</option>
                          {data.decks.map((dk) => (
                            <option key={dk.id} value={dk.id}>
                              Thêm vào: {dk.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleCommitFlashcards}
                          className="px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                        >
                          Lưu thẻ đã chọn
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-[#E6E2DA] dark:divide-[#2D2B28] border border-[#E6E2DA] dark:border-[#2D2B28] rounded-lg bg-[#FAF9F6] dark:bg-[#141312]">
                      {flashcardsDraft.cards.map((card, idx) => (
                        <div key={idx} className="p-3 flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...flashcardsDraft.selected];
                              next[idx] = !next[idx];
                              setFlashcardsDraft({ ...flashcardsDraft, selected: next });
                            }}
                            aria-label={`Chọn thẻ ${idx + 1}`}
                            className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                              flashcardsDraft.selected[idx]
                                ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                                : 'border-[#A8A29E] dark:border-[#57534E]'
                            }`}
                          >
                            {flashcardsDraft.selected[idx] && (
                              <Check className="w-3 h-3 stroke-[2.5]" />
                            )}
                          </button>
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={card.front}
                              onChange={(e) => {
                                const next = [...flashcardsDraft.cards];
                                next[idx] = { ...next[idx], front: e.target.value };
                                setFlashcardsDraft({ ...flashcardsDraft, cards: next });
                              }}
                              className="text-sm font-medium px-2.5 py-1.5 rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                            />
                            <input
                              type="text"
                              value={card.back}
                              onChange={(e) => {
                                const next = [...flashcardsDraft.cards];
                                next[idx] = { ...next[idx], back: e.target.value };
                                setFlashcardsDraft({ ...flashcardsDraft, cards: next });
                              }}
                              className="text-sm px-2.5 py-1.5 rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                            />
                            {card.example && (
                              <input
                                type="text"
                                value={card.example}
                                onChange={(e) => {
                                  const next = [...flashcardsDraft.cards];
                                  next[idx] = { ...next[idx], example: e.target.value };
                                  setFlashcardsDraft({ ...flashcardsDraft, cards: next });
                                }}
                                className="md:col-span-2 text-xs px-2.5 py-1.5 rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#6B655E] dark:text-[#9B958C]"
                                placeholder="Ví dụ minh họa"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {quizDraft && (
                  <div className="pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                          Đề kiểm tra {emLower} soạn · {quizDraft.questions.length} câu hỏi
                        </p>
                        <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          {quizDraft.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCommitQuiz(false)}
                          className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
                        >
                          Lưu thư viện
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCommitQuiz(true)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                        >
                          Lưu & Làm ngay
                        </button>
                      </div>
                    </div>
                    <ol className="space-y-2 text-sm text-[#292524] dark:text-[#E5E0D8] pl-5 list-decimal">
                      {quizDraft.questions.map((q, idx) => (
                        <li key={idx}>
                          <span className="font-medium">{q.question}</span>
                          <span className="block text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                            Đáp án đúng: {q.options[q.correctIndex] || q.options[0]}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (5/12): Ưu tiên hôm nay + Unified Tiến độ học (7 ngày | Bản đồ nhiệt) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Ưu tiên hôm nay */}
          <section className="p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col">
            <div className="flex items-baseline justify-between gap-3 pb-3.5 border-b border-[#EFECE6] dark:border-[#262422]">
              <h2 className="min-w-0 flex-1 text-lg sm:text-xl font-editorial font-semibold leading-snug line-clamp-2 text-[#1C1917] dark:text-[#F2EFE9]">
                Ưu tiên hôm nay
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Kế hoạch</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {priorityTasks.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  {data.tasks.length === 0
                    ? 'Chưa có bài tập hay nhiệm vụ nào hôm nay.'
                    : `${anh} đã hoàn thành hết đầu việc hôm nay rồi.`}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] transition-colors cursor-pointer"
                >
                  <span>+ Thêm bài tập / nhiệm vụ</span>
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                {priorityTasks.map((task) => {
                  const priorityLabel =
                    task.priority === 'high'
                      ? 'Ưu tiên cao'
                      : task.priority === 'medium'
                        ? 'Trung bình'
                        : 'Nhẹ';
                  return (
                    <li key={task.id} className="py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleTaskDone(task.id)}
                        className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 -m-2.5 sm:m-0 sm:mt-0.5 flex items-center justify-center shrink-0 cursor-pointer group"
                        aria-label={`Hoàn thành nhiệm vụ: ${task.title}`}
                      >
                        <span className="w-4 h-4 rounded border border-stone-500 dark:border-stone-400 group-hover:border-[#1C1917] dark:group-hover:border-[#F2EFE9] transition-colors block" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-2">
                          {task.title}
                        </p>
                        <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                          <span>{DOMAIN_MAP[task.domain].shortLabel}</span>
                          <span aria-hidden="true"> · </span>
                          <span
                            className={
                              task.priority === 'high'
                                ? 'text-[#B45309] dark:text-[#FBBF24] font-medium'
                                : ''
                            }
                          >
                            {priorityLabel}
                          </span>
                          {task.estimatedMinutes ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{task.estimatedMinutes} phút</span>
                            </>
                          ) : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-3 pt-3.5 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-300">
              {unresolvedMistakesCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('quiz')}
                  className="hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors tabular-nums cursor-pointer"
                >
                  Sổ lỗi sai:{' '}
                  <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {unresolvedMistakesCount}
                  </strong>{' '}
                  mục mở
                </button>
              ) : (
                <span>
                  {todayReflection
                    ? `Đã lưu tổng kết hôm nay cùng ${emLower}`
                    : `Không còn lỗ hổng mở`}
                </span>
              )}
              <button
                type="button"
                onClick={() => onNavigate('flashcards')}
                className="font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline underline-offset-4 whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
              >
                {dueCards.length > 0 ? `Ôn ${dueCards.length} thẻ` : 'Kho thẻ nhớ'}
              </button>
            </div>
          </section>

          {/* Unified Tiến độ học Card with 7 ngày | Bản đồ nhiệt Toggle */}
          <section className="p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="min-w-0 flex-1 text-lg sm:text-xl font-editorial font-semibold leading-snug line-clamp-2 text-[#1C1917] dark:text-[#F2EFE9]">
                Tiến độ học
              </h2>

              <div
                role="tablist"
                aria-label="Chế độ xem tiến độ học"
                className="inline-flex items-center p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#24221F] border border-[#E6E2DA] dark:border-[#322F2B] shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={progressView === '7days'}
                  onClick={() => setProgressView('7days')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    progressView === '7days'
                      ? 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.06)]'
                      : 'text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  7 ngày
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={progressView === 'heatmap'}
                  onClick={() => setProgressView('heatmap')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    progressView === 'heatmap'
                      ? 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.06)]'
                      : 'text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  Bản đồ nhiệt
                </button>
              </div>
            </div>

            {progressView === '7days' ? (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-2 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                  <span>
                    Tuần này: {weeklyMinutes} phút · Mục tiêu {targetMinutes}p/ngày
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('focus')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Nhật ký</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="relative pt-2">
                  <div
                    className="absolute left-0 right-0 border-t border-dashed border-[#D6D1C8] dark:border-[#3A3733] pointer-events-none"
                    style={{
                      bottom: `${Math.min(88, Math.round((targetMinutes / maxChartMinutes) * 100))}%`,
                    }}
                  />
                  <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
                    {chart7.map((day) => {
                      const heightPct =
                        day.minutes > 0
                          ? Math.max(8, Math.round((day.minutes / maxChartMinutes) * 100))
                          : 3;
                      return (
                        <div
                          key={day.date}
                          className="flex flex-col items-center h-full justify-end group"
                        >
                          <span className="text-xs font-sans tabular-nums text-stone-600 dark:text-stone-300 mb-1.5">
                            {day.minutes > 0 ? `${day.minutes}p` : '—'}
                          </span>
                          <div className="w-full max-w-[30px] flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-md transition-all duration-200 ${
                                day.isToday
                                  ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                                  : day.minutes >= targetMinutes
                                    ? 'bg-[#57534E] dark:bg-[#A8A29E]'
                                    : 'bg-[#D6D1C8] dark:bg-[#3A3733]'
                              }`}
                              style={{ height: `${heightPct}%` }}
                              title={`${day.date}: ${day.minutes} phút`}
                            />
                          </div>
                          <span
                            className={`mt-2 text-xs tabular-nums ${
                              day.isToday
                                ? 'font-semibold text-[#1C1917] dark:text-[#F2EFE9]'
                                : 'text-stone-600 dark:text-stone-300'
                            }`}
                          >
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                  <span>
                    {HEATMAP_WEEKS} tuần · {heatmapData.activeDays} ngày học ·{' '}
                    {(heatmapData.totalMinutes / 60).toFixed(1)} giờ
                  </span>
                  <span className="min-h-[16px]">
                    {hoveredCell ? (
                      <span>
                        <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          {formatShortDateVi(hoveredCell.date)}
                        </strong>
                        : {hoveredCell.minutes > 0 ? `${hoveredCell.minutes} phút` : 'Nghỉ ngơi'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <span>Ít</span>
                        {([0, 1, 2, 3, 4] as const).map((lvl) => (
                          <span
                            key={lvl}
                            className={`inline-block w-2.5 h-2.5 rounded-[2px] ${heatmapCellClasses[lvl]}`}
                          />
                        ))}
                        <span>Nhiều</span>
                      </span>
                    )}
                  </span>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="inline-flex gap-1.5">
                    {heatmapData.grid.map((col, wIdx) => (
                      <div key={wIdx} className="flex flex-col gap-1.5">
                        {col.map((cell) => (
                          <button
                            key={cell.date}
                            type="button"
                            onClick={() =>
                              setHoveredCell({ date: cell.date, minutes: cell.minutes })
                            }
                            onMouseEnter={() =>
                              setHoveredCell({ date: cell.date, minutes: cell.minutes })
                            }
                            onMouseLeave={() => setHoveredCell(null)}
                            onFocus={() =>
                              setHoveredCell({ date: cell.date, minutes: cell.minutes })
                            }
                            className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-110 cursor-pointer ${heatmapCellClasses[cell.level]}`}
                            title={`${cell.date}: ${cell.minutes} phút`}
                            aria-label={`Ngày ${cell.date}: ${cell.minutes} phút học`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
        </div>
      )}

      {/* Evening Wrap-Up Modal ("Tổng kết cuối ngày cùng em 🌙") */}
      {wrapOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setWrapOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tổng kết cuối ngày cùng em"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveWrapUp}
            className="w-full max-w-lg rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
              <div>
                <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Tổng kết cuối ngày cùng {emLower} 🌙
                </h2>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                  Hôm nay {anhLower} đã tích lũy {todayMinutes} phút học ✨
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWrapOpen(false)}
                className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                aria-label="Đóng hộp thoại tổng kết"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
                  1. Hôm nay {anhLower} tâm đắc điều gì nhất?
                </label>
                <textarea
                  rows={2}
                  value={refHighlight}
                  onChange={(e) => setRefHighlight(e.target.value)}
                  placeholder="Ví dụ: Hiểu rõ hơn về Event Loop, hoặc đã giữ được nhịp học đều đặn..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
                  2. Còn vướng chỗ nào cần {emLower} gỡ cùng không?
                </label>
                <textarea
                  rows={2}
                  value={refBlocker}
                  onChange={(e) => setRefBlocker(e.target.value)}
                  placeholder="Ví dụ: Phần tối ưu Composite Index vẫn hơi rối..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
                  3. Ngày mai {anhLower} muốn ưu tiên điều gì đầu tiên?
                </label>
                <input
                  type="text"
                  value={refTomorrow}
                  onChange={(e) => setRefTomorrow(e.target.value)}
                  placeholder="Ví dụ: Hoàn thành bài thực hành PostgreSQL & 5 thẻ tiếng Anh..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                />
              </div>
            </div>

            {wrapError && (
              <p className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {wrapError}
              </p>
            )}

            {wrapSavedMsg && (
              <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-1.5">
                <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  Lời nhắn từ {em}
                </p>
                <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed italic">
                  “{wrapSavedMsg}”
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setWrapOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={wrapLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                {wrapLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
                <span>Lưu tổng kết</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2-Minute Micro-Review Modal */}
      {microOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Khởi động nhẹ 2 phút"
        >
          <div className="w-full max-w-xl rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl font-editorial font-semibold leading-snug text-[#1C1917] dark:text-[#F2EFE9]">
                  Khởi động nhẹ 2 phút cùng {emLower}
                </h2>
                {!microCompleted && (
                  <p className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                    Thẻ {microIdx + 1} / {microQueue.length} ·{' '}
                    {currentMicroDeck?.title || 'Ôn tập nhanh'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMicroOpen(false)}
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {microCompleted ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-10 h-10 rounded-full border border-[#15803D] text-[#15803D] dark:border-[#4ADE80] dark:text-[#4ADE80] mx-auto flex items-center justify-center">
                  <Check className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-editorial font-semibold leading-snug text-[#1C1917] dark:text-[#F2EFE9]">
                    {anh} vào guồng nhẹ nhàng rồi
                  </h3>
                  <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
                    {anh} vừa hoàn thành 3 thẻ đầu tiên và {emLower} đã ghi thêm 2 phút vào nhật ký
                    hôm nay.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setMicroOpen(false)}
                    className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                  >
                    Về Trang chủ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMicroOpen(false);
                      onNavigate('focus');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    Tiếp đà 1 phiên Focus 25p
                  </button>
                </div>
              </div>
            ) : currentMicroCard ? (
              <div className="space-y-5">
                <div
                  onClick={() => setMicroFlipped((f) => !f)}
                  className="min-h-[210px] p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between cursor-pointer select-none"
                >
                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-300">
                    <span>{microFlipped ? 'Mặt sau — Lời giải' : 'Mặt trước — Câu hỏi'}</span>
                    {currentMicroDeck?.isLanguageDeck && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(currentMicroCard.front, currentMicroDeck.speechLang || 'en-US');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Nghe</span>
                      </button>
                    )}
                  </div>

                  <div className="my-5 text-center">
                    <p className="text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                      {microFlipped ? currentMicroCard.back : currentMicroCard.front}
                    </p>
                    {microFlipped && currentMicroCard.example && (
                      <p className="mt-3 text-xs italic text-stone-600 dark:text-stone-300">
                        Ví dụ: {currentMicroCard.example.replace(/\{\{|\}\}/g, '')}
                      </p>
                    )}
                  </div>

                  <p className="text-center text-xs text-stone-600 dark:text-stone-300">
                    {microFlipped
                      ? `Đánh giá độ nhớ của ${anhLower} nhé`
                      : 'Nhấp vào thẻ để xem đáp án'}
                  </p>
                </div>

                {!microFlipped ? (
                  <button
                    type="button"
                    onClick={() => setMicroFlipped(true)}
                    className="w-full py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium cursor-pointer"
                  >
                    Lật thẻ xem đáp án
                  </button>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {([1, 2, 3, 4] as SM2Rating[]).map((rating) => {
                      const preview = calculateSM2(currentMicroCard, rating, todayStr);
                      const labels: Record<SM2Rating, string> = {
                        1: 'Quên',
                        2: 'Khó',
                        3: 'Tốt',
                        4: 'Dễ',
                      };
                      return (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => handleMicroRate(rating)}
                          className="py-2.5 px-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] hover:bg-[#1C1917] hover:text-[#FAF9F6] dark:hover:bg-[#F2EFE9] dark:hover:text-[#141312] transition-colors text-center cursor-pointer"
                        >
                          <span className="block text-xs font-semibold">{labels[rating]}</span>
                          <span className="block text-xs opacity-80 mt-0.5 tabular-nums">
                            {preview.previewLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-stone-600 dark:text-stone-300">
                <BookOpen className="w-5 h-5 mx-auto mb-2" />
                Chưa có thẻ nào để ôn tập.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Frictionless 2-Minute Ignition Modal */}
      {ignitionOpen && (
        <React.Suspense fallback={null}>
          <TwoMinuteIgnitionModal
            open={ignitionOpen}
            onClose={() => setIgnitionOpen(false)}
            dueCards={dueCards}
            openTasks={priorityTasks}
            todayStr={todayStr}
            userName={anh}
            companionName={em}
            onCompleteSession={() => {
              onLogSession(2, 'it', `Khởi động 2 phút siêu nhẹ cùng ${emLower}`, 'micro_review');
            }}
            onContinue15Minutes={() => {
              setGuidedSessionOpen(true);
            }}
          />
        </React.Suspense>
      )}

      {/* Guided 5-min / 15-min Rhythm Session Modal */}
      {guidedSessionOpen && (
        <React.Suspense fallback={null}>
          <GuidedSessionModal
            isOpen={guidedSessionOpen}
            onClose={() => setGuidedSessionOpen(false)}
            mood={todayMood}
            flashcards={data.cards}
            onRateCard={onRateCard}
            onLogSession={onLogSession}
            onCompleted={handleGuidedSessionCompleted}
            userName={anh}
            companionName={em}
            totalStudyMinutes={totalStudyMinutes}
            completedLessonsCount={activeCompletedIds.length}
          />
        </React.Suspense>
      )}
    </div>
  );
};

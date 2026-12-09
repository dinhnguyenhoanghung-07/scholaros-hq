import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  GpaCourse,
  LearningGoal,
  MistakeItem,
  Quiz,
  ScheduleSlot,
  StudySession,
  StudyTask,
  SubjectItem,
  TaskPriority,
  TaskStatus,
  WeeklyScheduleItem,
} from '../types';
import { createId, formatShortDateVi } from '../utils/helpers';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import {
  getAcademicStanding,
  getDaysUntilDate,
  loadGpaCourses,
  saveGpaCourses,
  score10ToGrade,
  sortExamsNearestFirst,
  subscribeGpaCourses,
} from '../utils/plannerToolsStorage';
import {
  filterDecksForSubject,
  filterMistakesForSubject,
  getSubjectLessonProgress,
  resolvePrimarySubjectId,
} from '../utils/subjectsStorage';
import { AIRoadmapResult, generateAIRoadmap } from '../services/aiClient';
import { LearningAnalyticsCard } from './LearningAnalyticsCard';
import type { CppArenaTopicId } from '../data/cppPracticeArenaData';

export type PlannerSubTab = 'kanban' | 'analytics' | 'calendar' | 'exams' | 'gpa' | 'goals' | 'schedule';

interface PlannerViewProps {
  tasks: StudyTask[];
  goals: LearningGoal[];
  schedule: WeeklyScheduleItem[];
  sessions: StudySession[];
  exams: ExamCountdown[];
  subjects?: SubjectItem[];
  completedLessonIds?: string[];
  decks?: FlashcardDeck[];
  cards?: Flashcard[];
  quizzes?: Quiz[];
  mistakes?: MistakeItem[];
  userName: string;
  companionName: string;
  initialSubTab?: PlannerSubTab | null;
  onClearInitialSubTab?: () => void;
  onAddTask: (task: StudyTask) => void;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
  onAddGoal: (goal: LearningGoal) => void;
  onToggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onUpsertScheduleItem: (item: WeeklyScheduleItem) => void;
  onDeleteScheduleItem: (id: string) => void;
  onAddExam: (exam: ExamCountdown) => void;
  onUpdateExam?: (exam: ExamCountdown) => void;
  onResetDefaultExams?: () => void;
  onDeleteExam: (examId: string) => void;
  onImportRoadmap: (
    goal: LearningGoal,
    tasks: StudyTask[],
    scheduleItems: WeeklyScheduleItem[]
  ) => void;
  onOpenWeeklyReview?: () => void;
  onJumpToMistakes?: () => void;
  onJumpToQuiz?: (quizId?: string) => void;
  onJumpToDeck?: (deckId?: string) => void;
  onJumpToSubject?: (
    subjectId: string,
    subTab?: 'lessons' | 'cpp_arena',
    options?: { cppTopicId?: CppArenaTopicId; cppProblemId?: string }
  ) => void;
}

interface RealExamReadinessInfo {
  suggestedReadiness: number;
  doneLessons: number;
  totalLessons: number;
  lessonPct: number;
  reviewedCards: number;
  totalCards: number;
  unresolvedMistakes: number;
  hasSignals: boolean;
}

function computeRealExamReadiness(
  exam: ExamCountdown,
  subjects: SubjectItem[],
  completedLessonIds: string[],
  decks: FlashcardDeck[],
  cards: Flashcard[],
  mistakes: MistakeItem[]
): RealExamReadinessInfo {
  const normCode = exam.courseCode?.trim().toLowerCase();
  const matchedSubject =
    (exam.subjectId ? subjects.find((s) => s.id === exam.subjectId) : undefined) ||
    (normCode ? subjects.find((s) => s.code.trim().toLowerCase() === normCode) : undefined) ||
    (() => {
      const resolvedId = resolvePrimarySubjectId(
        exam.subjectId,
        `${exam.courseCode || ''} ${exam.title}`,
        exam.domain,
        subjects
      );
      return resolvedId ? subjects.find((s) => s.id === resolvedId) : undefined;
    })();

  const lessonProg = matchedSubject
    ? getSubjectLessonProgress(matchedSubject, completedLessonIds)
    : { done: 0, total: 0, percent: 0 };

  const subjDecks = matchedSubject
    ? filterDecksForSubject(decks, matchedSubject, subjects)
    : exam.domain
      ? decks.filter((d) => d.domain === exam.domain)
      : [];
  const deckIdSet = new Set(subjDecks.map((d) => d.id));
  const subjCards = cards.filter((c) => deckIdSet.has(c.deckId));
  const reviewedCards = subjCards.filter(
    (c) => c.repetitions > 0 || Boolean(c.lastReviewed)
  ).length;
  const totalCards = subjCards.length;
  const cardPct = totalCards > 0 ? Math.round((reviewedCards / totalCards) * 100) : null;

  const subjMistakes = matchedSubject
    ? filterMistakesForSubject(mistakes, matchedSubject, subjects)
    : exam.domain
      ? mistakes.filter((m) => m.domain === exam.domain)
      : [];
  const unresolvedMistakes = subjMistakes.filter((m) => !m.resolved).length;

  let baseScore = 0;
  if (lessonProg.total > 0 && cardPct !== null) {
    baseScore = Math.round(lessonProg.percent * 0.7 + cardPct * 0.3);
  } else if (lessonProg.total > 0) {
    baseScore = lessonProg.percent;
  } else if (cardPct !== null) {
    baseScore = cardPct;
  }

  const mistakePenalty = Math.min(25, unresolvedMistakes * 4);
  const suggestedReadiness = Math.max(0, Math.min(100, baseScore - mistakePenalty));

  return {
    suggestedReadiness,
    doneLessons: lessonProg.done,
    totalLessons: lessonProg.total,
    lessonPct: lessonProg.percent,
    reviewedCards,
    totalCards,
    unresolvedMistakes,
    hasSignals: lessonProg.total > 0 || totalCards > 0 || unresolvedMistakes > 0,
  };
}

function formatExamDateFullVi(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return dateStr;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  const weekdayLabels = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const wd = Number.isNaN(dt.getTime()) ? '' : `${weekdayLabels[dt.getDay()]}, `;
  return `${wd}${m[3]}/${m[2]}/${m[1]}`;
}

function getReadinessMeta(pct: number): {
  label: string;
  barClass: string;
  textClass: string;
} {
  if (pct >= 75) {
    return {
      label: 'Sẵn sàng tốt',
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    };
  }
  if (pct >= 50) {
    return {
      label: 'Đang ôn ổn định',
      barClass: 'bg-amber-600 dark:bg-amber-500',
      textClass: 'text-amber-700 dark:text-amber-300',
    };
  }
  return {
    label: 'Cần tăng tốc',
    barClass: 'bg-rose-600 dark:bg-rose-500',
    textClass: 'text-rose-700 dark:text-rose-300',
  };
}

const WEEKDAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const CALENDAR_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SLOTS: Array<{ id: ScheduleSlot; label: string }> = [
  { id: 'morning', label: 'Sáng' },
  { id: 'afternoon', label: 'Chiều' },
  { id: 'evening', label: 'Tối' },
];

export const PlannerView: React.FC<PlannerViewProps> = ({
  tasks,
  goals,
  schedule,
  sessions,
  exams,
  subjects = [],
  completedLessonIds = [],
  decks = [],
  cards = [],
  quizzes = [],
  mistakes = [],
  userName,
  companionName,
  initialSubTab,
  onClearInitialSubTab,
  onAddTask,
  onUpdateTaskStatus,
  onDeleteTask,
  onAddGoal,
  onToggleGoalMilestone,
  onDeleteGoal,
  onUpsertScheduleItem,
  onDeleteScheduleItem,
  onAddExam,
  onUpdateExam,
  onResetDefaultExams,
  onDeleteExam,
  onImportRoadmap,
  onOpenWeeklyReview,
  onJumpToMistakes,
  onJumpToQuiz,
  onJumpToDeck,
  onJumpToSubject,
}) => {
  const todayStr = getTodayDateStr();
  const displayUser = userName.trim() || 'Anh';
  const displayCompanion = companionName.trim() || 'Em';
  const [subTab, setSubTab] = useState<PlannerSubTab>('kanban');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  // Monthly Calendar State
  const [calendarCursor, setCalendarCursor] = useState<{ year: number; month: number }>(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return { year: y || 2026, month: (m || 1) - 1 };
  });
  const [selectedCalDate, setSelectedCalDate] = useState<string>(todayStr);
  const [calQuickTaskTitle, setCalQuickTaskTitle] = useState('');

  // Exam Countdowns Add & Edit State
  const [addExamFormOpen, setAddExamFormOpen] = useState(false);
  const [examCourseCode, setExamCourseCode] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(addDaysToDateStr(todayStr, 14));
  const [examTime, setExamTime] = useState('08:00');
  const [examRoom, setExamRoom] = useState('');
  const [examFormat, setExamFormat] = useState('');
  const [examTargetScore, setExamTargetScore] = useState('');
  const [examReadiness, setExamReadiness] = useState(0);
  const [examDomain, setExamDomain] = useState<DomainId>('exam');
  const [editingExam, setEditingExam] = useState<ExamCountdown | null>(null);

  // GPA Calculator State (persisted in localStorage)
  const [gpaCourses, setGpaCourses] = useState<GpaCourse[]>(() => loadGpaCourses());
  const [courseName, setCourseName] = useState('');
  const [courseCredits, setCourseCredits] = useState(3);
  const [courseScore10, setCourseScore10] = useState('8.5');

  useEffect(() => {
    return subscribeGpaCourses((next) => {
      setGpaCourses((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    });
  }, []);

  const updateGpaCourses = (updater: (prev: GpaCourse[]) => GpaCourse[]) => {
    setGpaCourses((prev) => {
      const next = updater(prev);
      saveGpaCourses(next);
      return next;
    });
  };

  // Add Task Form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDomain, setTaskDomain] = useState<DomainId>('it');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDue, setTaskDue] = useState(todayStr);

  // Add Goal Form
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDomain, setGoalDomain] = useState<DomainId>('it');
  const [goalDeadline, setGoalDeadline] = useState(addDaysToDateStr(todayStr, 30));
  const [goalDailyMins, setGoalDailyMins] = useState(45);
  const [goalMilestonesRaw, setGoalMilestonesRaw] = useState('');

  // Schedule Slot Editor Modal
  const [editingSlot, setEditingSlot] = useState<{ dayIndex: number; slot: ScheduleSlot } | null>(null);
  const [slotTopic, setSlotTopic] = useState('');
  const [slotDomain, setSlotDomain] = useState<DomainId>('it');
  const [slotMinutes, setSlotMinutes] = useState(40);

  // AI Roadmap Generator Modal
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [rmGoal, setRmGoal] = useState('');
  const [rmDomain, setRmDomain] = useState<DomainId>('it');
  const [rmDeadline, setRmDeadline] = useState(addDaysToDateStr(todayStr, 28));
  const [rmDailyMins, setRmDailyMins] = useState(45);
  const [rmLevel, setRmLevel] = useState('');
  const [rmLoading, setRmLoading] = useState(false);
  const [rmError, setRmError] = useState<string | null>(null);
  const [rmResult, setRmResult] = useState<AIRoadmapResult | null>(null);

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddTask({
      id: createId('task'),
      title: taskTitle.trim(),
      domain: taskDomain,
      status: 'todo',
      priority: taskPriority,
      dueDate: taskDue || undefined,
      estimatedMinutes: 30,
      createdAt: todayStr,
    });
    setTaskTitle('');
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const msLines = goalMilestonesRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    onAddGoal({
      id: createId('goal'),
      title: goalTitle.trim(),
      domain: goalDomain,
      deadline: goalDeadline,
      dailyMinutes: goalDailyMins,
      milestones:
        msLines.length > 0
          ? msLines.map((t) => ({ id: createId('ms'), title: t, completed: false }))
          : [{ id: createId('ms'), title: 'Hoàn thành chặng đầu tiên', completed: false }],
      createdAt: todayStr,
    });
    setGoalTitle('');
    setGoalMilestonesRaw('');
    setGoalModalOpen(false);
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !slotTopic.trim()) return;
    const existing = schedule.find(
      (s) => s.dayIndex === editingSlot.dayIndex && s.slot === editingSlot.slot
    );
    onUpsertScheduleItem({
      id: existing?.id || createId('sch'),
      dayIndex: editingSlot.dayIndex,
      slot: editingSlot.slot,
      topic: slotTopic.trim(),
      domain: slotDomain,
      minutes: Math.max(10, slotMinutes),
    });
    setEditingSlot(null);
    setSlotTopic('');
  };

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmGoal.trim() || rmLoading) return;
    setRmError(null);
    setRmLoading(true);
    setRmResult(null);
    try {
      const res = await generateAIRoadmap({
        goal: rmGoal.trim(),
        domain: DOMAIN_MAP[rmDomain].label,
        deadline: rmDeadline,
        dailyMinutes: rmDailyMins,
        currentLevel: rmLevel.trim() || undefined,
        userName: displayUser,
        companionName: displayCompanion,
      });
      setRmResult(res);
    } catch (err) {
      setRmError(err instanceof Error ? err.message : 'Không thể tạo lộ trình AI lúc này.');
    } finally {
      setRmLoading(false);
    }
  };

  const handleConfirmImportRoadmap = () => {
    if (!rmResult) return;
    const newGoal: LearningGoal = {
      id: createId('goal'),
      title: rmResult.goalTitle || rmGoal.trim(),
      domain: rmDomain,
      deadline: rmDeadline,
      dailyMinutes: rmDailyMins,
      milestones: rmResult.weeks.map((w) => ({
        id: createId('ms'),
        title: `${w.weekLabel}: ${w.milestone}`,
        completed: false,
      })),
      createdAt: todayStr,
    };

    const newTasks: StudyTask[] = [];
    rmResult.weeks.forEach((w, wIdx) => {
      const weekDue = addDaysToDateStr(todayStr, (wIdx + 1) * 7);
      w.tasks.forEach((t) => {
        const prio: TaskPriority =
          t.priority === 'high' || t.priority === 'low' ? t.priority : 'medium';
        newTasks.push({
          id: createId('task'),
          title: `[${w.weekLabel}] ${t.title}`,
          domain: rmDomain,
          status: 'todo',
          priority: prio,
          dueDate: weekDue,
          estimatedMinutes: t.estimatedMinutes || 30,
          createdAt: todayStr,
        });
      });
    });

    const newSchedule: WeeklyScheduleItem[] = (rmResult.weeklyScheduleTips || [])
      .filter((tip) => tip.dayIndex >= 0 && tip.dayIndex <= 6)
      .map((tip) => ({
        id: createId('sch'),
        dayIndex: tip.dayIndex,
        slot: tip.slot === 'morning' || tip.slot === 'afternoon' ? tip.slot : 'evening',
        topic: tip.topic,
        domain: rmDomain,
        minutes: rmDailyMins,
      }));

    onImportRoadmap(newGoal, newTasks, newSchedule);
    setRoadmapOpen(false);
    setRmResult(null);
    setRmGoal('');
    setSubTab('kanban');
  };

  const sortedExams = useMemo(() => sortExamsNearestFirst(exams), [exams]);

  const examSummary = useMemo(() => {
    const withDays = sortedExams.map((exam) => ({
      exam,
      daysLeft: getDaysUntilDate(exam.date, todayStr),
    }));
    const nearest = withDays.find((item) => item.daysLeft >= 0) || withDays[0] || null;
    const avgReadiness =
      sortedExams.length > 0
        ? Math.round(
            sortedExams.reduce((sum, ex) => sum + (typeof ex.readiness === 'number' ? ex.readiness : 0), 0) /
              sortedExams.length
          )
        : 0;
    const firstDate = sortedExams[0]?.date;
    const lastDate = sortedExams[sortedExams.length - 1]?.date;
    return { nearest, avgReadiness, firstDate, lastDate };
  }, [sortedExams, todayStr]);

  const gpaStats = useMemo(() => {
    const totalCredits = gpaCourses.reduce((sum, c) => sum + Math.max(0, c.credits), 0);
    if (totalCredits === 0) {
      return { totalCredits: 0, gpa4: 0, gpa10: 0, standing: getAcademicStanding(0, false) };
    }
    const weighted4 = gpaCourses.reduce(
      (sum, c) => sum + score10ToGrade(c.score10).gpa4 * Math.max(0, c.credits),
      0
    );
    const weighted10 = gpaCourses.reduce(
      (sum, c) => sum + Math.max(0, Math.min(10, c.score10)) * Math.max(0, c.credits),
      0
    );
    const gpa4 = weighted4 / totalCredits;
    const gpa10 = weighted10 / totalCredits;
    return {
      totalCredits,
      gpa4,
      gpa10,
      standing: getAcademicStanding(gpa4),
    };
  }, [gpaCourses]);

  const calendarCells = useMemo(() => {
    const { year, month } = calendarCursor;
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingBlanks = (firstDay.getDay() + 6) % 7; // Monday = 0
    const cells: Array<{ dateStr: string; dayNum: number } | null> = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: d });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calendarCursor]);

  const handleShiftMonth = (delta: number) => {
    setCalendarCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const handleJumpTodayMonth = () => {
    const [y, m] = todayStr.split('-').map(Number);
    setCalendarCursor({ year: y || 2026, month: (m || 1) - 1 });
    setSelectedCalDate(todayStr);
  };

  const handleAddExamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examDate) return;
    onAddExam({
      id: createId('exam'),
      courseCode: examCourseCode.trim().toUpperCase() || undefined,
      title: examTitle.trim(),
      date: examDate,
      time: examTime.trim() || undefined,
      room: examRoom.trim() || undefined,
      format: examFormat.trim() || undefined,
      targetScore: examTargetScore.trim() || undefined,
      readiness: Math.max(0, Math.min(100, Math.round(examReadiness))),
      isFinalExam: true,
      domain: examDomain,
    });
    setExamCourseCode('');
    setExamTitle('');
    setExamTime('08:00');
    setExamRoom('');
    setExamFormat('');
    setExamTargetScore('');
    setExamReadiness(0);
    setAddExamFormOpen(false);
  };

  const handleSaveEditedExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam || !editingExam.title.trim() || !editingExam.date) return;
    onUpdateExam?.({
      ...editingExam,
      courseCode: editingExam.courseCode?.trim().toUpperCase() || undefined,
      title: editingExam.title.trim(),
      time: editingExam.time?.trim() || undefined,
      room: editingExam.room?.trim() || undefined,
      format: editingExam.format?.trim() || undefined,
      targetScore: editingExam.targetScore?.trim() || undefined,
      readiness:
        typeof editingExam.readiness === 'number'
          ? Math.max(0, Math.min(100, Math.round(editingExam.readiness)))
          : 0,
    });
    setEditingExam(null);
  };

  const handleQuickReadinessChange = (exam: ExamCountdown, nextVal: number) => {
    if (!onUpdateExam) return;
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
    onUpdateExam({ ...exam, readiness: clamped });
  };

  const handleAddGpaCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim()) return;
    const score = Math.max(0, Math.min(10, Number(courseScore10) || 0));
    const credits = Math.max(1, Math.min(12, Math.round(courseCredits) || 1));
    updateGpaCourses((prev) => [
      { id: createId('gpa'), name: courseName.trim(), credits, score10: score },
      ...prev,
    ]);
    setCourseName('');
  };

  const columns: Array<{ id: TaskStatus; label: string }> = [
    { id: 'todo', label: 'Cần làm' },
    { id: 'in_progress', label: 'Đang học' },
    { id: 'done', label: 'Đã hoàn thành' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl leading-snug font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Lộ trình & Kế hoạch học tập 🌿
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
            Cùng {displayCompanion.toLowerCase()} sắp xếp đầu việc Kanban, lịch tháng, đếm ngược kỳ thi và tính điểm GPA nhé {displayUser.toLowerCase()} ✨
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenWeeklyReview && (
            <button
              type="button"
              onClick={onOpenWeeklyReview}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Báo cáo Tuần 📊</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setRmError(null);
              setRoadmapOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Nhờ {displayCompanion.toLowerCase()} lập lộ trình AI</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E]">
        {(
          [
            { id: 'kanban', label: `Bảng Kanban (${tasks.length})` },
            { id: 'analytics', label: 'Nhiệt học 365 & Điểm yếu' },
            { id: 'calendar', label: 'Lịch tháng' },
            { id: 'exams', label: `Lịch thi cuối kì (${exams.length} môn)` },
            { id: 'gpa', label: 'Bảng tính GPA' },
            { id: 'goals', label: `Mục tiêu dài hạn (${goals.length})` },
            { id: 'schedule', label: 'Lịch học tuần' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUBTAB: 365-DAY HEATMAP & WEAK-SPOT ANALYTICS */}
      {subTab === 'analytics' && (
        <LearningAnalyticsCard
          sessions={sessions}
          subjects={subjects}
          completedLessonIds={completedLessonIds}
          decks={decks}
          cards={cards}
          quizzes={quizzes}
          mistakes={mistakes}
          userName={displayUser}
          onJumpToMistakes={onJumpToMistakes}
          onJumpToQuiz={onJumpToQuiz}
          onJumpToDeck={onJumpToDeck}
          onJumpToSubject={onJumpToSubject}
        />
      )}

      {/* SUBTAB 1: KANBAN BOARD */}
      {subTab === 'kanban' && (
        <div className="space-y-5">
          {/* Quick Add Task Bar */}
          <form
            onSubmit={handleAddTaskSubmit}
            className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Thêm nhiệm vụ học tập mới..."
              className="flex-1 min-w-[200px] px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <select
              value={taskDomain}
              onChange={(e) => setTaskDomain(e.target.value as DomainId)}
              className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
            >
              {DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortLabel}
                </option>
              ))}
            </select>
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
            >
              <option value="high">Ưu tiên cao</option>
              <option value="medium">Trung bình</option>
              <option value="low">Nhẹ</option>
            </select>
            <input
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              className="px-2.5 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
            />
            <button
              type="submit"
              disabled={!taskTitle.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm việc</span>
            </button>
          </form>

          {/* 3-Column Kanban */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
            {columns.map((col, colIdx) => {
              const colTasks = tasks.filter((t) => t.status === col.id);
              const isDropTarget = dragOverCol === col.id;
              return (
                <div
                  key={col.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverCol !== col.id) setDragOverCol(col.id);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      setDragOverCol(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                    if (droppedId) {
                      onUpdateTaskStatus(droppedId, col.id);
                    }
                    setDraggedTaskId(null);
                    setDragOverCol(null);
                  }}
                  className={`rounded-xl border p-4 min-h-[340px] space-y-3 transition-colors ${
                    isDropTarget
                      ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#EAE6DC]/70 dark:bg-[#22201E]'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715]'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
                    <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {col.label}
                    </h2>
                    <span className="text-xs font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                      {colTasks.length}
                    </span>
                  </div>

                  {colTasks.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#8A837A]">
                      Kéo thả hoặc thêm nhiệm vụ vào cột này
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {colTasks.map((task) => {
                        const prioText =
                          task.priority === 'high' ? 'Cao' : task.priority === 'medium' ? 'Vừa' : 'Nhẹ';
                        const isDragging = draggedTaskId === task.id;
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggedTaskId(task.id);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', task.id);
                            }}
                            onDragEnd={() => {
                              setDraggedTaskId(null);
                              setDragOverCol(null);
                            }}
                            className={`p-3.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2.5 cursor-grab active:cursor-grabbing transition-opacity ${
                              isDragging ? 'opacity-50' : ''
                            }`}
                          >
                            <p
                              className={`text-sm leading-snug ${
                                task.status === 'done'
                                  ? 'line-through text-[#8A837A]'
                                  : 'text-[#1C1917] dark:text-[#F2EFE9]'
                              }`}
                            >
                              {task.title}
                            </p>

                            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                              {DOMAIN_MAP[task.domain].shortLabel} · Ưu tiên {prioText}
                              {task.dueDate ? ` · Hạn ${formatShortDateVi(task.dueDate)}` : ''}
                            </p>

                            <div className="pt-2 border-t border-[#F0EDE7] dark:border-[#262422] flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {colIdx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateTaskStatus(task.id, columns[colIdx - 1].id)}
                                    className="p-1 rounded hover:bg-[#F3F1EC] dark:hover:bg-[#262422] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                                    title={`Chuyển sang ${columns[colIdx - 1].label}`}
                                  >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {colIdx < columns.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateTaskStatus(task.id, columns[colIdx + 1].id)}
                                    className="p-1 rounded hover:bg-[#F3F1EC] dark:hover:bg-[#262422] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                                    title={`Chuyển sang ${columns[colIdx + 1].label}`}
                                  >
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteTask(task.id)}
                                className="p-1 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                                aria-label="Xóa nhiệm vụ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <LearningAnalyticsCard
            sessions={sessions}
            subjects={subjects}
            completedLessonIds={completedLessonIds}
            decks={decks}
            cards={cards}
            quizzes={quizzes}
            mistakes={mistakes}
            userName={displayUser}
            onJumpToMistakes={onJumpToMistakes}
            onJumpToQuiz={onJumpToQuiz}
            onJumpToDeck={onJumpToDeck}
            onJumpToSubject={onJumpToSubject}
          />
        </div>
      )}

      {/* SUBTAB: MONTHLY CALENDAR (7 COLUMNS T2–CN) */}
      {subTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
                Tháng {calendarCursor.month + 1}, {calendarCursor.year}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleShiftMonth(-1)}
                  className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  aria-label="Tháng trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleJumpTodayMonth}
                  className="px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => handleShiftMonth(1)}
                  className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  aria-label="Tháng sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {CALENDAR_HEADERS.map((h) => (
                <div
                  key={h}
                  className="py-1.5 text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]"
                >
                  {h}
                </div>
              ))}
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[72px] sm:min-h-[84px] rounded-lg bg-[#FAF9F6]/50 dark:bg-[#141312]/40"
                    />
                  );
                }
                const dayTasks = tasks.filter((t) => t.dueDate === cell.dateStr);
                const dayExams = exams.filter((ex) => ex.date === cell.dateStr);
                const isToday = cell.dateStr === todayStr;
                const isSelected = cell.dateStr === selectedCalDate;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedCalDate(cell.dateStr)}
                    className={`min-h-[72px] sm:min-h-[84px] p-1.5 rounded-lg border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#F5F3EE] dark:bg-[#24221F]'
                        : isToday
                          ? 'border-amber-400/80 dark:border-amber-700/80 bg-amber-50/40 dark:bg-amber-950/15'
                          : 'border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] hover:border-[#D8D3C8] dark:hover:border-[#3A3733]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-sans tabular-nums ${
                          isToday
                            ? 'px-1.5 py-0.5 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold'
                            : 'text-[#1C1917] dark:text-[#F2EFE9]'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {(dayTasks.length > 0 || dayExams.length > 0) && (
                        <span className="text-[10px] font-sans tabular-nums text-[#8A837A]">
                          {dayTasks.length + dayExams.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5 w-full overflow-hidden">
                      {dayExams.slice(0, 1).map((ex) => (
                        <div
                          key={ex.id}
                          className="px-1 py-0.5 rounded bg-amber-100/90 dark:bg-amber-900/50 text-[10px] font-medium text-amber-900 dark:text-amber-200 truncate"
                        >
                          Thi: {ex.title}
                        </div>
                      ))}
                      {dayTasks.slice(0, dayExams.length > 0 ? 1 : 2).map((t) => (
                        <div
                          key={t.id}
                          className={`px-1 py-0.5 rounded text-[10px] truncate ${
                            t.status === 'done'
                              ? 'bg-[#EAE6DE]/70 dark:bg-[#24221F] text-[#8A837A] line-through'
                              : 'bg-[#EAE6DE] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#E5E0D8]'
                          }`}
                        >
                          {t.title}
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Inspector */}
          <div className="lg:col-span-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
            <div className="pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Chi tiết ngày chọn</p>
              <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
                {formatShortDateVi(selectedCalDate)} {selectedCalDate === todayStr ? '· Hôm nay' : ''}
              </h3>
            </div>

            {exams.filter((ex) => ex.date === selectedCalDate).length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  Kỳ thi trong ngày
                </p>
                {exams
                  .filter((ex) => ex.date === selectedCalDate)
                  .map((ex) => (
                    <div
                      key={ex.id}
                      className="p-3 rounded-lg border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/75 dark:bg-amber-950/25 text-xs space-y-1"
                    >
                      <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {ex.courseCode ? `${ex.courseCode} — ` : ''}
                        {ex.title}
                      </p>
                      {(ex.time || ex.room) && (
                        <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] tabular-nums">
                          {[ex.time, ex.room ? `Phòng ${ex.room}` : ''].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {ex.format && (
                        <p className="text-xs text-[#57534E] dark:text-[#B8B2A7]">{ex.format}</p>
                      )}
                      {ex.targetScore && (
                        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                          Mục tiêu: {ex.targetScore}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                Nhiệm vụ ({tasks.filter((t) => t.dueDate === selectedCalDate).length})
              </p>
              {tasks.filter((t) => t.dueDate === selectedCalDate).length === 0 ? (
                <p className="text-xs text-[#8A837A] py-2">
                  Chưa có nhiệm vụ nào cho ngày này.
                </p>
              ) : (
                <div className="space-y-2">
                  {tasks
                    .filter((t) => t.dueDate === selectedCalDate)
                    .map((t) => (
                      <div
                        key={t.id}
                        className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTaskStatus(t.id, t.status === 'done' ? 'todo' : 'done')
                          }
                          className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              t.status === 'done'
                                ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                                : 'border-[#A8A29E]'
                            }`}
                          >
                            {t.status === 'done' && <Check className="w-3 h-3" />}
                          </span>
                          <span
                            className={`text-xs truncate ${
                              t.status === 'done'
                                ? 'line-through text-[#8A837A]'
                                : 'text-[#1C1917] dark:text-[#F2EFE9]'
                            }`}
                          >
                            {t.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(t.id)}
                          className="p-1 text-[#8A837A] hover:text-[#B91C1C] shrink-0 cursor-pointer"
                          aria-label="Xóa nhiệm vụ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!calQuickTaskTitle.trim()) return;
                onAddTask({
                  id: createId('task'),
                  title: calQuickTaskTitle.trim(),
                  domain: 'it',
                  status: 'todo',
                  priority: 'medium',
                  dueDate: selectedCalDate,
                  estimatedMinutes: 30,
                  createdAt: todayStr,
                });
                setCalQuickTaskTitle('');
              }}
              className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] flex gap-2"
            >
              <input
                type="text"
                value={calQuickTaskTitle}
                onChange={(e) => setCalQuickTaskTitle(e.target.value)}
                placeholder={`Thêm việc ngày ${formatShortDateVi(selectedCalDate)}...`}
                className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <button
                type="submit"
                disabled={!calQuickTaskTitle.trim()}
                className="px-3 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SUBTAB: FINAL EXAMS & COUNTDOWNS */}
      {subTab === 'exams' && (
        <div className="space-y-5">
          {/* Section Header + Summary Strip */}
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-editorial font-semibold text-[#1C1917] dark:text-[#F5F2EC]">
                  Lịch thi cuối kì ({sortedExams.length} môn)
                </h2>
                <p className="mt-1 text-sm text-[#57534E] dark:text-[#B8B2A7]">
                  Theo dõi ngày giờ thi, phòng thi, hình thức đánh giá và mức độ sẵn sàng cho từng môn học chính.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onResetDefaultExams && (
                  <button
                    type="button"
                    onClick={onResetDefaultExams}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#3A3733] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#292524] dark:text-[#E7E5E4] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Khôi phục 5 môn chuẩn</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAddExamFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{addExamFormOpen ? 'Đóng form thêm' : 'Thêm môn thi'}</span>
                </button>
              </div>
            </div>

            {sortedExams.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#EFECE6] dark:border-[#262422]">
                <div className="p-3.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                      Môn thi gần nhất
                    </p>
                    {examSummary.nearest && (
                      <span className="px-2 py-0.5 rounded bg-amber-100/90 dark:bg-amber-950/60 text-[11px] font-sans font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap shrink-0">
                        {examSummary.nearest.daysLeft === 0
                          ? 'Hôm nay'
                          : examSummary.nearest.daysLeft > 0
                            ? `Còn ${examSummary.nearest.daysLeft} ngày`
                            : `Đã qua ${Math.abs(examSummary.nearest.daysLeft)} ngày`}
                      </span>
                    )}
                  </div>
                  {examSummary.nearest ? (
                    <p className="text-sm font-semibold leading-snug text-[#1C1917] dark:text-[#F5F2EC] break-words">
                      {examSummary.nearest.exam.courseCode
                        ? `${examSummary.nearest.exam.courseCode} · ${examSummary.nearest.exam.title}`
                        : examSummary.nearest.exam.title}
                    </p>
                  ) : (
                    <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">—</p>
                  )}
                </div>

                <div className="p-3.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422]">
                  <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                    Đợt thi cuối kì
                  </p>
                  <p className="mt-1 text-sm font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F5F2EC]">
                    {examSummary.firstDate && examSummary.lastDate
                      ? `${formatShortDateVi(examSummary.firstDate)} – ${formatShortDateVi(examSummary.lastDate)}`
                      : '—'}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                    <span>Độ sẵn sàng trung bình</span>
                    <span className="font-sans font-semibold text-[#1C1917] dark:text-[#F5F2EC] tabular-nums">
                      {examSummary.avgReadiness}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-[#E6E2DA] dark:bg-[#2A2825] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${getReadinessMeta(examSummary.avgReadiness).barClass}`}
                      style={{ width: `${examSummary.avgReadiness}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Add Exam Form (collapsible) */}
          {addExamFormOpen && (
            <form
              onSubmit={handleAddExamSubmit}
              className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EC]">
                  Thêm kỳ thi mới
                </h3>
                <button
                  type="button"
                  onClick={() => setAddExamFormOpen(false)}
                  className="p-1 text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EC] cursor-pointer"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={examCourseCode}
                  onChange={(e) => setExamCourseCode(e.target.value)}
                  placeholder="Mã môn (VD: CS101)"
                  className="sm:col-span-3 px-3 py-2 text-sm font-sans rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Tên môn thi (VD: Cấu trúc dữ liệu & Giải thuật)"
                  className="sm:col-span-6 px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <select
                  value={examDomain}
                  onChange={(e) => setExamDomain(e.target.value as DomainId)}
                  className="sm:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.shortLabel}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="sm:col-span-3 px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <input
                  type="time"
                  value={examTime}
                  onChange={(e) => setExamTime(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <input
                  type="text"
                  value={examRoom}
                  onChange={(e) => setExamRoom(e.target.value)}
                  placeholder="Phòng thi (VD: PM-204)"
                  className="sm:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <input
                  type="text"
                  value={examFormat}
                  onChange={(e) => setExamFormat(e.target.value)}
                  placeholder="Hình thức (VD: Tự luận 90p)"
                  className="sm:col-span-4 px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <input
                  type="text"
                  value={examTargetScore}
                  onChange={(e) => setExamTargetScore(e.target.value)}
                  placeholder="Mục tiêu (VD: 9.0+ / 10)"
                  className="sm:col-span-4 px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <div className="sm:col-span-5 flex items-center gap-3 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312]">
                  <span className="text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] whitespace-nowrap">
                    Độ sẵn sàng:
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={examReadiness}
                    onChange={(e) => setExamReadiness(Number(e.target.value))}
                    className="flex-1 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                  />
                  <span className="text-xs font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F5F2EC] w-9 text-right">
                    {examReadiness}%
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={!examTitle.trim() || !examDate}
                  className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Lưu kỳ thi</span>
                </button>
              </div>
            </form>
          )}

          {sortedExams.length === 0 ? (
            <div className="p-10 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-3">
              <p className="text-sm text-[#44403C] dark:text-[#D6D3CD]">
                Chưa có kỳ thi nào — anh có thể khôi phục 5 môn thi cuối kì chuẩn hoặc thêm kỳ thi mới nhé.
              </p>
              {onResetDefaultExams && (
                <button
                  type="button"
                  onClick={onResetDefaultExams}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục 5 môn thi cuối kì</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {sortedExams.map((exam, index) => {
                const daysLeft = getDaysUntilDate(exam.date, todayStr);
                const urgent = daysLeft >= 0 && daysLeft <= 7;
                const readiness =
                  typeof exam.readiness === 'number'
                    ? Math.max(0, Math.min(100, Math.round(exam.readiness)))
                    : 50;
                const readinessMeta = getReadinessMeta(readiness);
                const realProgress = computeRealExamReadiness(
                  exam,
                  subjects,
                  completedLessonIds,
                  decks,
                  cards,
                  mistakes
                );
                const isAlreadySynced = readiness === realProgress.suggestedReadiness;

                return (
                  <div
                    key={exam.id}
                    className={`p-5 rounded-xl border flex flex-col justify-between gap-4 transition-colors ${
                      urgent
                        ? 'border-amber-400/90 dark:border-amber-600/80 bg-amber-50/75 dark:bg-amber-950/25'
                        : 'border-[#DDD8CE] dark:border-[#32302C] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                    }`}
                  >
                    {/* Top Header Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-sans font-semibold tracking-wide">
                            {exam.courseCode || `MÔN ${index + 1}`}
                          </span>
                          <span className="text-xs font-medium text-[#57534E] dark:text-[#B8B2A7]">
                            {DOMAIN_MAP[exam.domain || 'exam'].shortLabel}
                          </span>
                          {exam.targetScore && (
                            <span className="text-xs font-medium text-[#44403C] dark:text-[#D6D3CD]">
                              · Mục tiêu {exam.targetScore}
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F5F2EC] leading-snug">
                          {exam.title}
                        </h3>
                      </div>

                      {/* Countdown Badge + Actions */}
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div
                          className={`px-3 py-1.5 rounded-lg border text-right ${
                            urgent
                              ? 'border-amber-400 dark:border-amber-600 bg-amber-100/90 dark:bg-amber-900/50'
                              : daysLeft < 0
                                ? 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#22201E]'
                                : 'border-[#D8D3C8] dark:border-[#3A3733] bg-[#FAF9F6] dark:bg-[#141312]'
                          }`}
                        >
                          <p
                            className={`text-base font-sans font-bold tabular-nums leading-none ${
                              urgent
                                ? 'text-[#92400E] dark:text-[#FCD34D]'
                                : daysLeft < 0
                                  ? 'text-[#78716C] dark:text-[#A8A29E]'
                                  : 'text-[#1C1917] dark:text-[#F5F2EC]'
                            }`}
                          >
                            {daysLeft === 0
                              ? 'Hôm nay thi!'
                              : daysLeft > 0
                                ? `Còn ${daysLeft} ngày`
                                : `Đã qua ${Math.abs(daysLeft)} ngày`}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          {onUpdateExam && (
                            <button
                              type="button"
                              onClick={() => setEditingExam({ ...exam, readiness })}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors cursor-pointer"
                              aria-label={`Sửa kỳ thi ${exam.title}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Sửa</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteExam(exam.id)}
                            className="p-1.5 rounded text-[#78716C] hover:text-[#B91C1C] dark:text-[#A8A29E] dark:hover:text-[#F87171] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors cursor-pointer"
                            aria-label={`Xóa kỳ thi ${exam.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Exam Schedule, Room & Format Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EAE6DE] dark:border-[#2A2825]">
                      <div className="flex items-start gap-2">
                        <CalendarClock className="w-4 h-4 mt-0.5 text-[#57534E] dark:text-[#A8A29E] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                            Ngày & giờ thi
                          </p>
                          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EC] tabular-nums">
                            {formatExamDateFullVi(exam.date)}
                            {exam.time ? ` · ${exam.time}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 mt-0.5 text-[#57534E] dark:text-[#A8A29E] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                            Phòng thi
                          </p>
                          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EC]">
                            {exam.room || 'Chưa cập nhật phòng'}
                          </p>
                        </div>
                      </div>

                      <div className="sm:col-span-2 flex items-start gap-2 pt-2 border-t border-[#EAE6DE] dark:border-[#262422]">
                        <FileText className="w-4 h-4 mt-0.5 text-[#57534E] dark:text-[#A8A29E] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                            Hình thức thi
                          </p>
                          <p className="text-sm font-medium text-[#292524] dark:text-[#E7E5E4]">
                            {exam.format || 'Chưa ghi chú hình thức thi'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Readiness Progress Bar */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#292524] dark:text-[#E7E5E4]">
                            Độ sẵn sàng
                          </span>
                          <span className={`text-xs font-medium ${readinessMeta.textClass}`}>
                            · {readinessMeta.label}
                          </span>
                        </div>
                        <span className="text-sm font-sans font-bold tabular-nums text-[#1C1917] dark:text-[#F5F2EC]">
                          {readiness}%
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-[#E6E2DA] dark:bg-[#2A2825] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${readinessMeta.barClass}`}
                          style={{ width: `${readiness}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                        <span className="tabular-nums">
                          Tiến độ thật:{' '}
                          <strong className="font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                            {realProgress.suggestedReadiness}%
                          </strong>{' '}
                          ({realProgress.doneLessons}/{realProgress.totalLessons} bài
                          {realProgress.totalCards > 0
                            ? ` · ${realProgress.reviewedCards}/${realProgress.totalCards} thẻ`
                            : ''}
                          {realProgress.unresolvedMistakes > 0
                            ? ` · ${realProgress.unresolvedMistakes} lỗi mở`
                            : ''}
                          )
                        </span>
                        {onUpdateExam && (
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickReadinessChange(exam, realProgress.suggestedReadiness)
                            }
                            title={`Đồng bộ từ ${realProgress.doneLessons}/${realProgress.totalLessons} bài xong, ${realProgress.reviewedCards}/${realProgress.totalCards} thẻ đã ôn và ${realProgress.unresolvedMistakes} lỗi chưa xử lý`}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              isAlreadySynced
                                ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                                : 'border-[#D8D3C8] dark:border-[#3A3733] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                            }`}
                          >
                            <span>Đồng bộ tiến độ thật ↻</span>
                          </button>
                        )}
                      </div>

                      {onUpdateExam && (
                        <div className="flex items-center gap-2.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleQuickReadinessChange(exam, readiness - 5)}
                            className="px-2 py-0.5 rounded border border-[#D8D3C8] dark:border-[#34322E] text-xs font-sans font-medium tabular-nums text-[#44403C] dark:text-[#D6D3CD] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                            aria-label={`Giảm độ sẵn sàng môn ${exam.title}`}
                          >
                            -5%
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={readiness}
                            onChange={(e) => handleQuickReadinessChange(exam, Number(e.target.value))}
                            aria-label={`Điều chỉnh độ sẵn sàng môn ${exam.title}`}
                            className="flex-1 h-1.5 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => handleQuickReadinessChange(exam, readiness + 5)}
                            className="px-2 py-0.5 rounded border border-[#D8D3C8] dark:border-[#34322E] text-xs font-sans font-medium tabular-nums text-[#44403C] dark:text-[#D6D3CD] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                            aria-label={`Tăng độ sẵn sàng môn ${exam.title}`}
                          >
                            +5%
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB: GPA CALCULATOR (4.0 & 10.0) */}
      {subTab === 'gpa' && (
        <div className="space-y-5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E6E2DA] dark:border-[#2D2B28] rounded-xl bg-[#FFFFFF] dark:bg-[#1C1B19] divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2DA] dark:divide-[#2D2B28]">
            <div className="p-4 sm:p-5">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">GPA tích lũy (Hệ 4.0)</p>
              <p className="mt-1.5 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {gpaStats.gpa4.toFixed(2)}
                <span className="text-xs font-sans font-normal text-[#8A837A]"> / 4.00</span>
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Điểm trung bình (Hệ 10)</p>
              <p className="mt-1.5 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {gpaStats.gpa10.toFixed(2)}
                <span className="text-xs font-sans font-normal text-[#8A837A]"> / 10.0</span>
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Tổng số tín chỉ</p>
              <p className="mt-1.5 text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {gpaStats.totalCredits}
                <span className="text-xs font-sans font-normal text-[#8A837A]"> tín chỉ</span>
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Xếp loại học lực</p>
              <p className="mt-1.5 text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{gpaStats.standing.label}</span>
              </p>
            </div>
          </div>

          {/* Add Course Form */}
          <form
            onSubmit={handleAddGpaCourse}
            className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Tên môn học (VD: Hệ điều hành / Giải tích 2)"
              className="flex-1 min-w-[200px] px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">Tín chỉ:</span>
              <input
                type="number"
                min={1}
                max={12}
                value={courseCredits}
                onChange={(e) => setCourseCredits(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 px-2.5 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">Điểm 10:</span>
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={courseScore10}
                onChange={(e) => setCourseScore10(e.target.value)}
                className="w-20 px-2.5 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>
            <button
              type="submit"
              disabled={!courseName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm môn</span>
            </button>
          </form>

          {/* Courses Table */}
          <div className="overflow-x-auto rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] text-xs text-[#6B655E] dark:text-[#9B958C]">
                  <th className="p-3 text-left font-semibold">Tên môn học</th>
                  <th className="p-3 text-center font-semibold w-28">Tín chỉ</th>
                  <th className="p-3 text-center font-semibold w-28">Điểm hệ 10</th>
                  <th className="p-3 text-center font-semibold w-24">Điểm chữ</th>
                  <th className="p-3 text-center font-semibold w-24">Hệ 4.0</th>
                  <th className="p-3 text-right font-semibold w-16">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                {gpaCourses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#6B655E] dark:text-[#9B958C]">
                      Chưa có môn học nào được tính điểm GPA — nhập tên môn, tín chỉ và điểm ở khung phía trên để bắt đầu theo dõi nhé ✨
                    </td>
                  </tr>
                ) : (
                  gpaCourses.map((course) => {
                    const conv = score10ToGrade(course.score10);
                    return (
                      <tr key={course.id}>
                        <td className="p-3 font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          <input
                            type="text"
                            value={course.name}
                            onChange={(e) =>
                              updateGpaCourses((prev) =>
                                prev.map((c) =>
                                  c.id === course.id ? { ...c, name: e.target.value } : c
                                )
                              )
                            }
                            className="w-full bg-transparent focus:outline-none focus:underline"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={course.credits}
                            onChange={(e) =>
                              updateGpaCourses((prev) =>
                                prev.map((c) =>
                                  c.id === course.id
                                    ? { ...c, credits: Math.max(1, Number(e.target.value) || 1) }
                                    : c
                                )
                              )
                            }
                            className="w-16 px-2 py-1 text-center font-sans tabular-nums text-xs rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step={0.1}
                            value={course.score10}
                            onChange={(e) =>
                              updateGpaCourses((prev) =>
                                prev.map((c) =>
                                  c.id === course.id
                                    ? {
                                        ...c,
                                        score10: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                                      }
                                    : c
                                )
                              )
                            }
                            className="w-20 px-2 py-1 text-center font-sans tabular-nums text-xs rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                          />
                        </td>
                        <td className="p-3 text-center font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                          {conv.letter}
                        </td>
                        <td className="p-3 text-center font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                          {conv.gpa4.toFixed(1)}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              updateGpaCourses((prev) => prev.filter((c) => c.id !== course.id))
                            }
                            className="p-1.5 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                            aria-label={`Xóa môn ${course.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: LONG-TERM GOALS */}
      {subTab === 'goals' && (
        <div className="space-y-6">
          <LearningAnalyticsCard
            sessions={sessions}
            subjects={subjects}
            completedLessonIds={completedLessonIds}
            decks={decks}
            cards={cards}
            quizzes={quizzes}
            mistakes={mistakes}
            userName={displayUser}
            onJumpToMistakes={onJumpToMistakes}
            onJumpToQuiz={onJumpToQuiz}
            onJumpToDeck={onJumpToDeck}
            onJumpToSubject={onJumpToSubject}
          />

          <div className="flex items-center justify-between">
            <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
              Theo dõi tiến độ các cột mốc dài hạn mà {displayUser.toLowerCase()} đang chinh phục ✨
            </p>
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Thêm mục tiêu</span>
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-3">
              <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
                Chưa có mục tiêu dài hạn nào — {displayUser.toLowerCase()} tạo mục tiêu đầu tiên hoặc nhờ {displayCompanion.toLowerCase()} lập lộ trình AI nhé ✨
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm mục tiêu mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoadmapOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI lập lộ trình</span>
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {goals.map((goal) => {
              const doneCount = goal.milestones.filter((m) => m.completed).length;
              const pct = Math.round((doneCount / Math.max(1, goal.milestones.length)) * 100);
              return (
                <div
                  key={goal.id}
                  className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                        {DOMAIN_MAP[goal.domain].label} · Hạn {formatShortDateVi(goal.deadline)} · {goal.dailyMinutes} phút/ngày
                      </p>
                      <h3 className="mt-1 text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {goal.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      className="p-1 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                      aria-label="Xóa mục tiêu"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums mb-1.5">
                      <span>Tiến độ cột mốc</span>
                      <span className="font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                        {doneCount}/{goal.milestones.length} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
                      <div
                        className="h-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                    {goal.milestones.map((ms) => (
                      <li key={ms.id} className="flex items-start gap-2.5 text-sm">
                        <button
                          type="button"
                          onClick={() => onToggleGoalMilestone(goal.id, ms.id)}
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                            ms.completed
                              ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                              : 'border-[#A8A29E] dark:border-[#57534E]'
                          }`}
                        >
                          {ms.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </button>
                        <span
                          className={
                            ms.completed
                              ? 'line-through text-[#8A837A]'
                              : 'text-[#1C1917] dark:text-[#E5E0D8]'
                          }
                        >
                          {ms.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: WEEKLY STUDY SCHEDULE GRID */}
      {subTab === 'schedule' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C]">
            <span>Nhấp vào bất kỳ ô thời gian nào để thêm hoặc chỉnh sửa khung giờ học cố định.</span>
            <span className="font-sans font-medium tabular-nums">
              Tổng dự kiến: {schedule.reduce((s, item) => s + item.minutes, 0)} phút/tuần
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715]">
                  <th className="w-20 p-3 text-left text-xs font-semibold text-[#6B655E] dark:text-[#9B958C]">
                    Buổi
                  </th>
                  {WEEKDAYS.map((day) => (
                    <th
                      key={day}
                      className="p-3 text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] border-l border-[#E6E2DA] dark:border-[#2D2B28]"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2DA] dark:divide-[#2D2B28]">
                {SLOTS.map((slot) => (
                  <tr key={slot.id}>
                    <td className="p-3 text-xs font-medium text-[#6B655E] dark:text-[#9B958C] align-top">
                      {slot.label}
                    </td>
                    {WEEKDAYS.map((_, dayIdx) => {
                      const item = schedule.find(
                        (s) => s.dayIndex === dayIdx && s.slot === slot.id
                      );
                      return (
                        <td
                          key={dayIdx}
                          className="p-2 border-l border-[#E6E2DA] dark:border-[#2D2B28] align-top h-28"
                        >
                          {item ? (
                            <div className="h-full p-2.5 rounded-lg bg-[#F5F3EE] dark:bg-[#22201E] border border-[#E6E2DA] dark:border-[#34322E] flex flex-col justify-between group">
                              <div>
                                <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                  {item.topic}
                                </p>
                                <p className="mt-1 text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                                  {DOMAIN_MAP[item.domain].shortLabel} · {item.minutes}p
                                </p>
                              </div>
                              <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSlot({ dayIndex: dayIdx, slot: slot.id });
                                    setSlotTopic(item.topic);
                                    setSlotDomain(item.domain);
                                    setSlotMinutes(item.minutes);
                                  }}
                                  className="text-[11px] underline text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteScheduleItem(item.id)}
                                  className="text-[11px] text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                                >
                                  Xóa
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSlot({ dayIndex: dayIdx, slot: slot.id });
                                setSlotTopic('');
                                setSlotDomain('it');
                                setSlotMinutes(40);
                              }}
                              className="w-full h-full rounded-lg border border-dashed border-transparent hover:border-[#D8D3C8] dark:hover:border-[#34322E] flex items-center justify-center text-[#A8A29E] opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                              aria-label={`Thêm lịch ${slot.label} ${WEEKDAYS[dayIdx]}`}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Edit Schedule Slot */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSlot}
            className="w-full max-w-sm rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>
                  {WEEKDAYS[editingSlot.dayIndex]} · {SLOTS.find((s) => s.id === editingSlot.slot)?.label}
                </span>
              </h3>
              <button type="button" onClick={() => setEditingSlot(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={slotTopic}
                onChange={(e) => setSlotTopic(e.target.value)}
                placeholder="Nội dung học (VD: Ôn thẻ SM-2 + Đọc sách)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={slotDomain}
                  onChange={(e) => setSlotDomain(e.target.value as DomainId)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={slotMinutes}
                  onChange={(e) => setSlotMinutes(Number(e.target.value) || 30)}
                  className="px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                Lưu lịch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add Goal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateGoal}
            className="w-full max-w-md rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Thêm mục tiêu dài hạn
              </h3>
              <button type="button" onClick={() => setGoalModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Tên mục tiêu (VD: Hoàn thành khóa System Design)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={goalDomain}
                  onChange={(e) => setGoalDomain(e.target.value as DomainId)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.shortLabel}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => setGoalDeadline(e.target.value)}
                  className="px-2.5 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
                <input
                  type="number"
                  min={15}
                  max={360}
                  value={goalDailyMins}
                  onChange={(e) => setGoalDailyMins(Number(e.target.value) || 45)}
                  className="px-2.5 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  title="Phút/ngày"
                />
              </div>
              <textarea
                rows={4}
                value={goalMilestonesRaw}
                onChange={(e) => setGoalMilestonesRaw(e.target.value)}
                placeholder={'Các cột mốc cần đạt (mỗi dòng 1 cột mốc):\nĐọc xong 5 chương nền tảng\nLàm 3 dự án nhỏ kiểm chứng'}
                className="w-full p-3 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                Lưu mục tiêu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: AI Roadmap Generator */}
      {roadmapOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
              <div>
                <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {displayCompanion} thiết kế lộ trình học cùng {displayUser.toLowerCase()} ✨
                </h3>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Nhập mục tiêu, hạn chót và thời lượng mỗi ngày để {displayCompanion.toLowerCase()} chia nhỏ kế hoạch tuần đưa thẳng vào Kanban nhé 💛
                </p>
              </div>
              <button type="button" onClick={() => setRoadmapOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5">
              <form onSubmit={handleGenerateRoadmap} className="space-y-3">
                <div>
                  <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                    Mục tiêu {displayUser.toLowerCase()} muốn chinh phục
                  </label>
                  <input
                    type="text"
                    required
                    value={rmGoal}
                    onChange={(e) => setRmGoal(e.target.value)}
                    placeholder="VD: Nắm vững TypeScript nâng cao & viết REST API với Node.js trong 4 tuần"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Lĩnh vực</label>
                    <select
                      value={rmDomain}
                      onChange={(e) => setRmDomain(e.target.value as DomainId)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                    >
                      {DOMAINS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Hạn chót</label>
                    <input
                      type="date"
                      value={rmDeadline}
                      onChange={(e) => setRmDeadline(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Phút học mỗi ngày</label>
                    <input
                      type="number"
                      min={15}
                      max={360}
                      value={rmDailyMins}
                      onChange={(e) => setRmDailyMins(Number(e.target.value) || 45)}
                      className="w-full px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                    Trình độ hiện tại / lưu ý riêng (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={rmLevel}
                    onChange={(e) => setRmLevel(e.target.value)}
                    placeholder="VD: Đã biết JavaScript cơ bản, chỉ rảnh buổi tối và cuối tuần"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={rmLoading || !rmGoal.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  {rmLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Thiết kế lộ trình với Gemini</span>
                </button>
              </form>

              {rmError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {rmError}
                </div>
              )}

              {rmResult && (
                <div className="space-y-4 pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
                  <div>
                    <h4 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      {rmResult.goalTitle}
                    </h4>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-1 leading-relaxed">
                      {rmResult.summary}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {rmResult.weeks.map((week, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2"
                      >
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {week.weekLabel} — <span className="font-normal text-[#6B655E] dark:text-[#9B958C]">{week.milestone}</span>
                        </p>
                        <ul className="pl-4 list-disc space-y-1 text-xs text-[#292524] dark:text-[#E5E0D8]">
                          {week.tasks.map((t, tIdx) => (
                            <li key={tIdx}>
                              {t.title}{' '}
                              <span className="text-[#8A837A] tabular-nums">({t.estimatedMinutes}p)</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {rmResult && (
              <div className="pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRmResult(null)}
                  className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
                >
                  Tạo lại
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImportRoadmap}
                  className="px-5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  Nhập vào Kế hoạch & Kanban
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Modal: Edit Exam */}
      {editingExam && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedExam}
            className="w-full max-w-lg rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
              <h3 className="text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F5F2EC] flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Chỉnh sửa lịch thi</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="p-1 text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Mã môn học
                </label>
                <input
                  type="text"
                  value={editingExam.courseCode || ''}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, courseCode: e.target.value } : null))
                  }
                  placeholder="VD: CS101"
                  className="w-full px-3 py-2 text-sm font-sans rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Lĩnh vực
                </label>
                <select
                  value={editingExam.domain || 'exam'}
                  onChange={(e) =>
                    setEditingExam((prev) =>
                      prev ? { ...prev, domain: e.target.value as DomainId } : null
                    )
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Tên môn thi
                </label>
                <input
                  type="text"
                  required
                  value={editingExam.title}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, title: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Ngày thi
                </label>
                <input
                  type="date"
                  required
                  value={editingExam.date}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, date: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Giờ thi
                </label>
                <input
                  type="time"
                  value={editingExam.time || ''}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, time: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Phòng thi
                </label>
                <input
                  type="text"
                  value={editingExam.room || ''}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, room: e.target.value } : null))
                  }
                  placeholder="VD: PM-204"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Mục tiêu điểm
                </label>
                <input
                  type="text"
                  value={editingExam.targetScore || ''}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, targetScore: e.target.value } : null))
                  }
                  placeholder="VD: 9.0+ / 10"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  Hình thức thi
                </label>
                <input
                  type="text"
                  value={editingExam.format || ''}
                  onChange={(e) =>
                    setEditingExam((prev) => (prev ? { ...prev, format: e.target.value } : null))
                  }
                  placeholder="VD: Thực hành C++17 & Trắc nghiệm (90p)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F5F2EC]"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between text-xs font-medium text-[#44403C] dark:text-[#D6D3CD] mb-1">
                  <span>Độ sẵn sàng ôn thi</span>
                  <span className="font-sans font-bold tabular-nums text-[#1C1917] dark:text-[#F5F2EC]">
                    {editingExam.readiness ?? 50}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={editingExam.readiness ?? 50}
                  onChange={(e) =>
                    setEditingExam((prev) =>
                      prev ? { ...prev, readiness: Number(e.target.value) } : null
                    )
                  }
                  className="w-full accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#292524] dark:text-[#E7E5E4] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  GraduationCap,
  Layers,
  Loader2,
  Mic,
  Printer,
  RefreshCw,
  Sparkles,
  Sprout,
  Timer,
  X,
} from 'lucide-react';
import {
  ExamCountdown,
  GeminiModelId,
  Note,
  ScholarData,
  getGeminiModelShortLabel,
} from '../types';
import { createId, formatShortDateVi } from '../utils/helpers';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import {
  WeeklyDayBucket,
  buildWeeklyDigestMarkdown,
  buildWeeklyDigestSnapshot,
} from '../utils/weeklyDigestAggregator';
import { WeeklyReportResult, generateWeeklyReportAI } from '../services/aiClient';
import { InlineMathText } from './MarkdownRenderer';
import { playSoftTap, playSuccessChime } from '../utils/audio';
import { subscribeGoalProgressEvents } from '../utils/subjectGoalProgress';

interface WeeklyReviewModalProps {
  open: boolean;
  onClose: () => void;
  data: ScholarData;
  exams: ExamCountdown[];
  completedCurriculumIds?: string[];
  totalCurriculumLessonsCount?: number;
  onSaveNote: (note: Note, openAfter?: boolean) => void;
}

type StoredReport = WeeklyReportResult & {
  usedModel?: string;
  fallbackNotice?: string;
  generatedDate?: string;
};

type ChartMetricMode = 'focus' | 'activity';

const REPORT_CACHE_KEY = 'scholaros_weekly_report_cache_v1';

function loadCachedReport(): StoredReport | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(REPORT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredReport;
    if (parsed && typeof parsed.headline === 'string') return parsed;
    return null;
  } catch {
    return null;
  }
}

export const WeeklyReviewModal: React.FC<WeeklyReviewModalProps> = ({
  open,
  onClose,
  data,
  exams,
  completedCurriculumIds = [],
  totalCurriculumLessonsCount,
  onSaveNote,
}) => {
  const todayStr = getTodayDateStr();
  const anh = data.settings.userName.trim() || 'Anh';
  const em = (data.settings.companionName || 'Em').trim() || 'Em';
  const emLower = em.toLowerCase();

  const [report, setReport] = useState<StoredReport | null>(() => loadCachedReport());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [downloadedNotice, setDownloadedNotice] = useState(false);
  const [chartMode, setChartMode] = useState<ChartMetricMode>('focus');
  const [inspectedDayDate, setInspectedDayDate] = useState<string>(todayStr);

  // ESC to close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onClose]);

  // Cleanup print class on unmount just in case
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('printing-weekly-digest');
      }
    };
  }, []);

  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    if (!open) return;
    return subscribeGoalProgressEvents(() => {
      setSyncVersion((v) => v + 1);
    });
  }, [open]);

  // Aggregate 100% real learning data from the last 7 days
  const snapshot = useMemo(
    () =>
      buildWeeklyDigestSnapshot({
        data,
        exams,
        completedCurriculumIds,
        totalCurriculumLessonsCount,
        todayStr,
      }),
    [data, exams, completedCurriculumIds, totalCurriculumLessonsCount, todayStr, syncVersion]
  );

  // Default inspected day to the most active day (or today)
  useEffect(() => {
    if (!open) return;
    const exists = snapshot.daysT2ToCN.some((d) => d.date === inspectedDayDate);
    if (!exists) {
      const mostActive = [...snapshot.daysT2ToCN].sort(
        (a, b) => b.totalActivityUnits - a.totalActivityUnits || b.focusMinutes - a.focusMinutes
      )[0];
      setInspectedDayDate(
        mostActive && mostActive.totalActivityUnits > 0 ? mostActive.date : todayStr
      );
    }
  }, [open, snapshot.daysT2ToCN, inspectedDayDate, todayStr]);

  const inspectedDay: WeeklyDayBucket = useMemo(() => {
    return (
      snapshot.daysT2ToCN.find((d) => d.date === inspectedDayDate) ||
      snapshot.daysT2ToCN.find((d) => d.isToday) ||
      snapshot.daysT2ToCN[0]
    );
  }, [snapshot.daysT2ToCN, inspectedDayDate]);

  const chartMaxVal = useMemo(() => {
    if (chartMode === 'focus') {
      return Math.max(
        snapshot.dailyTargetMinutes,
        ...snapshot.daysT2ToCN.map((d) => d.focusMinutes),
        30
      );
    }
    return Math.max(3, ...snapshot.daysT2ToCN.map((d) => d.totalActivityUnits));
  }, [chartMode, snapshot.dailyTargetMinutes, snapshot.daysT2ToCN]);

  const handleGenerateReport = async () => {
    playSoftTap();
    setLoading(true);
    setErrorMsg(null);
    setSavedNoteId(null);

    try {
      const res = await generateWeeklyReportAI({
        weeklyMinutes: snapshot.weeklyFocusMinutes,
        dailyTargetMinutes: snapshot.dailyTargetMinutes,
        streak: snapshot.streak,
        activeDaysLast7: snapshot.activeDaysLast7,
        quizAvgScore: snapshot.quizAvgScoreLast7 ?? snapshot.quizAvgScoreAllTime,
        quizAttemptsCount: snapshot.quizAttemptsLast7,
        unresolvedMistakesCount: snapshot.unresolvedMistakesCount,
        totalMistakesCount: snapshot.totalMistakesCount,
        sampleMistakes: snapshot.sampleMistakes,
        dueCardsCount: snapshot.dueCardsCount,
        totalCardsCount: snapshot.totalCardsCount,
        gpa4: snapshot.gpa4,
        gpa10: snapshot.gpa10,
        gpaCredits: snapshot.gpaCredits,
        upcomingExams: snapshot.upcomingExams.map((ex) => ({
          title: ex.title,
          daysLeft: ex.daysLeft,
          targetScore: ex.targetScore,
        })),
        completedTasksCount: snapshot.completedTasksCount,
        pendingTasksCount: snapshot.pendingTasksCount,
        topDomains: snapshot.topDomains,
        milestonesUnlocked: [
          `Cây Tri Thức GĐ ${snapshot.treeStageNumber}/6 (${snapshot.treeStageLabel})`,
          ...(snapshot.cppAcLast7 > 0 ? [`${snapshot.cppAcLast7} bài C++ AC tuần này`] : []),
          ...(snapshot.voiceSessionsLast7 > 0
            ? [`${snapshot.voiceSessionsLast7} buổi Luyện nói`]
            : []),
        ],
        cppAcLast7: snapshot.cppAcLast7,
        cppContestsLast7: snapshot.cppContestsLast7,
        lessonsCompletedLast7: snapshot.lessonsCompletedLast7,
        sm2ReviewedLast7: snapshot.sm2ReviewedLast7,
        voiceSessionsLast7: snapshot.voiceSessionsLast7,
        voiceTurnsLast7: snapshot.voiceTurnsLast7,
        treeStageLabel: snapshot.treeStageLabel,
        treeProgressToNext: snapshot.treeProgressToNext,
        spacedReviewTasksPending: snapshot.spacedReviewTasksPending,
        userName: anh,
        companionName: em,
        model: data.settings.aiModel,
      });

      const stored: StoredReport = {
        ...res,
        generatedDate: todayStr,
      };
      setReport(stored);
      try {
        window.sessionStorage.setItem(REPORT_CACHE_KEY, JSON.stringify(stored));
      } catch {
        // Ignore sessionStorage errors
      }
      playSuccessChime();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể nhờ Gemini 4 viết chiến lược tuần lúc này. Anh thử lại sau vài giây nhé.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    playSoftTap();
    const markdown = buildWeeklyDigestMarkdown({
      snapshot,
      userName: anh,
      companionName: em,
      aiReport: report,
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scholaros-bao-cao-tuan-${todayStr}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadedNotice(true);
    window.setTimeout(() => setDownloadedNotice(false), 3000);
  };

  const handlePrintPdf = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    playSoftTap();
    document.body.classList.add('printing-weekly-digest');
    const cleanup = () => {
      document.body.classList.remove('printing-weekly-digest');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  const handleSaveReportToNote = (openAfter = false) => {
    playSuccessChime();
    const now = new Date().toISOString();
    const markdown = buildWeeklyDigestMarkdown({
      snapshot,
      userName: anh,
      companionName: em,
      aiReport: report,
    });

    const noteId = createId('note');
    const note: Note = {
      id: noteId,
      title:
        report?.reportTitle
          ? `${report.reportTitle} (${formatShortDateVi(todayStr)})`
          : `Báo cáo Tổng kết Tuần (${formatShortDateVi(snapshot.rangeStart)} – ${formatShortDateVi(snapshot.rangeEnd)})`,
      domain: 'exam',
      tags: ['bao-cao-tuan', 'tong-ket', 'ke-hoach'],
      content: markdown,
      pinned: false,
      nextReviewDate: addDaysToDateStr(todayStr, 7),
      reviewIntervalDays: 7,
      createdAt: now,
      updatedAt: now,
    };

    onSaveNote(note, openAfter);
    setSavedNoteId(noteId);
    if (openAfter) {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div
      onClick={() => {
        if (!loading) onClose();
      }}
      className="weekly-digest-print-backdrop fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Báo cáo Tổng kết Tuần Ultra"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="weekly-digest-print-root w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                Báo cáo Tổng kết Tuần Ultra
              </h2>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C] truncate tabular-nums">
                {formatShortDateVi(snapshot.rangeStart)} – {formatShortDateVi(snapshot.rangeEnd)} · 100% dữ liệu học thật 7 ngày gần nhất của {anh}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Đóng báo cáo tuần"
            className="print:hidden p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="weekly-digest-print-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-5">
          {/* 1. 6 Real 7-Day Metrics */}
          <section className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {/* Metric 1: Focus Minutes */}
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Timer className="w-3 h-3 shrink-0" />
                  <span className="truncate">Focus (7n)</span>
                </p>
                <p className="mt-1.5 text-lg font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.weeklyFocusMinutes}
                  <span className="text-[11px] font-sans font-normal text-[#6B655E] dark:text-[#9B958C]">
                    {' '}ph
                  </span>
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums truncate">
                  {snapshot.activeDaysLast7}/7 ngày · chuỗi {snapshot.streak}n
                </p>
              </div>

              {/* Metric 2: C++ AC & Contest */}
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Code2 className="w-3 h-3 shrink-0" />
                  <span className="truncate">C++ AC &amp; Contest</span>
                </p>
                <p className="mt-1.5 text-lg font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.cppAcLast7}
                  <span className="text-[11px] font-sans font-normal text-[#6B655E] dark:text-[#9B958C]">
                    {' '}AC
                  </span>
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums truncate">
                  {snapshot.cppContestsLast7} Contest · tổng {snapshot.cppAcTotal} AC
                </p>
              </div>

              {/* Metric 3: Lessons & Quiz */}
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <GraduationCap className="w-3 h-3 shrink-0" />
                  <span className="truncate">Bài học &amp; Quiz</span>
                </p>
                <p className="mt-1.5 text-lg font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.lessonsCompletedLast7}
                  <span className="text-[11px] font-sans font-normal text-[#6B655E] dark:text-[#9B958C]">
                    {' '}bài
                  </span>
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums truncate">
                  {snapshot.quizAttemptsLast7} Quiz
                  {snapshot.quizAvgScoreLast7 !== null ? ` · TB ${snapshot.quizAvgScoreLast7}%` : ''}
                </p>
              </div>

              {/* Metric 4: SM-2 Flashcards */}
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Layers className="w-3 h-3 shrink-0" />
                  <span className="truncate">Thẻ SM-2</span>
                </p>
                <p className="mt-1.5 text-lg font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.sm2ReviewedLast7}
                  <span className="text-[11px] font-sans font-normal text-[#6B655E] dark:text-[#9B958C]">
                    {' '}ôn
                  </span>
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums truncate">
                  {snapshot.dueCardsCount}/{snapshot.totalCardsCount} đến hạn
                </p>
              </div>

              {/* Metric 5: Voice Practice */}
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Mic className="w-3 h-3 shrink-0" />
                  <span className="truncate">Luyện nói</span>
                </p>
                <p className="mt-1.5 text-lg font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.voiceSessionsLast7}
                  <span className="text-[11px] font-sans font-normal text-[#6B655E] dark:text-[#9B958C]">
                    {' '}buổi
                  </span>
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums truncate">
                  {snapshot.voiceLatestRubricScore10 !== null
                    ? `Rubric ${snapshot.voiceLatestRubricScore10.toFixed(1)}/10`
                    : `${snapshot.voiceTurnsLast7} lượt nói`}
                </p>
              </div>

              {/* Metric 6: Knowledge Tree & Mistake Bank */}
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Sprout className="w-3 h-3 shrink-0" />
                  <span className="truncate">Cây &amp; Sổ lỗi</span>
                </p>
                <p className="mt-1.5 text-lg font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  GĐ {snapshot.treeStageNumber}
                  <span className="text-[11px] font-sans font-normal text-[#6B655E] dark:text-[#9B958C]">
                    /6
                  </span>
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums truncate">
                  {snapshot.unresolvedMistakesCount} lỗi tồn · {snapshot.treeProgressToNext}%
                </p>
              </div>
            </div>
          </section>

          {/* 2. 7-Day Activity Bar Chart (T2 -> CN) + Upcoming Exams & Spaced Schedule */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Interactive T2 -> CN Bar Chart */}
            <div className="lg:col-span-8 p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Biểu đồ hoạt động 7 ngày (T2 → CN)
                  </h3>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                    Mục tiêu Focus {snapshot.dailyTargetMinutes} ph/ngày · Đạt {snapshot.weeklyTargetPct}% tuần ({snapshot.weeklyFocusMinutes}/{snapshot.weeklyTargetMinutes} ph)
                  </p>
                </div>

                {/* Toggle: Focus mins vs Total Activity */}
                <div
                  className="print:hidden inline-flex p-0.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#141312]"
                  role="group"
                  aria-label="Chế độ biểu đồ 7 ngày"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setChartMode('focus');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      chartMode === 'focus'
                        ? 'bg-[#FFFFFF] dark:bg-[#262522] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                        : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    Phút Focus
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setChartMode('activity');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      chartMode === 'activity'
                        ? 'bg-[#FFFFFF] dark:bg-[#262522] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                        : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    Tổng hoạt động
                  </button>
                </div>
              </div>

              {/* 7 Columns T2 -> CN */}
              <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                {snapshot.daysT2ToCN.map((d) => {
                  const val = chartMode === 'focus' ? d.focusMinutes : d.totalActivityUnits;
                  const heightPct =
                    val === 0 ? 8 : Math.max(18, Math.round((val / chartMaxVal) * 100));
                  const hitTarget =
                    chartMode === 'focus'
                      ? d.focusMinutes >= snapshot.dailyTargetMinutes
                      : d.totalActivityUnits >= 3;
                  const isSelected = inspectedDay?.date === d.date;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onMouseEnter={() => setInspectedDayDate(d.date)}
                      onFocus={() => setInspectedDayDate(d.date)}
                      onClick={() => {
                        playSoftTap();
                        setInspectedDayDate(d.date);
                      }}
                      className={`group flex flex-col items-center gap-1 h-full justify-end rounded-lg px-1 py-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F5F3EE] dark:bg-[#24221F]'
                          : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1E1D1A]'
                      }`}
                      title={`${d.weekdayLabel} (${d.shortDate}): ${d.focusMinutes} ph Focus · ${d.cppAcCount} C++ AC · ${d.lessonsCompletedCount} bài · ${d.quizAttemptsCount} Quiz · ${d.sm2ReviewedCount} SM-2 · ${d.voiceTurnsCount} lượt nói`}
                    >
                      <span className="text-[10px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                        {val > 0 ? (chartMode === 'focus' ? `${val}p` : val) : '·'}
                      </span>
                      <div className="w-full max-w-[30px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            val === 0
                              ? 'bg-[#EFECE6] dark:bg-[#2A2825]'
                              : hitTarget
                                ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                                : 'bg-[#8A837A] dark:bg-[#78726B]'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          d.isToday
                            ? 'text-[#1C1917] dark:text-[#F2EFE9] font-bold underline decoration-[#B45309] underline-offset-2'
                            : 'text-[#6B655E] dark:text-[#9B958C]'
                        }`}
                      >
                        {d.weekdayLabel}
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-[#8A837A]">
                        {d.shortDate}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Per-day Detailed Tooltip / Inspector Bar */}
              {inspectedDay && (
                <div className="pt-2.5 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
                    {inspectedDay.weekdayLabel} ({inspectedDay.shortDate})
                    {inspectedDay.isToday ? ' · Hôm nay' : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#57534E] dark:text-[#C7C2BA] font-mono tabular-nums">
                    <span>Focus {inspectedDay.focusMinutes}p</span>
                    <span>·</span>
                    <span>C++ {inspectedDay.cppAcCount} AC</span>
                    {inspectedDay.cppContestsCount > 0 && (
                      <>
                        <span>·</span>
                        <span>{inspectedDay.cppContestsCount} Contest</span>
                      </>
                    )}
                    <span>·</span>
                    <span>{inspectedDay.lessonsCompletedCount} bài</span>
                    <span>·</span>
                    <span>{inspectedDay.quizAttemptsCount} Quiz</span>
                    <span>·</span>
                    <span>{inspectedDay.sm2ReviewedCount} SM-2</span>
                    <span>·</span>
                    <span>{inspectedDay.voiceTurnsCount} nói</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Card: Upcoming Exams, Knowledge Tree Stage & Spaced Review Status */}
            <div className="lg:col-span-4 p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Kỳ thi &amp; Nhịp ôn 1-3-7-14</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                    {snapshot.gpa4 !== null ? `GPA ${snapshot.gpa4.toFixed(2)}` : `${snapshot.upcomingExams.length} lịch thi`}
                  </span>
                </div>

                {snapshot.upcomingExams.length === 0 ? (
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] py-1 leading-relaxed">
                    Chưa có lịch thi gần. Anh có thể thêm mốc thi ở mục Kế hoạch → Đếm ngược kỳ thi.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {snapshot.upcomingExams.slice(0, 3).map((ex) => (
                      <li
                        key={ex.id}
                        className="flex items-center justify-between gap-2 text-xs py-1 border-b last:border-b-0 border-[#F0EDE7] dark:border-[#262422]"
                      >
                        <span className="truncate text-[#1C1917] dark:text-[#F2EFE9]">
                          {ex.title}
                        </span>
                        <span
                          className={`font-mono tabular-nums text-[11px] shrink-0 ${
                            ex.daysLeft <= 7
                              ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          {ex.daysLeft === 0 ? 'Hôm nay' : `Còn ${ex.daysLeft}n`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Compact Tree & Spaced Review Footer */}
              <div className="pt-2.5 border-t border-[#EFECE6] dark:border-[#262422] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B655E] dark:text-[#9B958C]">Cây Tri Thức</span>
                  <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
                    {snapshot.treeStageLabel} ({snapshot.treeProgressToNext}%)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B655E] dark:text-[#9B958C]">Ôn ngắt quãng chờ</span>
                  <span className="font-mono tabular-nums font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {snapshot.spacedReviewTasksPending} mốc
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B655E] dark:text-[#9B958C]">Đầu việc Kế hoạch</span>
                  <span className="font-mono tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                    {snapshot.completedTasksCount} xong · {snapshot.pendingTasksCount} đang làm
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Real Highlights & Priority Weaknesses (Always visible without waiting for AI) */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2">
              <h3 className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Điểm sáng 7 ngày thật</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                {snapshot.autoHighlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#15803D] dark:text-[#4ADE80] mt-0.5 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2">
              <h3 className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Điểm yếu cần ưu tiên tuần tới</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                {snapshot.autoWeaknesses.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#B45309] dark:text-[#FBBF24] mt-0.5 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 4. Optional Gemini 4 Next-Week Strategy Section */}
          <section className="p-4 sm:p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Chiến lược tuần tới từ {em} (Gemini 4)
                </h3>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                  Tùy chọn · Đọc trọn bộ 6 chỉ số 7 ngày thật và đề xuất 3 bước hành động tuần mới ({getGeminiModelShortLabel(data.settings.aiModel as GeminiModelId)})
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGenerateReport()}
                className="print:hidden inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Gemini 4 đang lập chiến lược...</span>
                  </>
                ) : report ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Viết lại chiến lược tuần tới</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Nhờ Gemini 4 viết chiến lược tuần tới</span>
                  </>
                )}
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {!report && !loading && (
              <p className="print:hidden p-3.5 rounded-lg border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                Anh có thể xuất báo cáo (.md) hoặc in PDF ngay với 100% số liệu thật phía trên, hoặc bấm{' '}
                <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                  Nhờ Gemini 4 viết chiến lược tuần tới
                </strong>{' '}
                để {emLower} phân tích sâu và chốt 3 ưu tiên sát lịch thi nhất.
              </p>
            )}

            {report && (
              <div className="space-y-4 pt-1">
                {report.fallbackNotice && (
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] px-3 py-1.5 rounded-lg bg-[#F5F3EE] dark:bg-[#181715]">
                    {report.fallbackNotice}
                  </p>
                )}

                <div className="p-4 rounded-xl bg-[#F5F3EE] dark:bg-[#181715] border border-[#E6E2DA] dark:border-[#2D2B28]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <h4 className="font-editorial text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {report.reportTitle}
                    </h4>
                    {report.usedModel && (
                      <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                        {getGeminiModelShortLabel(report.usedModel as GeminiModelId)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#44403C] dark:text-[#D6D1C8] leading-relaxed">
                    <InlineMathText text={report.headline} />
                  </p>
                </div>

                {/* 3 Next-Week Priorities */}
                <div className="space-y-2">
                  <h5 className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    3 ưu tiên chiến lược tuần tới
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {report.nextWeekPriorities.map((prio, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-mono font-semibold inline-flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                            <InlineMathText text={prio.title} />
                          </p>
                        </div>
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                          <InlineMathText text={prio.reason} />
                        </p>
                        <p className="text-xs font-medium text-[#1C1917] dark:text-[#E7E3DC] pt-1.5 border-t border-[#EAE6DE] dark:border-[#262422] leading-relaxed">
                          → <InlineMathText text={prio.action} />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Warm Closing */}
                <p className="text-xs italic text-[#6B655E] dark:text-[#9B958C] pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                  “{report.warmClosing}”
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Footer with Export (.md), Print / PDF, and Save to Notes */}
        <div className="print:hidden px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            {savedNoteId ? (
              <span className="text-[#15803D] dark:text-[#4ADE80] font-medium inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Đã lưu Báo cáo Tuần vào Sổ tay</span>
              </span>
            ) : downloadedNotice ? (
              <span className="text-[#15803D] dark:text-[#4ADE80] font-medium inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Đã tải tệp báo cáo Markdown (.md)</span>
              </span>
            ) : (
              <span>100% số liệu thật tổng hợp trực tiếp từ dữ liệu học tập cục bộ</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải báo cáo (.md)</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In / Lưu PDF</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveReportToNote(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Lưu vào Sổ tay</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

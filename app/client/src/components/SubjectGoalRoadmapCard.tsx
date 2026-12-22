import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Code2,
  FileUp,
  Target,
} from 'lucide-react';
import {
  SubjectGoalSnapshot,
  SubjectNextStep,
} from '../utils/subjectGoalProgress';

export interface SubjectGoalRoadmapCardProps {
  snapshot: SubjectGoalSnapshot;
  userName?: string;
  onJumpToNextStep: (step: SubjectNextStep) => void;
  onOpenStudyPackImporter?: () => void;
  onOpenCppArena?: () => void;
  onOpenMathStudio?: () => void;
  onOpenDiscreteStudio?: () => void;
}

export const SubjectGoalRoadmapCard: React.FC<SubjectGoalRoadmapCardProps> = ({
  snapshot,
  userName = 'Anh',
  onJumpToNextStep,
  onOpenStudyPackImporter,
  onOpenCppArena,
  onOpenMathStudio,
  onOpenDiscreteStudio,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const anhLower = userName.trim().toLowerCase() || 'anh';

  // Clean empty state for MATH101 / MATH201 or any subject awaiting imported syllabus
  if (snapshot.isAwaitingCurriculum) {
    return (
      <section
        aria-label={`Lộ trình mục tiêu ${snapshot.subjectCode}`}
        className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Mục tiêu cuối cùng · {snapshot.subjectCode} · Chờ cập nhật
              </span>
            </p>
            <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
              {snapshot.goalTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#9B958C] leading-relaxed max-w-2xl">
              {snapshot.isMathSubject
                ? `Sẵn sàng cho giáo trình Toán của ${anhLower} — bấm 📄 Nhập PDF / Đề cương AI để kích hoạt thanh tiến độ chinh phục mục tiêu và gợi ý bước học tiếp theo theo đúng các chương vừa nạp.`
                : `Chưa có bài học nào trong môn ${snapshot.subjectCode} — bấm 📄 Nhập PDF / Đề cương AI để tự động kích hoạt thanh tiến độ chinh phục mục tiêu.`}
            </p>
          </div>

          {onOpenStudyPackImporter && (
            <button
              type="button"
              onClick={onOpenStudyPackImporter}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>📄 Nhập PDF / Đề cương AI</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const barAccentClass = snapshot.isToeic
    ? 'bg-emerald-600 dark:bg-emerald-400'
    : snapshot.isCpp
      ? 'bg-indigo-600 dark:bg-indigo-400'
      : 'bg-[#1C1917] dark:bg-[#F2EFE9]';

  const stageGridCols =
    snapshot.stages.length <= 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : snapshot.stages.length === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5';

  return (
    <section
      aria-label={`Thanh tiến độ chinh phục mục tiêu ${snapshot.subjectCode}`}
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-5"
    >
      {/* 1. Top Row: Final Goal + Current Real Milestone + Collapse Control */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Mục tiêu cuối cùng</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-sans tabular-nums font-medium">{snapshot.subjectCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans tabular-nums">
              {snapshot.completedStagesCount}/{snapshot.stages.length} chặng đã chinh phục
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
            {snapshot.goalTitle}
          </h2>

          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            {snapshot.isToeic ? (
              <>
                Mốc ước tính hiện tại theo tiến độ thật:{' '}
                <strong className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.toeicScoreLabel}
                </strong>
                {' · '}
                <span>
                  {snapshot.completedLessonsCount}/{snapshot.totalLessonsCount} bài giáo trình
                </span>
              </>
            ) : snapshot.isCpp ? (
              <>
                Gộp 100% tiến độ thật:{' '}
                <strong className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.completedLessonsCount}/{snapshot.totalLessonsCount} bài giáo trình (50%)
                </strong>
                {' · '}
                <strong className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.cppSolvedCount}/{snapshot.cppTotalCount} bài C++ AC (50%)
                </strong>
              </>
            ) : (
              <>
                Mốc hiện tại:{' '}
                <strong className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {snapshot.currentStatusLabel}
                </strong>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
          <div className="flex items-baseline gap-2">
            {snapshot.isToeic && snapshot.toeicScore !== null && (
              <span className="text-sm sm:text-base font-sans font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {snapshot.toeicScore >= 800 ? '800+' : snapshot.toeicScore}đ
              </span>
            )}
            <span className="text-2xl sm:text-3xl font-sans font-semibold tabular-nums tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
              {snapshot.overallPercent}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{collapsed ? 'Mở lộ trình chặng' : 'Thu gọn'}</span>
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* 2. Continuous Milestone Progress Track with Tick Dividers */}
      <div className="space-y-2">
        <div className="relative h-2.5 w-full rounded-full bg-[#EFECE6] dark:bg-[#262422] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${barAccentClass}`}
            style={{ width: `${snapshot.overallPercent}%` }}
          />
          {/* Subtle vertical milestone tick separators */}
          {snapshot.stages.length > 1 &&
            snapshot.stages.slice(0, -1).map((stage, idx) => {
              const leftPct = ((idx + 1) / snapshot.stages.length) * 100;
              return (
                <span
                  key={`tick-${stage.id}`}
                  aria-hidden="true"
                  style={{ left: `${leftPct}%` }}
                  className="absolute top-0 bottom-0 w-px bg-[#FFFFFF]/80 dark:bg-[#1C1B19]/80 pointer-events-none"
                />
              );
            })}
        </div>

        {/* Scale markers (e.g. Mất gốc (0) -> 450 -> 650 -> 750 -> 800+ TOEIC) */}
        {snapshot.markers.length > 0 && (
          <div className="flex items-center justify-between gap-2 text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
            {snapshot.markers.map((marker, idx) => {
              const thresholdPct =
                snapshot.markers.length > 1
                  ? Math.round((idx / (snapshot.markers.length - 1)) * 100)
                  : 0;
              const reached = idx === 0 ? snapshot.overallPercent > 0 : snapshot.overallPercent >= thresholdPct;
              return (
                <span
                  key={`${marker}-${idx}`}
                  className={`truncate ${
                    reached
                      ? 'font-semibold text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'text-[#8A837A] dark:text-[#7E7870]'
                  }`}
                >
                  {marker}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {!collapsed && (
        <>
          {/* 3. Stage Milestones Strip (Hairline grid — single elevation, zero nested pill clutter) */}
          <div
            className={`grid ${stageGridCols} gap-3 pt-4 border-t border-[#EFECE6] dark:border-[#262422]`}
          >
            {snapshot.stages.map((stage) => {
              const isDone = stage.status === 'completed';
              const isActive = stage.status === 'in_progress';
              const statusTextClass = isDone
                ? 'text-emerald-700 dark:text-emerald-400'
                : isActive
                  ? 'text-indigo-700 dark:text-indigo-400'
                  : 'text-[#8A837A] dark:text-[#7E7870]';

              const barCls = isDone
                ? 'bg-emerald-600 dark:bg-emerald-400'
                : isActive
                  ? 'bg-indigo-600 dark:bg-indigo-400'
                  : 'bg-[#D8D3C8] dark:bg-[#34322E]';

              return (
                <div
                  key={stage.id}
                  className="py-2.5 px-3 rounded-xl bg-[#FAF9F6] dark:bg-[#141312] space-y-2 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium truncate ${statusTextClass}`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : isActive ? (
                        <span className="w-2.5 h-2.5 rounded-full border-2 border-indigo-600 dark:border-indigo-400 bg-indigo-600/20 shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">
                        {isDone
                          ? 'Đã chinh phục'
                          : isActive
                            ? `Đang học ${stage.lessonsDone}/${stage.lessonsTotal} bài`
                            : 'Sắp tới'}
                      </span>
                    </span>
                    <span className="text-[11px] font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                      {stage.percent}%
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                    Chặng {stage.order} · {stage.label}
                  </p>

                  <div className="h-1 w-full rounded-full bg-[#E8E4DC] dark:bg-[#262422] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barCls}`}
                      style={{ width: `${stage.percent}%` }}
                    />
                  </div>

                  <p className="text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C] truncate">
                    {typeof stage.cppTotal === 'number'
                      ? `${stage.lessonsDone}/${stage.lessonsTotal} bài · ${stage.cppSolved ?? 0}/${stage.cppTotal} AC`
                      : `${stage.lessonsDone}/${stage.lessonsTotal} bài hoàn thành`}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 4. Next Step Action Callout (Single Primary CTA) */}
          <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422]">
            {snapshot.nextStep ? (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                    <span>🎯 Bước tiếp theo cần học ngay</span>
                    <span aria-hidden="true" className="text-[#8A837A]">
                      ·
                    </span>
                    <span className="font-normal text-[#6B655E] dark:text-[#9B958C] truncate">
                      {snapshot.nextStep.stageLabel}
                    </span>
                  </p>
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                    {snapshot.nextStep.title}
                  </p>
                  {snapshot.nextStep.missingParts.length > 0 && (
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Cần hoàn thành:{' '}
                      <span className="font-medium text-[#1C1917] dark:text-[#E5E2D9]">
                        {snapshot.nextStep.missingParts.map((p) => p.label).join(' · ')}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {snapshot.isCpp && snapshot.nextStep.kind !== 'cpp_arena' && onOpenCppArena && (
                    <button
                      type="button"
                      onClick={onOpenCppArena}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F2EFE9] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>Luyện C++ AC ({snapshot.cppSolvedCount}/{snapshot.cppTotalCount})</span>
                    </button>
                  )}
                  {onOpenMathStudio && (
                    <button
                      type="button"
                      onClick={onOpenMathStudio}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-amber-400/80 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/30 text-xs font-semibold text-amber-950 dark:text-amber-100 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>📐 Mở Math Lab 2D & Đề K26-001</span>
                    </button>
                  )}
                  {onOpenDiscreteStudio && (
                    <button
                      type="button"
                      onClick={onOpenDiscreteStudio}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-violet-400/80 dark:border-violet-700/70 bg-violet-50/70 dark:bg-violet-950/30 text-xs font-semibold text-violet-950 dark:text-violet-100 hover:bg-violet-100/80 dark:hover:bg-violet-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>🕸️ Mở Logic, Đếm & Graph Lab</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onJumpToNextStep(snapshot.nextStep!)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{snapshot.nextStep.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>
                    Chúc mừng {anhLower}! Đã chinh phục trọn vẹn mục tiêu cuối cùng của môn {snapshot.subjectCode}.
                  </span>
                </div>
                {snapshot.isCpp && onOpenCppArena && (
                  <button
                    type="button"
                    onClick={onOpenCppArena}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#FAF9F6] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Thử thách thêm bài AI C++</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};

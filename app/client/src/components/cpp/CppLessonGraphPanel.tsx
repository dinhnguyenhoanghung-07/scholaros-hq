import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  CPP_LESSON_GRAPH,
  CPP_SCHOLAR_RANK_DATASET,
  CPP_SCHOLAR_RANK_MILESTONES,
} from '../../data/cppLessonGraphData';

export interface CppLessonGraphNodeItem {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  chapterId: string;
  chapterTitle: string;
  completed: boolean;
}

export interface CppLessonGraphPanelProps {
  lessons: CppLessonGraphNodeItem[];
  activeLessonId: string | null;
  onJumpToLesson: (lessonId: string) => void;
  onClose?: () => void;
}

export const CppLessonGraphPanel: React.FC<CppLessonGraphPanelProps> = ({
  lessons,
  activeLessonId,
  onJumpToLesson,
  onClose,
}) => {
  const activeMeta = activeLessonId ? CPP_LESSON_GRAPH[activeLessonId] : undefined;
  const nextRecommendedId = activeMeta?.unlocks[0]?.id ?? null;

  const [openStages, setOpenStages] = useState<Record<string, boolean>>(() => {
    const initialStage = activeMeta?.spineStep.stage ?? 'ch0';
    return { [initialStage]: true };
  });

  const stageGroups = useMemo(() => {
    return CPP_SCHOLAR_RANK_MILESTONES.map((milestone) => {
      const stageLessons = lessons.filter(
        (lesson) => CPP_LESSON_GRAPH[lesson.id]?.spineStep.stage === milestone.stage
      );
      const doneCount = stageLessons.filter((l) => l.completed).length;
      return { milestone, lessons: stageLessons, doneCount };
    }).filter((group) => group.lessons.length > 0);
  }, [lessons]);

  const totalDone = useMemo(
    () => stageGroups.reduce((acc, g) => acc + g.doneCount, 0),
    [stageGroups]
  );
  const totalCount = useMemo(
    () => stageGroups.reduce((acc, g) => acc + g.lessons.length, 0),
    [stageGroups]
  );

  const toggleStage = (stage: string) => {
    setOpenStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  };

  const expandAll = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const g of stageGroups) next[g.milestone.stage] = open;
    setOpenStages(next);
  };

  return (
    <section
      aria-label="Bản đồ liên kết 22 bài C++"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6]/70 dark:bg-[#161513] space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
              <GitBranch className="w-3.5 h-3.5 shrink-0" />
              <span>Mạch dự án xương sống · ScholarRank</span>
            </div>
            <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Bản đồ liên kết 22 bài C++17 (Chặng 0 → Chặng 6)
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed max-w-2xl">
              Toàn bộ 22 bài cùng nuôi lớn một bài toán duy nhất: <strong>ScholarRank</strong> —
              từ phép tính điểm CLI đầu tiên đến bảng xếp hạng 3 tiêu chí, ghép cặp Hash Table và chọn nhóm DP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {totalDone}/{totalCount} bài xong
            </span>
            <button
              type="button"
              onClick={() => expandAll(true)}
              className="px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer"
            >
              Mở hết
            </button>
            <button
              type="button"
              onClick={() => expandAll(false)}
              className="px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer"
            >
              Thu gọn
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-semibold hover:opacity-90 cursor-pointer"
              >
                ← Quay lại bài học
              </button>
            )}
          </div>
        </div>

        {/* Shared Sample Dataset */}
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="shrink-0 space-y-0.5 sm:max-w-[230px]">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              Bộ dữ liệu chuẩn đi hết 7 chặng
            </p>
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-snug">
              Tên · Toán · C++ · Anh (tổng lớp = 930; hạng 1: An, 2: Chi, 3: Binh, 4: Dung).
            </p>
          </div>
          <pre className="m-0 px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] font-mono text-[11px] leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] overflow-x-auto flex-1">
            {CPP_SCHOLAR_RANK_DATASET}
          </pre>
        </div>
      </div>

      {/* 7-Stage Vertical Connected Map */}
      <div className="p-4 sm:p-6 space-y-3">
        {stageGroups.map((group, idx) => {
          const isOpen = Boolean(openStages[group.milestone.stage]);
          const hasActive = group.lessons.some((l) => l.id === activeLessonId);
          const stageDone = group.doneCount === group.lessons.length;

          return (
            <div key={group.milestone.stage} className="relative">
              {/* Vertical spine connector between stages */}
              {idx < stageGroups.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute left-[18px] top-[44px] bottom-[-12px] w-[2px] bg-[#E6E2DA] dark:bg-[#2D2B28]"
                />
              )}

              <div
                className={`relative rounded-xl border transition-colors ${
                  hasActive
                    ? 'border-indigo-400/70 dark:border-indigo-700/70 bg-indigo-50/25 dark:bg-indigo-950/15'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/50 dark:bg-[#181715]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleStage(group.milestone.stage)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold tabular-nums ${
                        stageDone
                          ? 'bg-emerald-600 text-white'
                          : hasActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-[#E6E2DA] dark:bg-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9]'
                      }`}
                    >
                      {stageDone ? '✓' : idx}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-[13px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{group.milestone.label}</span>
                        <span className="text-[11px] font-normal text-[#6B655E] dark:text-[#9B958C]">
                          · {group.milestone.skill}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-snug mt-0.5">
                        {group.milestone.output}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                      {group.doneCount}/{group.lessons.length}
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 text-[#6B655E] dark:text-[#9B958C] transition-transform duration-200 ${
                        isOpen ? 'rotate-90' : ''
                      }`}
                    />
                  </div>
                </button>

                <div
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="overflow-hidden">
                    <ol className="px-3.5 pb-3.5 pt-1 space-y-2 border-t border-[#EFECE6] dark:border-[#262422] ml-2 sm:ml-6 border-l-2 border-l-[#E6E2DA] dark:border-l-[#2D2B28]">
                      {group.lessons.map((lesson) => {
                        const meta = CPP_LESSON_GRAPH[lesson.id];
                        const isActive = lesson.id === activeLessonId;
                        const isNext = lesson.id === nextRecommendedId;
                        const isPrereqOfActive = Boolean(
                          activeMeta?.prerequisites.some((e) => e.id === lesson.id)
                        );
                        const isRelatedOfActive = Boolean(
                          activeMeta?.relatedIds.includes(lesson.id)
                        );

                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              tabIndex={isOpen ? 0 : -1}
                              aria-current={isActive ? 'step' : undefined}
                              onClick={() => onJumpToLesson(lesson.id)}
                              className={`w-full min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                                isActive
                                  ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40'
                                  : isNext
                                    ? 'border-amber-400 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/25 hover:bg-amber-100/70 dark:hover:bg-amber-950/40'
                                    : isPrereqOfActive
                                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100/60'
                                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:bg-[#FAF9F6] dark:hover:bg-[#24221F]'
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#EFECE6] dark:bg-[#2A2825] text-[10px] font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                                  {lesson.order}
                                </span>
                                <span className="text-xs sm:text-[13px] font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                  {meta?.spineStep.title ?? lesson.shortTitle}
                                </span>
                                {lesson.completed && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-semibold">
                                    Đã xong
                                  </span>
                                )}
                                {isActive && (
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-semibold">
                                    Đang học
                                  </span>
                                )}
                                {isNext && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900/70 text-amber-950 dark:text-amber-200 text-[10px] font-semibold">
                                    Nối tiếp <ArrowRight className="w-2.5 h-2.5" />
                                  </span>
                                )}
                                {isPrereqOfActive && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200 text-[10px] font-semibold">
                                    Nền của bài đang học
                                  </span>
                                )}
                                {isRelatedOfActive && (
                                  <span className="px-1.5 py-0.5 rounded bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-200 text-[10px] font-medium">
                                    Ôn chéo
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-snug">
                                {meta?.spineStep.evolution ?? lesson.shortTitle}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-stone-500 dark:text-stone-400">
                                <span className="inline-flex items-center gap-1">
                                  <Layers className="w-3 h-3" />
                                  {lesson.shortTitle}
                                </span>
                                {meta && (
                                  <>
                                    <span>·</span>
                                    <span>
                                      {meta.bridgeProblemIds.length} bài Cầu nối · {meta.arenaProblemIds.length} bài Arena
                                    </span>
                                  </>
                                )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

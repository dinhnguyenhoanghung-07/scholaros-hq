import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Play, Route } from 'lucide-react';
import {
  DailyStudyPlan,
  DailyStudyPlanStep,
  DailyPlanStepId,
  loadDailyPlanDoneIds,
  saveDailyPlanDoneIds,
} from '../utils/dailyStudyPlan';
import { playSoftTap, playSuccessChime } from '../utils/audio';

interface DailyStudyPlanCardProps {
  plan: DailyStudyPlan;
  onExecuteStep: (step: DailyStudyPlanStep) => void;
}

export const DailyStudyPlanCard: React.FC<DailyStudyPlanCardProps> = ({
  plan,
  onExecuteStep,
}) => {
  const [doneIds, setDoneIds] = useState<DailyPlanStepId[]>(() =>
    loadDailyPlanDoneIds(plan.dateStr)
  );

  useEffect(() => {
    setDoneIds(loadDailyPlanDoneIds(plan.dateStr));
  }, [plan.dateStr]);

  const toggleStepDone = (id: DailyPlanStepId) => {
    const has = doneIds.includes(id);
    const next = has ? doneIds.filter((x) => x !== id) : [...doneIds, id];
    setDoneIds(next);
    saveDailyPlanDoneIds(plan.dateStr, next);
    if (!has && next.length === plan.steps.length) {
      playSuccessChime();
    } else {
      playSoftTap();
    }
  };

  const completedCount = plan.steps.filter((s) => doneIds.includes(s.id)).length;
  const pct = Math.round((completedCount / plan.steps.length) * 100);
  const nextPendingStep = plan.steps.find((s) => !doneIds.includes(s.id)) ?? plan.steps[0];

  return (
    <section
      aria-label="Lộ trình học 30 phút hôm nay"
      className="rounded-2xl border border-[#E2DDD4] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-3.5 shadow-[0_2px_10px_rgba(28,25,23,0.03)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              <Route className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Lộ trình {plan.totalMinutes} phút hôm nay</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F3F1EC] dark:bg-[#262421] text-[11px] font-medium tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
              {completedCount}/{plan.steps.length} chặng
            </span>
            {plan.priorityExamLabel && (
              <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium truncate">
                Ưu tiên: {plan.priorityExamLabel}
              </span>
            )}
          </div>
          <div className="h-1.5 w-full sm:max-w-xs rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playSoftTap();
            onExecuteStep(nextPendingStep);
          }}
          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 shrink-0" />
          <span>
            {completedCount === plan.steps.length
              ? 'Ôn lại chặng 1'
              : `Bắt đầu chặng ${nextPendingStep.order} (${nextPendingStep.minutes}p)`}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {plan.steps.map((step) => {
          const isDone = doneIds.includes(step.id);
          const isNext = !isDone && nextPendingStep.id === step.id;
          return (
            <div
              key={step.id}
              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors min-w-0 ${
                isDone
                  ? 'border-[#CBE0D1] dark:border-[#284E3C] bg-[#F2F8F4] dark:bg-[#16261E]'
                  : isNext
                    ? 'border-[#D8D3C8] dark:border-[#3E3A34] bg-[#FAF9F6] dark:bg-[#22201E]'
                    : 'border-[#EFECE6] dark:border-[#282624] bg-[#FAF9F6]/60 dark:bg-[#181715]'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStepDone(step.id)}
                    aria-pressed={isDone}
                    aria-label={isDone ? `Bỏ đánh dấu xong: ${step.title}` : `Đánh dấu xong: ${step.title}`}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isDone
                          ? 'bg-[#2F6B48] border-[#2F6B48] text-white dark:bg-[#4E9D72] dark:border-[#4E9D72]'
                          : 'border-stone-400 dark:border-stone-500 bg-transparent'
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3" />}
                    </span>
                    <span className="tabular-nums">
                      Chặng {step.order} · {step.minutes}p
                    </span>
                  </button>
                  {step.badgeText && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EFECE6] dark:bg-[#2A2825] text-[10.5px] font-medium text-stone-600 dark:text-stone-300 whitespace-nowrap truncate max-w-[115px]">
                      {step.badgeText}
                    </span>
                  )}
                </div>

                <p
                  className={`text-[13px] font-medium leading-snug line-clamp-2 ${
                    isDone
                      ? 'text-[#2F6B48] dark:text-[#9FD7B6] line-through decoration-[#2F6B48]/50'
                      : 'text-[#1C1917] dark:text-[#F2EFE9]'
                  }`}
                >
                  {step.title}
                </p>
                <p className="text-[11.5px] text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-2">
                  {step.detail}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  onExecuteStep(step);
                }}
                className="self-start inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>{step.ctaLabel}</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

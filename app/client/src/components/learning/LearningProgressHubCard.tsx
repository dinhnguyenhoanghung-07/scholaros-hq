import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DailyQuestMode,
  LastActiveLessonPointer,
  MistakeRecordV3,
  ProgressV3State,
  PROGRESS_V3_UPDATED_EVENT,
  QUEST_MODE_CONFIG,
  isRecoveryModeNeeded,
  loadProgressV3State,
  recordStudyEvidence,
  removeStudyEvidence,
  saveProgressV3State,
} from '../../utils/progressV3Storage';
import { AskTrapButton } from './AskTrapButton';
import { getVietnamDateKey } from '../../utils/vietnamDate';
import { playSoftTap, playSuccessChime } from '../../utils/audio';

const RESUME_HUB_COLLAPSED_KEY = 'scholaros_learn_resume_hub_collapsed_v1';

function loadResumeHubCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(RESUME_HUB_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveResumeHubCollapsed(collapsed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RESUME_HUB_COLLAPSED_KEY, String(collapsed));
  } catch {
    // ignore storage errors
  }
}

export interface LearningProgressHubCardProps {
  completionPercent: number;
  masteryPercent: number;
  subjectLabel?: string;
  onAskMistake: (mistake: MistakeRecordV3) => void;
  onResumeLesson?: (pointer: LastActiveLessonPointer) => void;
  onPushMistakesToSm2?: (mistakes: MistakeRecordV3[]) => void;
  compact?: boolean;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export const LearningProgressHubCard: React.FC<LearningProgressHubCardProps> = ({
  completionPercent,
  masteryPercent,
  subjectLabel,
  onAskMistake,
  onResumeLesson,
  onPushMistakesToSm2,
  compact = false,
  collapsed,
  onToggleCollapsed,
}) => {
  const [bankOpen, setBankOpen] = useState(false);
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() =>
    loadResumeHubCollapsed()
  );
  const isCollapsed = collapsed ?? internalCollapsed;
  const handleToggleCollapse = () => {
    playSoftTap();
    if (onToggleCollapsed) {
      onToggleCollapsed();
    } else {
      setInternalCollapsed((prev) => {
        const next = !prev;
        saveResumeHubCollapsed(next);
        return next;
      });
    }
  };
  const [v3, setV3] = useState<ProgressV3State>(() => loadProgressV3State());

  useEffect(() => {
    const sync = () => setV3(loadProgressV3State());
    window.addEventListener(PROGRESS_V3_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PROGRESS_V3_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const todayKey = getVietnamDateKey();
  const modeCfg = QUEST_MODE_CONFIG[v3.quest.mode];
  const completedCount = modeCfg.tasks.filter((t) =>
    v3.quest.completedTaskIds.includes(t.id)
  ).length;
  // The first task already records today. Keep the recovery session visible until both are done.
  const recoveryDay = isRecoveryModeNeeded({
    ...v3.streak,
    activeDateKeys: v3.streak.activeDateKeys.filter((day) => day !== todayKey),
  }, todayKey);
  const recovered = recoveryDay && v3.quest.mode === 'busy_5' && completedCount === modeCfg.tasks.length;
  const recoveryNeeded = recoveryDay && !recovered && (
    v3.quest.mode === 'busy_5' || !v3.streak.activeDateKeys.includes(todayKey)
  );
  const unsyncedMistakes = v3.mistakeBank.filter((m) => !m.syncedToSm2CardId);

  const handleChangeQuestMode = (mode: DailyQuestMode) => {
    playSoftTap();
    const cur = loadProgressV3State();
    // The same task IDs have different requirements and durations in each mode.
    const completedByMode = {
      ...cur.quest.completedByMode,
      [cur.quest.mode]: cur.quest.completedTaskIds,
    };
    const completedTaskIds = completedByMode[mode] ?? [];
    const minutesDone = QUEST_MODE_CONFIG[mode].tasks.reduce(
      (sum, task) => sum + (completedTaskIds.includes(task.id) ? task.minutes : 0), 0
    );
    const next: ProgressV3State = {
      ...cur,
      quest: {
        completedByMode,
        completedTaskIds,
        minutesDone,
        mode,
        dateKey: todayKey,
      },
    };
    saveProgressV3State(next);
    setV3(next);
  };

  const handleToggleQuestTask = (taskId: string, minutes: number) => {
    const cur = loadProgressV3State();
    const exists = cur.quest.completedTaskIds.includes(taskId);
    const nextIds = exists
      ? cur.quest.completedTaskIds.filter((id) => id !== taskId)
      : [...cur.quest.completedTaskIds, taskId];
    const nextMinutes = exists
      ? Math.max(0, cur.quest.minutesDone - minutes)
      : cur.quest.minutesDone + minutes;

    if (!exists) {
      playSuccessChime();
    } else {
      playSoftTap();
    }

    const evidenceId = `quest:${cur.quest.mode}:${taskId}`;
    const baseNext: ProgressV3State = {
      ...cur,
      quest: {
        ...cur.quest,
        dateKey: todayKey,
        completedTaskIds: nextIds,
        minutesDone: nextMinutes,
      },
    };
    const next = exists
      ? removeStudyEvidence(baseNext, evidenceId, todayKey)
      : recordStudyEvidence(baseNext, evidenceId, todayKey);
    saveProgressV3State(next);
    setV3(next);
  };

  if (isCollapsed) {
    return (
      <section
        aria-label="Trung tâm nhịp học & tiến độ V3 (đang thu gọn)"
        className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] px-4 py-3 shadow-[0_2px_10px_rgba(28,25,23,0.03)] flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C] shrink-0">
            Tiếp tục
          </span>
          <span className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate min-w-0 max-w-full sm:max-w-[340px]">
            {v3.lastActive
              ? `${v3.lastActive.subjectCode} · ${v3.lastActive.lessonTitle}`
              : 'Sẵn sàng bắt đầu phiên học 5 phút'}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] tabular-nums shrink-0">
            Nhiệm vụ {completedCount}/{modeCfg.tasks.length}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] font-semibold text-amber-900 dark:text-amber-200 tabular-nums shrink-0">
            <Flame className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span>{v3.streak.current} ngày</span>
          </span>
          {v3.mistakeBank.length > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/25 text-[11px] font-medium text-rose-800 dark:text-rose-200 tabular-nums shrink-0">
              Lỗi: {v3.mistakeBank.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {v3.lastActive && onResumeLesson && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                if (v3.lastActive) onResumeLesson(v3.lastActive);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11.5px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Học tiếp</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-expanded={false}
            aria-controls="resume-hub-body"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[11.5px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] cursor-pointer whitespace-nowrap"
          >
            <span>Mở rộng</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Trung tâm nhịp học & tiến độ V3"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-4 shadow-[0_2px_10px_rgba(28,25,23,0.04)]"
    >
      {/* Header Row with Collapse Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#EFECE6] dark:border-[#262422]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Tiếp tục ngay chỗ đang dở &amp; Nhiệm vụ hôm nay
          </p>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            {completedCount}/{modeCfg.tasks.length} việc · {v3.streak.current} ngày
          </span>
        </div>
        <button
          type="button"
          onClick={handleToggleCollapse}
          aria-expanded={true}
          aria-controls="resume-hub-body"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[11.5px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Thu gọn</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      </div>

      <div id="resume-hub-body" className="space-y-4">
      {/* Recovery Mode Calm Banner (Anti-Burnout) */}
      {recoveryNeeded && (
        <div className="px-3 py-2.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-emerald-950 dark:text-emerald-100 leading-snug">
            <strong>Chế độ Nhẹ nhàng 5 phút:</strong> Anh vừa nghỉ vài ngày — chỉ cần làm hai việc nhỏ trong 5 phút để nối nhịp lại êm ái, không cần bù đống bài cũ.
          </p>
          {v3.quest.mode !== 'busy_5' && (
            <button
              type="button"
              onClick={() => handleChangeQuestMode('busy_5')}
              className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800 cursor-pointer shrink-0"
            >
              Chuyển sang Ngày bận (5p)
            </button>
          )}
        </div>
      )}

      {recovered && (
        <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          🎉 Bạn đã hoàn thành 5 phút và nối lại nhịp học. Chào mừng bạn trở lại!
        </p>
      )}

      {/* Main Split: Resume Hero + Daily Quest */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
        {/* Resume Hero */}
        <div
          className={`${compact ? '' : 'lg:col-span-5'} p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex flex-col justify-between gap-3`}
        >
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
              Tiếp tục ngay chỗ đang dở
            </p>
            {v3.lastActive ? (
              <>
                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2">
                  {v3.lastActive.subjectCode} · {v3.lastActive.lessonTitle}
                </p>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Bước {v3.lastActive.microStepIndex + 1}/4 · Đã lưu vị trí học
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Sẵn sàng bắt đầu phiên học 5 phút
                </p>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Chọn một bài ở Chặng 0 C++ hoặc TOEIC bên dưới — vị trí học sẽ tự lưu tại đây.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {v3.lastActive && onResumeLesson && (
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  if (v3.lastActive) onResumeLesson(v3.lastActive);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Học tiếp ngay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Daily Quest */}
        <div
          className={`${compact ? '' : 'lg:col-span-7'} p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2.5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
              Nhiệm vụ hôm nay ({completedCount}/{modeCfg.tasks.length} · {v3.quest.minutesDone}/{modeCfg.targetMinutes}p)
            </span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
              {(Object.keys(QUEST_MODE_CONFIG) as DailyQuestMode[]).map((modeKey) => {
                const active = v3.quest.mode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => handleChangeQuestMode(modeKey)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    {QUEST_MODE_CONFIG[modeKey].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            {modeCfg.tasks.map((task) => {
              const done = v3.quest.completedTaskIds.includes(task.id);
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleToggleQuestTask(task.id, task.minutes)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                    done
                      ? 'border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#C9C3B7]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#9B958C] shrink-0" />
                    )}
                    <span className={done ? 'line-through opacity-80' : ''}>{task.label}</span>
                  </span>
                  <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C] shrink-0">
                    ~{task.minutes}p
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <details className="border-t border-stone-200 dark:border-stone-700 pt-3 space-y-3">
        <summary className="text-xs font-semibold cursor-pointer">Chi tiết tiến độ và chuỗi ngày học</summary>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 text-xs font-semibold text-amber-900 dark:text-amber-200 tabular-nums">
              <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Streak: {v3.streak.current} ngày</span>
            </span>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-sky-300/80 dark:border-sky-700/60 bg-sky-50/80 dark:bg-sky-950/35 text-[11px] font-medium text-sky-900 dark:text-sky-200 tabular-nums"
              title="Khiên bảo vệ Streak khi có ngày bận đột xuất (không tính là ngày học thực, tối đa 2 lượt/tuần)"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Freeze: {v3.streak.freezeLeft} lượt</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] tabular-nums"
              title="Tỷ lệ nội dung bài học đã đi qua"
            >
              <span>{subjectLabel ? `${subjectLabel} · ` : ''}Hoàn thành:</span>
              <strong>{completionPercent}%</strong>
            </span>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200 tabular-nums"
              title="Làm chủ thực chất: tự giải đúng bài tập không mở đáp án gợi ý toàn phần"
            >
              <Sparkles className="w-3 h-3" />
              <span>Thành thạo:</span>
              <strong>{masteryPercent}%</strong>
            </span>
          </div>
        </div>
      </details>
      <details className="space-y-3" onToggle={(event) => setBankOpen(event.currentTarget.open)}>
        <summary className="text-xs font-semibold cursor-pointer">
          Mistake Bank · Sổ lỗi sai ({v3.mistakeBank.length})
        </summary>
        {v3.mistakeBank.length === 0 && (
          <p className="text-xs">Những câu cần ôn sẽ hiện ở đây sau khi bạn luyện tập.</p>
        )}
        {unsyncedMistakes.length > 0 && onPushMistakesToSm2 && (
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onPushMistakesToSm2(unsyncedMistakes);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/35 text-rose-900 dark:text-rose-200 text-[11px] font-medium hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
            title="Chuyển các lỗi sai chưa đồng bộ thành thẻ SM-2 (chống trùng lặp)"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Đẩy {unsyncedMistakes.length} lỗi → SM-2</span>
          </button>
        )}
        <ul className="max-h-80 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-700 text-xs">
          {bankOpen && v3.mistakeBank.map((mistake) => (
            <li key={mistake.dedupKey} className="py-3 space-y-2 break-words">
              <p className="font-semibold">{mistake.skillId} · {mistake.prompt}</p>
              <p>Bạn trả lời “{mistake.wrongAnswer}” · Đáp án “{mistake.correctAnswer}”</p>
              <AskTrapButton onAsk={() => onAskMistake(mistake)} />
            </li>
          ))}
        </ul>
      </details>
      </div>
    </section>
  );
};

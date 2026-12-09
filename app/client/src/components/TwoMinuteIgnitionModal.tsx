import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Pause, Play, RefreshCw, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import { Flashcard, StudyTask } from '../types';
import { buildAutoIgnitionPrompts } from '../data/dailyMicroSparks';
import { formatSecondsTimer } from '../utils/helpers';
import { playSoftTap } from '../utils/audio';
import { triggerCelebration } from '../utils/celebration';

interface TwoMinuteIgnitionModalProps {
  open: boolean;
  onClose: () => void;
  dueCards: Flashcard[];
  openTasks: StudyTask[];
  todayStr: string;
  userName: string;
  companionName: string;
  onCompleteSession: () => void;
  onContinue15Minutes: () => void;
}

const IGNITION_SECONDS = 120;

export const TwoMinuteIgnitionModal: React.FC<TwoMinuteIgnitionModalProps> = ({
  open,
  onClose,
  dueCards,
  openTasks,
  todayStr,
  userName,
  companionName,
  onCompleteSession,
  onContinue15Minutes,
}) => {
  const prompts = useMemo(
    () => buildAutoIgnitionPrompts({ dueCards, openTasks, todayStr }),
    [dueCards, openTasks, todayStr]
  );

  const [promptIdx, setPromptIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(IGNITION_SECONDS);
  const [isRunning, setIsRunning] = useState(true);
  const [showHintOrAnswer, setShowHintOrAnswer] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPromptIdx(0);
    setSecondsLeft(IGNITION_SECONDS);
    setIsRunning(true);
    setShowHintOrAnswer(false);
    setCompleted(false);
  }, [open]);

  const finishIgnition = () => {
    if (completed) return;
    setCompleted(true);
    setIsRunning(false);
    onCompleteSession();
    triggerCelebration({
      title: `${userName} đã vượt qua 2 phút khởi động thật êm!`,
      subtitle: 'Rào cản khó nhất là bắt đầu — và anh vừa mở khóa nó một cách nhẹ nhàng rồi đó.',
      xpNote: 'Cây Sồi Cổ Thụ vừa nhận +ánh nắng đầu phiên 🌱',
      treeBoost: 2,
    });
  };

  useEffect(() => {
    if (!open || !isRunning || completed) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, isRunning, completed]);

  useEffect(() => {
    if (open && secondsLeft === 0 && !completed) {
      finishIgnition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, secondsLeft, completed]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activePrompt = prompts[promptIdx % prompts.length];
  const elapsedPct = Math.round(((IGNITION_SECONDS - secondsLeft) / IGNITION_SECONDS) * 100);
  const anhLower = userName.toLowerCase();
  const emLower = companionName.toLowerCase();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Khởi động 2 phút siêu nhẹ"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#3F6B4E] dark:text-[#86C9A3] inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Khởi động 2 phút siêu nhẹ</span>
            </p>
            <h3 className="mt-0.5 text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {completed
                ? `${userName} đã vào nhịp rồi!`
                : 'Không áp lực — chỉ cần 120 giây êm ái'}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khởi động 2 phút"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-[#1C1917] dark:text-stone-400 dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {!completed ? (
            <>
              {/* Calm 120s Timer Display */}
              <div className="text-center space-y-3 py-1">
                <p className="text-4xl sm:text-5xl font-mono font-medium tabular-nums tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
                  {formatSecondsTimer(secondsLeft)}
                </p>

                <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#3F6B4E] dark:bg-[#74C69D] transition-all duration-500"
                    style={{ width: `${Math.max(2, elapsedPct)}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setIsRunning((v) => !v);
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Tạm dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Tiếp tục</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setSecondsLeft(IGNITION_SECONDS);
                      setIsRunning(true);
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Đặt lại 2:00</span>
                  </button>
                </div>
              </div>

              {/* Auto-picked micro-prompt (1 tap start, zero friction) */}
              {activePrompt && (
                <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300">
                    <span>
                      Gợi ý tự chọn ·{' '}
                      <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {activePrompt.categoryLabel}
                      </strong>
                    </span>
                    {prompts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setPromptIdx((i) => (i + 1) % prompts.length);
                          setShowHintOrAnswer(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Đổi gợi ý</span>
                      </button>
                    )}
                  </div>

                  <p className="text-[15px] font-medium leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
                    {activePrompt.prompt}
                  </p>

                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    {activePrompt.hint}
                  </p>

                  {activePrompt.answer && (
                    <div className="pt-1">
                      {!showHintOrAnswer ? (
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setShowHintOrAnswer(true);
                          }}
                          className="text-xs font-medium text-[#3F6B4E] dark:text-[#86C9A3] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Xem đáp án gợi ý
                        </button>
                      ) : (
                        <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                          <span className="font-medium text-[#3F6B4E] dark:text-[#86C9A3]">
                            Gợi ý:
                          </span>{' '}
                          {activePrompt.answer}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Early complete button */}
              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    finishIgnition();
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Hoàn tất bước khởi động</span>
                </button>
              </div>
            </>
          ) : (
            /* Warm post-ignition fork */
            <div className="space-y-5 py-2 text-center">
              <div className="w-11 h-11 rounded-2xl mx-auto bg-[#EDF5EF] dark:bg-[#193227] border border-[#CBE0D1] dark:border-[#284E3C] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-[#2F6B48] dark:text-[#74C69D]" />
              </div>

              <div className="space-y-1.5">
                <p className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                  “{userName} đã vào nhịp rồi — đi tiếp 15 phút hay dừng đẹp tại đây?”
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed max-w-md mx-auto">
                  {companionName} đã ghi nhận 2 phút khởi động thật vào nhật ký hôm nay và tưới thêm ánh nắng cho Cây Sồi của {anhLower}. Dù chọn đi tiếp hay dừng lại, {anhLower} cũng đã thắng sự trì hoãn rồi.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onClose();
                    onContinue15Minutes();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  <span>Đi tiếp 15 phút cùng {emLower}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onClose();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Dừng đẹp tại đây</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

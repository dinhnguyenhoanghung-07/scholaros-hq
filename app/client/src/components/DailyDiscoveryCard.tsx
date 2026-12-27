import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  ChevronDown,
  Layers,
  Palette,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ActiveTab, Note } from '../types';
import {
  DAILY_DISCOVERIES,
  DailyDiscoveryItem,
  DailyDiscoveryState,
  getDailyDiscoveryIndex,
  getDiscoveryToReview,
  loadDailyDiscoveryState,
  saveDailyDiscoveryState,
} from '../data/dailyDiscoveriesData';
import {
  BG_PATTERN_MAP,
  BgPatternId,
  MOOD_THEME_MAP,
  MoodThemeId,
  getDailySuggestedMood,
  getDailySuggestedPattern,
} from '../utils/moodTheme';
import { createId } from '../utils/helpers';
import { playSoftTap, playSuccessChime } from '../utils/audio';

interface DailyDiscoveryCardProps {
  todayStr: string;
  moodTheme: MoodThemeId;
  bgPattern: BgPatternId;
  onSelectMoodTheme?: (mood: MoodThemeId) => void;
  onSelectBgPattern?: (pattern: BgPatternId) => void;
  onNavigate: (tab: ActiveTab) => void;
  onSaveNote: (note: Note, openAfter?: boolean) => void;
  onCreateFlashcard?: (item: DailyDiscoveryItem) => void;
}

function formatDayMonth(dateStr: string): string {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr;
  return `${m[3]}/${m[2]}`;
}

export const DailyDiscoveryCard: React.FC<DailyDiscoveryCardProps> = ({
  todayStr,
  moodTheme,
  bgPattern,
  onSelectMoodTheme,
  onSelectBgPattern,
  onNavigate,
  onSaveNote,
  onCreateFlashcard,
}) => {
  const [discoveryIdx, setDiscoveryIdx] = useState<number>(() => getDailyDiscoveryIndex(todayStr));
  const [state, setState] = useState<DailyDiscoveryState>(() => loadDailyDiscoveryState());
  const [expanded, setExpanded] = useState<boolean>(true);
  const [peekAnswer, setPeekAnswer] = useState<{ chosen: number; correct: boolean } | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [cardNotice, setCardNotice] = useState<boolean>(false);

  useEffect(() => {
    setDiscoveryIdx(getDailyDiscoveryIndex(todayStr));
    setState(loadDailyDiscoveryState());
    setPeekAnswer(null);
  }, [todayStr]);

  const item = DAILY_DISCOVERIES[discoveryIdx % DAILY_DISCOVERIES.length];
  const isTodayPrimary = discoveryIdx === getDailyDiscoveryIndex(todayStr);

  const activeAnswer = useMemo(() => {
    if (isTodayPrimary && state.answeredByDate[todayStr]?.id === item.id) {
      return state.answeredByDate[todayStr];
    }
    return peekAnswer;
  }, [isTodayPrimary, item.id, peekAnswer, state.answeredByDate, todayStr]);

  const isSaved = state.savedIds.includes(item.id);
  const isCardSaved = state.savedCardIds.includes(item.id);
  const exploredToday = state.seenDates.includes(todayStr);
  const reviewRecall = useMemo(
    () => getDiscoveryToReview(state, todayStr),
    [state, todayStr]
  );

  // Suggested background mood + subtle pattern rotating deterministically every calendar day
  const polarity: 'light' | 'dark' = MOOD_THEME_MAP[moodTheme].isDark ? 'dark' : 'light';
  const suggestedMoodId = useMemo(
    () => getDailySuggestedMood(todayStr, polarity),
    [todayStr, polarity]
  );
  const suggestedMood = MOOD_THEME_MAP[suggestedMoodId];
  const suggestedPatternId = useMemo(() => getDailySuggestedPattern(todayStr), [todayStr]);
  const suggestedPattern = BG_PATTERN_MAP[suggestedPatternId];
  const isSuggestedComboActive = moodTheme === suggestedMoodId && bgPattern === suggestedPatternId;

  const handleChooseOption = (idx: number) => {
    if (activeAnswer) return;
    const correct = idx === item.quiz.correctIndex;
    if (correct) playSuccessChime();
    else playSoftTap();

    if (isTodayPrimary) {
      const next: DailyDiscoveryState = {
        ...state,
        seenDates: Array.from(new Set([...state.seenDates, todayStr])),
        answeredByDate: {
          ...state.answeredByDate,
          [todayStr]: { id: item.id, chosen: idx, correct },
        },
      };
      setState(next);
      saveDailyDiscoveryState(next);
    } else {
      setPeekAnswer({ chosen: idx, correct });
      if (!exploredToday) {
        const next: DailyDiscoveryState = {
          ...state,
          seenDates: Array.from(new Set([...state.seenDates, todayStr])),
        };
        setState(next);
        saveDailyDiscoveryState(next);
      }
    }
  };

  const handleShuffleDiscovery = () => {
    playSoftTap();
    setPeekAnswer(null);
    setSavedNotice(false);
    setCardNotice(false);
    // Step by 1 so the next discovery is always a different category
    setDiscoveryIdx((prev) => (prev + 1) % DAILY_DISCOVERIES.length);
  };

  const handleCreateSm2Card = () => {
    if (!onCreateFlashcard || isCardSaved) return;
    playSuccessChime();
    onCreateFlashcard(item);
    const next: DailyDiscoveryState = {
      ...state,
      seenDates: Array.from(new Set([...state.seenDates, todayStr])),
      savedCardIds: Array.from(new Set([...state.savedCardIds, item.id])),
    };
    setState(next);
    saveDailyDiscoveryState(next);
    setCardNotice(true);
    window.setTimeout(() => setCardNotice(false), 2600);
  };

  const handleSaveToNotebook = () => {
    if (isSaved) return;
    playSoftTap();
    const nowIso = new Date().toISOString();
    const note: Note = {
      id: createId('note'),
      title: `[Điều mới ${formatDayMonth(todayStr)}] ${item.title}`,
      content: [
        `> **Chủ đề:** ${item.categoryEmoji} ${item.categoryLabel}`,
        '',
        item.fact,
        '',
        `**Áp dụng ngay:** ${item.takeaway}`,
        '',
        `**Câu hỏi tự kiểm:** ${item.quiz.question}`,
        `- Đáp án đúng: **${item.quiz.options[item.quiz.correctIndex]}**`,
        `- Giải thích: ${item.quiz.explanation}`,
      ].join('\n'),
      domain: item.domain,
      tags: ['dieu-moi-moi-ngay', item.category],
      pinned: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    onSaveNote(note, false);
    const next: DailyDiscoveryState = {
      ...state,
      seenDates: Array.from(new Set([...state.seenDates, todayStr])),
      savedIds: Array.from(new Set([...state.savedIds, item.id])),
    };
    setState(next);
    saveDailyDiscoveryState(next);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleApplyDailyBackdrop = () => {
    playSoftTap();
    onSelectMoodTheme?.(suggestedMoodId);
    onSelectBgPattern?.(suggestedPatternId);
  };

  return (
    <section
      aria-label="Điều mới mỗi ngày"
      className="rounded-2xl border border-[#E2DDD4] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-[0_2px_10px_rgba(28,25,23,0.03)] overflow-hidden"
    >
      {/* Compact Header Strip */}
      <div className="px-4 sm:px-5 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 bg-[#FAF9F6] dark:bg-[#171614] border-b border-[#EFECE6] dark:border-[#262422]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Điều mới hôm nay · {formatDayMonth(todayStr)}</span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] dark:bg-[#262421] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap">
            {item.categoryEmoji} {item.categoryLabel}
          </span>
          {exploredToday ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2F6B48] dark:text-[#86C9A3] whitespace-nowrap tabular-nums">
              <Check className="w-3 h-3 shrink-0" />
              <span>Đã khám phá ({state.seenDates.length} ngày)</span>
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-900/40 text-[11px] font-medium text-amber-800 dark:text-amber-200 whitespace-nowrap">
              Mới
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleShuffleDiscovery}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2DDD4] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#22201E] text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] transition-colors whitespace-nowrap cursor-pointer"
            title="Xem một điều thú vị khác"
          >
            <RefreshCw className="w-3 h-3 shrink-0" />
            <span>Điều khác</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setExpanded((v) => !v);
            }}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap cursor-pointer"
            title={expanded ? 'Thu gọn thẻ Điều mới' : 'Mở thẻ Điều mới'}
          >
            <span className="hidden sm:inline">{expanded ? 'Thu gọn' : 'Mở xem'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {!expanded ? (
        <div className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
          <p className="text-xs sm:text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
            {item.title}
          </p>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-xs font-medium text-amber-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Đọc ngay
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* Left: Daily Curated Knowledge Bit */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            <h3 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
              {item.title}
            </h3>
            <p className="text-[13px] sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {item.fact}
            </p>
            <div className="px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#22201E] border border-[#EFECE6] dark:border-[#2E2C28] text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
              <strong className="font-semibold">Áp dụng ngay:</strong> {item.takeaway}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleSaveToNotebook}
                disabled={isSaved}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSaved
                    ? 'border-[#CBE0D1] dark:border-[#284E3C] bg-[#EDF5EF] dark:bg-[#193227] text-[#2F6B48] dark:text-[#86C9A3] cursor-default'
                    : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] cursor-pointer'
                }`}
              >
                {isSaved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                <span>{savedNotice ? 'Đã lưu!' : isSaved ? 'Đã lưu Sổ tay' : 'Lưu vào Sổ tay'}</span>
              </button>

              {onCreateFlashcard && (
                <button
                  type="button"
                  onClick={handleCreateSm2Card}
                  disabled={isCardSaved}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isCardSaved
                      ? 'border-[#CBE0D1] dark:border-[#284E3C] bg-[#EDF5EF] dark:bg-[#193227] text-[#2F6B48] dark:text-[#86C9A3] cursor-default'
                      : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] cursor-pointer'
                  }`}
                >
                  {isCardSaved ? <Check className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                  <span>{cardNotice ? 'Đã tạo thẻ!' : isCardSaved ? 'Đã thêm SM-2' : 'Tạo thẻ SM-2'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  onNavigate(item.targetTab);
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{item.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {reviewRecall && reviewRecall.item.id !== item.id && (
              <div className="pt-1 flex items-center justify-between gap-2 text-[11.5px] text-stone-600 dark:text-stone-300">
                <span className="truncate">
                  Gợi nhớ từ {reviewRecall.daysAgo} ngày trước:{' '}
                  <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {reviewRecall.item.title}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setPeekAnswer(null);
                    setSavedNotice(false);
                    setCardNotice(false);
                    setDiscoveryIdx(reviewRecall.discoveryIndex);
                  }}
                  className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Ôn lại</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: 1-Tap Micro-Quiz + Suggested Daily Backdrop */}
          <div className="lg:col-span-5 lg:pl-6 lg:border-l border-[#EFECE6] dark:border-[#262422] space-y-3.5 min-w-0">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Đố nhanh 1 chạm
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                {item.quiz.question}
              </p>
              <div className="space-y-1.5">
                {item.quiz.options.map((opt, idx) => {
                  const chosen = activeAnswer?.chosen === idx;
                  const isCorrectOpt = idx === item.quiz.correctIndex;
                  let cls =
                    'border-[#E2DDD4] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#22201E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] cursor-pointer';
                  if (activeAnswer) {
                    if (isCorrectOpt) {
                      cls =
                        'border-[#7BB591] dark:border-[#3A7E5B] bg-[#EDF5EF] dark:bg-[#193227] text-[#1E4F33] dark:text-[#9FD7B6] font-medium cursor-default';
                    } else if (chosen) {
                      cls =
                        'border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 cursor-default';
                    } else {
                      cls =
                        'border-[#EFECE6] dark:border-[#282624] bg-[#FAF9F6]/60 dark:bg-[#1E1C1A] text-stone-500 dark:text-stone-400 cursor-default';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(activeAnswer)}
                      onClick={() => handleChooseOption(idx)}
                      className={`w-full min-h-[36px] px-3 py-1.5 rounded-lg border text-left text-xs flex items-center justify-between gap-2 transition-colors ${cls}`}
                    >
                      <span className="min-w-0 leading-snug">{opt}</span>
                      {activeAnswer && isCorrectOpt && (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {activeAnswer && (
                <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-300 leading-relaxed pt-0.5">
                  <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                    {activeAnswer.correct ? 'Chính xác! 🎉 ' : 'Gần đúng rồi — '}
                  </strong>
                  {item.quiz.explanation}
                </p>
              )}
            </div>

            {/* Suggested Backdrop Combo for Today */}
            {onSelectMoodTheme && onSelectBgPattern && (
              <div className="pt-2.5 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full border shrink-0 flex items-center justify-center shadow-xs"
                    style={{
                      backgroundColor: suggestedMood.swatchBg,
                      borderColor: suggestedMood.swatchBorder,
                    }}
                    aria-hidden="true"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: suggestedMood.swatchAccent }}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-tight">
                      Nền gợi ý hôm nay
                    </p>
                    <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                      {suggestedMood.emoji} {suggestedMood.name} · {suggestedPattern.name}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleApplyDailyBackdrop}
                  disabled={isSuggestedComboActive}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isSuggestedComboActive
                      ? 'border-[#CBE0D1] dark:border-[#284E3C] bg-[#EDF5EF] dark:bg-[#193227] text-[#2F6B48] dark:text-[#86C9A3] cursor-default'
                      : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#22201E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] cursor-pointer'
                  }`}
                >
                  {isSuggestedComboActive ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Đang dùng</span>
                    </>
                  ) : (
                    <>
                      <Palette className="w-3 h-3" />
                      <span>Thử nền</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

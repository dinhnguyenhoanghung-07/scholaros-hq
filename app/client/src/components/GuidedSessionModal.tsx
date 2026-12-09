import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Info,
  Layers,
  Pause,
  PenLine,
  Play,
  RotateCw,
  X,
} from 'lucide-react';
import { DomainId, Flashcard, SM2Rating } from '../types';
import { isCardDue } from '../utils/sm2';
import {
  playSoftTap,
  playSuccessChime,
  playTypingKeySound,
} from '../utils/audio';
import {
  CompanionState,
  DailyMood,
  addTreePoints,
  recordGuidedSessionCompleted,
} from '../utils/companionStorage';
import { KnowledgeTreeCard } from './KnowledgeTreeCard';

export type GuidedSessionMode = 'light5' | 'rhythm15';
type SessionStageIndex = 0 | 1 | 2;

export interface GuidedSessionSummary {
  mode: GuidedSessionMode;
  correctGuesses: number;
  totalGuesses: number;
  reviewedCards: number;
  breakthroughText: string;
  updatedCompanionState: CompanionState;
}

export interface GuidedSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  mood?: DailyMood | null;
  flashcards?: Flashcard[];
  onRateCard?: (cardId: string, rating: SM2Rating) => void;
  onLogSession?: (
    minutes: number,
    domain: DomainId,
    note: string,
    type: 'micro_review' | 'pomodoro' | 'quiz' | 'manual'
  ) => void;
  onCompleted?: (summary: GuidedSessionSummary) => void;
  userName?: string;
  companionName?: string;
  totalStudyMinutes?: number;
  completedLessonsCount?: number;
}

interface CppOutputPuzzle {
  id: string;
  topic: string;
  code: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  ahaLine1: string;
  ahaLine2: string;
}

const CPP_OUTPUT_PUZZLES: readonly CppOutputPuzzle[] = [
  {
    id: 'cpp-1ll-overflow',
    topic: 'Tràn số 32-bit & 1LL',
    code: `int a = 100000;\nlong long b = 1LL * a * a;\ncout << (b == 10000000000LL ? "OK" : "Tràn");`,
    options: ['OK', 'Tràn', 'Lỗi biên dịch'],
    correctIndex: 0,
    ahaLine1: 'Nhờ đặt 1LL ở đầu phép nhân, C++ nâng cả biểu thức lên 64-bit ngay trước khi nhân.',
    ahaLine2: 'Nếu chỉ viết long long b = a * a, phép nhân int * int sẽ tràn trước rồi mới ép sang long long.',
  },
  {
    id: 'cpp-prefix-postfix',
    topic: 'Tiền tố ++i vs Hậu tố i++',
    code: `int i = 4;\nint a = i++;\nint b = ++i;\ncout << a << " " << b;`,
    options: ['4 6', '5 6', '4 5'],
    correctIndex: 0,
    ahaLine1: 'i++ trả về giá trị cũ (4) cho a rồi mới tăng i lên 5.',
    ahaLine2: 'Ngay sau đó ++i tăng i từ 5 lên 6 trước rồi mới gán 6 cho b, nên kết quả là 4 6.',
  },
  {
    id: 'cpp-2d-array',
    topic: 'Chỉ số mảng 2 chiều (0-indexed)',
    code: `int m[2][3] = {\n  {2, 4, 6},\n  {1, 3, 5}\n};\ncout << m[1][0] + m[0][2];`,
    options: ['7', '5', '9'],
    correctIndex: 0,
    ahaLine1: 'Mảng 2D trong C++ đánh số từ 0: m[1][0] là hàng thứ hai, cột đầu tiên (= 1).',
    ahaLine2: 'Còn m[0][2] là hàng đầu tiên, cột thứ ba (= 6), nên tổng 1 + 6 = 7.',
  },
  {
    id: 'cpp-reference',
    topic: 'Tham chiếu (&) thay đổi biến gốc',
    code: `void addTwo(int &x) {\n  x += 2;\n}\nint main() {\n  int k = 5;\n  addTwo(k);\n  cout << k;\n}`,
    options: ['7', '5', 'Địa chỉ của k'],
    correctIndex: 0,
    ahaLine1: 'Dấu & ở tham số int &x khiến x trở thành tên gọi khác (alias) của chính biến k.',
    ahaLine2: 'Mọi thay đổi lên x bên trong hàm đều cập nhật trực tiếp vào k mà không cần trả về.',
  },
  {
    id: 'cpp-int-division',
    topic: 'Chia nguyên vs Chia thực',
    code: `int n = 7;\ndouble r1 = n / 2;\ndouble r2 = n / 2.0;\ncout << r1 << " | " << r2;`,
    options: ['3 | 3.5', '3.5 | 3.5', '3 | 3'],
    correctIndex: 0,
    ahaLine1: 'Phép n / 2 có cả hai toán hạng là int nên C++ cắt phần thập phân còn 3 trước khi lưu vào double.',
    ahaLine2: 'Chỉ cần một toán hạng là số thực (2.0 hoặc static_cast<double>(n)), kết quả sẽ giữ đúng 3.5.',
  },
  {
    id: 'cpp-1d-bounds',
    topic: 'Vòng lặp duyệt mảng 1D',
    code: `int a[4] = {10, 20, 30, 40};\nint s = 0;\nfor (int i = 1; i < 4; i += 2) s += a[i];\ncout << s;`,
    options: ['60', '40', '100'],
    correctIndex: 0,
    ahaLine1: 'Biến i chỉ nhận hai giá trị lẻ hợp lệ trong mảng là i = 1 (a[1] = 20) và i = 3 (a[3] = 40).',
    ahaLine2: 'Bước nhảy i += 2 dừng gọn trước 4, cho tổng 20 + 40 = 60 mà không vượt biên mảng.',
  },
];

interface ReviewCardItem {
  id: string;
  front: string;
  back: string;
  example?: string;
  isMistakeCard: boolean;
  isRealCard: boolean;
}

const FALLBACK_REVIEW_CARDS: readonly ReviewCardItem[] = [
  {
    id: 'fallback-ref-const',
    front: 'Khi nào nên dùng const vector<int>& làm tham số hàm trong C++?',
    back: 'Khi hàm chỉ cần đọc dữ liệu từ vector mà không chỉnh sửa — giúp truyền O(1) thay vì sao chép O(N) và ngăn sửa nhầm.',
    example: 'long long sumVec(const vector<int>& a);',
    isMistakeCard: false,
    isRealCard: false,
  },
  {
    id: 'fallback-overflow',
    front: 'Vì sao long long ans = a * b vẫn có thể bị tràn số khi a, b là int?',
    back: 'Phép nhân a * b được thực hiện bằng kiểu int 32-bit trước khi gán sang long long. Hãy viết 1LL * a * b.',
    example: 'long long ans = 1LL * a * b;',
    isMistakeCard: true,
    isRealCard: false,
  },
  {
    id: 'fallback-2d-index',
    front: 'Với mảng int a[R][C], chỉ số hợp lệ lớn nhất của hàng và cột là bao nhiêu?',
    back: 'Hàng từ 0 đến R - 1, cột từ 0 đến C - 1. Truy cập a[R][C] là lỗi vượt biên (Undefined Behavior).',
    example: 'for (int i = 0; i < R; ++i) for (int j = 0; j < C; ++j) ...',
    isMistakeCard: false,
    isRealCard: false,
  },
];

const BREAKTHROUGH_SUGGESTIONS: readonly string[] = [
  'Nhớ thêm 1LL trước khi nhân hai số int lớn để không bị tràn số ngầm.',
  'Giữ nhịp 5–15 phút đều đặn giúp đầu óc nhẹ hơn hẳn so với ép học dồn.',
  'Khi kẹt một đoạn code, tách nhỏ từng bước và kiểm tra giá trị biến sẽ vỡ ra ngay.',
];

const BREAKTHROUGH_TAGS: readonly string[] = ['C++', 'Toán & Tư duy', 'Nhịp học'];

const STAGE_META: ReadonlyArray<{
  index: SessionStageIndex;
  shortTitle: string;
  title: string;
}> = [
  { index: 0, shortTitle: 'Đoán Output', title: 'Khởi động "Đoán Output 30 giây"' },
  { index: 1, shortTitle: 'Ôn thẻ nhớ', title: 'Ôn nhanh Thẻ nhớ trọng tâm' },
  { index: 2, shortTitle: 'Ghi dấu ấn', title: 'Ghi 1 dòng dấu ấn hôm nay' },
];

function getStageMinutes(mode: GuidedSessionMode): [number, number, number] {
  return mode === 'light5' ? [2, 2, 1] : [5, 5, 5];
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function isMistakeFlashcard(card: Flashcard): boolean {
  const hasTag = (card.tags || []).some((t) => {
    const normalized = t.toLowerCase().trim();
    return (
      normalized === '#so-loi-sai' ||
      normalized === 'so-loi-sai' ||
      normalized.includes('loi-sai') ||
      normalized.includes('lỗi sai')
    );
  });
  return hasTag || Boolean(card.sourceMistakeId) || card.lapses > 0;
}

function selectSessionPuzzles(seed: number): CppOutputPuzzle[] {
  const list = [...CPP_OUTPUT_PUZZLES];
  const firstIdx = Math.abs(seed) % list.length;
  const secondIdx = (firstIdx + 2) % list.length;
  return [list[firstIdx], list[secondIdx]];
}

function buildReviewQueue(flashcards: Flashcard[], limit: number): ReviewCardItem[] {
  if (!flashcards || flashcards.length === 0) {
    return FALLBACK_REVIEW_CARDS.slice(0, Math.min(limit, FALLBACK_REVIEW_CARDS.length));
  }

  const prioritized = [...flashcards].sort((a, b) => {
    const aMistake = isMistakeFlashcard(a) ? 1 : 0;
    const bMistake = isMistakeFlashcard(b) ? 1 : 0;
    if (aMistake !== bMistake) return bMistake - aMistake;

    const aDue = isCardDue(a) ? 1 : 0;
    const bDue = isCardDue(b) ? 1 : 0;
    if (aDue !== bDue) return bDue - aDue;

    return b.lapses - a.lapses;
  });

  return prioritized.slice(0, limit).map((card) => ({
    id: card.id,
    front: card.front,
    back: card.back,
    example: card.example,
    isMistakeCard: isMistakeFlashcard(card),
    isRealCard: true,
  }));
}

export const GuidedSessionModal: React.FC<GuidedSessionModalProps> = ({
  isOpen,
  onClose,
  mood = null,
  flashcards = [],
  onRateCard,
  onLogSession,
  onCompleted,
  userName = 'Anh',
  companionName = 'Em',
  totalStudyMinutes = 0,
  completedLessonsCount = 0,
}) => {
  const defaultMode: GuidedSessionMode = mood === 'tired' ? 'light5' : 'rhythm15';
  const [mode, setMode] = useState<GuidedSessionMode>(defaultMode);
  const [stage, setStage] = useState<SessionStageIndex>(0);
  const [sessionSeed, setSessionSeed] = useState<number>(() => Date.now() % 97);

  // Stage Timer
  const [secondsLeft, setSecondsLeft] = useState<number>(getStageMinutes(defaultMode)[0] * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(true);

  // Stage 1: C++ Output Puzzles
  const [puzzleIdx, setPuzzleIdx] = useState<number>(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});

  // Stage 2: Quick Flashcard Review
  const [cardIdx, setCardIdx] = useState<number>(0);
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);
  const [reviewedCardIds, setReviewedCardIds] = useState<string[]>([]);

  // Stage 3: 1-line Breakthrough
  const [breakthroughText, setBreakthroughText] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('C++');

  // Completion state
  const [completedSummary, setCompletedSummary] = useState<GuidedSessionSummary | null>(null);
  const breakthroughInputRef = useRef<HTMLInputElement | null>(null);

  const stageMinutes = useMemo(() => getStageMinutes(mode), [mode]);
  const puzzles = useMemo(() => selectSessionPuzzles(sessionSeed), [sessionSeed]);
  const targetCardLimit = mode === 'light5' ? 3 : 5;
  const reviewCards = useMemo(
    () => buildReviewQueue(flashcards, targetCardLimit),
    [flashcards, targetCardLimit]
  );

  // Reset cleanly each time modal opens
  useEffect(() => {
    if (!isOpen) return;
    const nextMode: GuidedSessionMode = mood === 'tired' ? 'light5' : 'rhythm15';
    setMode(nextMode);
    setStage(0);
    setSessionSeed((prev) => prev + 1);
    setSecondsLeft(getStageMinutes(nextMode)[0] * 60);
    setTimerRunning(true);
    setPuzzleIdx(0);
    setSelectedOptions({});
    setCardIdx(0);
    setIsCardFlipped(false);
    setReviewedCardIds([]);
    setBreakthroughText('');
    setSelectedTag('C++');
    setCompletedSummary(null);
  }, [isOpen, mood]);

  // Countdown tick per stage
  useEffect(() => {
    if (!isOpen || !timerRunning || completedSummary) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, timerRunning, completedSummary]);

  // Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Focus input softly when reaching Stage 3
  useEffect(() => {
    if (isOpen && stage === 2 && !completedSummary) {
      const id = window.setTimeout(() => {
        breakthroughInputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(id);
    }
  }, [isOpen, stage, completedSummary]);

  if (!isOpen) return null;

  const anhLower = userName.trim().toLowerCase() || 'anh';
  const emCap = companionName.trim() || 'Em';
  const totalStageSeconds = stageMinutes[stage] * 60;
  const stageElapsedPct =
    totalStageSeconds > 0
      ? Math.min(100, Math.round(((totalStageSeconds - secondsLeft) / totalStageSeconds) * 100))
      : 100;

  const handleSwitchMode = (nextMode: GuidedSessionMode) => {
    if (nextMode === mode) return;
    playSoftTap();
    setMode(nextMode);
    setSecondsLeft(getStageMinutes(nextMode)[stage] * 60);
    // Keep card index in range when switching from 5 cards down to 3
    const nextLimit = nextMode === 'light5' ? 3 : 5;
    if (cardIdx >= nextLimit) {
      setCardIdx(Math.max(0, nextLimit - 1));
    }
  };

  const handleGoToStage = (nextStage: SessionStageIndex) => {
    playSoftTap();
    setStage(nextStage);
    setSecondsLeft(stageMinutes[nextStage] * 60);
    setTimerRunning(true);
  };

  const currentPuzzle = puzzles[puzzleIdx] ?? puzzles[0];
  const chosenOptionForCurrent = selectedOptions[currentPuzzle.id];
  const hasAnsweredCurrentPuzzle = typeof chosenOptionForCurrent === 'number';
  const isCurrentPuzzleCorrect =
    hasAnsweredCurrentPuzzle && chosenOptionForCurrent === currentPuzzle.correctIndex;

  const handleSelectPuzzleOption = (optionIndex: number) => {
    if (hasAnsweredCurrentPuzzle) return;
    setSelectedOptions((prev) => ({
      ...prev,
      [currentPuzzle.id]: optionIndex,
    }));
    if (optionIndex === currentPuzzle.correctIndex) {
      playSuccessChime();
      addTreePoints(2);
    } else {
      playSoftTap();
    }
  };

  const correctGuessesCount = puzzles.reduce((sum, p) => {
    return sum + (selectedOptions[p.id] === p.correctIndex ? 1 : 0);
  }, 0);
  const totalGuessesCount = Object.keys(selectedOptions).length;

  const currentCard = reviewCards[cardIdx] ?? null;
  const allCardsDone = reviewCards.length > 0 && reviewedCardIds.length >= reviewCards.length;

  const handleRateCurrentCard = (rating: SM2Rating) => {
    if (!currentCard) return;
    playSoftTap();
    if (currentCard.isRealCard && onRateCard) {
      onRateCard(currentCard.id, rating);
    }
    setReviewedCardIds((prev) =>
      prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
    );
    setIsCardFlipped(false);
    if (cardIdx < reviewCards.length - 1) {
      setCardIdx((prev) => prev + 1);
    }
  };

  const handleFinishSession = () => {
    const trimmed = breakthroughText.trim();
    const cardBonus = reviewedCardIds.length > 0 ? Math.min(4, reviewedCardIds.length) : 0;

    const updatedState = recordGuidedSessionCompleted({
      breakthroughText: trimmed || undefined,
      breakthroughTag: trimmed ? selectedTag : undefined,
      bonusPoints: cardBonus,
    });

    const sessionMinutes = mode === 'light5' ? 5 : 15;
    if (onLogSession) {
      const logNote = trimmed
        ? `Phiên đổi nhịp ${sessionMinutes}p: ${trimmed}`
        : `Hoàn thành phiên học dẫn dắt ${sessionMinutes} phút cùng ${emCap}`;
      onLogSession(sessionMinutes, 'it', logNote, 'micro_review');
    }

    playSuccessChime();

    const summary: GuidedSessionSummary = {
      mode,
      correctGuesses: correctGuessesCount,
      totalGuesses: totalGuessesCount,
      reviewedCards: reviewedCardIds.length,
      breakthroughText: trimmed,
      updatedCompanionState: updatedState,
    };

    setCompletedSummary(summary);
    onCompleted?.(summary);
  };

  const totalMinutesAfterSession =
    totalStudyMinutes + (completedSummary ? (completedSummary.mode === 'light5' ? 5 : 15) : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1C1917]/55 dark:bg-black/70 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-session-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#171614] shadow-xl">
        {/* Top Modal Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-[#EAE5DC] dark:border-[#2A2825] flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-stone-600 dark:text-stone-300">
              <span>Phiên đổi nhịp cùng {emCap}</span>
              <span aria-hidden="true">·</span>
              <span>
                {mode === 'light5' ? 'Giữ nhịp nhẹ 5 phút (2·2·1)' : 'Đổi nhịp 15 phút (5·5·5)'}
              </span>
            </div>
            <h2
              id="guided-session-modal-title"
              className="text-xl sm:text-2xl font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]"
            >
              {completedSummary
                ? `Cây Tri Thức đã được tưới mát rồi ${anhLower} nhé`
                : STAGE_META[stage].title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#252320] transition-colors shrink-0 cursor-pointer"
            aria-label="Đóng phiên học dẫn dắt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ================================================================= */}
        {/* COMPLETION WRAP-UP CARD FROM "EM"                                 */}
        {/* ================================================================= */}
        {completedSummary ? (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#3F6B4E] dark:text-[#86B394]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Hoàn tất phiên {completedSummary.mode === 'light5' ? '5 phút nhẹ nhàng' : '15 phút đổi nhịp'}
                </span>
              </div>

              <p className="text-[15px] leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
                {emCap} thấy rất vui vì hôm nay {anhLower} đã dành thời gian ngồi lại giữ nhịp cùng{' '}
                {emCap.toLowerCase()}.
                {completedSummary.correctGuesses > 0
                  ? ` ${userName} còn đoán chuẩn ${completedSummary.correctGuesses}/${Math.max(1, completedSummary.totalGuesses)} câu C++`
                  : ''}
                {completedSummary.reviewedCards > 0
                  ? `${completedSummary.correctGuesses > 0 ? ' và' : ` ${userName} đã`} ôn lại ${completedSummary.reviewedCards} thẻ nhớ quan trọng`
                  : ''}
                . Chỉ cần những buổi nhỏ và đều thế này thôi, tri thức sẽ lắng xuống rất sâu.
              </p>

              {completedSummary.breakthroughText && (
                <div className="rounded-lg bg-[#FAF8F4] dark:bg-[#23211E] border border-[#EDE8DF] dark:border-[#2E2B27] px-4 py-3 space-y-1">
                  <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                    Dấu ấn hôm nay đã được lưu vào nhật ký
                  </p>
                  <p className="text-sm font-editorial text-[#1C1917] dark:text-[#F2EFE9]">
                    “{completedSummary.breakthroughText}”
                  </p>
                </div>
              )}
            </div>

            {/* Live Updated Compact Knowledge Tree */}
            <KnowledgeTreeCard
              compact
              totalStudyMinutes={totalMinutesAfterSession}
              completedLessonsCount={completedLessonsCount}
              companionState={completedSummary.updatedCompanionState}
              companionName={emCap}
              userName={userName}
            />

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Đóng & quay lại bàn học</span>
              </button>
            </div>
          </div>
        ) : (
          /* ================================================================= */
          /* ACTIVE 3-STAGE GUIDED SESSION                                     */
          /* ================================================================= */
          <div className="p-5 sm:p-6 space-y-5">
            {/* Controls Bar: Mode Switch (5p <-> 15p) + Gentle Stage Timer */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Interactive Mode Toggle */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6] dark:bg-[#24221F]"
                role="group"
                aria-label="Chọn nhịp thời lượng phiên học"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchMode('light5')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'light5'
                      ? 'bg-[#FFFFFF] dark:bg-[#171614] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                      : 'text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  Giữ nhịp 5p (2·2·1)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('rhythm15')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'rhythm15'
                      ? 'bg-[#FFFFFF] dark:bg-[#171614] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                      : 'text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  Đổi nhịp 15p (5·5·5)
                </button>
              </div>

              {/* Subtle Per-Stage Timer */}
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-sm font-medium tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {formatTimer(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setTimerRunning((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-[#F4F1EA] dark:hover:bg-[#252320] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={timerRunning ? 'Tạm dừng đồng hồ chặng' : 'Tiếp tục đồng hồ chặng'}
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? 'Tạm dừng' : 'Tiếp tục'}</span>
                </button>
              </div>
            </div>

            {/* 3-Stage Step Navigator */}
            <div className="grid grid-cols-3 gap-2">
              {STAGE_META.map((item) => {
                const isActive = stage === item.index;
                const isPassed = stage > item.index;
                return (
                  <button
                    key={item.index}
                    type="button"
                    onClick={() => handleGoToStage(item.index)}
                    className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F2EB]/70 dark:bg-[#1C1B19]/50 hover:border-[#C8C2B6] dark:hover:border-[#423F3B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs text-stone-600 dark:text-stone-300">
                      <span className="font-mono tabular-nums">
                        {isPassed ? '✓' : `0${item.index + 1}`}
                      </span>
                      <span className="font-mono tabular-nums">{stageMinutes[item.index]}p</span>
                    </div>
                    <p
                      className={`mt-0.5 text-xs font-medium truncate ${
                        isActive
                          ? 'text-[#1C1917] dark:text-[#F2EFE9]'
                          : 'text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {item.shortTitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Subtle Stage Time Progress Bar */}
            <div className="h-1 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4F7B5E] dark:bg-[#7EA88B] transition-all duration-500"
                style={{ width: `${Math.max(4, stageElapsedPct)}%` }}
              />
            </div>

            {/* ------------------------------------------------------------- */}
            {/* STAGE 1: ĐOÁN OUTPUT 30 GIÂY                                  */}
            {/* ------------------------------------------------------------- */}
            {stage === 0 && (
              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300">
                  <div className="inline-flex items-center gap-1.5 font-medium">
                    <Code2 className="w-3.5 h-3.5" />
                    <span>{currentPuzzle.topic}</span>
                  </div>
                  <span className="font-mono tabular-nums">
                    Câu {puzzleIdx + 1} / {puzzles.length}
                  </span>
                </div>

                {/* Crisp Monospace C++ Snippet */}
                <pre className="rounded-lg bg-[#1A1917] text-[#F2EFE9] border border-[#2D2B28] p-4 text-[13px] leading-relaxed font-mono overflow-x-auto">
                  <code>{currentPuzzle.code}</code>
                </pre>

                <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Đoạn code C++ trên sẽ in ra kết quả nào?
                </p>

                {/* 3 Quick-Guess Options */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {currentPuzzle.options.map((opt, idx) => {
                    const isSelected = chosenOptionForCurrent === idx;
                    const isCorrectOption = idx === currentPuzzle.correctIndex;

                    let buttonStyle =
                      'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#23211E] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#EAE5DC]';
                    if (hasAnsweredCurrentPuzzle) {
                      if (isCorrectOption) {
                        buttonStyle =
                          'border-[#3F6B4E] dark:border-[#7EA88B] bg-[#EEF5F0] dark:bg-[#1E2B23] text-[#1D402B] dark:text-[#D5ECD9]';
                      } else if (isSelected) {
                        buttonStyle =
                          'border-[#B45309] dark:border-[#D97706] bg-[#FEF6EE] dark:bg-[#2B2219] text-[#7C2D12] dark:text-[#FCD9B6]';
                      } else {
                        buttonStyle =
                          'border-[#EAE6DE] dark:border-[#2A2825] bg-[#FAF9F6]/60 dark:bg-[#1C1B19]/60 text-stone-500 dark:text-stone-400 opacity-75';
                      }
                    }

                    const letter = ['A', 'B', 'C'][idx];
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={hasAnsweredCurrentPuzzle}
                        onClick={() => handleSelectPuzzleOption(idx)}
                        className={`min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${buttonStyle} ${
                          hasAnsweredCurrentPuzzle ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono text-sm font-medium truncate">
                          <span className="opacity-65 mr-1.5">{letter}.</span>
                          {opt}
                        </span>
                        {hasAnsweredCurrentPuzzle && isCorrectOption && (
                          <Check className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Immediate "À há!" Feedback Box */}
                {hasAnsweredCurrentPuzzle && (
                  <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2E2B27] bg-[#FAF8F4] dark:bg-[#23211E] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {isCurrentPuzzleCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3F6B4E] dark:text-[#86B394] shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-[#B45309] dark:text-[#E5A952] shrink-0" />
                      )}
                      <span>
                        {isCurrentPuzzleCorrect
                          ? `À há! Chuẩn xác rồi ${anhLower} ơi`
                          : `À há! Điểm tinh tế nằm ngay đây`}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-stone-700 dark:text-stone-300">
                      {currentPuzzle.ahaLine1}
                    </p>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-stone-600 dark:text-stone-300">
                      {currentPuzzle.ahaLine2}
                    </p>

                    {puzzleIdx < puzzles.length - 1 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setPuzzleIdx((prev) => prev + 1);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] underline underline-offset-4 hover:opacity-80 cursor-pointer"
                        >
                          <span>Thử thêm câu {puzzleIdx + 2}/{puzzles.length}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STAGE 2: ÔN NHANH THẺ NHỚ                                     */}
            {/* ------------------------------------------------------------- */}
            {stage === 1 && (
              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300">
                  <div className="inline-flex items-center gap-1.5 font-medium">
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                      {currentCard?.isMistakeCard
                        ? 'Ưu tiên từ sổ lỗi sai & thẻ hay quên'
                        : 'Ôn nhẹ thẻ trọng tâm'}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums">
                    Đã ôn {reviewedCardIds.length} / {reviewCards.length} thẻ
                  </span>
                </div>

                {allCardsDone ? (
                  <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2E2B27] bg-[#FAF8F4] dark:bg-[#23211E] p-6 text-center space-y-2">
                    <CheckCircle2 className="w-6 h-6 mx-auto text-[#3F6B4E] dark:text-[#86B394]" />
                    <p className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Gọn gàng quá! {userName} vừa ôn xong {reviewCards.length} thẻ nhớ.
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-300">
                      Mình sang chặng cuối để ghi lại 1 dòng dấu ấn và tưới Cây Tri Thức nhé.
                    </p>
                  </div>
                ) : (
                  currentCard && (
                    <div className="space-y-4">
                      {/* Interactive Flip Card Surface */}
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setIsCardFlipped((prev) => !prev);
                        }}
                        className="w-full min-h-[176px] rounded-xl border border-[#E6E2DA] dark:border-[#2E2B27] bg-[#FAF8F4] dark:bg-[#23211E] hover:border-[#C8C2B6] dark:hover:border-[#46423D] p-5 sm:p-6 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300">
                          <span>
                            Thẻ {cardIdx + 1} / {reviewCards.length} ·{' '}
                            {isCardFlipped ? 'Đáp án' : 'Câu hỏi'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium">
                            <RotateCw className="w-3 h-3" />
                            <span>{isCardFlipped ? 'Xem lại mặt trước' : 'Bấm để lật'}</span>
                          </span>
                        </div>

                        {!isCardFlipped ? (
                          <div className="my-auto py-2">
                            <p className="text-base sm:text-lg font-editorial font-medium leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
                              {currentCard.front}
                            </p>
                          </div>
                        ) : (
                          <div className="my-auto py-1 space-y-3">
                            <p className="text-sm sm:text-[15px] leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
                              {currentCard.back}
                            </p>
                            {currentCard.example && (
                              <pre className="rounded-md bg-[#1A1917] text-[#F2EFE9] px-3 py-2 text-xs font-mono overflow-x-auto">
                                <code>{currentCard.example}</code>
                              </pre>
                            )}
                          </div>
                        )}
                      </button>

                      {/* 3 Self-Assessment Buttons */}
                      {isCardFlipped ? (
                        <div className="grid grid-cols-3 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleRateCurrentCard(1)}
                            className="min-h-[42px] px-3 py-2 rounded-lg border border-[#E6D3C7] dark:border-[#4A332A] bg-[#FDF6F2] dark:bg-[#2A201D] text-xs sm:text-sm font-medium text-[#8C3B23] dark:text-[#F0B49E] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                          >
                            Chưa nhớ
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRateCurrentCard(2)}
                            className="min-h-[42px] px-3 py-2 rounded-lg border border-[#E6DEC8] dark:border-[#453D29] bg-[#FCF9F0] dark:bg-[#28241B] text-xs sm:text-sm font-medium text-[#7A5B1C] dark:text-[#E8CE8E] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                          >
                            Tạm ổn
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRateCurrentCard(3)}
                            className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFE0D4] dark:border-[#2C4234] bg-[#F1F7F3] dark:bg-[#1D2A22] text-xs sm:text-sm font-medium text-[#2A593C] dark:text-[#9FD0B0] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                          >
                            Nhớ rõ
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              playSoftTap();
                              setIsCardFlipped(true);
                            }}
                            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#FAF8F4] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                          >
                            Lật xem đáp án
                          </button>
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STAGE 3: GHI 1 DÒNG DẤU ẤN                                    */}
            {/* ------------------------------------------------------------- */}
            {stage === 2 && (
              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-300">
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Nhật ký 1 dòng giữ nhịp</span>
                  </div>
                  <label
                    htmlFor="guided-breakthrough-input"
                    className="block text-base sm:text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    Hôm nay {anhLower} vỡ ra điều gì?
                  </label>
                  <p className="text-xs text-stone-600 dark:text-stone-300">
                    Chỉ cần một câu ngắn gọn cũng đủ để chốt lại phiên học hôm nay thật đẹp.
                  </p>
                </div>

                {/* Single-line input with soft typing sound */}
                <input
                  ref={breakthroughInputRef}
                  id="guided-breakthrough-input"
                  type="text"
                  value={breakthroughText}
                  onChange={(e) => setBreakthroughText(e.target.value)}
                  onKeyDown={(e) => {
                    playTypingKeySound(e.key);
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleFinishSession();
                    }
                  }}
                  placeholder={`Ví dụ: Hôm nay ${anhLower} hiểu rõ vì sao phải dùng 1LL khi nhân hai số int...`}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#DDD7CC] dark:border-[#34312D] bg-[#FAF9F6] dark:bg-[#171614] text-sm text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] transition-colors"
                />

                {/* Optional Topic Selector */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-stone-600 dark:text-stone-300">Chủ đề:</span>
                  {BREAKTHROUGH_TAGS.map((tag) => {
                    const active = selectedTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setSelectedTag(tag);
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#23211E] text-stone-700 dark:text-stone-300 hover:border-[#C8C2B6]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                {/* 3 Quick-Click Suggestions */}
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                    Hoặc chạm nhanh một gợi ý từ {emCap}:
                  </p>
                  <div className="space-y-2">
                    {BREAKTHROUGH_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setBreakthroughText(suggestion);
                          breakthroughInputRef.current?.focus();
                        }}
                        className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#2C2A27] bg-[#FAF8F4] dark:bg-[#22201D] hover:border-[#C8C2B6] dark:hover:border-[#46423D] text-xs sm:text-[13px] text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed transition-colors cursor-pointer"
                      >
                        “{suggestion}”
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Footer Action Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-stone-600 dark:text-stone-300">
                {stage === 0 && 'Đoán nhanh để làm nóng não, không áp lực điểm số.'}
                {stage === 1 && 'Chạm thẻ để lật đáp án, xong lúc nào mình sang chặng kế.'}
                {stage === 2 && `Lưu dấu ấn sẽ tự động tưới Cây Tri Thức của ${anhLower}.`}
              </p>

              <div className="flex items-center gap-2.5 ml-auto">
                {stage < 2 ? (
                  <button
                    type="button"
                    onClick={() => handleGoToStage((stage + 1) as SessionStageIndex)}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Sang chặng tiếp →</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishSession}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3F6B4E] text-[#FAF9F6] dark:bg-[#7EA88B] dark:text-[#141312] text-sm font-medium hover:opacity-92 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Hoàn thành phiên &amp; Tưới Cây Tri Thức 🌱</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

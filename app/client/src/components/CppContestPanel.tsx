import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Eye,
  Flag,
  Play,
  RotateCcw,
  ShieldAlert,
  Timer,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CppArenaDifficulty, CppArenaProblem } from '../data/cppPracticeArenaData';
import { CodeVerdict } from '../types';
import { CppCodeHighlightPreview } from './CppCodeEditor';
import { InlineMathText } from './MarkdownRenderer';

export type ContestFormatId = '60m' | '90m';

export interface ContestFormatConfig {
  id: ContestFormatId;
  title: string;
  durationMinutes: number;
  maxScore: number;
  distribution: CppArenaDifficulty[];
  summaryLabel: string;
}

export const CONTEST_FORMATS: Record<ContestFormatId, ContestFormatConfig> = {
  '60m': {
    id: '60m',
    title: 'Đề 60 phút',
    durationMinutes: 60,
    maxScore: 300,
    distribution: ['easy', 'medium', 'hard'],
    summaryLabel: '3 bài: 1 Dễ · 1 Vừa · 1 Khó',
  },
  '90m': {
    id: '90m',
    title: 'Đề 90 phút',
    durationMinutes: 90,
    maxScore: 400,
    distribution: ['easy', 'medium', 'medium', 'hard'],
    summaryLabel: '4 bài: 1 Dễ · 2 Vừa · 1 Khó',
  },
};

export interface ContestProblemSlot {
  label: string; // A, B, C, D
  problemId: string;
  title: string;
  difficulty: CppArenaDifficulty;
  bestScore: number; // 0..100
  bestPassed: number;
  totalTests: number;
  lastVerdict?: CodeVerdict;
  attempts: number;
}

export interface ActiveContestSession {
  id: string;
  format: ContestFormatId;
  startedAt: number; // epoch ms
  endsAt: number; // epoch ms
  durationSeconds: number;
  maxScore: number;
  slots: ContestProblemSlot[];
  activeSlotIndex: number;
}

export interface ContestHistoryRecord {
  id: string;
  dateStr: string; // YYYY-MM-DD (used to sync with Heatmap 365)
  finishedAt: string; // ISO string
  format: ContestFormatId;
  durationSeconds: number;
  elapsedSeconds: number;
  totalScore: number;
  maxScore: number;
  acCount: number;
  partialCount: number;
  slots: ContestProblemSlot[];
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Picks problems matching the requested difficulty distribution, prioritizing
 * unsolved problems from the 45+ problem bank before falling back to solved ones.
 */
export function pickContestProblems(
  allProblems: CppArenaProblem[],
  solvedSet: Set<string>,
  format: ContestFormatId
): ContestProblemSlot[] {
  const config = CONTEST_FORMATS[format];
  const usedIds = new Set<string>();
  const labels = ['A', 'B', 'C', 'D'];
  const slots: ContestProblemSlot[] = [];

  for (let i = 0; i < config.distribution.length; i++) {
    const diff = config.distribution[i];
    const unsolvedMatch = shuffleArray(
      allProblems.filter(
        (p) => p.difficulty === diff && !solvedSet.has(p.id) && !usedIds.has(p.id)
      )
    );
    const solvedMatch = shuffleArray(
      allProblems.filter(
        (p) => p.difficulty === diff && solvedSet.has(p.id) && !usedIds.has(p.id)
      )
    );
    const fallbackAny = shuffleArray(allProblems.filter((p) => !usedIds.has(p.id)));
    const picked = unsolvedMatch[0] || solvedMatch[0] || fallbackAny[0];
    if (!picked) continue;
    usedIds.add(picked.id);
    slots.push({
      label: labels[i] || String(i + 1),
      problemId: picked.id,
      title: picked.title,
      difficulty: picked.difficulty,
      bestScore: 0,
      bestPassed: 0,
      totalTests: picked.testCases.length,
      attempts: 0,
    });
  }

  return slots;
}

export function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, Math.floor(secondsLeft));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatElapsedVietnamese(elapsedSeconds: number): string {
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  if (mins === 0) return `${secs} giây`;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

export function evaluateContestFeedback(record: ContestHistoryRecord): string {
  const ratio = record.maxScore > 0 ? record.totalScore / record.maxScore : 0;
  if (ratio >= 0.95) {
    return 'Phong độ đỉnh cao! Bạn làm chủ gần trọn vẹn cả cấu trúc đề và xử lý tốt các test biên dưới áp lực thời gian.';
  }
  if (ratio >= 0.7) {
    return 'Kết quả rất vững vàng! Hãy rà soát nhanh bài khó hoặc các test bị thiếu để tối ưu độ phức tạp và lên mức điểm tuyệt đối.';
  }
  if (ratio >= 0.4) {
    return 'Khởi đầu ổn định với điểm thành phần tốt. Bạn nên xem lời giải chuẩn của các bài chưa AC để nhận ra bẫy tràn số hoặc tối ưu thuật toán.';
  }
  return 'Kỳ thi thử giúp lộ rõ vùng kiến thức cần củng cố. Hãy mở lời giải từng bài bên dưới, nắm ý tưởng cốt lõi rồi luyện lại ở chế độ tự do nhé!';
}

function diffShortLabel(diff: CppArenaDifficulty): { label: string; cls: string } {
  if (diff === 'easy') return { label: 'Dễ', cls: 'text-emerald-700 dark:text-emerald-300' };
  if (diff === 'hard') return { label: 'Khó', cls: 'text-rose-700 dark:text-rose-300' };
  return { label: 'Vừa', cls: 'text-amber-800 dark:text-amber-300' };
}

function formatHistoryDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const yr = dt.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yr}`;
}

// ============================================================================
// 1. Active Contest Bar (shown pinned above the 2-column workspace during exam)
// ============================================================================
export interface ActiveContestBarProps {
  session: ActiveContestSession;
  remainingSeconds: number;
  onSelectSlot: (index: number) => void;
  onFinishContest: () => void;
}

export const ActiveContestBar: React.FC<ActiveContestBarProps> = ({
  session,
  remainingSeconds,
  onSelectSlot,
  onFinishContest,
}) => {
  const [confirmingFinish, setConfirmingFinish] = useState(false);

  const totalScore = session.slots.reduce((acc, s) => acc + s.bestScore, 0);
  const acCount = session.slots.filter((s) => s.bestScore === 100).length;
  const isCritical = remainingSeconds <= 120;
  const isWarning = !isCritical && remainingSeconds <= 600;

  return (
    <section className="rounded-xl border border-[#D8D3C8] dark:border-[#35322D] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Thi thử Contest · {CONTEST_FORMATS[session.format].title}</span>
          </div>

          <span aria-hidden="true" className="text-[#C8C2B8] dark:text-[#44403C]">
            ·
          </span>

          <div
            className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-2.5 py-1 rounded-lg border ${
              isCritical
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/45 text-rose-800 dark:text-rose-200'
                : isWarning
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/45 text-amber-900 dark:text-amber-200'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
            }`}
          >
            <Timer className="w-3.5 h-3.5 shrink-0" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>

          <div className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
            Điểm hiện tại:{' '}
            <span className="font-bold text-[#1C1917] dark:text-[#F2EFE9]">
              {totalScore}/{session.maxScore}
            </span>{' '}
            · AC {acCount}/{session.slots.length}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {confirmingFinish ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#57534E] dark:text-[#A8A29E] mr-1">
                Kết thúc &amp; chấm điểm ngay?
              </span>
              <button
                type="button"
                onClick={() => setConfirmingFinish(false)}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] text-xs font-medium text-[#57534E] dark:text-[#A8A29E] hover:bg-[#F5F2EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
              >
                Tiếp tục làm
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingFinish(false);
                  onFinishContest();
                }}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Xác nhận nộp bài</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingFinish(true)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Nộp bài thi</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Problem Switcher A / B / C (/ D) */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          session.slots.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } gap-2 pt-2 border-t border-[#EFECE6] dark:border-[#282623]`}
      >
        {session.slots.map((slot, idx) => {
          const active = idx === session.activeSlotIndex;
          const isAc = slot.bestScore === 100;
          const isPartial = slot.bestScore > 0 && slot.bestScore < 100;
          const diff = diffShortLabel(slot.difficulty);
          return (
            <button
              key={slot.problemId}
              type="button"
              onClick={() => onSelectSlot(idx)}
              className={`text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer min-w-0 ${
                active
                  ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF8F4] dark:bg-[#262420]'
                  : isAc
                    ? 'border-emerald-300/80 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-emerald-950/20 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/35'
                    : isPartial
                      ? 'border-amber-300/80 dark:border-amber-900/60 bg-amber-50/45 dark:bg-amber-950/20 hover:bg-amber-50/80'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#191816] hover:bg-[#FAF9F6] dark:hover:bg-[#22201D]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono font-bold text-[#1C1917] dark:text-[#F2EFE9]">
                    Bài {slot.label}
                  </span>
                  <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                  <span className={`font-medium ${diff.cls}`}>{diff.label}</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 font-mono font-semibold ${
                    isAc
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isPartial
                        ? 'text-amber-800 dark:text-amber-300'
                        : slot.attempts > 0
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-[#8A837A]'
                  }`}
                >
                  {isAc && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  {!isAc && slot.attempts > 0 && !isPartial && (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {slot.attempts === 0 ? 'Chưa nộp' : `${slot.bestScore}/100`}
                  </span>
                </span>
              </div>
              <p className="mt-1 text-xs text-[#44403C] dark:text-[#D6D0C6] line-clamp-1">
                {slot.title}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

// ============================================================================
// 2. Contest Lobby & Past Contests History
// ============================================================================
export interface ContestLobbyProps {
  allProblems: CppArenaProblem[];
  solvedSet: Set<string>;
  history: ContestHistoryRecord[];
  onStartContest: (format: ContestFormatId) => void;
  onViewSummary: (record: ContestHistoryRecord) => void;
  onDeleteHistoryRecord: (recordId: string) => void;
}

export const ContestLobby: React.FC<ContestLobbyProps> = ({
  allProblems,
  solvedSet,
  history,
  onStartContest,
  onViewSummary,
  onDeleteHistoryRecord,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<ContestFormatId>('60m');

  const unsolvedEasy = allProblems.filter(
    (p) => p.difficulty === 'easy' && !solvedSet.has(p.id)
  ).length;
  const unsolvedMed = allProblems.filter(
    (p) => p.difficulty === 'medium' && !solvedSet.has(p.id)
  ).length;
  const unsolvedHard = allProblems.filter(
    (p) => p.difficulty === 'hard' && !solvedSet.has(p.id)
  ).length;

  return (
    <div className="space-y-5">
      {/* Start Mock Contest Card */}
      <section className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            Chế độ Thi thử Lập trình chuẩn phòng thi · Bốc đề ngẫu nhiên từ kho {allProblems.length} bài (ưu tiên bài chưa AC)
          </p>
          <h3 className="text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Chọn cấu trúc đề Thi thử Contest
          </h3>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
            Chấm điểm tỷ lệ theo từng test case (100 điểm/bài). Trong giờ thi, Gợi ý và Lời giải chuẩn sẽ được tạm khóa cho tới khi bạn nộp bài.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(['60m', '90m'] as ContestFormatId[]).map((fmtId) => {
            const cfg = CONTEST_FORMATS[fmtId];
            const active = selectedFormat === fmtId;
            return (
              <button
                key={fmtId}
                type="button"
                onClick={() => setSelectedFormat(fmtId)}
                className={`text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-2 ${
                  active
                    ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF8F4] dark:bg-[#262420]'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/60 dark:bg-[#161513] hover:bg-[#FAF9F6] dark:hover:bg-[#201E1B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    {cfg.title}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                    Tối đa {cfg.maxScore} điểm
                  </span>
                </div>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{cfg.summaryLabel}</p>
                <p className="text-[11.5px] text-[#6B655E] dark:text-[#9B958C]">
                  {fmtId === '60m'
                    ? 'Phù hợp luyện tốc độ xử lý đề giữa kỳ, kiểm tra nhanh phản xạ thuật toán.'
                    : 'Mô phỏng trọn vẹn đề thi học kỳ / Olympic sinh viên với 2 bài mức Vừa.'}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFECE6] dark:border-[#282623]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Kho bài chưa AC sẵn có: {unsolvedEasy} Dễ · {unsolvedMed} Vừa · {unsolvedHard} Khó
            </span>
          </div>

          <button
            type="button"
            onClick={() => onStartContest(selectedFormat)}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Bắt đầu Thi thử ({CONTEST_FORMATS[selectedFormat].title})</span>
          </button>
        </div>
      </section>

      {/* Past Contests History */}
      <section className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Lịch sử các kỳ Contest đã thi ({history.length})
          </h3>
          <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            Tự đồng bộ ngày thi vào Nhiệt học 365
          </span>
        </div>

        {history.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCD7CD] dark:border-[#34322E] px-4 py-7 text-center space-y-1.5">
            <Trophy className="w-5 h-5 mx-auto text-[#8A837A]" />
            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Chưa có kỳ Contest nào được lưu
            </p>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
              Hãy chọn đề 60 phút hoặc 90 phút ở trên để bắt đầu kỳ thi thử đầu tiên của bạn.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE6] dark:divide-[#282623] border border-[#E6E2DA] dark:border-[#2D2B28] rounded-lg overflow-hidden">
            {history.map((rec) => {
              const pct = rec.maxScore > 0 ? Math.round((rec.totalScore / rec.maxScore) * 100) : 0;
              return (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#FAF9F6]/65 dark:bg-[#161513] hover:bg-[#F5F2EC]/80 dark:hover:bg-[#1E1C19] transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {CONTEST_FORMATS[rec.format].title}
                      </span>
                      <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {rec.totalScore}/{rec.maxScore} điểm ({pct}%)
                      </span>
                      <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                      <span className="text-[#57534E] dark:text-[#A8A29E]">
                        {rec.acCount} AC{rec.partialCount > 0 ? ` · ${rec.partialCount} điểm thành phần` : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Làm trong {formatElapsedVietnamese(rec.elapsedSeconds)}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatHistoryDate(rec.finishedAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewSummary(rec)}
                      className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F2EC] dark:hover:bg-[#252320] cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem tổng kết &amp; lời giải</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHistoryRecord(rec.id)}
                      aria-label="Xóa kỳ thi này khỏi lịch sử"
                      title="Xóa bản ghi này"
                      className="w-8 h-8 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] inline-flex items-center justify-center text-[#8A837A] hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// 3. Contest Summary Report (shown upon submission or opening past contest)
// ============================================================================
export interface ContestSummaryViewProps {
  record: ContestHistoryRecord;
  problemMap: Map<string, CppArenaProblem>;
  onBackToLobby: () => void;
  onStartNewContest: (format: ContestFormatId) => void;
  onOpenProblemInPractice: (problemId: string) => void;
}

export const ContestSummaryView: React.FC<ContestSummaryViewProps> = ({
  record,
  problemMap,
  onBackToLobby,
  onStartNewContest,
  onOpenProblemInPractice,
}) => {
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const pct = record.maxScore > 0 ? Math.round((record.totalScore / record.maxScore) * 100) : 0;
  const feedback = evaluateContestFeedback(record);

  return (
    <section className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-5">
      {/* Header & Score Overview */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EFECE6] dark:border-[#282623]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Bảng tổng kết Thi thử Contest · {CONTEST_FORMATS[record.format].title}</span>
            <span aria-hidden="true">·</span>
            <span>{formatHistoryDate(record.finishedAt)}</span>
          </div>
          <h3 className="text-xl font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Đạt {record.totalScore}/{record.maxScore} điểm ({pct}%)
          </h3>
          <p className="text-xs sm:text-[13px] text-[#57534E] dark:text-[#A8A29E] max-w-2xl leading-relaxed">
            {feedback}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToLobby}
            className="min-h-[38px] px-3.5 py-2 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] text-xs font-medium text-[#44403C] dark:text-[#D6D0C6] hover:bg-[#F5F2EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
          >
            Về sảnh Contest
          </button>
          <button
            type="button"
            onClick={() => onStartNewContest(record.format)}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thi đề mới ({CONTEST_FORMATS[record.format].title})</span>
          </button>
        </div>
      </div>

      {/* 4-Column Compact Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] p-3.5 space-y-1">
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Tổng điểm</p>
          <p className="text-lg font-mono font-bold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
            {record.totalScore}
            <span className="text-xs font-normal text-[#6B655E] dark:text-[#9B958C]">
              /{record.maxScore}
            </span>
          </p>
        </div>

        <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] p-3.5 space-y-1">
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Thời gian làm</p>
          <p className="text-lg font-mono font-bold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
            {formatElapsedVietnamese(record.elapsedSeconds)}
          </p>
        </div>

        <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] p-3.5 space-y-1">
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Bài AC hoàn chỉnh</p>
          <p className="text-lg font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {record.acCount}/{record.slots.length}
          </p>
        </div>

        <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] p-3.5 space-y-1">
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Đạt điểm thành phần</p>
          <p className="text-lg font-mono font-bold tabular-nums text-amber-800 dark:text-amber-300">
            {record.partialCount} bài
          </p>
        </div>
      </div>

      {/* Per-Problem Breakdown & Solution Review */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Chi tiết từng bài &amp; Mở xem lời giải chuẩn
        </h4>

        <div className="space-y-2">
          {record.slots.map((slot) => {
            const prob = problemMap.get(slot.problemId);
            const diff = diffShortLabel(slot.difficulty);
            const isAc = slot.bestScore === 100;
            const isPartial = slot.bestScore > 0 && slot.bestScore < 100;
            const openSol = Boolean(expandedSolutions[slot.problemId]);

            return (
              <div
                key={slot.problemId}
                className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#161513] overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <span className="font-mono font-bold text-[#1C1917] dark:text-[#F2EFE9]">
                        Bài {slot.label}
                      </span>
                      <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                      <span className={`font-medium ${diff.cls}`}>{diff.label}</span>
                      <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-semibold ${
                          isAc
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : isPartial
                              ? 'text-amber-800 dark:text-amber-300'
                              : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {isAc ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : isPartial ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {slot.bestScore}/100 ({slot.bestPassed}/{slot.totalTests} test)
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                      <span className="text-[#6B655E] dark:text-[#9B958C]">
                        {slot.attempts} lần nộp
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      {slot.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {prob && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSolutions((prev) => ({
                            ...prev,
                            [slot.problemId]: !prev[slot.problemId],
                          }))
                        }
                        className="min-h-[32px] inline-flex items-center gap-1 px-3 py-1 rounded-md border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F2EC] dark:hover:bg-[#252320] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{openSol ? 'Ẩn lời giải' : 'Xem lời giải chuẩn'}</span>
                        {openSol ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenProblemInPractice(slot.problemId)}
                      className="min-h-[32px] inline-flex items-center gap-1 px-3 py-1 rounded-md border border-indigo-300/85 dark:border-indigo-800/70 bg-indigo-50/75 dark:bg-indigo-950/35 text-xs font-semibold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/55 cursor-pointer whitespace-nowrap"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Luyện lại bài này</span>
                    </button>
                  </div>
                </div>

                {openSol && prob && (
                  <div className="border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312] p-4 space-y-2.5">
                    <div className="text-xs text-[#44403C] dark:text-[#D6D0C6]">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] mr-1">
                        Độ phức tạp chuẩn:
                      </span>
                      <InlineMathText text={prob.complexity} />
                    </div>
                    {prob.hints[0] && (
                      <div className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] mr-1">
                          Ý tưởng chính:
                        </span>
                        <InlineMathText text={prob.hints[0]} />
                      </div>
                    )}
                    <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#1A1917] p-3">
                      <CppCodeHighlightPreview code={prob.solutionCode} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

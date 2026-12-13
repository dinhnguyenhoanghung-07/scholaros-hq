import React from 'react';
import { Eye, Lightbulb, ShieldCheck } from 'lucide-react';
import { AskTrapButton } from '../learning/AskTrapButton';
import { playSoftTap } from '../../utils/audio';

export interface HintLadderProps {
  onAskTutor?: () => void;
  tiers: [string, string, string];
  revealedCount: number;
  onRevealNext: () => void;
  solutionVisible: boolean;
  onToggleSolution: () => void;
}

const TIER_LABELS = [
  'Nấc 1 · Hướng tư duy (Miễn phí)',
  'Nấc 2 · Khung giả mã (Pseudocode)',
  'Nấc 3 · Soi bẫy test biên',
];

export const HintLadder: React.FC<HintLadderProps> = ({
  onAskTutor,
  tiers,
  revealedCount,
  onRevealNext,
  solutionVisible,
  onToggleSolution,
}) => {
  return (
    <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/45 dark:bg-amber-950/20 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-950 dark:text-amber-100">
          <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Gợi ý 3 nấc (Không trừ Streak)</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[#6B655E] dark:text-[#9B958C]">
          <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
          <span>
            {revealedCount === 0 && !solutionVisible
              ? 'Đang tự giải độc lập'
              : solutionVisible
                ? 'Đã mở đáp án mẫu'
                : `Đang mở Nấc ${revealedCount}/3`}
          </span>
        </span>
      </div>

      {revealedCount > 0 && (
        <div className="space-y-1.5">
          {tiers.slice(0, revealedCount).map((text, idx) => (
            <div
              key={idx}
              className="px-2.5 py-2 rounded-lg border border-amber-200/70 dark:border-amber-800/50 bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#292524] dark:text-[#E5E0D8] space-y-0.5"
            >
              <p className="text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                {TIER_LABELS[idx]}
              </p>
              <p className="leading-relaxed whitespace-pre-line">{text}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {onAskTutor && <AskTrapButton onAsk={onAskTutor} />}
        {revealedCount < 3 && (
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onRevealNext();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-400/80 dark:border-amber-700/70 bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer"
          >
            <Lightbulb className="w-3 h-3" />
            <span>Mở gợi ý {revealedCount + 1}/3</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playSoftTap();
            onToggleSolution();
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
        >
          <Eye className="w-3 h-3" />
          <span>{solutionVisible ? 'Ẩn lời giải mẫu' : 'Xem lời giải mẫu (riêng)'}</span>
        </button>
      </div>
    </div>
  );
};

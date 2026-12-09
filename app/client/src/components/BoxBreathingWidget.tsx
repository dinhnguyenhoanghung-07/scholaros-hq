import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { playSoftTap, playSuccessChime } from '../utils/audio';

interface BoxBreathingWidgetProps {
  /** Compact mode for GlobalStudyDock popover; default false for Focus Studio Ultra */
  compact?: boolean;
  /** Optional total duration in seconds (defaults to 60s = 5 full 4-4-4 cycles) */
  durationSeconds?: number;
  /** Optional callback when a 60s breathing session finishes */
  onComplete?: () => void;
}

type BreathPhaseId = 'inhale' | 'hold' | 'exhale';

interface BreathPhaseMeta {
  id: BreathPhaseId;
  label: string;
  cue: string;
  scale: number;
  ringColor: string;
  glowBg: string;
}

// 4-4-4 Box / Triangle Calm Breathing (4s Hít vào · 4s Giữ hơi · 4s Thở ra = 12s / nhịp, 5 nhịp = 60s)
const BREATH_PHASES: BreathPhaseMeta[] = [
  {
    id: 'inhale',
    label: 'Hít vào chậm',
    cue: 'Hít sâu bằng mũi, thả lỏng vai',
    scale: 1.0,
    ringColor: 'stroke-[#3F6B4E] dark:stroke-[#7EA88B]',
    glowBg: 'bg-[#3F6B4E]/12 dark:bg-[#7EA88B]/18',
  },
  {
    id: 'hold',
    label: 'Giữ nhẹ nhàng',
    cue: 'Giữ hơi êm, để tâm trí lắng lại',
    scale: 1.0,
    ringColor: 'stroke-amber-600 dark:stroke-amber-400',
    glowBg: 'bg-amber-500/12 dark:bg-amber-400/16',
  },
  {
    id: 'exhale',
    label: 'Thở ra đều',
    cue: 'Thở ra chậm rãi, buông hết căng thẳng',
    scale: 0.62,
    ringColor: 'stroke-[#57524C] dark:stroke-[#A6A096]',
    glowBg: 'bg-stone-500/10 dark:bg-stone-400/14',
  },
];

const PHASE_SECONDS = 4;
const CYCLE_SECONDS = PHASE_SECONDS * BREATH_PHASES.length; // 12s

export const BoxBreathingWidget: React.FC<BoxBreathingWidgetProps> = ({
  compact = false,
  durationSeconds = 60,
  onComplete,
}) => {
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= durationSeconds) {
          setRunning(false);
          setFinished(true);
          playSuccessChime();
          onComplete?.();
          return durationSeconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, durationSeconds, onComplete]);

  const secInCycle = elapsedSec % CYCLE_SECONDS;
  const phaseIndex = Math.floor(secInCycle / PHASE_SECONDS) % BREATH_PHASES.length;
  const phase = BREATH_PHASES[phaseIndex];
  const phaseCountdown = PHASE_SECONDS - (secInCycle % PHASE_SECONDS);
  const remainingTotal = Math.max(0, durationSeconds - elapsedSec);
  const overallProgress = Math.min(100, Math.round((elapsedSec / Math.max(1, durationSeconds)) * 100));

  const circleSize = compact ? 116 : 148;
  const radius = compact ? 48 : 62;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - overallProgress / 100);

  const handleToggle = () => {
    playSoftTap();
    if (finished || elapsedSec >= durationSeconds) {
      setElapsedSec(0);
      setFinished(false);
      setRunning(true);
      return;
    }
    setRunning((v) => !v);
  };

  const handleReset = () => {
    playSoftTap();
    setRunning(false);
    setElapsedSec(0);
    setFinished(false);
  };

  // Smooth CSS scale target (GPU transform only)
  const orbScale = !running
    ? 0.72
    : phase.id === 'inhale'
      ? 1.0
      : phase.id === 'hold'
        ? 1.0
        : 0.62;

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Wind className="w-4 h-4 text-[#3F6B4E] dark:text-[#7EA88B] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Hít thở hồi não 4-4-4
              </h3>
              <p className="text-xs text-[#6B655E] dark:text-[#A6A096]">
                4s hít · 4s giữ · 4s thở · 60 giây nạp lại sự tỉnh táo
              </p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#6B655E] dark:text-[#A6A096] shrink-0">
            {remainingTotal}s
          </span>
        </div>
      )}

      {/* Breathing Visual Ring + Expanding/Contracting Orb */}
      <div className="flex flex-col items-center justify-center py-1">
        <div
          className="relative flex items-center justify-center"
          style={{ width: circleSize, height: circleSize }}
        >
          {/* Outer 60s progress SVG ring */}
          <svg
            width={circleSize}
            height={circleSize}
            viewBox={`0 0 ${circleSize} ${circleSize}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={circleSize / 2}
              cy={circleSize / 2}
              r={radius}
              fill="none"
              strokeWidth={compact ? 3 : 3.5}
              className="stroke-[#EAE6DE] dark:stroke-[#2A2825]"
            />
            <circle
              cx={circleSize / 2}
              cy={circleSize / 2}
              r={radius}
              fill="none"
              strokeWidth={compact ? 3 : 3.5}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className={`${phase.ringColor} transition-[stroke-dashoffset] duration-700 ease-out`}
            />
          </svg>

          {/* Animated inner breathing orb */}
          <div
            className={`absolute inset-3 rounded-full ${phase.glowBg} border border-[#3F6B4E]/25 dark:border-[#7EA88B]/30 flex flex-col items-center justify-center text-center transition-transform ease-in-out`}
            style={{
              transform: `scale(${orbScale})`,
              transitionDuration: running ? '3800ms' : '450ms',
            }}
          />

          {/* Crisp centered phase label + 4s countdown */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
            {finished ? (
              <>
                <span className="text-xs font-semibold text-[#3F6B4E] dark:text-[#86B394]">
                  Tỉnh táo rồi ✨
                </span>
                <span className="text-[11px] text-[#6B655E] dark:text-[#A6A096] mt-0.5">
                  Đủ 60 giây
                </span>
              </>
            ) : (
              <>
                <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {running ? phase.label : 'Thở 4-4-4'}
                </span>
                <span className="text-lg font-mono font-medium tabular-nums text-[#1C1917] dark:text-[#F2EFE9] leading-tight mt-0.5">
                  {running ? `${phaseCountdown}s` : `${remainingTotal}s`}
                </span>
              </>
            )}
          </div>
        </div>

        <p className="mt-2 text-xs text-center text-[#6B655E] dark:text-[#A6A096] min-h-[18px]">
          {finished
            ? 'Nhịp tim và hơi thở đã dịu lại — sẵn sàng quay về bài học.'
            : running
              ? phase.cue
              : 'Nhấn Bắt đầu để thả lỏng não trong 60 giây.'}
        </p>

        {/* Step Indicator */}
        <div className="mt-2 flex items-center gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
          {BREATH_PHASES.map((bp, idx) => {
            const active = running && phaseIndex === idx;
            return (
              <React.Fragment key={bp.id}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span
                  className={
                    active
                      ? 'font-semibold text-[#1C1917] dark:text-[#F2EFE9]'
                      : ''
                  }
                >
                  {bp.id === 'inhale' ? 'Hít 4s' : bp.id === 'hold' ? 'Giữ 4s' : 'Thở 4s'}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
        >
          {running ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          <span>{running ? 'Tạm dừng' : finished ? 'Thở lại 60s' : 'Bắt đầu thở'}</span>
        </button>

        {(elapsedSec > 0 || running) && (
          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] active:scale-[0.98] transition-all cursor-pointer"
            title="Đặt lại nhịp thở"
            aria-label="Đặt lại nhịp thở"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

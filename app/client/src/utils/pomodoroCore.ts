import type { DomainId } from '../types';
import type { AmbientSoundType } from './audio';

export type PomodoroPhase = 'focus' | 'short_break' | 'long_break' | 'flow';

export type AutoCyclePresetId = '25-5' | '45-10' | '50-10' | 'custom';

export interface AutoCyclePreset {
  id: Exclude<AutoCyclePresetId, 'custom'>;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsPerCycle: number;
  label: string;
  compactLabel: string;
  longBreakSummary: string;
}

export const AUTO_CYCLE_PRESETS: AutoCyclePreset[] = [
  {
    id: '25-5',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsPerCycle: 4,
    label: '25p Học ↔ 5p Nghỉ',
    compactLabel: '25↔5',
    longBreakSummary: '4 phiên → Nghỉ dài 15p',
  },
  {
    id: '45-10',
    focusMinutes: 45,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    sessionsPerCycle: 3,
    label: '45p Học ↔ 10p Nghỉ',
    compactLabel: '45↔10',
    longBreakSummary: '3 phiên → Nghỉ dài 20p',
  },
  {
    id: '50-10',
    focusMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    sessionsPerCycle: 3,
    label: '50p Học ↔ 10p Nghỉ',
    compactLabel: '50↔10',
    longBreakSummary: '3 phiên → Nghỉ dài 20p',
  },
];

export interface PendingPhaseTransition {
  kind: 'to_break' | 'to_focus';
  nextPhase: 'short_break' | 'long_break' | 'focus';
  nextMinutes: number;
  completedCycleCount: number;
  nextSessionIndex: number;
  sessionsPerCycle: number;
  secondsRemaining: number;
}

export interface LastCompletedFocusInfo {
  id: string;
  minutes: number;
  domain: DomainId;
  note: string;
  linkedTaskId?: string | null;
  linkedTaskTitle?: string | null;
  linkedSubjectTitle?: string | null;
  distractionCount: number;
  completedAt: string;
  taskMarkedDone?: boolean;
}

export interface PomodoroState {
  phase: PomodoroPhase;
  focusMinutes: number;
  totalPhaseSeconds: number;
  secondsLeft: number;
  elapsedSeconds: number;
  activeStudySeconds?: number;
  isRunning: boolean;
  cycleCompleted: number;
  distractionCount: number;
  domain: DomainId;
  sessionNote: string;
  linkedTaskId: string | null;
  linkedSubjectId: string | null;
  lastCompleted: LastCompletedFocusInfo | null;
  ambientSound: AmbientSoundType;
  ambientVolume: number;
  autoCycleEnabled: boolean;
  autoCyclePresetId: AutoCyclePresetId;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsPerCycle: number;
  pendingTransition: PendingPhaseTransition | null;
}

export function getAutoCycleSummaryLabel(pomodoro: PomodoroState): {
  full: string;
  compact: string;
  currentSessionNum: number;
  sessionsPerCycle: number;
} {
  const sessionsPerCycle = Math.max(1, pomodoro.sessionsPerCycle || 4);
  const ratio = `${pomodoro.focusMinutes}↔${pomodoro.shortBreakMinutes}`;
  const prefix = pomodoro.autoCycleEnabled ? '🔁' : '⏸️';

  if (pomodoro.phase === 'flow') {
    return {
      full: '⏱️ Flow Đếm xuôi · Tự do không tự cắt phiên',
      compact: 'Flow · Tự do',
      currentSessionNum: Math.min(sessionsPerCycle, (pomodoro.cycleCompleted % sessionsPerCycle) + 1),
      sessionsPerCycle,
    };
  }

  if (pomodoro.phase === 'short_break' || pomodoro.phase === 'long_break') {
    const nextSessionNum =
      pomodoro.phase === 'long_break' || pomodoro.cycleCompleted >= sessionsPerCycle
        ? 1
        : pomodoro.cycleCompleted + 1;
    const breakText =
      pomodoro.phase === 'long_break'
        ? `Nghỉ dài ${pomodoro.longBreakMinutes}p`
        : `Nghỉ ${pomodoro.shortBreakMinutes}p`;
    return {
      full: `${prefix} ${ratio} · ${breakText} · Tiếp: Học #${nextSessionNum}/${sessionsPerCycle}`,
      compact: `${prefix} ${ratio} · ${pomodoro.phase === 'long_break' ? 'Nghỉ dài' : 'Nghỉ ngắn'}`,
      currentSessionNum: nextSessionNum,
      sessionsPerCycle,
    };
  }

  const currentSessionNum = Math.min(
    sessionsPerCycle,
    (pomodoro.cycleCompleted % sessionsPerCycle) + 1
  );
  const nextBreakText =
    currentSessionNum >= sessionsPerCycle
      ? `Nghỉ dài ${pomodoro.longBreakMinutes}p`
      : `Nghỉ ${pomodoro.shortBreakMinutes}p`;
  return {
    full: `${prefix} ${ratio} · Phiên ${currentSessionNum}/${sessionsPerCycle} · Tiếp: ${nextBreakText}`,
    compact: `${prefix} ${ratio} · #${currentSessionNum}/${sessionsPerCycle}`,
    currentSessionNum,
    sessionsPerCycle,
  };
}

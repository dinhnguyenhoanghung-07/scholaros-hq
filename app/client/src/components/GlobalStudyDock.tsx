import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Headphones,
  Maximize2,
  MessageCircleHeart,
  Music2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Scissors,
  SkipBack,
  SkipForward,
  StickyNote,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  AUTO_CYCLE_PRESETS,
  AutoCyclePresetId,
  PomodoroState,
  getAutoCycleSummaryLabel,
} from '../utils/pomodoroCore';
import { BoxBreathingWidget } from './BoxBreathingWidget';
import {
  AudioPrefs,
  COMPLETION_CHIME_OPTIONS,
  CUSTOM_AUDIO_ENDED_EVENT,
  CompletionChimeVoiceId,
  STUDY_MUSIC_TRACK_LABELS,
  StudyAudioState,
  StudyMusicTrack,
  TICK_VOICE_OPTIONS,
  TickVoiceId,
  getAudioPrefs,
  getStudyAudioState,
  loadCustomAudioFile,
  playCompletionChime,
  playSecondTick,
  playSoftTap,
  resumeAudioContext,
  seekCustomAudio,
  setCustomAudioLoop,
  setCustomAudioVolume,
  setMusicVolume,
  startStudyMusic,
  stopStudyMusic,
  subscribeAudioPrefs,
  subscribeStudyAudio,
  toggleCustomAudio,
  toggleStudyAudioPlayback,
  updateAudioPrefs,
} from '../utils/audio';
import {
  audioBase64ToBlob,
  listMusicTracks,
  subscribeMusicLibrary,
  type MusicTrackRecord,
} from '../utils/musicHistoryStorage';
import { formatSecondsTimer } from '../utils/helpers';

const DOCK_COLLAPSE_STORAGE_KEY = 'scholaros_global_study_dock_v1';
const QUICK_PRESETS = [15, 25, 45, 50] as const;
const BUILTIN_TRACK_IDS: Array<Exclude<StudyMusicTrack, 'none'>> = [
  'lofi-rhodes',
  'rain-piano',
  'deep-ambient',
  'library-acoustic',
];

type DockPopoverId = 'none' | 'scratchpad' | 'breathing' | 'audio';

interface DockCollapsePrefs {
  desktop?: boolean;
  mobile?: boolean;
}

function loadDockCollapsePrefs(): DockCollapsePrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DOCK_COLLAPSE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as DockCollapsePrefs;
  } catch {
    return {};
  }
}

function saveDockCollapsePrefs(prefs: DockCollapsePrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DOCK_COLLAPSE_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage write restriction
  }
}

function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

interface GlobalStudyDockProps {
  activeTab?: string;
  pomodoro: PomodoroState;
  scratchpad: string;
  companionName: string;
  onTogglePlayPause: () => void;
  onResetTimer: () => void;
  onSelectFocusPreset: (minutes: number) => void;
  onToggleAutoCycle: () => void;
  onSelectAutoCyclePreset: (presetId: Exclude<AutoCyclePresetId, 'custom'>) => void;
  onTransitionPrimaryAction: () => void;
  onTransitionSecondaryAction: () => void;
  onTransitionStop: () => void;
  onChangeScratchpad: (text: string) => void;
  onSaveScratchpadToNote: () => void;
  onOpenFocusFullscreen: () => void;
  onOpenFocusMusicStudio: () => void;
  onOpenTutorDrawer: () => void;
  onStartRegionCapture?: () => void;
  onCollapsedChange?: (collapsed: boolean) => void;
}

const MOBILE_AUTO_COLLAPSE_TABS = new Set<string>([
  'tutor',
  'subjects',
  'quiz',
  'flashcards',
  'skills',
]);

function shouldMobileAutoCollapseDock(tab?: string): boolean {
  return Boolean(tab && MOBILE_AUTO_COLLAPSE_TABS.has(tab));
}

export const GlobalStudyDock: React.FC<GlobalStudyDockProps> = ({
  activeTab,
  pomodoro,
  scratchpad,
  companionName,
  onTogglePlayPause,
  onResetTimer,
  onSelectFocusPreset,
  onToggleAutoCycle,
  onSelectAutoCyclePreset,
  onTransitionPrimaryAction,
  onTransitionSecondaryAction,
  onTransitionStop,
  onChangeScratchpad,
  onSaveScratchpadToNote,
  onOpenFocusFullscreen,
  onOpenFocusMusicStudio,
  onOpenTutorDrawer,
  onStartRegionCapture,
  onCollapsedChange,
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(() => isMobileViewport());
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const mobile = isMobileViewport();
    if (mobile && shouldMobileAutoCollapseDock(activeTab)) return true;
    const prefs = loadDockCollapsePrefs();
    if (mobile) {
      return typeof prefs.mobile === 'boolean' ? prefs.mobile : true;
    }
    return typeof prefs.desktop === 'boolean' ? prefs.desktop : false;
  });

  const [openPopover, setOpenPopover] = useState<DockPopoverId>('none');
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => getAudioPrefs());
  const [studyAudio, setStudyAudio] = useState<StudyAudioState>(() => getStudyAudioState());
  const [libraryTracks, setLibraryTracks] = useState<MusicTrackRecord[]>([]);
  const [activeLibraryTrackId, setActiveLibraryTrackId] = useState<string | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  // Load user-created Lyria music tracks from IndexedDB and keep in sync live
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void listMusicTracks()
        .then((rows) => {
          if (alive) setLibraryTracks(rows);
        })
        .catch(() => {});
    };
    refresh();
    const unsub = subscribeMusicLibrary(refresh);
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const playLibraryTrack = (track: MusicTrackRecord) => {
    try {
      const blob = audioBase64ToBlob(track.audioBase64, track.mimeType || 'audio/mpeg');
      const file = new File([blob], track.title, { type: track.mimeType || 'audio/mpeg' });
      const ok = loadCustomAudioFile(file, true);
      if (ok) {
        setActiveLibraryTrackId(track.id);
      }
    } catch {
      // ignore invalid audio payload
    }
  };

  const stepLibraryTrack = (delta: 1 | -1) => {
    if (libraryTracks.length === 0) return;
    const curIdx = libraryTracks.findIndex(
      (t) => t.id === activeLibraryTrackId || t.title === studyAudio.customFileName
    );
    const nextIdx =
      curIdx === -1
        ? 0
        : (curIdx + delta + libraryTracks.length) % libraryTracks.length;
    playLibraryTrack(libraryTracks[nextIdx]);
  };

  // Auto-advance to the next Lyria track when current song ends and loop is OFF
  useEffect(() => {
    const onEnded = () => {
      if (libraryTracks.length <= 1) return;
      if (!activeLibraryTrackId && !studyAudio.customFileName) return;
      stepLibraryTrack(1);
    };
    window.addEventListener(CUSTOM_AUDIO_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(CUSTOM_AUDIO_ENDED_EVENT, onEnded);
  });

  // Auto-collapse GlobalStudyDock into compact corner pill whenever user opens study/quiz/tutor routes on mobile (< 768px)
  useEffect(() => {
    if (isMobile && shouldMobileAutoCollapseDock(activeTab)) {
      setCollapsed(true);
      setOpenPopover('none');
    }
  }, [isMobile, activeTab]);

  useEffect(() => {
    const onResize = () => {
      const nextMobile = isMobileViewport();
      setIsMobile((prevMobile) => {
        if (prevMobile !== nextMobile) {
          const prefs = loadDockCollapsePrefs();
          const nextCollapsed = nextMobile
            ? shouldMobileAutoCollapseDock(activeTab)
              ? true
              : typeof prefs.mobile === 'boolean'
                ? prefs.mobile
                : true
            : typeof prefs.desktop === 'boolean'
              ? prefs.desktop
              : false;
          setCollapsed(nextCollapsed);
        }
        return nextMobile;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeTab]);

  useEffect(() => {
    onCollapsedChange?.(collapsed);
  }, [collapsed, onCollapsedChange]);

  useEffect(() => {
    const unsubPrefs = subscribeAudioPrefs(setAudioPrefs);
    const unsubAudio = subscribeStudyAudio(setStudyAudio);
    return () => {
      unsubPrefs();
      unsubAudio();
    };
  }, []);

  // Close popover on Escape or outside click
  useEffect(() => {
    if (openPopover === 'none') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover('none');
    };
    const handlePointer = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenPopover('none');
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handlePointer);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handlePointer);
    };
  }, [openPopover]);

  const handleToggleCollapse = () => {
    playSoftTap();
    setCollapsed((prev) => {
      const next = !prev;
      const existing = loadDockCollapsePrefs();
      if (isMobile) {
        saveDockCollapsePrefs({ ...existing, mobile: next });
      } else {
        saveDockCollapsePrefs({ ...existing, desktop: next });
      }
      if (next) setOpenPopover('none');
      return next;
    });
  };

  const handleToggleTick = () => {
    const next = !audioPrefs.pomodoroTickEnabled;
    updateAudioPrefs({ pomodoroTickEnabled: next });
    if (next) {
      playSecondTick(true, true);
    } else {
      playSoftTap();
    }
  };

  const handleSelectTickVoice = (voice: TickVoiceId) => {
    updateAudioPrefs({ tickVoice: voice, pomodoroTickEnabled: true });
    playSecondTick(true, true, voice);
  };

  const handleToggleCompletionChime = () => {
    const next = !audioPrefs.completionChimeEnabled;
    updateAudioPrefs({ completionChimeEnabled: next });
    if (next) {
      playCompletionChime('focus_done', { force: true });
    } else {
      playSoftTap();
    }
  };

  const handleSelectChimeVoice = (voice: CompletionChimeVoiceId) => {
    updateAudioPrefs({ completionChimeVoice: voice, completionChimeEnabled: true });
    playCompletionChime('focus_done', { force: true, voiceOverride: voice });
  };

  const handleQuickMusicToggle = () => {
    playSoftTap();
    if (studyAudio.isPlaying) {
      toggleStudyAudioPlayback();
    } else if (studyAudio.hasSession) {
      toggleStudyAudioPlayback();
    } else {
      startStudyMusic('lofi-rhodes', studyAudio.musicVolume);
    }
  };

  const displaySeconds =
    pomodoro.phase === 'flow' ? pomodoro.elapsedSeconds : pomodoro.secondsLeft;
  const formattedClock = formatSecondsTimer(displaySeconds);
  const phaseLabel =
    pomodoro.phase === 'flow'
      ? 'Flow'
      : pomodoro.phase === 'short_break'
        ? 'Nghỉ ngắn'
        : pomodoro.phase === 'long_break'
          ? 'Nghỉ dài'
          : 'Focus';

  const currentVoiceMeta =
    TICK_VOICE_OPTIONS.find((v) => v.id === audioPrefs.tickVoice) || TICK_VOICE_OPTIONS[0];
  const currentChimeMeta =
    COMPLETION_CHIME_OPTIONS.find((v) => v.id === audioPrefs.completionChimeVoice) ||
    COMPLETION_CHIME_OPTIONS[0];
  const autoCycleSummary = getAutoCycleSummaryLabel(pomodoro);
  const pendingTransition = pomodoro.pendingTransition;

  const renderFloatingTransitionBanner = () => {
    if (!pendingTransition) return null;
    const isToBreak = pendingTransition.kind === 'to_break';
    const breakLabel =
      pendingTransition.nextPhase === 'long_break'
        ? `Nghỉ dài ${pendingTransition.nextMinutes}p`
        : `Nghỉ ngắn ${pendingTransition.nextMinutes}p`;
    const msg = isToBreak
      ? `Tuyệt vời! Tự chuyển sang ${breakLabel} sau ${pendingTransition.secondsRemaining}s...`
      : `Hết giờ nghỉ rồi! Chuẩn bị vào Phiên học #${pendingTransition.nextSessionIndex} sau ${pendingTransition.secondsRemaining}s...`;
    const pct = Math.max(0, Math.min(100, (pendingTransition.secondsRemaining / 5) * 100));

    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto mb-2 w-full max-w-xl rounded-2xl border border-[#3F6B4E]/45 dark:border-[#7EA88B]/45 bg-[#FFFFFF]/96 dark:bg-[#1A1A18]/96 backdrop-blur-md shadow-[0_10px_28px_rgba(28,25,23,0.16)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] overflow-hidden"
      >
        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums leading-snug">
              {msg}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                resumeAudioContext();
                onTransitionPrimaryAction();
              }}
              className="px-2.5 py-1 rounded-lg bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312] text-[11px] font-medium hover:opacity-92 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
            >
              {isToBreak ? 'Nghỉ ngay' : 'Học ngay'}
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                resumeAudioContext();
                onTransitionSecondaryAction();
              }}
              className="px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
            >
              {isToBreak ? 'Bỏ qua nghỉ' : 'Nghỉ thêm 2p'}
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onTransitionStop();
              }}
              className="px-2 py-1 rounded-lg text-[11px] font-medium text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
            >
              Dừng
            </button>
          </div>
        </div>
        <div className="h-1 w-full bg-[#3F6B4E]/15 dark:bg-[#7EA88B]/20">
          <div
            className="h-full bg-[#3F6B4E] dark:bg-[#7EA88B] transition-[width] duration-700 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  // Focus Studio Ultra already provides full Pomodoro controls; hide bottom dock on Focus tab
  if (activeTab === 'focus') {
    return null;
  }

  // Collapsed Pill Mode (Desktop bottom-center of active workspace or Mobile compact corner pill)
  if (collapsed) {
    const isMobileCompactPill = isMobile && shouldMobileAutoCollapseDock(activeTab);
    return (
      <div
        ref={dockRef}
        className={`fixed ${
          isMobileCompactPill
            ? 'bottom-[74px] right-2.5 left-auto'
            : 'bottom-[76px] right-3 left-auto'
        } md:top-auto md:left-1/2 md:right-auto md:-translate-x-1/2 md:absolute md:bottom-3.5 z-30 pointer-events-none flex flex-col items-end md:items-center`}
        role="region"
        aria-label="Bảng dưới học tập thu gọn"
      >
        <div className="pointer-events-auto w-auto flex flex-col items-end md:items-center">
          {renderFloatingTransitionBanner()}
          <div className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full border border-[#E2DDD4] dark:border-[#32302C] bg-[#FFFFFF]/94 dark:bg-[#1A1A18]/94 backdrop-blur-md shadow-[0_6px_22px_rgba(28,25,23,0.12)] dark:shadow-[0_8px_26px_rgba(0,0,0,0.48)]">
            <button
              type="button"
              onClick={handleToggleCollapse}
              title={`Mở rộng Bảng dưới học tập · ${autoCycleSummary.full}`}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer whitespace-nowrap"
            >
              <span aria-hidden="true">
                {pomodoro.phase === 'short_break' || pomodoro.phase === 'long_break' ? '☕' : '⏱️'}
              </span>
              <span>{formattedClock}</span>
              {!isMobileCompactPill && (
                <span className="text-[10px] font-sans font-medium text-[#6B655E] dark:text-[#A6A096]">
                  · {autoCycleSummary.compact}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                resumeAudioContext();
                onTogglePlayPause();
              }}
              aria-label={pomodoro.isRunning ? 'Tạm dừng đồng hồ' : 'Bắt đầu đồng hồ'}
              title={pomodoro.isRunning ? 'Tạm dừng' : 'Bắt đầu'}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full inline-flex items-center justify-center transition-all active:scale-[0.95] cursor-pointer ${
                pomodoro.isRunning
                  ? 'bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312]'
                  : 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
              }`}
            >
              {pomodoro.isRunning ? (
                <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              ) : (
                <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleCollapse}
              aria-label="Mở rộng Bảng điều khiển học tập"
              title="Mở rộng"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full inline-flex items-center justify-center text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262420] transition-colors cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={dockRef}
      className="fixed bottom-[70px] inset-x-2.5 max-w-[calc(100vw-1.25rem)] md:absolute md:inset-x-auto md:bottom-3.5 md:left-1/2 md:-translate-x-1/2 md:w-fit md:max-w-[calc(100%-1.5rem)] z-[50] pointer-events-none flex flex-col items-center"
      role="region"
      aria-label="Bảng dưới học tập toàn hệ thống"
    >
      {/* Floating 5-Second Auto-Cycle Transition Banner above Dock */}
      {renderFloatingTransitionBanner()}

      {/* Contextual Popovers anchored directly above the dock */}
      {openPopover === 'scratchpad' && (
        <div className="pointer-events-auto mb-2 w-full max-w-md rounded-2xl border border-[#E2DDD4] dark:border-[#32302C] bg-[#FFFFFF]/98 dark:bg-[#1A1A18]/98 backdrop-blur-md shadow-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <StickyNote className="w-4 h-4 text-[#57524C] dark:text-[#B5AFA5] shrink-0" />
              <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                Nháp nhanh (tự lưu cục bộ)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpenPopover('none')}
              className="p-1 rounded-md text-[#6B655E] hover:text-[#1C1917] dark:text-[#9B958C] dark:hover:text-[#F2EFE9] cursor-pointer"
              aria-label="Đóng nháp nhanh"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            value={scratchpad}
            onChange={(e) => onChangeScratchpad(e.target.value)}
            rows={4}
            placeholder="Ghi nhanh ý tưởng, đoạn code C++ hoặc việc chợt nhớ mà không cần rời bài đang học..."
            className="w-full rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] px-3 py-2.5 text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
              Đồng bộ chung với Giấy nháp Focus
            </span>
            <div className="flex items-center gap-2">
              {scratchpad.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onSaveScratchpadToNote();
                    setOpenPopover('none');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  Lưu thành Ghi chú
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {openPopover === 'breathing' && (
        <div className="pointer-events-auto mb-2 w-full max-w-xs rounded-2xl border border-[#E2DDD4] dark:border-[#32302C] bg-[#FFFFFF]/98 dark:bg-[#1A1A18]/98 backdrop-blur-md shadow-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              🧘 Hít thở thư giãn 4-4-4 (60s)
            </span>
            <button
              type="button"
              onClick={() => setOpenPopover('none')}
              className="p-1 rounded-md text-[#6B655E] hover:text-[#1C1917] dark:text-[#9B958C] dark:hover:text-[#F2EFE9] cursor-pointer"
              aria-label="Đóng hộp thở 4-4-4"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <BoxBreathingWidget compact durationSeconds={60} />
        </div>
      )}

      {openPopover === 'audio' && (
        <div className="pointer-events-auto mb-2 w-full max-w-sm rounded-2xl border border-[#E2DDD4] dark:border-[#32302C] bg-[#FFFFFF]/98 dark:bg-[#1A1A18]/98 backdrop-blur-md shadow-2xl p-4 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Chuông báo, Luân phiên &amp; Âm thanh
            </span>
            <button
              type="button"
              onClick={() => setOpenPopover('none')}
              className="p-1 rounded-md text-[#6B655E] hover:text-[#1C1917] dark:text-[#9B958C] dark:hover:text-[#F2EFE9] cursor-pointer"
              aria-label="Đóng bảng âm thanh nhanh"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Auto-Cycle Pomodoro Toggle & 3 Rhythm Presets */}
          <div className="space-y-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                <Repeat className="w-3.5 h-3.5 shrink-0" />
                <span>Tự động luân phiên Học ↔ Nghỉ</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  onToggleAutoCycle();
                }}
                aria-pressed={pomodoro.autoCycleEnabled}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  pomodoro.autoCycleEnabled
                    ? 'bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312]'
                    : 'bg-[#F3F1EC] dark:bg-[#24221F] text-[#6B655E] dark:text-[#A6A096]'
                }`}
              >
                {pomodoro.autoCycleEnabled ? 'Đang BẬT' : 'Đang TẮT'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {AUTO_CYCLE_PRESETS.map((pkg) => {
                const active = pomodoro.phase !== 'flow' && pomodoro.autoCyclePresetId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onSelectAutoCyclePreset(pkg.id);
                    }}
                    title={`${pkg.label} (${pkg.longBreakSummary})`}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-sans font-medium tabular-nums transition-all cursor-pointer truncate ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    {pkg.compactLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
              {autoCycleSummary.full}
            </p>
          </div>

          {/* Completion Chime 3-Voice Selector & Independent Volume */}
          <div className="space-y-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                Báo xong phiên ({currentChimeMeta.shortLabel})
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => playCompletionChime('focus_done', { force: true })}
                  className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                  title="Nghe thử chuông kết thúc"
                >
                  🔔 Nghe thử
                </button>
                <button
                  type="button"
                  onClick={handleToggleCompletionChime}
                  aria-pressed={audioPrefs.completionChimeEnabled}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    audioPrefs.completionChimeEnabled
                      ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'bg-[#F3F1EC] dark:bg-[#24221F] text-[#6B655E] dark:text-[#A6A096]'
                  }`}
                >
                  {audioPrefs.completionChimeEnabled ? 'BẬT' : 'TẮT'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {COMPLETION_CHIME_OPTIONS.map((chime) => {
                const active = audioPrefs.completionChimeVoice === chime.id;
                return (
                  <button
                    key={chime.id}
                    type="button"
                    onClick={() => handleSelectChimeVoice(chime.id)}
                    title={chime.description}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer truncate ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    {chime.emoji} {chime.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 pt-0.5">
              <Bell className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#A6A096] shrink-0" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={audioPrefs.completionChimeVolume}
                onChange={(e) => updateAudioPrefs({ completionChimeVolume: Number(e.target.value) })}
                onMouseUp={() => playCompletionChime('focus_done', { force: true })}
                onTouchEnd={() => playCompletionChime('focus_done', { force: true })}
                aria-label="Âm lượng chuông báo kết thúc"
                className="flex-1 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
              />
              <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                {Math.round(audioPrefs.completionChimeVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Ticking Voice & Independent Volume */}
          <div className="space-y-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Tiếng tích-tắc ({currentVoiceMeta.shortLabel})
              </span>
              <button
                type="button"
                onClick={handleToggleTick}
                aria-pressed={audioPrefs.pomodoroTickEnabled}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  audioPrefs.pomodoroTickEnabled
                    ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'bg-[#F3F1EC] dark:bg-[#24221F] text-[#6B655E] dark:text-[#A6A096]'
                }`}
              >
                {audioPrefs.pomodoroTickEnabled ? 'Đang BẬT' : 'Đang TẮT'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {TICK_VOICE_OPTIONS.map((v) => {
                const active = audioPrefs.tickVoice === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectTickVoice(v.id)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer truncate ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    {v.emoji} {v.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 pt-0.5">
              <Volume2 className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#A6A096] shrink-0" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={audioPrefs.tickVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateAudioPrefs({ tickVolume: val, pomodoroTickEnabled: val > 0 });
                }}
                onMouseUp={() => playSecondTick(true, true)}
                onTouchEnd={() => playSecondTick(true, true)}
                aria-label="Âm lượng tiếng tích-tắc"
                className="flex-1 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
              />
              <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                {Math.round(audioPrefs.tickVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Background Study Music Quick Selector & Volume (built-in + user-created Lyria tracks unified!) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                Nhạc nền: {studyAudio.trackLabel}
              </span>
              <button
                type="button"
                onClick={handleQuickMusicToggle}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-medium cursor-pointer whitespace-nowrap"
              >
                {studyAudio.isPlaying ? (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-current" />
                    <span>Phát nhạc</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {BUILTIN_TRACK_IDS.map((trackId) => {
                const isPlayingThis =
                  studyAudio.isMusicPlaying && studyAudio.activeTrack === trackId;
                return (
                  <button
                    key={trackId}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      if (isPlayingThis) {
                        stopStudyMusic();
                      } else {
                        setActiveLibraryTrackId(null);
                        startStudyMusic(trackId, studyAudio.musicVolume);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-medium transition-all cursor-pointer truncate ${
                      isPlayingThis
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    {STUDY_MUSIC_TRACK_LABELS[trackId]}
                  </button>
                );
              })}

              {libraryTracks.map((track) => {
                const isActiveTrack =
                  activeLibraryTrackId === track.id ||
                  studyAudio.customFileName === track.title;
                const isPlayingThis = isActiveTrack && studyAudio.isCustomPlaying;
                return (
                  <button
                    key={track.id}
                    type="button"
                    title={`${track.title} (${track.mode === 'clip' ? '30s' : 'Full'}) — bấm để ${isPlayingThis ? 'tạm dừng' : 'phát nền'}`}
                    onClick={() => {
                      playSoftTap();
                      if (isActiveTrack) {
                        toggleCustomAudio();
                      } else {
                        playLibraryTrack(track);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 min-w-0 ${
                      isPlayingThis
                        ? 'border-amber-600 bg-amber-600 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#141312]'
                        : isActiveTrack
                          ? 'border-amber-500/80 bg-amber-50/85 text-amber-950 dark:border-amber-500/70 dark:bg-amber-950/35 dark:text-amber-100'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    <Music2 className="w-3 h-3 shrink-0" />
                    <span className="truncate">{track.title}</span>
                  </button>
                );
              })}
            </div>

            {libraryTracks.length > 0 && studyAudio.customFileName && (
              <div className="space-y-1.5 pt-0.5">
                {studyAudio.customDuration > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C] w-8">
                      {formatSecondsTimer(Math.floor(studyAudio.customCurrentTime))}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, studyAudio.customDuration)}
                      step={0.5}
                      value={Math.min(studyAudio.customCurrentTime, studyAudio.customDuration)}
                      onChange={(e) => seekCustomAudio(Number(e.target.value))}
                      aria-label="Tua nhạc đang phát"
                      className="flex-1 accent-amber-600 dark:accent-amber-400 cursor-pointer"
                    />
                    <span className="text-[10px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C] w-8 text-right">
                      {formatSecondsTimer(Math.floor(studyAudio.customDuration))}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      stepLibraryTrack(-1);
                    }}
                    title="Bài trước"
                    aria-label="Bài nhạc trước"
                    className="p-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                  >
                    <SkipBack className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setCustomAudioLoop(!studyAudio.customLoop);
                    }}
                    aria-pressed={studyAudio.customLoop}
                    title={studyAudio.customLoop ? 'Lặp lại 1 bài: BẬT' : 'Tự chuyển bài tiếp theo'}
                    className={`p-1 rounded-md border text-[10px] cursor-pointer ${
                      studyAudio.customLoop
                        ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    <Repeat className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      stepLibraryTrack(1);
                    }}
                    title="Bài tiếp theo"
                    aria-label="Bài nhạc tiếp theo"
                    className="p-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                  >
                    <SkipForward className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-0.5">
              <Headphones className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#A6A096] shrink-0" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={studyAudio.customFileName && studyAudio.isCustomPlaying ? studyAudio.customVolume : studyAudio.musicVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setMusicVolume(v);
                  setCustomAudioVolume(v);
                }}
                aria-label="Âm lượng nhạc nền"
                className="flex-1 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
              />
              <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                {Math.round(
                  (studyAudio.customFileName && studyAudio.isCustomPlaying
                    ? studyAudio.customVolume
                    : studyAudio.musicVolume) * 100
                )}%
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setOpenPopover('none');
                onOpenFocusMusicStudio();
              }}
              className="w-full py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#57524C] dark:text-[#B5AFA5] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
            >
              Mở Nhạc AI Lyria 4 &amp; Lớp thiên nhiên trong Focus →
            </button>
          </div>
        </div>
      )}

      {/* Main Floating Glass Study Dock Bar — responsive inside main workspace without overflowing sidebar or right edge */}
      <div className="pointer-events-auto w-full md:w-auto max-w-full flex flex-wrap md:flex-nowrap items-center justify-between md:justify-start gap-1 sm:gap-1.5 xl:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border border-[#E2DDD4] dark:border-[#32302C] bg-[#FFFFFF]/95 dark:bg-[#161E2E]/96 backdrop-blur-md shadow-[0_8px_28px_rgba(28,25,23,0.11)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.48)] overflow-x-auto no-scrollbar">
        {/* Zone 1: Live Timer + Compact Auto-Cycle Label + Play/Pause + Reset */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div
            className="flex items-center gap-1.5 pl-2.5 pr-1.5"
            title={
              pomodoro.sessionNote
                ? `${autoCycleSummary.full} · Mục tiêu: ${pomodoro.sessionNote}`
                : `${autoCycleSummary.full} · ${phaseLabel}`
            }
          >
            <span className="text-sm font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] tracking-tight whitespace-nowrap">
              {formattedClock}
            </span>
            <span className="hidden 2xl:inline text-[11px] font-sans text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap tabular-nums">
              {autoCycleSummary.full}
            </span>
            <span className="hidden xl:inline 2xl:hidden text-[11px] font-sans text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap tabular-nums">
              {autoCycleSummary.compact}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              resumeAudioContext();
              onTogglePlayPause();
            }}
            aria-label={pomodoro.isRunning ? 'Tạm dừng đồng hồ' : 'Bắt đầu đồng hồ'}
            title={pomodoro.isRunning ? 'Tạm dừng' : 'Bắt đầu tập trung'}
            className={`h-8 px-2 xl:px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-medium active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer ${
              pomodoro.isRunning
                ? 'bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312]'
                : 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
            }`}
          >
            {pomodoro.isRunning ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            )}
            <span className="hidden xl:inline">
              {pomodoro.isRunning ? 'Tạm dừng' : 'Bắt đầu'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onResetTimer();
            }}
            aria-label="Đặt lại đồng hồ"
            title="Đặt lại đồng hồ"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-[#E6E2DA] dark:border-[#2E2D29] text-[#57524C] dark:text-[#B5AFA5] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.97] transition-all cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hairline Separator */}
        <span
          className="hidden lg:block w-px h-5 bg-[#E6E2DA] dark:bg-[#2E2D29] shrink-0"
          aria-hidden="true"
        />

        {/* Zone 2: Quick Minute Presets (15p · 25p · 45p · 50p) */}
        <div
          className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#24221F] shrink-0"
          role="group"
          aria-label="Chọn nhanh thời lượng Focus"
        >
          {QUICK_PRESETS.map((mins) => {
            const active = pomodoro.phase === 'focus' && pomodoro.focusMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  playSoftTap();
                  onSelectFocusPreset(mins);
                }}
                aria-pressed={active}
                className={`px-1.5 xl:px-2 py-1 rounded-md text-[11px] font-sans font-medium tabular-nums transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-semibold shadow-xs'
                    : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {mins}p
              </button>
            );
          })}
        </div>

        {/* Hairline Separator */}
        <span
          className="hidden lg:block w-px h-5 bg-[#E6E2DA] dark:bg-[#2E2D29] shrink-0"
          aria-hidden="true"
        />

        {/* Zone 3: Ticking Toggle + Quick Background Music */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleTick}
            aria-pressed={audioPrefs.pomodoroTickEnabled}
            title={`Tiếng tích-tắc (${currentVoiceMeta.label} · ${Math.round(audioPrefs.tickVolume * 100)}%) — bấm để bật/tắt`}
            className={`h-8 px-2 rounded-lg border text-xs inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
              audioPrefs.pomodoroTickEnabled
                ? 'border-[#1C1917] bg-[#1C1917]/10 dark:border-amber-400/60 dark:bg-amber-950/50 text-[#1C1917] dark:text-amber-100 font-medium'
                : 'border-[#E6E2DA] dark:border-[#2E384B] text-[#6B655E] dark:text-[#CBD5E1] hover:bg-[#F3F1EC] dark:hover:bg-[#1E293B]'
            }`}
          >
            <span aria-hidden="true">🕰️</span>
            <span className="hidden xl:inline">Tích-tắc</span>
          </button>

          <div className="inline-flex items-center rounded-lg border border-[#E6E2DA] dark:border-[#2E2D29] overflow-hidden">
            <button
              type="button"
              onClick={handleQuickMusicToggle}
              aria-pressed={studyAudio.isPlaying}
              title={
                studyAudio.isPlaying
                  ? `Tạm dừng nhạc nền (${studyAudio.trackLabel})`
                  : `Phát nhanh nhạc nền (${studyAudio.trackLabel})`
              }
              className={`h-8 px-2 inline-flex items-center gap-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                studyAudio.isPlaying
                  ? 'bg-[#3F6B4E]/12 dark:bg-[#7EA88B]/18 text-[#244731] dark:text-[#A9D1B5] font-medium'
                  : 'text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden 2xl:inline max-w-[92px] truncate">
                {studyAudio.isPlaying ? studyAudio.trackLabel : 'Nhạc nền'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setOpenPopover((v) => (v === 'audio' ? 'none' : 'audio'));
              }}
              aria-expanded={openPopover === 'audio'}
              aria-label="Chỉnh âm lượng nhạc và tiếng tích-tắc"
              title="Chỉnh âm lượng & chất âm"
              className={`h-8 px-1.5 border-l border-[#E6E2DA] dark:border-[#2E2D29] inline-flex items-center justify-center transition-colors cursor-pointer ${
                openPopover === 'audio'
                  ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                  : 'text-[#6B655E] dark:text-[#A6A096] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
              }`}
            >
              {studyAudio.musicVolume <= 0.01 && !audioPrefs.pomodoroTickEnabled ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Hairline Separator */}
        <span
          className="hidden lg:block w-px h-5 bg-[#E6E2DA] dark:bg-[#2E2D29] shrink-0"
          aria-hidden="true"
        />

        {/* Zone 4: 1-Tap Utilities (Nháp nhanh · Thở 4-4-4 · Zen Focus · Hỏi Em · Collapse) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setOpenPopover((v) => (v === 'scratchpad' ? 'none' : 'scratchpad'));
            }}
            aria-expanded={openPopover === 'scratchpad'}
            title="Nháp nhanh tự lưu ngay tại chỗ"
            className={`h-8 px-2 rounded-lg border text-xs inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
              openPopover === 'scratchpad'
                ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                : 'border-[#E6E2DA] dark:border-[#2E2D29] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
            }`}
          >
            <span aria-hidden="true">📝</span>
            <span className="hidden xl:inline">Nháp</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setOpenPopover((v) => (v === 'breathing' ? 'none' : 'breathing'));
            }}
            aria-expanded={openPopover === 'breathing'}
            title="Vòng thở thư giãn 4-4-4 (60 giây)"
            className={`h-8 px-2 rounded-lg border text-xs inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
              openPopover === 'breathing'
                ? 'border-[#3F6B4E] bg-[#3F6B4E] text-white dark:border-[#7EA88B] dark:bg-[#7EA88B] dark:text-[#141312]'
                : 'border-[#E6E2DA] dark:border-[#2E2D29] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
            }`}
          >
            <Wind className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">Thở 4-4-4</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setOpenPopover('none');
              onOpenFocusFullscreen();
            }}
            title="Mở Focus Toàn màn hình (Zen Focus)"
            aria-label="Mở Focus Toàn màn hình"
            className="w-8 h-8 rounded-lg border border-[#E6E2DA] dark:border-[#2E2D29] inline-flex items-center justify-center text-[#57524C] dark:text-[#B5AFA5] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors cursor-pointer shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {onStartRegionCapture && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setOpenPopover('none');
                onStartRegionCapture();
              }}
              title="Khoanh vùng chỗ chưa hiểu để hỏi Em (Alt+S)"
              aria-label="Khoanh vùng hỏi Em"
              className="w-8 h-8 rounded-lg border border-amber-400/75 dark:border-amber-700/70 bg-amber-50/85 dark:bg-amber-950/35 inline-flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors cursor-pointer shrink-0"
            >
              <Scissors className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setOpenPopover('none');
              onOpenTutorDrawer();
            }}
            title={`Hỏi ${companionName} (Ctrl+J)`}
            aria-label={`Hỏi ${companionName}`}
            className="h-8 px-2 rounded-lg border border-[#E6E2DA] dark:border-[#2E384B] bg-[#FAF9F6] dark:bg-[#1C2436] inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F1F5F9] hover:bg-[#F3F1EC] dark:hover:bg-[#243049] transition-colors whitespace-nowrap cursor-pointer shrink-0"
          >
            <img
              src="/em-avatar.jpg"
              alt={companionName}
              className="w-4 h-4 rounded-full object-cover ring-1 ring-amber-400/75 shrink-0"
            />
            <span className="hidden lg:inline">Hỏi {companionName}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleCollapse}
            title="Thu gọn thành viên pill nhỏ"
            aria-label="Thu gọn Bảng dưới học tập"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors cursor-pointer shrink-0"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

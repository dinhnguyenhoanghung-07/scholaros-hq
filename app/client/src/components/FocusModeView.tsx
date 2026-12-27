import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  Disc3,
  Download,
  FileAudio,
  Flame,
  Headphones,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  PenLine,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Target,
  Timer,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Youtube,
} from 'lucide-react';
import {
  ActiveTab,
  AppSettings,
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  Note,
  StudySession,
  StudyTask,
  SubjectItem,
} from '../types';
import {
  STUDY_METHOD_RHYTHMS,
  type StudyMethodId,
  type StudyMethodTimerPreset,
} from '../data/studyMethodsData';

const StudyMethodsPanel = React.lazy(() =>
  import('./StudyMethodsPanel').then((m) => ({ default: m.StudyMethodsPanel }))
);
import { triggerCelebration } from '../utils/celebration';
import {
  AmbientSoundType,
  AudioPrefs,
  COMPLETION_CHIME_OPTIONS,
  CompletionChimeVoiceId,
  NatureLayerType,
  StudyAudioState,
  StudyMusicTrack,
  TICK_VOICE_OPTIONS,
  TickVoiceId,
  getAudioDuckMultiplier,
  getAudioPrefs,
  getStudyAudioState,
  playCompletionChime,
  playSecondTick,
  playSoftTap,
  playSuccessChime,
  playTypingKeySound,
  resumeAudioContext,
  setMusicVolume,
  setNatureVolume,
  startStudyMusic,
  stopAllStudyAudio,
  stopStudyMusic,
  subscribeAudioDucking,
  subscribeAudioPrefs,
  subscribeStudyAudio,
  toggleNatureLayer,
  updateAudioPrefs,
  zenAudio,
} from '../utils/audio';
import { BoxBreathingWidget } from './BoxBreathingWidget';
import {
  getNotificationPermission,
  getNotificationPrefs,
  isNotificationSupported,
  requestNotificationPermission,
  subscribeNotificationPrefs,
  updateNotificationPrefs,
} from '../utils/notifications';
import {
  CompanionState,
  addBreakthrough,
  loadCompanionState,
  subscribeCompanionState,
} from '../utils/companionStorage';
import { loadCompletedCurriculumIds } from '../utils/subjectsStorage';
import { CATALOG_LESSON_COUNT } from '../data/catalogIndex.generated';
import { KnowledgeTreeCard } from './KnowledgeTreeCard';
import { calculateStreak, formatSecondsTimer, formatShortDateVi } from '../utils/helpers';
import { generateAIMusic } from '../services/aiClient';
import {
  OPEN_FOCUS_MUSIC_EVENT,
  deleteMusicTrack,
  downloadMusicTrack,
  estimateAudioSizeLabel,
  listMusicTracks,
  saveMusicTrack,
  subscribeMusicLibrary,
  type MusicTrackRecord,
} from '../utils/musicHistoryStorage';
import {
  MusicStudioModal,
  useAudioBlobUrl,
  type MusicStudioSubmitPayload,
} from './MusicStudioModal';

import {
  AUTO_CYCLE_PRESETS,
  type AutoCyclePreset,
  type AutoCyclePresetId,
  type LastCompletedFocusInfo,
  type PendingPhaseTransition,
  type PomodoroPhase,
  type PomodoroState,
  getAutoCycleSummaryLabel,
} from '../utils/pomodoroCore';
export { AUTO_CYCLE_PRESETS, getAutoCycleSummaryLabel };
export type {
  AutoCyclePreset,
  AutoCyclePresetId,
  LastCompletedFocusInfo,
  PendingPhaseTransition,
  PomodoroPhase,
  PomodoroState,
};

interface FocusModeViewProps {
  pomodoro: PomodoroState;
  settings: AppSettings;
  sessions: StudySession[];
  tasks: StudyTask[];
  subjects: SubjectItem[];
  scratchpad: string;
  completedLessonsCount?: number;
  isFullscreen: boolean;
  requestedAiTrackId?: string | null;
  onClearRequestedAiTrack?: () => void;
  initialMethodId?: StudyMethodId | null;
  onConsumeInitialMethodId?: () => void;
  onSaveNote?: (note: Note, openAfter?: boolean) => void;
  onQuickAskTutor?: (prompt: string) => void;
  onNavigate?: (tab: ActiveTab) => void;
  onToggleFullscreen: () => void;
  onUpdatePomodoro: (patch: Partial<PomodoroState>) => void;
  onSwitchPhase: (phase: PomodoroPhase) => void;
  onSelectFocusPreset: (minutes: number) => void;
  onToggleAutoCycle: () => void;
  onSelectAutoCyclePreset: (presetId: Exclude<AutoCyclePresetId, 'custom'>) => void;
  onTransitionPrimaryAction: () => void;
  onTransitionSecondaryAction: () => void;
  onTransitionStop: () => void;
  onAddFiveMinutes: () => void;
  onCompleteFlowSession: () => { logged: boolean; minutes: number };
  onResetTimer: () => void;
  onResetCycle: () => void;
  onIncrementDistraction: () => void;
  onResetDistraction: () => void;
  onMarkTaskDone: (taskId: string) => void;
  onDismissLastCompleted: () => void;
  onChangeScratchpad: (text: string) => void;
  onSaveScratchpadToNote: () => void;
  onLogManualSession: (minutes: number, domain: DomainId, note: string) => void;
}

const FOCUS_PRESETS: Array<{ minutes: number; label: string; tag: string }> = [
  { minutes: 15, label: '15p', tag: 'Khởi động' },
  { minutes: 25, label: '25p', tag: 'Pomodoro' },
  { minutes: 45, label: '45p', tag: 'Deep Work' },
  { minutes: 50, label: '50p', tag: 'Đại học' },
];

const ZEN_QUOTES: string[] = [
  'Tập trung sâu vào một việc duy nhất trong 25 phút giá trị hơn cả buổi tối làm nhiều việc rời rạc.',
  'Không cần hoàn hảo ngay lập tức — chỉ cần giữ nhịp đều từng giây một.',
  'Mỗi lần nhận ra mình xao nhãng và quay lại bàn học là một lần rèn sức mạnh tập trung.',
  'Giữ hơi thở chậm, giữ tâm trí gọn — kiến thức sẽ tự lắng sâu khi ta học bằng sự tĩnh tại.',
  'Một phiên Deep Work tử tế hôm nay sẽ rút ngắn rất nhiều áp lực trước kỳ thi.',
];

type MusicTabId = 'builtin' | 'ai' | 'external';

interface StudyTrackOption {
  id: Exclude<StudyMusicTrack, 'none'>;
  name: string;
  subtitle: string;
  chords: string;
}

const STUDY_TRACKS: StudyTrackOption[] = [
  {
    id: 'lofi-rhodes',
    name: 'Lo-Fi Rhodes',
    subtitle: 'Rhodes ấm áp · nhịp êm & đĩa than nhẹ',
    chords: 'Cmaj9 · Am9 · Dm9 · G13',
  },
  {
    id: 'rain-piano',
    name: 'Piano Mưa Đêm',
    subtitle: 'Felt piano chậm rãi · vang ấm thư thái',
    chords: 'Fmaj7 · Em7 · Dm7 · Cmaj7',
  },
  {
    id: 'deep-ambient',
    name: 'Ambient Sâu',
    subtitle: 'Pad hòa âm mượt · hợp code C++ & Toán',
    chords: 'Cadd9 · Am9 · Fmaj9 · Dsus4',
  },
  {
    id: 'library-acoustic',
    name: 'Acoustic Thư viện',
    subtitle: 'Rải dây mộc mạc · nhẹ nhàng tập trung',
    chords: 'Gmaj7 · Em9 · Cmaj9 · Dsus4',
  },
];

const NATURE_LAYERS: Array<{
  id: NatureLayerType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'rain', label: 'Mưa nhẹ 🌧️', icon: CloudRain },
  { id: 'fireplace', label: 'Lửa trại 🔥', icon: Flame },
  { id: 'brown-noise', label: 'Ồn nâu 🌊', icon: Waves },
];

const YOUTUBE_PRESETS: Array<{
  id: string;
  label: string;
  caption: string;
  url: string;
}> = [
  {
    id: 'jfKfPfyJRdk',
    label: 'Lofi Study Beats',
    caption: 'Nhạc Lo-Fi học bài 24/7',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  },
  {
    id: '77ZozI0rw7w',
    label: 'Piano Focus',
    caption: 'Piano nhẹ nhàng tập trung',
    url: 'https://www.youtube.com/watch?v=77ZozI0rw7w',
  },
];

const YOUTUBE_STORAGE_KEY = 'scholaros_focus_youtube_v1';
const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function extractYouTubeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (YOUTUBE_ID_REGEX.test(trimmed)) return trimmed;

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    const host = url.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const candidate = url.pathname.split('/').filter(Boolean)[0] || '';
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) return vParam;

      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['embed', 'live', 'shorts', 'v'].includes(segments[0])) {
        const candidate = segments[1];
        return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
      }
    }
  } catch {
    // Fallback regex for messy pasted strings
  }

  const fallbackMatch = trimmed.match(
    /(?:v=|youtu\.be\/|\/embed\/|\/live\/|\/shorts\/)([a-zA-Z0-9_-]{11})/
  );
  if (fallbackMatch && YOUTUBE_ID_REGEX.test(fallbackMatch[1])) {
    return fallbackMatch[1];
  }
  return null;
}

function formatAudioClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const FocusModeView: React.FC<FocusModeViewProps> = ({
  pomodoro,
  settings,
  sessions,
  tasks,
  subjects,
  scratchpad,
  completedLessonsCount,
  isFullscreen,
  requestedAiTrackId,
  onClearRequestedAiTrack,
  initialMethodId = null,
  onConsumeInitialMethodId,
  onSaveNote,
  onQuickAskTutor,
  onNavigate,
  onToggleFullscreen,
  onUpdatePomodoro,
  onSwitchPhase,
  onSelectFocusPreset,
  onToggleAutoCycle,
  onSelectAutoCyclePreset,
  onTransitionPrimaryAction,
  onTransitionSecondaryAction,
  onTransitionStop,
  onAddFiveMinutes,
  onCompleteFlowSession,
  onResetTimer,
  onResetCycle,
  onIncrementDistraction,
  onResetDistraction,
  onMarkTaskDone,
  onDismissLastCompleted,
  onChangeScratchpad,
  onSaveScratchpadToNote,
  onLogManualSession,
}) => {
  const [scratchOpen, setScratchOpen] = useState(true);
  const [methodsOpen, setMethodsOpen] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState<StudyMethodId>('feynman');
  const [sideTab, setSideTab] = useState<'scratchpad' | 'breathing'>('scratchpad');
  const [customMinutesOpen, setCustomMinutesOpen] = useState(false);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>(
    String(pomodoro.focusMinutes || 25)
  );
  const [goalPickerOpen, setGoalPickerOpen] = useState(false);
  const goalPickerRef = useRef<HTMLDivElement | null>(null);
  const [zenQuoteIdx, setZenQuoteIdx] = useState(0);
  const [zenDrawer, setZenDrawer] = useState<'none' | 'breathing' | 'scratchpad'>('none');
  const [flowHint, setFlowHint] = useState<string | null>(null);

  const [manualMinutes, setManualMinutes] = useState(30);
  const [manualDomain, setManualDomain] = useState<DomainId>('it');
  const [manualNote, setManualNote] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [companionState, setCompanionState] = useState<CompanionState>(() => loadCompanionState());
  const [focusBreakthrough, setFocusBreakthrough] = useState('');
  const [focusBreakthroughNotice, setFocusBreakthroughNotice] = useState<string | null>(null);
  const focusBreakthroughTimerRef = useRef<number | null>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => getAudioPrefs());
  const [pomodoroNotifOn, setPomodoroNotifOn] = useState<boolean>(() => {
    const p = getNotificationPrefs();
    return p.enabled && p.pomodoroFinish && getNotificationPermission() === 'granted';
  });

  // Study Music Player State
  const [musicTab, setMusicTab] = useState<MusicTabId>('builtin');
  const [studyAudio, setStudyAudio] = useState<StudyAudioState>(() => getStudyAudioState());
  const [youtubeInput, setYoutubeInput] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const saved = window.localStorage.getItem(YOUTUBE_STORAGE_KEY);
      return saved ? `https://www.youtube.com/watch?v=${saved}` : '';
    } catch {
      return '';
    }
  });
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Google Lyria 4 AI Music Library (IndexedDB synced)
  const [aiTracks, setAiTracks] = useState<MusicTrackRecord[]>([]);
  const [aiTracksLoading, setAiTracksLoading] = useState<boolean>(true);
  const [selectedAiTrackId, setSelectedAiTrackId] = useState<string | null>(null);
  const [aiLoopEnabled, setAiLoopEnabled] = useState<boolean>(true);
  const [aiVolume, setAiVolume] = useState<number>(0.78);
  const [duckMultiplier, setDuckMultiplier] = useState<number>(() => getAudioDuckMultiplier());
  const [aiIsPlaying, setAiIsPlaying] = useState<boolean>(false);
  const [musicStudioOpen, setMusicStudioOpen] = useState<boolean>(false);
  const [generatingAiMusic, setGeneratingAiMusic] = useState<boolean>(false);
  const [aiMusicError, setAiMusicError] = useState<string | null>(null);
  const [confirmDeleteAiId, setConfirmDeleteAiId] = useState<string | null>(null);
  const aiAudioRef = useRef<HTMLAudioElement | null>(null);
  const autoPlayNextAiRef = useRef<boolean>(false);
  const musicCardRef = useRef<HTMLElement | null>(null);

  const selectedAiTrack =
    aiTracks.find((t) => t.id === selectedAiTrackId) || aiTracks[0] || null;
  const activeAiAudioUrl = useAudioBlobUrl(
    selectedAiTrack?.audioBase64,
    selectedAiTrack?.mimeType || 'audio/mpeg'
  );

  const refreshAiTracks = useCallback(async () => {
    setAiTracksLoading(true);
    try {
      const rows = await listMusicTracks();
      setAiTracks(rows);
      setSelectedAiTrackId((prev) => {
        if (prev && rows.some((r) => r.id === prev)) return prev;
        return rows[0]?.id ?? null;
      });
    } finally {
      setAiTracksLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAiTracks();
    return subscribeMusicLibrary(() => {
      void refreshAiTracks();
    });
  }, [refreshAiTracks]);

  useEffect(() => {
    return subscribeAudioDucking((mult) => {
      setDuckMultiplier(mult);
    });
  }, []);

  useEffect(() => {
    if (aiAudioRef.current) {
      aiAudioRef.current.volume = Math.max(0, Math.min(1, aiVolume * duckMultiplier));
    }
  }, [aiVolume, duckMultiplier, activeAiAudioUrl]);

  useEffect(() => {
    if (!activeAiAudioUrl || !autoPlayNextAiRef.current) return;
    autoPlayNextAiRef.current = false;
    const el = aiAudioRef.current;
    if (!el) return;
    stopStudyMusic();
    zenAudio.pauseCustomAudio();
    setYoutubeVideoId(null);
    el.volume = Math.max(0, Math.min(1, aiVolume * duckMultiplier));
    void el.play().catch(() => {
      // Browser autoplay policy may require explicit tap
    });
  }, [activeAiAudioUrl, aiVolume, duckMultiplier]);

  useEffect(() => {
    if (!requestedAiTrackId) return;
    setMusicTab('ai');
    setSelectedAiTrackId(requestedAiTrackId);
    autoPlayNextAiRef.current = true;
    void refreshAiTracks();
    window.setTimeout(() => {
      musicCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    onClearRequestedAiTrack?.();
  }, [requestedAiTrackId, onClearRequestedAiTrack, refreshAiTracks]);

  useEffect(() => {
    const onOpenFocusMusic = (ev: Event) => {
      const customEv = ev as CustomEvent<{ trackId?: string }>;
      setMusicTab('ai');
      if (customEv.detail?.trackId) {
        setSelectedAiTrackId(customEv.detail.trackId);
        autoPlayNextAiRef.current = true;
      }
      void refreshAiTracks();
      window.setTimeout(() => {
        musicCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    };
    window.addEventListener(OPEN_FOCUS_MUSIC_EVENT, onOpenFocusMusic);
    return () => window.removeEventListener(OPEN_FOCUS_MUSIC_EVENT, onOpenFocusMusic);
  }, [refreshAiTracks]);

  const displayUser = settings.userName.trim() || 'Anh';
  const displayCompanion = (settings.companionName || 'Em').trim() || 'Em';

  useEffect(() => {
    setCompanionState(loadCompanionState());
    return subscribeCompanionState((next) => setCompanionState(next));
  }, []);

  useEffect(() => {
    return () => {
      if (focusBreakthroughTimerRef.current) {
        window.clearTimeout(focusBreakthroughTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return subscribeAudioPrefs((prefs) => {
      setAudioPrefs(prefs);
    });
  }, []);

  useEffect(() => {
    return subscribeStudyAudio((next) => {
      setStudyAudio(next);
    });
  }, []);

  useEffect(() => {
    return subscribeNotificationPrefs((prefs) => {
      setPomodoroNotifOn(
        prefs.enabled && prefs.pomodoroFinish && getNotificationPermission() === 'granted'
      );
    });
  }, []);

  useEffect(() => {
    if (!goalPickerOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (goalPickerRef.current && !goalPickerRef.current.contains(e.target as Node)) {
        setGoalPickerOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGoalPickerOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, [goalPickerOpen]);

  // Gently suggest Box Breathing when switching into a break phase
  useEffect(() => {
    if (pomodoro.phase === 'short_break' || pomodoro.phase === 'long_break') {
      setSideTab('breathing');
    }
  }, [pomodoro.phase]);

  // Open Study Methods panel when requested from TodayHub or Command Palette
  useEffect(() => {
    if (!initialMethodId) return;
    setSelectedMethodId(initialMethodId);
    setMethodsOpen(true);
    onConsumeInitialMethodId?.();
  }, [initialMethodId, onConsumeInitialMethodId]);

  const applyMethodTimerPreset = useCallback(
    (preset: StudyMethodTimerPreset, methodName: string) => {
      playSoftTap();
      if (preset.mode === 'flow') {
        onSwitchPhase('flow');
        setSavedNotice(`Đã chuyển sang nhịp ${methodName} (đếm xuôi tự do)`);
      } else {
        const autoCyclePresetId: AutoCyclePresetId =
          preset.focusMinutes === 25 &&
          preset.shortBreakMinutes === 5 &&
          preset.longBreakMinutes === 15 &&
          preset.sessionsPerCycle === 4
            ? '25-5'
            : preset.focusMinutes === 45 &&
                preset.shortBreakMinutes === 10 &&
                preset.longBreakMinutes === 20 &&
                preset.sessionsPerCycle === 2
              ? '45-10'
              : preset.focusMinutes === 50 &&
                  preset.shortBreakMinutes === 10 &&
                  preset.longBreakMinutes === 20 &&
                  preset.sessionsPerCycle === 2
                ? '50-10'
                : 'custom';
        onUpdatePomodoro({
          phase: 'focus',
          autoCyclePresetId,
          focusMinutes: preset.focusMinutes,
          shortBreakMinutes: preset.shortBreakMinutes,
          longBreakMinutes: preset.longBreakMinutes,
          sessionsPerCycle: preset.sessionsPerCycle,
          autoCycleEnabled: preset.autoCycleEnabled,
          totalPhaseSeconds: preset.focusMinutes * 60,
          secondsLeft: preset.focusMinutes * 60,
          elapsedSeconds: 0,
          activeStudySeconds: 0,
          isRunning: false,
          distractionCount: 0,
          pendingTransition: null,
        });
        setSavedNotice(
          `Đã áp dụng ${methodName}: ${preset.focusMinutes}p học · ${preset.shortBreakMinutes}p nghỉ ngắn`
        );
      }
      setTimeout(() => setSavedNotice(null), 2800);
    },
    [onSwitchPhase, onUpdatePomodoro]
  );

  const isFlowMode = pomodoro.phase === 'flow';
  const totalPhaseSeconds = Math.max(
    60,
    pomodoro.totalPhaseSeconds ||
      (pomodoro.phase === 'focus'
        ? pomodoro.focusMinutes || settings.pomodoroMinutes
        : pomodoro.phase === 'short_break'
          ? settings.shortBreakMinutes
          : settings.longBreakMinutes) * 60
  );

  // Countdown progress (0..100%) or Flow smooth 60-second sweep progress
  const progressPct = isFlowMode
    ? ((pomodoro.elapsedSeconds % 60) / 60) * 100
    : Math.min(
        100,
        Math.max(
          0,
          ((totalPhaseSeconds - pomodoro.secondsLeft) / Math.max(1, totalPhaseSeconds)) * 100
        )
      );

  const openTasks = useMemo(() => {
    return [...tasks]
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        const aSpaced = a.tags?.some((tag) => /1-3-7-14|ôn tập|spaced/i.test(tag)) ? 0 : 1;
        const bSpaced = b.tags?.some((tag) => /1-3-7-14|ôn tập|spaced/i.test(tag)) ? 0 : 1;
        if (aSpaced !== bSpaced) return aSpaced - bSpaced;
        const aDue = a.dueDate || '9999-12-31';
        const bDue = b.dueDate || '9999-12-31';
        return aDue.localeCompare(bDue);
      });
  }, [tasks]);

  const linkedTask = useMemo(
    () => (pomodoro.linkedTaskId ? tasks.find((t) => t.id === pomodoro.linkedTaskId) || null : null),
    [tasks, pomodoro.linkedTaskId]
  );

  const linkedSubject = useMemo(
    () =>
      pomodoro.linkedSubjectId
        ? subjects.find((s) => s.id === pomodoro.linkedSubjectId) || null
        : null,
    [subjects, pomodoro.linkedSubjectId]
  );

  // Subtle daily calm progress summary (lightweight, non-distracting)
  const nowDate = new Date();
  const todayStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
  const todaySessions = sessions.filter((s) => s.date === todayStr);
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.minutes, 0);
  const totalStudyMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0);
  const focusStreakDays = useMemo(() => calculateStreak(sessions), [sessions]);
  const effectiveCompletedLessonsCount =
    typeof completedLessonsCount === 'number'
      ? completedLessonsCount
      : loadCompletedCurriculumIds().length;
  const latestBreakthrough = companionState.breakthroughs[0] ?? null;

  const handleSaveFocusBreakthrough = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = focusBreakthrough.trim();
    if (!trimmed) return;
    playSuccessChime();
    const domainTag = DOMAIN_MAP[pomodoro.domain]?.shortLabel || 'Focus';
    const updated = addBreakthrough(trimmed, domainTag, todayStr);
    setCompanionState(updated);
    setFocusBreakthrough('');
    setFocusBreakthroughNotice(
      `Đã lưu vào Dòng thời gian trưởng thành & tưới Cây Tri Thức 🌱`
    );
    if (focusBreakthroughTimerRef.current) {
      window.clearTimeout(focusBreakthroughTimerRef.current);
    }
    focusBreakthroughTimerRef.current = window.setTimeout(
      () => setFocusBreakthroughNotice(null),
      3500
    );
  };

  const pauseAiAudio = () => {
    if (aiAudioRef.current && !aiAudioRef.current.paused) {
      aiAudioRef.current.pause();
    }
    setAiIsPlaying(false);
  };

  const activeNatureCount = Object.values(studyAudio.natureLayers).filter(Boolean).length;
  const anyAudioActive =
    studyAudio.isMusicPlaying ||
    activeNatureCount > 0 ||
    studyAudio.isCustomPlaying ||
    aiIsPlaying ||
    Boolean(youtubeVideoId);

  const activeTrackMeta =
    STUDY_TRACKS.find((t) => t.id === studyAudio.activeTrack) || STUDY_TRACKS[0];

  const handleSelectTrack = (trackId: Exclude<StudyMusicTrack, 'none'>) => {
    playSoftTap();
    setYoutubeVideoId(null);
    pauseAiAudio();
    if (studyAudio.isMusicPlaying && studyAudio.activeTrack === trackId) {
      stopStudyMusic();
      onUpdatePomodoro({ ambientSound: 'none' });
      return;
    }
    startStudyMusic(trackId, studyAudio.musicVolume);
    onUpdatePomodoro({ ambientSound: 'lofi', ambientVolume: studyAudio.musicVolume });
  };

  const handleTogglePlayPauseBuiltin = () => {
    playSoftTap();
    if (studyAudio.isMusicPlaying) {
      stopStudyMusic();
      onUpdatePomodoro({ ambientSound: 'none' });
    } else {
      setYoutubeVideoId(null);
      pauseAiAudio();
      const target =
        studyAudio.activeTrack !== 'none' ? studyAudio.activeTrack : 'lofi-rhodes';
      startStudyMusic(target, studyAudio.musicVolume);
      onUpdatePomodoro({ ambientSound: 'lofi', ambientVolume: studyAudio.musicVolume });
    }
  };

  const handleMusicVolumeChange = (val: number) => {
    setMusicVolume(val);
    onUpdatePomodoro({ ambientVolume: val });
  };

  const handleToggleNature = (layer: NatureLayerType) => {
    playSoftTap();
    toggleNatureLayer(layer);
  };

  const handleNatureVolumeChange = (val: number) => {
    setNatureVolume(val);
  };

  const handleStopEverything = () => {
    playSoftTap();
    stopAllStudyAudio();
    pauseAiAudio();
    setYoutubeVideoId(null);
    onUpdatePomodoro({ ambientSound: 'none' });
  };

  const handleSelectAiTrack = (track: MusicTrackRecord) => {
    playSoftTap();
    stopStudyMusic();
    zenAudio.pauseCustomAudio();
    setYoutubeVideoId(null);
    if (selectedAiTrack?.id === track.id && aiAudioRef.current) {
      if (aiAudioRef.current.paused) {
        aiAudioRef.current.volume = aiVolume;
        void aiAudioRef.current.play().catch(() => {});
      } else {
        aiAudioRef.current.pause();
      }
      return;
    }
    autoPlayNextAiRef.current = true;
    setSelectedAiTrackId(track.id);
  };

  const handleToggleAiPlayPause = () => {
    playSoftTap();
    const el = aiAudioRef.current;
    if (!el || !selectedAiTrack) return;
    if (el.paused) {
      stopStudyMusic();
      zenAudio.pauseCustomAudio();
      setYoutubeVideoId(null);
      el.volume = aiVolume;
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const handleDeleteAiTrack = async (id: string) => {
    playSoftTap();
    if (selectedAiTrack?.id === id) {
      pauseAiAudio();
    }
    setConfirmDeleteAiId(null);
    try {
      await deleteMusicTrack(id);
    } catch {
      // ignore
    }
  };

  const handleGenerateAiMusic = async (payload: MusicStudioSubmitPayload) => {
    setMusicStudioOpen(false);
    setMusicTab('ai');
    setGeneratingAiMusic(true);
    setAiMusicError(null);
    try {
      const result = await generateAIMusic({
        prompt: payload.prompt,
        mode: payload.mode,
        instrumentalOnly: payload.instrumentalOnly,
        title: payload.title,
      });

      const saved = await saveMusicTrack({
        title: payload.title,
        prompt: payload.prompt,
        mode: result.mode,
        model: result.model,
        instrumentalOnly: payload.instrumentalOnly,
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        description: result.description,
        interactionId: result.interactionId,
        source: 'focus',
      });

      autoPlayNextAiRef.current = true;
      setSelectedAiTrackId(saved.id);
      playSuccessChime();
    } catch (err) {
      setAiMusicError(
        err instanceof Error
          ? err.message
          : 'Chưa thể sáng tác nhạc bằng Lyria 4 lúc này. Anh thử lại sau vài giây nhé 🎵'
      );
    } finally {
      setGeneratingAiMusic(false);
    }
  };

  const loadYouTubeById = (videoId: string, displayUrl?: string) => {
    setYoutubeError(null);
    stopStudyMusic();
    zenAudio.pauseCustomAudio();
    pauseAiAudio();
    setYoutubeVideoId(videoId);
    if (displayUrl) {
      setYoutubeInput(displayUrl);
    }
    try {
      window.localStorage.setItem(YOUTUBE_STORAGE_KEY, videoId);
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleYouTubeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSoftTap();
    const id = extractYouTubeVideoId(youtubeInput);
    if (!id) {
      setYoutubeError('Chưa nhận diện được link YouTube hợp lệ. Hãy dán link youtube.com hoặc youtu.be nhé.');
      return;
    }
    loadYouTubeById(id);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);
    const validExt = /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name);
    const validMime = file.type.startsWith('audio/');
    if (!validExt && !validMime) {
      setFileError('Vui lòng chọn tệp âm thanh (.mp3, .wav, .m4a).');
      e.target.value = '';
      return;
    }
    setYoutubeVideoId(null);
    const ok = zenAudio.loadCustomAudioFile(file, true);
    if (!ok) {
      setFileError('Không thể mở tệp âm thanh này trên trình duyệt.');
    }
    e.target.value = '';
  };

  const handleToggleSecondTick = () => {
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

  const handleTickVolumeChange = (val: number) => {
    updateAudioPrefs({ tickVolume: val, pomodoroTickEnabled: val > 0 });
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

  const handleSelectCompletionChimeVoice = (voice: CompletionChimeVoiceId) => {
    updateAudioPrefs({ completionChimeVoice: voice, completionChimeEnabled: true });
    playCompletionChime('focus_done', { force: true, voiceOverride: voice });
  };

  const handleCompletionChimeVolumeChange = (val: number) => {
    updateAudioPrefs({ completionChimeVolume: val });
  };

  const handleApplyCustomMinutes = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.round(Number(customMinutesInput));
    const clamped = Number.isFinite(parsed) ? Math.max(1, Math.min(180, parsed)) : 25;
    playSoftTap();
    setCustomMinutesInput(String(clamped));
    onSelectFocusPreset(clamped);
    setCustomMinutesOpen(false);
  };

  const handleAttachTask = (task: StudyTask) => {
    playSoftTap();
    onUpdatePomodoro({
      linkedTaskId: task.id,
      linkedSubjectId: task.subjectId || null,
      domain: task.domain,
      sessionNote: task.title,
    });
    setGoalPickerOpen(false);
  };

  const handleAttachSubject = (subject: SubjectItem) => {
    playSoftTap();
    onUpdatePomodoro({
      linkedSubjectId: subject.id,
      linkedTaskId: null,
      domain: subject.domain,
      sessionNote: `${subject.code} · ${subject.name}`,
    });
    setGoalPickerOpen(false);
  };

  const handleFinishFlowClick = () => {
    playSoftTap();
    const res = onCompleteFlowSession();
    if (!res.logged) {
      setFlowHint('Cần tập trung tối thiểu 1 phút thực tế để lưu vào nhật ký Focus nhé.');
      window.setTimeout(() => setFlowHint(null), 3200);
    } else {
      setFlowHint(null);
    }
  };

  const handleTogglePomodoroNotification = async () => {
    playSoftTap();
    if (pomodoroNotifOn) {
      updateNotificationPrefs({ pomodoroFinish: false });
      setSavedNotice('Đã tắt thông báo trình duyệt khi xong Pomodoro.');
      setTimeout(() => setSavedNotice(null), 2400);
      return;
    }
    if (!isNotificationSupported()) {
      setSavedNotice('Trình duyệt hiện tại chưa hỗ trợ Web Notification.');
      setTimeout(() => setSavedNotice(null), 2800);
      return;
    }
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      updateNotificationPrefs({ enabled: true, pomodoroFinish: true });
      setSavedNotice(`${displayCompanion} sẽ gửi thông báo trình duyệt ngay khi hết giờ Pomodoro 🔔`);
      setTimeout(() => setSavedNotice(null), 2800);
    } else {
      setSavedNotice('Anh hãy cho phép quyền Thông báo trên trình duyệt để nhận chuông báo nhé.');
      setTimeout(() => setSavedNotice(null), 3000);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualMinutes <= 0) return;
    onLogManualSession(
      manualMinutes,
      manualDomain,
      manualNote.trim() || 'Phiên tự học ghi nhận thủ công'
    );
    triggerCelebration({
      title: 'Hoàn tất phiên tập trung',
      subtitle: `Đã ghi nhận ${manualMinutes} phút (${DOMAIN_MAP[manualDomain]?.shortLabel || 'Tự học'})`,
      xpNote: '+nước mát & +ánh nắng cho Cây Sồi Cổ Thụ 🌱',
    });
    setManualNote('');
    setSavedNotice(
      `${displayCompanion} đã ghi nhận phiên học vào nhật ký của ${displayUser.toLowerCase()} rồi ✨`
    );
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const isCustomPresetActive =
    pomodoro.phase === 'focus' &&
    !FOCUS_PRESETS.some((preset) => preset.minutes === pomodoro.focusMinutes);

  const ringSize = isFullscreen ? 292 : 244;
  const ringStroke = isFullscreen ? 7 : 6;
  const ringRadius = (ringSize - ringStroke * 2) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progressPct / 100);
  const ringStrokeClass =
    pomodoro.phase === 'short_break' || pomodoro.phase === 'long_break' || isFlowMode
      ? 'stroke-[#3F6B4E] dark:stroke-[#7EA88B]'
      : 'stroke-[#1C1917] dark:stroke-[#E5C07B]';

  const clockText = formatSecondsTimer(isFlowMode ? pomodoro.elapsedSeconds : pomodoro.secondsLeft);
  const phaseHeadline =
    pomodoro.phase === 'flow'
      ? 'Flow Đếm xuôi'
      : pomodoro.phase === 'short_break'
        ? 'Nghỉ ngắn hồi phục'
        : pomodoro.phase === 'long_break'
          ? 'Nghỉ dài nạp năng lượng'
          : `Tập trung sâu · ${Math.round(totalPhaseSeconds / 60)}p`;

  const currentTickVoiceMeta =
    TICK_VOICE_OPTIONS.find((v) => v.id === audioPrefs.tickVoice) || TICK_VOICE_OPTIONS[0];
  const currentChimeVoiceMeta =
    COMPLETION_CHIME_OPTIONS.find((v) => v.id === audioPrefs.completionChimeVoice) ||
    COMPLETION_CHIME_OPTIONS[0];

  const sessionsPerCycle = Math.max(1, pomodoro.sessionsPerCycle || 4);
  const completedCycleCount = Math.min(sessionsPerCycle, Math.max(0, pomodoro.cycleCompleted));
  const autoCycleSummary = getAutoCycleSummaryLabel(pomodoro);
  const pendingTransition = pomodoro.pendingTransition;

  const renderPendingTransitionBanner = (compact = false) => {
    if (!pendingTransition) return null;
    const isToBreak = pendingTransition.kind === 'to_break';
    const breakName =
      pendingTransition.nextPhase === 'long_break'
        ? `Nghỉ dài ${pendingTransition.nextMinutes}p`
        : `Nghỉ ngắn ${pendingTransition.nextMinutes}p`;
    const headline = isToBreak
      ? `Tuyệt vời! Tự chuyển sang ${breakName} sau ${pendingTransition.secondsRemaining}s...`
      : `Hết giờ nghỉ rồi! Chuẩn bị vào Phiên học #${pendingTransition.nextSessionIndex} sau ${pendingTransition.secondsRemaining}s...`;
    const pct = Math.max(0, Math.min(100, (pendingTransition.secondsRemaining / 5) * 100));

    return (
      <div
        role="status"
        aria-live="polite"
        className={`w-full ${
          compact ? 'max-w-lg' : ''
        } rounded-xl border border-[#3F6B4E]/40 dark:border-[#7EA88B]/40 bg-[#3F6B4E]/10 dark:bg-[#7EA88B]/14 overflow-hidden`}
      >
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
              {headline}
            </p>
            <p className="text-[11px] text-[#57524C] dark:text-[#B5AFA5] mt-0.5 tabular-nums">
              {isToBreak
                ? `Chu kỳ ${pendingTransition.completedCycleCount}/${pendingTransition.sessionsPerCycle} · Tiếng tích-tắc tự tạm tắt trong giờ nghỉ`
                : `Phiên #${pendingTransition.nextSessionIndex}/${pendingTransition.sessionsPerCycle} · ${pendingTransition.nextMinutes} phút tập trung sâu`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                resumeAudioContext();
                onTransitionPrimaryAction();
              }}
              className="px-3 py-1.5 rounded-lg bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312] text-xs font-medium hover:opacity-92 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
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
              className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#3A3833] bg-[#FFFFFF]/90 dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262420] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              {isToBreak ? 'Bỏ qua nghỉ' : 'Nghỉ thêm 2p'}
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onTransitionStop();
              }}
              className="px-2.5 py-1.5 rounded-lg border border-transparent text-xs font-medium text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC]/80 dark:hover:bg-[#262420] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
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

  return (
    <div
      className={`${
        isFullscreen
          ? 'min-h-screen flex flex-col justify-between bg-[#FAF9F6] dark:bg-[#141312] px-4 sm:px-10 py-6 sm:py-8 space-y-6'
          : 'max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-7'
      }`}
    >
      {/* Header Row */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 ${
          isFullscreen
            ? 'max-w-3xl mx-auto w-full'
            : 'pb-5 border-b border-[#E6E2DA] dark:border-[#2D2B28]'
        }`}
      >
        <div className="min-w-0">
          <h1 className="text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {isFullscreen
              ? `Zen Focus cùng ${displayCompanion} ☕`
              : `Focus Studio Ultra ☕`}
          </h1>
          {!isFullscreen ? (
            <p className="mt-1 text-sm text-[#6B655E] dark:text-[#A6A096]">
              <span>
                Hôm nay:{' '}
                <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
                  {todayMinutes} phút
                </strong>
              </span>
              <span className="mx-2 text-[#C8C2B8] dark:text-[#45413C]" aria-hidden="true">·</span>
              <span className="tabular-nums">{todaySessions.length} phiên hoàn thành</span>
              <span className="hidden sm:inline mx-2 text-[#C8C2B8] dark:text-[#45413C]" aria-hidden="true">·</span>
              <span className="hidden sm:inline tabular-nums">
                Chu kỳ {completedCycleCount}/{sessionsPerCycle}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#6B655E] dark:text-[#A6A096] tabular-nums">
              {phaseHeadline} · Hôm nay {todayMinutes} phút · {autoCycleSummary.full}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto min-w-0">
          {!isFullscreen && (
            <>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setMethodsOpen((v) => !v);
                }}
                aria-expanded={methodsOpen}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs font-medium active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                  methodsOpen
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Phương pháp học (12)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setScratchOpen(true);
                  setSideTab('breathing');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs font-medium active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                  scratchOpen && sideTab === 'breathing'
                    ? 'border-[#3F6B4E] bg-[#3F6B4E]/10 text-[#244731] dark:border-[#7EA88B] dark:bg-[#7EA88B]/15 dark:text-[#B4DBC0]'
                    : 'border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E]'
                }`}
              >
                <Wind className="w-3.5 h-3.5 shrink-0" />
                <span>Thở 4-4-4</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  if (scratchOpen && sideTab === 'scratchpad') {
                    setScratchOpen(false);
                  } else {
                    setScratchOpen(true);
                    setSideTab('scratchpad');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <StickyNote className="w-3.5 h-3.5 shrink-0" />
                <span>Giấy nháp</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onToggleFullscreen();
            }}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium active:scale-[0.98] transition-transform whitespace-nowrap cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isFullscreen ? 'Thoát Zen Focus' : 'Zen Toàn màn hình'}</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          ZEN FOCUS FULLSCREEN STAGE (Ultra minimal, hides secondary panels)
         ===================================================================== */}
      {isFullscreen ? (
        <div className="flex-1 flex flex-col items-center justify-center max-w-3xl mx-auto w-full py-2 space-y-6">
          {/* Attached Goal Headline */}
          <div className="text-center space-y-1.5 max-w-xl px-2">
            <p className="text-xs font-medium text-[#6B655E] dark:text-[#A6A096]">
              {DOMAIN_MAP[pomodoro.domain]?.label || 'Tập trung sâu'}
              {linkedSubject ? ` · ${linkedSubject.code}` : ''}
            </p>
            <h2 className="text-xl sm:text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {pomodoro.sessionNote.trim() || 'Tập trung sâu vào một mục tiêu duy nhất'}
            </h2>
          </div>

          {/* Enlarged SVG Circular Progress Ring */}
          <div
            className="relative flex items-center justify-center"
            style={{ width: ringSize, height: ringSize }}
          >
            <svg
              width={ringSize}
              height={ringSize}
              viewBox={`0 0 ${ringSize} ${ringSize}`}
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                fill="none"
                strokeWidth={ringStroke}
                className="stroke-[#EAE6DE] dark:stroke-[#2A2825]"
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                fill="none"
                strokeWidth={ringStroke}
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className={`${ringStrokeClass} transition-[stroke-dashoffset] duration-700 ease-out`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="text-xs font-medium text-[#6B655E] dark:text-[#A6A096]">
                {phaseHeadline}
              </span>
              <p className="mt-1 text-6xl sm:text-7xl font-mono font-medium tracking-tight tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {clockText}
              </p>
              {/* Dynamic Session Cycle Dots (3 or 4 dots per active Auto-Cycle package) */}
              <div
                className="mt-3 flex items-center gap-2"
                aria-label={`Chu kỳ ${sessionsPerCycle} phiên: đã hoàn thành ${completedCycleCount} trên ${sessionsPerCycle} phiên`}
              >
                {Array.from({ length: sessionsPerCycle }, (_, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      idx < completedCycleCount
                        ? 'bg-[#1C1917] dark:bg-[#E5C07B]'
                        : 'border border-[#B8B0A4] dark:border-[#4A463F] bg-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Compact Auto-Cycle status line in Zen Fullscreen */}
          <p className="text-xs text-[#57524C] dark:text-[#B5AFA5] font-medium tabular-nums text-center">
            {autoCycleSummary.full}
          </p>

          {/* 5-second Auto-Cycle Phase Transition Banner in Zen Mode */}
          {renderPendingTransitionBanner(true)}

          {/* Zen Primary Actions */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                resumeAudioContext();
                onUpdatePomodoro({ isRunning: !pomodoro.isRunning, pendingTransition: null });
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              {pomodoro.isRunning ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{pomodoro.isRunning ? 'Tạm dừng' : 'Bắt đầu'}</span>
            </button>

            {!isFlowMode ? (
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  onAddFiveMinutes();
                }}
                className="inline-flex items-center gap-1 px-4 py-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>5 phút</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishFlowClick}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312] text-xs font-medium hover:opacity-92 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Hoàn thành &amp; Lưu phiên</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onResetTimer();
              }}
              className="p-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              title="Đặt lại đồng hồ"
              aria-label="Đặt lại đồng hồ"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {flowHint && (
            <p className="text-xs text-amber-700 dark:text-amber-300 text-center">{flowHint}</p>
          )}

          {/* Post-Session 1-Click Task Completion in Zen Mode */}
          {pomodoro.lastCompleted && (
            <div className="w-full max-w-lg px-4 py-3 rounded-xl border border-[#3F6B4E]/35 dark:border-[#7EA88B]/35 bg-[#3F6B4E]/8 dark:bg-[#7EA88B]/12 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Đã ghi nhận +{pomodoro.lastCompleted.minutes} phút thật vào Nhiệt học 365 ✨
                </p>
                {pomodoro.lastCompleted.linkedTaskTitle && (
                  <p className="text-[#57524C] dark:text-[#C7C2BA] truncate mt-0.5">
                    Mục tiêu: {pomodoro.lastCompleted.linkedTaskTitle}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {pomodoro.lastCompleted.linkedTaskId &&
                  !pomodoro.lastCompleted.taskMarkedDone && (
                    <button
                      type="button"
                      onClick={() => {
                        playSuccessChime();
                        onMarkTaskDone(pomodoro.lastCompleted!.linkedTaskId!);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312] font-medium whitespace-nowrap cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Đánh dấu xong việc</span>
                    </button>
                  )}
                <button
                  type="button"
                  onClick={onDismissLastCompleted}
                  className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:text-[#A6A096] dark:hover:text-[#F2EFE9] cursor-pointer"
                  aria-label="Đóng thông báo hoàn thành"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Calm Inspiration Quote */}
          <div className="max-w-lg text-center flex items-center justify-center gap-2 px-2">
            <p className="text-sm font-editorial italic text-[#57524C] dark:text-[#B5AFA5] leading-relaxed">
              “{ZEN_QUOTES[zenQuoteIdx % ZEN_QUOTES.length]}”
            </p>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setZenQuoteIdx((i) => (i + 1) % ZEN_QUOTES.length);
              }}
              className="p-1.5 rounded-lg text-[#7D766D] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] shrink-0 cursor-pointer"
              title="Đổi câu truyền cảm hứng"
              aria-label="Đổi câu truyền cảm hứng"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Zen Minimal Bottom Controls: Tick, Music, Distraction, Breathing, Scratchpad */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleToggleSecondTick}
              aria-pressed={audioPrefs.pomodoroTickEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                audioPrefs.pomodoroTickEnabled
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5]'
              }`}
            >
              <span>Tiếng tích-tắc</span>
              <span className="opacity-80">· {currentTickVoiceMeta.emoji}</span>
            </button>

            <button
              type="button"
              onClick={handleTogglePlayPauseBuiltin}
              aria-pressed={studyAudio.isMusicPlaying || aiIsPlaying}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                studyAudio.isMusicPlaying || aiIsPlaying
                  ? 'border-[#3F6B4E] bg-[#3F6B4E]/12 text-[#244731] dark:border-[#7EA88B] dark:text-[#B4DBC0] font-medium'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5" />
              <span>
                {studyAudio.isMusicPlaying
                  ? `Đang phát: ${activeTrackMeta.name}`
                  : aiIsPlaying && selectedAiTrack
                    ? `Nhạc AI: ${selectedAiTrack.title}`
                    : 'Bật nhạc nền'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onIncrementDistraction();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap cursor-pointer"
              title="Ghi nhận 1 lần xao nhãng để tự quan sát & kéo sự tập trung trở lại"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                +1 xao nhãng ({pomodoro.distractionCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setZenDrawer((d) => (d === 'breathing' ? 'none' : 'breathing'));
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                zenDrawer === 'breathing'
                  ? 'border-[#3F6B4E] bg-[#3F6B4E] text-white dark:border-[#7EA88B] dark:bg-[#7EA88B] dark:text-[#141312]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5]'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Thở 4-4-4</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setZenDrawer((d) => (d === 'scratchpad' ? 'none' : 'scratchpad'));
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                zenDrawer === 'scratchpad'
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5]'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span>Nháp nhanh</span>
            </button>
          </div>

          {zenDrawer === 'breathing' && (
            <div className="w-full max-w-sm p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
              <BoxBreathingWidget />
            </div>
          )}

          {zenDrawer === 'scratchpad' && (
            <div className="w-full max-w-lg p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2.5">
              <textarea
                value={scratchpad}
                onChange={(e) => onChangeScratchpad(e.target.value)}
                rows={4}
                placeholder="Ghi nhanh ý nghĩ chợt nảy ra rồi quay về tập trung ngay..."
                className="w-full bg-transparent text-sm leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none resize-none"
              />
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                <span className="text-[#6B655E] dark:text-[#9B958C]">Tự động lưu cục bộ</span>
                <button
                  type="button"
                  disabled={!scratchpad.trim()}
                  onClick={onSaveScratchpadToNote}
                  className="font-medium text-[#1C1917] dark:text-[#F2EFE9] underline underline-offset-4 disabled:opacity-40 cursor-pointer"
                >
                  Chuyển thành Ghi chú
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =====================================================================
           STANDARD FOCUS STUDIO ULTRA STAGE
           ===================================================================== */
        <div className="space-y-6">
          {methodsOpen && (
            <React.Suspense
              fallback={
                <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 text-center text-xs text-stone-600 dark:text-stone-300">
                  Đang mở kho 12 phương pháp học tập...
                </div>
              }
            >
              <StudyMethodsPanel
                activeFocusMinutes={pomodoro.focusMinutes}
                isFlowMode={isFlowMode}
                initialMethodId={selectedMethodId}
                onApplyTimerPreset={applyMethodTimerPreset}
                onSaveNote={onSaveNote}
                onQuickAskTutor={onQuickAskTutor}
                onNavigate={onNavigate}
                onClose={() => setMethodsOpen(false)}
              />
            </React.Suspense>
          )}
          <div
            className={`grid grid-cols-1 ${
              scratchOpen ? 'lg:grid-cols-12' : ''
            } gap-6 items-stretch`}
          >
          {/* Main Focus Timer Studio Card */}
          <div
            className={`${
              scratchOpen ? 'lg:col-span-7' : 'max-w-3xl mx-auto w-full'
            } p-6 sm:p-7 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between space-y-5`}
          >
            {/* Flexible Multi-Mode Selector: Presets + Custom + Breaks + Flow Stopwatch */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <div className="inline-flex flex-wrap items-center justify-center p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#24221F] gap-0.5">
                  {FOCUS_PRESETS.map((preset) => {
                    const active =
                      pomodoro.phase === 'focus' && pomodoro.focusMinutes === preset.minutes;
                    return (
                      <button
                        key={preset.minutes}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setCustomMinutesOpen(false);
                          onSelectFocusPreset(preset.minutes);
                        }}
                        className={`px-2.5 py-1.5 rounded-md text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium shadow-xs'
                            : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                        }`}
                        title={`${preset.minutes} phút (${preset.tag})`}
                      >
                        <span className="font-sans font-medium tabular-nums">{preset.label}</span>
                        <span className="hidden sm:inline opacity-75"> · {preset.tag}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setCustomMinutesInput(String(pomodoro.focusMinutes || 25));
                      setCustomMinutesOpen((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                      customMinutesOpen || isCustomPresetActive
                        ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium shadow-xs'
                        : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>
                      {isCustomPresetActive ? `${pomodoro.focusMinutes}p` : 'Tùy chỉnh'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Inline Custom Minutes Pop-bar (1–180p) */}
              {customMinutesOpen && (
                <form
                  onSubmit={handleApplyCustomMinutes}
                  className="flex items-center justify-center gap-2 pt-1"
                >
                  <label
                    htmlFor="custom-focus-minutes"
                    className="text-xs text-[#6B655E] dark:text-[#A6A096] whitespace-nowrap"
                  >
                    Nhập phút (1–180):
                  </label>
                  <input
                    id="custom-focus-minutes"
                    type="number"
                    min={1}
                    max={180}
                    value={customMinutesInput}
                    onChange={(e) => setCustomMinutesInput(e.target.value)}
                    className="w-20 px-2.5 py-1 text-xs font-sans tabular-nums rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    Áp dụng
                  </button>
                </form>
              )}

              {/* Row 2: Breaks & Flow Stopwatch */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onSwitchPhase('short_break');
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                    pomodoro.phase === 'short_break'
                      ? 'border-[#3F6B4E] bg-[#3F6B4E]/12 text-[#244731] dark:border-[#7EA88B] dark:bg-[#7EA88B]/18 dark:text-[#B4DBC0] font-medium'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  Nghỉ ngắn ({pomodoro.shortBreakMinutes}p)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onSwitchPhase('long_break');
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                    pomodoro.phase === 'long_break'
                      ? 'border-[#3F6B4E] bg-[#3F6B4E]/12 text-[#244731] dark:border-[#7EA88B] dark:bg-[#7EA88B]/18 dark:text-[#B4DBC0] font-medium'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  Nghỉ dài ({pomodoro.longBreakMinutes}p)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onSwitchPhase('flow');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                    isFlowMode
                      ? 'border-[#3F6B4E] bg-[#3F6B4E] text-white dark:border-[#7EA88B] dark:bg-[#7EA88B] dark:text-[#141312] font-medium'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                  }`}
                  title="Đếm xuôi liên tục không bị ngắt khi đang vào luồng code C++ hoặc làm bài khó"
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>⏱️ Flow Đếm xuôi</span>
                </button>
              </div>

              {/* Row 3: Auto-Cycle Pomodoro Toggle + 3 1-Tap Rhythm Packages + Crisp Status Line */}
              <div className="pt-2.5 mt-1 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onToggleAutoCycle();
                    }}
                    aria-pressed={pomodoro.autoCycleEnabled}
                    title="Tự động luân phiên Học ↔ Nghỉ với 5 giây đếm ngược chuyển pha trên mọi tab"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                      pomodoro.autoCycleEnabled
                        ? 'border-[#3F6B4E] bg-[#3F6B4E] text-white dark:border-[#7EA88B] dark:bg-[#7EA88B] dark:text-[#141312] font-medium'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5 shrink-0" />
                    <span>🔁 Tự động luân phiên Học ↔ Nghỉ</span>
                    <span className="opacity-85">· {pomodoro.autoCycleEnabled ? 'BẬT' : 'TẮT'}</span>
                  </button>

                  {AUTO_CYCLE_PRESETS.map((pkg) => {
                    const active =
                      pomodoro.phase !== 'flow' && pomodoro.autoCyclePresetId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setCustomMinutesOpen(false);
                          onSelectAutoCyclePreset(pkg.id);
                        }}
                        aria-pressed={active}
                        title={`${pkg.label} (${pkg.longBreakSummary})`}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-sans tabular-nums active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#F3F1EC] dark:border-[#F2EFE9]/75 dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                        }`}
                      >
                        {pkg.compactLabel}
                        <span className="hidden sm:inline font-sans font-normal opacity-75">
                          {' '}
                          · {pkg.sessionsPerCycle}p→{pkg.longBreakMinutes}p
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Clean unboxed Auto-Cycle live indicator line */}
                <p className="text-center text-xs text-[#57524C] dark:text-[#B5AFA5] tabular-nums">
                  {autoCycleSummary.full}
                </p>

                {/* Quick 1-Tap Study Method Rhythm Switcher */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {STUDY_METHOD_RHYTHMS.map((method) => {
                    const preset = method.timerPreset!;
                    const isActive =
                      preset.mode === 'flow'
                        ? isFlowMode
                        : !isFlowMode &&
                          pomodoro.phase === 'focus' &&
                          pomodoro.focusMinutes === preset.focusMinutes &&
                          pomodoro.shortBreakMinutes === preset.shortBreakMinutes;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => applyMethodTimerPreset(preset, method.name)}
                        title={method.tagline}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'border-[#3F6B4E] bg-[#3F6B4E]/12 text-[#244731] dark:border-[#7EA88B] dark:bg-[#7EA88B]/18 dark:text-[#B4DBC0]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] text-stone-600 dark:text-stone-300 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                        }`}
                      >
                        <span aria-hidden="true">{method.emoji}</span>
                        <span className="tabular-nums">{method.shortLabel}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setSelectedMethodId('feynman');
                      setMethodsOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-[#D8D3C8] dark:border-[#3A3732] text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                    title="Mở kho 12 phương pháp: Feynman, Blurting, Cornell, SQ3R, Học xen kẽ..."
                  >
                    <span aria-hidden="true">📚</span>
                    <span>Khác (7)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 5-Second Auto-Cycle Transition Countdown Banner */}
            {renderPendingTransitionBanner(false)}

            {/* Post-Session 1-Click Task Completion Banner */}
            {pomodoro.lastCompleted && (
              <div className="px-4 py-3 rounded-xl border border-[#3F6B4E]/35 dark:border-[#7EA88B]/35 bg-[#3F6B4E]/8 dark:bg-[#7EA88B]/12 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Hoàn thành +{pomodoro.lastCompleted.minutes} phút thật · đã cập nhật Nhiệt học 365 ✨
                  </p>
                  <p className="text-[#57524C] dark:text-[#C7C2BA] truncate mt-0.5">
                    {pomodoro.lastCompleted.linkedTaskTitle
                      ? `Đầu việc: ${pomodoro.lastCompleted.linkedTaskTitle}`
                      : pomodoro.lastCompleted.note}
                    {pomodoro.lastCompleted.distractionCount > 0
                      ? ` · ${pomodoro.lastCompleted.distractionCount} lần xao nhãng`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pomodoro.lastCompleted.linkedTaskId &&
                    !pomodoro.lastCompleted.taskMarkedDone && (
                      <button
                        type="button"
                        onClick={() => {
                          playSuccessChime();
                          onMarkTaskDone(pomodoro.lastCompleted!.linkedTaskId!);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312] font-medium hover:opacity-92 whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Đánh dấu xong việc</span>
                      </button>
                    )}
                  {pomodoro.lastCompleted.taskMarkedDone && (
                    <span className="inline-flex items-center gap-1 text-[#3F6B4E] dark:text-[#86B394] font-medium whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đã xong việc</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onDismissLastCompleted}
                    className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:text-[#A6A096] dark:hover:text-[#F2EFE9] cursor-pointer"
                    aria-label="Đóng thông báo hoàn thành phiên"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Circular SVG Progress Ring + Big Tabular Clock + 4-Session Cycle */}
            <div className="flex flex-col items-center justify-center py-1 space-y-4">
              <div
                className="relative flex items-center justify-center"
                style={{ width: ringSize, height: ringSize }}
              >
                <svg
                  width={ringSize}
                  height={ringSize}
                  viewBox={`0 0 ${ringSize} ${ringSize}`}
                  className="-rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringRadius}
                    fill="none"
                    strokeWidth={ringStroke}
                    className="stroke-[#EAE6DE] dark:stroke-[#2A2825]"
                  />
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringRadius}
                    fill="none"
                    strokeWidth={ringStroke}
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className={`${ringStrokeClass} transition-[stroke-dashoffset] duration-700 ease-out`}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5">
                  <span className="text-xs font-medium text-[#6B655E] dark:text-[#A6A096]">
                    {phaseHeadline}
                  </span>
                  <p className="mt-1 text-5xl sm:text-6xl font-mono font-medium tracking-tight tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                    {clockText}
                  </p>

                  {/* Dynamic Session Cycle Dots (3 or 4 sessions per cycle) */}
                  <div className="mt-3 flex items-center gap-2">
                    <div
                      className="flex items-center gap-1.5"
                      title={`Chu kỳ ${sessionsPerCycle} phiên: đã xong ${completedCycleCount}/${sessionsPerCycle} phiên (xong phiên thứ ${sessionsPerCycle} tự sang Nghỉ dài ${pomodoro.longBreakMinutes}p)`}
                    >
                      {Array.from({ length: sessionsPerCycle }, (_, idx) => (
                        <span
                          key={idx}
                          className={`w-2 h-2 rounded-full transition-colors ${
                            idx < completedCycleCount
                              ? 'bg-[#1C1917] dark:bg-[#E5C07B]'
                              : 'border border-[#B8B0A4] dark:border-[#4A463F]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                      {completedCycleCount}/{sessionsPerCycle}
                    </span>
                    {completedCycleCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onResetCycle();
                        }}
                        className="text-[11px] text-[#7D766D] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline underline-offset-2 cursor-pointer"
                        title={`Đặt lại chu kỳ ${sessionsPerCycle} phiên về 0/${sessionsPerCycle}`}
                      >
                        Đặt lại
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Session Goal Input + Real Planner Task / Subject Picker */}
              <div className="w-full max-w-lg space-y-2">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <select
                    value={pomodoro.domain}
                    onChange={(e) => onUpdatePomodoro({ domain: e.target.value as DomainId })}
                    aria-label="Chọn lĩnh vực học"
                    className="w-full sm:w-auto px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    {DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.shortLabel}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={pomodoro.sessionNote}
                    onChange={(e) => onUpdatePomodoro({ sessionNote: e.target.value })}
                    placeholder={`Phiên này ${displayUser.toLowerCase()} muốn hoàn thành việc gì nào?`}
                    className="w-full flex-1 min-w-0 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A]"
                  />

                  {/* 1-Tap Picker from Real Planner Tasks (incl. 1-3-7-14) & Subjects */}
                  <div ref={goalPickerRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setGoalPickerOpen((v) => !v);
                      }}
                      aria-expanded={goalPickerOpen}
                      className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        linkedTask || linkedSubject
                          ? 'border-[#3F6B4E] bg-[#3F6B4E]/10 text-[#244731] dark:border-[#7EA88B] dark:bg-[#7EA88B]/15 dark:text-[#B4DBC0]'
                          : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E]'
                      }`}
                    >
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      <span>Kế hoạch / Môn</span>
                      <ChevronDown className="w-3 h-3 opacity-70" />
                    </button>

                    {goalPickerOpen && (
                      <div className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-2.5rem)] rounded-xl border border-[#E2DDD4] dark:border-[#32302C] bg-[#FFFFFF] dark:bg-[#1A1A18] shadow-xl z-30 p-3 space-y-3 max-h-80 overflow-y-auto">
                        {/* Section A: Open Planner Tasks (including 1-3-7-14 spaced reviews) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[#57524C] dark:text-[#B5AFA5] px-1">
                            <span className="inline-flex items-center gap-1">
                              <CalendarCheck2 className="w-3.5 h-3.5" />
                              <span>Việc đang mở trong Kế hoạch ({openTasks.length})</span>
                            </span>
                          </div>
                          {openTasks.length === 0 ? (
                            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] px-1 py-1.5">
                              Chưa có đầu việc mở nào trong Kế hoạch.
                            </p>
                          ) : (
                            <div className="space-y-1">
                              {openTasks.slice(0, 10).map((task) => {
                                const isSpaced = task.tags?.some((tag) =>
                                  /1-3-7-14|ôn tập|spaced/i.test(tag)
                                );
                                const selected = pomodoro.linkedTaskId === task.id;
                                return (
                                  <button
                                    key={task.id}
                                    type="button"
                                    onClick={() => handleAttachTask(task)}
                                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                                      selected
                                        ? 'border-[#3F6B4E] bg-[#3F6B4E]/10 dark:border-[#7EA88B] dark:bg-[#7EA88B]/15'
                                        : 'border-transparent hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                                    }`}
                                  >
                                    <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] line-clamp-1">
                                      {task.title}
                                    </p>
                                    <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums">
                                      {DOMAIN_MAP[task.domain]?.shortLabel}
                                      {isSpaced ? ' · Lịch ôn 1-3-7-14' : ''}
                                      {task.dueDate ? ` · Hạn ${formatShortDateVi(task.dueDate)}` : ''}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Section B: Real Subjects */}
                        {subjects.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#57524C] dark:text-[#B5AFA5] px-1">
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Môn học của {displayUser.toLowerCase()} ({subjects.length})</span>
                            </div>
                            <div className="space-y-1">
                              {subjects.map((subj) => {
                                const selected =
                                  !pomodoro.linkedTaskId && pomodoro.linkedSubjectId === subj.id;
                                return (
                                  <button
                                    key={subj.id}
                                    type="button"
                                    onClick={() => handleAttachSubject(subj)}
                                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                                      selected
                                        ? 'border-[#3F6B4E] bg-[#3F6B4E]/10 dark:border-[#7EA88B] dark:bg-[#7EA88B]/15'
                                        : 'border-transparent hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                                    }`}
                                  >
                                    <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                      {subj.code} · {subj.name}
                                    </p>
                                    <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                                      {DOMAIN_MAP[subj.domain]?.shortLabel}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Linked Task / Subject Status Line */}
                {(linkedTask || linkedSubject) && (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] text-xs">
                    <span className="text-[#57524C] dark:text-[#C7C2BA] truncate">
                      Đang gắn:{' '}
                      <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {linkedTask
                          ? linkedTask.title
                          : `${linkedSubject!.code} · ${linkedSubject!.name}`}
                      </strong>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {linkedTask && linkedTask.status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSuccessChime();
                            onMarkTaskDone(linkedTask.id);
                          }}
                          className="text-[11px] font-medium text-[#3F6B4E] dark:text-[#86B394] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Đánh dấu xong ✓
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onUpdatePomodoro({ linkedTaskId: null, linkedSubjectId: null });
                        }}
                        className="text-[#7D766D] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        title="Gỡ liên kết mục tiêu"
                        aria-label="Gỡ liên kết mục tiêu"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Primary Play/Pause, +5p / Finish Flow, Reset & Bell */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    resumeAudioContext();
                    onUpdatePomodoro({ isRunning: !pomodoro.isRunning, pendingTransition: null });
                  }}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  {pomodoro.isRunning ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                  <span>{pomodoro.isRunning ? 'Tạm dừng' : 'Bắt đầu'}</span>
                </button>

                {!isFlowMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onAddFiveMinutes();
                    }}
                    className="inline-flex items-center gap-1 px-4 py-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                    title="Cộng thêm 5 phút ngay lập tức khi đang vào luồng"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>5 phút</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishFlowClick}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#3F6B4E] text-white dark:bg-[#7EA88B] dark:text-[#141312] text-xs font-medium hover:opacity-92 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                    title="Lưu đúng số phút tập trung thực tế vào nhật ký Focus & Nhiệt học 365"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Hoàn thành &amp; Lưu phiên</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onResetTimer();
                  }}
                  className="p-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] active:scale-[0.98] transition-all cursor-pointer"
                  title="Đặt lại đồng hồ"
                  aria-label="Đặt lại đồng hồ"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => playCompletionChime('focus_done', { force: true })}
                  className="p-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] active:scale-[0.98] transition-all cursor-pointer"
                  title={`Nghe thử ${currentChimeVoiceMeta.label}`}
                  aria-label="Nghe thử chuông kết thúc"
                >
                  <Bell className="w-4 h-4" />
                </button>
              </div>

              {flowHint && (
                <p className="text-xs text-center text-amber-700 dark:text-amber-300">
                  {flowHint}
                </p>
              )}
            </div>

            {/* Upgraded Tiếng tích-tắc 3-Voice Control + Volume + Distraction Counter + Notifications */}
            <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] space-y-3">
              {/* Row 1: Tiếng tích-tắc toggle + 3 Voices + Independent Volume Slider */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleSecondTick}
                    aria-pressed={audioPrefs.pomodoroTickEnabled}
                    title="Bật/tắt tiếng tích-tắc đếm giây êm dịu mỗi giây khi đồng hồ chạy"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                      audioPrefs.pomodoroTickEnabled
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    <span>Tiếng tích-tắc</span>
                    <span className="opacity-80">
                      · {audioPrefs.pomodoroTickEnabled ? 'BẬT' : 'TẮT'}
                    </span>
                  </button>

                  {TICK_VOICE_OPTIONS.map((v) => {
                    const active = audioPrefs.tickVoice === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectTickVoice(v.id)}
                        aria-pressed={active}
                        title={v.description}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#1C1917]/75 bg-[#F3F1EC] dark:border-[#F2EFE9]/65 dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#A6A096] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>

                {/* Dedicated Tick Volume Slider (0–100%) */}
                <div className="flex items-center gap-2 sm:min-w-[168px]">
                  <Volume2 className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#A6A096] shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={audioPrefs.tickVolume}
                    onChange={(e) => handleTickVolumeChange(Number(e.target.value))}
                    onMouseUp={() => playSecondTick(true, true)}
                    onTouchEnd={() => playSecondTick(true, true)}
                    aria-label="Âm lượng tiếng tích-tắc"
                    className="flex-1 sm:w-24 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                  />
                  <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                    {Math.round(audioPrefs.tickVolume * 100)}%
                  </span>
                </div>
              </div>

              {/* Row 2: Completion Chime (3 Voices + Dedicated Volume + Preview) */}
              <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleCompletionChime}
                      aria-pressed={audioPrefs.completionChimeEnabled}
                      title="Bật/tắt chuông Web Audio tự động khi đồng hồ chạm 00:00 ở mọi tab (tự giảm nhẹ nhạc nền lúc chuông ngân)"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                        audioPrefs.completionChimeEnabled
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                      }`}
                    >
                      <span>Báo xong phiên 🔔</span>
                      <span className="opacity-80">
                        · {audioPrefs.completionChimeEnabled ? 'BẬT' : 'TẮT'}
                      </span>
                    </button>

                    {COMPLETION_CHIME_OPTIONS.map((chime) => {
                      const active = audioPrefs.completionChimeVoice === chime.id;
                      return (
                        <button
                          key={chime.id}
                          type="button"
                          onClick={() => handleSelectCompletionChimeVoice(chime.id)}
                          aria-pressed={active}
                          title={chime.description}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-[#1C1917]/75 bg-[#F3F1EC] dark:border-[#F2EFE9]/65 dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#A6A096] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                          }`}
                        >
                          {chime.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dedicated Chime Volume Slider (0–100%) */}
                  <div className="flex items-center gap-2 sm:min-w-[168px]">
                    <Bell className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#A6A096] shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={audioPrefs.completionChimeVolume}
                      onChange={(e) => handleCompletionChimeVolumeChange(Number(e.target.value))}
                      onMouseUp={() => playCompletionChime('focus_done', { force: true })}
                      onTouchEnd={() => playCompletionChime('focus_done', { force: true })}
                      aria-label="Âm lượng chuông báo kết thúc phiên"
                      className="flex-1 sm:w-24 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                    />
                    <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                      {Math.round(audioPrefs.completionChimeVolume * 100)}%
                    </span>
                  </div>
                </div>

                {/* Preview Chime Buttons + Brief Audio Behavior Note */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#A6A096]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => playCompletionChime('focus_done', { force: true })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                      title="Nghe thử chuông khi hoàn tất phiên Học (luôn phát để kiểm tra)"
                    >
                      <span>🔔 Nghe thử</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => playCompletionChime('break_done', { force: true })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#57524C] dark:text-[#B5AFA5] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                      title="Nghe thử chuông sáng tỉnh táo khi hết giờ Nghỉ"
                    >
                      <span>☕ Nghe chuông hết nghỉ</span>
                    </button>
                  </div>
                  <span className="truncate">
                    Tự giảm nhẹ nhạc nền khi chuông ngân · Tắt tích-tắc trong giờ nghỉ
                  </span>
                </div>
              </div>

              {/* Row 3: Distraction Counter + Browser Notification + Stop Background Audio */}
              <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        onIncrementDistraction();
                      }}
                      title="Ghi nhận nhẹ 1 lần xao nhãng để tự quan sát & giảm mất tập trung"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        +1 lần xao nhãng ({pomodoro.distractionCount})
                      </span>
                    </button>
                    {pomodoro.distractionCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onResetDistraction();
                        }}
                        title="Đặt lại bộ đếm xao nhãng về 0"
                        aria-label="Đặt lại bộ đếm xao nhãng"
                        className="px-2 py-1.5 border-l border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#7D766D] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                      >
                        0
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleTogglePomodoroNotification()}
                    aria-pressed={pomodoroNotifOn}
                    title="Bật/tắt pop-up thông báo của trình duyệt khi hoàn thành phiên (độc lập với chuông Web Audio)"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                      pomodoroNotifOn
                        ? 'border-[#3F6B4E] bg-[#3F6B4E]/12 text-[#244731] dark:border-[#7EA88B] dark:bg-[#7EA88B]/18 dark:text-[#B4DBC0] font-medium'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    <span>Thông báo trình duyệt {pomodoroNotifOn ? '· BẬT' : ''}</span>
                  </button>
                </div>

                {anyAudioActive && (
                  <button
                    type="button"
                    onClick={handleStopEverything}
                    className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors whitespace-nowrap cursor-pointer"
                    title="Tắt toàn bộ nhạc nền và lớp âm thanh thiên nhiên"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Tắt âm thanh nền</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Studio Column: Scratchpad & 4-4-4 Box Breathing Switcher */}
          {scratchOpen && (
            <div className="lg:col-span-5 p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
                <div className="inline-flex p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#24221F]">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setSideTab('scratchpad');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all whitespace-nowrap cursor-pointer ${
                      sideTab === 'scratchpad'
                        ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                        : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <StickyNote className="w-3.5 h-3.5" />
                    <span>Giấy nháp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setSideTab('breathing');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all whitespace-nowrap cursor-pointer ${
                      sideTab === 'breathing'
                        ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                        : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>Hít thở 4-4-4</span>
                  </button>
                </div>
              </div>

              {sideTab === 'scratchpad' ? (
                <>
                  <p className="mt-3 text-xs text-[#6B655E] dark:text-[#A6A096]">
                    Ghi nhanh ý nghĩ thoáng qua để không bị phân tâm khỏi phiên học.
                  </p>
                  <textarea
                    value={scratchpad}
                    onChange={(e) => onChangeScratchpad(e.target.value)}
                    placeholder="Gõ nhanh ý tưởng, việc chợt nhớ hoặc câu hỏi cần tra cứu sau..."
                    className="flex-1 min-h-[240px] mt-3 w-full bg-transparent text-sm leading-relaxed text-[#1C1917] dark:text-[#E5E0D8] placeholder:text-[#8A837A] focus:outline-none resize-none"
                  />
                  <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#7D766D] dark:text-[#9B958C]">
                      Tự động lưu cục bộ · Đồng bộ với Bảng dưới
                    </span>
                    <button
                      type="button"
                      disabled={!scratchpad.trim()}
                      onClick={onSaveScratchpadToNote}
                      className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] underline underline-offset-4 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      Chuyển thành Ghi chú
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col justify-center pt-4">
                  <BoxBreathingWidget durationSeconds={60} />
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      )}

      {/* Quiet Companion Strip: Compact Knowledge Tree Bonsai + 1-Line Post-Focus Breakthrough (Hidden in Zen Fullscreen) */}
      {!isFullscreen && (
        <section
          aria-label="Cây Tri Thức đồng hành và ghi nhanh dấu ấn Focus"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        >
          <div className="lg:col-span-5 min-w-0">
            <KnowledgeTreeCard
              compact
              todayStudyMinutes={todayMinutes}
              totalStudyMinutes={totalStudyMinutes}
              completedLessonsCount={effectiveCompletedLessonsCount}
              totalCurriculumLessonsCount={CATALOG_LESSON_COUNT}
              streakDays={focusStreakDays}
              companionState={companionState}
              companionName={displayCompanion}
              userName={displayUser}
              sessionActive={pomodoro.isRunning}
              className="h-full flex flex-col justify-center"
            />
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="focus-breakthrough-input"
                  className="inline-flex items-center gap-1.5 text-sm font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  <PenLine className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                  <span>Vỡ ra điều gì sau phiên Focus này?</span>
                </label>
                <span className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                  Lưu thẳng vào Dòng thời gian · Tưới cây
                </span>
              </div>
            </div>

            <form
              onSubmit={handleSaveFocusBreakthrough}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <input
                id="focus-breakthrough-input"
                type="text"
                value={focusBreakthrough}
                onChange={(e) => setFocusBreakthrough(e.target.value)}
                onKeyDown={(e) => {
                  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                    playTypingKeySound(e.key);
                  }
                }}
                placeholder={`Ghi nhanh 1 câu ngắn điều ${displayUser.toLowerCase()} vừa thông suốt...`}
                className="flex-1 min-w-0 min-h-[40px] px-3.5 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] transition-colors"
              />
              <button
                type="submit"
                disabled={!focusBreakthrough.trim()}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#3F6B4E] text-[#FAF9F6] dark:bg-[#7EA88B] dark:text-[#141312] text-xs font-medium hover:opacity-92 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Lưu &amp; Tưới cây</span>
              </button>
            </form>

            {focusBreakthroughNotice ? (
              <p className="text-xs font-medium text-[#3F6B4E] dark:text-[#86B394]">
                {focusBreakthroughNotice}
              </p>
            ) : latestBreakthrough ? (
              <p className="text-xs text-stone-600 dark:text-stone-300 truncate">
                Gần nhất ({formatShortDateVi(latestBreakthrough.date)}):{' '}
                <span className="text-[#1C1917] dark:text-[#F2EFE9]">
                  “{latestBreakthrough.text}”
                </span>
              </p>
            ) : (
              <p className="text-xs text-stone-600 dark:text-stone-300">
                Mỗi dòng ghi lại sau khi tập trung sẽ giúp Cây Tri Thức lớn thêm một nhịp.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Study Music Player Card (Kept mounted via CSS hidden in Zen Fullscreen so Lyria 4 AI audio never interrupts!) */}
      <section
        ref={musicCardRef}
        aria-label="Trình phát nhạc nền học tập"
        className={`${
          isFullscreen ? 'hidden' : ''
        } p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-5`}
      >
        {/* Card Header + 3-Tab Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE6] dark:border-[#262422]">
          <div className="min-w-0">
            <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-2">
              <span>Nhạc nền học tập 🎵</span>
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#A6A096] mt-0.5">
              {aiIsPlaying && selectedAiTrack
                ? `Đang phát nhạc AI: ${selectedAiTrack.title}${
                    activeNatureCount > 0 ? ` · +${activeNatureCount} lớp thiên nhiên` : ''
                  }`
                : studyAudio.isMusicPlaying
                  ? `Đang phát: ${activeTrackMeta.name}${
                      activeNatureCount > 0 ? ` · +${activeNatureCount} lớp thiên nhiên` : ''
                    }`
                  : studyAudio.isCustomPlaying && studyAudio.customFileName
                    ? `Đang phát tệp: ${studyAudio.customFileName}`
                    : youtubeVideoId
                      ? `Đang mở nhạc YouTube${
                          activeNatureCount > 0 ? ` · +${activeNatureCount} lớp thiên nhiên` : ''
                        }`
                      : activeNatureCount > 0
                        ? `Đang bật ${activeNatureCount} lớp âm thanh thiên nhiên`
                        : 'Âm nhạc tổng hợp ngoại tuyến, nhạc AI Lyria 4 hoặc YouTube & file MP3 của anh'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            <div
              role="tablist"
              aria-label="Nguồn nhạc nền học tập"
              className="inline-flex flex-wrap p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#24221F]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={musicTab === 'builtin'}
                onClick={() => {
                  playSoftTap();
                  setMusicTab('builtin');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all whitespace-nowrap cursor-pointer ${
                  musicTab === 'builtin'
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                    : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>Nhạc tích hợp</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={musicTab === 'ai'}
                onClick={() => {
                  playSoftTap();
                  setMusicTab('ai');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all whitespace-nowrap cursor-pointer ${
                  musicTab === 'ai'
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-emerald-800 dark:text-emerald-300 font-medium'
                    : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>🎵 Nhạc AI (Lyria 4)</span>
                {aiTracks.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-600/12 dark:bg-emerald-400/15 text-[10px] font-sans font-semibold tabular-nums leading-none">
                    {aiTracks.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={musicTab === 'external'}
                onClick={() => {
                  playSoftTap();
                  setMusicTab('external');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all whitespace-nowrap cursor-pointer ${
                  musicTab === 'external'
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                    : 'text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                <Youtube className="w-3.5 h-3.5" />
                <span>YouTube / File MP3</span>
              </button>
            </div>

            {anyAudioActive && (
              <button
                type="button"
                onClick={handleStopEverything}
                title="Dừng toàn bộ nhạc và âm thanh nền"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#57524C] dark:text-[#D5CFC4] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tắt hết</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: Built-in Melodic Study Tracks + Independent Nature Mixer */}
        {musicTab === 'builtin' && (
          <div className="space-y-5">
            {/* 4 Melodic Offline Tracks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {STUDY_TRACKS.map((track) => {
                const isSelected = studyAudio.activeTrack === track.id;
                const isPlayingThis = isSelected && studyAudio.isMusicPlaying;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectTrack(track.id)}
                    aria-pressed={isPlayingThis}
                    className={`text-left p-3.5 rounded-xl border transition-all active:scale-[0.99] cursor-pointer flex flex-col justify-between gap-2 ${
                      isPlayingThis
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : isSelected
                          ? 'border-[#B8B0A4] dark:border-[#4A463F] bg-[#FAF9F6] dark:bg-[#22201D] text-[#1C1917] dark:text-[#F2EFE9]'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/60 dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#C5BEB2] dark:hover:border-[#3E3B36]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-snug truncate">{track.name}</p>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            isPlayingThis
                              ? 'text-[#E5E0D8] dark:text-[#3A3733]'
                              : 'text-[#6B655E] dark:text-[#A6A096]'
                          }`}
                        >
                          {track.subtitle}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 mt-0.5 ${
                          isPlayingThis
                            ? 'text-[#FAF9F6] dark:text-[#141312]'
                            : 'text-[#7D766D] dark:text-[#8F897F]'
                        }`}
                        aria-hidden="true"
                      >
                        {isPlayingThis ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Music2 className="w-4 h-4" />
                        )}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] font-sans tabular-nums ${
                        isPlayingThis
                          ? 'text-[#D6D0C5] dark:text-[#57524C]'
                          : 'text-[#8A837A] dark:text-[#868077]'
                      }`}
                    >
                      {track.chords}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Playback & Music Volume Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleTogglePlayPauseBuiltin}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  {studyAudio.isMusicPlaying ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>{studyAudio.isMusicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}</span>
                </button>
                <span className="text-xs text-[#57524C] dark:text-[#B5AFA5] truncate">
                  {activeTrackMeta.name}
                  <span className="mx-1.5 text-[#C8C2B8] dark:text-[#45413C]" aria-hidden="true">·</span>
                  <span>{studyAudio.isMusicPlaying ? 'Đang phát ngoại tuyến' : 'Sẵn sàng phát ngay'}</span>
                </span>
              </div>

              <div className="flex items-center gap-3 sm:min-w-[230px]">
                <label
                  htmlFor="focus-music-volume"
                  className="inline-flex items-center gap-1.5 text-xs text-[#57524C] dark:text-[#B5AFA5] whitespace-nowrap"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Âm lượng nhạc</span>
                </label>
                <input
                  id="focus-music-volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={studyAudio.musicVolume}
                  onChange={(e) => handleMusicVolumeChange(Number(e.target.value))}
                  className="flex-1 sm:w-28 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                />
                <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                  {Math.round(studyAudio.musicVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Independent Nature Layer Mixer */}
            <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#57524C] dark:text-[#B5AFA5] mr-1 whitespace-nowrap">
                  Lớp nền thiên nhiên:
                </span>
                {NATURE_LAYERS.map(({ id, label, icon: Icon }) => {
                  const active = studyAudio.natureLayers[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleToggleNature(id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 sm:min-w-[230px]">
                <label
                  htmlFor="focus-nature-volume"
                  className="inline-flex items-center gap-1.5 text-xs text-[#57524C] dark:text-[#B5AFA5] whitespace-nowrap"
                >
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>Âm lượng nền</span>
                </label>
                <input
                  id="focus-nature-volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={studyAudio.natureVolume}
                  onChange={(e) => handleNatureVolumeChange(Number(e.target.value))}
                  className="flex-1 sm:w-28 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                />
                <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                  {Math.round(studyAudio.natureVolume * 100)}%
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Google Lyria 4 AI Study Music Library (IndexedDB Synced) */}
        {musicTab === 'ai' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Thư viện nhạc AI phòng thu 44.1 kHz Stereo MP3 (đồng bộ chung với Hỏi Em)
                </p>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                  Lưu bền vững ngay trên trình duyệt bằng IndexedDB · Hỗ trợ lặp vô hạn &amp; phối cùng lớp thiên nhiên
                </p>
              </div>
              <button
                type="button"
                disabled={generatingAiMusic}
                onClick={() => {
                  playSoftTap();
                  setMusicStudioOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                {generatingAiMusic ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>✨ Sáng tác nhạc AI (Lyria 4)</span>
              </button>
            </div>

            {generatingAiMusic && (
              <div className="px-4 py-3 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium">
                    Google Lyria 4 đang sáng tác bản nhạc học tập cho {displayUser.toLowerCase()}...
                  </p>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Anh cứ bật Pomodoro học bình thường nhé — nhạc xong sẽ tự lưu vào IndexedDB và hiện ngay tại đây.
                  </p>
                </div>
              </div>
            )}

            {aiMusicError && (
              <div className="px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2">
                <span className="min-w-0 break-words">{aiMusicError}</span>
                <button
                  type="button"
                  onClick={() => setAiMusicError(null)}
                  className="underline shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {aiTracksLoading && aiTracks.length === 0 ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang đọc thư viện nhạc AI từ IndexedDB...</span>
              </div>
            ) : aiTracks.length === 0 ? (
              <div className="py-9 px-4 text-center rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6]/70 dark:bg-[#161513] space-y-2.5">
                <Music2 className="w-7 h-7 mx-auto text-emerald-700/75 dark:text-emerald-400/75" />
                <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Chưa có bản nhạc AI nào trong thư viện
                </p>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-md mx-auto">
                  Bấm nút “✨ Sáng tác nhạc AI (Lyria 4)” để chọn nhanh 1 trong 6 phong cách học tập hoặc mô tả giai điệu riêng của {displayUser.toLowerCase()}.
                </p>
                <button
                  type="button"
                  disabled={generatingAiMusic}
                  onClick={() => {
                    playSoftTap();
                    setMusicStudioOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white dark:bg-emerald-500 dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sáng tác bản đầu tiên</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Active AI Track Player */}
                {selectedAiTrack && (
                  <div className="p-4 rounded-xl border border-emerald-300/75 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/20 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                            {selectedAiTrack.title}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-600/15 dark:bg-emerald-400/15 text-emerald-900 dark:text-emerald-200 whitespace-nowrap">
                            {selectedAiTrack.mode === 'clip'
                              ? 'Lyria 3 Clip · 30s'
                              : selectedAiTrack.model === 'lyria-3.5'
                                ? 'Lyria 3.5 · ~2 phút'
                                : 'Lyria 4 · 48kHz'}
                          </span>
                          {selectedAiTrack.instrumentalOnly && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-black/[0.06] dark:bg-white/10 text-[#57534E] dark:text-[#C7C2BA] whitespace-nowrap">
                              Không lời
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#A6A096] mt-0.5 line-clamp-2">
                          {selectedAiTrack.prompt}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleToggleAiPlayPause}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          {aiIsPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )}
                          <span>{aiIsPlaying ? 'Tạm dừng' : 'Phát ngay'}</span>
                        </button>
                      </div>
                    </div>

                    {activeAiAudioUrl && (
                      <audio
                        ref={aiAudioRef}
                        controls
                        loop={aiLoopEnabled}
                        preload="metadata"
                        src={activeAiAudioUrl}
                        onPlay={() => {
                          stopStudyMusic();
                          zenAudio.pauseCustomAudio();
                          setYoutubeVideoId(null);
                          if (aiAudioRef.current) {
                            aiAudioRef.current.volume = aiVolume;
                          }
                          setAiIsPlaying(true);
                        }}
                        onPause={() => setAiIsPlaying(false)}
                        onEnded={() => {
                          if (!aiLoopEnabled) setAiIsPlaying(false);
                        }}
                        className="w-full h-10"
                      />
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            setAiLoopEnabled((v) => !v);
                          }}
                          aria-pressed={aiLoopEnabled}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                            aiLoopEnabled
                              ? 'border-emerald-600/80 dark:border-emerald-400/70 bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#141312]'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57524C] dark:text-[#B5AFA5]'
                          }`}
                        >
                          <Repeat className="w-3.5 h-3.5" />
                          <span>{aiLoopEnabled ? 'Lặp vô hạn: BẬT' : 'Lặp vô hạn: TẮT'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            downloadMusicTrack(selectedAiTrack);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#E5E0D8] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-all cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Tải .mp3</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-3 sm:min-w-[220px]">
                        <label
                          htmlFor="focus-ai-music-volume"
                          className="inline-flex items-center gap-1.5 text-xs text-[#57524C] dark:text-[#B5AFA5] whitespace-nowrap"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Âm lượng AI</span>
                        </label>
                        <input
                          id="focus-ai-music-volume"
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={aiVolume}
                          onChange={(e) => setAiVolume(Number(e.target.value))}
                          className="flex-1 sm:w-28 accent-emerald-700 dark:accent-emerald-400 cursor-pointer"
                        />
                        <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                          {Math.round(aiVolume * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Saved AI Tracks List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-0.5">
                  {aiTracks.map((track) => {
                    const isSelected = selectedAiTrack?.id === track.id;
                    const isPlayingThis = isSelected && aiIsPlaying;
                    const sizeLabel = estimateAudioSizeLabel(track.audioBase64);
                    return (
                      <div
                        key={track.id}
                        className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'border-emerald-500/80 dark:border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/60 dark:bg-[#161513] hover:border-[#C5BEB2] dark:hover:border-[#3E3B36]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectAiTrack(track)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              isPlayingThis
                                ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#141312]'
                                : 'bg-[#EFECE6] dark:bg-[#262420] text-[#57534E] dark:text-[#C7C2BA]'
                            }`}
                          >
                            {isPlayingThis ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                              {track.title}
                            </p>
                            <p className="text-[10px] text-[#6B655E] dark:text-[#9B958C] truncate mt-0.5">
                              {track.mode === 'clip'
                                ? 'Clip 30s'
                                : track.model === 'lyria-3.5'
                                  ? 'Lyria 3.5'
                                  : 'Lyria 4 (48kHz)'}
                              {sizeLabel ? ` · ${sizeLabel}` : ''}
                              {track.source === 'tutor' ? ' · Hỏi Em' : ''}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              playSoftTap();
                              downloadMusicTrack(track);
                            }}
                            title="Tải tệp .mp3"
                            aria-label="Tải tệp MP3"
                            className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#262420] cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteAiId === track.id ? (
                            <button
                              type="button"
                              onClick={() => void handleDeleteAiTrack(track.id)}
                              className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-medium hover:bg-rose-700 cursor-pointer"
                            >
                              Xóa?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                playSoftTap();
                                setConfirmDeleteAiId(track.id);
                              }}
                              title="Xóa bản nhạc này"
                              aria-label="Xóa bản nhạc"
                              className="p-1.5 rounded-lg text-[#78716C] dark:text-[#9B958C] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Independent Nature Layer Mixer (also mixable with Lyria 4 AI music) */}
            <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#57524C] dark:text-[#B5AFA5] mr-1 whitespace-nowrap">
                  Phối thêm thiên nhiên:
                </span>
                {NATURE_LAYERS.map(({ id, label, icon: Icon }) => {
                  const active = studyAudio.natureLayers[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleToggleNature(id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 sm:min-w-[230px]">
                <label
                  htmlFor="focus-ai-nature-volume"
                  className="inline-flex items-center gap-1.5 text-xs text-[#57524C] dark:text-[#B5AFA5] whitespace-nowrap"
                >
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>Âm lượng nền</span>
                </label>
                <input
                  id="focus-ai-nature-volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={studyAudio.natureVolume}
                  onChange={(e) => handleNatureVolumeChange(Number(e.target.value))}
                  className="flex-1 sm:w-28 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                />
                <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-9 text-right">
                  {Math.round(studyAudio.natureVolume * 100)}%
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: YouTube Embed + Local MP3/WAV/M4A File Player */}
        {musicTab === 'external' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left: YouTube Study Player */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                  <Youtube className="w-4 h-4 text-[#57524C] dark:text-[#B5AFA5]" />
                  <span>Nhạc YouTube học bài</span>
                </h3>
                {youtubeVideoId && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setYoutubeVideoId(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Đóng trình phát</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleYouTubeSubmit} className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Link2 className="w-3.5 h-3.5 text-[#8A837A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={youtubeInput}
                    onChange={(e) => {
                      setYoutubeInput(e.target.value);
                      if (youtubeError) setYoutubeError(null);
                    }}
                    placeholder="Dán link YouTube (youtube.com/watch?v=... hoặc youtu.be/...)"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Phát</span>
                </button>
              </form>

              {youtubeError && (
                <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{youtubeError}</p>
              )}

              {/* 2 Quick YouTube Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#6B655E] dark:text-[#A6A096]">Gợi ý nhanh:</span>
                {YOUTUBE_PRESETS.map((preset) => {
                  const active = youtubeVideoId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        loadYouTubeById(preset.id, preset.url);
                      }}
                      title={preset.caption}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#E5E0D8] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                      }`}
                    >
                      <Disc3 className="w-3.5 h-3.5" />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              {youtubeVideoId && (
                <div className="rounded-xl overflow-hidden border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#141312]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1&rel=0&modestbranding=1`}
                    title="Trình phát YouTube nhạc học tập"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-44 sm:h-48 border-0 block"
                  />
                </div>
              )}
            </div>

            {/* Right: Local MP3 / WAV / M4A File Player */}
            <div className="space-y-3 lg:pl-6 lg:border-l lg:border-[#EFECE6] dark:lg:border-[#262422]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                  <FileAudio className="w-4 h-4 text-[#57524C] dark:text-[#B5AFA5]" />
                  <span>File nhạc từ máy (.mp3 / .wav / .m4a)</span>
                </h3>
                {studyAudio.customFileName && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      zenAudio.clearCustomAudio();
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#6B655E] dark:text-[#A6A096] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Gỡ tệp</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.wav,.m4a,audio/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {!studyAudio.customFileName ? (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    fileInputRef.current?.click();
                  }}
                  className="w-full py-6 px-4 rounded-xl border border-dashed border-[#CFC9BE] dark:border-[#3A3732] bg-[#FAF9F6] dark:bg-[#161513] hover:bg-[#F3F1EC] dark:hover:bg-[#1F1D1A] transition-colors text-center space-y-1.5 cursor-pointer"
                >
                  <Upload className="w-5 h-5 mx-auto text-[#57524C] dark:text-[#B5AFA5]" />
                  <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Chọn file .mp3, .wav hoặc .m4a từ máy tính
                  </p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    Phát cục bộ hoàn toàn, tự động lặp lại suốt phiên Pomodoro
                  </p>
                </button>
              ) : (
                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                        {studyAudio.customFileName}
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums mt-0.5">
                        {studyAudio.isCustomPlaying ? 'Đang phát' : 'Đã tạm dừng'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {formatAudioClock(studyAudio.customCurrentTime)} /{' '}
                        {formatAudioClock(studyAudio.customDuration)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        fileInputRef.current?.click();
                      }}
                      className="text-xs text-[#57524C] dark:text-[#B5AFA5] underline underline-offset-4 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                    >
                      Đổi file
                    </button>
                  </div>

                  {/* Seek Slider */}
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, studyAudio.customDuration || 1)}
                    step={0.5}
                    value={Math.min(
                      studyAudio.customCurrentTime,
                      Math.max(1, studyAudio.customDuration || 1)
                    )}
                    onChange={(e) => zenAudio.seekCustomAudio(Number(e.target.value))}
                    aria-label="Vị trí phát tệp nhạc"
                    className="w-full accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                  />

                  {/* Controls: Play/Pause, Loop, Volume */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setYoutubeVideoId(null);
                          zenAudio.toggleCustomAudio();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        {studyAudio.isCustomPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                        <span>{studyAudio.isCustomPlaying ? 'Tạm dừng' : 'Phát'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          zenAudio.setCustomAudioLoop(!studyAudio.customLoop);
                        }}
                        aria-pressed={studyAudio.customLoop}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all whitespace-nowrap cursor-pointer ${
                          studyAudio.customLoop
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5]'
                        }`}
                      >
                        <Repeat className="w-3.5 h-3.5" />
                        <span>Lặp lại</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="focus-custom-volume"
                        className="text-xs text-[#6B655E] dark:text-[#A6A096] whitespace-nowrap"
                      >
                        Âm lượng
                      </label>
                      <input
                        id="focus-custom-volume"
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={studyAudio.customVolume}
                        onChange={(e) => zenAudio.setCustomAudioVolume(Number(e.target.value))}
                        className="w-20 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                      />
                      <span className="text-xs font-sans tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-8 text-right">
                        {Math.round(studyAudio.customVolume * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {fileError && (
                <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{fileError}</p>
              )}

              {/* Quick Nature Layer Reminder in External Tab too */}
              <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#6B655E] dark:text-[#A6A096] mr-1">
                  Trộn thêm nền:
                </span>
                {NATURE_LAYERS.map(({ id, label }) => {
                  const active = studyAudio.natureLayers[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleToggleNature(id)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 rounded-md border text-[11px] transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#57524C] dark:text-[#B5AFA5] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Study Log & Manual Entry (Hidden in Fullscreen Mode) */}
      {!isFullscreen && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Manual Study Entry */}
          <form
            onSubmit={handleManualSubmit}
            className="lg:col-span-5 p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4"
          >
            <div>
              <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Ghi nhận phiên học thủ công
              </h2>
              <p className="text-xs text-[#6B655E] dark:text-[#A6A096] mt-0.5">
                Bổ sung thời gian đọc sách giấy, học nhóm hoặc làm bài ngoài máy tính.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#6B655E] dark:text-[#A6A096] mb-1">
                  Số phút học
                </label>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(Number(e.target.value) || 25)}
                  className="w-full px-3 py-2 text-sm font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B655E] dark:text-[#A6A096] mb-1">
                  Lĩnh vực
                </label>
                <select
                  value={manualDomain}
                  onChange={(e) => setManualDomain(e.target.value as DomainId)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#A6A096] mb-1">
                Nội dung đã học
              </label>
              <input
                type="text"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="Ví dụ: Đọc 30 trang sách thiết kế hệ thống..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#15803D] dark:text-[#4ADE80]">
                {savedNotice || ''}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Lưu nhật ký</span>
              </button>
            </div>
          </form>

          {/* Recent Study Sessions Table */}
          <div className="lg:col-span-7 p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
            <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
              Nhật ký phiên học gần đây
            </h2>

            {sessions.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#6B655E] dark:text-[#A6A096]">
                Chưa có phiên học nào — mình bắt đầu 1 phiên tập trung nhẹ nhàng cùng{' '}
                {displayCompanion.toLowerCase()} nhé ☕
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE6] dark:divide-[#262422] max-h-80 overflow-y-auto">
                {[...sessions]
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .slice(0, 15)
                  .map((s) => (
                    <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {s.note}
                        </p>
                        <p className="text-xs text-[#6B655E] dark:text-[#A6A096] tabular-nums mt-0.5">
                          {formatShortDateVi(s.date)} · {DOMAIN_MAP[s.domain].shortLabel}
                        </p>
                      </div>
                      <span className="font-sans text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                        +{s.minutes} phút
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      )}

      <MusicStudioModal
        open={musicStudioOpen}
        onClose={() => setMusicStudioOpen(false)}
        source="focus"
        submitting={generatingAiMusic}
        userName={displayUser}
        companionName={displayCompanion}
        onSubmit={(payload) => void handleGenerateAiMusic(payload)}
        onPlayInFocus={(track) => {
          setMusicTab('ai');
          setSelectedAiTrackId(track.id);
          autoPlayNextAiRef.current = true;
        }}
      />
    </div>
  );
};

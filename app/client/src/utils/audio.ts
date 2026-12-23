export type AmbientSoundType = 'none' | 'rain' | 'fireplace' | 'lofi' | 'waves';

export type StudyMusicTrack =
  | 'none'
  | 'lofi-rhodes'
  | 'rain-piano'
  | 'deep-ambient'
  | 'library-acoustic';

export type NatureLayerType = 'rain' | 'fireplace' | 'brown-noise';

export const STUDY_MUSIC_TRACK_LABELS: Record<Exclude<StudyMusicTrack, 'none'>, string> = {
  'lofi-rhodes': 'Lo-Fi Rhodes',
  'rain-piano': 'Piano Mưa Đêm',
  'deep-ambient': 'Ambient Sâu',
  'library-acoustic': 'Acoustic Thư viện',
};

const NATURE_LAYER_LABELS: Record<NatureLayerType, string> = {
  rain: 'Mưa nhẹ',
  fireplace: 'Lửa trại',
  'brown-noise': 'Ồn nâu',
};

export interface StudyAudioState {
  activeTrack: StudyMusicTrack;
  isMusicPlaying: boolean;
  musicVolume: number;
  natureLayers: Record<NatureLayerType, boolean>;
  natureVolume: number;
  customFileName: string | null;
  isCustomPlaying: boolean;
  customLoop: boolean;
  customVolume: number;
  customCurrentTime: number;
  customDuration: number;
  // Real-time summary fields for global Mini Music Pill
  isPlaying: boolean;
  trackLabel: string;
  hasNature: boolean;
  hasSession: boolean;
}

export type TickVoiceId = 'wood' | 'mechanical' | 'droplet';

export interface TickVoiceOption {
  id: TickVoiceId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
}

export const TICK_VOICE_OPTIONS: TickVoiceOption[] = [
  {
    id: 'wood',
    label: '🪵 Đồng hồ gỗ ấm',
    shortLabel: 'Gỗ ấm',
    emoji: '🪵',
    description: 'Tiếng gõ gỗ trầm ấm kiểu đồng hồ cơ cao cấp, luân phiên tick-tock nhẹ',
  },
  {
    id: 'mechanical',
    label: '⌚ Kim giây cơ học',
    shortLabel: 'Kim cơ',
    emoji: '⌚',
    description: 'Tiếng kim giây cơ học mảnh, sắc nét và đều nhịp',
  },
  {
    id: 'droplet',
    label: '💧 Nhịp giọt nước',
    shortLabel: 'Giọt nước',
    emoji: '💧',
    description: 'Tiếng nhịp giọt nước êm dịu thư giãn',
  },
];

export type CompletionChimeVoiceId = 'zen-bell' | 'victory-piano' | 'clear-bell';

export type CompletionChimeKind = 'focus_done' | 'break_done';

export interface CompletionChimeOption {
  id: CompletionChimeVoiceId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
}

export const COMPLETION_CHIME_OPTIONS: CompletionChimeOption[] = [
  {
    id: 'zen-bell',
    label: '🔔 Chuông Thiền Ấm',
    shortLabel: 'Thiền ấm',
    emoji: '🔔',
    description: '3 nốt ngân êm dịu đi lên khi học xong; 2 nốt sáng tỉnh táo khi hết giờ nghỉ',
  },
  {
    id: 'victory-piano',
    label: '🎹 Piano Chiến Thắng',
    shortLabel: 'Piano',
    emoji: '🎹',
    description: 'Hợp âm piano rải tươi sáng khi xong phiên học; hợp âm nhẹ gọi quay lại khi hết nghỉ',
  },
  {
    id: 'clear-bell',
    label: '⏰ Chuông Thanh Rõ',
    shortLabel: 'Thanh rõ',
    emoji: '⏰',
    description: 'Chuông trong trẻo nghe rõ ngay cả khi đang bật nhạc nền Lo-Fi hoặc Lyria',
  },
];

export interface CompletionChimePlayOptions {
  force?: boolean;
  voiceOverride?: CompletionChimeVoiceId;
  volumeOverride?: number;
}

export interface AudioPrefs {
  uiSoundsEnabled: boolean;
  typingSoundEnabled: boolean;
  pomodoroTickEnabled: boolean;
  tickVoice: TickVoiceId;
  tickVolume: number;
  uiVolume: number;
  completionChimeEnabled: boolean;
  completionChimeVoice: CompletionChimeVoiceId;
  completionChimeVolume: number;
  tickPrefsVersion?: number;
}

const AUDIO_PREFS_STORAGE_KEY = 'scholaros_audio_prefs_v1';
const TYPING_SOUND_STORAGE_KEY = 'scholaros_typing_sound_enabled';
const CURRENT_TICK_PREFS_VERSION = 2;

const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  uiSoundsEnabled: true,
  typingSoundEnabled: true,
  pomodoroTickEnabled: true,
  tickVoice: 'wood',
  tickVolume: 0.35,
  uiVolume: 0.6,
  completionChimeEnabled: true,
  completionChimeVoice: 'zen-bell',
  completionChimeVolume: 0.78,
  tickPrefsVersion: CURRENT_TICK_PREFS_VERSION,
};

function normalizeTickVoice(val: unknown): TickVoiceId {
  if (val === 'wood' || val === 'mechanical' || val === 'droplet') return val;
  return DEFAULT_AUDIO_PREFS.tickVoice;
}

function normalizeCompletionChimeVoice(val: unknown): CompletionChimeVoiceId {
  if (val === 'zen-bell' || val === 'victory-piano' || val === 'clear-bell') return val;
  return DEFAULT_AUDIO_PREFS.completionChimeVoice;
}

function clampUnit(val: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function readStoredTypingSoundPref(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TYPING_SOUND_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  } catch {
    return null;
  }
}

function writeStoredTypingSoundPref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TYPING_SOUND_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // Ignore storage write restriction
  }
}

function loadStoredAudioPrefs(): AudioPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_PREFS };
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    const dedicatedTyping = readStoredTypingSoundPref();
    if (!raw) {
      return {
        ...DEFAULT_AUDIO_PREFS,
        typingSoundEnabled:
          dedicatedTyping !== null ? dedicatedTyping : DEFAULT_AUDIO_PREFS.uiSoundsEnabled,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    const uiSoundsEnabled =
      typeof parsed.uiSoundsEnabled === 'boolean'
        ? parsed.uiSoundsEnabled
        : DEFAULT_AUDIO_PREFS.uiSoundsEnabled;
    const typingSoundEnabled =
      dedicatedTyping !== null ? dedicatedTyping : uiSoundsEnabled;
    const isV2TickPrefs = parsed.tickPrefsVersion === CURRENT_TICK_PREFS_VERSION;
    const pomodoroTickEnabled = isV2TickPrefs
      ? typeof parsed.pomodoroTickEnabled === 'boolean'
        ? parsed.pomodoroTickEnabled
        : DEFAULT_AUDIO_PREFS.pomodoroTickEnabled
      : true;
    const tickVoice = normalizeTickVoice(parsed.tickVoice);
    const tickVolume = clampUnit(
      typeof parsed.tickVolume === 'number' ? parsed.tickVolume : DEFAULT_AUDIO_PREFS.tickVolume,
      DEFAULT_AUDIO_PREFS.tickVolume
    );
    const completionChimeEnabled =
      typeof parsed.completionChimeEnabled === 'boolean'
        ? parsed.completionChimeEnabled
        : DEFAULT_AUDIO_PREFS.completionChimeEnabled;
    const completionChimeVoice = normalizeCompletionChimeVoice(parsed.completionChimeVoice);
    const completionChimeVolume = clampUnit(
      typeof parsed.completionChimeVolume === 'number'
        ? parsed.completionChimeVolume
        : DEFAULT_AUDIO_PREFS.completionChimeVolume,
      DEFAULT_AUDIO_PREFS.completionChimeVolume
    );
    return {
      uiSoundsEnabled,
      typingSoundEnabled,
      pomodoroTickEnabled,
      tickVoice,
      tickVolume,
      uiVolume: clampUnit(
        typeof parsed.uiVolume === 'number' ? parsed.uiVolume : DEFAULT_AUDIO_PREFS.uiVolume,
        DEFAULT_AUDIO_PREFS.uiVolume
      ),
      completionChimeEnabled,
      completionChimeVoice,
      completionChimeVolume,
      tickPrefsVersion: CURRENT_TICK_PREFS_VERSION,
    };
  } catch {
    return { ...DEFAULT_AUDIO_PREFS };
  }
}

const AMBIENT_FADE_IN_SEC = 0.4;
const AMBIENT_FADE_OUT_SEC = 0.3;
const MUSIC_FADE_IN_SEC = 0.75;
const MUSIC_FADE_OUT_SEC = 0.45;
const NATURE_FADE_IN_SEC = 0.5;
const NATURE_FADE_OUT_SEC = 0.35;
const MASTER_HEADROOM = 0.35;
const MUSIC_MASTER_HEADROOM = 0.46;
const NATURE_MASTER_HEADROOM = 0.36;
const KEY_TICK_THROTTLE_MS = 45;
const TYPING_THOCK_THROTTLE_MS = 22;

const IGNORED_TYPING_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Tab',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Escape',
  'Dead',
  'AltGraph',
  'NumLock',
  'ScrollLock',
  'Fn',
  'ContextMenu',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Insert',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
]);

interface ActiveNatureHandle {
  gain: GainNode;
  nodes: AudioNode[];
}

interface ActiveMusicSession {
  id: number;
  track: Exclude<StudyMusicTrack, 'none'>;
  busGain: GainNode;
  nodes: AudioNode[];
  timers: number[];
}

class ZenAudioEngine {
  private ctx: AudioContext | null = null;

  // Legacy ambient API state (kept for full backward compatibility)
  private ambientNodes: AudioNode[] = [];
  private ambientIntervals: number[] = [];
  private masterGain: GainNode | null = null;
  private currentSound: AmbientSoundType = 'none';
  private volume = 0.28;

  // Upgraded Study Music & Nature Mixer state
  private musicMasterGain: GainNode | null = null;
  private musicCompressor: DynamicsCompressorNode | null = null;
  private musicWarmFilter: BiquadFilterNode | null = null;
  private musicReverbSend: GainNode | null = null;
  private musicGraphNodes: AudioNode[] = [];

  private activeMusicSession: ActiveMusicSession | null = null;
  private musicSessionCounter = 0;
  private selectedTrack: StudyMusicTrack = 'lofi-rhodes';
  private isMusicPlayingState = false;
  private musicVolume = 0.58;

  private natureMasterGain: GainNode | null = null;
  private natureHandles = new Map<NatureLayerType, ActiveNatureHandle>();
  private natureVolume = 0.42;
  private natureLayerBuffers = new Map<string, AudioBuffer>();

  // Local custom audio file (MP3/WAV/M4A) player state
  private customAudioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private customFileName: string | null = null;
  private customLoop = true;
  private customVolume = 0.65;

  // Global mini-player session tracking (supports pause/resume across tabs)
  private hasStartedStudyAudio = false;
  private lastPlaybackSource: 'music' | 'custom' | 'nature' = 'music';
  private pausedNatureLayers: NatureLayerType[] = [];

  private studyAudioListeners = new Set<(state: StudyAudioState) => void>();
  private pendingCleanups = new Set<number>();

  // UI sound preferences & caches
  private prefs: AudioPrefs = loadStoredAudioPrefs();
  private prefListeners = new Set<(prefs: AudioPrefs) => void>();
  private lastKeyTickAt = 0;
  private lastTypingThockAt = 0;
  private softNoiseCache: { sampleRate: number; buffer: AudioBuffer } | null = null;

  // Smooth background audio ducking state while completion chimes ring
  private duckMultiplier = 1.0;
  private duckRestoreTimer: number | null = null;
  private duckRampTimer: number | null = null;
  private duckListeners = new Set<(multiplier: number) => void>();

  public getAudioPrefs(): AudioPrefs {
    return { ...this.prefs };
  }

  public getAudioDuckMultiplier(): number {
    return this.duckMultiplier;
  }

  public subscribeAudioDucking(listener: (multiplier: number) => void): () => void {
    this.duckListeners.add(listener);
    try {
      listener(this.duckMultiplier);
    } catch {
      // Ignore subscriber error
    }
    return () => {
      this.duckListeners.delete(listener);
    };
  }

  private emitDuckMultiplier(val: number): void {
    this.duckMultiplier = val;
    if (this.customAudioEl) {
      try {
        this.customAudioEl.volume = Math.max(0, Math.min(1, this.customVolume * val));
      } catch {
        // Ignore media element volume errors
      }
    }
    this.duckListeners.forEach((fn) => {
      try {
        fn(val);
      } catch {
        // Ignore subscriber error
      }
    });
  }

  private applyDuckGainTargets(factor: number, timeConstant = 0.08): void {
    if (!this.ctx || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    try {
      if (this.musicMasterGain) {
        const target = this.musicVolume * MUSIC_MASTER_HEADROOM * factor;
        this.holdParamAtNow(this.musicMasterGain.gain, now, target);
        this.musicMasterGain.gain.setTargetAtTime(target, now, timeConstant);
      }
      if (this.natureMasterGain) {
        const target = this.natureVolume * NATURE_MASTER_HEADROOM * factor;
        this.holdParamAtNow(this.natureMasterGain.gain, now, target);
        this.natureMasterGain.gain.setTargetAtTime(target, now, timeConstant);
      }
      if (this.masterGain) {
        const target = this.volume * MASTER_HEADROOM * factor;
        this.holdParamAtNow(this.masterGain.gain, now, target);
        this.masterGain.gain.setTargetAtTime(target, now, timeConstant);
      }
    } catch {
      // Ignore transient AudioParam errors
    }
  }

  /**
   * Temporarily ducks background study music (Lo-Fi, nature layers, custom file, and
   * subscribed Lyria 3.5 players) to ~32% for ~2.6s while a completion bell rings,
   * then smoothly restores original volume without interrupting playback.
   */
  public duckBackgroundAudio(holdMs = 2600, duckFactor = 0.32): void {
    if (typeof window === 'undefined') return;
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    if (this.duckRampTimer !== null) {
      window.clearInterval(this.duckRampTimer);
      this.duckRampTimer = null;
    }

    const clampedFactor = Math.max(0.15, Math.min(0.85, duckFactor));
    this.applyDuckGainTargets(clampedFactor, 0.055);
    this.emitDuckMultiplier(clampedFactor);

    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      this.applyDuckGainTargets(1.0, 0.16);

      // Smoothly ramp external HTMLAudioElement volumes (custom file & Lyria 3.5) back to 1.0
      const startVal = this.duckMultiplier;
      const steps = 10;
      let step = 0;
      this.duckRampTimer = window.setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / steps);
        const eased = 1 - Math.pow(1 - progress, 2);
        const nextVal = startVal + (1.0 - startVal) * eased;
        this.emitDuckMultiplier(nextVal);
        if (step >= steps && this.duckRampTimer !== null) {
          window.clearInterval(this.duckRampTimer);
          this.duckRampTimer = null;
          this.emitDuckMultiplier(1.0);
        }
      }, 45);
    }, Math.max(800, holdMs));
  }

  public resumeAudioContext(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  public isTypingSoundEnabled(): boolean {
    return this.prefs.uiSoundsEnabled && this.prefs.typingSoundEnabled;
  }

  public setTypingSoundEnabled(enabled: boolean): boolean {
    const nextVal = Boolean(enabled);
    writeStoredTypingSoundPref(nextVal);
    const patch: Partial<AudioPrefs> = nextVal
      ? { typingSoundEnabled: true, uiSoundsEnabled: true }
      : { typingSoundEnabled: false };
    const updated = this.updateAudioPrefs(patch);
    return updated.uiSoundsEnabled && updated.typingSoundEnabled;
  }

  public updateAudioPrefs(patch: Partial<AudioPrefs>): AudioPrefs {
    const next: AudioPrefs = {
      uiSoundsEnabled:
        typeof patch.uiSoundsEnabled === 'boolean'
          ? parsedBool(patch.uiSoundsEnabled, this.prefs.uiSoundsEnabled)
          : this.prefs.uiSoundsEnabled,
      typingSoundEnabled:
        typeof patch.typingSoundEnabled === 'boolean'
          ? patch.typingSoundEnabled
          : this.prefs.typingSoundEnabled,
      pomodoroTickEnabled:
        typeof patch.pomodoroTickEnabled === 'boolean'
          ? patch.pomodoroTickEnabled
          : this.prefs.pomodoroTickEnabled,
      tickVoice:
        patch.tickVoice !== undefined
          ? normalizeTickVoice(patch.tickVoice)
          : this.prefs.tickVoice,
      tickVolume:
        typeof patch.tickVolume === 'number'
          ? clampUnit(patch.tickVolume, this.prefs.tickVolume)
          : this.prefs.tickVolume,
      uiVolume:
        typeof patch.uiVolume === 'number'
          ? clampUnit(patch.uiVolume, this.prefs.uiVolume)
          : this.prefs.uiVolume,
      completionChimeEnabled:
        typeof patch.completionChimeEnabled === 'boolean'
          ? patch.completionChimeEnabled
          : this.prefs.completionChimeEnabled,
      completionChimeVoice:
        patch.completionChimeVoice !== undefined
          ? normalizeCompletionChimeVoice(patch.completionChimeVoice)
          : this.prefs.completionChimeVoice,
      completionChimeVolume:
        typeof patch.completionChimeVolume === 'number'
          ? clampUnit(patch.completionChimeVolume, this.prefs.completionChimeVolume)
          : this.prefs.completionChimeVolume,
      tickPrefsVersion: CURRENT_TICK_PREFS_VERSION,
    };
    this.prefs = next;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(next));
        if (typeof patch.typingSoundEnabled === 'boolean') {
          writeStoredTypingSoundPref(next.typingSoundEnabled);
        }
      }
    } catch {
      // Ignore storage write restriction
    }
    const snapshot = { ...next };
    this.prefListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {
        // Ignore subscriber error
      }
    });
    return snapshot;
  }

  public subscribeAudioPrefs(listener: (prefs: AudioPrefs) => void): () => void {
    this.prefListeners.add(listener);
    return () => {
      this.prefListeners.delete(listener);
    };
  }

  private resolveTrackLabel(
    isMusicPlaying: boolean,
    isCustomPlaying: boolean,
    activeNatureList: NatureLayerType[]
  ): string {
    const cleanCustomName = this.customFileName
      ? this.customFileName.replace(/\.[^/.]+$/, '').trim() || this.customFileName
      : null;

    if (isCustomPlaying && cleanCustomName) {
      return cleanCustomName;
    }
    if (isMusicPlaying && this.selectedTrack !== 'none') {
      return STUDY_MUSIC_TRACK_LABELS[this.selectedTrack];
    }
    if (activeNatureList.length > 0) {
      return activeNatureList.map((l) => NATURE_LAYER_LABELS[l]).join(' + ');
    }
    if (this.lastPlaybackSource === 'custom' && cleanCustomName) {
      return cleanCustomName;
    }
    if (this.lastPlaybackSource === 'nature' && this.pausedNatureLayers.length > 0) {
      return this.pausedNatureLayers.map((l) => NATURE_LAYER_LABELS[l]).join(' + ');
    }
    if (this.selectedTrack !== 'none') {
      return STUDY_MUSIC_TRACK_LABELS[this.selectedTrack];
    }
    return STUDY_MUSIC_TRACK_LABELS['lofi-rhodes'];
  }

  public getStudyAudioState(): StudyAudioState {
    const el = this.customAudioEl;
    const isMusicPlaying = this.isMusicPlayingState && this.activeMusicSession !== null;
    const isCustomPlaying = Boolean(el && !el.paused && !el.ended);
    const activeNatureList = (['rain', 'fireplace', 'brown-noise'] as NatureLayerType[]).filter(
      (layer) => this.natureHandles.has(layer)
    );
    const hasActiveNature = activeNatureList.length > 0;
    const isPlaying = isMusicPlaying || isCustomPlaying || hasActiveNature;
    const hasNature = hasActiveNature || (!isPlaying && this.pausedNatureLayers.length > 0);
    const trackLabel = this.resolveTrackLabel(isMusicPlaying, isCustomPlaying, activeNatureList);

    return {
      activeTrack: this.selectedTrack,
      isMusicPlaying,
      musicVolume: this.musicVolume,
      natureLayers: {
        rain: this.natureHandles.has('rain'),
        fireplace: this.natureHandles.has('fireplace'),
        'brown-noise': this.natureHandles.has('brown-noise'),
      },
      natureVolume: this.natureVolume,
      customFileName: this.customFileName,
      isCustomPlaying,
      customLoop: this.customLoop,
      customVolume: this.customVolume,
      customCurrentTime: el && Number.isFinite(el.currentTime) ? el.currentTime : 0,
      customDuration: el && Number.isFinite(el.duration) ? el.duration : 0,
      isPlaying,
      trackLabel,
      hasNature,
      hasSession: isPlaying || this.hasStartedStudyAudio,
    };
  }

  public subscribeStudyAudio(listener: (state: StudyAudioState) => void): () => void {
    this.studyAudioListeners.add(listener);
    return () => {
      this.studyAudioListeners.delete(listener);
    };
  }

  private emitStudyAudioState(): void {
    const snapshot = this.getStudyAudioState();
    this.studyAudioListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {
        // Ignore listener errors
      }
    });
  }

  private getEffectiveUiVolume(force = false): number {
    if (this.prefs.uiVolume <= 0.005) {
      return force ? 0.45 : 0;
    }
    return this.prefs.uiVolume;
  }

  private getSoftNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.softNoiseCache && this.softNoiseCache.sampleRate === ctx.sampleRate) {
      return this.softNoiseCache.buffer;
    }
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.25));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      smooth = smooth * 0.72 + white * 0.28;
      data[i] = smooth;
    }
    this.softNoiseCache = { sampleRate: ctx.sampleRate, buffer };
    return buffer;
  }

  private clampVolume(vol: number, fallback = this.volume): number {
    if (!Number.isFinite(vol)) return fallback;
    return Math.max(0, Math.min(1, vol));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
        this.musicMasterGain = null;
        this.musicCompressor = null;
        this.musicWarmFilter = null;
        this.musicReverbSend = null;
        this.musicGraphNodes = [];
        this.natureMasterGain = null;
        this.natureLayerBuffers.clear();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private holdParamAtNow(param: AudioParam, now: number, fallbackValue?: number): number {
    const current = Number.isFinite(param.value) ? param.value : (fallbackValue ?? 0);
    if (typeof param.cancelAndHoldAtTime === 'function') {
      try {
        param.cancelAndHoldAtTime(now);
        return current;
      } catch {
        // Fallback below if browser rejects cancelAndHoldAtTime
      }
    }
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
    return current;
  }

  private createSeamlessBuffer(
    ctx: AudioContext,
    durationSec: number,
    generator: (totalSamples: number) => Float32Array
  ): AudioBuffer {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.18), Math.floor(bufferSize / 6));
    const raw = generator(bufferSize + fadeSamples);

    // Remove DC offset so loops and fade ramps stay click-free
    let sum = 0;
    for (let i = 0; i < raw.length; i++) {
      sum += raw[i];
    }
    const mean = sum / raw.length;
    for (let i = 0; i < raw.length; i++) {
      raw[i] -= mean;
    }

    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      output[i] = raw[i] * fadeIn + raw[bufferSize + i] * fadeOut;
    }
    for (let i = fadeSamples; i < bufferSize; i++) {
      output[i] = raw[i];
    }

    return buffer;
  }

  private disposeNodes(nodes: AudioNode[]): void {
    nodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
      } catch {
        // Ignore already stopped nodes
      }
      try {
        node.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    });
  }

  // ===========================================================================
  // STUDY MUSIC ENGINE (OFFLINE MELODIC & HARMONIC WEB AUDIO SYNTHESIS)
  // ===========================================================================

  private ensureMusicMasterBus(ctx: AudioContext): {
    dryBus: GainNode;
    reverbSend: GainNode;
    masterGain: GainNode;
  } {
    if (this.musicMasterGain && this.musicWarmFilter && this.musicReverbSend) {
      return {
        dryBus: this.musicWarmFilter,
        reverbSend: this.musicReverbSend,
        masterGain: this.musicMasterGain,
      };
    }

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.musicVolume * MUSIC_MASTER_HEADROOM, now);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, now);
    compressor.knee.setValueAtTime(18, now);
    compressor.ratio.setValueAtTime(3.2, now);
    compressor.attack.setValueAtTime(0.015, now);
    compressor.release.setValueAtTime(0.24, now);

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(3400, now);
    warmFilter.Q.setValueAtTime(0.55, now);

    // Warm dual-tap room echo/reverb network (pure Web Audio, zero external files)
    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(0.32, now);

    const delayA = ctx.createDelay(1.0);
    delayA.delayTime.setValueAtTime(0.27, now);
    const delayB = ctx.createDelay(1.0);
    delayB.delayTime.setValueAtTime(0.41, now);

    const fbA = ctx.createGain();
    fbA.gain.setValueAtTime(0.36, now);
    const fbB = ctx.createGain();
    fbB.gain.setValueAtTime(0.32, now);

    const dampA = ctx.createBiquadFilter();
    dampA.type = 'lowpass';
    dampA.frequency.setValueAtTime(1450, now);
    const dampB = ctx.createBiquadFilter();
    dampB.type = 'lowpass';
    dampB.frequency.setValueAtTime(1180, now);

    const wetReturn = ctx.createGain();
    wetReturn.gain.setValueAtTime(0.42, now);

    // Cross-coupled warm delay feedback loop
    reverbSend.connect(delayA);
    reverbSend.connect(delayB);

    delayA.connect(dampA);
    dampA.connect(fbA);
    fbA.connect(delayB);
    dampA.connect(wetReturn);

    delayB.connect(dampB);
    dampB.connect(fbB);
    fbB.connect(delayA);
    dampB.connect(wetReturn);

    warmFilter.connect(compressor);
    wetReturn.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.musicMasterGain = masterGain;
    this.musicCompressor = compressor;
    this.musicWarmFilter = warmFilter;
    this.musicReverbSend = reverbSend;
    this.musicGraphNodes = [
      masterGain,
      compressor,
      warmFilter,
      reverbSend,
      delayA,
      delayB,
      fbA,
      fbB,
      dampA,
      dampB,
      wetReturn,
    ];

    return { dryBus: warmFilter, reverbSend, masterGain };
  }

  private ensureNatureMasterBus(ctx: AudioContext): GainNode {
    if (this.natureMasterGain) return this.natureMasterGain;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.natureVolume * NATURE_MASTER_HEADROOM, now);
    gain.connect(ctx.destination);
    this.natureMasterGain = gain;
    return gain;
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = this.clampVolume(v, this.musicVolume);
    if (this.musicMasterGain && this.ctx && this.ctx.state !== 'closed') {
      try {
        const now = this.ctx.currentTime;
        const target = this.musicVolume * MUSIC_MASTER_HEADROOM * this.duckMultiplier;
        this.holdParamAtNow(this.musicMasterGain.gain, now, target);
        this.musicMasterGain.gain.setTargetAtTime(target, now, 0.06);
      } catch {
        // Ignore transient AudioParam errors
      }
    }
    this.emitStudyAudioState();
  }

  public setNatureVolume(v: number): void {
    this.natureVolume = this.clampVolume(v, this.natureVolume);
    if (this.natureMasterGain && this.ctx && this.ctx.state !== 'closed') {
      try {
        const now = this.ctx.currentTime;
        const target = this.natureVolume * NATURE_MASTER_HEADROOM * this.duckMultiplier;
        this.holdParamAtNow(this.natureMasterGain.gain, now, target);
        this.natureMasterGain.gain.setTargetAtTime(target, now, 0.06);
      } catch {
        // Ignore transient AudioParam errors
      }
    }
    this.emitStudyAudioState();
  }

  public stopStudyMusic(): void {
    const session = this.activeMusicSession;
    this.activeMusicSession = null;
    this.isMusicPlayingState = false;
    this.musicSessionCounter += 1;

    if (!session) {
      this.emitStudyAudioState();
      return;
    }

    session.timers.forEach((id) => window.clearInterval(id));
    session.timers = [];

    if (this.ctx && this.ctx.state !== 'closed') {
      try {
        const now = this.ctx.currentTime;
        const cur = this.holdParamAtNow(session.busGain.gain, now, 1);
        if (cur > 0.0005) {
          session.busGain.gain.linearRampToValueAtTime(0, now + MUSIC_FADE_OUT_SEC);
        } else {
          session.busGain.gain.setValueAtTime(0, now);
        }
        const nodesToDispose = [...session.nodes, session.busGain];
        const timer = window.setTimeout(() => {
          this.pendingCleanups.delete(timer);
          this.disposeNodes(nodesToDispose);
        }, Math.ceil((MUSIC_FADE_OUT_SEC + 0.08) * 1000));
        this.pendingCleanups.add(timer);
        this.emitStudyAudioState();
        return;
      } catch {
        // Fall back to immediate disposal
      }
    }

    this.disposeNodes([...session.nodes, session.busGain]);
    this.emitStudyAudioState();
  }

  public startStudyMusic(track: StudyMusicTrack, volume?: number): void {
    if (typeof volume === 'number') {
      this.musicVolume = this.clampVolume(volume, this.musicVolume);
    }
    if (track === 'none') {
      this.stopStudyMusic();
      return;
    }

    this.selectedTrack = track;

    if (this.activeMusicSession && this.activeMusicSession.track === track && this.isMusicPlayingState) {
      this.ensureContext();
      this.setMusicVolume(this.musicVolume);
      return;
    }

    // Stop any previous music session cleanly (smooth crossfade) and pause custom file if playing
    this.stopStudyMusic();
    this.pauseCustomAudio();

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const { dryBus, reverbSend, masterGain } = this.ensureMusicMasterBus(ctx);
      const now = ctx.currentTime + 0.02;

      // Sync master gain immediately
      masterGain.gain.setTargetAtTime(this.musicVolume * MUSIC_MASTER_HEADROOM, now, 0.04);

      const busGain = ctx.createGain();
      busGain.gain.setValueAtTime(0.0001, now);
      busGain.gain.linearRampToValueAtTime(1.0, now + MUSIC_FADE_IN_SEC);
      busGain.connect(dryBus);
      busGain.connect(reverbSend);

      const sessionId = ++this.musicSessionCounter;
      const session: ActiveMusicSession = {
        id: sessionId,
        track,
        busGain,
        nodes: [],
        timers: [],
      };

      this.activeMusicSession = session;
      this.isMusicPlayingState = true;
      this.hasStartedStudyAudio = true;
      this.lastPlaybackSource = 'music';

      if (track === 'lofi-rhodes') {
        this.buildLofiRhodesTrack(ctx, session, now);
      } else if (track === 'rain-piano') {
        this.buildRainPianoTrack(ctx, session, now);
      } else if (track === 'deep-ambient') {
        this.buildDeepAmbientTrack(ctx, session, now);
      } else if (track === 'library-acoustic') {
        this.buildLibraryAcousticTrack(ctx, session, now);
      }

      this.emitStudyAudioState();
    } catch {
      this.stopStudyMusic();
    }
  }

  public toggleStudyMusic(preferredTrack?: Exclude<StudyMusicTrack, 'none'>): void {
    if (this.isMusicPlayingState && this.activeMusicSession) {
      if (preferredTrack && this.activeMusicSession.track !== preferredTrack) {
        this.startStudyMusic(preferredTrack);
      } else {
        this.stopStudyMusic();
      }
      return;
    }
    const target =
      preferredTrack ||
      (this.selectedTrack !== 'none' ? this.selectedTrack : 'lofi-rhodes');
    this.startStudyMusic(target);
  }

  private isSessionActive(sessionId: number): boolean {
    return (
      this.ctx !== null &&
      this.ctx.state !== 'closed' &&
      this.activeMusicSession !== null &&
      this.activeMusicSession.id === sessionId
    );
  }

  // ---- Instrument Voice Helpers (self-cleaning onended) ---------------------

  private triggerRhodesNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    velocity: number
  ): void {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2600, freq * 4.4), startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.9), startTime + Math.min(0.65, duration * 0.5));
    lp.Q.setValueAtTime(0.6, startTime);

    // Warm fundamental body
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(freq, startTime);

    // Subtle second harmonic warmth
    const warmOsc = ctx.createOscillator();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime(freq, startTime);
    warmOsc.detune.setValueAtTime(3.5, startTime);

    // Classic Rhodes bell tine overtone (3x freq, short decay)
    const tineOsc = ctx.createOscillator();
    tineOsc.type = 'sine';
    tineOsc.frequency.setValueAtTime(freq * 3, startTime);

    const bodyGain = ctx.createGain();
    const warmGain = ctx.createGain();
    const tineGain = ctx.createGain();

    const releaseEnd = startTime + duration + 0.14;

    bodyGain.gain.setValueAtTime(0.0001, startTime);
    bodyGain.gain.linearRampToValueAtTime(velocity * 0.72, startTime + 0.018);
    bodyGain.gain.exponentialRampToValueAtTime(velocity * 0.34, startTime + duration * 0.45);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);
    bodyGain.gain.linearRampToValueAtTime(0, releaseEnd + 0.03);

    warmGain.gain.setValueAtTime(0.0001, startTime);
    warmGain.gain.linearRampToValueAtTime(velocity * 0.2, startTime + 0.025);
    warmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.75);
    warmGain.gain.linearRampToValueAtTime(0, releaseEnd + 0.02);

    tineGain.gain.setValueAtTime(0.0001, startTime);
    tineGain.gain.linearRampToValueAtTime(velocity * 0.11, startTime + 0.008);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.28, duration * 0.3));
    tineGain.gain.linearRampToValueAtTime(0, startTime + Math.min(0.32, duration * 0.35));

    bodyOsc.connect(bodyGain);
    warmOsc.connect(warmGain);
    tineOsc.connect(tineGain);

    bodyGain.connect(lp);
    warmGain.connect(lp);
    tineGain.connect(lp);
    lp.connect(dest);

    let done = 0;
    const cleanup = () => {
      done += 1;
      if (done === 3) {
        this.disposeNodes([bodyOsc, warmOsc, tineOsc, bodyGain, warmGain, tineGain, lp]);
      }
    };
    bodyOsc.onended = cleanup;
    warmOsc.onended = cleanup;
    tineOsc.onended = cleanup;

    const stopAt = releaseEnd + 0.05;
    bodyOsc.start(startTime);
    warmOsc.start(startTime);
    tineOsc.start(startTime);
    bodyOsc.stop(stopAt);
    warmOsc.stop(stopAt);
    tineOsc.stop(Math.min(stopAt, startTime + 0.4));
  }

  private triggerSoftKick(ctx: AudioContext, dest: AudioNode, startTime: number, vol: number): void {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(210, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.2);
    gain.gain.linearRampToValueAtTime(0, startTime + 0.23);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);

    osc.onended = () => this.disposeNodes([osc, lp, gain]);
    osc.start(startTime);
    osc.stop(startTime + 0.25);
  }

  private triggerSoftBrush(ctx: AudioContext, dest: AudioNode, startTime: number, vol: number): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getSoftNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, startTime);
    bp.Q.setValueAtTime(1.1, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);
    gain.gain.linearRampToValueAtTime(0, startTime + 0.095);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);

    src.onended = () => this.disposeNodes([src, bp, gain]);
    src.start(startTime, Math.random() * 0.1, 0.11);
  }

  private triggerFeltPianoNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    velocity: number
  ): void {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    // Felt hammer dampens upper harmonics for intimate warmth
    lp.frequency.setValueAtTime(Math.min(1850, freq * 3.6), startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.45), startTime + Math.min(1.4, duration * 0.6));
    lp.Q.setValueAtTime(0.55, startTime);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    osc2.detune.setValueAtTime(-2.5, startTime);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    const releaseEnd = startTime + duration + 0.35;

    // Gentle felt attack (35ms)
    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(velocity * 0.78, startTime + 0.038);
    g1.gain.exponentialRampToValueAtTime(velocity * 0.28, startTime + duration * 0.55);
    g1.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);
    g1.gain.linearRampToValueAtTime(0, releaseEnd + 0.04);

    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(velocity * 0.14, startTime + 0.03);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.5);
    g2.gain.linearRampToValueAtTime(0, releaseEnd + 0.03);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(lp);
    g2.connect(lp);
    lp.connect(dest);

    let done = 0;
    const cleanup = () => {
      done += 1;
      if (done === 2) {
        this.disposeNodes([osc1, osc2, g1, g2, lp]);
      }
    };
    osc1.onended = cleanup;
    osc2.onended = cleanup;

    const stopAt = releaseEnd + 0.06;
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  private triggerAcousticPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    velocity: number
  ): void {
    // Warm nylon acoustic guitar pluck with filter decay + tiny body transient
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2400, freq * 5.2), startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.65), startTime + 0.28);
    lp.Q.setValueAtTime(0.75, startTime);

    const oscMain = ctx.createOscillator();
    oscMain.type = 'triangle';
    oscMain.frequency.setValueAtTime(freq, startTime);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, startTime);
    oscHarm.detune.setValueAtTime(2, startTime);

    const mainGain = ctx.createGain();
    const harmGain = ctx.createGain();

    const releaseEnd = startTime + duration;
    mainGain.gain.setValueAtTime(0.0001, startTime);
    mainGain.gain.linearRampToValueAtTime(velocity * 0.72, startTime + 0.009);
    mainGain.gain.exponentialRampToValueAtTime(velocity * 0.22, startTime + duration * 0.42);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);
    mainGain.gain.linearRampToValueAtTime(0, releaseEnd + 0.03);

    harmGain.gain.setValueAtTime(0.0001, startTime);
    harmGain.gain.linearRampToValueAtTime(velocity * 0.22, startTime + 0.006);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.45, duration * 0.35));
    harmGain.gain.linearRampToValueAtTime(0, releaseEnd + 0.02);

    // Subtle warm finger-on-nylon pluck transient
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getSoftNoiseBuffer(ctx);
    const noiseBp = ctx.createBiquadFilter();
    noiseBp.type = 'bandpass';
    noiseBp.frequency.setValueAtTime(Math.min(1300, Math.max(420, freq * 2.2)), startTime);
    noiseBp.Q.setValueAtTime(1.4, startTime);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, startTime);
    noiseGain.gain.linearRampToValueAtTime(velocity * 0.14, startTime + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.022);
    noiseGain.gain.linearRampToValueAtTime(0, startTime + 0.03);

    oscMain.connect(mainGain);
    oscHarm.connect(harmGain);
    mainGain.connect(lp);
    harmGain.connect(lp);
    noiseSrc.connect(noiseBp);
    noiseBp.connect(noiseGain);
    noiseGain.connect(dest);
    lp.connect(dest);

    let done = 0;
    const cleanup = () => {
      done += 1;
      if (done === 3) {
        this.disposeNodes([oscMain, oscHarm, mainGain, harmGain, noiseSrc, noiseBp, noiseGain, lp]);
      }
    };
    oscMain.onended = cleanup;
    oscHarm.onended = cleanup;
    noiseSrc.onended = cleanup;

    const stopAt = releaseEnd + 0.05;
    oscMain.start(startTime);
    oscHarm.start(startTime);
    noiseSrc.start(startTime, Math.random() * 0.1, 0.038);
    oscMain.stop(stopAt);
    oscHarm.stop(stopAt);
  }

  // ---- Track 1: Lo-Fi Rhodes Ấm áp (Cmaj9 -> Am9 -> Dm9 -> G13) -------------

  private buildLofiRhodesTrack(ctx: AudioContext, session: ActiveMusicSession, startNow: number): void {
    // Subtle warm vinyl dust bed exclusively for Lo-Fi Rhodes
    const vinylBuf = this.createSeamlessBuffer(ctx, 3.2, (total) => {
      const arr = new Float32Array(total);
      let smooth = 0;
      let popEnv = 0;
      for (let i = 0; i < total; i++) {
        const white = Math.random() * 2 - 1;
        smooth = smooth * 0.7 + white * 0.3;
        if (popEnv < 0.005 && Math.random() > 0.99955) {
          popEnv = 0.09 + Math.random() * 0.12;
        }
        const pop = popEnv * (Math.random() * 2 - 1);
        popEnv *= 0.72;
        arr[i] = smooth * 0.028 + pop;
      }
      return arr;
    });

    const vinylSrc = ctx.createBufferSource();
    vinylSrc.buffer = vinylBuf;
    vinylSrc.loop = true;

    const vinylHp = ctx.createBiquadFilter();
    vinylHp.type = 'highpass';
    vinylHp.frequency.setValueAtTime(240, startNow);

    const vinylLp = ctx.createBiquadFilter();
    vinylLp.type = 'lowpass';
    vinylLp.frequency.setValueAtTime(1450, startNow);

    const vinylGain = ctx.createGain();
    vinylGain.gain.setValueAtTime(0.085, startNow);

    vinylSrc.connect(vinylHp);
    vinylHp.connect(vinylLp);
    vinylLp.connect(vinylGain);
    vinylGain.connect(session.busGain);
    vinylSrc.start(startNow);
    session.nodes.push(vinylSrc, vinylHp, vinylLp, vinylGain);

    // Track-level gentle tremolo for classic Rhodes warmth
    const tremGain = ctx.createGain();
    tremGain.gain.setValueAtTime(0.92, startNow);
    const tremLfo = ctx.createOscillator();
    tremLfo.type = 'sine';
    tremLfo.frequency.setValueAtTime(3.2, startNow);
    const tremDepth = ctx.createGain();
    tremDepth.gain.setValueAtTime(0.06, startNow);
    tremLfo.connect(tremDepth);
    tremDepth.connect(tremGain.gain);
    tremGain.connect(session.busGain);
    tremLfo.start(startNow);
    session.nodes.push(tremGain, tremLfo, tremDepth);

    // Jazz 9th progression: Cmaj9 -> Am9 -> Dm9 -> G13
    const chords: Array<{ bass: number; voicing: number[]; melodyPool: number[] }> = [
      {
        bass: 130.81, // C3
        voicing: [164.81, 196.0, 246.94, 293.66], // E3 G3 B3 D4
        melodyPool: [329.63, 392.0, 440.0, 493.88, 523.25, 587.33],
      },
      {
        bass: 110.0, // A2
        voicing: [164.81, 196.0, 246.94, 261.63], // E3 G3 B3 C4
        melodyPool: [329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
      },
      {
        bass: 146.83, // D3
        voicing: [174.61, 220.0, 261.63, 329.63], // F3 A3 C4 E4
        melodyPool: [329.63, 392.0, 440.0, 523.25, 587.33],
      },
      {
        bass: 98.0, // G2
        voicing: [174.61, 220.0, 246.94, 329.63], // F3 A3 B3 E4 (G13)
        melodyPool: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33],
      },
    ];

    const beatSec = 60 / 72; // 72 BPM -> 0.8333s per beat
    const eighthSec = beatSec / 2;
    let step = 0; // 8 eighth-notes per bar -> 32 steps per 4-bar cycle
    let nextStepTime = startNow + 0.05;

    const schedule = () => {
      if (!this.isSessionActive(session.id)) return;
      const horizon = ctx.currentTime + 0.35;

      while (nextStepTime < horizon) {
        const barIdx = Math.floor(step / 8) % chords.length;
        const stepInBar = step % 8;
        const chord = chords[barIdx];
        // Subtle Lo-fi swing on off-beat eighth notes
        const swingOffset = stepInBar % 2 === 1 ? 0.032 : 0;
        const t = nextStepTime + swingOffset;

        // Beat 1: rolled Rhodes chord + warm bass
        if (stepInBar === 0) {
          this.triggerRhodesNote(ctx, tremGain, chord.bass, t, beatSec * 3.6, 0.2);
          chord.voicing.forEach((f, idx) => {
            this.triggerRhodesNote(
              ctx,
              tremGain,
              f,
              t + idx * 0.026,
              beatSec * 3.4,
              0.125 - idx * 0.008
            );
          });
          this.triggerSoftKick(ctx, session.busGain, t, 0.14);
        }

        // Gentle chord re-touch on beat 3.5 (step 5) occasionally
        if (stepInBar === 5) {
          this.triggerRhodesNote(ctx, tremGain, chord.voicing[1], t, beatSec * 1.4, 0.075);
          this.triggerRhodesNote(ctx, tremGain, chord.voicing[3], t + 0.02, beatSec * 1.4, 0.068);
          this.triggerSoftKick(ctx, session.busGain, t, 0.095);
        }

        // Ultra-soft brushed snare/rim on beats 2 & 4 (steps 2 and 6)
        if (stepInBar === 2 || stepInBar === 6) {
          this.triggerSoftBrush(ctx, session.busGain, t, 0.055);
        }

        // Sparse pentatonic melody accents (soothing, breathable)
        const melodyChance =
          stepInBar === 3 || stepInBar === 7 ? 0.52 : stepInBar === 1 || stepInBar === 4 ? 0.3 : 0;
        if (melodyChance > 0 && Math.random() < melodyChance) {
          const pool = chord.melodyPool;
          const noteFreq = pool[Math.floor(Math.random() * pool.length)];
          const dur = beatSec * (1.1 + Math.random() * 0.9);
          this.triggerRhodesNote(ctx, tremGain, noteFreq, t, dur, 0.085 + Math.random() * 0.025);
        }

        step = (step + 1) % 32;
        nextStepTime += eighthSec;
      }
    };

    schedule();
    const timer = window.setInterval(schedule, 120);
    session.timers.push(timer);
  }

  // ---- Track 2: Piano Mưa Đêm (Fmaj7 -> Em7 -> Dm7 -> Cmaj7) ----------------

  private buildRainPianoTrack(ctx: AudioContext, session: ActiveMusicSession, startNow: number): void {
    // Whisper-soft midnight mist under the felt piano (very quiet so Nature Rain layer still shines)
    const mistBuf = this.createSeamlessBuffer(ctx, 4.0, (total) => {
      const arr = new Float32Array(total);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
      for (let i = 0; i < total; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + w * 0.06;
        b1 = 0.985 * b1 + w * 0.09;
        b2 = 0.95 * b2 + w * 0.14;
        b3 = 0.85 * b3 + w * 0.22;
        arr[i] = (b0 + b1 + b2 + b3) * 0.03;
      }
      return arr;
    });
    const mistSrc = ctx.createBufferSource();
    mistSrc.buffer = mistBuf;
    mistSrc.loop = true;
    const mistLp = ctx.createBiquadFilter();
    mistLp.type = 'lowpass';
    mistLp.frequency.setValueAtTime(1100, startNow);
    const mistGain = ctx.createGain();
    mistGain.gain.setValueAtTime(0.11, startNow);
    mistSrc.connect(mistLp);
    mistLp.connect(mistGain);
    mistGain.connect(session.busGain);
    mistSrc.start(startNow);
    session.nodes.push(mistSrc, mistLp, mistGain);

    // Fmaj7 -> Em7 -> Dm7 -> Cmaj7
    const bars: Array<{
      left: number[];
      arpeggio: number[];
      melody: Array<{ step: number; freq: number; dur: number; vel: number }>;
    }> = [
      {
        left: [87.31, 130.81, 164.81], // F2 C3 E3
        arpeggio: [220.0, 261.63, 329.63, 261.63], // A3 C4 E4 C4
        melody: [
          { step: 1, freq: 523.25, dur: 2.8, vel: 0.11 }, // C5
          { step: 5, freq: 493.88, dur: 2.2, vel: 0.095 }, // B4
        ],
      },
      {
        left: [82.41, 123.47, 146.83], // E2 B2 D3
        arpeggio: [196.0, 246.94, 293.66, 246.94], // G3 B3 D4 B3
        melody: [
          { step: 0, freq: 440.0, dur: 2.6, vel: 0.105 }, // A4
          { step: 4, freq: 392.0, dur: 2.8, vel: 0.1 }, // G4
        ],
      },
      {
        left: [73.42, 110.0, 130.81], // D2 A2 C3
        arpeggio: [174.61, 220.0, 261.63, 329.63], // F3 A3 C4 E4
        melody: [
          { step: 2, freq: 392.0, dur: 2.4, vel: 0.1 }, // G4
          { step: 5, freq: 440.0, dur: 2.6, vel: 0.105 }, // A4
        ],
      },
      {
        left: [65.41, 98.0, 123.47], // C2 G2 B2
        arpeggio: [164.81, 196.0, 246.94, 329.63], // E3 G3 B3 E4
        melody: [
          { step: 0, freq: 523.25, dur: 3.4, vel: 0.115 }, // C5
          { step: 6, freq: 392.0, dur: 2.2, vel: 0.085 }, // G4
        ],
      },
    ];

    const altMelodyNotes = [329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];
    const stepSec = 0.56; // Calm ~54 BPM eighth-note pulse
    let step = 0;
    let cycleCount = 0;
    let nextTime = startNow + 0.08;

    const schedule = () => {
      if (!this.isSessionActive(session.id)) return;
      const horizon = ctx.currentTime + 0.4;

      while (nextTime < horizon) {
        const barIdx = Math.floor(step / 8) % bars.length;
        const stepInBar = step % 8;
        const bar = bars[barIdx];
        // Slight rubato humanization
        const rubato = (Math.random() - 0.5) * 0.018;
        const t = Math.max(ctx.currentTime + 0.01, nextTime + rubato);

        // Soft left-hand rolled chord on beat 1
        if (stepInBar === 0) {
          bar.left.forEach((f, idx) => {
            this.triggerFeltPianoNote(ctx, session.busGain, f, t + idx * 0.045, 4.1, 0.145 - idx * 0.015);
          });
        }

        // Gentle middle-register broken chord on even steps
        if (stepInBar % 2 === 0) {
          const arpFreq = bar.arpeggio[(stepInBar / 2) % bar.arpeggio.length];
          this.triggerFeltPianoNote(ctx, session.busGain, arpFreq, t + 0.02, 2.7, 0.095);
        }

        // Lyrical top-line melody (varies gently on alternate cycles)
        const planned = bar.melody.find((m) => m.step === stepInBar);
        if (planned) {
          const useVariation = cycleCount % 2 === 1 && Math.random() < 0.4;
          const freq = useVariation
            ? altMelodyNotes[Math.floor(Math.random() * altMelodyNotes.length)]
            : planned.freq;
          this.triggerFeltPianoNote(ctx, session.busGain, freq, t, planned.dur, planned.vel);
        }

        step = (step + 1) % 32;
        if (step === 0) cycleCount += 1;
        nextTime += stepSec;
      }
    };

    schedule();
    const timer = window.setInterval(schedule, 140);
    session.timers.push(timer);
  }

  // ---- Track 3: Ambient Tập trung Sâu (Fatigue-free warm evolving pad) ------

  private buildDeepAmbientTrack(ctx: AudioContext, session: ActiveMusicSession, startNow: number): void {
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(560, startNow);
    padFilter.Q.setValueAtTime(0.65, startNow);
    padFilter.connect(session.busGain);

    // Slow 16-second breathing filter LFO
    const filterLfo = ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.setValueAtTime(0.062, startNow);
    const filterLfoGain = ctx.createGain();
    filterLfoGain.gain.setValueAtTime(190, startNow);
    filterLfo.connect(filterLfoGain);
    filterLfoGain.connect(padFilter.frequency);
    filterLfo.start(startNow);
    session.nodes.push(padFilter, filterLfo, filterLfoGain);

    // Warm open harmonic voicings (no harsh intervals, ideal for deep C++ / Math focus)
    const padChords = [
      [65.41, 130.81, 196.0, 293.66, 329.63], // Cadd9 open
      [55.0, 110.0, 164.81, 246.94, 261.63], // Am9 open
      [87.31, 130.81, 196.0, 220.0, 329.63], // Fmaj9 open
      [73.42, 146.83, 196.0, 220.0, 293.66], // Dsus4/9 open
    ];

    // Pair each voice with a subtly detuned warm partner for lush chorus width
    const voicePairs = padChords[0].map((freq, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const gain = ctx.createGain();

      oscA.type = idx === 0 ? 'sine' : 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(freq, startNow);
      oscB.frequency.setValueAtTime(freq, startNow);
      oscA.detune.setValueAtTime(-5.5, startNow);
      oscB.detune.setValueAtTime(5.5, startNow);

      const level = idx === 0 ? 0.16 : idx === 1 ? 0.11 : 0.085;
      gain.gain.setValueAtTime(level, startNow);

      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(padFilter);

      oscA.start(startNow);
      oscB.start(startNow);
      session.nodes.push(oscA, oscB, gain);

      return { oscA, oscB };
    });

    // Subtle slow glass-harmonic swell every 7.5s
    const shimmerNotes = [523.25, 587.33, 659.25, 783.99, 880.0];
    let chordIdx = 0;

    const triggerShimmer = () => {
      if (!this.isSessionActive(session.id)) return;
      const t = ctx.currentTime + 0.05;
      const freq = shimmerNotes[Math.floor(Math.random() * shimmerNotes.length)];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.042, t + 2.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 6.4);
      g.gain.linearRampToValueAtTime(0, t + 6.6);

      osc.connect(g);
      g.connect(session.busGain);
      osc.onended = () => this.disposeNodes([osc, g]);
      osc.start(t);
      osc.stop(t + 6.7);
    };

    const chordTimer = window.setInterval(() => {
      if (!this.isSessionActive(session.id)) return;
      chordIdx = (chordIdx + 1) % padChords.length;
      const t = ctx.currentTime;
      voicePairs.forEach((pair, idx) => {
        const nextFreq = padChords[chordIdx][idx];
        pair.oscA.frequency.setTargetAtTime(nextFreq, t, 1.5);
        pair.oscB.frequency.setTargetAtTime(nextFreq, t, 1.5);
      });
      triggerShimmer();
    }, 7600);

    session.timers.push(chordTimer);
  }

  // ---- Track 4: Acoustic Thư viện (Warm fingerpicked nylon arpeggios) -------

  private buildLibraryAcousticTrack(
    ctx: AudioContext,
    session: ActiveMusicSession,
    startNow: number
  ): void {
    // Gmaj7 -> Em9 -> Cmaj9 -> Dsus4/D warm fingerpicking patterns (8 eighth notes per bar)
    const chords: Array<{ bass: number; pattern: number[] }> = [
      {
        bass: 98.0, // G2
        pattern: [196.0, 246.94, 293.66, 369.99, 293.66, 246.94, 329.63, 293.66], // G3 B3 D4 F#4...
      },
      {
        bass: 82.41, // E2
        pattern: [164.81, 246.94, 293.66, 369.99, 293.66, 246.94, 196.0, 246.94], // E3 B3 D4 F#4...
      },
      {
        bass: 130.81, // C3
        pattern: [196.0, 246.94, 293.66, 329.63, 293.66, 246.94, 392.0, 329.63], // G3 B3 D4 E4...
      },
      {
        bass: 146.83, // D3
        pattern: [220.0, 293.66, 392.0, 369.99, 293.66, 220.0, 329.63, 293.66], // A3 D4 G4 F#4...
      },
    ];

    const stepSec = 60 / 76 / 2; // Gentle 76 BPM eighth-note fingerpicking
    let step = 0;
    let nextTime = startNow + 0.06;

    const schedule = () => {
      if (!this.isSessionActive(session.id)) return;
      const horizon = ctx.currentTime + 0.35;

      while (nextTime < horizon) {
        const barIdx = Math.floor(step / 8) % chords.length;
        const stepInBar = step % 8;
        const chord = chords[barIdx];
        const humanize = (Math.random() - 0.5) * 0.012;
        const t = Math.max(ctx.currentTime + 0.01, nextTime + humanize);

        // Warm thumb bass on beats 1 and 3 (steps 0 and 4)
        if (stepInBar === 0) {
          this.triggerAcousticPluck(ctx, session.busGain, chord.bass, t, 2.2, 0.21);
        } else if (stepInBar === 4) {
          this.triggerAcousticPluck(ctx, session.busGain, chord.bass * 1.5, t, 1.5, 0.13);
        }

        // Fingerpicked arpeggio string
        const noteFreq = chord.pattern[stepInBar];
        const accent = stepInBar === 0 || stepInBar === 3 ? 0.135 : 0.105;
        this.triggerAcousticPluck(
          ctx,
          session.busGain,
          noteFreq,
          t + (stepInBar === 0 ? 0.018 : 0),
          1.45 + (stepInBar === 7 ? 0.45 : 0),
          accent + (Math.random() - 0.5) * 0.015
        );

        step = (step + 1) % 32;
        nextTime += stepSec;
      }
    };

    schedule();
    const timer = window.setInterval(schedule, 115);
    session.timers.push(timer);
  }

  // ===========================================================================
  // INDEPENDENT NATURE LAYER MIXER (RAIN / FIREPLACE / BROWN NOISE)
  // ===========================================================================

  private getNatureBuffer(ctx: AudioContext, layer: NatureLayerType): AudioBuffer {
    const cacheKey = `${layer}:${ctx.sampleRate}`;
    const cached = this.natureLayerBuffers.get(cacheKey);
    if (cached) return cached;

    const buffer = this.createSeamlessBuffer(ctx, 4.5, (totalSamples) => {
      const arr = new Float32Array(totalSamples);

      if (layer === 'rain') {
        // Velvet pink noise rain with delicate droplet texture
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        let dropEnv = 0;
        for (let i = 0; i < totalSamples; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.052;
          b6 = white * 0.115926;

          if (dropEnv < 0.008 && Math.random() > 0.9994) {
            dropEnv = 0.06 + Math.random() * 0.08;
          }
          const drop = dropEnv * white;
          dropEnv *= 0.88;
          arr[i] = pink + drop;
        }
      } else if (layer === 'fireplace') {
        // Warm cozy hearth rumble + damped organic crackles
        let lastOut = 0;
        let crackleEnv = 0;
        let crackleSign = 1;
        for (let i = 0; i < totalSamples; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.024 * white) / 1.024;
          if (crackleEnv < 0.01 && Math.random() > 0.99925) {
            crackleEnv = 0.22 + Math.random() * 0.32;
            crackleSign = Math.random() > 0.5 ? 1 : -1;
          }
          const crackle = crackleEnv * crackleSign * (0.4 + Math.random() * 0.6);
          crackleEnv *= 0.83;
          arr[i] = lastOut * 1.95 + crackle;
        }
      } else {
        // Smooth deep Brownian noise
        let lastOut = 0;
        for (let i = 0; i < totalSamples; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.018 * white) / 1.018;
          arr[i] = lastOut * 2.1;
        }
      }

      return arr;
    });

    this.natureLayerBuffers.set(cacheKey, buffer);
    return buffer;
  }

  public setNatureLayer(layer: NatureLayerType, enabled: boolean): void {
    if (!enabled) {
      const handle = this.natureHandles.get(layer);
      if (!handle) return;
      this.natureHandles.delete(layer);

      if (this.ctx && this.ctx.state !== 'closed') {
        try {
          const now = this.ctx.currentTime;
          const cur = this.holdParamAtNow(handle.gain.gain, now, 1);
          if (cur > 0.0005) {
            handle.gain.gain.linearRampToValueAtTime(0, now + NATURE_FADE_OUT_SEC);
          } else {
            handle.gain.gain.setValueAtTime(0, now);
          }
          const nodesToStop = [...handle.nodes, handle.gain];
          const timer = window.setTimeout(() => {
            this.pendingCleanups.delete(timer);
            this.disposeNodes(nodesToStop);
          }, Math.ceil((NATURE_FADE_OUT_SEC + 0.07) * 1000));
          this.pendingCleanups.add(timer);
          this.emitStudyAudioState();
          return;
        } catch {
          // Fall back to immediate disposal
        }
      }
      this.disposeNodes([...handle.nodes, handle.gain]);
      this.emitStudyAudioState();
      return;
    }

    if (this.natureHandles.has(layer)) {
      this.ensureContext();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const natureBus = this.ensureNatureMasterBus(ctx);
      const now = ctx.currentTime + 0.015;
      natureBus.gain.setTargetAtTime(this.natureVolume * NATURE_MASTER_HEADROOM, now, 0.04);

      const src = ctx.createBufferSource();
      src.buffer = this.getNatureBuffer(ctx, layer);
      src.loop = true;

      const layerGain = ctx.createGain();
      layerGain.gain.setValueAtTime(0.0001, now);
      layerGain.connect(natureBus);

      const nodes: AudioNode[] = [src];

      if (layer === 'rain') {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(160, now);
        hp.Q.setValueAtTime(0.5, now);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1550, now);
        lp.Q.setValueAtTime(0.6, now);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(layerGain);
        layerGain.gain.linearRampToValueAtTime(0.95, now + NATURE_FADE_IN_SEC);
        nodes.push(hp, lp);
      } else if (layer === 'fireplace') {
        const lp1 = ctx.createBiquadFilter();
        lp1.type = 'lowpass';
        lp1.frequency.setValueAtTime(580, now);
        lp1.Q.setValueAtTime(0.65, now);

        const lp2 = ctx.createBiquadFilter();
        lp2.type = 'lowpass';
        lp2.frequency.setValueAtTime(1080, now);
        lp2.Q.setValueAtTime(0.5, now);

        src.connect(lp1);
        lp1.connect(lp2);
        lp2.connect(layerGain);
        layerGain.gain.linearRampToValueAtTime(0.92, now + NATURE_FADE_IN_SEC);
        nodes.push(lp1, lp2);
      } else {
        // Brown noise with ultra-slow calming tide movement
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(340, now);
        lp.Q.setValueAtTime(0.6, now);

        const safetyLp = ctx.createBiquadFilter();
        safetyLp.type = 'lowpass';
        safetyLp.frequency.setValueAtTime(520, now);
        safetyLp.Q.setValueAtTime(0.5, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.08, now);
        lfoGain.gain.setValueAtTime(95, now);
        lfo.connect(lfoGain);
        lfoGain.connect(lp.frequency);
        lfo.start(now);

        src.connect(lp);
        lp.connect(safetyLp);
        safetyLp.connect(layerGain);
        layerGain.gain.linearRampToValueAtTime(0.88, now + NATURE_FADE_IN_SEC);
        nodes.push(lp, safetyLp, lfo, lfoGain);
      }

      src.start(now);
      this.natureHandles.set(layer, { gain: layerGain, nodes });
      this.hasStartedStudyAudio = true;
      this.pausedNatureLayers = this.pausedNatureLayers.filter((l) => l !== layer);
      if (!this.isMusicPlayingState && !(this.customAudioEl && !this.customAudioEl.paused)) {
        this.lastPlaybackSource = 'nature';
      }
      this.emitStudyAudioState();
    } catch {
      this.setNatureLayer(layer, false);
    }
  }

  public toggleNatureLayer(layer: NatureLayerType): boolean {
    const next = !this.natureHandles.has(layer);
    this.setNatureLayer(layer, next);
    return next;
  }

  // ===========================================================================
  // LOCAL CUSTOM AUDIO FILE PLAYER (.mp3 / .wav / .m4a)
  // ===========================================================================

  private attachCustomAudioEvents(el: HTMLAudioElement): void {
    el.onplay = () => this.emitStudyAudioState();
    el.onpause = () => this.emitStudyAudioState();
    el.onended = () => {
      this.emitStudyAudioState();
      if (!el.loop && typeof window !== 'undefined') {
        try {
          window.dispatchEvent(new CustomEvent('scholaros:custom-audio-ended'));
        } catch {
          // ignore
        }
      }
    };
    el.onloadedmetadata = () => this.emitStudyAudioState();
    el.ontimeupdate = () => this.emitStudyAudioState();
  }

  public loadCustomAudioFile(file: File, autoPlay = true): boolean {
    if (typeof window === 'undefined') return false;
    try {
      this.clearCustomAudio();
      const url = URL.createObjectURL(file);
      const el = new Audio(url);
      el.loop = this.customLoop;
      el.volume = Math.max(0, Math.min(1, this.customVolume * this.duckMultiplier));
      el.preload = 'auto';
      this.attachCustomAudioEvents(el);

      this.customObjectUrl = url;
      this.customAudioEl = el;
      this.customFileName = file.name;

      if (autoPlay) {
        this.stopStudyMusic();
        this.hasStartedStudyAudio = true;
        this.lastPlaybackSource = 'custom';
        void el.play().catch(() => {});
      }
      this.emitStudyAudioState();
      return true;
    } catch {
      this.clearCustomAudio();
      return false;
    }
  }

  public toggleCustomAudio(): void {
    const el = this.customAudioEl;
    if (!el) return;
    if (el.paused || el.ended) {
      this.stopStudyMusic();
      this.hasStartedStudyAudio = true;
      this.lastPlaybackSource = 'custom';
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
    this.emitStudyAudioState();
  }

  public pauseCustomAudio(): void {
    if (this.customAudioEl && !this.customAudioEl.paused) {
      this.customAudioEl.pause();
      this.emitStudyAudioState();
    }
  }

  public setCustomAudioVolume(vol: number): void {
    this.customVolume = this.clampVolume(vol, this.customVolume);
    if (this.customAudioEl) {
      this.customAudioEl.volume = Math.max(0, Math.min(1, this.customVolume * this.duckMultiplier));
    }
    this.emitStudyAudioState();
  }

  public setCustomAudioLoop(loop: boolean): void {
    this.customLoop = loop;
    if (this.customAudioEl) {
      this.customAudioEl.loop = loop;
    }
    this.emitStudyAudioState();
  }

  public seekCustomAudio(seconds: number): void {
    const el = this.customAudioEl;
    if (!el || !Number.isFinite(seconds) || !Number.isFinite(el.duration) || el.duration <= 0) {
      return;
    }
    el.currentTime = Math.max(0, Math.min(el.duration, seconds));
    this.emitStudyAudioState();
  }

  public clearCustomAudio(): void {
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.src = '';
        this.customAudioEl.onplay = null;
        this.customAudioEl.onpause = null;
        this.customAudioEl.onended = null;
        this.customAudioEl.onloadedmetadata = null;
        this.customAudioEl.ontimeupdate = null;
      } catch {
        // Ignore cleanup errors
      }
      this.customAudioEl = null;
    }
    if (this.customObjectUrl) {
      try {
        URL.revokeObjectURL(this.customObjectUrl);
      } catch {
        // Ignore revoke errors
      }
      this.customObjectUrl = null;
    }
    this.customFileName = null;
    this.emitStudyAudioState();
  }

  public toggleStudyAudioPlayback(): boolean {
    const state = this.getStudyAudioState();
    if (state.isPlaying) {
      const activeNature = (['rain', 'fireplace', 'brown-noise'] as NatureLayerType[]).filter(
        (layer) => this.natureHandles.has(layer)
      );
      this.pausedNatureLayers = activeNature;
      if (state.isCustomPlaying) {
        this.lastPlaybackSource = 'custom';
        this.pauseCustomAudio();
      } else if (state.isMusicPlaying) {
        this.lastPlaybackSource = 'music';
        this.stopStudyMusic();
      } else if (activeNature.length > 0) {
        this.lastPlaybackSource = 'nature';
      }
      activeNature.forEach((layer) => this.setNatureLayer(layer, false));
      this.hasStartedStudyAudio = true;
      this.emitStudyAudioState();
      return false;
    }

    const natureToRestore = [...this.pausedNatureLayers];
    this.pausedNatureLayers = [];

    if (this.lastPlaybackSource === 'custom' && this.customAudioEl) {
      this.hasStartedStudyAudio = true;
      void this.customAudioEl.play().catch(() => {});
    } else if (this.lastPlaybackSource === 'nature' && natureToRestore.length > 0) {
      this.hasStartedStudyAudio = true;
    } else {
      const target = this.selectedTrack !== 'none' ? this.selectedTrack : 'lofi-rhodes';
      this.startStudyMusic(target);
    }

    natureToRestore.forEach((layer) => this.setNatureLayer(layer, true));
    this.emitStudyAudioState();
    return true;
  }

  public stopAllStudyAudio(): void {
    this.pausedNatureLayers = [];
    this.hasStartedStudyAudio = false;
    this.stopStudyMusic();
    (['rain', 'fireplace', 'brown-noise'] as NatureLayerType[]).forEach((layer) => {
      if (this.natureHandles.has(layer)) {
        this.setNatureLayer(layer, false);
      }
    });
    this.pauseCustomAudio();
    this.stopLegacyAmbientOnly();
    this.emitStudyAudioState();
  }

  // ===========================================================================
  // LEGACY AMBIENT API (100% BACKWARD COMPATIBLE)
  // ===========================================================================

  public isPlaying(type?: AmbientSoundType): boolean {
    if (this.currentSound === 'none' || this.ambientNodes.length === 0) return false;
    return type ? this.currentSound === type : true;
  }

  /**
   * 3 clear, pleasant Web Audio API completion chimes with automatic AudioContext resume
   * and smooth background audio ducking (~32% for ~2.6s):
   * 1. 'zen-bell' (default): 3 warm ascending singing-bowl notes on focus_done;
   *    2 bright refreshing notes on break_done.
   * 2. 'victory-piano': bright uplifting rolled piano chord on focus_done;
   *    gentle welcoming chord on break_done.
   * 3. 'clear-bell': crisp resonant bell engineered to cut clearly through Lo-Fi/Lyria music.
   */
  public playCompletionChime(
    kind: CompletionChimeKind = 'focus_done',
    options?: CompletionChimePlayOptions
  ): void {
    const force = Boolean(options?.force);
    if (!force && !this.prefs.completionChimeEnabled) return;

    const rawVol =
      typeof options?.volumeOverride === 'number'
        ? clampUnit(options.volumeOverride, this.prefs.completionChimeVolume)
        : this.prefs.completionChimeVolume;
    const effectiveVol = rawVol <= 0.005 ? (force ? 0.65 : 0) : rawVol;
    if (effectiveVol <= 0) return;

    const voice = normalizeCompletionChimeVoice(
      options?.voiceOverride ?? this.prefs.completionChimeVoice
    );

    const ctx = this.ensureContext();
    if (!ctx) return;

    const scheduleVoice = () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      try {
        // Gently duck Lo-Fi / Nature / Custom / Lyria 3.5 so the bell reads cleanly without abrupt stops
        this.duckBackgroundAudio(kind === 'focus_done' ? 2700 : 2300, 0.32);

        const baseTime = this.ctx.currentTime + 0.025;

        // Soft limiter/compressor bus so chimes stay clear and distortion-free at high volume
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-10, baseTime);
        comp.knee.setValueAtTime(14, baseTime);
        comp.ratio.setValueAtTime(3.0, baseTime);
        comp.attack.setValueAtTime(0.005, baseTime);
        comp.release.setValueAtTime(0.18, baseTime);

        const masterOut = this.ctx.createGain();
        masterOut.gain.setValueAtTime(effectiveVol, baseTime);
        comp.connect(masterOut);
        masterOut.connect(this.ctx.destination);

        const busCleanupNodes: AudioNode[] = [comp, masterOut];
        let totalEndSec = 2.9;

        if (voice === 'victory-piano') {
          // 🎹 Piano Chiến Thắng: rich bright piano arpeggio for study done; gentle warm return chord for break done
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(kind === 'focus_done' ? 3800 : 2900, baseTime);
          lp.Q.setValueAtTime(0.6, baseTime);
          lp.connect(comp);
          busCleanupNodes.push(lp);

          const notes =
            kind === 'focus_done'
              ? [
                  // Uplifting Cmaj9 -> C6 triumph arpeggio (C5 E5 G5 B5 C6)
                  { freq: 523.25, delay: 0.0, dur: 1.55, vel: 0.25 },
                  { freq: 659.25, delay: 0.11, dur: 1.55, vel: 0.24 },
                  { freq: 783.99, delay: 0.22, dur: 1.65, vel: 0.26 },
                  { freq: 987.77, delay: 0.33, dur: 1.7, vel: 0.22 },
                  { freq: 1046.5, delay: 0.45, dur: 2.05, vel: 0.3 },
                ]
              : [
                  // Gentle welcoming return-to-study piano chord (F4 A4 C5 E5)
                  { freq: 349.23, delay: 0.0, dur: 1.35, vel: 0.21 },
                  { freq: 440.0, delay: 0.09, dur: 1.4, vel: 0.22 },
                  { freq: 523.25, delay: 0.18, dur: 1.55, vel: 0.24 },
                  { freq: 659.25, delay: 0.28, dur: 1.65, vel: 0.23 },
                ];

          notes.forEach((n) => {
            const start = baseTime + n.delay;
            const oscMain = this.ctx!.createOscillator();
            const oscHarm = this.ctx!.createOscillator();
            const oscSparkle = this.ctx!.createOscillator();
            oscMain.type = 'triangle';
            oscMain.frequency.setValueAtTime(n.freq, start);
            oscHarm.type = 'sine';
            oscHarm.frequency.setValueAtTime(n.freq * 2, start);
            oscHarm.detune.setValueAtTime(2.5, start);
            oscSparkle.type = 'sine';
            oscSparkle.frequency.setValueAtTime(n.freq * 3, start);

            const gMain = this.ctx!.createGain();
            const gHarm = this.ctx!.createGain();
            const gSparkle = this.ctx!.createGain();

            gMain.gain.setValueAtTime(0.0001, start);
            gMain.gain.linearRampToValueAtTime(n.vel, start + 0.012);
            gMain.gain.exponentialRampToValueAtTime(n.vel * 0.36, start + n.dur * 0.42);
            gMain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
            gMain.gain.linearRampToValueAtTime(0, start + n.dur + 0.04);

            gHarm.gain.setValueAtTime(0.0001, start);
            gHarm.gain.linearRampToValueAtTime(n.vel * 0.28, start + 0.01);
            gHarm.gain.exponentialRampToValueAtTime(0.0001, start + n.dur * 0.65);
            gHarm.gain.linearRampToValueAtTime(0, start + n.dur * 0.7);

            gSparkle.gain.setValueAtTime(0.0001, start);
            gSparkle.gain.linearRampToValueAtTime(n.vel * 0.1, start + 0.006);
            gSparkle.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
            gSparkle.gain.linearRampToValueAtTime(0, start + 0.28);

            oscMain.connect(gMain);
            oscHarm.connect(gHarm);
            oscSparkle.connect(gSparkle);
            gMain.connect(lp);
            gHarm.connect(lp);
            gSparkle.connect(lp);

            const stopAt = start + n.dur + 0.06;
            oscMain.onended = () =>
              this.disposeNodes([oscMain, oscHarm, oscSparkle, gMain, gHarm, gSparkle]);
            oscMain.start(start);
            oscHarm.start(start);
            oscSparkle.start(start);
            oscMain.stop(stopAt);
            oscHarm.stop(stopAt);
            oscSparkle.stop(Math.min(stopAt, start + 0.32));
          });
          totalEndSec = 2.8;
        } else if (voice === 'clear-bell') {
          // ⏰ Chuông Thanh Rõ: crisp luminous bell harmonics that cut cleanly over Lo-Fi/Lyria
          const presencePeak = this.ctx.createBiquadFilter();
          presencePeak.type = 'peaking';
          presencePeak.frequency.setValueAtTime(2200, baseTime);
          presencePeak.Q.setValueAtTime(1.1, baseTime);
          presencePeak.gain.setValueAtTime(4.0, baseTime);

          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(5200, baseTime);
          presencePeak.connect(lp);
          lp.connect(comp);
          busCleanupNodes.push(presencePeak, lp);

          const strikes =
            kind === 'focus_done'
              ? [
                  // 3 crisp ascending desk-bell chimes (A5 -> C#6 -> E6)
                  { freq: 880.0, delay: 0.0, dur: 1.15, vel: 0.27 },
                  { freq: 1108.73, delay: 0.26, dur: 1.25, vel: 0.28 },
                  { freq: 1318.51, delay: 0.52, dur: 1.75, vel: 0.32 },
                ]
              : [
                  // 2 clear awake double-chime strikes (B5 -> E6)
                  { freq: 987.77, delay: 0.0, dur: 0.85, vel: 0.28 },
                  { freq: 1318.51, delay: 0.24, dur: 1.35, vel: 0.31 },
                ];

          strikes.forEach((s) => {
            const start = baseTime + s.delay;
            // Fundamental + bright bell partial (2x) + metallic shimmer (2.756x)
            const partials = [
              { mult: 1.0, amp: s.vel, dur: s.dur },
              { mult: 2.0, amp: s.vel * 0.36, dur: s.dur * 0.65 },
              { mult: 2.756, amp: s.vel * 0.15, dur: Math.min(0.42, s.dur * 0.35) },
            ];

            partials.forEach((p) => {
              const osc = this.ctx!.createOscillator();
              const g = this.ctx!.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(s.freq * p.mult, start);

              g.gain.setValueAtTime(0.0001, start);
              g.gain.linearRampToValueAtTime(p.amp, start + 0.006);
              g.gain.exponentialRampToValueAtTime(0.0001, start + p.dur);
              g.gain.linearRampToValueAtTime(0, start + p.dur + 0.03);

              osc.connect(g);
              g.connect(presencePeak);
              osc.onended = () => this.disposeNodes([osc, g]);
              osc.start(start);
              osc.stop(start + p.dur + 0.05);
            });
          });
          totalEndSec = 2.6;
        } else {
          // 🔔 Chuông Thiền Ấm (default):
          // - focus_done: 3 warm soothing ascending singing-bowl notes (C5 -> E5 -> G5)
          // - break_done: 2 bright awake notes (G5 -> C6)
          const warmLp = this.ctx.createBiquadFilter();
          warmLp.type = 'lowpass';
          warmLp.frequency.setValueAtTime(kind === 'focus_done' ? 2350 : 2850, baseTime);
          warmLp.Q.setValueAtTime(0.55, baseTime);
          warmLp.connect(comp);
          busCleanupNodes.push(warmLp);

          const notes =
            kind === 'focus_done'
              ? [
                  { freq: 523.25, delay: 0.0, dur: 1.65, vel: 0.28 }, // C5
                  { freq: 659.25, delay: 0.34, dur: 1.75, vel: 0.29 }, // E5
                  { freq: 783.99, delay: 0.68, dur: 2.15, vel: 0.33 }, // G5
                ]
              : [
                  { freq: 783.99, delay: 0.0, dur: 1.15, vel: 0.29 }, // G5 bright
                  { freq: 1046.5, delay: 0.28, dur: 1.55, vel: 0.33 }, // C6 crisp awake
                ];

          notes.forEach((n) => {
            const start = baseTime + n.delay;
            // Warm singing bowl core + gentle harmonic fifth/octave overtone
            const coreOsc = this.ctx!.createOscillator();
            const overOsc = this.ctx!.createOscillator();
            const shimmerOsc = this.ctx!.createOscillator();

            coreOsc.type = 'sine';
            coreOsc.frequency.setValueAtTime(n.freq, start);
            overOsc.type = 'sine';
            overOsc.frequency.setValueAtTime(n.freq * 2, start);
            overOsc.detune.setValueAtTime(1.8, start);
            shimmerOsc.type = 'triangle';
            shimmerOsc.frequency.setValueAtTime(n.freq * 1.5, start);

            const coreGain = this.ctx!.createGain();
            const overGain = this.ctx!.createGain();
            const shimmerGain = this.ctx!.createGain();

            coreGain.gain.setValueAtTime(0.0001, start);
            coreGain.gain.linearRampToValueAtTime(n.vel, start + 0.032);
            coreGain.gain.exponentialRampToValueAtTime(n.vel * 0.42, start + n.dur * 0.45);
            coreGain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
            coreGain.gain.linearRampToValueAtTime(0, start + n.dur + 0.05);

            overGain.gain.setValueAtTime(0.0001, start);
            overGain.gain.linearRampToValueAtTime(n.vel * 0.24, start + 0.018);
            overGain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur * 0.72);
            overGain.gain.linearRampToValueAtTime(0, start + n.dur * 0.76);

            shimmerGain.gain.setValueAtTime(0.0001, start);
            shimmerGain.gain.linearRampToValueAtTime(n.vel * 0.085, start + 0.025);
            shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur * 0.55);
            shimmerGain.gain.linearRampToValueAtTime(0, start + n.dur * 0.6);

            coreOsc.connect(coreGain);
            overOsc.connect(overGain);
            shimmerOsc.connect(shimmerGain);
            coreGain.connect(warmLp);
            overGain.connect(warmLp);
            shimmerGain.connect(warmLp);

            const stopAt = start + n.dur + 0.08;
            coreOsc.onended = () =>
              this.disposeNodes([coreOsc, overOsc, shimmerOsc, coreGain, overGain, shimmerGain]);
            coreOsc.start(start);
            overOsc.start(start);
            shimmerOsc.start(start);
            coreOsc.stop(stopAt);
            overOsc.stop(stopAt);
            shimmerOsc.stop(stopAt);
          });
          totalEndSec = 3.05;
        }

        const cleanupTimer = window.setTimeout(() => {
          this.pendingCleanups.delete(cleanupTimer);
          this.disposeNodes(busCleanupNodes);
        }, Math.ceil((totalEndSec + 0.25) * 1000));
        this.pendingCleanups.add(cleanupTimer);
      } catch {
        // Prevent Web Audio errors from surfacing in console
      }
    };

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => scheduleVoice())
        .catch(() => {
          scheduleVoice();
        });
    } else {
      scheduleVoice();
    }
  }

  private stopLegacyAmbientOnly(): void {
    this.ambientIntervals.forEach((id) => window.clearInterval(id));
    this.ambientIntervals = [];

    const nodesToStop = this.ambientNodes;
    const gainToFade = this.masterGain;

    this.ambientNodes = [];
    this.masterGain = null;
    this.currentSound = 'none';

    if (nodesToStop.length === 0) return;

    if (gainToFade && this.ctx && this.ctx.state !== 'closed') {
      try {
        const now = this.ctx.currentTime;
        const currentVal = this.holdParamAtNow(gainToFade.gain, now, this.volume * MASTER_HEADROOM);
        if (currentVal > 0.0001) {
          gainToFade.gain.linearRampToValueAtTime(0, now + AMBIENT_FADE_OUT_SEC);
        } else {
          gainToFade.gain.setValueAtTime(0, now);
        }

        const cleanupTimer = window.setTimeout(() => {
          this.pendingCleanups.delete(cleanupTimer);
          this.disposeNodes(nodesToStop);
        }, Math.ceil((AMBIENT_FADE_OUT_SEC + 0.06) * 1000));
        this.pendingCleanups.add(cleanupTimer);
        return;
      } catch {
        // Fall through to immediate disposal if scheduling fails
      }
    }

    this.disposeNodes(nodesToStop);
  }

  public stopAmbient(): void {
    this.stopAllStudyAudio();
  }

  public setVolume(vol: number): void {
    this.volume = this.clampVolume(vol);
    if (this.masterGain && this.ctx && this.ctx.state !== 'closed') {
      try {
        const now = this.ctx.currentTime;
        this.holdParamAtNow(this.masterGain.gain, now, this.volume * MASTER_HEADROOM);
        this.masterGain.gain.setTargetAtTime(this.volume * MASTER_HEADROOM, now, 0.07);
      } catch {
        // Ignore transient AudioParam error
      }
    }
  }

  public startAmbient(type: AmbientSoundType, volume = this.volume): void {
    this.volume = this.clampVolume(volume);
    if (type === 'none') {
      this.stopLegacyAmbientOnly();
      return;
    }

    if (this.currentSound === type && this.ambientNodes.length > 0) {
      this.ensureContext();
      this.setVolume(this.volume);
      return;
    }

    this.stopLegacyAmbientOnly();
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.01;
      const targetGain = this.volume * MASTER_HEADROOM;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, targetGain), now + AMBIENT_FADE_IN_SEC);
      masterGain.connect(ctx.destination);

      if (type === 'lofi') {
        const masterWarmLp = ctx.createBiquadFilter();
        masterWarmLp.type = 'lowpass';
        masterWarmLp.frequency.setValueAtTime(1150, now);
        masterWarmLp.Q.setValueAtTime(0.5, now);
        masterWarmLp.connect(masterGain);

        const padLp = ctx.createBiquadFilter();
        padLp.type = 'lowpass';
        padLp.frequency.setValueAtTime(540, now);
        padLp.Q.setValueAtTime(0.65, now);
        padLp.connect(masterWarmLp);

        const chords = [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 349.23],
        ];
        let chordIdx = 0;

        const oscs = chords[0].map((freq) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.085, now);
          osc.connect(g);
          g.connect(padLp);
          osc.start(now);
          this.ambientNodes.push(osc, g);
          return osc;
        });

        const chordTimer = window.setInterval(() => {
          if (!this.ctx || this.ctx.state === 'closed' || this.currentSound !== 'lofi') return;
          chordIdx = (chordIdx + 1) % chords.length;
          const t = this.ctx.currentTime;
          oscs.forEach((osc, i) => {
            osc.frequency.setTargetAtTime(chords[chordIdx][i], t, 0.4);
          });
        }, 4200);
        this.ambientIntervals.push(chordTimer);

        const vinylBuf = this.createSeamlessBuffer(ctx, 2.5, (totalSamples) => {
          const arr = new Float32Array(totalSamples);
          let smooth = 0;
          for (let i = 0; i < totalSamples; i++) {
            const white = Math.random() * 2 - 1;
            smooth = smooth * 0.65 + white * 0.35;
            arr[i] = smooth * 0.035;
          }
          return arr;
        });

        const vinylSrc = ctx.createBufferSource();
        vinylSrc.buffer = vinylBuf;
        vinylSrc.loop = true;

        const vinylBand = ctx.createBiquadFilter();
        vinylBand.type = 'bandpass';
        vinylBand.frequency.setValueAtTime(820, now);
        vinylBand.Q.setValueAtTime(0.8, now);

        const vinylWarmLp = ctx.createBiquadFilter();
        vinylWarmLp.type = 'lowpass';
        vinylWarmLp.frequency.setValueAtTime(1000, now);
        vinylWarmLp.Q.setValueAtTime(0.6, now);

        const vinylGain = ctx.createGain();
        vinylGain.gain.setValueAtTime(0.04, now);

        vinylSrc.connect(vinylBand);
        vinylBand.connect(vinylWarmLp);
        vinylWarmLp.connect(vinylGain);
        vinylGain.connect(masterWarmLp);
        vinylSrc.start(now);

        this.ambientNodes.push(
          padLp,
          masterWarmLp,
          vinylSrc,
          vinylBand,
          vinylWarmLp,
          vinylGain,
          masterGain
        );
        this.masterGain = masterGain;
        this.currentSound = type;
        return;
      }

      const layerKey: NatureLayerType =
        type === 'rain' ? 'rain' : type === 'fireplace' ? 'fireplace' : 'brown-noise';
      const noiseBuffer = this.getNatureBuffer(ctx, layerKey);

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      if (type === 'rain') {
        const rainHp = ctx.createBiquadFilter();
        rainHp.type = 'highpass';
        rainHp.frequency.setValueAtTime(140, now);
        rainHp.Q.setValueAtTime(0.5, now);

        const rainWarmLp = ctx.createBiquadFilter();
        rainWarmLp.type = 'lowpass';
        rainWarmLp.frequency.setValueAtTime(1450, now);
        rainWarmLp.Q.setValueAtTime(0.6, now);

        noiseSource.connect(rainHp);
        rainHp.connect(rainWarmLp);
        rainWarmLp.connect(masterGain);

        this.ambientNodes.push(noiseSource, rainHp, rainWarmLp, masterGain);
      } else if (type === 'fireplace') {
        const fireLp = ctx.createBiquadFilter();
        fireLp.type = 'lowpass';
        fireLp.frequency.setValueAtTime(560, now);
        fireLp.Q.setValueAtTime(0.65, now);

        const fireWarmLp = ctx.createBiquadFilter();
        fireWarmLp.type = 'lowpass';
        fireWarmLp.frequency.setValueAtTime(1050, now);
        fireWarmLp.Q.setValueAtTime(0.5, now);

        noiseSource.connect(fireLp);
        fireLp.connect(fireWarmLp);
        fireWarmLp.connect(masterGain);

        this.ambientNodes.push(noiseSource, fireLp, fireWarmLp, masterGain);
      } else {
        const waveFilter = ctx.createBiquadFilter();
        waveFilter.type = 'lowpass';
        waveFilter.frequency.setValueAtTime(300, now);
        waveFilter.Q.setValueAtTime(0.65, now);

        const waveWarmLp = ctx.createBiquadFilter();
        waveWarmLp.type = 'lowpass';
        waveWarmLp.frequency.setValueAtTime(520, now);
        waveWarmLp.Q.setValueAtTime(0.5, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.11, now);
        lfoGain.gain.setValueAtTime(120, now);
        lfo.connect(lfoGain);
        lfoGain.connect(waveFilter.frequency);
        lfo.start(now);

        noiseSource.connect(waveFilter);
        waveFilter.connect(waveWarmLp);
        waveWarmLp.connect(masterGain);

        this.ambientNodes.push(noiseSource, waveFilter, waveWarmLp, lfo, lfoGain, masterGain);
      }

      noiseSource.start(now);
      this.masterGain = masterGain;
      this.currentSound = type;
    } catch {
      this.stopLegacyAmbientOnly();
    }
  }

  // ===========================================================================
  // UI FEEDBACK SOUNDS (PRESERVED INTACT)
  // ===========================================================================

  /**
   * Ultra-gentle low-pass filtered matte wood tap for navigation & button clicks.
   */
  public playSoftTap(force = false): void {
    if (!force && !this.prefs.uiSoundsEnabled) return;
    const vol = this.getEffectiveUiVolume(force);
    if (vol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.004;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, now);
      lp.Q.setValueAtTime(0.6, now);
      lp.connect(ctx.destination);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.042);

      const peak = 0.068 * vol;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      gain.gain.linearRampToValueAtTime(0, now + 0.056);

      osc.connect(gain);
      gain.connect(lp);

      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
          lp.disconnect();
        } catch {
          // ignore cleanup
        }
      };

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Never surface Web Audio errors
    }
  }

  /**
   * Subtle damped mechanical key tick, throttled >= 45ms so rapid typing stays soothing.
   */
  public playSoftKeyTick(force = false): void {
    if (!force && !this.prefs.typingSoundEnabled) return;
    const vol = this.getEffectiveUiVolume(force);
    if (vol <= 0) return;

    const nowMs =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    if (!force && nowMs - this.lastKeyTickAt < KEY_TICK_THROTTLE_MS) return;
    this.lastKeyTickAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.003;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1150, now);
      lp.Q.setValueAtTime(0.55, now);
      lp.connect(ctx.destination);

      const jitter = (Math.random() - 0.5) * 48;

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(490 + jitter, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.022);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.032 * vol, now + 0.003);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.032);

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.getSoftNoiseBuffer(ctx);
      const noiseBp = ctx.createBiquadFilter();
      noiseBp.type = 'bandpass';
      noiseBp.frequency.setValueAtTime(980 + jitter, now);
      noiseBp.Q.setValueAtTime(1.1, now);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(0.026 * vol, now + 0.002);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.024);

      osc.connect(oscGain);
      oscGain.connect(lp);

      noiseSrc.connect(noiseBp);
      noiseBp.connect(noiseGain);
      noiseGain.connect(lp);

      let done = 0;
      const cleanup = () => {
        done += 1;
        if (done === 2) {
          try {
            osc.disconnect();
            oscGain.disconnect();
            noiseSrc.disconnect();
            noiseBp.disconnect();
            noiseGain.disconnect();
            lp.disconnect();
          } catch {
            // ignore cleanup
          }
        }
      };

      osc.onended = cleanup;
      noiseSrc.onended = cleanup;

      osc.start(now);
      osc.stop(now + 0.036);
      noiseSrc.start(now, Math.random() * 0.12, 0.028);
    } catch {
      // Never surface Web Audio errors
    }
  }

  /**
   * Creamy mechanical "thock" typing feedback synthesized 100% offline via Web Audio API.
   * Throttled (~22ms) to stay crisp and distortion-free during rapid coding & chat typing.
   */
  public playTypingKeySound(key?: string, force = false): void {
    if (key && IGNORED_TYPING_KEYS.has(key)) return;
    if (!force && !this.isTypingSoundEnabled()) return;

    const vol = this.getEffectiveUiVolume(force);
    if (vol <= 0) return;

    const nowMs =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    if (!force && nowMs - this.lastTypingThockAt < TYPING_THOCK_THROTTLE_MS) return;
    this.lastTypingThockAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.002;
      const variation = 1 + (Math.random() * 2 - 1) * 0.06; // ±6% organic pitch drift

      const isDeepKey = key === ' ' || key === 'Spacebar' || key === 'Enter';
      const isBackspace = key === 'Backspace' || key === 'Delete';

      const baseToneHz = isDeepKey
        ? (180 + Math.random() * 60) * variation
        : isBackspace
          ? (255 + Math.random() * 45) * variation
          : (320 + Math.random() * 100) * variation;

      const endToneHz = Math.max(95, baseToneHz * (isDeepKey ? 0.54 : isBackspace ? 0.62 : 0.58));
      const toneDur = isDeepKey ? 0.03 : isBackspace ? 0.024 : 0.025;
      const noiseDur = isDeepKey ? 0.026 : isBackspace ? 0.02 : 0.022;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(isDeepKey ? 1080 : isBackspace ? 1180 : 1420, now);
      lp.Q.setValueAtTime(0.65, now);
      lp.connect(ctx.destination);

      // Warm low-mid woody body ("thock")
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = isDeepKey ? 'triangle' : 'sine';
      bodyOsc.frequency.setValueAtTime(baseToneHz, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(endToneHz, now + toneDur);

      const tonePeak = (isDeepKey ? 0.072 : isBackspace ? 0.05 : 0.06) * vol;
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(tonePeak, now + 0.0022);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + toneDur + 0.004);
      bodyGain.gain.linearRampToValueAtTime(0, now + toneDur + 0.008);

      // Soft filtered tactile keycap transient (~22ms)
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.getSoftNoiseBuffer(ctx);
      const noiseBp = ctx.createBiquadFilter();
      noiseBp.type = 'bandpass';
      const bpFreq = isDeepKey ? 620 : isBackspace ? 780 : 1040;
      noiseBp.frequency.setValueAtTime(bpFreq * variation, now);
      noiseBp.Q.setValueAtTime(isDeepKey ? 0.95 : 1.15, now);

      const noiseGain = ctx.createGain();
      const noisePeak = (isDeepKey ? 0.044 : isBackspace ? 0.032 : 0.04) * vol;
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(noisePeak, now + 0.0018);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + noiseDur);
      noiseGain.gain.linearRampToValueAtTime(0, now + noiseDur + 0.005);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(lp);

      noiseSrc.connect(noiseBp);
      noiseBp.connect(noiseGain);
      noiseGain.connect(lp);

      let done = 0;
      const cleanup = () => {
        done += 1;
        if (done === 2) {
          try {
            bodyOsc.disconnect();
            bodyGain.disconnect();
            noiseSrc.disconnect();
            noiseBp.disconnect();
            noiseGain.disconnect();
            lp.disconnect();
          } catch {
            // ignore cleanup
          }
        }
      };

      bodyOsc.onended = cleanup;
      noiseSrc.onended = cleanup;

      bodyOsc.start(now);
      bodyOsc.stop(now + toneDur + 0.012);
      noiseSrc.start(now, Math.random() * 0.16, noiseDur + 0.008);
    } catch {
      // Never surface Web Audio errors
    }
  }

  /**
   * Gentle airy paper-breeze whoosh when sending a prompt to the AI tutor.
   */
  public playSendWhoosh(force = false): void {
    if (!force && !this.prefs.uiSoundsEnabled) return;
    const vol = this.getEffectiveUiVolume(force);
    if (vol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.005;
      const warmLp = ctx.createBiquadFilter();
      warmLp.type = 'lowpass';
      warmLp.frequency.setValueAtTime(1320, now);
      warmLp.Q.setValueAtTime(0.5, now);
      warmLp.connect(ctx.destination);

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.getSoftNoiseBuffer(ctx);
      const sweep = ctx.createBiquadFilter();
      sweep.type = 'bandpass';
      sweep.frequency.setValueAtTime(420, now);
      sweep.frequency.exponentialRampToValueAtTime(1120, now + 0.085);
      sweep.frequency.exponentialRampToValueAtTime(640, now + 0.15);
      sweep.Q.setValueAtTime(0.95, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(0.062 * vol, now + 0.045);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.16);

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.024 * vol, now + 0.03);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.145);

      noiseSrc.connect(sweep);
      sweep.connect(noiseGain);
      noiseGain.connect(warmLp);

      osc.connect(oscGain);
      oscGain.connect(warmLp);

      let done = 0;
      const cleanup = () => {
        done += 1;
        if (done === 2) {
          try {
            noiseSrc.disconnect();
            sweep.disconnect();
            noiseGain.disconnect();
            osc.disconnect();
            oscGain.disconnect();
            warmLp.disconnect();
          } catch {
            // ignore cleanup
          }
        }
      };

      noiseSrc.onended = cleanup;
      osc.onended = cleanup;

      noiseSrc.start(now, 0, 0.165);
      osc.start(now);
      osc.stop(now + 0.155);
    } catch {
      // Never surface Web Audio errors
    }
  }

  /**
   * Warm, soothing two-note bell chime when an AI reply arrives.
   */
  public playReceiveChime(force = false): void {
    if (!force && !this.prefs.uiSoundsEnabled) return;
    const vol = this.getEffectiveUiVolume(force);
    if (vol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const baseTime = ctx.currentTime + 0.01;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1380, baseTime);
      lp.Q.setValueAtTime(0.5, baseTime);
      lp.connect(ctx.destination);

      const notes = [
        { freq: 523.25, delay: 0, peak: 0.068 * vol, dur: 0.34 },
        { freq: 659.25, delay: 0.085, peak: 0.074 * vol, dur: 0.44 },
      ];

      let completed = 0;
      notes.forEach((n) => {
        const start = baseTime + n.delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(n.peak, start + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
        gain.gain.linearRampToValueAtTime(0, start + n.dur + 0.025);

        osc.connect(gain);
        gain.connect(lp);

        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
          completed += 1;
          if (completed === notes.length) {
            try {
              lp.disconnect();
            } catch {
              // ignore
            }
          }
        };

        osc.start(start);
        osc.stop(start + n.dur + 0.035);
      });
    } catch {
      // Never surface Web Audio errors
    }
  }

  /**
   * Gentle three-note warm arpeggio for task/quiz completion.
   */
  public playSuccessChime(force = false): void {
    if (!force && !this.prefs.uiSoundsEnabled) return;
    const vol = this.getEffectiveUiVolume(force);
    if (vol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const baseTime = ctx.currentTime + 0.01;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1480, baseTime);
      lp.Q.setValueAtTime(0.5, baseTime);
      lp.connect(ctx.destination);

      const notes = [
        { freq: 523.25, delay: 0, peak: 0.062 * vol, dur: 0.34 },
        { freq: 659.25, delay: 0.07, peak: 0.068 * vol, dur: 0.38 },
        { freq: 783.99, delay: 0.14, peak: 0.075 * vol, dur: 0.52 },
      ];

      let completed = 0;
      notes.forEach((n) => {
        const start = baseTime + n.delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(n.peak, start + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
        gain.gain.linearRampToValueAtTime(0, start + n.dur + 0.025);

        osc.connect(gain);
        gain.connect(lp);

        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
          completed += 1;
          if (completed === notes.length) {
            try {
              lp.disconnect();
            } catch {
              // ignore
            }
          }
        };

        osc.start(start);
        osc.stop(start + n.dur + 0.035);
      });
    } catch {
      // Never surface Web Audio errors
    }
  }

  /**
   * 3 gentle, ear-friendly 1Hz second-tick voices for Focus sessions:
   * - 'wood': Warm luxury wooden mantel clock (alternating tick-tock)
   * - 'mechanical': Crisp delicate wristwatch second-hand escapement
   * - 'droplet': Calm zen water droplet pulse
   */
  public playSecondTick(isEven: boolean, force = false, voiceOverride?: TickVoiceId): void {
    if (!force && !this.prefs.pomodoroTickEnabled) return;
    const rawTickVol = this.prefs.tickVolume;
    const effectiveVol = rawTickVol <= 0.005 ? (force ? 0.35 : 0) : rawTickVol;
    if (effectiveVol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const voice = voiceOverride ?? this.prefs.tickVoice ?? 'wood';

    try {
      const now = ctx.currentTime + 0.004;

      if (voice === 'mechanical') {
        // ⌚ Fine mechanical escapement tick-tock: crisp narrow transient, zero harshness
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isEven ? 2400 : 1950, now);
        bp.Q.setValueAtTime(3.2, now);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3400, now);
        lp.connect(ctx.destination);
        bp.connect(lp);

        // Short filtered noise impulse for real escapement click
        const noise = ctx.createBufferSource();
        noise.buffer = this.getSoftNoiseBuffer(ctx);
        const noiseGain = ctx.createGain();
        const noisePeak = (isEven ? 0.14 : 0.11) * effectiveVol;
        noiseGain.gain.setValueAtTime(0.0001, now);
        noiseGain.gain.linearRampToValueAtTime(noisePeak, now + 0.0012);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);
        noiseGain.gain.linearRampToValueAtTime(0, now + 0.014);
        noise.connect(noiseGain);
        noiseGain.connect(bp);

        // Subtle high-precision metallic pin resonance
        const pinOsc = ctx.createOscillator();
        const pinGain = ctx.createGain();
        pinOsc.type = 'sine';
        pinOsc.frequency.setValueAtTime(isEven ? 1680 : 1380, now);
        pinOsc.frequency.exponentialRampToValueAtTime(isEven ? 920 : 760, now + 0.012);
        const pinPeak = (isEven ? 0.042 : 0.032) * effectiveVol;
        pinGain.gain.setValueAtTime(0.0001, now);
        pinGain.gain.linearRampToValueAtTime(pinPeak, now + 0.0012);
        pinGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
        pinGain.gain.linearRampToValueAtTime(0, now + 0.018);
        pinOsc.connect(pinGain);
        pinGain.connect(lp);

        let done = 0;
        const cleanup = () => {
          done += 1;
          if (done === 2) {
            this.disposeNodes([noise, noiseGain, pinOsc, pinGain, bp, lp]);
          }
        };
        noise.onended = cleanup;
        pinOsc.onended = cleanup;

        noise.start(now, Math.random() * 0.08, 0.018);
        pinOsc.start(now);
        pinOsc.stop(now + 0.02);
        return;
      }

      if (voice === 'droplet') {
        // 💧 Soft zen water droplet pulse: gentle upward pitch bubble + silky decay
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, now);
        lp.Q.setValueAtTime(0.8, now);
        lp.connect(ctx.destination);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const baseFreq = isEven ? 540 : 465;
        const endFreq = isEven ? 780 : 655;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.042);

        const peak = (isEven ? 0.078 : 0.064) * effectiveVol;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
        gain.gain.linearRampToValueAtTime(0, now + 0.078);

        osc.connect(gain);
        gain.connect(lp);
        osc.onended = () => this.disposeNodes([osc, gain, lp]);

        osc.start(now);
        osc.stop(now + 0.082);
        return;
      }

      // 🪵 Default 'wood': Warm luxury wooden mantel clock (mellow body + muted wood knock)
      const masterLp = ctx.createBiquadFilter();
      masterLp.type = 'lowpass';
      masterLp.frequency.setValueAtTime(isEven ? 920 : 760, now);
      masterLp.Q.setValueAtTime(0.85, now);
      masterLp.connect(ctx.destination);

      // Warm hollow wood cavity resonance (tick higher, tock lower)
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(isEven ? 510 : 415, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(isEven ? 215 : 178, now + 0.028);

      const bodyPeak = (isEven ? 0.095 : 0.082) * effectiveVol;
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(bodyPeak, now + 0.0025);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);
      bodyGain.gain.linearRampToValueAtTime(0, now + 0.04);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(masterLp);

      // Soft damped wood-on-wood transient tap
      const tapSrc = ctx.createBufferSource();
      tapSrc.buffer = this.getSoftNoiseBuffer(ctx);
      const tapBp = ctx.createBiquadFilter();
      tapBp.type = 'bandpass';
      tapBp.frequency.setValueAtTime(isEven ? 780 : 620, now);
      tapBp.Q.setValueAtTime(1.8, now);
      const tapGain = ctx.createGain();
      const tapPeak = (isEven ? 0.07 : 0.055) * effectiveVol;
      tapGain.gain.setValueAtTime(0.0001, now);
      tapGain.gain.linearRampToValueAtTime(tapPeak, now + 0.0018);
      tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
      tapGain.gain.linearRampToValueAtTime(0, now + 0.02);

      tapSrc.connect(tapBp);
      tapBp.connect(tapGain);
      tapGain.connect(masterLp);

      let done = 0;
      const cleanup = () => {
        done += 1;
        if (done === 2) {
          this.disposeNodes([bodyOsc, bodyGain, tapSrc, tapBp, tapGain, masterLp]);
        }
      };
      bodyOsc.onended = cleanup;
      tapSrc.onended = cleanup;

      bodyOsc.start(now);
      bodyOsc.stop(now + 0.044);
      tapSrc.start(now, Math.random() * 0.08, 0.024);
    } catch {
      // Never surface Web Audio errors
    }
  }
}

function parsedBool(val: boolean, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

export const zenAudio = new ZenAudioEngine();

// Study Music & Nature Mixer top-level helpers
export const startStudyMusic = (track: StudyMusicTrack, volume?: number): void =>
  zenAudio.startStudyMusic(track, volume);
export const stopStudyMusic = (): void => zenAudio.stopStudyMusic();
export const toggleStudyMusic = (preferredTrack?: Exclude<StudyMusicTrack, 'none'>): void =>
  zenAudio.toggleStudyMusic(preferredTrack);
export const setMusicVolume = (v: number): void => zenAudio.setMusicVolume(v);
export const setNatureLayer = (layer: NatureLayerType, enabled: boolean): void =>
  zenAudio.setNatureLayer(layer, enabled);
export const toggleNatureLayer = (layer: NatureLayerType): boolean =>
  zenAudio.toggleNatureLayer(layer);
export const setNatureVolume = (v: number): void => zenAudio.setNatureVolume(v);
export const stopAllStudyAudio = (): void => zenAudio.stopAllStudyAudio();
export const getStudyAudioState = (): StudyAudioState => zenAudio.getStudyAudioState();
export const subscribeStudyAudio = (listener: (state: StudyAudioState) => void): (() => void) =>
  zenAudio.subscribeStudyAudio(listener);
export const toggleStudyAudioPlayback = (): boolean => zenAudio.toggleStudyAudioPlayback();
export const loadCustomAudioFile = (file: File, autoPlay = true): boolean =>
  zenAudio.loadCustomAudioFile(file, autoPlay);
export const toggleCustomAudio = (): void => zenAudio.toggleCustomAudio();
export const pauseCustomAudio = (): void => zenAudio.pauseCustomAudio();
export const setCustomAudioVolume = (v: number): void => zenAudio.setCustomAudioVolume(v);
export const setCustomAudioLoop = (loop: boolean): void => zenAudio.setCustomAudioLoop(loop);
export const seekCustomAudio = (seconds: number): void => zenAudio.seekCustomAudio(seconds);
export const clearCustomAudio = (): void => zenAudio.clearCustomAudio();
export const CUSTOM_AUDIO_ENDED_EVENT = 'scholaros:custom-audio-ended';

// Existing UI audio preference & SFX exports (100% preserved)
export const getAudioPrefs = (): AudioPrefs => zenAudio.getAudioPrefs();
export const updateAudioPrefs = (patch: Partial<AudioPrefs>): AudioPrefs =>
  zenAudio.updateAudioPrefs(patch);
export const subscribeAudioPrefs = (listener: (prefs: AudioPrefs) => void): (() => void) =>
  zenAudio.subscribeAudioPrefs(listener);
export const isTypingSoundEnabled = (): boolean => zenAudio.isTypingSoundEnabled();
export const setTypingSoundEnabled = (enabled: boolean): boolean =>
  zenAudio.setTypingSoundEnabled(enabled);

export const playSoftTap = (force = false): void => zenAudio.playSoftTap(force);
export const playSoftKeyTick = (force = false): void => zenAudio.playSoftKeyTick(force);
export const playTypingKeySound = (key?: string, force = false): void =>
  zenAudio.playTypingKeySound(key, force);
export const playSendWhoosh = (force = false): void => zenAudio.playSendWhoosh(force);
export const playReceiveChime = (force = false): void => zenAudio.playReceiveChime(force);
export const playSuccessChime = (force = false): void => zenAudio.playSuccessChime(force);
export const playSecondTick = (
  isEven: boolean,
  force = false,
  voiceOverride?: TickVoiceId
): void => zenAudio.playSecondTick(isEven, force, voiceOverride);
export const playCompletionChime = (
  kind: CompletionChimeKind = 'focus_done',
  options?: CompletionChimePlayOptions
): void => zenAudio.playCompletionChime(kind, options);
export const subscribeAudioDucking = (listener: (multiplier: number) => void): (() => void) =>
  zenAudio.subscribeAudioDucking(listener);
export const getAudioDuckMultiplier = (): number => zenAudio.getAudioDuckMultiplier();
export const resumeAudioContext = (): void => zenAudio.resumeAudioContext();

export function speakText(text: string, lang = 'en-US', rate = 0.95): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stripMarkdownForSpeech(markdown: string): string {
  return (markdown || '')
    .replace(/```[\s\S]*?```/g, ' (đoạn mã ví dụ) ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\|[\s|:-]+\|$/gm, '')
    .replace(/\|/g, ', ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^[-*]\s+\[[ xX]\]\s+/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopTutorSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakTutorReply(
  markdown: string,
  lang = 'vi-VN',
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const clean = stripMarkdownForSpeech(markdown).slice(0, 3500);
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = lang;
    utterance.rate = lang.startsWith('vi') ? 1.0 : 0.95;
    if (onEnd) {
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

import { addTreePoints } from './companionStorage';

export const CELEBRATION_EVENT = 'scholaros:celebrate';
export const CELEBRATION_SOUND_KEY = 'scholaros_celebration_sound_v1';
export const CELEBRATION_SOUND_CHANGED_EVENT = 'scholaros:celebration-sound-changed';

export type CelebrationIntensity = 'subtle' | 'milestone';

export interface CelebrationPayload {
  title: string;
  subtitle?: string;
  xpNote?: string;
  /** Optional quiet vitality boost for the Knowledge Tree (defaults to 0 if caller already updated treePoints). */
  treeBoost?: number;
  /** 'subtle' = gentle non-intrusive toast when finishing 1 lesson; 'milestone' = full golden-leaf burst when conquering a full Stage. */
  intensity?: CelebrationIntensity;
}

export interface CelebrationEventDetail {
  id: string;
  title: string;
  subtitle: string;
  xpNote: string;
  intensity: CelebrationIntensity;
  timestamp: number;
}

let sharedAudioCtx: AudioContext | null = null;
let lastTriggerAt = 0;

export function isCelebrationSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(CELEBRATION_SOUND_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setCelebrationSoundEnabled(enabled: boolean): boolean {
  const next = Boolean(enabled);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CELEBRATION_SOUND_KEY, String(next));
    } catch {
      // Ignore storage write errors
    }
    try {
      window.dispatchEvent(
        new CustomEvent<boolean>(CELEBRATION_SOUND_CHANGED_EVENT, { detail: next })
      );
    } catch {
      // Ignore event dispatch errors
    }
  }
  return next;
}

export function subscribeCelebrationSound(listener: (enabled: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleCustom = (event: Event) => {
    const ce = event as CustomEvent<boolean>;
    listener(typeof ce.detail === 'boolean' ? ce.detail : isCelebrationSoundEnabled());
  };
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CELEBRATION_SOUND_KEY) {
      listener(isCelebrationSoundEnabled());
    }
  };
  window.addEventListener(CELEBRATION_SOUND_CHANGED_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(CELEBRATION_SOUND_CHANGED_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function getCelebrationAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a warm, restrained felt-piano + bell chime chord (Cmaj9 arpeggio)
 * crafted with low-pass filtering so it feels calming and rewarding, never loud or jarring.
 */
export function playCelebrationChord(force = false): void {
  if (!force && !isCelebrationSoundEnabled()) return;
  const ctx = getCelebrationAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + 0.02;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.24, now + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(2400, now);
    lowpass.frequency.exponentialRampToValueAtTime(1100, now + 1.8);
    lowpass.Q.setValueAtTime(0.55, now);

    lowpass.connect(master);
    master.connect(ctx.destination);

    // Warm Cmaj9 chime voicing: C4, G4, B4, D5, E5
    const notes = [
      { freq: 261.63, delay: 0.0, dur: 1.55, vel: 0.28 },
      { freq: 392.0, delay: 0.065, dur: 1.45, vel: 0.24 },
      { freq: 493.88, delay: 0.135, dur: 1.35, vel: 0.2 },
      { freq: 587.33, delay: 0.21, dur: 1.25, vel: 0.18 },
      { freq: 659.25, delay: 0.29, dur: 1.4, vel: 0.22 },
    ];

    notes.forEach(({ freq, delay, dur, vel }) => {
      const start = now + delay;
      const end = start + dur;

      // Felt piano fundamental
      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(freq, start);

      // Gentle bell overtone
      const chimeOsc = ctx.createOscillator();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(freq * 2, start);
      chimeOsc.detune.setValueAtTime(2.5, start);

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, start);
      bodyGain.gain.linearRampToValueAtTime(vel, start + 0.022);
      bodyGain.gain.exponentialRampToValueAtTime(vel * 0.28, start + dur * 0.45);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, end);

      const chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(0.0001, start);
      chimeGain.gain.linearRampToValueAtTime(vel * 0.16, start + 0.015);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.55);

      bodyOsc.connect(bodyGain);
      chimeOsc.connect(chimeGain);
      bodyGain.connect(lowpass);
      chimeGain.connect(lowpass);

      bodyOsc.start(start);
      chimeOsc.start(start);
      bodyOsc.stop(end + 0.05);
      chimeOsc.stop(end + 0.05);
    });
  } catch {
    // Never interrupt study flow on audio failure
  }
}

/**
 * Triggers a refined, subtle ScholarOS celebration:
 * - ~1.8s pointer-events-none golden leaves / petal canvas burst (respects prefers-reduced-motion)
 * - Soft felt-piano / chime Web Audio chord (respects user mute preference)
 * - Sincere recognition toast from "Em" with Knowledge Tree vitality note
 */
export function triggerCelebration(payload: CelebrationPayload): void {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  if (now - lastTriggerAt < 750) {
    return;
  }
  lastTriggerAt = now;

  if (typeof payload.treeBoost === 'number' && payload.treeBoost > 0) {
    try {
      addTreePoints(payload.treeBoost);
    } catch {
      // Ignore companion storage errors
    }
  }

  const detail: CelebrationEventDetail = {
    id: `cel-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: payload.title.trim() || 'Thêm một bước tiến thật vững!',
    subtitle:
      payload.subtitle?.trim() ||
      'Từng bước nhỏ đều đặn hôm nay đang âm thầm tạo nên nền tảng rất chắc cho anh.',
    xpNote: payload.xpNote?.trim() || 'Cây Sồi Cổ Thụ vừa nhận +ánh nắng & +nước mát 🌱',
    intensity: payload.intensity ?? 'milestone',
    timestamp: now,
  };

  try {
    window.dispatchEvent(
      new CustomEvent<CelebrationEventDetail>(CELEBRATION_EVENT, {
        detail,
      })
    );
  } catch {
    // Ignore dispatch errors
  }
}

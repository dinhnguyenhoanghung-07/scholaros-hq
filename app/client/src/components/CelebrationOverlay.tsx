import React, { useEffect, useRef, useState } from 'react';
import { Sprout, Volume2, VolumeX, X } from 'lucide-react';
import {
  CELEBRATION_EVENT,
  CelebrationEventDetail,
  isCelebrationSoundEnabled,
  playCelebrationChord,
  prefersReducedMotion,
  setCelebrationSoundEnabled,
  subscribeCelebrationSound,
} from '../utils/celebration';

interface CelebrationOverlayProps {
  companionName?: string;
}

interface LeafParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  swayPhase: number;
  swayAmp: number;
  color: string;
  shape: 'leaf' | 'petal' | 'dot';
  opacity: number;
}

const LEAF_PALETTE = [
  '#D4A853', // Warm antique gold
  '#E5C07B', // Soft honey leaf
  '#6E9E7A', // Sage oak leaf
  '#4F7D5E', // Forest moss
  '#E09F67', // Warm amber petal
  '#F3D9A4', // Sunbeam cream-gold
];

const CANVAS_DURATION_MS = 1850;
const TOAST_DURATION_MS = 4800;

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  companionName = 'Em',
}) => {
  const [activeToast, setActiveToast] = useState<CelebrationEventDetail | null>(null);
  const [canvasBurstKey, setCanvasBurstKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isCelebrationSoundEnabled());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeCelebrationSound(setSoundEnabled);
  }, []);

  useEffect(() => {
    const handleCelebrate = (event: Event) => {
      const custom = event as CustomEvent<CelebrationEventDetail>;
      const detail = custom.detail;
      if (!detail) return;

      const isSubtle = detail.intensity === 'subtle';
      setActiveToast(detail);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(
        () => {
          setActiveToast((curr) => (curr?.id === detail.id ? null : curr));
        },
        isSubtle ? 3400 : TOAST_DURATION_MS
      );

      if (!isSubtle) {
        playCelebrationChord();
        if (!prefersReducedMotion()) {
          setCanvasBurstKey((k) => k + 1);
        }
      }
    };

    window.addEventListener(CELEBRATION_EVENT, handleCelebrate);
    return () => {
      window.removeEventListener(CELEBRATION_EVENT, handleCelebrate);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Subtle ~1.8s GPU-friendly Canvas burst of falling golden leaves & petals
  useEffect(() => {
    if (canvasBurstKey === 0) return;
    if (prefersReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 640 ? 22 : 30;
    const particles: LeafParticle[] = Array.from({ length: count }, (_, idx) => {
      const spreadX = width * (0.14 + (idx / count) * 0.72) + (Math.random() - 0.5) * 80;
      return {
        x: spreadX,
        y: -14 - Math.random() * 68,
        vx: (Math.random() - 0.5) * 0.75,
        vy: 1.45 + Math.random() * 1.45,
        size: 5.5 + Math.random() * 4.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.055,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.45 + Math.random() * 0.85,
        color: LEAF_PALETTE[idx % LEAF_PALETTE.length],
        shape: idx % 5 === 0 ? 'dot' : idx % 2 === 0 ? 'leaf' : 'petal',
        opacity: 0.78 + Math.random() * 0.2,
      };
    });

    const startTime = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / CANVAS_DURATION_MS);

      ctx.clearRect(0, 0, width, height);

      const globalFade =
        progress < 0.12
          ? progress / 0.12
          : progress > 0.65
            ? Math.max(0, (1 - progress) / 0.35)
            : 1;

      for (const p of particles) {
        p.swayPhase += 0.045;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy + progress * 0.45;
        p.rotation += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity * globalFade;
        ctx.fillStyle = p.color;

        if (p.shape === 'leaf') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.72, -p.size * 0.15, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.72, -p.size * 0.15, 0, -p.size);
          ctx.fill();
        } else if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.45, p.size * 0.82, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [canvasBurstKey]);

  return (
    <>
      {/* Subtle 1.8s pointer-events-none golden leaf canvas */}
      {canvasBurstKey > 0 && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-none"
        />
      )}

      {/* Sincere Celebration Toast from "Em" */}
      {activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[390px] z-[75] tab-view-enter"
        >
          <div className="rounded-2xl border border-[#DFD8CA] dark:border-[#2F3A52] bg-[#FFFFFF]/96 dark:bg-[#161E2E]/96 backdrop-blur-md shadow-[0_14px_38px_rgba(28,25,23,0.14)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.48)] p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EDF5EF] dark:bg-[#193227] border border-[#CBE0D1] dark:border-[#284E3C] flex items-center justify-center shrink-0 mt-0.5">
              <Sprout className="w-4 h-4 text-[#2F6B48] dark:text-[#74C69D]" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-[#3F6B4E] dark:text-[#86C9A3] truncate">
                  Lời ghi nhận từ {companionName}
                </p>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCelebrationSoundEnabled(!soundEnabled)}
                    title={soundEnabled ? 'Tắt âm thanh ăn mừng' : 'Bật âm thanh ăn mừng'}
                    aria-label={soundEnabled ? 'Tắt âm thanh ăn mừng' : 'Bật âm thanh ăn mừng'}
                    className="p-1 rounded-md text-stone-500 hover:text-[#1C1917] dark:text-stone-400 dark:hover:text-[#F1F5F9] transition-colors cursor-pointer"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveToast(null)}
                    aria-label="Đóng thông báo ăn mừng"
                    className="p-1 rounded-md text-stone-500 hover:text-[#1C1917] dark:text-stone-400 dark:hover:text-[#F1F5F9] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm font-editorial font-semibold text-[#1C1917] dark:text-[#F1F5F9] leading-snug">
                {activeToast.title}
              </p>

              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                {activeToast.subtitle}
              </p>

              <p className="pt-1 text-xs font-medium text-[#2F6B48] dark:text-[#86C9A3]">
                {activeToast.xpNote}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

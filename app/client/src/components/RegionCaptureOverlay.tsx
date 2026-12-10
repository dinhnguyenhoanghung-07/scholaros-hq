import React, { useEffect, useRef, useState } from 'react';
import { Box, Circle, Eye, EyeOff, Loader2, MessageCircleHeart, Scissors, Square, X } from 'lucide-react';
import { RegionCapturePayload } from '../types';
import { captureScreenRegion } from '../utils/regionCapture';
import { playSoftTap } from '../utils/audio';

export type RegionCaptureDestination = 'tutor' | 'math3d';

interface RegionCaptureOverlayProps {
  open: boolean;
  activeTab: string;
  drawerOpen: boolean;
  hideDrawer: boolean;
  defaultDestination?: RegionCaptureDestination;
  onToggleHideDrawer: () => void;
  onCancel: () => void;
  onCaptured: (payload: RegionCapturePayload, destination: RegionCaptureDestination) => void;
}

type CaptureMode = 'box' | 'lasso';

export const RegionCaptureOverlay: React.FC<RegionCaptureOverlayProps> = ({
  open,
  activeTab,
  drawerOpen,
  hideDrawer,
  defaultDestination = 'tutor',
  onToggleHideDrawer,
  onCancel,
  onCaptured,
}) => {
  const [mode, setMode] = useState<CaptureMode>('box');
  const [destination, setDestination] = useState<RegionCaptureDestination>(defaultDestination);
  const [dragging, setDragging] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [temporarilyHidden, setTemporarilyHidden] = useState(false);
  const [startPt, setStartPt] = useState<{ x: number; y: number } | null>(null);
  const [currentPt, setCurrentPt] = useState<{ x: number; y: number } | null>(null);
  const [lassoPts, setLassoPts] = useState<Array<{ x: number; y: number }>>([]);
  const [tooSmallHint, setTooSmallHint] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setDragging(false);
      setCapturing(false);
      setTemporarilyHidden(false);
      setStartPt(null);
      setCurrentPt(null);
      setLassoPts([]);
      setTooSmallHint(false);
      return;
    }
    setDestination(defaultDestination);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, defaultDestination, onCancel]);

  if (!open) return null;

  const getSelectionRect = (): DOMRect | null => {
    if (mode === 'box') {
      if (!startPt || !currentPt) return null;
      const left = Math.min(startPt.x, currentPt.x);
      const top = Math.min(startPt.y, currentPt.y);
      const width = Math.abs(currentPt.x - startPt.x);
      const height = Math.abs(currentPt.y - startPt.y);
      return new DOMRect(left, top, width, height);
    }
    if (lassoPts.length < 2) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of lassoPts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = 10;
    const left = Math.max(0, minX - pad);
    const top = Math.max(0, minY - pad);
    const right = Math.min(window.innerWidth, maxX + pad);
    const bottom = Math.min(window.innerHeight, maxY + pad);
    return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
  };

  const selRect = getSelectionRect();

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (capturing) return;
    // Do not intercept clicks on the floating toolbar
    if ((e.target as HTMLElement).closest('[data-capture-toolbar="true"]')) return;
    setTooSmallHint(false);
    setDragging(true);
    const pt = { x: e.clientX, y: e.clientY };
    if (mode === 'box') {
      setStartPt(pt);
      setCurrentPt(pt);
    } else {
      setLassoPts([pt]);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || capturing) return;
    const pt = { x: e.clientX, y: e.clientY };
    if (mode === 'box') {
      setCurrentPt(pt);
    } else {
      setLassoPts((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 3) return prev;
        return [...prev, pt];
      });
    }
  };

  const handlePointerUp = async () => {
    if (!dragging || capturing) return;
    setDragging(false);

    const rect = getSelectionRect();
    if (!rect || rect.width < 18 || rect.height < 18) {
      setStartPt(null);
      setCurrentPt(null);
      setLassoPts([]);
      setTooSmallHint(true);
      return;
    }

    setCapturing(true);
    setTemporarilyHidden(true);

    // Wait 1 animation frame so the dimming mask disappears cleanly before screenshot
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))
    );

    try {
      const payload = await captureScreenRegion(rect, activeTab);
      playSoftTap();
      onCaptured(payload, destination);
    } finally {
      setTemporarilyHidden(false);
      setCapturing(false);
    }
  };

  const lassoPath =
    lassoPts.length > 1
      ? `M ${lassoPts.map((p) => `${p.x} ${p.y}`).join(' L ')}`
      : '';

  return (
    <div
      ref={stageRef}
      data-region-capture-ignore="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => void handlePointerUp()}
      className={`fixed inset-0 z-[9999] cursor-crosshair select-none touch-none ${
        temporarilyHidden ? 'opacity-0 pointer-events-none' : ''
      }`}
    >
      {/* Dimming mask with translucent cutout */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <mask id="scholaros-region-cutout">
            <rect width="100%" height="100%" fill="white" />
            {selRect && selRect.width >= 4 && selRect.height >= 4 && (
              <rect
                x={selRect.left}
                y={selRect.top}
                width={selRect.width}
                height={selRect.height}
                rx={10}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(20, 19, 18, 0.42)"
          mask="url(#scholaros-region-cutout)"
        />
        {selRect && selRect.width >= 4 && selRect.height >= 4 && (
          <rect
            x={selRect.left}
            y={selRect.top}
            width={selRect.width}
            height={selRect.height}
            rx={10}
            fill="none"
            stroke={destination === 'math3d' ? '#818CF8' : '#F59E0B'}
            strokeWidth={2.2}
            strokeDasharray={mode === 'lasso' ? '5 4' : undefined}
          />
        )}
        {mode === 'lasso' && lassoPath && (
          <path
            d={lassoPath}
            fill={destination === 'math3d' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(245, 158, 11, 0.08)'}
            stroke={destination === 'math3d' ? '#A5B4FC' : '#FBBF24'}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>

      {/* Live dimension badge */}
      {selRect && selRect.width >= 18 && selRect.height >= 18 && (
        <div
          style={{
            left: Math.min(window.innerWidth - 130, Math.max(8, selRect.left)),
            top: Math.max(58, selRect.top - 28),
          }}
          className="fixed px-2 py-0.5 rounded-md bg-[#1C1917] text-[#FAF9F6] text-[11px] font-mono shadow-lg pointer-events-none"
        >
          {Math.round(selRect.width)} × {Math.round(selRect.height)} px
        </div>
      )}

      {/* Floating top instruction & mode bar */}
      <div
        data-capture-toolbar="true"
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-[10000] flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl border bg-[#1C1917]/95 text-[#FAF9F6] shadow-2xl max-w-[96vw] ${
          destination === 'math3d' ? 'border-indigo-400/60' : 'border-amber-400/50'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-1.5 ${
            destination === 'math3d' ? 'text-indigo-300' : 'text-amber-300'
          }`}
        >
          {capturing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : destination === 'math3d' ? (
            <Box className="w-3.5 h-3.5" />
          ) : (
            <Scissors className="w-3.5 h-3.5" />
          )}
          <span className="hidden lg:inline">
            {capturing
              ? destination === 'math3d'
                ? 'Đang cắt đề & dựng hình 3D...'
                : 'Đang cắt ảnh & trích công thức...'
              : destination === 'math3d'
                ? 'Khoanh vùng 3D: Khoanh trọn đề Toán — Gemini 4 sẽ tự dựng 3D xoay 360°'
                : 'Khoanh vùng Hỏi Em: Khoanh chỗ anh chưa hiểu để gắn vào Hỏi Em'}
          </span>
          <span className="lg:hidden">
            {capturing ? 'Đang cắt...' : destination === 'math3d' ? 'Khoanh vùng 3D' : 'Khoanh hỏi Em'}
          </span>
        </span>

        {/* Destination switcher: Hỏi Em vs Khoanh vùng 3D */}
        <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setDestination('tutor')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
              destination === 'tutor'
                ? 'bg-amber-500 text-[#141312] font-semibold'
                : 'text-stone-200'
            }`}
          >
            <MessageCircleHeart className="w-3 h-3" />
            <span>Hỏi Em</span>
          </button>
          <button
            type="button"
            onClick={() => setDestination('math3d')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
              destination === 'math3d'
                ? 'bg-indigo-500 text-white font-semibold'
                : 'text-stone-200'
            }`}
          >
            <Box className="w-3 h-3" />
            <span>Khoanh vùng 3D</span>
          </button>
        </div>

        <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('box')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
              mode === 'box' ? 'bg-amber-500 text-[#141312] font-semibold' : 'text-stone-200'
            }`}
          >
            <Square className="w-3 h-3" />
            <span>Kéo khung</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('lasso')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
              mode === 'lasso' ? 'bg-amber-500 text-[#141312] font-semibold' : 'text-stone-200'
            }`}
          >
            <Circle className="w-3 h-3" />
            <span>Khoanh tròn</span>
          </button>
        </div>

        {drawerOpen && (
          <button
            type="button"
            onClick={onToggleHideDrawer}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium cursor-pointer"
            title="Tạm ẩn ngăn Hỏi Em bên phải để nhìn rõ nội dung phía sau"
          >
            {hideDrawer ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>{hideDrawer ? 'Hiện chat' : 'Ẩn chat tạm'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
        >
          <X className="w-3 h-3" />
          <span>Hủy (Esc)</span>
        </button>
      </div>

      {tooSmallHint && (
        <div
          data-capture-toolbar="true"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-2 rounded-xl bg-amber-500 text-[#141312] text-xs font-semibold shadow-xl pointer-events-none"
        >
          Vùng chọn hơi nhỏ — anh giữ chuột kéo rộng hơn chút nhé!
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  Grid,
  PenLine,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { ChatAttachment } from '../types';

type BoardBackground = 'blank' | 'grid' | 'axes';

interface MathWhiteboardToolProps {
  companionName: string;
  onSendSnapshotToTutor: (attachment: ChatAttachment) => void;
}

const SWATCHES = [
  { id: 'ink', label: 'Mực chuẩn', light: '#1C1917', dark: '#F2EFE9' },
  { id: 'indigo', label: 'Chàm', light: '#4F46E5', dark: '#818CF8' },
  { id: 'amber', label: 'Hổ phách', light: '#D97706', dark: '#FBBF24' },
  { id: 'emerald', label: 'Ngọc', light: '#059669', dark: '#34D399' },
  { id: 'rose', label: 'Đỏ dịu', light: '#E11D48', dark: '#FB7185' },
];

export const MathWhiteboardTool: React.FC<MathWhiteboardToolProps> = ({
  companionName,
  onSendSnapshotToTutor,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [bgMode, setBgMode] = useState<BoardBackground>('grid');
  const [selectedSwatch, setSelectedSwatch] = useState(SWATCHES[0].id);
  const [lineWidth, setLineWidth] = useState(3);
  const [isEraser, setIsEraser] = useState(false);
  const [undoCount, setUndoCount] = useState(0);

  const undoStackRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const isDarkTheme = () =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  const drawBackground = useCallback((mode: BoardBackground) => {
    const bgCanvas = bgCanvasRef.current;
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = bgCanvas.width / dpr;
    const h = bgCanvas.height / dpr;
    const dark = isDarkTheme();

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = dark ? '#141312' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (mode === 'grid' || mode === 'axes') {
      const step = 28;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(28,25,23,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    if (mode === 'axes') {
      const cx = Math.round(w / 2);
      const cy = Math.round(h / 2);
      ctx.strokeStyle = dark ? 'rgba(242,239,233,0.38)' : 'rgba(28,25,23,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // X-axis
      ctx.moveTo(16, cy);
      ctx.lineTo(w - 16, cy);
      ctx.lineTo(w - 24, cy - 5);
      ctx.moveTo(w - 16, cy);
      ctx.lineTo(w - 24, cy + 5);
      // Y-axis
      ctx.moveTo(cx, h - 16);
      ctx.lineTo(cx, 16);
      ctx.lineTo(cx - 5, 24);
      ctx.moveTo(cx, 16);
      ctx.lineTo(cx + 5, 24);
      ctx.stroke();

      ctx.fillStyle = dark ? '#9B958C' : '#6B655E';
      ctx.font = '12px JetBrains Mono, monospace';
      ctx.fillText('x', w - 26, cy - 10);
      ctx.fillText('y', cx + 10, 26);
      ctx.fillText('O', cx + 6, cy + 15);
    }

    ctx.restore();
  }, []);

  const syncCanvasSizes = useCallback(() => {
    const container = containerRef.current;
    const bgCanvas = bgCanvasRef.current;
    const drawCanvas = drawCanvasRef.current;
    if (!container || !bgCanvas || !drawCanvas) return;

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width));
    const cssH = Math.max(340, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    let snapshot: HTMLCanvasElement | null = null;
    if (drawCanvas.width > 0 && drawCanvas.height > 0) {
      snapshot = document.createElement('canvas');
      snapshot.width = drawCanvas.width;
      snapshot.height = drawCanvas.height;
      snapshot.getContext('2d')?.drawImage(drawCanvas, 0, 0);
    }

    bgCanvas.width = cssW * dpr;
    bgCanvas.height = cssH * dpr;
    bgCanvas.style.width = `${cssW}px`;
    bgCanvas.style.height = `${cssH}px`;

    drawCanvas.width = cssW * dpr;
    drawCanvas.height = cssH * dpr;
    drawCanvas.style.width = `${cssW}px`;
    drawCanvas.style.height = `${cssH}px`;

    if (snapshot) {
      const ctx = drawCanvas.getContext('2d');
      ctx?.drawImage(snapshot, 0, 0, drawCanvas.width, drawCanvas.height);
    }

    drawBackground(bgMode);
  }, [bgMode, drawBackground]);

  useEffect(() => {
    syncCanvasSizes();
    const observer = new ResizeObserver(() => syncCanvasSizes());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [syncCanvasSizes]);

  useEffect(() => {
    drawBackground(bgMode);
  }, [bgMode, drawBackground]);

  const pushUndoSnapshot = () => {
    const drawCanvas = drawCanvasRef.current;
    const ctx = drawCanvas?.getContext('2d');
    if (!drawCanvas || !ctx) return;
    const img = ctx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
    undoStackRef.current = [...undoStackRef.current.slice(-19), img];
    setUndoCount(undoStackRef.current.length);
  };

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    pushUndoSnapshot();
    isDrawingRef.current = true;
    const pt = getLocalPoint(e);
    lastPtRef.current = pt;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const swatch = SWATCHES.find((s) => s.id === selectedSwatch) || SWATCHES[0];
    const strokeColor = isDarkTheme() ? swatch.dark : swatch.light;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (isEraser ? lineWidth * 2.5 : lineWidth) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPtRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pt = getLocalPoint(e);
    const dpr = window.devicePixelRatio || 1;
    const swatch = SWATCHES.find((s) => s.id === selectedSwatch) || SWATCHES[0];
    const strokeColor = isDarkTheme() ? swatch.dark : swatch.light;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = isEraser ? lineWidth * 3 : lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPtRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPtRef.current = null;
    try {
      drawCanvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleUndo = () => {
    const drawCanvas = drawCanvasRef.current;
    const ctx = drawCanvas?.getContext('2d');
    const prev = undoStackRef.current.pop();
    if (!drawCanvas || !ctx || !prev) return;
    ctx.putImageData(prev, 0, 0);
    setUndoCount(undoStackRef.current.length);
  };

  const handleClear = () => {
    const drawCanvas = drawCanvasRef.current;
    const ctx = drawCanvas?.getContext('2d');
    if (!drawCanvas || !ctx) return;
    pushUndoSnapshot();
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  };

  const buildMergedPngDataUrl = (): string | null => {
    const bgCanvas = bgCanvasRef.current;
    const drawCanvas = drawCanvasRef.current;
    if (!bgCanvas || !drawCanvas) return null;
    const merged = document.createElement('canvas');
    merged.width = drawCanvas.width;
    merged.height = drawCanvas.height;
    const mCtx = merged.getContext('2d');
    if (!mCtx) return null;
    mCtx.drawImage(bgCanvas, 0, 0);
    mCtx.drawImage(drawCanvas, 0, 0);
    return merged.toDataURL('image/png');
  };

  const handleExportPng = () => {
    const dataUrl = buildMergedPngDataUrl();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `bang-nhap-toan-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSendToTutor = () => {
    const dataUrl = buildMergedPngDataUrl();
    if (!dataUrl) return;
    const base64 = dataUrl.split(',')[1] || '';
    if (!base64) return;
    onSendSnapshotToTutor({
      name: `nhap-toan-${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h')}.png`,
      mimeType: 'image/png',
      data: base64,
      kind: 'image',
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#FAF9F6] dark:bg-[#141312]">
      {/* Toolbar */}
      <div className="px-4 sm:px-6 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Pen / Eraser */}
          <div className="inline-flex p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E]">
            <button
              type="button"
              onClick={() => setIsEraser(false)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs cursor-pointer ${
                !isEraser
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                  : 'text-[#6B655E] dark:text-[#9B958C]'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>Bút vẽ</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEraser(true)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs cursor-pointer ${
                isEraser
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                  : 'text-[#6B655E] dark:text-[#9B958C]'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Tẩy</span>
            </button>
          </div>

          {/* Colors */}
          <div className="flex items-center gap-1.5 px-2 border-l border-[#E6E2DA] dark:border-[#2D2B28]">
            {SWATCHES.map((sw) => {
              const active = !isEraser && selectedSwatch === sw.id;
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => {
                    setSelectedSwatch(sw.id);
                    setIsEraser(false);
                  }}
                  aria-label={sw.label}
                  title={sw.label}
                  className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                    active ? 'scale-110 ring-2 ring-[#1C1917] dark:ring-[#F2EFE9]' : 'border-[#D8D3C8] dark:border-[#34322E]'
                  }`}
                  style={{ backgroundColor: sw.light }}
                />
              );
            })}
          </div>

          {/* Stroke Width */}
          <div className="flex items-center gap-1 px-2 border-l border-[#E6E2DA] dark:border-[#2D2B28]">
            {[2, 4, 8].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setLineWidth(w)}
                className={`px-2 py-1 rounded-md text-[11px] font-mono cursor-pointer ${
                  lineWidth === w
                    ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E]'
                }`}
              >
                {w}px
              </button>
            ))}
          </div>

          {/* Background Grid / Axes */}
          <div className="inline-flex p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E]">
            {(
              [
                { id: 'blank', label: 'Trống' },
                { id: 'grid', label: 'Lưới ô ly' },
                { id: 'axes', label: 'Trục Oxy' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBgMode(opt.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs cursor-pointer whitespace-nowrap ${
                  bgMode === opt.id
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                    : 'text-[#6B655E] dark:text-[#9B958C]'
                }`}
              >
                {opt.id === 'grid' && <Grid className="w-3 h-3" />}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={undoCount === 0}
            onClick={handleUndo}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Hoàn tác</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] hover:text-[#B91C1C] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa bảng</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất PNG</span>
          </button>
          <button
            type="button"
            onClick={handleSendToTutor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
            <span>Gửi hình nháp cho {companionName} giải ✨</span>
          </button>
        </div>
      </div>

      {/* Canvas Stage */}
      <div className="flex-1 min-h-0 p-3 sm:p-5">
        <div
          ref={containerRef}
          className="relative w-full h-full min-h-[380px] rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden bg-[#FFFFFF] dark:bg-[#141312]"
        >
          <canvas ref={bgCanvasRef} className="absolute inset-0 pointer-events-none" />
          <canvas
            ref={drawCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className="relative z-10 cursor-crosshair block"
          />
        </div>
      </div>
    </div>
  );
};

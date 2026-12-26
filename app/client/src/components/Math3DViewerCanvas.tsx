import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Grid,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  Pause,
  RotateCcw,
  Sun,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Math3DPoint, Math3DSceneSpec } from '../types';
import { evaluateMathExpression, sanitizeMath3DScene } from '../utils/math3dEngine';
import { MarkdownRenderer } from './MarkdownRenderer';
import { playSoftTap } from '../utils/audio';

interface Math3DViewerCanvasProps {
  scene: Math3DSceneSpec;
  compact?: boolean;
  workspaceMode?: boolean;
  hideTheory?: boolean;
  extraToolbarAction?: React.ReactNode;
  onCaptureSnapshot?: (dataUrl: string, scene: Math3DSceneSpec) => void;
  onExpandStudio?: (scene: Math3DSceneSpec) => void;
}

interface LabelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PendingCanvasLabel {
  priority: number;
  anchorX: number;
  anchorY: number;
  preferDx: number;
  preferDy: number;
  text: string;
  font: string;
  accentColor?: string;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function rectsOverlap(a: LabelRect, b: LabelRect, pad = 3): boolean {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

function placeLabelBox(
  anchorX: number,
  anchorY: number,
  w: number,
  h: number,
  preferDx: number,
  preferDy: number,
  placedRects: LabelRect[],
  cssW: number,
  cssH: number
): { x: number; y: number } {
  const clampX = (x: number) => Math.max(8, Math.min(cssW - w - 8, x));
  const clampY = (y: number) => Math.max(8, Math.min(cssH - h - 8, y));

  const pLen = Math.hypot(preferDx, preferDy);
  const nx = pLen > 0.01 ? preferDx / pLen : 0.7;
  const ny = pLen > 0.01 ? preferDy / pLen : -0.7;

  const dirs: Array<[number, number]> = [
    [nx, ny],
    [0.85, -0.55],
    [-0.85, -0.55],
    [0, -1],
    [1, 0],
    [-1, 0],
    [0.7, 0.7],
    [-0.7, 0.7],
    [0, 1],
  ];
  const radii = [12, 22, 34, 48, 64];

  for (const rad of radii) {
    for (const [dx, dy] of dirs) {
      const cx = anchorX + dx * rad;
      const cy = anchorY + dy * rad;
      const candidate: LabelRect = {
        x: clampX(cx - (dx < -0.2 ? w : dx > 0.2 ? 0 : w / 2)),
        y: clampY(cy - (dy < -0.2 ? h : dy > 0.2 ? 0 : h / 2)),
        w,
        h,
      };
      if (!placedRects.some((existing) => rectsOverlap(candidate, existing))) {
        placedRects.push(candidate);
        return { x: candidate.x, y: candidate.y };
      }
    }
  }

  const fallback: LabelRect = {
    x: clampX(anchorX + nx * 16 - w / 2),
    y: clampY(anchorY + ny * 16 - h / 2),
    w,
    h,
  };
  placedRects.push(fallback);
  return { x: fallback.x, y: fallback.y };
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number;
  scale: number;
}

interface DrawItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  let r = 99;
  let g = 102;
  let b = 241;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16) || 99;
    g = parseInt(clean[1] + clean[1], 16) || 102;
    b = parseInt(clean[2] + clean[2], 16) || 241;
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16) || 99;
    g = parseInt(clean.slice(2, 4), 16) || 102;
    b = parseInt(clean.slice(4, 6), 16) || 241;
  }
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function getHeightHeatColor(tNorm: number, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, tNorm));
  // Smooth cool-indigo -> teal -> warm-amber gradient
  let r: number;
  let g: number;
  let b: number;
  if (clamped < 0.5) {
    const k = clamped * 2;
    r = Math.round(79 + (20 - 79) * k);
    g = Math.round(70 + (184 - 70) * k);
    b = Math.round(229 + (166 - 229) * k);
  } else {
    const k = (clamped - 0.5) * 2;
    r = Math.round(20 + (245 - 20) * k);
    g = Math.round(184 + (158 - 184) * k);
    b = Math.round(166 + (11 - 166) * k);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const Math3DViewerCanvas: React.FC<Math3DViewerCanvasProps> = ({
  scene: rawScene,
  compact = false,
  workspaceMode = false,
  hideTheory = false,
  extraToolbarAction,
  onCaptureSnapshot,
  onExpandStudio,
}) => {
  const scene = useMemo(() => sanitizeMath3DScene(rawScene), [rawScene]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenBtnRef = useRef<HTMLButtonElement | null>(null);

  const [yaw, setYaw] = useState(0.68);
  const [pitch, setPitch] = useState(0.42);
  const [zoom, setZoom] = useState(1);
  const [showAxes, setShowAxes] = useState(scene.showAxes !== false);
  const [showGrid, setShowGrid] = useState(scene.showGrid !== false);
  const [showLabels, setShowLabels] = useState(true);
  const [xray, setXray] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [stageTheme, setStageTheme] = useState<'auto' | 'dark' | 'light'>('auto');
  const [appIsDark, setAppIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sliderVal, setSliderVal] = useState<number>(
    scene.sliderParam ? scene.sliderParam.initial : 0
  );
  const [showTheory, setShowTheory] = useState(!compact);
  const [capturedToast, setCapturedToast] = useState(false);

  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    setShowAxes(scene.showAxes !== false);
    setShowGrid(scene.showGrid !== false);
    if (scene.sliderParam) {
      setSliderVal(scene.sliderParam.initial);
    }
  }, [scene]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const syncDark = () => {
      setAppIsDark(document.documentElement.classList.contains('dark'));
    };
    syncDark();
    const obs = new MutationObserver(syncDark);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-mood'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsFullscreen(false);
        window.requestAnimationFrame(() => fullscreenBtnRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isFullscreen]);

  useEffect(() => {
    if (!autoRotate) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragRef.current.active) {
        setYaw((y) => y + dt * 0.45);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [autoRotate]);

  const pointMap = useMemo(() => {
    const map = new Map<string, Math3DPoint>();
    for (const p of scene.points) {
      map.set(p.id, p);
    }
    return map;
  }, [scene.points]);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    const cssW = Math.max(260, Math.floor(rect.width));
    const cssH = isFullscreen
      ? Math.max(460, Math.floor((typeof window !== 'undefined' ? window.innerHeight : 760) - 165))
      : compact
      ? 280
      : workspaceMode
      ? 340
      : 370;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dark = stageTheme === 'dark' ? true : stageTheme === 'light' ? false : appIsDark;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Crisp architectural paper or deep midnight 3D stage gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    if (dark) {
      bgGrad.addColorStop(0, '#0F172A');
      bgGrad.addColorStop(1, '#111827');
    } else {
      bgGrad.addColorStop(0, '#FDFCF9');
      bgGrad.addColorStop(1, '#F5F2EB');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    const bounds = Math.max(2, scene.axisBounds || 4);
    const centerX = cssW / 2;
    const centerY = cssH / 2 + 12;
    const baseScale = Math.min(cssW, cssH) / (bounds * 2.55);
    const camDist = bounds * 3.8;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const project = (pt: [number, number, number]): ProjectedPoint => {
      const [x, y, z] = pt;
      const cx = -x * sinY + y * cosY;
      const depthBeforePitch = x * cosY + y * sinY;
      const cyWorld = z * cosP - depthBeforePitch * sinP;
      const depth = depthBeforePitch * cosP + z * sinP;
      const persp = camDist / Math.max(0.75, camDist - depth);
      return {
        sx: centerX + cx * baseScale * zoom * persp,
        sy: centerY - cyWorld * baseScale * zoom * persp,
        depth,
        scale: zoom * persp,
      };
    };

    const drawItems: DrawItem[] = [];
    const pendingLabels: PendingCanvasLabel[] = [];

    // 1. Optional Oxy grid at z = 0
    if (showGrid) {
      const step = bounds <= 5 ? 1 : 2;
      const gLimit = Math.floor(bounds);
      const gridColor = dark ? 'rgba(242,239,233,0.07)' : 'rgba(28,25,23,0.08)';
      drawItems.push({
        depth: -bounds * 4,
        draw: (c) => {
          c.save();
          c.strokeStyle = gridColor;
          c.lineWidth = 1;
          c.beginPath();
          for (let g = -gLimit; g <= gLimit; g += step) {
            const p1 = project([g, -gLimit, 0]);
            const p2 = project([g, gLimit, 0]);
            c.moveTo(p1.sx, p1.sy);
            c.lineTo(p2.sx, p2.sy);

            const q1 = project([-gLimit, g, 0]);
            const q2 = project([gLimit, g, 0]);
            c.moveTo(q1.sx, q1.sy);
            c.lineTo(q2.sx, q2.sy);
          }
          c.stroke();
          c.restore();
        },
      });
    }

    // 2. Coordinate Axes Oxyz
    if (showAxes) {
      const axisLen = bounds * 0.95;
      const origin = project([0, 0, 0]);
      const axes: Array<{ end: [number, number, number]; label: string; color: string }> = [
        { end: [axisLen, 0, 0], label: 'x', color: dark ? '#FB7185' : '#E11D48' },
        { end: [0, axisLen, 0], label: 'y', color: dark ? '#34D399' : '#059669' },
        { end: [0, 0, axisLen], label: 'z', color: dark ? '#818CF8' : '#4F46E5' },
      ];
      for (const ax of axes) {
        const negEnd = project([-ax.end[0] * 0.55, -ax.end[1] * 0.55, -ax.end[2] * 0.55]);
        const posEnd = project(ax.end);
        drawItems.push({
          depth: (origin.depth + posEnd.depth) / 2 - 0.15,
          draw: (c) => {
            c.save();
            c.strokeStyle = ax.color;
            c.fillStyle = ax.color;
            c.lineWidth = 1.6;
            c.setLineDash([4, 4]);
            c.globalAlpha = 0.45;
            c.beginPath();
            c.moveTo(negEnd.sx, negEnd.sy);
            c.lineTo(origin.sx, origin.sy);
            c.stroke();

            c.setLineDash([]);
            c.globalAlpha = 0.92;
            c.beginPath();
            c.moveTo(origin.sx, origin.sy);
            c.lineTo(posEnd.sx, posEnd.sy);
            c.stroke();

            // Arrowhead
            const angle = Math.atan2(posEnd.sy - origin.sy, posEnd.sx - origin.sx);
            c.beginPath();
            c.moveTo(posEnd.sx, posEnd.sy);
            c.lineTo(
              posEnd.sx - 8 * Math.cos(angle - 0.35),
              posEnd.sy - 8 * Math.sin(angle - 0.35)
            );
            c.lineTo(
              posEnd.sx - 8 * Math.cos(angle + 0.35),
              posEnd.sy - 8 * Math.sin(angle + 0.35)
            );
            c.closePath();
            c.fill();

            if (showLabels) {
              c.font = '600 12px "Be Vietnam Pro", system-ui, sans-serif';
              c.fillText(ax.label, posEnd.sx + 6, posEnd.sy - 4);
            }
            c.restore();
          },
        });
      }
    }

    const crossSectionEdgeZones: LabelRect[] = [];
    // 3. Polyhedron & Cross-section faces
    for (const face of scene.faces) {
      const pts: [number, number, number][] = [];
      for (const pid of face.pointIds) {
        const pt = pointMap.get(pid);
        if (pt) pts.push(pt.coords);
      }
      if (pts.length < 3) continue;
      const proj = pts.map(project);
      if (face.isCrossSection) {
        for (let idx = 0; idx < proj.length; idx++) {
          const pCur = proj[idx];
          const pNxt = proj[(idx + 1) % proj.length];
          crossSectionEdgeZones.push({
            x: (pCur.sx + pNxt.sx) / 2 - 7,
            y: (pCur.sy + pNxt.sy) / 2 - 7,
            w: 14,
            h: 14,
          });
        }
      }
      const avgDepth = proj.reduce((sum, p) => sum + p.depth, 0) / proj.length;
      const fillColor = face.color || (face.isCrossSection ? '#10B981' : '#6366F1');
      const alpha = xray
        ? face.isCrossSection
          ? 0.22
          : 0.05
        : face.opacity ?? (face.isCrossSection ? 0.36 : 0.14);

      drawItems.push({
        depth: avgDepth - (face.isCrossSection ? 0.01 : 0.04),
        draw: (c) => {
          c.save();
          c.beginPath();
          c.moveTo(proj[0].sx, proj[0].sy);
          for (let i = 1; i < proj.length; i++) {
            c.lineTo(proj[i].sx, proj[i].sy);
          }
          c.closePath();
          c.fillStyle = hexToRgba(fillColor, alpha);
          c.fill();
          if (face.isCrossSection) {
            c.strokeStyle = hexToRgba(fillColor, 0.85);
            c.lineWidth = 1.6;
            c.stroke();
          }
          c.restore();
        },
      });
    }

    // 4. Translucent Planes
    const renderPlanePatch = (
      normal: [number, number, number],
      d: number,
      size: number,
      color: string,
      opacity: number,
      label?: string
    ) => {
      const nLen = Math.hypot(normal[0], normal[1], normal[2]);
      if (nLen < 1e-6) return;
      const nx = normal[0] / nLen;
      const ny = normal[1] / nLen;
      const nz = normal[2] / nLen;
      const dist = -d / nLen;
      const p0: [number, number, number] = [nx * dist, ny * dist, nz * dist];
      const ref: [number, number, number] = Math.abs(nz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      // u = normalize(ref x n)
      let ux = ref[1] * nz - ref[2] * ny;
      let uy = ref[2] * nx - ref[0] * nz;
      let uz = ref[0] * ny - ref[1] * nx;
      const uLen = Math.hypot(ux, uy, uz) || 1;
      ux /= uLen;
      uy /= uLen;
      uz /= uLen;
      // v = n x u
      const vx = ny * uz - nz * uy;
      const vy = nz * ux - nx * uz;
      const vz = nx * uy - ny * ux;

      const half = size * 0.75;
      const corners: [number, number, number][] = [
        [p0[0] - ux * half - vx * half, p0[1] - uy * half - vy * half, p0[2] - uz * half - vz * half],
        [p0[0] + ux * half - vx * half, p0[1] + uy * half - vy * half, p0[2] + uz * half - vz * half],
        [p0[0] + ux * half + vx * half, p0[1] + uy * half + vy * half, p0[2] + uz * half + vz * half],
        [p0[0] - ux * half + vx * half, p0[1] - uy * half + vy * half, p0[2] - uz * half + vz * half],
      ];
      const proj = corners.map(project);
      const avgDepth = proj.reduce((s, p) => s + p.depth, 0) / 4;
      drawItems.push({
        depth: avgDepth - 0.03,
        draw: (c) => {
          c.save();
          c.beginPath();
          c.moveTo(proj[0].sx, proj[0].sy);
          for (let i = 1; i < 4; i++) c.lineTo(proj[i].sx, proj[i].sy);
          c.closePath();
          c.fillStyle = hexToRgba(color, xray ? 0.08 : opacity);
          c.fill();
          c.strokeStyle = hexToRgba(color, 0.75);
          c.lineWidth = 1.4;
          c.stroke();
          if (showLabels && label) {
            const lx = (proj[0].sx + proj[1].sx) / 2;
            const ly = Math.min(proj[0].sy, proj[1].sy) - 6;
            pendingLabels.push({
              priority: 2,
              anchorX: lx,
              anchorY: ly,
              preferDx: 0.4,
              preferDy: -0.9,
              text: label,
              font: '600 11px "Be Vietnam Pro", system-ui, sans-serif',
              accentColor: color,
            });
          }
          c.restore();
        },
      });
    };

    if (scene.planes) {
      for (const pl of scene.planes) {
        renderPlanePatch(
          pl.normal,
          pl.d,
          pl.size || bounds * 0.95,
          pl.color || '#14B8A6',
          pl.opacity ?? 0.22,
          pl.label
        );
      }
    }

    // Live interactive horizontal slice z = sliderVal when sliderParam is active
    if (scene.sliderParam) {
      renderPlanePatch(
        [0, 0, 1],
        -sliderVal,
        bounds * 0.92,
        '#10B981',
        0.24,
        `z = ${sliderVal.toFixed(1)}`
      );
    }

    // 5. Analytic 3D Surface z = f(x, y, t)
    if (scene.surface) {
      const sf = scene.surface;
      const [xMin, xMax] = sf.xRange || [-3, 3];
      const [yMin, yMax] = sf.yRange || [-3, 3];
      const steps = Math.max(8, Math.min(28, sf.resolution || 20));
      const dx = (xMax - xMin) / steps;
      const dy = (yMax - yMin) / steps;

      const grid: Array<Array<{ pt: [number, number, number]; proj: ProjectedPoint } | null>> = [];
      let zMinObs = Infinity;
      let zMaxObs = -Infinity;

      for (let ix = 0; ix <= steps; ix++) {
        const row: Array<{ pt: [number, number, number]; proj: ProjectedPoint } | null> = [];
        const xVal = xMin + ix * dx;
        for (let iy = 0; iy <= steps; iy++) {
          const yVal = yMin + iy * dy;
          const zVal = evaluateMathExpression(sf.expression, {
            x: xVal,
            y: yVal,
            t: scene.sliderParam ? sliderVal : 0,
          });
          if (zVal === null || Math.abs(zVal) > bounds * 2.5) {
            row.push(null);
          } else {
            zMinObs = Math.min(zMinObs, zVal);
            zMaxObs = Math.max(zMaxObs, zVal);
            const pt: [number, number, number] = [xVal, yVal, zVal];
            row.push({ pt, proj: project(pt) });
          }
        }
        grid.push(row);
      }

      const zSpan = Math.max(0.5, zMaxObs - zMinObs);
      for (let ix = 0; ix < steps; ix++) {
        for (let iy = 0; iy < steps; iy++) {
          const c00 = grid[ix][iy];
          const c10 = grid[ix + 1][iy];
          const c11 = grid[ix + 1][iy + 1];
          const c01 = grid[ix][iy + 1];
          if (!c00 || !c10 || !c11 || !c01) continue;

          const avgDepth =
            (c00.proj.depth + c10.proj.depth + c11.proj.depth + c01.proj.depth) / 4;
          const avgZ = (c00.pt[2] + c10.pt[2] + c11.pt[2] + c01.pt[2]) / 4;
          const zNorm = (avgZ - zMinObs) / zSpan;
          const quadFill = getHeightHeatColor(zNorm, xray ? 0.14 : 0.42);
          const wireStroke = dark ? 'rgba(242,239,233,0.22)' : 'rgba(28,25,23,0.18)';

          drawItems.push({
            depth: avgDepth,
            draw: (c) => {
              c.save();
              c.beginPath();
              c.moveTo(c00.proj.sx, c00.proj.sy);
              c.lineTo(c10.proj.sx, c10.proj.sy);
              c.lineTo(c11.proj.sx, c11.proj.sy);
              c.lineTo(c01.proj.sx, c01.proj.sy);
              c.closePath();
              c.fillStyle = quadFill;
              c.fill();
              if (sf.wireframe !== false) {
                c.strokeStyle = wireStroke;
                c.lineWidth = 0.7;
                c.stroke();
              }
              c.restore();
            },
          });
        }
      }
    }

    // 6. 3D Spheres with great-circle wireframe rings
    if (scene.spheres) {
      for (const sp of scene.spheres) {
        const cProj = project(sp.center);
        const rPx = sp.radius * baseScale * cProj.scale;
        const baseColor = sp.color || '#6366F1';
        drawItems.push({
          depth: cProj.depth - 0.05,
          draw: (c) => {
            c.save();
            const grad = c.createRadialGradient(
              cProj.sx - rPx * 0.28,
              cProj.sy - rPx * 0.28,
              rPx * 0.1,
              cProj.sx,
              cProj.sy,
              rPx
            );
            grad.addColorStop(0, hexToRgba('#FFFFFF', xray ? 0.12 : 0.35));
            grad.addColorStop(0.55, hexToRgba(baseColor, xray ? 0.06 : 0.18));
            grad.addColorStop(1, hexToRgba(baseColor, xray ? 0.14 : 0.32));
            c.fillStyle = grad;
            c.beginPath();
            c.arc(cProj.sx, cProj.sy, rPx, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = hexToRgba(baseColor, 0.8);
            c.lineWidth = 1.5;
            c.stroke();

            // 2 orthogonal great-circle wireframe loops for depth
            const drawCircleLoop = (mode: 'xy' | 'xz') => {
              c.beginPath();
              const segs = 36;
              for (let s = 0; s <= segs; s++) {
                const a = (s / segs) * Math.PI * 2;
                const pt: [number, number, number] =
                  mode === 'xy'
                    ? [
                        sp.center[0] + sp.radius * Math.cos(a),
                        sp.center[1] + sp.radius * Math.sin(a),
                        sp.center[2],
                      ]
                    : [
                        sp.center[0] + sp.radius * Math.cos(a),
                        sp.center[1],
                        sp.center[2] + sp.radius * Math.sin(a),
                      ];
                const pr = project(pt);
                if (s === 0) c.moveTo(pr.sx, pr.sy);
                else c.lineTo(pr.sx, pr.sy);
              }
              c.strokeStyle = hexToRgba(baseColor, 0.38);
              c.lineWidth = 1;
              c.setLineDash([4, 4]);
              c.stroke();
            };
            drawCircleLoop('xy');
            drawCircleLoop('xz');
            c.restore();
          },
        });
      }
    }

    // 7. Segments (solid & dashed)
    for (const seg of scene.segments) {
      const pA = pointMap.get(seg.from);
      const pB = pointMap.get(seg.to);
      if (!pA || !pB) continue;
      const prA = project(pA.coords);
      const prB = project(pB.coords);
      const avgDepth = (prA.depth + prB.depth) / 2;
      const strokeColor =
        seg.color || (dark ? '#F2EFE9' : '#1C1917');
      drawItems.push({
        depth: avgDepth + 0.02,
        draw: (c) => {
          c.save();
          c.strokeStyle = strokeColor;
          c.lineWidth = seg.thickness || (seg.dashed ? 1.5 : 2.1);
          c.lineCap = 'round';
          if (seg.dashed) {
            c.setLineDash([6, 5]);
            c.globalAlpha = 0.72;
          } else {
            c.globalAlpha = 0.95;
          }
          c.beginPath();
          c.moveTo(prA.sx, prA.sy);
          c.lineTo(prB.sx, prB.sy);
          c.stroke();

          if (showLabels && seg.label) {
            pendingLabels.push({
              priority: 3,
              anchorX: (prA.sx + prB.sx) / 2,
              anchorY: (prA.sy + prB.sy) / 2,
              preferDx: -1,
              preferDy: -0.25,
              text: seg.label,
              font: '600 11px "Be Vietnam Pro", system-ui, sans-serif',
              accentColor: seg.color,
            });
          }
          c.restore();
        },
      });
    }

    // 8. 3D Vectors with Arrowheads
    if (scene.vectors) {
      for (const vec of scene.vectors) {
        const prA = project(vec.from);
        const prB = project(vec.to);
        const vColor = vec.color || '#E11D48';
        drawItems.push({
          depth: (prA.depth + prB.depth) / 2 + 0.04,
          draw: (c) => {
            c.save();
            c.strokeStyle = vColor;
            c.fillStyle = vColor;
            c.lineWidth = 2.6;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(prA.sx, prA.sy);
            c.lineTo(prB.sx, prB.sy);
            c.stroke();

            const angle = Math.atan2(prB.sy - prA.sy, prB.sx - prA.sx);
            c.beginPath();
            c.moveTo(prB.sx, prB.sy);
            c.lineTo(
              prB.sx - 10 * Math.cos(angle - 0.36),
              prB.sy - 10 * Math.sin(angle - 0.36)
            );
            c.lineTo(
              prB.sx - 10 * Math.cos(angle + 0.36),
              prB.sy - 10 * Math.sin(angle + 0.36)
            );
            c.closePath();
            c.fill();

            if (showLabels && vec.label) {
              pendingLabels.push({
                priority: 1,
                anchorX: prB.sx,
                anchorY: prB.sy,
                preferDx: prB.sx - prA.sx,
                preferDy: prB.sy - prA.sy,
                text: vec.label,
                font: '700 12px "Be Vietnam Pro", system-ui, sans-serif',
                accentColor: vColor,
              });
            }
            c.restore();
          },
        });
      }
    }

    // Sort Painter's algorithm (far -> near)
    drawItems.sort((a, b) => a.depth - b.depth);
    for (const item of drawItems) {
      item.draw(ctx);
    }

    // 9. Vertex points & collision-free high-contrast pill labels on top
    const projectedPts = scene.points
      .map((pt) => ({ pt, pr: project(pt.coords) }))
      .sort((a, b) => a.pr.depth - b.pr.depth);

    const centroidX =
      projectedPts.length > 0
        ? projectedPts.reduce((sum, item) => sum + item.pr.sx, 0) / projectedPts.length
        : cssW / 2;
    const centroidY =
      projectedPts.length > 0
        ? projectedPts.reduce((sum, item) => sum + item.pr.sy, 0) / projectedPts.length
        : cssH / 2;

    const placedRects: LabelRect[] = [
      // Bottom corner HUD hint zone
      { x: 8, y: cssH - 26, w: 260, h: 22 },
      // Exclude vertex dot centers & cross-section edge midpoints so labels never sit over dots or MNPQ borders
      ...projectedPts.map(({ pr }) => ({ x: pr.sx - 6, y: pr.sy - 6, w: 12, h: 12 })),
      ...crossSectionEdgeZones,
    ];
    if (workspaceMode) {
      placedRects.push({ x: 8, y: 8, w: Math.min(cssW - 16, 340), h: 42 });
    }

    for (const { pt, pr } of projectedPts) {
      const dotColor = pt.color || (dark ? '#F59E0B' : '#B45309');
      ctx.save();
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = dark ? '#141312' : '#FFFFFF';
      ctx.stroke();
      ctx.restore();

      if (showLabels && pt.label) {
        pendingLabels.push({
          priority: 0,
          anchorX: pr.sx,
          anchorY: pr.sy,
          preferDx: pr.sx - centroidX,
          preferDy: pr.sy - centroidY,
          text: pt.label,
          font: '700 12px "Be Vietnam Pro", system-ui, sans-serif',
          accentColor: pt.color,
        });
      }
    }

    if (showLabels && pendingLabels.length > 0) {
      pendingLabels.sort((a, b) => a.priority - b.priority);
      for (const lbl of pendingLabels) {
        ctx.save();
        ctx.font = lbl.font;
        const tw = ctx.measureText(lbl.text).width;
        const boxW = Math.ceil(tw + 12);
        const boxH = 20;
        const pos = placeLabelBox(
          lbl.anchorX,
          lbl.anchorY,
          boxW,
          boxH,
          lbl.preferDx,
          lbl.preferDy,
          placedRects,
          cssW,
          cssH
        );

        const boxCenterX = pos.x + boxW / 2;
        const boxCenterY = pos.y + boxH / 2;
        if (Math.hypot(boxCenterX - lbl.anchorX, boxCenterY - lbl.anchorY) > 18) {
          ctx.beginPath();
          ctx.setLineDash([2, 2]);
          ctx.strokeStyle = dark ? 'rgba(248,250,252,0.34)' : 'rgba(28,25,23,0.28)';
          ctx.lineWidth = 1;
          ctx.moveTo(lbl.anchorX, lbl.anchorY);
          ctx.lineTo(boxCenterX, boxCenterY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        drawRoundedRectPath(ctx, pos.x, pos.y, boxW, boxH, 6);
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = lbl.accentColor
          ? hexToRgba(lbl.accentColor, dark ? 0.55 : 0.42)
          : dark
          ? 'rgba(248, 250, 252, 0.18)'
          : 'rgba(28, 25, 23, 0.16)';
        ctx.stroke();

        ctx.fillStyle = dark ? '#F8FAFC' : '#111827';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl.text, pos.x + 6, pos.y + boxH / 2 + 0.5);
        ctx.restore();
      }
    }

    // Corner HUD hint
    ctx.save();
    ctx.fillStyle = dark ? 'rgba(242,239,233,0.52)' : 'rgba(28,25,23,0.52)';
    ctx.font = '500 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('Kéo chuột để xoay 360° · Cuộn để thu phóng', 12, cssH - 10);
    ctx.restore();

    ctx.restore();
  }, [
    appIsDark,
    compact,
    isFullscreen,
    pitch,
    pointMap,
    scene,
    showAxes,
    showGrid,
    showLabels,
    sliderVal,
    stageTheme,
    workspaceMode,
    xray,
    yaw,
    zoom,
  ]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  useEffect(() => {
    const onResize = () => renderCanvas();
    window.addEventListener('resize', onResize);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      observer = new ResizeObserver(() => renderCanvas());
      observer.observe(containerRef.current);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [renderCanvas]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    setYaw((prev) => prev + dx * 0.01);
    setPitch((prev) => Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, prev + dy * 0.01)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.max(0.45, Math.min(2.6, Number((z * factor).toFixed(2)))));
  };

  const handleCapturePng = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    try {
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  };

  const handleDownload = () => {
    const url = handleCapturePng();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `scholaros-3d-${scene.id.slice(0, 24)}.png`;
    a.click();
  };

  const setViewPreset = (preset: '3d' | 'oxy' | 'oxz' | 'oyz') => {
    playSoftTap();
    setAutoRotate(false);
    if (preset === '3d') {
      setYaw(0.68);
      setPitch(0.42);
      setZoom(1);
    } else if (preset === 'oxy') {
      setYaw(0);
      setPitch(Math.PI / 2 - 0.02);
    } else if (preset === 'oxz') {
      setYaw(-Math.PI / 2);
      setPitch(0);
    } else {
      setYaw(0);
      setPitch(0);
    }
  };

  const resolvedStageDark =
    stageTheme === 'dark' ? true : stageTheme === 'light' ? false : appIsDark;

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const step = 0.1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setAutoRotate(false);
      setYaw((y) => y - step);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setAutoRotate(false);
      setYaw((y) => y + step);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAutoRotate(false);
      setPitch((p) => Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, p + step)));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAutoRotate(false);
      setPitch((p) => Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, p - step)));
    }
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[90] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col overflow-hidden shadow-2xl'
          : 'rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden shadow-[0_2px_10px_rgba(28,25,23,0.04)]'
      }
    >
      {/* Header bar */}
      <div className="px-3.5 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800/60">
              🧊 3D Tương tác
            </span>
            <h4 className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
              {scene.title}
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {workspaceMode && (
            <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#22201D] text-[#57534E] dark:text-[#C7C2BA]">
              {scene.points.length} đỉnh · {scene.segments.length} đoạn · {scene.faces.length} mặt
            </span>
          )}
          {!workspaceMode && (
            <>
              {(['3d', 'oxy', 'oxz', 'oyz'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setViewPreset(view)}
                  className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#22201D] text-[10px] font-semibold text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] uppercase cursor-pointer"
                  title={`Góc nhìn ${view.toUpperCase()}`}
                >
                  {view === '3d' ? '3D chuẩn' : view}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#22201D] text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] cursor-pointer"
                title="Phóng to"
                aria-label="Phóng to"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#22201D] text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] cursor-pointer"
                title="Thu nhỏ"
                aria-label="Thu nhỏ"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewPreset('3d')}
                className="p-1.5 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#22201D] text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] cursor-pointer"
                title="Đặt lại góc nhìn 3D"
                aria-label="Đặt lại góc nhìn 3D"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Dedicated Non-Overlapping Workspace Viewport Controls Bar */}
      {workspaceMode && (
        <div className="px-3 py-1.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141824] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 flex-wrap">
            {(['3d', 'oxy', 'oxz', 'oyz'] as const).map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => setViewPreset(view)}
                className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D3648] bg-[#FAF9F6] dark:bg-[#1C2436] hover:border-indigo-400 text-[10px] font-semibold text-[#1C1917] dark:text-[#F1F5F9] uppercase cursor-pointer"
                title={`Góc nhìn ${view.toUpperCase()}`}
              >
                {view === '3d' ? '3D chuẩn' : view}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
              className="p-1 rounded-md border border-[#E6E2DA] dark:border-[#2D3648] bg-[#FAF9F6] dark:bg-[#1C2436] text-[#57534E] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
              title="Thu nhỏ"
              aria-label="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-[#57534E] dark:text-[#CBD5E1] px-1">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.15).toFixed(2))))}
              className="p-1 rounded-md border border-[#E6E2DA] dark:border-[#2D3648] bg-[#FAF9F6] dark:bg-[#1C2436] text-[#57534E] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
              title="Phóng to"
              aria-label="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewPreset('3d')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D3648] bg-[#FAF9F6] dark:bg-[#1C2436] text-[10.5px] font-medium text-[#57534E] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
              title="Đặt lại góc nhìn 3D"
              aria-label="Đặt lại góc nhìn 3D"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              ref={fullscreenBtnRef}
              type="button"
              onClick={() => {
                playSoftTap();
                setIsFullscreen((v) => !v);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D3648] bg-[#FAF9F6] dark:bg-[#1C2436] text-[10.5px] font-semibold text-[#1C1917] dark:text-[#F1F5F9] hover:border-indigo-400 cursor-pointer"
              title={isFullscreen ? 'Thu nhỏ khung 3D (Esc)' : 'Phóng toàn màn hình 3D'}
              aria-label={isFullscreen ? 'Thoát toàn màn hình 3D' : 'Phóng toàn màn hình 3D'}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span>Thoát (Esc)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3 h-3" />
                  <span>Toàn màn hình</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Canvas stage */}
      <div ref={containerRef} className="relative w-full select-none flex-1 min-h-0">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          onKeyDown={handleCanvasKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className="block w-full cursor-grab active:cursor-grabbing touch-none focus:outline-none"
        />
        {capturedToast && (
          <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold shadow-md">
            Đã chụp góc 3D gắn vào ô Hỏi Em ✨
          </div>
        )}
      </div>

      {/* Optional parametric slice slider */}
      {scene.sliderParam && (
        <div className="px-3.5 py-2 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center gap-3">
          <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 whitespace-nowrap">
            {scene.sliderParam.label}:{' '}
            <span className="font-mono">
              {sliderVal.toFixed(1)}
              {scene.sliderParam.unit || ''}
            </span>
          </span>
          <input
            type="range"
            min={scene.sliderParam.min}
            max={scene.sliderParam.max}
            step={scene.sliderParam.step}
            value={sliderVal}
            onChange={(e) => setSliderVal(Number(e.target.value))}
            className="flex-1 accent-emerald-600 cursor-pointer"
          />
        </div>
      )}

      {/* Control toggles & Actions */}
      <div className="px-3.5 py-2 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#161513]/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAxes((v) => !v)}
            className={`px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
              showAxes
                ? 'border-indigo-400/70 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            Trục Oxyz
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
              showGrid
                ? 'border-[#1C1917]/30 dark:border-[#F2EFE9]/30 bg-[#F2EFE9] dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>Lưới</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
              showLabels
                ? 'border-[#1C1917]/30 dark:border-[#F2EFE9]/30 bg-[#F2EFE9] dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            <Tag className="w-3 h-3" />
            <span>Nhãn</span>
          </button>
          <button
            type="button"
            onClick={() => setXray((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
              xray
                ? 'border-amber-400/80 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
            title="Làm mờ mặt phẳng để nhìn xuyên cạnh khuất bên trong"
          >
            <Eye className="w-3 h-3" />
            <span>Xuyên thấu</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
              autoRotate
                ? 'border-emerald-400/80 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>Xoay</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setStageTheme(resolvedStageDark ? 'light' : 'dark');
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
              resolvedStageDark
                ? 'border-slate-500/70 bg-slate-900 text-slate-100'
                : 'border-[#E6E2DA] bg-[#FAF9F6] text-[#1C1917]'
            }`}
            title="Đổi nền sân khấu 3D (Nền đêm sâu <-> Giấy sáng) độc lập với giao diện web"
          >
            {resolvedStageDark ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            <span>{resolvedStageDark ? 'Nền đêm' : 'Nền sáng'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {extraToolbarAction}
          {onCaptureSnapshot && (
            <button
              ref={fullscreenBtnRef}
              type="button"
              onClick={() => {
                playSoftTap();
                const png = handleCapturePng();
                if (png) {
                  onCaptureSnapshot(png, scene);
                  setCapturedToast(true);
                  window.setTimeout(() => setCapturedToast(false), 2000);
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-600 text-white hover:bg-amber-700 text-[11px] font-semibold cursor-pointer"
              title="Chụp góc nhìn 3D hiện tại gắn vào ô chờ Hỏi Em"
            >
              <Camera className="w-3 h-3" />
              <span>Chụp góc 3D hỏi Em</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Tải PNG</span>
          </button>
          {onExpandStudio && (
            <button
              type="button"
              onClick={() => onExpandStudio(scene)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Mở Xưởng 3D</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Explanation & KaTeX key formulas */}
      {!hideTheory && (scene.summary || (scene.keyFormulas && scene.keyFormulas.length > 0)) && (
        <div className="border-t border-[#E6E2DA] dark:border-[#2D2B28]">
          <button
            type="button"
            onClick={() => setShowTheory((v) => !v)}
            className="w-full px-3.5 py-2 flex items-center justify-between text-[11px] font-semibold text-[#57534E] dark:text-[#C7C2BA] hover:bg-[#FAF9F6] dark:hover:bg-[#161513] cursor-pointer"
          >
            <span>Giải thích hình học & Công thức trọng tâm</span>
            {showTheory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {showTheory && (
            <div className="px-3.5 pb-3 space-y-2 text-xs text-[#292524] dark:text-[#E5E0D8]">
              {scene.summary && <MarkdownRenderer content={scene.summary} compact />}
              {scene.keyFormulas && scene.keyFormulas.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] space-y-1">
                  {scene.keyFormulas.map((formula, idx) => (
                    <MarkdownRenderer key={idx} content={formula} compact />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

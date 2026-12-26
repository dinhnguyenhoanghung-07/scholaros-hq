import { Math3DSceneSpec } from '../types';
import { sanitizeMath3DScene } from './math3dEngine';

export const MATH3D_SAVED_STORAGE_KEY = 'scholaros_math3d_saved_v1';
const MAX_SAVED_SCENES = 24;

export interface SavedMath3DScene {
  id: string;
  title: string;
  savedAt: string;
  scene: Math3DSceneSpec;
}

export interface SegmentMetric {
  id: string;
  label: string;
  fromLabel: string;
  toLabel: string;
  lengthExact: string;
  lengthDecimal: string;
  midpoint: string;
  dashed?: boolean;
}

function formatCoord(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(2)).toString();
}

export function computeSegmentMetrics(rawScene: Math3DSceneSpec): SegmentMetric[] {
  const scene = sanitizeMath3DScene(rawScene);
  const ptMap = new Map(scene.points.map((p) => [p.id, p]));
  const metrics: SegmentMetric[] = [];

  for (const seg of scene.segments) {
    const a = ptMap.get(seg.from);
    const b = ptMap.get(seg.to);
    if (!a || !b) continue;

    const dx = b.coords[0] - a.coords[0];
    const dy = b.coords[1] - a.coords[1];
    const dz = b.coords[2] - a.coords[2];
    const distSq = dx * dx + dy * dy + dz * dz;
    const dist = Math.sqrt(distSq);

    const isIntSq = Math.abs(distSq - Math.round(distSq)) < 1e-6;
    const roundedSq = Math.round(distSq);
    const isPerfectSquare = isIntSq && Math.abs(Math.sqrt(roundedSq) - Math.round(Math.sqrt(roundedSq))) < 1e-6;

    let lengthExact = Number(dist.toFixed(2)).toString();
    if (isPerfectSquare) {
      lengthExact = String(Math.round(Math.sqrt(roundedSq)));
    } else if (isIntSq) {
      lengthExact = `√${roundedSq}`;
    }

    const mx = formatCoord((a.coords[0] + b.coords[0]) / 2);
    const my = formatCoord((a.coords[1] + b.coords[1]) / 2);
    const mz = formatCoord((a.coords[2] + b.coords[2]) / 2);

    metrics.push({
      id: `${seg.from}-${seg.to}`,
      label: seg.label ? `${a.label}${b.label} (${seg.label})` : `${a.label}${b.label}`,
      fromLabel: a.label,
      toLabel: b.label,
      lengthExact,
      lengthDecimal: dist.toFixed(2),
      midpoint: `(${mx}; ${my}; ${mz})`,
      dashed: seg.dashed,
    });
  }

  return metrics;
}

export function buildMath3DNoteMarkdown(rawScene: Math3DSceneSpec): string {
  const scene = sanitizeMath3DScene(rawScene);
  const lines: string[] = [];
  lines.push(`# ${scene.title}`);
  if (scene.prompt) {
    lines.push('', `> **Đề bài / Mô tả:** ${scene.prompt}`);
  }
  if (scene.summary) {
    lines.push('', '## Nhận xét hình học', scene.summary);
  }
  if (scene.keyFormulas && scene.keyFormulas.length > 0) {
    lines.push('', '## Công thức trọng tâm');
    for (const f of scene.keyFormulas) {
      lines.push(`- ${f}`);
    }
  }
  if (scene.points.length > 0) {
    lines.push('', '## Tọa độ các đỉnh Oxyz', '| Điểm | Tọa độ (x; y; z) |', '| --- | --- |');
    for (const p of scene.points) {
      lines.push(
        `| **${p.label}** | $(${formatCoord(p.coords[0])};\\; ${formatCoord(p.coords[1])};\\; ${formatCoord(p.coords[2])})$ |`
      );
    }
  }
  const segMetrics = computeSegmentMetrics(scene);
  if (segMetrics.length > 0) {
    lines.push('', '## Độ dài đoạn thẳng & Trung điểm', '| Đoạn | Độ dài | Trung điểm |', '| --- | --- | --- |');
    for (const sm of segMetrics.slice(0, 16)) {
      lines.push(`| ${sm.label} | ${sm.lengthExact} (≈ ${sm.lengthDecimal}) | ${sm.midpoint} |`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

export function loadSavedMath3DScenes(): SavedMath3DScene[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MATH3D_SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedMath3DScene =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              item.scene &&
              typeof item.scene === 'object'
          )
      )
      .map((item) => ({
        ...item,
        scene: sanitizeMath3DScene(item.scene, item.title),
      }));
  } catch {
    return [];
  }
}

export function saveMath3DScene(scene: Math3DSceneSpec): SavedMath3DScene[] {
  const sanitized = sanitizeMath3DScene(scene);
  const current = loadSavedMath3DScenes();
  const entry: SavedMath3DScene = {
    id: sanitized.id,
    title: sanitized.title,
    savedAt: new Date().toISOString(),
    scene: sanitized,
  };
  const deduped = [entry, ...current.filter((item) => item.id !== entry.id)].slice(
    0,
    MAX_SAVED_SCENES
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MATH3D_SAVED_STORAGE_KEY, JSON.stringify(deduped));
    } catch {
      // ignore storage errors
    }
  }
  return deduped;
}

export function deleteSavedMath3DScene(id: string): SavedMath3DScene[] {
  const next = loadSavedMath3DScenes().filter((item) => item.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MATH3D_SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

import { domToCanvas } from 'modern-screenshot';
import { RegionCapturePayload } from '../types';
import { createId } from './helpers';

const TAB_LABEL_MAP: Record<string, string> = {
  today: 'Trang chủ Hôm nay',
  tutor: 'Hỏi Em',
  subjects: 'Giáo trình',
  skills: 'Phát triển kỹ năng',
  research: 'Nghiên cứu sâu',
  voice: 'Luyện nói & Vấn đáp',
  notes: 'Sổ tay Tri thức',
  library: 'Thư viện',
  google: 'Google & Notebook',
  flashcards: 'Thẻ nhớ SM-2',
  quiz: 'Quiz',
  focus: 'Focus Studio',
  planner: 'Kế hoạch',
  studio3d: 'Không gian 3D',
  capture: 'Không gian Khoanh vùng',
  guide: 'Hướng dẫn sử dụng',
};

function rectsIntersect(a: DOMRect, b: DOMRect): boolean {
  return !(b.right < a.left || b.left > a.right || b.bottom < a.top || b.top > a.bottom);
}

function intersectionArea(a: DOMRect, b: DOMRect): number {
  const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return w * h;
}

function isIgnoredElement(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (curr.getAttribute('data-region-capture-ignore') === 'true') {
      return true;
    }
    curr = curr.parentElement;
  }
  return false;
}

/**
 * Walks visible DOM nodes inside `rect`, extracting KaTeX `<annotation encoding="application/x-tex">`
 * cleanly (skipping `.katex-html` visual spans to avoid duplication) and plain text ranges.
 */
export function extractTextAndMathInRect(rect: DOMRect): string {
  if (typeof document === 'undefined' || rect.width < 4 || rect.height < 4) return '';

  const chunks: string[] = [];
  const seenLatex = new Set<Element>();

  // 1. Capture KaTeX annotations intersecting rect first
  const katexNodes = Array.from(document.querySelectorAll('.katex'));
  for (const kn of katexNodes) {
    if (isIgnoredElement(kn)) continue;
    const kr = kn.getBoundingClientRect();
    if (kr.width === 0 || kr.height === 0 || !rectsIntersect(rect, kr)) continue;
    const ann = kn.querySelector('annotation[encoding="application/x-tex"]');
    if (ann && ann.textContent) {
      seenLatex.add(kn);
      const tex = ann.textContent.trim();
      if (tex) {
        chunks.push(kn.closest('.katex-display') ? `$$${tex}$$` : `$${tex}$`);
      }
    }
  }

  // 2. Walk text nodes not inside ignored overlays or already-captured `.katex` elements
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent || isIgnoredElement(parent)) return NodeFilter.FILTER_REJECT;
      const katexAncestor = parent.closest('.katex');
      if (katexAncestor && seenLatex.has(katexAncestor)) return NodeFilter.FILTER_REJECT;
      if (parent.closest('.katex-mathml')) return NodeFilter.FILTER_REJECT;
      const style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let node: Node | null;
  while ((node = walker.nextNode())) {
    try {
      const range = document.createRange();
      range.selectNodeContents(node);
      const clientRects = range.getClientRects();
      let touches = false;
      for (let i = 0; i < clientRects.length; i++) {
        if (rectsIntersect(rect, clientRects[i])) {
          touches = true;
          break;
        }
      }
      if (touches && node.nodeValue) {
        const clean = node.nodeValue.replace(/\s+/g, ' ').trim();
        if (clean) chunks.push(clean);
      }
    } catch {
      // Ignore range errors
    }
    if (chunks.join(' ').length > 2600) break;
  }

  // Deduplicate consecutive identical strings and clamp length
  const deduped: string[] = [];
  for (const ch of chunks) {
    if (deduped[deduped.length - 1] !== ch) {
      deduped.push(ch);
    }
  }
  return deduped.join(' ').replace(/\s+/g, ' ').trim().slice(0, 2500);
}

export function detectCaptureSourceLabel(rect: DOMRect, activeTab: string): string {
  const fallback = TAB_LABEL_MAP[activeTab] || 'ScholarOS';
  if (typeof document === 'undefined') return fallback;

  const cx = Math.min(window.innerWidth - 2, Math.max(2, rect.left + rect.width / 2));
  const cy = Math.min(window.innerHeight - 2, Math.max(2, rect.top + rect.height / 2));
  const el = document.elementFromPoint(cx, cy);
  if (!el || isIgnoredElement(el)) return fallback;

  const explicit = el.closest('[data-capture-source]')?.getAttribute('data-capture-source');
  if (explicit && explicit.trim()) return explicit.trim();

  const heading = el
    .closest('section, article, main, div')
    ?.querySelector('h1, h2, h3, h4')
    ?.textContent?.trim();
  if (heading && heading.length >= 3 && heading.length <= 56) {
    return `${fallback} · ${heading}`;
  }
  return fallback;
}

function findTightestEnclosingContainer(rect: DOMRect): HTMLElement {
  const candidates = Array.from(
    document.querySelectorAll('main, [role="dialog"], section, article')
  ).filter((el): el is HTMLElement => {
    if (!(el instanceof HTMLElement) || isIgnoredElement(el)) return false;
    const r = el.getBoundingClientRect();
    return (
      r.width > 40 &&
      r.height > 40 &&
      r.left <= rect.left + 8 &&
      r.top <= rect.top + 8 &&
      r.right >= rect.right - 8 &&
      r.bottom >= rect.bottom - 8
    );
  });

  if (candidates.length === 0) return document.body;

  candidates.sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return ra.width * ra.height - rb.width * rb.height;
  });

  return candidates[0] || document.body;
}

function encodeCanvasPayload(
  canvas: HTMLCanvasElement,
  extractedText: string,
  sourceLabel: string
): RegionCapturePayload {
  let dataUrl = canvas.toDataURL('image/png');
  let mimeType = 'image/png';
  if (dataUrl.length > 900_000) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    mimeType = 'image/jpeg';
  }
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] || '' : '';
  const sizeBytes = Math.round((base64.length * 3) / 4);

  return {
    id: createId('reg'),
    imageDataUrl: dataUrl,
    base64,
    mimeType,
    sizeBytes,
    width: canvas.width,
    height: canvas.height,
    extractedText,
    sourceLabel,
    capturedAt: new Date().toISOString(),
  };
}

function tryDirectMediaCrop(rect: DOMRect): HTMLCanvasElement | null {
  const rectArea = Math.max(1, rect.width * rect.height);
  const canvases = Array.from(document.querySelectorAll('canvas'));
  for (const c of canvases) {
    if (isIgnoredElement(c)) continue;
    const cr = c.getBoundingClientRect();
    const inter = intersectionArea(rect, cr);
    if (inter / rectArea >= 0.65 && cr.width > 0 && cr.height > 0 && c.width > 0 && c.height > 0) {
      const scaleX = c.width / cr.width;
      const scaleY = c.height / cr.height;
      const sx = Math.max(0, (rect.left - cr.left) * scaleX);
      const sy = Math.max(0, (rect.top - cr.top) * scaleY);
      const sw = Math.min(c.width - sx, rect.width * scaleX);
      const sh = Math.min(c.height - sy, rect.height * scaleY);
      if (sw >= 8 && sh >= 8) {
        const out = document.createElement('canvas');
        out.width = Math.round(sw);
        out.height = Math.round(sh);
        const ctx = out.getContext('2d');
        if (ctx) {
          ctx.drawImage(c, sx, sy, sw, sh, 0, 0, out.width, out.height);
          return out;
        }
      }
    }
  }
  return null;
}

function renderGuaranteedFallbackCard(
  rect: DOMRect,
  extractedText: string,
  sourceLabel: string
): HTMLCanvasElement {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(320, Math.min(960, Math.round(rect.width)));
  const h = Math.max(140, Math.min(640, Math.round(rect.height)));
  const out = document.createElement('canvas');
  out.width = Math.round(w * dpr);
  out.height = Math.round(h * dpr);
  const ctx = out.getContext('2d');
  if (!ctx) return out;

  const dark = document.documentElement.classList.contains('dark');
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = dark ? '#1C1B19' : '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = dark ? '#F59E0B' : '#D97706';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.fillStyle = dark ? '#FBBF24' : '#B45309';
  ctx.font = '600 12px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(`Vùng đã khoanh · ${sourceLabel}`, 14, 24);

  ctx.fillStyle = dark ? '#F2EFE9' : '#1C1917';
  ctx.font = '400 13px "Be Vietnam Pro", system-ui, sans-serif';
  const words = (extractedText || 'Hình ảnh / nội dung được khoanh trực tiếp trên màn hình').split(' ');
  let line = '';
  let y = 50;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 28) {
      ctx.fillText(line, 14, y);
      line = word;
      y += 20;
      if (y > h - 18) break;
    } else {
      line = test;
    }
  }
  if (line && y <= h - 14) {
    ctx.fillText(line, 14, y);
  }
  ctx.restore();
  return out;
}

export async function captureScreenRegion(
  rect: DOMRect,
  activeTab: string
): Promise<RegionCapturePayload> {
  const extractedText = extractTextAndMathInRect(rect);
  const sourceLabel = detectCaptureSourceLabel(rect, activeTab);

  // 1. Fast direct crop if region is mainly a WebGL/2D Canvas (3D Viewer, Math Whiteboard)
  const directCanvas = tryDirectMediaCrop(rect);
  if (directCanvas) {
    return encodeCanvasPayload(directCanvas, extractedText, sourceLabel);
  }

  // 2. High-DPI DOM rasterization via modern-screenshot (supports Tailwind v4 oklch())
  try {
    const container = findTightestEnclosingContainer(rect);
    const containerRect = container.getBoundingClientRect();
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const dark = document.documentElement.classList.contains('dark');

    const snapshotCanvas = await domToCanvas(container, {
      scale,
      backgroundColor: dark ? '#141312' : '#FAF9F6',
      timeout: 8000,
      filter: (node) => {
        if (node instanceof Element && node.getAttribute('data-region-capture-ignore') === 'true') {
          return false;
        }
        return true;
      },
    });

    const sx = Math.max(0, Math.round((rect.left - containerRect.left) * scale));
    const sy = Math.max(0, Math.round((rect.top - containerRect.top) * scale));
    const sw = Math.max(16, Math.min(snapshotCanvas.width - sx, Math.round(rect.width * scale)));
    const sh = Math.max(16, Math.min(snapshotCanvas.height - sy, Math.round(rect.height * scale)));

    if (sw >= 16 && sh >= 16) {
      const cropped = document.createElement('canvas');
      cropped.width = sw;
      cropped.height = sh;
      const ctx = cropped.getContext('2d');
      if (ctx) {
        ctx.drawImage(snapshotCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
        return encodeCanvasPayload(cropped, extractedText, sourceLabel);
      }
    }
  } catch (err) {
    console.warn('[ScholarOS RegionCapture] Falling back to card render:', err);
  }

  // 3. Guaranteed clean fallback card
  const fallbackCanvas = renderGuaranteedFallbackCard(rect, extractedText, sourceLabel);
  return encodeCanvasPayload(fallbackCanvas, extractedText, sourceLabel);
}

import { domToCanvas } from 'modern-screenshot';
import { RegionCapturePayload } from '../types';
import { createId } from './helpers';

const TAB_LABEL_MAP: Record<string, string> = {
  today: 'Trang chủ Hôm nay',
  tutor: 'Hỏi Em',
  subjects: 'Giáo trình',
  skills: 'Phát triển toàn diện',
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

export interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CropBox {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

const MAX_CAPTURE_BYTES = 1_800_000;

/**
 * Map a viewport-space selection rectangle onto a captured container bitmap,
 * handling negative drags, container offset, HiDPI scaling, and edge clamping.
 */
export function computeViewportCropBox(
  selectionRect: BoxRect,
  containerRect: BoxRect,
  bitmapWidth: number,
  bitmapHeight: number
): CropBox {
  if (
    bitmapWidth <= 0 ||
    bitmapHeight <= 0 ||
    containerRect.width <= 0 ||
    containerRect.height <= 0
  ) {
    return { sx: 0, sy: 0, sw: 0, sh: 0 };
  }

  const normLeft =
    selectionRect.width < 0 ? selectionRect.left + selectionRect.width : selectionRect.left;
  const normTop =
    selectionRect.height < 0 ? selectionRect.top + selectionRect.height : selectionRect.top;
  const normWidth = Math.abs(selectionRect.width);
  const normHeight = Math.abs(selectionRect.height);

  if (normWidth < 1 || normHeight < 1) {
    return { sx: 0, sy: 0, sw: 0, sh: 0 };
  }

  const ratioX = bitmapWidth / containerRect.width;
  const ratioY = bitmapHeight / containerRect.height;

  const rawSx = (normLeft - containerRect.left) * ratioX;
  const rawSy = (normTop - containerRect.top) * ratioY;
  const rawEx = rawSx + normWidth * ratioX;
  const rawEy = rawSy + normHeight * ratioY;

  const sx = Math.max(0, Math.min(bitmapWidth - 1, Math.round(rawSx)));
  const sy = Math.max(0, Math.min(bitmapHeight - 1, Math.round(rawSy)));
  const ex = Math.max(sx, Math.min(bitmapWidth, Math.round(rawEx)));
  const ey = Math.max(sy, Math.min(bitmapHeight, Math.round(rawEy)));

  return {
    sx,
    sy,
    sw: Math.max(0, ex - sx),
    sh: Math.max(0, ey - sy),
  };
}

function findTightestEnclosingContainer(rect: DOMRect): HTMLElement {
  const viewportW = window.innerWidth || 1280;
  const viewportH = window.innerHeight || 800;

  const allCandidates = Array.from(
    document.querySelectorAll('main, [role="dialog"], aside, section, article')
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

  // Prefer containers whose bounding box sits comfortably within the viewport
  // so deeply scrolled tall articles do not force huge off-screen DOM rasterization.
  const boundedCandidates = allCandidates.filter((el) => {
    const r = el.getBoundingClientRect();
    return (
      r.top >= -48 &&
      r.left >= -48 &&
      r.width <= viewportW * 1.35 &&
      r.height <= viewportH * 1.35
    );
  });

  const pool = boundedCandidates.length > 0 ? boundedCandidates : allCandidates;
  if (pool.length === 0) {
    return document.getElementById('root') || document.body;
  }

  pool.sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return ra.width * ra.height - rb.width * rb.height;
  });

  const chosen = pool[0];
  if (!chosen) return document.getElementById('root') || document.body;
  const chosenRect = chosen.getBoundingClientRect();
  if (chosenRect.height > viewportH * 1.6 || chosenRect.top < -80) {
    return document.getElementById('root') || document.body;
  }
  return chosen;
}

function estimateBase64Bytes(dataUrl: string): { base64: string; sizeBytes: number } {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] || '' : '';
  return {
    base64,
    sizeBytes: Math.round((base64.length * 3) / 4),
  };
}

function encodeCanvasPayload(
  sourceCanvas: HTMLCanvasElement,
  extractedText: string,
  sourceLabel: string
): RegionCapturePayload {
  let activeCanvas = sourceCanvas;
  let dataUrl = activeCanvas.toDataURL('image/png');
  let mimeType = 'image/png';
  let { base64, sizeBytes } = estimateBase64Bytes(dataUrl);

  if (sizeBytes > MAX_CAPTURE_BYTES || dataUrl.length > 900_000) {
    for (const quality of [0.9, 0.78, 0.65]) {
      const candidate = activeCanvas.toDataURL('image/jpeg', quality);
      const est = estimateBase64Bytes(candidate);
      dataUrl = candidate;
      mimeType = 'image/jpeg';
      base64 = est.base64;
      sizeBytes = est.sizeBytes;
      if (sizeBytes <= MAX_CAPTURE_BYTES) break;
    }
  }

  // Final defensive downscale if a very high-DPI image still exceeds 1.8 MB.
  if (sizeBytes > MAX_CAPTURE_BYTES && activeCanvas.width > 640) {
    const ratio = Math.sqrt(MAX_CAPTURE_BYTES / sizeBytes) * 0.92;
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(320, Math.round(activeCanvas.width * ratio));
    scaled.height = Math.max(180, Math.round(activeCanvas.height * ratio));
    const ctx = scaled.getContext('2d');
    if (ctx) {
      ctx.drawImage(activeCanvas, 0, 0, scaled.width, scaled.height);
      activeCanvas = scaled;
      const candidate = activeCanvas.toDataURL('image/jpeg', 0.8);
      const est = estimateBase64Bytes(candidate);
      dataUrl = candidate;
      mimeType = 'image/jpeg';
      base64 = est.base64;
      sizeBytes = est.sizeBytes;
    }
  }

  return {
    id: createId('reg'),
    imageDataUrl: dataUrl,
    base64,
    mimeType,
    sizeBytes,
    width: activeCanvas.width,
    height: activeCanvas.height,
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
      const box = computeViewportCropBox(rect, cr, c.width, c.height);
      if (box.sw >= 8 && box.sh >= 8) {
        const out = document.createElement('canvas');
        out.width = box.sw;
        out.height = box.sh;
        const ctx = out.getContext('2d');
        if (ctx) {
          ctx.drawImage(c, box.sx, box.sy, box.sw, box.sh, 0, 0, out.width, out.height);
          return out;
        }
      }
    }
  }

  const images = Array.from(document.querySelectorAll('img'));
  for (const img of images) {
    if (isIgnoredElement(img) || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
      continue;
    }
    const ir = img.getBoundingClientRect();
    const inter = intersectionArea(rect, ir);
    if (inter / rectArea >= 0.75 && ir.width > 0 && ir.height > 0) {
      const box = computeViewportCropBox(rect, ir, img.naturalWidth, img.naturalHeight);
      if (box.sw >= 8 && box.sh >= 8) {
        try {
          const out = document.createElement('canvas');
          out.width = box.sw;
          out.height = box.sh;
          const ctx = out.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, box.sx, box.sy, box.sw, box.sh, 0, 0, out.width, out.height);
            // Probe for CORS taint before trusting direct bitmap crop.
            out.toDataURL('image/png');
            return out;
          }
        } catch {
          // CORS-tainted image; fall through to domToCanvas / fallback.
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
      features: {
        restoreScrollPosition: true,
      },
      filter: (node) => {
        if (node instanceof Element && node.getAttribute('data-region-capture-ignore') === 'true') {
          return false;
        }
        return true;
      },
    });

    const box = computeViewportCropBox(
      rect,
      containerRect,
      snapshotCanvas.width,
      snapshotCanvas.height
    );

    if (box.sw >= 16 && box.sh >= 16) {
      const cropped = document.createElement('canvas');
      cropped.width = box.sw;
      cropped.height = box.sh;
      const ctx = cropped.getContext('2d');
      if (ctx) {
        ctx.drawImage(snapshotCanvas, box.sx, box.sy, box.sw, box.sh, 0, 0, box.sw, box.sh);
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

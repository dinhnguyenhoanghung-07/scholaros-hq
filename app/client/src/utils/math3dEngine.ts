import {
  Math3DFace,
  Math3DPlane,
  Math3DPoint,
  Math3DSceneSpec,
  Math3DSegment,
  Math3DSphere,
  Math3DSurface,
  Math3DVector,
} from '../types';

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

const ALLOWED_FUNCS = new Set([
  'sin',
  'cos',
  'tan',
  'sqrt',
  'abs',
  'exp',
  'ln',
  'log',
  'atan',
  'asin',
  'acos',
  'min',
  'max',
]);

const ALLOWED_VARS = new Set(['x', 'y', 't', 'pi', 'e']);

function tokenizeMathExpr(raw: string): Token[] | null {
  const input = raw.trim().toLowerCase();
  if (!input || input.length > 260) return null;

  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && ((input[i] >= '0' && input[i] <= '9') || input[i] === '.')) {
        if (input[i] === '.') dotCount++;
        if (dotCount > 1) return null;
        numStr += input[i++];
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) return null;
      tokens.push({ type: 'number', value: num });
      continue;
    }

    if (ch >= 'a' && ch <= 'z') {
      let ident = '';
      while (i < input.length && ((input[i] >= 'a' && input[i] <= 'z') || (input[i] >= '0' && input[i] <= '9'))) {
        ident += input[i++];
      }
      if (!ALLOWED_FUNCS.has(ident) && !ALLOWED_VARS.has(ident)) {
        return null;
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }

    return null;
  }

  // Insert safe implicit multiplication where standard notation omits '*'
  // e.g. 2x, 2(x+1), (x+1)(y+1), x(y+1)
  const out: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const prev = out[out.length - 1];
    const curr = tokens[idx];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && ALLOWED_VARS.has(prev.value));
      const currStartsFactor =
        curr.type === 'number' || curr.type === 'lparen' || curr.type === 'ident';
      if (prevEndsValue && currStartsFactor) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(curr);
  }
  return out;
}

/**
 * Safe pure recursive-descent evaluator for 3D mathematical expressions z = f(x, y, t).
 * Never uses eval() or new Function().
 */
export function evaluateMathExpression(
  expr: string,
  vars: { x: number; y: number; t?: number }
): number | null {
  if (typeof expr !== 'string') return null;
  const cleanExpr = expr.replace(/^z\s*=\s*/i, '').trim();
  const tokens = tokenizeMathExpr(cleanExpr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token | undefined => tokens[pos++];

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === '+' ? left + right : left - right;
        if (!Number.isFinite(left)) return null;
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        consume();
        const right = parsePower();
        if (right === null) return null;
        if (tok.value === '/') {
          if (Math.abs(right) < 1e-12) return null;
          left = left / right;
        } else {
          left = left * right;
        }
        if (!Number.isFinite(left)) return null;
      } else {
        break;
      }
    }
    return left;
  };

  // Right-associative exponentiation; unary +/- bind looser than ^ in standard math (-x^2 = -(x^2))
  const parsePower = (): number | null => {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const val = parsePower();
      if (val === null) return null;
      return tok.value === '-' ? -val : val;
    }

    const base = parsePrimary();
    if (base === null) return null;
    const next = peek();
    if (next && next.type === 'op' && next.value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      const res = Math.pow(base, exp);
      return Number.isFinite(res) ? res : null;
    }
    return base;
  };

  const parsePrimary = (): number | null => {
    const tok = peek();
    if (!tok) return null;

    if (tok.type === 'number') {
      consume();
      return tok.value;
    }

    if (tok.type === 'lparen') {
      consume();
      const inner = parseExpression();
      const close = consume();
      if (inner === null || !close || close.type !== 'rparen') return null;
      return inner;
    }

    if (tok.type === 'ident') {
      consume();
      if (ALLOWED_VARS.has(tok.value)) {
        if (tok.value === 'x') return vars.x;
        if (tok.value === 'y') return vars.y;
        if (tok.value === 't') return typeof vars.t === 'number' ? vars.t : 0;
        if (tok.value === 'pi') return Math.PI;
        if (tok.value === 'e') return Math.E;
      }

      if (ALLOWED_FUNCS.has(tok.value)) {
        const open = consume();
        if (!open || open.type !== 'lparen') return null;
        const args: number[] = [];
        const first = parseExpression();
        if (first === null) return null;
        args.push(first);
        while (peek()?.type === 'comma') {
          consume();
          const nextArg = parseExpression();
          if (nextArg === null) return null;
          args.push(nextArg);
        }
        const close = consume();
        if (!close || close.type !== 'rparen') return null;

        const a = args[0];
        let out: number;
        switch (tok.value) {
          case 'sin':
            out = args.length === 1 ? Math.sin(a) : NaN;
            break;
          case 'cos':
            out = args.length === 1 ? Math.cos(a) : NaN;
            break;
          case 'tan':
            out = args.length === 1 ? Math.tan(a) : NaN;
            break;
          case 'sqrt':
            out = args.length === 1 && a >= 0 ? Math.sqrt(a) : NaN;
            break;
          case 'abs':
            out = args.length === 1 ? Math.abs(a) : NaN;
            break;
          case 'exp':
            out = args.length === 1 ? Math.exp(a) : NaN;
            break;
          case 'ln':
            out = args.length === 1 && a > 0 ? Math.log(a) : NaN;
            break;
          case 'log':
            out = args.length === 1 && a > 0 ? Math.log10(a) : NaN;
            break;
          case 'atan':
            out = args.length === 1 ? Math.atan(a) : NaN;
            break;
          case 'asin':
            out = args.length === 1 && a >= -1 && a <= 1 ? Math.asin(a) : NaN;
            break;
          case 'acos':
            out = args.length === 1 && a >= -1 && a <= 1 ? Math.acos(a) : NaN;
            break;
          case 'min':
            out = args.length >= 1 ? Math.min(...args) : NaN;
            break;
          case 'max':
            out = args.length >= 1 ? Math.max(...args) : NaN;
            break;
          default:
            out = NaN;
        }
        return Number.isFinite(out) ? out : null;
      }
    }

    return null;
  };

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  return result;
}

function asFiniteTuple(raw: unknown): [number, number, number] | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const x = Number(raw[0]);
  const y = Number(raw[1]);
  const z = Number(raw[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  return [
    Math.max(-50, Math.min(50, x)),
    Math.max(-50, Math.min(50, y)),
    Math.max(-50, Math.min(50, z)),
  ];
}

function asColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

export function sanitizeMath3DScene(raw: unknown, fallbackPrompt = ''): Math3DSceneSpec {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const id =
    typeof src.id === 'string' && src.id.trim()
      ? src.id.trim().slice(0, 64)
      : `m3d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const title =
    typeof src.title === 'string' && src.title.trim()
      ? src.title.trim().slice(0, 140)
      : 'Mô hình Toán học 3D';
  const prompt =
    typeof src.prompt === 'string' && src.prompt.trim()
      ? src.prompt.trim().slice(0, 600)
      : fallbackPrompt.trim().slice(0, 600);
  const category =
    src.category === 'solid-geometry' ||
    src.category === 'oxyz-analytic' ||
    src.category === 'surface-function' ||
    src.category === 'vector'
      ? src.category
      : 'solid-geometry';

  const summary =
    typeof src.summary === 'string' && src.summary.trim()
      ? src.summary.trim().slice(0, 1200)
      : undefined;

  const keyFormulas = Array.isArray(src.keyFormulas)
    ? src.keyFormulas
        .filter((f): f is string => typeof f === 'string' && Boolean(f.trim()))
        .map((f) => f.trim().slice(0, 240))
        .slice(0, 6)
    : undefined;

  const pointsRaw = Array.isArray(src.points) ? src.points : [];
  const points: Math3DPoint[] = [];
  const pointIds = new Set<string>();
  for (let i = 0; i < Math.min(pointsRaw.length, 48); i++) {
    const p = pointsRaw[i] as Record<string, unknown> | null;
    if (!p || typeof p !== 'object') continue;
    const coords = asFiniteTuple(p.coords);
    const pid =
      typeof p.id === 'string' && p.id.trim() ? p.id.trim().slice(0, 24) : `P${i + 1}`;
    if (!coords || pointIds.has(pid)) continue;
    pointIds.add(pid);
    points.push({
      id: pid,
      label: typeof p.label === 'string' && p.label.trim() ? p.label.trim().slice(0, 20) : pid,
      coords,
      color: typeof p.color === 'string' ? asColor(p.color, '#D97706') : undefined,
    });
  }

  const segmentsRaw = Array.isArray(src.segments) ? src.segments : [];
  const segments: Math3DSegment[] = [];
  for (let i = 0; i < Math.min(segmentsRaw.length, 80); i++) {
    const s = segmentsRaw[i] as Record<string, unknown> | null;
    if (!s || typeof s !== 'object') continue;
    const from = typeof s.from === 'string' ? s.from.trim() : '';
    const to = typeof s.to === 'string' ? s.to.trim() : '';
    if (!from || !to || from === to || !pointIds.has(from) || !pointIds.has(to)) continue;
    segments.push({
      from,
      to,
      dashed: Boolean(s.dashed),
      color: typeof s.color === 'string' ? asColor(s.color, '#1C1917') : undefined,
      thickness:
        typeof s.thickness === 'number' && Number.isFinite(s.thickness)
          ? Math.max(1, Math.min(5, s.thickness))
          : undefined,
      label: typeof s.label === 'string' && s.label.trim() ? s.label.trim().slice(0, 20) : undefined,
    });
  }

  const facesRaw = Array.isArray(src.faces) ? src.faces : [];
  const faces: Math3DFace[] = [];
  for (let i = 0; i < Math.min(facesRaw.length, 40); i++) {
    const f = facesRaw[i] as Record<string, unknown> | null;
    if (!f || typeof f !== 'object' || !Array.isArray(f.pointIds)) continue;
    const validIds = f.pointIds
      .filter((pid): pid is string => typeof pid === 'string' && pointIds.has(pid.trim()))
      .map((pid) => pid.trim())
      .slice(0, 12);
    if (validIds.length < 3) continue;
    faces.push({
      pointIds: validIds,
      color: typeof f.color === 'string' ? asColor(f.color, '#6366F1') : '#6366F1',
      opacity:
        typeof f.opacity === 'number' && Number.isFinite(f.opacity)
          ? Math.max(0.05, Math.min(0.75, f.opacity))
          : f.isCrossSection
            ? 0.36
            : 0.14,
      isCrossSection: Boolean(f.isCrossSection),
      label: typeof f.label === 'string' && f.label.trim() ? f.label.trim().slice(0, 28) : undefined,
    });
  }

  const vectorsRaw = Array.isArray(src.vectors) ? src.vectors : [];
  const vectors: Math3DVector[] = [];
  for (let i = 0; i < Math.min(vectorsRaw.length, 24); i++) {
    const v = vectorsRaw[i] as Record<string, unknown> | null;
    if (!v || typeof v !== 'object') continue;
    const from = asFiniteTuple(v.from);
    const to = asFiniteTuple(v.to);
    if (!from || !to) continue;
    vectors.push({
      from,
      to,
      label: typeof v.label === 'string' && v.label.trim() ? v.label.trim().slice(0, 24) : undefined,
      color: typeof v.color === 'string' ? asColor(v.color, '#E11D48') : '#E11D48',
    });
  }

  const spheresRaw = Array.isArray(src.spheres) ? src.spheres : [];
  const spheres: Math3DSphere[] = [];
  for (let i = 0; i < Math.min(spheresRaw.length, 8); i++) {
    const sp = spheresRaw[i] as Record<string, unknown> | null;
    if (!sp || typeof sp !== 'object') continue;
    const center = asFiniteTuple(sp.center);
    const radius = Number(sp.radius);
    if (!center || !Number.isFinite(radius) || radius <= 0 || radius > 30) continue;
    spheres.push({
      center,
      radius,
      color: typeof sp.color === 'string' ? asColor(sp.color, '#0EA5E9') : '#0EA5E9',
      label: typeof sp.label === 'string' && sp.label.trim() ? sp.label.trim().slice(0, 24) : undefined,
    });
  }

  const planesRaw = Array.isArray(src.planes) ? src.planes : [];
  const planes: Math3DPlane[] = [];
  for (let i = 0; i < Math.min(planesRaw.length, 8); i++) {
    const pl = planesRaw[i] as Record<string, unknown> | null;
    if (!pl || typeof pl !== 'object') continue;
    const normal = asFiniteTuple(pl.normal);
    const d = Number(pl.d);
    if (!normal || !Number.isFinite(d)) continue;
    if (Math.hypot(normal[0], normal[1], normal[2]) < 1e-6) continue;
    planes.push({
      normal,
      d: Math.max(-50, Math.min(50, d)),
      size:
        typeof pl.size === 'number' && Number.isFinite(pl.size)
          ? Math.max(1.5, Math.min(18, pl.size))
          : undefined,
      color: typeof pl.color === 'string' ? asColor(pl.color, '#14B8A6') : '#14B8A6',
      opacity:
        typeof pl.opacity === 'number' && Number.isFinite(pl.opacity)
          ? Math.max(0.06, Math.min(0.6, pl.opacity))
          : 0.22,
      label: typeof pl.label === 'string' && pl.label.trim() ? pl.label.trim().slice(0, 24) : undefined,
    });
  }

  let surface: Math3DSurface | undefined = undefined;
  if (src.surface && typeof src.surface === 'object') {
    const sf = src.surface as Record<string, unknown>;
    const rawExpr = typeof sf.expression === 'string' ? sf.expression.trim() : '';
    if (rawExpr && evaluateMathExpression(rawExpr, { x: 0.5, y: -0.5, t: 0 }) !== null) {
      const xr: [number, number] =
        Array.isArray(sf.xRange) &&
        sf.xRange.length === 2 &&
        Number.isFinite(Number(sf.xRange[0])) &&
        Number.isFinite(Number(sf.xRange[1])) &&
        Number(sf.xRange[0]) < Number(sf.xRange[1])
          ? [Number(sf.xRange[0]), Number(sf.xRange[1])]
          : [-3, 3];
      const yr: [number, number] =
        Array.isArray(sf.yRange) &&
        sf.yRange.length === 2 &&
        Number.isFinite(Number(sf.yRange[0])) &&
        Number.isFinite(Number(sf.yRange[1])) &&
        Number(sf.yRange[0]) < Number(sf.yRange[1])
          ? [Number(sf.yRange[0]), Number(sf.yRange[1])]
          : [-3, 3];
      surface = {
        expression: rawExpr.replace(/^z\s*=\s*/i, '').trim(),
        xRange: xr,
        yRange: yr,
        resolution:
          typeof sf.resolution === 'number' && Number.isFinite(sf.resolution)
            ? Math.max(8, Math.min(34, Math.round(sf.resolution)))
            : 22,
        color: typeof sf.color === 'string' ? asColor(sf.color, '#6366F1') : '#6366F1',
        wireframe: sf.wireframe !== false,
        label: typeof sf.label === 'string' && sf.label.trim() ? sf.label.trim().slice(0, 48) : undefined,
      };
    }
  }

  let sliderParam: Math3DSceneSpec['sliderParam'] = undefined;
  if (src.sliderParam && typeof src.sliderParam === 'object') {
    const sl = src.sliderParam as Record<string, unknown>;
    const min = Number(sl.min);
    const max = Number(sl.max);
    const step = Number(sl.step);
    const initial = Number(sl.initial);
    if (
      Number.isFinite(min) &&
      Number.isFinite(max) &&
      min < max &&
      Number.isFinite(step) &&
      step > 0
    ) {
      sliderParam = {
        label:
          typeof sl.label === 'string' && sl.label.trim()
            ? sl.label.trim().slice(0, 40)
            : 'Mặt cắt z = t',
        min,
        max,
        step,
        initial: Number.isFinite(initial) ? Math.max(min, Math.min(max, initial)) : (min + max) / 2,
        unit: typeof sl.unit === 'string' ? sl.unit.trim().slice(0, 12) : undefined,
      };
    }
  }

  // Compute safe default axisBounds
  let maxAbs = 3.5;
  for (const p of points) {
    maxAbs = Math.max(maxAbs, Math.abs(p.coords[0]), Math.abs(p.coords[1]), Math.abs(p.coords[2]));
  }
  for (const v of vectors) {
    maxAbs = Math.max(
      maxAbs,
      Math.abs(v.from[0]),
      Math.abs(v.from[1]),
      Math.abs(v.from[2]),
      Math.abs(v.to[0]),
      Math.abs(v.to[1]),
      Math.abs(v.to[2])
    );
  }
  for (const sp of spheres) {
    maxAbs = Math.max(
      maxAbs,
      Math.abs(sp.center[0]) + sp.radius,
      Math.abs(sp.center[1]) + sp.radius,
      Math.abs(sp.center[2]) + sp.radius
    );
  }
  const axisBounds =
    typeof src.axisBounds === 'number' && Number.isFinite(src.axisBounds)
      ? Math.max(2, Math.min(20, src.axisBounds))
      : Math.min(18, Math.ceil(maxAbs + 0.8));

  return {
    id,
    title,
    category,
    prompt,
    summary,
    keyFormulas,
    axisBounds,
    showAxes: src.showAxes !== false,
    showGrid: src.showGrid !== false,
    points,
    segments,
    faces,
    vectors: vectors.length > 0 ? vectors : undefined,
    spheres: spheres.length > 0 ? spheres : undefined,
    planes: planes.length > 0 ? planes : undefined,
    surface,
    sliderParam,
    usedModel: typeof src.usedModel === 'string' ? src.usedModel : undefined,
    createdAt: typeof src.createdAt === 'string' ? src.createdAt : new Date().toISOString(),
  };
}

export const MATH_3D_PRESETS: Math3DSceneSpec[] = [
  {
    id: 'preset_pyramid_sabcd',
    title: 'Hình chóp tứ giác đều S.ABCD & Thiết diện (MNPQ)',
    category: 'solid-geometry',
    prompt: 'Vẽ hình chóp tứ giác đều S.ABCD tâm O, đường cao SO và thiết diện (MNPQ) cắt các cạnh bên tại trung điểm',
    summary:
      'Hình chóp tứ giác đều $S.ABCD$ có đáy $ABCD$ là hình vuông tâm $O$, đường cao $SO \\perp (ABCD)$. Các cạnh khuất $DA, DC, SO$ hiển thị **nét đứt** giúp nhìn rõ chiều sâu. Kéo thanh trượt $z = t$ để di chuyển mặt phẳng cắt song song đáy.',
    keyFormulas: [
      '$$V_{S.ABCD} = \\frac{1}{3} \\cdot S_{ABCD} \\cdot SO = \\frac{1}{3} a^2 h$$',
      '$$SO = \\sqrt{SA^2 - OA^2}, \\quad OA = \\frac{a\\sqrt{2}}{2}$$',
    ],
    axisBounds: 4,
    showAxes: false,
    showGrid: true,
    points: [
      { id: 'A', label: 'A', coords: [-2, -2, 0] },
      { id: 'B', label: 'B', coords: [2, -2, 0] },
      { id: 'C', label: 'C', coords: [2, 2, 0] },
      { id: 'D', label: 'D', coords: [-2, 2, 0] },
      { id: 'O', label: 'O', coords: [0, 0, 0], color: '#0EA5E9' },
      { id: 'S', label: 'S', coords: [0, 0, 3.6], color: '#E11D48' },
      { id: 'M', label: 'M', coords: [-1, -1, 1.8], color: '#10B981' },
      { id: 'N', label: 'N', coords: [1, -1, 1.8], color: '#10B981' },
      { id: 'P', label: 'P', coords: [1, 1, 1.8], color: '#10B981' },
      { id: 'Q', label: 'Q', coords: [-1, 1, 1.8], color: '#10B981' },
    ],
    segments: [
      { from: 'A', to: 'B', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'C', to: 'D', dashed: true },
      { from: 'D', to: 'A', dashed: true },
      { from: 'A', to: 'C', dashed: true, color: '#78716C' },
      { from: 'B', to: 'D', dashed: true, color: '#78716C' },
      { from: 'S', to: 'A', dashed: false },
      { from: 'S', to: 'B', dashed: false },
      { from: 'S', to: 'C', dashed: false },
      { from: 'S', to: 'D', dashed: true },
      { from: 'S', to: 'O', dashed: true, color: '#E11D48' },
      { from: 'M', to: 'N', dashed: false, color: '#059669', thickness: 2.2 },
      { from: 'N', to: 'P', dashed: false, color: '#059669', thickness: 2.2 },
      { from: 'P', to: 'Q', dashed: false, color: '#059669', thickness: 2.2 },
      { from: 'Q', to: 'M', dashed: false, color: '#059669', thickness: 2.2 },
    ],
    faces: [
      { pointIds: ['A', 'B', 'C', 'D'], color: '#94A3B8', opacity: 0.14 },
      { pointIds: ['S', 'A', 'B'], color: '#6366F1', opacity: 0.1 },
      { pointIds: ['S', 'B', 'C'], color: '#6366F1', opacity: 0.1 },
      { pointIds: ['M', 'N', 'P', 'Q'], color: '#10B981', opacity: 0.36, isCrossSection: true, label: 'Thiết diện (MNPQ)' },
    ],
    sliderParam: {
      label: 'Mặt cắt z = t',
      min: 0,
      max: 3.6,
      step: 0.1,
      initial: 1.8,
    },
  },
  {
    id: 'preset_prism_triangle',
    title: "Lăng trụ đứng tam giác ABC.A'B'C'",
    category: 'solid-geometry',
    prompt: "Vẽ lăng trụ đứng tam giác đều ABC.A'B'C' có mặt chéo (A'BC)",
    summary:
      "Lăng trụ đứng $ABC.A'B'C'$ có các cạnh bên vuông góc với hai mặt đáy song song. Mặt phẳng chéo $(A'BC)$ được tô nổi bật giúp dễ tính góc giữa $(A'BC)$ và mặt đáy $(ABC)$.",
    keyFormulas: [
      "$$V = S_{\\triangle ABC} \\cdot AA'$$",
      "$$\\widehat{((A'BC), (ABC))} = \\widehat{A'IA} \\quad (I \\text{ là trung điểm } BC)$$",
    ],
    axisBounds: 4,
    showAxes: false,
    showGrid: true,
    points: [
      { id: 'A', label: 'A', coords: [0, -1.8, 0] },
      { id: 'B', label: 'B', coords: [-2, 1.5, 0] },
      { id: 'C', label: 'C', coords: [2, 1.5, 0] },
      { id: 'I', label: 'I', coords: [0, 1.5, 0], color: '#0EA5E9' },
      { id: 'Ap', label: "A'", coords: [0, -1.8, 3.2], color: '#E11D48' },
      { id: 'Bp', label: "B'", coords: [-2, 1.5, 3.2] },
      { id: 'Cp', label: "C'", coords: [2, 1.5, 3.2] },
    ],
    segments: [
      { from: 'A', to: 'B', dashed: false },
      { from: 'B', to: 'C', dashed: true },
      { from: 'C', to: 'A', dashed: false },
      { from: 'Ap', to: 'Bp', dashed: false },
      { from: 'Bp', to: 'Cp', dashed: false },
      { from: 'Cp', to: 'Ap', dashed: false },
      { from: 'A', to: 'Ap', dashed: false },
      { from: 'B', to: 'Bp', dashed: false },
      { from: 'C', to: 'Cp', dashed: false },
      { from: 'Ap', to: 'B', dashed: false, color: '#D97706', thickness: 2.2 },
      { from: 'Ap', to: 'C', dashed: false, color: '#D97706', thickness: 2.2 },
      { from: 'A', to: 'I', dashed: true, color: '#0EA5E9' },
      { from: 'Ap', to: 'I', dashed: true, color: '#E11D48' },
    ],
    faces: [
      { pointIds: ['A', 'B', 'C'], color: '#64748B', opacity: 0.14 },
      { pointIds: ['Ap', 'Bp', 'Cp'], color: '#6366F1', opacity: 0.12 },
      { pointIds: ['Ap', 'B', 'C'], color: '#F59E0B', opacity: 0.34, isCrossSection: true, label: "Mặt chéo (A'BC)" },
    ],
  },
  {
    id: 'preset_sphere_plane_oxyz',
    title: 'Oxyz: Mặt cầu (S) cắt mặt phẳng (P)',
    category: 'oxyz-analytic',
    prompt: 'Trong không gian Oxyz, vẽ mặt cầu (S) tâm I(1, 1, 1.5) bán kính R=2.4 cắt mặt phẳng (P): z = 1.1',
    summary:
      'Mặt phẳng $(P)$ cắt mặt cầu $(S)$ tâm $I$, bán kính $R$ theo giao tuyến là đường tròn tâm $H$, bán kính $r = \\sqrt{R^2 - d(I,(P))^2}$ khi khoảng cách $d(I,(P)) < R$.',
    keyFormulas: [
      '$$r^2 = R^2 - d(I, (P))^2$$',
      '$$d(I, (P)) = \\frac{|ax_I + by_I + cz_I + d|}{\\sqrt{a^2 + b^2 + c^2}}$$',
    ],
    axisBounds: 4.5,
    showAxes: true,
    showGrid: true,
    points: [
      { id: 'I', label: 'I(1,1,1.5)', coords: [1, 1, 1.5], color: '#E11D48' },
      { id: 'H', label: 'H', coords: [1, 1, 0.5], color: '#0EA5E9' },
    ],
    segments: [{ from: 'I', to: 'H', dashed: true, color: '#E11D48', thickness: 2 }],
    faces: [],
    spheres: [{ center: [1, 1, 1.5], radius: 2.3, color: '#6366F1', label: 'Mặt cầu (S)' }],
    planes: [{ normal: [0, 0, 1], d: -0.5, size: 4.2, color: '#14B8A6', opacity: 0.28, label: '(P)' }],
    vectors: [{ from: [1, 1, 0.5], to: [1, 1, 2.3], label: 'n_P', color: '#059669' }],
  },
  {
    id: 'preset_cross_product',
    title: 'Tích có hướng 2 Vector u, v & pháp tuyến [u, v]',
    category: 'vector',
    prompt: 'Minh họa 2 vector u=(2.4, 0.4, 0.3), v=(0.6, 2.2, 0.2) và vector tích có hướng n = u x v vuông góc mặt phẳng',
    summary:
      'Tích có hướng $[\\vec{u}, \\vec{v}]$ cho ra vector pháp tuyến $\\vec{n}$ vuông góc với cả $\\vec{u}$ và $\\vec{v}$, có độ dài bằng diện tích hình bình hành dựng trên $\\vec{u}, \\vec{v}$.',
    keyFormulas: [
      '$$\\vec{n} = [\\vec{u}, \\vec{v}] \\implies \\vec{n} \\perp \\vec{u},\\ \\vec{n} \\perp \\vec{v}$$',
      '$$S_{\\text{hbh}} = |[\\vec{u}, \\vec{v}]|, \\quad V_{\\text{hộp}} = |[\\vec{u}, \\vec{v}] \\cdot \\vec{w}|$$',
    ],
    axisBounds: 4,
    showAxes: true,
    showGrid: true,
    points: [
      { id: 'O', label: 'O', coords: [0, 0, 0] },
      { id: 'U', label: 'A', coords: [2.4, 0.4, 0.2], color: '#0EA5E9' },
      { id: 'V', label: 'B', coords: [0.6, 2.3, 0.2], color: '#10B981' },
      { id: 'UV', label: 'C', coords: [3.0, 2.7, 0.4], color: '#64748B' },
    ],
    segments: [
      { from: 'U', to: 'UV', dashed: true, color: '#94A3B8' },
      { from: 'V', to: 'UV', dashed: true, color: '#94A3B8' },
    ],
    faces: [{ pointIds: ['O', 'U', 'UV', 'V'], color: '#F59E0B', opacity: 0.24, isCrossSection: true, label: 'Hình bình hành' }],
    vectors: [
      { from: [0, 0, 0], to: [2.4, 0.4, 0.2], label: 'u', color: '#0EA5E9' },
      { from: [0, 0, 0], to: [0.6, 2.3, 0.2], label: 'v', color: '#10B981' },
      { from: [0, 0, 0], to: [-0.2, -0.2, 3.1], label: 'n = [u, v]', color: '#E11D48' },
    ],
  },
  {
    id: 'preset_paraboloid',
    title: 'Mặt Paraboloid z = 0.25(x² + y²) - 1.5 & Mặt cắt',
    category: 'surface-function',
    prompt: 'Vẽ mặt cong Paraboloid elliptic z = 0.25*(x^2 + y^2) - 1.5 trong Oxyz kèm thanh trượt mặt cắt z = t',
    summary:
      'Mặt cong $z = \\frac{1}{4}(x^2 + y^2) - 1.5$ đạt cực tiểu toàn cục tại $(0, 0, -1.5)$. Khi kéo thanh trượt $z = t > -1.5$, giao tuyến mặt cắt là đường tròn bán kính $\\sqrt{4(t+1.5)}$.',
    keyFormulas: [
      '$$z = 0.25(x^2 + y^2) - 1.5$$',
      '$$\\nabla f(x, y) = (0.5x,\\ 0.5y) = \\vec{0} \\iff (x, y) = (0, 0)$$',
    ],
    axisBounds: 4,
    showAxes: true,
    showGrid: true,
    points: [{ id: 'Vmin', label: 'Đỉnh (0,0,-1.5)', coords: [0, 0, -1.5], color: '#E11D48' }],
    segments: [],
    faces: [],
    surface: {
      expression: '0.25*(x^2 + y^2) - 1.5',
      xRange: [-3, 3],
      yRange: [-3, 3],
      resolution: 22,
      color: '#6366F1',
      wireframe: true,
      label: 'z = 0.25(x² + y²) - 1.5',
    },
    sliderParam: {
      label: 'Mặt cắt z = t',
      min: -1.5,
      max: 2.5,
      step: 0.1,
      initial: 0.5,
    },
  },
  {
    id: 'preset_saddle_surface',
    title: 'Mặt Yên Ngựa (Điểm yên ngựa) z = 0.28(x² - y²)',
    category: 'surface-function',
    prompt: 'Vẽ mặt yên ngựa z = 0.28*(x^2 - y^2) minh họa điểm dừng không phải cực trị trong Giải tích nhiều biến',
    summary:
      'Tại gốc tọa độ $(0, 0, 0)$, hàm hai biến $z = 0.28(x^2 - y^2)$ có đạo hàm riêng cấp 1 bằng $0$ nhưng theo phương $Ox$ lại uốn lên, theo phương $Oy$ lại uốn xuống — minh họa kinh điển cho **điểm yên ngựa**.',
    keyFormulas: [
      '$$f_{xx} f_{yy} - f_{xy}^2 = (0.56)(-0.56) - 0 < 0$$',
      '$$\\implies (0, 0) \\text{ là điểm yên ngựa (saddle point)}$$',
    ],
    axisBounds: 4,
    showAxes: true,
    showGrid: true,
    points: [{ id: 'Saddle', label: 'Yên ngựa O(0,0,0)', coords: [0, 0, 0], color: '#E11D48' }],
    segments: [],
    faces: [],
    surface: {
      expression: '0.28*(x^2 - y^2)',
      xRange: [-3, 3],
      yRange: [-3, 3],
      resolution: 22,
      color: '#D97706',
      wireframe: true,
      label: 'z = 0.28(x² - y²)',
    },
    sliderParam: {
      label: 'Mặt cắt z = t',
      min: -2,
      max: 2,
      step: 0.1,
      initial: 0,
    },
  },
];

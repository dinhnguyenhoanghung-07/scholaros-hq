/**
 * Pure deterministic mathematical evaluators for Math Lab 2D (MATH101) and Discrete Lab (MATH201).
 * Zero `eval` / `new Function`. Includes Gemini Pro's snap-to-zero (|ε| < 1e-9) and `,`/`.` decimal support.
 */

export type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

export function snapZero(value: number, eps = 1e-9): number {
  if (!Number.isFinite(value)) return value;
  return Math.abs(value) < eps ? 0 : value;
}

export function fmtNum(value: number, digits = 4): string {
  const s = snapZero(value);
  if (!Number.isFinite(s)) return 'KXĐ';
  const rounded = Number(s.toFixed(digits));
  const clean = snapZero(rounded, 1e-9);
  if (Math.abs(clean - Math.round(clean)) < 1e-9) return String(Math.round(clean));
  return clean.toFixed(digits).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
}

export function parseLocalizedNumber(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

export function makeTranslationMat3(tx: number, ty: number): Mat3 {
  return [
    [1, 0, snapZero(tx)],
    [0, 1, snapZero(ty)],
    [0, 0, 1],
  ];
}

export function makeRotationMat3(angleRad: number): Mat3 {
  const c = snapZero(Math.cos(angleRad));
  const s = snapZero(Math.sin(angleRad));
  return [
    [c, snapZero(-s), 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

export function mulMat3(a: Mat3, b: Mat3): Mat3 {
  const out: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let sum = 0;
      for (let k = 0; k < 3; k++) sum += a[i][k] * b[k][j];
      out[i][j] = snapZero(sum);
    }
  }
  return out;
}

export function mulMat3Vec(a: Mat3, v: [number, number, number]): [number, number, number] {
  return [
    snapZero(a[0][0] * v[0] + a[0][1] * v[1] + a[0][2] * v[2]),
    snapZero(a[1][0] * v[0] + a[1][1] * v[1] + a[1][2] * v[2]),
    snapZero(a[2][0] * v[0] + a[2][1] * v[1] + a[2][2] * v[2]),
  ];
}

export interface Homogeneous2DResult {
  order: 'translate_then_rotate' | 'rotate_then_translate';
  angleRad: number;
  T: Mat3;
  R: Mat3;
  combined: Mat3;
  start: { x: number; y: number };
  mid: { x: number; y: number };
  end: { x: number; y: number };
  distSqBeforeRotation: number;
  distSqAfterRotation: number;
  rotationInvariantOk: boolean;
}

export function computeHomogeneous2D(params: {
  x: number;
  y: number;
  tx: number;
  ty: number;
  angle: number;
  unit: 'DEG' | 'RAD';
  order: 'translate_then_rotate' | 'rotate_then_translate';
}): Homogeneous2DResult {
  const angleRad = params.unit === 'DEG' ? (params.angle * Math.PI) / 180 : params.angle;
  const T = makeTranslationMat3(params.tx, params.ty);
  const R = makeRotationMat3(angleRad);
  const M: [number, number, number] = [params.x, params.y, 1];

  const isTR = params.order === 'translate_then_rotate';
  const midVec = isTR ? mulMat3Vec(T, M) : mulMat3Vec(R, M);
  const combined = isTR ? mulMat3(R, T) : mulMat3(T, R);
  const endVec = mulMat3Vec(combined, M);

  const preRot = isTR ? { x: midVec[0], y: midVec[1] } : { x: params.x, y: params.y };
  const postRot = isTR ? { x: endVec[0], y: endVec[1] } : { x: midVec[0], y: midVec[1] };
  const distSqBeforeRotation = snapZero(preRot.x * preRot.x + preRot.y * preRot.y);
  const distSqAfterRotation = snapZero(postRot.x * postRot.x + postRot.y * postRot.y);

  return {
    order: params.order,
    angleRad,
    T,
    R,
    combined,
    start: { x: params.x, y: params.y },
    mid: { x: midVec[0], y: midVec[1] },
    end: { x: endVec[0], y: endVec[1] },
    distSqBeforeRotation,
    distSqAfterRotation,
    rotationInvariantOk: Math.abs(distSqBeforeRotation - distSqAfterRotation) < 1e-6,
  };
}

export function evaluateTrigPoint(angle: number, unit: 'DEG' | 'RAD'): {
  rad: number;
  deg: number;
  sin: number;
  cos: number;
  tan: number | null;
  cot: number | null;
} {
  const rad = unit === 'DEG' ? (angle * Math.PI) / 180 : angle;
  const deg = unit === 'DEG' ? angle : (angle * 180) / Math.PI;
  const sin = snapZero(Math.sin(rad));
  const cos = snapZero(Math.cos(rad));
  return {
    rad,
    deg,
    sin,
    cos,
    tan: Math.abs(cos) < 1e-9 ? null : snapZero(sin / cos),
    cot: Math.abs(sin) < 1e-9 ? null : snapZero(cos / sin),
  };
}

export function analyzeMatrix2x2(m: [[number, number], [number, number]]): {
  det: number;
  rank: 0 | 1 | 2;
  invertible: boolean;
  inverse: [[number, number], [number, number]] | null;
} {
  const [[a, b], [c, d]] = m;
  const det = snapZero(a * d - b * c);
  const allZero = [a, b, c, d].every((v) => Math.abs(v) < 1e-9);
  if (allZero) return { det: 0, rank: 0, invertible: false, inverse: null };
  if (Math.abs(det) < 1e-9) return { det: 0, rank: 1, invertible: false, inverse: null };
  return {
    det,
    rank: 2,
    invertible: true,
    inverse: [
      [snapZero(d / det), snapZero(-b / det)],
      [snapZero(-c / det), snapZero(a / det)],
    ],
  };
}

export function computeNewtonCooling(params: {
  Tm: number;
  T0: number;
  k: number;
  t: number;
}): number {
  return params.Tm + (params.T0 - params.Tm) * Math.exp(-params.k * params.t);
}

// ============================================================================
// Discrete Math Deterministic Evaluators (MATH201 — RR03 to RR10)
// ============================================================================

type LogicToken =
  | { type: 'VAR'; name: string }
  | { type: 'CONST'; value: boolean }
  | { type: 'NOT' | 'AND' | 'OR' | 'XOR' | 'IMP' | 'IFF' | 'LP' | 'RP' };

function tokenizeLogic(expr: string): LogicToken[] {
  const tokens: LogicToken[] = [];
  let i = 0;
  const s = expr.replace(/\s+/g, '');
  while (i < s.length) {
    const ch = s[i];
    if (s.startsWith('<->', i) || s.startsWith('↔', i)) {
      tokens.push({ type: 'IFF' });
      i += s.startsWith('<->', i) ? 3 : 1;
    } else if (s.startsWith('->', i) || s.startsWith('→', i) || s.startsWith('⇒', i)) {
      tokens.push({ type: 'IMP' });
      i += s.startsWith('->', i) ? 2 : 1;
    } else if (s.startsWith('&&', i) || ch === '&' || ch === '∧') {
      tokens.push({ type: 'AND' });
      i += s.startsWith('&&', i) ? 2 : 1;
    } else if (s.startsWith('||', i) || ch === '|' || ch === '∨') {
      tokens.push({ type: 'OR' });
      i += s.startsWith('||', i) ? 2 : 1;
    } else if (ch === '!' || ch === '~' || ch === '¬') {
      tokens.push({ type: 'NOT' });
      i += 1;
    } else if (ch === '^' || ch === '⊕') {
      tokens.push({ type: 'XOR' });
      i += 1;
    } else if (ch === '(') {
      tokens.push({ type: 'LP' });
      i += 1;
    } else if (ch === ')') {
      tokens.push({ type: 'RP' });
      i += 1;
    } else if (ch === '1' || ch.toUpperCase() === 'T') {
      tokens.push({ type: 'CONST', value: true });
      i += 1;
    } else if (ch === '0' || ch.toUpperCase() === 'F') {
      tokens.push({ type: 'CONST', value: false });
      i += 1;
    } else if (/[a-z]/i.test(ch)) {
      tokens.push({ type: 'VAR', name: ch.toLowerCase() });
      i += 1;
    } else {
      throw new Error(`Ký hiệu không hợp lệ: "${ch}"`);
    }
  }
  return tokens;
}

export function extractLogicVariables(expr: string): string[] {
  const vars = new Set<string>();
  for (const t of tokenizeLogic(expr)) {
    if (t.type === 'VAR') vars.add(t.name);
  }
  return Array.from(vars).sort();
}

export function evaluateLogicFormula(expr: string, env: Record<string, boolean>): boolean {
  const tokens = tokenizeLogic(expr);
  if (tokens.length === 0) throw new Error('Công thức trống');
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  // Precedence: NOT > AND > XOR > OR > IMP > IFF
  function parseIff(): boolean {
    let left = parseImp();
    while (peek()?.type === 'IFF') {
      consume();
      const right = parseImp();
      left = left === right;
    }
    return left;
  }

  function parseImp(): boolean {
    let left = parseOr();
    if (peek()?.type === 'IMP') {
      consume();
      const right = parseImp(); // right-associative
      return !left || right;
    }
    return left;
  }

  function parseOr(): boolean {
    let left = parseXor();
    while (peek()?.type === 'OR') {
      consume();
      const right = parseXor();
      left = left || right;
    }
    return left;
  }

  function parseXor(): boolean {
    let left = parseAnd();
    while (peek()?.type === 'XOR') {
      consume();
      const right = parseAnd();
      left = left !== right;
    }
    return left;
  }

  function parseAnd(): boolean {
    let left = parseNot();
    while (peek()?.type === 'AND') {
      consume();
      const right = parseNot();
      left = left && right;
    }
    return left;
  }

  function parseNot(): boolean {
    if (peek()?.type === 'NOT') {
      consume();
      return !parseNot();
    }
    return parsePrimary();
  }

  function parsePrimary(): boolean {
    const t = consume();
    if (!t) throw new Error('Thiếu toán hạng');
    if (t.type === 'CONST') return t.value;
    if (t.type === 'VAR') return Boolean(env[t.name]);
    if (t.type === 'LP') {
      const val = parseIff();
      if (consume()?.type !== 'RP') throw new Error('Thiếu dấu ngoặc đóng ")"');
      return val;
    }
    throw new Error('Cú pháp không hợp lệ');
  }

  const result = parseIff();
  if (pos < tokens.length) throw new Error('Còn ký hiệu thừa cuối biểu thức');
  return result;
}

export interface TruthComparisonRow {
  env: Record<string, boolean>;
  left: boolean;
  right: boolean;
  matches: boolean;
}

export function compareLogicFormulas(leftExpr: string, rightExpr: string): {
  vars: string[];
  rows: TruthComparisonRow[];
  equivalent: boolean;
  counterexample: TruthComparisonRow | null;
} {
  const vars = Array.from(
    new Set([...extractLogicVariables(leftExpr), ...extractLogicVariables(rightExpr)])
  ).sort();
  if (vars.length > 4) {
    throw new Error('Giới hạn tối đa 4 biến (16 dòng) để bảng chân trị dễ đọc và mượt.');
  }
  const total = 1 << vars.length;
  const rows: TruthComparisonRow[] = [];
  for (let mask = 0; mask < total; mask++) {
    const env: Record<string, boolean> = {};
    vars.forEach((v, idx) => {
      env[v] = Boolean((mask >> (vars.length - 1 - idx)) & 1);
    });
    const left = evaluateLogicFormula(leftExpr, env);
    const right = evaluateLogicFormula(rightExpr, env);
    rows.push({ env, left, right, matches: left === right });
  }
  const counterexample = rows.find((r) => !r.matches) ?? null;
  return { vars, rows, equivalent: counterexample === null, counterexample };
}

export function checkInferenceValidity(premises: string[], conclusion: string): {
  vars: string[];
  valid: boolean;
  counterexample: Record<string, boolean> | null;
} {
  const allVars = new Set<string>(extractLogicVariables(conclusion));
  for (const p of premises) for (const v of extractLogicVariables(p)) allVars.add(v);
  const vars = Array.from(allVars).sort();
  if (vars.length > 4) throw new Error('Tối đa 4 biến mệnh đề.');
  const total = 1 << vars.length;
  for (let mask = 0; mask < total; mask++) {
    const env: Record<string, boolean> = {};
    vars.forEach((v, idx) => {
      env[v] = Boolean((mask >> (vars.length - 1 - idx)) & 1);
    });
    const allTrue = premises.every((p) => evaluateLogicFormula(p, env));
    const conclTrue = evaluateLogicFormula(conclusion, env);
    if (allTrue && !conclTrue) {
      return { vars, valid: false, counterexample: env };
    }
  }
  return { vars, valid: true, counterexample: null };
}

export function analyzeFiniteMapping(
  domain: string[],
  codomain: string[],
  pairs: Array<[string, string]>
): {
  isFunction: boolean;
  reason: string;
  injective: boolean;
  surjective: boolean;
  bijective: boolean;
} {
  const bySource = new Map<string, Set<string>>();
  for (const s of domain) bySource.set(s, new Set());
  for (const [s, t] of pairs) {
    if (!bySource.has(s)) bySource.set(s, new Set());
    bySource.get(s)!.add(t);
  }
  for (const s of domain) {
    const targets = bySource.get(s)!;
    if (targets.size === 0) {
      return {
        isFunction: false,
        reason: `Phần tử nguồn "${s}" chưa có ảnh nào — chưa phải ánh xạ!`,
        injective: false,
        surjective: false,
        bijective: false,
      };
    }
    if (targets.size > 1) {
      return {
        isFunction: false,
        reason: `Phần tử nguồn "${s}" nối với ${targets.size} ảnh (${[...targets].join(', ')}) — chưa phải ánh xạ!`,
        injective: false,
        surjective: false,
        bijective: false,
      };
    }
  }
  const images = domain.map((s) => [...bySource.get(s)!][0]);
  const imageSet = new Set(images);
  const injective = imageSet.size === domain.length;
  const surjective = codomain.every((t) => imageSet.has(t));
  return {
    isFunction: true,
    reason: 'Hợp lệ: mỗi phần tử tập nguồn có đúng 1 ảnh.',
    injective,
    surjective,
    bijective: injective && surjective,
  };
}

export function factorialBigInt(n: number): bigint {
  let res = 1n;
  for (let i = 2; i <= n; i++) res *= BigInt(i);
  return res;
}

export function computeCountingBigInt(
  n: number,
  k: number,
  ordered: boolean,
  allowRepetition: boolean
): bigint {
  if (n < 0 || k < 0) throw new Error('n và k phải không âm');
  if (ordered && allowRepetition) return BigInt(n) ** BigInt(k);
  if (ordered && !allowRepetition) {
    if (k > n) return 0n;
    return factorialBigInt(n) / factorialBigInt(n - k);
  }
  if (!ordered && !allowRepetition) {
    if (k > n) return 0n;
    return factorialBigInt(n) / (factorialBigInt(k) * factorialBigInt(n - k));
  }
  // unordered with repetition: C(n + k - 1, k)
  if (k === 0) return 1n;
  if (n === 0) return 0n;
  return factorialBigInt(n + k - 1) / (factorialBigInt(k) * factorialBigInt(n - 1));
}

export function computeDirichletMinItems(boxes: number, targetPerBox: number): number {
  if (boxes <= 0 || targetPerBox <= 0) return 0;
  return boxes * (targetPerBox - 1) + 1;
}

/**
 * Validates a BFS traversal order STRICTLY (level-by-level queue rule, accepting ANY tie-break).
 * On AB,AC,BD,CD from A: accepts ABCD and ACBD, REJECTS ABDC and ACDB!
 */
export function validateBfsOrder(
  nodes: string[],
  edges: Array<[string, string]>,
  start: string,
  candidateOrder: string[]
): { valid: boolean; reason: string } {
  const adj = new Map<string, Set<string>>();
  for (const u of nodes) adj.set(u, new Set());
  for (const [u, v] of edges) {
    adj.get(u)?.add(v);
    adj.get(v)?.add(u);
  }
  const clean = candidateOrder.map((x) => x.trim().toUpperCase()).filter(Boolean);
  if (clean.length === 0 || clean[0] !== start.toUpperCase()) {
    return { valid: false, reason: `Thứ tự BFS phải bắt đầu tại đỉnh ${start}.` };
  }
  if (new Set(clean).size !== clean.length) {
    return { valid: false, reason: 'Thứ tự duyệt không được lặp lại đỉnh.' };
  }
  // Compute shortest-hop distances in connected component of start
  const dist = new Map<string, number>([[start, 0]]);
  const q = [start];
  while (q.length > 0) {
    const u = q.shift()!;
    for (const v of adj.get(u) || []) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u)! + 1);
        q.push(v);
      }
    }
  }
  if (clean.length !== dist.size) {
    return { valid: false, reason: `Thành phần liên thông chứa ${start} có đúng ${dist.size} đỉnh (nhận ${clean.length}).` };
  }
  let maxDist = 0;
  for (let i = 0; i < clean.length; i++) {
    const d = dist.get(clean[i]);
    if (d === undefined) return { valid: false, reason: `Đỉnh ${clean[i]} không tới được từ ${start}.` };
    if (d < maxDist) {
      return { valid: false, reason: `BFS phải duyệt hết tầng ${maxDist} trước khi quay về/sai tầng (sai tại ${clean[i]}).` };
    }
    maxDist = d;
  }
  return { valid: true, reason: `Hợp lệ! "${clean.join(' → ')}" đúng quy tắc BFS theo từng tầng.` };
}

/**
 * Validates a DFS traversal order STRICTLY (must go deep along unvisited neighbor before backtracking).
 * On AB,AC,BD,CD from A: accepts ABDC and ACDB, REJECTS ABCD and ACBD!
 */
export function validateDfsOrder(
  nodes: string[],
  edges: Array<[string, string]>,
  start: string,
  candidateOrder: string[]
): { valid: boolean; reason: string } {
  const adj = new Map<string, Set<string>>();
  for (const u of nodes) adj.set(u, new Set());
  for (const [u, v] of edges) {
    adj.get(u)?.add(v);
    adj.get(v)?.add(u);
  }
  const clean = candidateOrder.map((x) => x.trim().toUpperCase()).filter(Boolean);
  if (clean.length === 0 || clean[0] !== start.toUpperCase()) {
    return { valid: false, reason: `Thứ tự DFS phải bắt đầu tại đỉnh ${start}.` };
  }
  if (new Set(clean).size !== clean.length) {
    return { valid: false, reason: 'Thứ tự duyệt không được lặp lại đỉnh.' };
  }
  // Reachable set
  const reachable = new Set<string>([start]);
  const st = [start];
  while (st.length > 0) {
    const u = st.pop()!;
    for (const v of adj.get(u) || []) {
      if (!reachable.has(v)) {
        reachable.add(v);
        st.push(v);
      }
    }
  }
  if (clean.length !== reachable.size) {
    return { valid: false, reason: `Cần duyệt đủ ${reachable.size} đỉnh liên thông từ ${start}.` };
  }
  const visited = new Set<string>([clean[0]]);
  const stack = [clean[0]];
  for (let i = 1; i < clean.length; i++) {
    const next = clean[i];
    // Pop stack frames that have NO unvisited neighbor matching `next` ONLY if they have NO unvisited neighbors at all
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const neighbors = adj.get(top) || new Set<string>();
      if (neighbors.has(next)) {
        visited.add(next);
        stack.push(next);
        break;
      }
      const hasUnvisited = [...neighbors].some((nb) => !visited.has(nb));
      if (hasUnvisited) {
        return {
          valid: false,
          reason: `Sai bản chất DFS tại "${next}": từ đỉnh "${top}" vẫn còn hàng xóm chưa thăm nên chưa được quay lui!`,
        };
      }
      stack.pop();
    }
    if (!visited.has(next)) {
      return { valid: false, reason: `Bước nhảy "${next}" không hợp lệ trong DFS.` };
    }
  }
  return { valid: true, reason: `Hợp lệ! "${clean.join(' → ')}" đúng quy tắc đi sâu trước rồi mới quay lui của DFS.` };
}

export function evaluateWeightedDijkstra(
  nodes: string[],
  edges: Array<{ u: string; v: string; w: number }>,
  start: string,
  target: string
): {
  hasNegativeEdge: boolean;
  optimalCost: number | null;
  optimalPaths: string[][];
} {
  if (edges.some((e) => e.w < 0)) {
    return { hasNegativeEdge: true, optimalCost: null, optimalPaths: [] };
  }
  const adj = new Map<string, Array<{ v: string; w: number }>>();
  for (const n of nodes) adj.set(n, []);
  for (const e of edges) {
    adj.get(e.u)?.push({ v: e.v, w: e.w });
    adj.get(e.v)?.push({ v: e.u, w: e.w });
  }
  const dist = new Map<string, number>();
  const parents = new Map<string, string[]>();
  for (const n of nodes) {
    dist.set(n, Infinity);
    parents.set(n, []);
  }
  dist.set(start, 0);
  const used = new Set<string>();
  while (used.size < nodes.length) {
    let best: string | null = null;
    let bestD = Infinity;
    for (const n of nodes) {
      if (!used.has(n) && dist.get(n)! < bestD) {
        best = n;
        bestD = dist.get(n)!;
      }
    }
    if (!best) break;
    used.add(best);
    for (const edge of adj.get(best) || []) {
      const nd = bestD + edge.w;
      if (nd < dist.get(edge.v)! - 1e-9) {
        dist.set(edge.v, nd);
        parents.set(edge.v, [best]);
      } else if (Math.abs(nd - dist.get(edge.v)!) < 1e-9 && !parents.get(edge.v)!.includes(best)) {
        parents.get(edge.v)!.push(best);
      }
    }
  }
  const opt = dist.get(target)!;
  if (!Number.isFinite(opt)) return { hasNegativeEdge: false, optimalCost: null, optimalPaths: [] };
  const paths: string[][] = [];
  function backtrack(cur: string, acc: string[]) {
    if (cur === start) {
      paths.push([start, ...acc].reverse());
      return;
    }
    if (paths.length >= 8) return;
    for (const p of parents.get(cur) || []) {
      if (!acc.includes(p)) backtrack(p, [p, ...acc]);
    }
  }
  // simpler reverse build
  paths.length = 0;
  function build(cur: string, rev: string[]) {
    if (cur === start) {
      paths.push([...rev].reverse());
      return;
    }
    if (paths.length >= 8) return;
    for (const p of parents.get(cur) || []) {
      if (!rev.includes(p)) build(p, [...rev, p]);
    }
  }
  build(target, [target]);
  return { hasNegativeEdge: false, optimalCost: opt, optimalPaths: paths };
}

export function analyzeEulerHamiltonUndirected(
  nodes: string[],
  edges: Array<[string, string]>
): {
  degrees: Record<string, number>;
  hasEulerCircuit: boolean;
  hasHamiltonCycle: boolean;
  hasHamiltonPath: boolean;
  explanation: string;
} {
  const deg: Record<string, number> = {};
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) {
    deg[n] = 0;
    adj.set(n, new Set());
  }
  for (const [u, v] of edges) {
    deg[u] = (deg[u] || 0) + 1;
    deg[v] = (deg[v] || 0) + 1;
    adj.get(u)?.add(v);
    adj.get(v)?.add(u);
  }
  // Connectivity on non-isolated vertices
  const active = nodes.filter((n) => deg[n] > 0);
  let eulerConnected = true;
  if (active.length > 0) {
    const seen = new Set<string>([active[0]]);
    const q = [active[0]];
    while (q.length > 0) {
      const u = q.shift()!;
      for (const v of adj.get(u) || []) {
        if (!seen.has(v)) {
          seen.add(v);
          q.push(v);
        }
      }
    }
    eulerConnected = seen.size === active.length;
  }
  const hasEulerCircuit =
    active.length > 0 && eulerConnected && active.every((n) => deg[n] % 2 === 0);

  // Small-graph exact check for Hamilton cycle & path (safe for |V| <= 8)
  let hasHamiltonCycle = false;
  let hasHamiltonPath = false;
  if (nodes.length > 0 && nodes.length <= 8) {
    const dfs = (cur: string, visited: Set<string>, start: string) => {
      if (visited.size === nodes.length) {
        hasHamiltonPath = true;
        if (nodes.length >= 3 && adj.get(cur)?.has(start)) hasHamiltonCycle = true;
        return;
      }
      for (const nb of adj.get(cur) || []) {
        if (!visited.has(nb)) {
          visited.add(nb);
          dfs(nb, visited, start);
          visited.delete(nb);
        }
      }
    };
    for (const s of nodes) {
      dfs(s, new Set([s]), s);
      if (hasHamiltonCycle && hasHamiltonPath) break;
    }
  }
  const explanation = hasEulerCircuit
    ? hasHamiltonCycle
      ? 'Có cả chu trình Euler lẫn chu trình Hamilton.'
      : hasHamiltonPath
        ? 'CÓ chu trình Euler (liên thông, mọi bậc chẵn), KHÔNG có chu trình Hamilton (có đỉnh khớp), nhưng CÓ đường đi Hamilton!'
        : 'CÓ chu trình Euler nhưng KHÔNG có chu trình hay đường đi Hamilton.'
    : 'Không có chu trình Euler (không liên thông hoặc có đỉnh bậc lẻ).';
  return { degrees: deg, hasEulerCircuit, hasHamiltonCycle, hasHamiltonPath, explanation };
}

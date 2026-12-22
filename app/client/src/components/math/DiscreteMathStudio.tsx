import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Network,
  RotateCcw,
  Zap,
} from 'lucide-react';
import {
  analyzeEulerHamiltonUndirected,
  analyzeFiniteMapping,
  checkInferenceValidity,
  compareLogicFormulas,
  computeCountingBigInt,
  computeDirichletMinItems,
  evaluateWeightedDijkstra,
  validateBfsOrder,
  validateDfsOrder,
} from '../../utils/mathLabEngine';

type DiscreteTab = 'logic' | 'counting' | 'graph' | 'essay_mock';

export const DiscreteMathStudio: React.FC = () => {
  const [tab, setTab] = useState<DiscreteTab>('logic');

  // ---- Logic Lab (RR03, RR04) ----
  const [leftFormula, setLeftFormula] = useState('p -> q');
  const [rightFormula, setRightFormula] = useState('!p | q');
  const [premisesStr, setPremisesStr] = useState('p -> q, q');
  const [conclStr, setConclStr] = useState('p');

  const logicComp = useMemo(() => {
    try {
      return { ok: true as const, data: compareLogicFormulas(leftFormula, rightFormula) };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  }, [leftFormula, rightFormula]);

  const inferenceCheck = useMemo(() => {
    try {
      const premises = premisesStr.split(',').map((s) => s.trim()).filter(Boolean);
      return { ok: true as const, data: checkInferenceValidity(premises, conclStr) };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  }, [premisesStr, conclStr]);

  // ---- Mapping, Counting & Dirichlet Lab (RR05, RR06, RR07) ----
  const [mapPairs, setMapPairs] = useState<Array<[string, string]>>([
    ['1', 'a'],
    ['1', 'b'],
    ['2', 'a'],
  ]);
  const mapResult = useMemo(
    () => analyzeFiniteMapping(['1', '2'], ['a', 'b'], mapPairs),
    [mapPairs]
  );

  const [countN, setCountN] = useState(5);
  const [countK, setCountK] = useState(2);
  const [ordered, setOrdered] = useState(false);
  const [allowRep, setAllowRep] = useState(false);
  const countResult = useMemo(() => {
    try {
      return computeCountingBigInt(countN, countK, ordered, allowRep).toString();
    } catch {
      return '—';
    }
  }, [countN, countK, ordered, allowRep]);

  const [boxes, setBoxes] = useState(12);
  const [targetM, setTargetM] = useState(5);
  const [itemsPlaced, setItemsPlaced] = useState(48);
  const minRequired = computeDirichletMinItems(boxes, targetM);
  const evenDistribution = useMemo(() => {
    const arr = Array.from({ length: Math.max(1, Math.min(12, boxes)) }, () => 0);
    for (let i = 0; i < Math.max(0, itemsPlaced); i++) arr[i % arr.length] += 1;
    return arr;
  }, [boxes, itemsPlaced]);

  // ---- Graph Lab (RR08, RR09, RR10) ----
  const [traversalMode, setTraversalMode] = useState<'bfs' | 'dfs'>('bfs');
  const [traversalInput, setTraversalInput] = useState('ABCD');
  const [negativeEdge, setNegativeEdge] = useState(false);

  const rr08Result = useMemo(() => {
    const nodes = ['A', 'B', 'C', 'D'];
    const edges: Array<[string, string]> = [
      ['A', 'B'],
      ['A', 'C'],
      ['B', 'D'],
      ['C', 'D'],
    ];
    const seq = traversalInput.replace(/[^a-zA-Z]/g, '').toUpperCase().split('');
    return traversalMode === 'bfs'
      ? validateBfsOrder(nodes, edges, 'A', seq)
      : validateDfsOrder(nodes, edges, 'A', seq);
  }, [traversalMode, traversalInput]);

  const rr09Result = useMemo(() => {
    return evaluateWeightedDijkstra(
      ['A', 'B', 'C', 'D'],
      [
        { u: 'A', v: 'B', w: 1 },
        { u: 'A', v: 'C', w: 1 },
        { u: 'B', v: 'D', w: negativeEdge ? -2 : 2 },
        { u: 'C', v: 'D', w: 2 },
      ],
      'A',
      'D'
    );
  }, [negativeEdge]);

  const rr10Result = useMemo(() => {
    return analyzeEulerHamiltonUndirected(
      ['U1', 'U2', 'C', 'V1', 'V2'],
      [
        ['U1', 'U2'],
        ['U2', 'C'],
        ['C', 'U1'],
        ['C', 'V1'],
        ['V1', 'V2'],
        ['V2', 'C'],
      ]
    );
  }, []);

  // ---- Essay Mock (7 questions, custom duration) ----
  const [mockMinutes, setMockMinutes] = useState(90);
  const [dirichletHint, setDirichletHint] = useState(0);
  const [dirichletChecks, setDirichletChecks] = useState([false, false, false, false]);

  const TABS: Array<{ id: DiscreteTab; label: string; icon: React.ReactNode }> = [
    { id: 'logic', label: 'Logic & Suy diễn', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'counting', label: 'Ánh xạ, Đếm & Dirichlet', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'graph', label: 'Graph Lab (BFS/DFS/Euler)', icon: <Network className="w-3.5 h-3.5" /> },
    { id: 'essay_mock', label: 'Đề luyện 7 câu (Tự chọn)', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <section
      aria-label="Phòng luyện Toán Rời Rạc (Logic, Đếm & Graph Lab)"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-5 min-w-0 max-w-full"
    >
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-400">
          MATH201 · Logic, Đếm & Graph Lab (Ngoại tuyến · Không dùng eval)
        </p>
        <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Phòng thực hành tương tác cho 3 chương C01–C03 (RR03–RR10)
        </h2>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F2EFE9] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              tab === t.id
                ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm ring-1 ring-[#E6E2DA] dark:ring-[#3A3732]'
                : 'text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: LOGIC LAB ==================== */}
      {tab === 'logic' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3 text-xs">
            <h3 className="font-semibold">So sánh tương đương logic (RR03 · tối đa 4 biến)</h3>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => { setLeftFormula('p -> q'); setRightFormula('!p | q'); }} className="px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] text-[11px] cursor-pointer">
                p→q ≡ ¬p∨q
              </button>
              <button type="button" onClick={() => { setLeftFormula('p -> q'); setRightFormula('q -> p'); }} className="px-2 py-1 rounded border border-rose-300 dark:border-rose-800 text-[11px] cursor-pointer">
                Thử phản ví dụ: p→q vs q→p
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={leftFormula} onChange={(e) => setLeftFormula(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono" />
              <input value={rightFormula} onChange={(e) => setRightFormula(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono" />
            </div>
            {!logicComp.ok ? (
              <p className="text-rose-600">{logicComp.error}</p>
            ) : (
              <>
                <p className={logicComp.data.equivalent ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-700 dark:text-rose-400 font-semibold'}>
                  {logicComp.data.equivalent
                    ? `✓ Tương đương! Cả ${logicComp.data.rows.length} dòng trùng nhau.`
                    : `✗ Không tương đương! Phản ví dụ: ${logicComp.data.vars.map((v) => `${v}=${logicComp.data.counterexample!.env[v] ? 1 : 0}`).join(', ')}`}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-center font-mono text-[11px]">
                    <thead>
                      <tr className="bg-[#EFECE6] dark:bg-[#24221F]">
                        {logicComp.data.vars.map((v) => <th key={v} className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2 py-1">{v}</th>)}
                        <th className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2 py-1">Trái</th>
                        <th className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2 py-1">Phải</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logicComp.data.rows.map((r, i) => (
                        <tr key={i} className={!r.matches ? 'bg-rose-100/80 dark:bg-rose-950/40' : ''}>
                          {logicComp.data.vars.map((v) => <td key={v} className="border border-[#E6E2DA] dark:border-[#2D2B28] py-1">{r.env[v] ? 1 : 0}</td>)}
                          <td className="border border-[#E6E2DA] dark:border-[#2D2B28] py-1">{r.left ? 1 : 0}</td>
                          <td className="border border-[#E6E2DA] dark:border-[#2D2B28] py-1">{r.right ? 1 : 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3 text-xs">
            <h3 className="font-semibold">Kiểm tra ngụy biện suy diễn (RR04)</h3>
            <p className="text-[#6B655E]">Hỗ trợ: <code>! / ¬</code>, <code>& / ∧</code>, <code>| / ∨</code>, <code>^ / ⊕</code>, <code>-&gt; / →</code>, <code>&lt;-&gt; / ↔</code></p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => { setPremisesStr('p -> q, q'); setConclStr('p'); }} className="px-2 py-1 rounded border border-rose-300 text-[11px] cursor-pointer">
                Khẳng định hệ quả (SAI)
              </button>
              <button type="button" onClick={() => { setPremisesStr('p -> q, !q'); setConclStr('!p'); }} className="px-2 py-1 rounded border border-emerald-300 text-[11px] cursor-pointer">
                Modus Tollens (ĐÚNG)
              </button>
            </div>
            <label className="block space-y-1">
              <span>Tiền đề (cách nhau bằng dấu phẩy):</span>
              <input value={premisesStr} onChange={(e) => setPremisesStr(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono" />
            </label>
            <label className="block space-y-1">
              <span>Kết luận:</span>
              <input value={conclStr} onChange={(e) => setConclStr(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono" />
            </label>
            {!inferenceCheck.ok ? (
              <p className="text-rose-600">{inferenceCheck.error}</p>
            ) : inferenceCheck.data.valid ? (
              <p className="text-emerald-700 dark:text-emerald-400 font-semibold">✓ Suy diễn HỢP LỆ (không tồn tại phản ví dụ).</p>
            ) : (
              <p className="text-rose-700 dark:text-rose-400 font-semibold">
                ✗ Ngụy biện / Suy diễn SAI! Phản ví dụ:{' '}
                {inferenceCheck.data.vars.map((v) => `${v}=${inferenceCheck.data.counterexample![v] ? 1 : 0}`).join(', ')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: MAPPING, COUNTING & DIRICHLET ==================== */}
      {tab === 'counting' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2.5">
              <h3 className="font-semibold">Kiểm tra Ánh xạ (RR05)</h3>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setMapPairs([['1', 'a'], ['1', 'b'], ['2', 'a']])} className="px-2 py-1 rounded border border-rose-300 text-[11px] cursor-pointer">1 nguồn → 2 ảnh</button>
                <button type="button" onClick={() => setMapPairs([['1', 'a'], ['2', 'b']])} className="px-2 py-1 rounded border border-emerald-300 text-[11px] cursor-pointer">Song ánh chuẩn</button>
              </div>
              <p className="font-mono text-[11px]">Cặp: {mapPairs.map(([s, t]) => `${s}↦${t}`).join(', ')}</p>
              <p className={mapResult.isFunction ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-rose-700 dark:text-rose-400 font-semibold'}>
                {mapResult.reason}
              </p>
              {mapResult.isFunction && (
                <p>Đơn ánh: <strong>{mapResult.injective ? 'Có' : 'Không'}</strong> · Toàn ánh: <strong>{mapResult.surjective ? 'Có' : 'Không'}</strong> · Song ánh: <strong>{mapResult.bijective ? 'Có' : 'Không'}</strong></p>
              )}
            </div>

            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2.5">
              <h3 className="font-semibold">So sánh Phép đếm (RR06 · dùng BigInt chính xác)</h3>
              <div className="flex flex-wrap items-center gap-3">
                <label>n = <input type="number" min={0} max={30} value={countN} onChange={(e) => setCountN(Number(e.target.value))} className="w-14 px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19]" /></label>
                <label>k = <input type="number" min={0} max={30} value={countK} onChange={(e) => setCountK(Number(e.target.value))} className="w-14 px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19]" /></label>
                <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={ordered} onChange={(e) => setOrdered(e.target.checked)} /> Có thứ tự</label>
                <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={allowRep} onChange={(e) => setAllowRep(e.target.checked)} /> Cho lặp</label>
              </div>
              <p className="text-sm font-mono font-semibold text-violet-800 dark:text-violet-300">
                Kết quả = {countResult}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Mô phỏng Dirichlet (3.3.6 · RR07)</h3>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => { setBoxes(12); setTargetM(5); setItemsPlaced(48); }} className="px-2.5 py-1 rounded border border-amber-400 text-[11px] cursor-pointer">Thử 48 SV (chưa đủ)</button>
                <button type="button" onClick={() => { setBoxes(12); setTargetM(5); setItemsPlaced(49); }} className="px-2.5 py-1 rounded border border-emerald-500 text-[11px] cursor-pointer">Thử 49 SV (chắc chắn ≥5)</button>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {evenDistribution.map((cnt, idx) => (
                <div key={idx} className={`p-2 rounded-lg border text-center font-mono ${cnt >= targetM ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-950/40 font-bold' : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'}`}>
                  <div className="text-[10px] text-[#6B655E]">Th.{idx + 1}</div>
                  <div>{cnt}</div>
                </div>
              ))}
            </div>
            <p className={itemsPlaced >= minRequired ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-800 dark:text-amber-300 font-medium'}>
              Với k = {boxes} hộp, cần ≥ {targetM} vật cùng hộp ⇒ ngưỡng tối thiểu = <strong>{minRequired}</strong>.{' '}
              Hiện có {itemsPlaced}: {itemsPlaced >= minRequired ? 'CHẮC CHẮN tồn tại hộp đạt chỉ tiêu ✓' : 'Vẫn chia đều được dưới ngưỡng (chưa chắc chắn)!'}
            </p>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: GRAPH LAB ==================== */}
      {tab === 'graph' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2.5">
            <h3 className="font-semibold">RR08 · Kiểm tra BFS vs DFS (đã tách chuẩn theo Gemini Pro)</h3>
            <p className="text-[#6B655E]">Đồ thị vô hướng cạnh <code>AB, AC, BD, CD</code>, bắt đầu từ đỉnh <code>A</code>:</p>
            <div className="flex flex-wrap gap-2 items-center">
              <button type="button" onClick={() => setTraversalMode('bfs')} className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${traversalMode === 'bfs' ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40' : 'border-[#D8D3C8]'}`}>BFS (queue)</button>
              <button type="button" onClick={() => setTraversalMode('dfs')} className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${traversalMode === 'dfs' ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40' : 'border-[#D8D3C8]'}`}>DFS (stack)</button>
              <input value={traversalInput} onChange={(e) => setTraversalInput(e.target.value)} className="w-28 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono uppercase" />
              <button type="button" onClick={() => setTraversalInput('ABCD')} className="px-2 py-1 rounded border text-[11px] cursor-pointer">ABCD</button>
              <button type="button" onClick={() => setTraversalInput('ACBD')} className="px-2 py-1 rounded border text-[11px] cursor-pointer">ACBD</button>
              <button type="button" onClick={() => setTraversalInput('ABDC')} className="px-2 py-1 rounded border text-[11px] cursor-pointer">ABDC</button>
            </div>
            <p className={rr08Result.valid ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-700 dark:text-rose-400 font-semibold'}>
              {rr08Result.valid ? '✓ ' : '✗ '}{rr08Result.reason}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">RR09 · Dijkstra (A → D)</h3>
                <label className="inline-flex items-center gap-1 cursor-pointer text-[11px]">
                  <input type="checkbox" checked={negativeEdge} onChange={(e) => setNegativeEdge(e.target.checked)} />
                  Thử cạnh âm (BD = −2)
                </label>
              </div>
              {rr09Result.hasNegativeEdge ? (
                <p className="text-rose-700 dark:text-rose-400 font-semibold">
                  ⚠️ Phát hiện cạnh trọng số âm! Cảnh báo và DỪNG Dijkstra (không cho kết quả sai).
                </p>
              ) : (
                <p className="text-emerald-700 dark:text-emerald-400">
                  Chi phí tối ưu = <strong>{rr09Result.optimalCost}</strong> · Các đường hợp lệ:{' '}
                  <strong>{rr09Result.optimalPaths.map((p) => p.join('→')).join(' , ')}</strong>
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2">
              <h3 className="font-semibold">RR10 · Đồ thị nơ (2 tam giác chung đỉnh C)</h3>
              <p className="font-mono text-[11px]">Bậc: {Object.entries(rr10Result.degrees).map(([k, v]) => `${k}=${v}`).join(', ')}</p>
              <p>
                Chu trình Euler: <strong>{rr10Result.hasEulerCircuit ? 'CÓ' : 'KHÔNG'}</strong> ·
                Chu trình Hamilton: <strong>{rr10Result.hasHamiltonCycle ? 'CÓ' : 'KHÔNG'}</strong> ·
                Đường đi Hamilton: <strong>{rr10Result.hasHamiltonPath ? 'CÓ' : 'KHÔNG'}</strong>
              </p>
              <p className="text-[#57534E] dark:text-[#C7C2BA]">{rr10Result.explanation}</p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: ESSAY MOCK 7 QUESTIONS ==================== */}
      {tab === 'essay_mock' && (
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-sm">Mẫu luyện tự chọn 7 câu tự luận (thang 10)</h3>
              <p className="text-[#6B655E]">Chưa phải đề trường chính thức — không mặc định thời lượng 75p của Toán Cao Cấp.</p>
            </div>
            <label className="inline-flex items-center gap-1.5">
              <span>Thời lượng tự chọn (phút):</span>
              <input type="number" min={20} max={180} value={mockMinutes} onChange={(e) => setMockMinutes(Number(e.target.value))} className="w-16 px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19]" />
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#EFECE6] dark:bg-[#24221F]">
                  <th className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5">Câu</th>
                  <th className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5">Nội dung</th>
                  <th className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5">Điểm</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['1', 'Chân trị và tương đương', '1,5'],
                  ['2', 'Luật logic, suy diễn', '1,5'],
                  ['3', 'Chứng minh', '1,0'],
                  ['4', 'Bài toán đếm', '2,0'],
                  ['5', 'Bù trừ hoặc Dirichlet', '1,0'],
                  ['6', 'Biểu diễn và duyệt đồ thị', '1,0'],
                  ['7', 'Euler, Hamilton hoặc Dijkstra', '2,0'],
                ].map(([n, t, p]) => (
                  <tr key={n}>
                    <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5 font-semibold">{n}</td>
                    <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5">{t}</td>
                    <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5 font-mono">{p}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] space-y-2">
            <p className="font-semibold">Luyện nhanh bài mẫu 3.3.6 (Dirichlet 49 SV · Barem 1đ)</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDirichletHint((h) => Math.min(3, h + 1))} className="px-2.5 py-1 rounded border border-violet-300 text-[11px] cursor-pointer">
                Mở gợi ý ({dirichletHint}/3)
              </button>
              <button type="button" onClick={() => setDirichletHint(0)} className="px-2 py-1 rounded border text-[11px] cursor-pointer inline-flex items-center gap-1">
                <RotateCcw className="w-3 h-3" /> Đặt lại
              </button>
            </div>
            {dirichletHint >= 1 && <p>Gợi ý 1: Vật là sinh viên, hộp là 12 tháng.</p>}
            {dirichletHint >= 2 && <p>Gợi ý 2: Em thử chia đều 48 người vào 12 tháng được không?</p>}
            {dirichletHint >= 3 && <p className="text-emerald-700 dark:text-emerald-400">Lời giải: 12×4 = 48 chưa đủ → tối thiểu 49 sinh viên.</p>}
            <div className="space-y-1 pt-1">
              {['Xác định 12 hộp & vật (+0,25đ)', 'Tính ngưỡng 12×4 = 48 (+0,25đ)', 'Chứng minh 49 đủ (+0,25đ)', 'Chứng minh 48 chưa đủ (+0,25đ)'].map((lbl, idx) => (
                <label key={idx} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={dirichletChecks[idx]} onChange={(e) => {
                    const next = [...dirichletChecks];
                    next[idx] = e.target.checked;
                    setDirichletChecks(next);
                  }} />
                  <span>{lbl}</span>
                </label>
              ))}
              <p className="font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Điểm tự chấm: {(dirichletChecks.filter(Boolean).length * 0.25).toFixed(2).replace('.', ',')} / 1,00đ
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

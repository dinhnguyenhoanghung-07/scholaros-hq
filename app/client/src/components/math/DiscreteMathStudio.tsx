import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookmarkPlus,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  GitBranch,
  Lock,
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
import {
  DISCRETE_CASIO_FX880_GUIDES,
  DISCRETE_CUSTOM_7Q_TEMPLATE,
  TRR_K26_MAU01_META,
  TRR_K26_MAU01_PARTS,
} from '../../data/discreteStudioData';
import { DISCRETE_EXAM_PACKS, type DiscreteExamPack } from '../../data/discretePracticeExamsData';
import type { MistakeItem } from '../../types';
import {
  ExamAttemptRecord,
  buildMistakeItemFromTopic,
  loadExamAttemptHistory,
  recordExamAttempt,
} from '../../utils/examWeaknessStorage';
import { ExamWeaknessStrip } from '../ExamWeaknessStrip';

export type DiscreteTab = 'k26_exam' | 'prob_lab' | 'logic' | 'counting' | 'graph' | 'casio_7q';

interface TrrPerExamData {
  drafts: Record<string, string>;
  rubricChecks: Record<string, boolean[]>;
  submittedAt?: string;
}

interface TrrExamState {
  active: boolean;
  submitted: boolean;
  activeExamId?: string;
  deadlineMs: number;
  drafts: Record<string, string>; // legacy DeThiMau01 fallback
  rubricChecks: Record<string, boolean[]>; // legacy DeThiMau01 fallback
  byExam?: Record<string, TrrPerExamData>;
}

const TRR_EXAM_LS_KEY = 'scholaros_trr_k26_exam_v1';

function loadTrrExamState(): TrrExamState | null {
  try {
    const raw = window.localStorage.getItem(TRR_EXAM_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TrrExamState;
    if (typeof parsed?.deadlineMs !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveTrrExamState(state: TrrExamState | null): void {
  try {
    if (!state) window.localStorage.removeItem(TRR_EXAM_LS_KEY);
    else window.localStorage.setItem(TRR_EXAM_LS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota / private mode
  }
}

function fmtClock(msLeft: number): string {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function getPerExamData(state: TrrExamState | null, examId: string): TrrPerExamData {
  if (!state) return { drafts: {}, rubricChecks: {} };
  const bucket = state.byExam?.[examId];
  if (bucket) return bucket;
  if (examId === 'trr-k26-01') {
    return { drafts: state.drafts ?? {}, rubricChecks: state.rubricChecks ?? {} };
  }
  return { drafts: {}, rubricChecks: {} };
}

function calcPackScore(pack: DiscreteExamPack, data: TrrPerExamData): number {
  let sum = 0;
  for (const part of pack.parts) {
    const checks = data.rubricChecks[part.id] ?? [];
    part.rubric.forEach((r, idx) => {
      if (checks[idx]) sum += r.points;
    });
  }
  return sum;
}

export interface DiscreteMathStudioProps {
  initialTab?: DiscreteTab | null;
  initialExamId?: string | null;
  onConsumeInitialTarget?: () => void;
  onAskTutor?: (prompt: string) => void;
  onSaveMistake?: (item: MistakeItem) => void;
}

export const DiscreteMathStudio: React.FC<DiscreteMathStudioProps> = ({
  initialTab = null,
  initialExamId = null,
  onConsumeInitialTarget,
  onAskTutor,
  onSaveMistake,
}) => {
  const [attemptRecords, setAttemptRecords] = useState<ExamAttemptRecord[]>(() =>
    loadExamAttemptHistory()
  );
  const [savedPartIds, setSavedPartIds] = useState<string[]>([]);
  const [tab, setTab] = useState<DiscreteTab>('k26_exam');

  // ---- TAB 1: 4 Parallel K26 Exams (90-min · 4 essay questions · scale 10) ----
  const [examState, setExamState] = useState<TrrExamState | null>(() => loadTrrExamState());
  const [selectedExamId, setSelectedExamId] = useState<string>(() => {
    const initial = loadTrrExamState();
    if (initial?.active && !initial.submitted && initial.activeExamId) {
      return initial.activeExamId;
    }
    return DISCRETE_EXAM_PACKS[0].id;
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [onlyMissedParts, setOnlyMissedParts] = useState(false);

  const activePack = useMemo(
    () => DISCRETE_EXAM_PACKS.find((p) => p.id === selectedExamId) || DISCRETE_EXAM_PACKS[0],
    [selectedExamId]
  );

  const activeExamData = useMemo(
    () => getPerExamData(examState, activePack.id),
    [examState, activePack.id]
  );

  useEffect(() => {
    saveTrrExamState(examState);
  }, [examState]);

  useEffect(() => {
    if (!examState || !examState.active || examState.submitted) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= examState.deadlineMs) {
        setExamState((prev) => (prev ? { ...prev, active: false, submitted: true } : null));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [examState]);

  const examLocked = Boolean(examState && examState.active && !examState.submitted);

  useEffect(() => {
    if (!initialTab && !initialExamId) return;
    if (initialTab) setTab(initialTab);
    if (
      initialExamId &&
      !examLocked &&
      DISCRETE_EXAM_PACKS.some((p) => p.id === initialExamId)
    ) {
      setSelectedExamId(initialExamId);
    }
    onConsumeInitialTarget?.();
  }, [initialTab, initialExamId, examLocked, onConsumeInitialTarget]);

  const startK26Exam = () => {
    const start = Date.now();
    setNowMs(start);
    setOpenSolutions({});
    setOnlyMissedParts(false);
    setExamState((prev) => {
      const prevBucket = getPerExamData(prev, activePack.id);
      return {
        active: true,
        submitted: false,
        activeExamId: activePack.id,
        deadlineMs: start + activePack.minutes * 60 * 1000,
        drafts: prev?.drafts ?? {},
        rubricChecks: prev?.rubricChecks ?? {},
        byExam: {
          ...(prev?.byExam ?? {}),
          [activePack.id]: prevBucket,
        },
      };
    });
  };

  const updateDraft = (partId: string, text: string) => {
    setExamState((prev) => {
      const base: TrrExamState = prev ?? {
        active: false,
        submitted: false,
        deadlineMs: 0,
        drafts: {},
        rubricChecks: {},
        byExam: {},
      };
      const curBucket = getPerExamData(base, activePack.id);
      const nextBucket: TrrPerExamData = {
        ...curBucket,
        drafts: { ...curBucket.drafts, [partId]: text },
      };
      return {
        ...base,
        drafts: activePack.id === 'trr-k26-01' ? nextBucket.drafts : base.drafts,
        byExam: { ...(base.byExam ?? {}), [activePack.id]: nextBucket },
      };
    });
  };

  const toggleRubric = (partId: string, idx: number, totalItems: number) => {
    setExamState((prev) => {
      const base: TrrExamState = prev ?? {
        active: false,
        submitted: false,
        deadlineMs: 0,
        drafts: {},
        rubricChecks: {},
        byExam: {},
      };
      const curBucket = getPerExamData(base, activePack.id);
      const cur = curBucket.rubricChecks[partId] ?? Array.from({ length: totalItems }, () => false);
      const nextArr = [...cur];
      nextArr[idx] = !nextArr[idx];
      const nextBucket: TrrPerExamData = {
        ...curBucket,
        rubricChecks: { ...curBucket.rubricChecks, [partId]: nextArr },
      };
      return {
        ...base,
        rubricChecks: activePack.id === 'trr-k26-01' ? nextBucket.rubricChecks : base.rubricChecks,
        byExam: { ...(base.byExam ?? {}), [activePack.id]: nextBucket },
      };
    });
  };

  const totalSelfScore = useMemo(
    () => calcPackScore(activePack, activeExamData),
    [activePack, activeExamData]
  );

  const visibleExamParts = useMemo(() => {
    if (!onlyMissedParts || examLocked) return activePack.parts;
    return activePack.parts.filter((part) => {
      const checks = activeExamData.rubricChecks[part.id] ?? [];
      return part.rubric.some((_, idx) => !checks[idx]);
    });
  }, [onlyMissedParts, examLocked, activePack, activeExamData]);

  const msLeft = examLocked && examState ? examState.deadlineMs - nowMs : 0;
  const timerTone =
    msLeft <= 5 * 60 * 1000
      ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
      : msLeft <= 10 * 60 * 1000
        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
        : 'bg-violet-50 dark:bg-violet-950/50 border-violet-300 dark:border-violet-800 text-violet-900 dark:text-violet-200';

  // ---- TAB 2: Probability, Bayes & Discrete Random Variable Lab ----
  const [pH1, setPH1] = useState(0.6);
  const [pLGivenH1, setPLGivenH1] = useState(0.02);
  const [pLGivenH2, setPLGivenH2] = useState(0.03);
  const bayesCalc = useMemo(() => {
    const h1 = Math.min(1, Math.max(0, pH1));
    const h2 = Math.max(0, 1 - h1);
    const l1 = Math.min(1, Math.max(0, pLGivenH1));
    const l2 = Math.min(1, Math.max(0, pLGivenH2));
    const pL = h1 * l1 + h2 * l2;
    const pH1GivenL = pL > 0 ? (h1 * l1) / pL : 0;
    const pH2GivenL = pL > 0 ? (h2 * l2) / pL : 0;
    return { h1, h2, pL, pH1GivenL, pH2GivenL };
  }, [pH1, pLGivenH1, pLGivenH2]);

  const [rvRows, setRvRows] = useState<Array<{ x: string; p: string }>>([
    { x: '0', p: '0.3' },
    { x: '1', p: '0.6' },
    { x: '2', p: '0.1' },
  ]);
  const rvCalc = useMemo(() => {
    const parsed = rvRows.map((r) => ({
      x: Number(r.x.replace(',', '.')),
      p: Number(r.p.replace(',', '.')),
    }));
    const validNums = parsed.every((r) => Number.isFinite(r.x) && Number.isFinite(r.p) && r.p >= 0);
    const sumP = parsed.reduce((acc, r) => acc + (Number.isFinite(r.p) ? r.p : 0), 0);
    const ex = parsed.reduce((acc, r) => acc + r.x * r.p, 0);
    const ex2 = parsed.reduce((acc, r) => acc + r.x * r.x * r.p, 0);
    const vx = Math.max(0, ex2 - ex * ex);
    const sd = Math.sqrt(vx);
    return { validNums, sumP, sumOk: Math.abs(sumP - 1) < 1e-6, ex, ex2, vx, sd };
  }, [rvRows]);

  // ---- TAB 3: Logic Lab (RR03, RR04) ----
  const [leftFormula, setLeftFormula] = useState('!(p | (!p & q))');
  const [rightFormula, setRightFormula] = useState('!p & !q');
  const [premisesStr, setPremisesStr] = useState('p -> (q & r), !q | !s, s');
  const [conclStr, setConclStr] = useState('!p');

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

  // ---- TAB 4: Mapping, Counting & Dirichlet Lab (RR05, RR06, RR07) ----
  const [mapPairs, setMapPairs] = useState<Array<[string, string]>>([
    ['1', 'a'],
    ['1', 'b'],
    ['2', 'a'],
  ]);
  const mapResult = useMemo(
    () => analyzeFiniteMapping(['1', '2'], ['a', 'b'], mapPairs),
    [mapPairs]
  );

  const [countN, setCountN] = useState(6);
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

  const [boxes, setBoxes] = useState(9);
  const [targetM, setTargetM] = useState(6);
  const [itemsPlaced, setItemsPlaced] = useState(46);
  const minRequired = computeDirichletMinItems(boxes, targetM);
  const evenDistribution = useMemo(() => {
    const arr = Array.from({ length: Math.max(1, Math.min(12, boxes)) }, () => 0);
    for (let i = 0; i < Math.max(0, itemsPlaced); i++) arr[i % arr.length] += 1;
    return arr;
  }, [boxes, itemsPlaced]);

  // ---- TAB 5: Graph Lab (RR08, RR09, RR10) ----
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

  // ---- TAB 6: Custom 7-Question Template + Casio ----
  const [mockMinutes, setMockMinutes] = useState(90);
  const [dirichletHint, setDirichletHint] = useState(0);
  const [dirichletChecks, setDirichletChecks] = useState([false, false, false, false]);

  const TABS: Array<{ id: DiscreteTab; label: string; icon: React.ReactNode }> = [
    { id: 'k26_exam', label: 'Đề thi K26 (4 đề · 90p)', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
    { id: 'prob_lab', label: 'Xác suất & Bayes Lab', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'logic', label: 'Logic & Suy diễn', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'counting', label: 'Ánh xạ, Đếm & Dirichlet', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'graph', label: 'Graph Lab (BFS/DFS/Euler)', icon: <Network className="w-3.5 h-3.5" /> },
    { id: 'casio_7q', label: 'Casio fx-880 & Đề 7 câu', icon: <Calculator className="w-3.5 h-3.5" /> },
  ];

  return (
    <section
      aria-label="Phòng luyện Toán Rời Rạc (Đề K26, Xác suất, Logic, Đếm & Graph Lab)"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-5 min-w-0 max-w-full"
    >
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-400">
          MATH201 · Đề mẫu K26 (90p · 4 câu tự luận · Thang 10) &amp; Phòng Lab 4 chương
        </p>
        <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Phòng thực hành Toán Rời Rạc v1.1 (Logic · Đếm · Xác suất · Đồ thị)
        </h2>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F2EFE9] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={examLocked && t.id !== 'k26_exam'}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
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

      {/* ==================== TAB 1: 4 PARALLEL K26 EXAMS (90-MIN · 4 QUESTIONS) ==================== */}
      {tab === 'k26_exam' && (
        <div className="space-y-4 text-xs">
          <ExamWeaknessStrip
            subjectCode="MATH201"
            domain="exam"
            records={attemptRecords}
            onSaveMistake={onSaveMistake}
          />
          {/* Exam Switcher (4 complete exams) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {DISCRETE_EXAM_PACKS.map((pack) => {
              const selected = pack.id === activePack.id;
              const pScore = calcPackScore(pack, getPerExamData(examState, pack.id));
              const disabled = examLocked && !selected;
              return (
                <button
                  key={pack.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (disabled) return;
                    setSelectedExamId(pack.id);
                    setOpenSolutions({});
                    setOnlyMissedParts(false);
                  }}
                  className={`text-left rounded-xl border p-3 space-y-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-w-0 ${
                    selected
                      ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/40'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/60 dark:bg-[#141312] hover:border-violet-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-[11px] text-[#1C1917] dark:text-[#F2EFE9] truncate">
                      {pack.shortLabel}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                      {pScore.toFixed(2).replace('.', ',')}/10
                    </span>
                  </div>
                  <p className="text-[10px] text-[#6B655E] dark:text-[#9B958C] line-clamp-1">
                    {pack.levelBadge} · {pack.minutes}p · {pack.parts.length} ý
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="font-semibold text-sm text-[#1C1917] dark:text-[#F2EFE9]">
                {activePack.title} · {activePack.minutes} phút · 4 câu tự luận (Thang 10)
              </p>
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                {activePack.school} · {activePack.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              {examLocked && examState ? (
                <>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold tabular-nums ${timerTone}`}>
                    <Lock className="w-3.5 h-3.5" /> Còn {fmtClock(msLeft)} (Đang khóa lời giải)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const missedTopics = activePack.parts.flatMap((part) => {
                        const checks = activeExamData.rubricChecks[part.id] ?? [];
                        return part.rubric.some((_, idx) => !checks[idx])
                          ? [{ topic: part.topic, detail: `Ý ${part.id}: ${part.answerSummary}` }]
                          : [];
                      });
                      setAttemptRecords(
                        recordExamAttempt({
                          subjectCode: 'MATH201',
                          examId: activePack.id,
                          examLabel: activePack.code,
                          score: totalSelfScore,
                          maxScore: 10,
                          submittedAt: new Date().toISOString(),
                          missedTopics,
                        })
                      );
                      setExamState((prev) =>
                        prev
                          ? {
                              ...prev,
                              active: false,
                              submitted: true,
                              byExam: {
                                ...(prev.byExam ?? {}),
                                [activePack.id]: {
                                  ...getPerExamData(prev, activePack.id),
                                  submittedAt: new Date().toISOString(),
                                },
                              },
                            }
                          : null
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    Nộp bài &amp; Mở barem chấm
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={startK26Exam}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-700 text-white font-semibold hover:bg-violet-800 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" /> Bắt đầu thi thử {activePack.minutes}p
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyMissedParts((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                      onlyMissedParts
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                        : 'border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9]'
                    }`}
                  >
                    {onlyMissedParts ? 'Đang lọc: Ý chưa đạt' : 'Luyện lại ý sai / chưa đủ điểm'}
                  </button>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Tự chấm: {totalSelfScore.toFixed(2).replace('.', ',')} / 10,00đ
                  </span>
                </>
              )}
            </div>
          </div>

          {activePack.manualReviewNote && (
            <div className="rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 p-3 flex items-start gap-2 text-[11px] text-amber-950 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activePack.manualReviewNote}</span>
            </div>
          )}

          {visibleExamParts.length === 0 && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 text-center text-emerald-800 dark:text-emerald-300 font-medium">
              🎉 Anh đã tick đạt trọn vẹn 10,00/10,00đ cho {activePack.shortLabel}! Bấm lại nút lọc để xem toàn bộ đề.
            </div>
          )}

          <div className="space-y-3">
            {visibleExamParts.map((part) => {
              const checks = activeExamData.rubricChecks[part.id] ?? [];
              const partScore = part.rubric.reduce(
                (acc, r, idx) => acc + (checks[idx] ? r.points : 0),
                0
              );
              const solOpen = !examLocked && Boolean(openSolutions[part.id]);

              return (
                <article
                  key={`${activePack.id}-${part.id}`}
                  className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#141312] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-900 dark:text-violet-200 font-semibold">
                        Ý {part.id} · {part.maxPoints.toFixed(2).replace('.', ',')}đ
                      </span>
                      <span className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                        {part.questionId} · {part.topic}
                      </span>
                    </div>
                    {!examLocked && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {partScore.toFixed(2).replace('.', ',')} / {part.maxPoints.toFixed(2).replace('.', ',')}đ
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenSolutions((prev) => ({ ...prev, [part.id]: !prev[part.id] }))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium cursor-pointer"
                        >
                          {solOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>{solOpen ? 'Ẩn lời giải' : 'Lời giải từng bước'}</span>
                        </button>
                        {onSaveMistake && partScore < part.maxPoints && (
                          <button
                            type="button"
                            disabled={savedPartIds.includes(`${activePack.id}-${part.id}`)}
                            onClick={() => {
                              const key = `${activePack.id}-${part.id}`;
                              if (savedPartIds.includes(key)) return;
                              onSaveMistake(
                                buildMistakeItemFromTopic({
                                  domain: 'exam',
                                  topic: `MATH201 · ${part.topic}`,
                                  question: `${activePack.code} Ý ${part.id}: ${part.prompt}`,
                                  correction: part.answerSummary,
                                  explanation: part.stepByStepSolution,
                                })
                              );
                              setSavedPartIds((prev) => [...prev, key]);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap ${
                              savedPartIds.includes(`${activePack.id}-${part.id}`)
                                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 cursor-default'
                                : 'border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200 cursor-pointer'
                            }`}
                          >
                            {savedPartIds.includes(`${activePack.id}-${part.id}`) ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <BookmarkPlus className="w-3 h-3" />
                            )}
                            <span>
                              {savedPartIds.includes(`${activePack.id}-${part.id}`)
                                ? 'Đã lưu SM-2'
                                : 'Lưu bẫy → SM-2'}
                            </span>
                          </button>
                        )}
                        {onAskTutor && (
                          <button
                            type="button"
                            onClick={() =>
                              onAskTutor(
                                `Chữa giúp anh Toán Rời Rạc ${activePack.code} · Ý ${part.id} (${part.topic}):\n${part.context ? part.context + '\n' : ''}${part.prompt}\nNháp của anh: ${activeExamData.drafts[part.id] || '(em gợi ý từng bước trước nhé)'}`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 text-[11px] font-medium text-amber-800 dark:text-amber-300 cursor-pointer"
                          >
                            Hỏi Em
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {part.context && (
                    <p className="text-[#57534E] dark:text-[#C7C2BA] italic leading-relaxed">
                      {part.context}
                    </p>
                  )}
                  <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                    {part.prompt}
                  </p>

                  <textarea
                    rows={3}
                    value={activeExamData.drafts[part.id] ?? ''}
                    onChange={(e) => updateDraft(part.id, e.target.value)}
                    placeholder="Ghi dàn ý / lời giải tự luận của anh tại đây (tự động lưu an toàn)..."
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-mono leading-relaxed"
                  />

                  {!examLocked && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                        Barem tự chấm từng bước (nấc 0,25đ):
                      </p>
                      {part.rubric.map((r, idx) => (
                        <label key={idx} className="flex items-start gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(checks[idx])}
                            onChange={() => toggleRubric(part.id, idx, part.rubric.length)}
                            className="mt-0.5"
                          />
                          <span className="text-[11px] text-[#44403C] dark:text-[#D6D3CD]">
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              (+{r.points.toFixed(2).replace('.', ',')}đ)
                            </strong>{' '}
                            {r.criterion}
                          </span>
                        </label>
                      ))}
                      {part.manualReviewNote && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300">
                          ⚠️ {part.manualReviewNote}
                        </p>
                      )}
                    </div>
                  )}

                  {solOpen && (
                    <div className="rounded-lg border border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/25 p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        Đáp số tóm tắt: {part.answerSummary}
                      </p>
                      <pre className="m-0 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
                        {part.stepByStepSolution}
                      </pre>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: PROBABILITY & BAYES LAB ==================== */}
      {tab === 'prob_lab' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* Total Probability & Bayes */}
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Xác suất Toàn phần &amp; Định lý Bayes (Câu 3.1 K26)</h3>
              <button
                type="button"
                onClick={() => { setPH1(0.6); setPLGivenH1(0.02); setPLGivenH2(0.03); }}
                className="px-2 py-1 rounded border border-violet-300 dark:border-violet-800 text-[11px] cursor-pointer"
              >
                Mẫu K26 (60%/2% · 40%/3%)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="space-y-1">
                <span>P(H₁) (Dây chuyền I):</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={pH1}
                  onChange={(e) => setPH1(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span>P(L | H₁) (Lỗi I):</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={1}
                  value={pLGivenH1}
                  onChange={(e) => setPLGivenH1(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span>P(L | H₂) (Lỗi II):</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={1}
                  value={pLGivenH2}
                  onChange={(e) => setPLGivenH2(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono"
                />
              </label>
            </div>

            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] p-3 space-y-1.5 font-mono text-[11px]">
              <p>P(H₂) = 1 − {bayesCalc.h1.toFixed(2)} = <strong>{bayesCalc.h2.toFixed(2)}</strong></p>
              <p className="text-violet-800 dark:text-violet-300">
                P(L) = {bayesCalc.h1.toFixed(2)}×{pLGivenH1} + {bayesCalc.h2.toFixed(2)}×{pLGivenH2} ={' '}
                <strong>{bayesCalc.pL.toFixed(4)}</strong>
              </p>
              <p className="text-emerald-700 dark:text-emerald-400">
                P(H₁ | L) = <strong>{bayesCalc.pH1GivenL.toFixed(4)}</strong> · P(H₂ | L) ={' '}
                <strong>{bayesCalc.pH2GivenL.toFixed(4)}</strong>
              </p>
            </div>
          </div>

          {/* Discrete Random Variable Calculator */}
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Biến ngẫu nhiên rời rạc X · E(X), V(X), σ(X) (Câu 3.2 K26)</h3>
              <button
                type="button"
                onClick={() =>
                  setRvRows([
                    { x: '0', p: '0.3' },
                    { x: '1', p: '0.6' },
                    { x: '2', p: '0.1' },
                  ])
                }
                className="px-2 py-1 rounded border border-violet-300 dark:border-violet-800 text-[11px] cursor-pointer"
              >
                Mẫu K26 (Hộp 5 SP)
              </button>
            </div>

            <div className="space-y-2">
              {rvRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-1.5">
                    <span className="w-8 font-mono">x{idx + 1}=</span>
                    <input
                      value={row.x}
                      onChange={(e) => {
                        const next = [...rvRows];
                        next[idx] = { ...next[idx], x: e.target.value };
                        setRvRows(next);
                      }}
                      className="flex-1 px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono"
                    />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span className="w-8 font-mono">p{idx + 1}=</span>
                    <input
                      value={row.p}
                      onChange={(e) => {
                        const next = [...rvRows];
                        next[idx] = { ...next[idx], p: e.target.value };
                        setRvRows(next);
                      }}
                      className="flex-1 px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono"
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] p-3 space-y-1 font-mono text-[11px]">
              <p className={rvCalc.sumOk ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-700 dark:text-rose-400 font-semibold'}>
                ∑pᵢ = {rvCalc.sumP.toFixed(4)} {rvCalc.sumOk ? '✓ (Hợp lệ = 1)' : '✗ (Cần đúng bằng 1!)'}
              </p>
              <p>E(X) = <strong>{rvCalc.ex.toFixed(4)}</strong> · E(X²) = <strong>{rvCalc.ex2.toFixed(4)}</strong></p>
              <p className="text-violet-800 dark:text-violet-300">
                V(X) = <strong>{rvCalc.vx.toFixed(4)}</strong> · σ(X) = <strong>{rvCalc.sd.toFixed(4)}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: LOGIC LAB ==================== */}
      {tab === 'logic' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3 text-xs">
            <h3 className="font-semibold">So sánh tương đương logic (RR03 · tối đa 4 biến)</h3>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => { setLeftFormula('!(p | (!p & q))'); setRightFormula('!p & !q'); }} className="px-2 py-1 rounded border border-violet-400 dark:border-violet-700 text-[11px] font-semibold cursor-pointer">
                Câu 1.1 K26
              </button>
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
            <p className="text-[#6B655E]">Hỗ trợ: <code>! / ¬</code>, <code>&amp; / ∧</code>, <code>| / ∨</code>, <code>^ / ⊕</code>, <code>-&gt; / →</code>, <code>&lt;-&gt; / ↔</code></p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => { setPremisesStr('p -> (q & r), !q | !s, s'); setConclStr('!p'); }} className="px-2 py-1 rounded border border-violet-400 dark:border-violet-700 text-[11px] font-semibold cursor-pointer">
                Câu 1.2 K26 (ĐÚNG)
              </button>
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

      {/* ==================== TAB 4: MAPPING, COUNTING & DIRICHLET ==================== */}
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
              <h3 className="font-semibold">Mô phỏng Dirichlet (3.3.6 · RR07 &amp; Câu 2.3 K26)</h3>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => { setBoxes(9); setTargetM(6); setItemsPlaced(45); }} className="px-2.5 py-1 rounded border border-amber-400 text-[11px] cursor-pointer">K26: 45 TS / 9 phòng</button>
                <button type="button" onClick={() => { setBoxes(9); setTargetM(6); setItemsPlaced(46); }} className="px-2.5 py-1 rounded border border-violet-500 text-[11px] font-semibold cursor-pointer">K26: 46 TS (Đủ ≥6)</button>
                <button type="button" onClick={() => { setBoxes(12); setTargetM(5); setItemsPlaced(48); }} className="px-2.5 py-1 rounded border border-amber-400 text-[11px] cursor-pointer">48 SV / 12 tháng</button>
                <button type="button" onClick={() => { setBoxes(12); setTargetM(5); setItemsPlaced(49); }} className="px-2.5 py-1 rounded border border-emerald-500 text-[11px] cursor-pointer">49 SV (Đủ ≥5)</button>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {evenDistribution.map((cnt, idx) => (
                <div key={idx} className={`p-2 rounded-lg border text-center font-mono ${cnt >= targetM ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-950/40 font-bold' : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'}`}>
                  <div className="text-[10px] text-[#6B655E]">Hộp {idx + 1}</div>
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

      {/* ==================== TAB 5: GRAPH LAB ==================== */}
      {tab === 'graph' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2.5">
            <h3 className="font-semibold">RR08 · Kiểm tra BFS vs DFS</h3>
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

      {/* ==================== TAB 6: CASIO fx-880BTG PLUS & CUSTOM 7-QUESTION PRACTICE ==================== */}
      {tab === 'casio_7q' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3">
            <h3 className="font-semibold text-sm">Hướng dẫn Casio fx-880BTG PLUS (ClassWiz CW) cho Toán Rời Rạc</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {DISCRETE_CASIO_FX880_GUIDES.map((g) => (
                <div key={g.id} className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-3 space-y-1.5">
                  <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{g.title}</p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">{g.purpose}</p>
                  <p className="text-[11px] font-mono text-violet-800 dark:text-violet-300 bg-violet-50/70 dark:bg-violet-950/30 px-2 py-1 rounded">
                    {g.menuPath}
                  </p>
                  <p className="text-[11px]"><strong>Ví dụ:</strong> <code>{g.exampleInput}</code> → <strong>{g.expectedOutput}</strong></p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300"><strong>Bẫy:</strong> {g.trap}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-sm">Chế độ luyện tập tùy chỉnh · 7 câu tự luận (thang 10)</h3>
                <p className="text-[#6B655E]">Giữ song song với Đề mẫu K26 (4 câu · 90p) để anh rèn thêm đầy đủ mọi dạng.</p>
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
                    <th className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5">Dấu hiệu đạt</th>
                  </tr>
                </thead>
                <tbody>
                  {DISCRETE_CUSTOM_7Q_TEMPLATE.map((row) => (
                    <tr key={row.no}>
                      <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5 font-semibold">{row.no}</td>
                      <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5">{row.title}</td>
                      <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5 font-mono">{row.points.toFixed(1).replace('.', ',')}</td>
                      <td className="border border-[#E6E2DA] dark:border-[#2D2B28] px-2.5 py-1.5 text-[#57534E] dark:text-[#C7C2BA]">{row.note}</td>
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
        </div>
      )}
    </section>
  );
};
